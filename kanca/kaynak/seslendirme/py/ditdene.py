import sys,time
sys.path.insert(0,'/tmp/claude-0/s/466198932768/scratchpad/seslendirme/py')
from motor import *
from voxcpm.modules.locdit.local_dit_v2 import VoxCPMLocDiT
torch.set_num_threads(1)
cfg=VoxCPMConfig.model_validate_json(open(KOK+'/model/vox/config.json').read())
d=cfg.lm_config.model_copy(deep=True); dc=cfg.dit_config
d.hidden_size=dc.hidden_dim;d.intermediate_size=dc.ffn_dim;d.num_attention_heads=dc.num_heads;d.num_hidden_layers=dc.num_layers;d.kv_channels=dc.kv_channels;d.vocab_size=0
m=VoxCPMLocDiT(d,in_channels=64); sd={}
with safe_open(KOK+'/model/vox/model.safetensors','pt') as f:
    for k in f.keys():
        if k.startswith('feat_decoder.estimator.'): sd[k[len('feat_decoder.estimator.'):]]=f.get_tensor(k).clone()
print(m.load_state_dict(sd,strict=False)); m=m.to(torch.bfloat16).eval()
B=28; g=torch.Generator().manual_seed(0)
x=torch.randn(B,64,4,generator=g).bfloat16(); mu=torch.randn(B,2048,generator=g).bfloat16(); t=torch.full((B,),.7).bfloat16(); c=torch.randn(B,64,4,generator=g).bfloat16(); z=torch.zeros(B).bfloat16()
def olc(f,ad,n=4):
    y=f(x,mu,t,c,z); a=time.process_time(); b=time.time()
    for _ in range(n): y=f(x,mu,t,c,z)
    print(ad,'cpu',round((time.process_time()-a)/n,3),'duvar',round((time.time()-b)/n,3),flush=True); return y
with torch.inference_mode(): y0=olc(m,'duz')
with torch.no_grad():
    a=time.time(); mc=torch.compile(m); mc(x,mu,t,c,z); print('derleme',round(time.time()-a)); y1=olc(mc,'derli')
print('fark',float((y0.float()-y1.float()).abs().max()),float(y0.float().abs().max()))
