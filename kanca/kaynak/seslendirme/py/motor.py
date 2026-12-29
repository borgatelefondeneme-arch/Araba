"""VoxCPM2 için CPU'da toplu (batch) çıkarım. AMX bf16, önceden paketlenmiş ağırlık, karışık uzunlukta istekler."""
import os, sys, json, math, time
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
if not hasattr(torch.jit,'script'): torch.jit.script=lambda f=None,*a,**k:f
KOK='/tmp/claude-0/s/466198932768/scratchpad/seslendirme'
from safetensors import safe_open
from transformers import LlamaTokenizerFast
from voxcpm.model.voxcpm2 import VoxCPM2Model, VoxCPMConfig
from voxcpm.modules.audiovae import AudioVAEV2
import voxcpm.modules.minicpm4.model as mm

class PaketLin(nn.Module):
    def __init__(s, lin):
        super().__init__()
        w=lin.weight.data.to(torch.bfloat16).contiguous()
        s.w=torch.ops.mkldnn._reorder_linear_weight(w, None)
        s.bias_=None if lin.bias is None else lin.bias.data.to(torch.bfloat16).clone()
    def forward(s,x):
        return torch.ops.mkldnn._linear_pointwise(x.contiguous(), s.w, s.bias_, 'none', [], '')

def paketle(m):
    for ad,c in list(m.named_children()):
        if isinstance(c,nn.Linear): setattr(m,ad,PaketLin(c))
        else: paketle(c)

class Motor:
    def __init__(s, yol=KOK+'/model/vox', is_parcacik=3):
        torch.set_num_threads(is_parcacik)
        cfg=VoxCPMConfig.model_validate_json(open(yol+'/config.json').read())
        cfg.max_length=8
        tok=LlamaTokenizerFast.from_pretrained(yol)
        cfg.device='cpu'; cfg.dtype='bfloat16'
        vae=AudioVAEV2(config=cfg.audio_vae_config)
        ck=torch.load(yol+'/audiovae.pth',map_location='cpu',weights_only=True); vae.load_state_dict(ck.get('state_dict',ck),strict=False); vae=vae.float().eval()
        from torch.nn.utils import remove_weight_norm
        for q in vae.modules():
            try: remove_weight_norm(q)
            except Exception: pass
        orig=nn.Linear.reset_parameters; nn.Linear.reset_parameters=lambda self:None
        oe=nn.Embedding.reset_parameters; nn.Embedding.reset_parameters=lambda self:None
        try: m=VoxCPM2Model(cfg,tok,vae,device='cpu')
        finally: nn.Linear.reset_parameters=orig; nn.Embedding.reset_parameters=oe
        sd={}
        with safe_open(yol+'/model.safetensors','pt') as f:
            for k in f.keys(): sd[k]=f.get_tensor(k)
        eks=m.load_state_dict(sd,strict=False,assign=True)
        s.eksik=[k for k in eks.missing_keys if not k.startswith('audio_vae')]; s.fazla=eks.unexpected_keys
        m.audio_vae=nn.Identity()
        for n,p in m.named_parameters():
            if p.dtype!=torch.bfloat16: p.data=p.data.to(torch.bfloat16)
        paketle(m); del sd
        for n,q in m.named_parameters(): q.data=q.data.clone()
        import gc; gc.collect()
        m.audio_vae=vae; s.m=m.eval(); s.vae=vae; s.tok=m.text_tokenizer; s.sr=48000
        s.ref={}
    # --- referans
    @torch.inference_mode()
    def ref_kodla(s,wav16):  # float32 16k
        a=torch.as_tensor(wav16,dtype=torch.float32)[None]
        pl=s.m.patch_size*s.vae.chunk_size if hasattr(s.vae,'chunk_size') else s.m.patch_size*s.m.chunk_size
        if a.size(1)%pl: a=F.pad(a,(0,pl-a.size(1)%pl))
        z=s.vae.encode(a,16000)
        return z.view(64,-1,4).permute(1,2,0).contiguous()
    # --- önek
    def _onek(s,metin,ref=None,devam=None):
        """devam=(metin, feat): sürdürme kipi"""
        m=s.m; t=(devam[0] if devam else '')+metin
        tt=torch.LongTensor(s.tok(t)+[m.audio_start_token]); L=len(tt)
        toks=[];feats=[];tm=[];am=[]
        if ref is not None:
            a,b,c,d=m.__class__._make_ref_prefix(m,ref,'cpu'); toks.append(a.long());feats.append(b);tm.append(c);am.append(d)
        toks.append(tt);feats.append(torch.zeros(L,4,64));tm.append(torch.ones(L,dtype=torch.int32));am.append(torch.zeros(L,dtype=torch.int32))
        if devam:
            f=devam[1];n=len(f);toks.append(torch.zeros(n,dtype=torch.long));feats.append(f);tm.append(torch.zeros(n,dtype=torch.int32));am.append(torch.ones(n,dtype=torch.int32))
        return torch.cat(toks)[None],torch.cat(tm)[None],torch.cat(feats)[None].to(torch.bfloat16),torch.cat(am)[None]
    def _onyukle(s,o):
        m=s.m; text,tmask,feat,fmask=o
        fe=m.enc_to_lm_proj(m.feat_encoder(feat))
        te=m.base_lm.embed_tokens(text)
        ce=tmask.unsqueeze(-1)*te+fmask.unsqueeze(-1)*fe
        out,kv=m.base_lm(inputs_embeds=ce,is_causal=True)
        out=m.fsq_layer(out)*fmask.unsqueeze(-1)+out*tmask.unsqueeze(-1)
        h=out[:,-1]
        ri=m.fusion_concat_proj(torch.cat((out,fmask.unsqueeze(-1)*fe),-1))
        ro,kv2=m.residual_lm(inputs_embeds=ri,is_causal=True)
        return h,ro[:,-1],kv,kv2,feat[:,-1]
    @torch.inference_mode()
    def uret(s,istekler,adim=10,ilerleme=False,bitince=None,cozunce=None):
        """istekler: [{metin, ref, devam, cfg, sicaklik, tohum, ust}] -> [np.float32 48k]"""
        m=s.m; t0=time.time(); B=len(istekler)
        on={};ony=[]
        for q in istekler:
            k=(q['metin'],id(q.get('ref')),id(q.get('devam')))
            if k not in on: on[k]=s._onyukle(s._onek(q['metin'],q.get('ref'),q.get('devam')))
            ony.append(on[k])
        ust=[q.get('ust') or int(len(s.tok(q['metin']))*4+10) for q in istekler]
        U=max(ust); lens=[o[2][0][0].size(2) for o in ony]; Lm=max(lens)
        def kur(ix,nl):
            d=ony[0][ix][0][0]; K=torch.zeros(2,nl,B,d.size(1),Lm+U+2,d.size(3),dtype=torch.bfloat16)
            for b,o in enumerate(ony):
                for l in range(nl):
                    for z in (0,1): K[z,l,b,:,Lm-lens[b]:Lm]=o[ix][l][z][0]
            return K
        K1=kur(2,len(m.base_lm.layers)); K2=kur(3,len(m.residual_lm.layers))
        h=torch.cat([o[0] for o in ony]); r=torch.cat([o[1] for o in ony]); cond=torch.cat([o[4] for o in ony])
        maske=torch.zeros(B,Lm+U+2,dtype=torch.bool)
        for b in range(B): maske[b,Lm-lens[b]:Lm]=True
        poz=torch.tensor(lens); idx=list(range(B)); cik=[[] for _ in range(B)]
        ger=[torch.Generator().manual_seed(q.get('tohum',0)) for q in istekler]
        cfgv=torch.tensor([q.get('cfg',2.0) for q in istekler]); sic=[q.get('sicaklik',1.0) for q in istekler]
        durdu=[False]*B; t1=time.time(); adimlar=0
        for i in range(U):
            mu=torch.cat((m.lm_to_dit_proj(h),m.res_to_dit_proj(r)),-1)
            z=torch.stack([torch.randn(64,4,generator=ger[j])*sic[j] for j in idx])
            p=s._cfm(z,mu,cond.transpose(1,2).contiguous(),adim,cfgv[idx])  # b,d,p
            p=p.transpose(1,2).contiguous(); adimlar+=len(idx)
            for a,j in enumerate(idx): cik[j].append(p[a].clone())
            st=m.stop_head(m.stop_actn(m.stop_proj(h))).argmax(-1).tolist()
            tut=[a for a,j in enumerate(idx) if not ((i>2 and st[a]==1) or i+1>=ust[j])]
            for a,j in enumerate(idx):
                if i>2 and st[a]==1: durdu[j]=True
            if bitince:
                for a,j in enumerate(idx):
                    if a not in tut: bitince(j,torch.stack(cik[j]),durdu[j])
            if ilerleme and i%5==0: print(i,len(idx),round(time.time()-t1,1),flush=True)
            if not tut: break
            if len(tut)<len(idx):
                idx=[idx[a] for a in tut]; T=torch.tensor(tut); K1=K1[:,:,T];K2=K2[:,:,T];maske=maske[T];poz=poz[T];p=p[T]
            ce=m.enc_to_lm_proj(m.feat_encoder(p.unsqueeze(1)))[:,0]
            maske[:,Lm+i]=True
            h=s._adim(m.base_lm,ce,K1,maske,Lm+i,poz); h=m.fsq_layer(h)
            r=s._adim(m.residual_lm,m.fusion_concat_proj(torch.cat((h,ce),-1)),K2,maske,Lm+i,poz)
            poz=poz+1; cond=p
        t2=time.time(); son=[]
        for j in range(B):
            x=torch.stack(cik[j]); y=s.vae_coz(x)
            if cozunce: cozunce(j,y)
            son.append(dict(wav=y,feat=x.float(),durdu=durdu[j],n=len(cik[j])))
        t3=time.time()
        su=dict(on=t1-t0,dongu=t2-t1,vae=t3-t2,ses=adimlar*.16)
        return son,su
    @torch.inference_mode()
    def vae_coz(s,x):
        z=x.float().reshape(-1,64).T[None]
        return s.vae.decode(z).squeeze().numpy()
    def _adim(s,lm,x,K,maske,c,poz):
        B=x.size(0); mk=maske[:,None,None,:c+1]
        pe=lm.rope_emb(poz) if lm.rope_emb is not None else None
        for l,k in enumerate(lm.layers):
            a=k.self_attn; y=k.input_layernorm(x)
            q=a.q_proj(y).view(B,a.num_heads,1,a.head_dim); ke=a.k_proj(y).view(B,a.num_key_value_heads,1,a.head_dim); v=a.v_proj(y).view(B,a.num_key_value_heads,1,a.head_dim)
            if pe is not None:
                cos,sin=(e[:,None,None,:] for e in pe)
                q=(q.float()*cos+mm.rotate_half(q.float())*sin).to(x.dtype); ke=(ke.float()*cos+mm.rotate_half(ke.float())*sin).to(x.dtype)
            K[0,l,:,:,c]=ke[:,:,0]; K[1,l,:,:,c]=v[:,:,0]
            o=F.scaled_dot_product_attention(q,K[0,l,:,:,:c+1].repeat_interleave(a.num_key_value_groups,1),K[1,l,:,:,:c+1].repeat_interleave(a.num_key_value_groups,1),attn_mask=mk)
            x=x+a.o_proj(o.reshape(B,-1)); x=x+k.mlp(k.post_attention_layernorm(x))
        return lm.norm(x)
    def _cfm(s,z,mu,cond,n,cfg):
        d=s.m.feat_decoder; b=z.size(0); dt_=torch.bfloat16
        ts=torch.linspace(1,0,n+1); ts=ts+1.0*(torch.cos(torch.pi/2*ts)-1+ts)
        x=z.float(); mu2=torch.cat((mu,torch.zeros_like(mu))); c2=torch.cat((cond,cond)).to(dt_); sif=torch.zeros(2*b,dtype=dt_); zs=max(1,int((n+1)*.04))
        for k in range(1,n+1):
            t=ts[k-1]; dt=ts[k-1]-ts[k]
            if k<=zs: continue
            v=d.estimator(torch.cat((x,x)).to(dt_),mu2,torch.full((2*b,),float(t),dtype=dt_),c2,sif).float()
            p,g=v[:b],v[b:]
            st=(p*g).flatten(1).sum(1)/((g*g).flatten(1).sum(1)+1e-8); st=st.view(b,1,1)
            x=x-dt*(g*st+cfg.view(b,1,1)*(p-g*st))
        return x.to(dt_)

