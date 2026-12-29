import os,sys,re,json,math
KOK='/tmp/claude-0/s/466198932768/scratchpad/seslendirme'
sys.path.insert(0,KOK+'/py'); sys.path.insert(0,KOK+'/model/mos/kod')
import numpy as np, torch, soundfile as sf, soxr, parselmouth, onnxruntime as ort
if not hasattr(torch.jit,'script'): torch.jit.script=lambda f=None,*a,**k:f
BIR='sıfır bir iki üç dört beş altı yedi sekiz dokuz'.split(); ON='_ on yirmi otuz kırk elli altmış yetmiş seksen doksan'.split()
def sayi(n):
    if n<10: return BIR[n]
    if n<100: return ON[n//10]+(' '+BIR[n%10] if n%10 else '')
    if n<1000: return (BIR[n//100]+' ' if n//100>1 else '')+'yüz'+(' '+sayi(n%100) if n%100 else '')
    if n<10**6: return (sayi(n//1000)+' ' if n//1000>1 else '')+'bin'+(' '+sayi(n%1000) if n%1000 else '')
    return str(n)
# yazılışı değil, konuşulan biçimi ölçülür (hece düşmesi ve ince ünlü yanında ğ=y): yalnız bu kelimeler
SOY={'deneyeyim':'deneyim','duymayayım':'duymayım','patiğim':'patiyim'}; SOYR=re.compile('|'.join(SOY))
def norm(s):
    s=re.sub(r'(\d)[.,](\d{3})\b',r'\1\2',s)
    s=re.sub(r'(\d+)[.:](\d+)',r'\1 \2',s); s=re.sub(r"(\d+)['’]?([a-zçğıöşüİ]*)",lambda m:' '+sayi(int(m[1]))+m[2]+' ',s)
    s=s.replace('İ','i').replace('I','ı').lower().replace('i̇','i').replace('â','a').replace('î','i').replace('û','u')
    s=re.sub(r"['’‘]",'',s); s=re.sub(r'[^a-zçğıöşü ]+',' ',s); s=s.replace('babaanne','babanne').replace('baba anne','babanne'); s=SOYR.sub(lambda m:SOY[m[0]],s); return ' '.join(s.split())
def lev(a,b):
    p=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        q=[i]
        for j,y in enumerate(b,1): q.append(min(p[j]+1,q[-1]+1,p[j-1]+(x!=y)))
        p=q
    return p[-1]
def cer(h,r): r=norm(r).replace(' ','');h=norm(h).replace(' ','');return lev(h,r)/max(1,len(r))
def wer(h,r): r=norm(r).split();h=norm(h).split();return lev(h,r)/max(1,len(r))
class Olcer:
    def __init__(s,T=1,whisper=True,mos=True):
        torch.set_num_threads(T); so=ort.SessionOptions(); so.intra_op_num_threads=T; so.inter_op_num_threads=1; so.enable_cpu_mem_arena=False; so.enable_mem_pattern=False
        s.spk=ort.InferenceSession(KOK+'/model/spk/resnet34.onnx',so,providers=['CPUExecutionProvider'])
        s.dns=ort.InferenceSession(KOK+'/model/mos/sig_bak_ovr.onnx',so,providers=['CPUExecutionProvider'])
        from transformers import Wav2Vec2ForCTC
        s.ctc=Wav2Vec2ForCTC.from_pretrained(KOK+'/model/ctc',low_cpu_mem_usage=True).eval(); s.voc=json.load(open(KOK+'/model/ctc/vocab.json')); s.inv={v:k for k,v in s.voc.items()}
        s.mos=None
        if mos:
            from speechmos.utmos22.strong.model import UTMOS22Strong
            s.mos=UTMOS22Strong(); s.mos.load_state_dict(torch.load(KOK+'/model/mos/utmos.pt',map_location='cpu',weights_only=True)); s.mos.eval()
        s.wh=None
        if whisper:
            from faster_whisper import WhisperModel
            s.wh=WhisperModel(KOK+'/model/whisper',device='cpu',compute_type='int8',cpu_threads=T)
    def yaz(s,y16):
        z=np.concatenate([np.zeros(4800,np.float32),y16,np.zeros(8000,np.float32)])
        g,_=s.wh.transcribe(z,language='tr',beam_size=5,temperature=0.0,condition_on_previous_text=False,without_timestamps=True)
        return ' '.join(x.text.strip() for x in g).strip()
    def gomu(s,y16):
        import torchaudio.compliance.kaldi as K
        f=K.fbank(torch.from_numpy(y16*32768)[None].float(),num_mel_bins=80,frame_length=25,frame_shift=10,sample_frequency=16000,window_type='hamming',dither=0.0)
        f=(f-f.mean(0,keepdim=True)).numpy()[None]; e=s.spk.run(None,{s.spk.get_inputs()[0].name:f})[0][0]; return e/np.linalg.norm(e)
    def dnsmos(s,y16):
        L=int(9.01*16000); y=y16
        while len(y)<L: y=np.append(y,y16)
        r=s.dns.run(None,{'input_1':y[:L].astype(np.float32)[None]})[0][0]
        return [float(np.poly1d(p)(v)) for p,v in zip(([-0.08397278,1.22083953,0.0052439],[-0.13166888,1.60915514,-0.39604546],[-0.06766283,1.11546468,0.04602535]),r)]
    @torch.inference_mode()
    def hizala(s,y16,metin):
        """CTC: (açgözlü çözüm, karakter puanı, kelime başları/sonları sn)"""
        x=(y16-y16.mean())/(y16.std()+1e-7); lp=s.ctc(torch.from_numpy(x)[None].float()).logits.log_softmax(-1)[0].numpy()
        ids=lp.argmax(-1); acg='';o=-1
        for t in ids:
            if t!=o and t>3: acg+=s.inv[int(t)]
            o=t
        acg=acg.replace('|',' ')
        k=[norm(w).replace(' ','|') for w in metin.split()]; k=[w for w in k]
        dizi=[];sahip=[]
        for wi,w in enumerate(k):
            if not w: continue
            if dizi: dizi.append(s.voc['|']);sahip.append(-1)
            for c in w: dizi.append(s.voc[c]);sahip.append(wi)
        N=len(dizi);S=2*N+1;T=len(lp); et=[0]*S
        for i,d in enumerate(dizi): et[2*i+1]=d
        D=np.full((T,S),-1e9);G=np.zeros((T,S),int); D[0,0]=lp[0,0];D[0,1]=lp[0,et[1]]
        for t in range(1,T):
            for z in range(S):
                c=[(D[t-1,z],z)]
                if z>0: c.append((D[t-1,z-1],z-1))
                if z>1 and z%2==1 and et[z]!=et[z-2]: c.append((D[t-1,z-2],z-2))
                v,b=max(c); D[t,z]=v+lp[t,et[z]];G[t,z]=b
        z=S-1 if D[-1,S-1]>D[-1,S-2] else S-2; yol=[z]
        for t in range(T-1,0,-1): z=G[t,z]; yol.append(z)
        yol=yol[::-1]; h=len(y16)/16000/T
        kar=[[] for _ in range(N)]
        for t,z in enumerate(yol):
            if z%2: kar[(z-1)//2].append(t)
        p=[max((lp[t,dizi[i]] for t in kar[i]),default=-20.) for i in range(N) if sahip[i]>=0]
        bas=[None]*len(k);son=[None]*len(k)
        for i in range(N):
            if sahip[i]>=0 and kar[i]:
                w=sahip[i]
                if bas[w] is None: bas[w]=kar[i][0]*h
                son[w]=(kar[i][-1]+1)*h
        return acg,float(np.mean(p)),float(np.min(p)),bas,son
    def kes(s,yol_,on,metin):
        """öne eklenen hazırlık sözünü duraktan keser; dönen: durak süresi, kesim yeri"""
        tam=yol_[:-4]+'.tam.wav'
        if not os.path.exists(tam): os.rename(yol_,tam)
        y,sr=sf.read(tam,dtype='float32'); y16=soxr.resample(y,sr,16000).astype(np.float32); _,_,_,b,e=s.hizala(y16,on+' '+metin); n=len(on.split())
        a0=e[n-1] or 0; b0=b[n] if b[n] is not None else a0+.3
        a=max(0,a0-.05); c=min(len(y16)/16000,b0+.06); h=80
        d=np.array([20*np.log10(np.sqrt(np.mean(y16[i:i+160]**2))+1e-9) for i in range(int(a*16000),max(int(a*16000)+1,int(c*16000)-160),h)]); tv=20*np.log10(np.sqrt(np.mean(y16**2))+1e-9)
        q=int(np.argmin(d)); al=d<max(d[q]+6,tv-28); i=j=q
        while i>0 and al[i-1]: i-=1
        while j<len(d)-1 and al[j+1]: j+=1
        dur=(j-i+1)*h/16000; yer=a+(j*h/16000)-min(.10,dur*.7); yer=max(yer,a+i*h/16000)
        sf.write(yol_,y[int(yer*sr):],sr,subtype='FLOAT'); return dict(durak=round(dur,3),yer=round(yer,3),dip=round(float(d[q]-tv),1))
    def olc(s,yol_,metin,whisper=True):
        y,sr=sf.read(yol_,dtype='float32'); y=y if y.ndim==1 else y.mean(1)
        r={}; r['tepe']=float(np.abs(y).max()); r['kirp']=int((np.abs(y)>.995).sum())
        y16=soxr.resample(y,sr,16000).astype(np.float32); r['sure']=len(y)/sr
        n=160; e=np.array([np.sqrt(np.mean(y16[i:i+400]**2)+1e-12) for i in range(0,max(1,len(y16)-400),n)]); db=20*np.log10(e); tav=np.percentile(db,95)
        ak=np.where(db>tav-32)[0]; r['ilk']=float(ak[0]*.01);r['son']=float(ak[-1]*.01+.025)
        ses=db>tav-32; mx=0;c=0
        dur=0
        for v in ses[ak[0]:ak[-1]+1]:
            if v:
                if c*0.01>.2: dur+=c*.01
                c=0
            else: c+=1; mx=max(mx,c)
        r['engece']=mx*.01; kon=r['son']-r['ilk']; r['konusma']=kon; h=norm(metin); r['hiz']=len(metin)/max(.1,kon); r['hiz_net']=len(h)/max(.1,kon-dur)
        n2=320; e2=[20*np.log10(np.sqrt(np.mean(y16[i:i+n2]**2))+1e-9)-tav for i in range(0,len(y16)-n2+1,n2)]; r['kuyruk_db']=float(e2[-1]); r['bas_db']=float(e2[0])
        r['db']=float(tav); r['taban']=float(np.percentile(db,3))
        acg,p,pm,b,so_=s.hizala(y16,metin); r.update(ctc=acg,ctc_p=p,ctc_min=pm,ctc_cer=cer(acg,metin),bas=b,bit=so_)
        g=[x for x in b if x is not None]; q=[x for x in so_ if x is not None]
        r['on_fazla']=g[0]-r['ilk']; r['art_fazla']=r['son']-q[-1]
        if whisper and s.wh: r['yazi']=s.yaz(y16); r['cer']=cer(r['yazi'],metin); r['wer']=wer(r['yazi'],metin)
        snd=parselmouth.Sound(y16.astype(np.float64),16000); 
        f=snd.to_pitch_ac(time_step=.01,pitch_floor=60,pitch_ceiling=450).selected_array['frequency']; f=f[f>0]
        if len(f)>5: r['f0']=float(np.median(f)); r['f0_10'],r['f0_90']=map(float,np.percentile(f,[10,90])); r['f0_ara']=12*math.log2(r['f0_90']/r['f0_10'])
        hn=snd.to_harmonicity(); v=hn.values[hn.values>-100]; r['hnr']=float(np.mean(v)) if len(v) else 0
        r['sesli_oran']=len(f)*.01/max(.1,kon-dur)
        r['sig'],r['bak'],r['ovr']=s.dnsmos(y16)
        if s.mos is not None:
            with torch.inference_mode(): r['utmos']=float(s.mos(torch.from_numpy(y16)[None],16000)[0])
        r['gomu']=[round(float(x),5) for x in s.gomu(y16)]
        return r
if __name__=='__main__':
    # olc.py isler.json klasor [T] [--izle] [--fisiltisiz]
    kl=sys.argv[2]; import glob
    isler=json.load(open(sys.argv[1])) if sys.argv[1]!='hepsi' else [dict(id=j['id'],soz=j.get('soz') or j['metin'].split(')',1)[1],on=j.get('on')) for j in (json.load(open(f)) for f in sorted(glob.glob(kl+'/*__*.json')) if not f.endswith('.olc.json'))]
    T=int(sys.argv[3]) if len(sys.argv)>3 else 1; W='--whispersiz' not in sys.argv; O=Olcer(T,whisper=W); import time
    open('/proc/self/oom_score_adj','w').write('600'); izle='--izle' in sys.argv
    while True:
        kal=0;yap=0
        for q in isler:
            w=f"{kl}/{q['id']}.wav"; o=f"{kl}/{q['id']}.olc.json"
            if os.path.exists(o): continue
            if not os.path.exists(w): kal+=1; continue
            t=time.time(); ks=O.kes(w,q['on'],q['soz']) if q.get('on') else None
            r=O.olc(w,q['soz'])
            if ks: r['kes']=ks
            r['on']=q.get('on'); r['id']=q['id']; json.dump(r,open(o,'w'),ensure_ascii=False); yap+=1
            print(q['id'],round(r['sure'],1),'cer',round(r.get('cer',-1),2),'ctc',round(r['ctc_cer'],2),'f0',round(r.get('f0',0)),'utmos',round(r['utmos'],2),f'{time.time()-t:.1f}sn','|',r.get('yazi',r['ctc']),flush=True)
        if not izle or not kal: break
        if not yap: time.sleep(4)
