"""Seçilen alımı kırp, süz, seviyele, sınırla, MP3 yap; kelime başlarını yaz."""
import os,sys,json,subprocess,re
KOK='/tmp/claude-0/s/466198932768/scratchpad/seslendirme'; sys.path.insert(0,KOK+'/py')
import numpy as np, soundfile as sf, soxr, pyloudnorm as pyln
from scipy.signal import butter,sosfiltfilt,resample_poly
HEDEF=-17.0; TP=-2.0
def tepe_db(y,sr):
    return 20*np.log10(np.abs(resample_poly(np.pad(y,64),4,1)).max()+1e-9)
def lufs(y,sr):
    z=np.pad(y,(0,max(0,int(.45*sr)-len(y)))); return pyln.Meter(sr).integrated_loudness(z)
def sinirla(y,sr,tavan_db):
    """ileri bakışlı yumuşak sınırlayıcı, 4x tepe tahmini"""
    t=10**(tavan_db/20); u=np.abs(resample_poly(y,4,1))[:4*len(y)].reshape(-1,4).max(1)
    g=np.minimum(1,t/np.maximum(u,1e-9)); w=int(.004*sr)
    from scipy.ndimage import minimum_filter1d,uniform_filter1d
    g=minimum_filter1d(g,2*w+1); g=uniform_filter1d(g,w); 
    r=np.copy(g); a=np.exp(-1/(.06*sr))
    # yavaş bırakma
    v=1.0
    for i in range(len(g)):
        v=g[i] if g[i]<v else 1-(1-v)*a if (1-(1-v)*a)<g[i] else g[i]
        r[i]=v
    r=uniform_filter1d(r,w); r=np.minimum(r,minimum_filter1d(np.minimum(1,t/np.maximum(u,1e-9)),3))
    return y*r
def sinir(y,sr):
    """konuşmanın başı/sonu (örnek): tepeye göre eşik, sessizlik tabanına göre uyarlanır"""
    n=int(.005*sr); e=np.array([np.sqrt(np.mean(y[i:i+2*n]**2)+1e-13) for i in range(0,len(y)-2*n,n)]); db=20*np.log10(e)
    tav=np.percentile(db,95); tab=np.percentile(db,2); es=max(tav-42,min(tab+9,tav-30))
    ak=db>es
    # en az 25 ms süren etkinlik
    k=np.convolve(ak,np.ones(5),'same')>=5; ix=np.where(k)[0]
    if not len(ix): ix=np.where(ak)[0]
    return max(0,(ix[0]-2)*n),min(len(y),(ix[-1]+4)*n)
def isle(ham,cikti,erkek=False,fisilti=0.0,on=.06,ard=.12):
    y,sr=sf.read(ham,dtype='float64'); y=y if y.ndim==1 else y.mean(1)
    y=sosfiltfilt(butter(1,60 if erkek else 80,'hp',fs=sr,output='sos'),y)  # ileri-geri: 12 dB/okt, yumuşak
    a,b=sinir(y,sr); a0=max(0,a-int(on*sr)); b0=min(len(y),b+int(ard*sr)); k=y[a0:b0].copy()
    k=np.pad(k,(max(0,int(on*sr)-(a-a0)),max(0,int(ard*sr)-(b0-b)))); 
    f=int(.012*sr); g=int(.05*sr); k[:f]*=.5-.5*np.cos(np.linspace(0,np.pi,f)); k[-g:]*=.5+.5*np.cos(np.linspace(0,np.pi,g))
    h=HEDEF-fisilti
    for _ in range(4):
        k*=10**((h-lufs(k,sr))/20)
        if tepe_db(k,sr)>TP: k=sinirla(k,sr,TP)
        if abs(lufs(k,sr)-h)<.15: break
    k44=soxr.resample(k,sr,44100); 
    t=tepe_db(k44,44100)
    if t>TP+.2: k44*=10**((TP+.2-t)/20)
    os.makedirs(os.path.dirname(cikti),exist_ok=True); w=cikti+'.wav'; kz=1.0
    for tur in range(12):
        sf.write(w,(k44*kz).astype(np.float32),44100,subtype='FLOAT')
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-ac','1','-ar','44100','-c:a','libmp3lame','-b:a','96k','-map_metadata','-1',cikti+'.gecici.mp3'],check=True)
        r=subprocess.run(['ffmpeg','-loglevel','error','-i',cikti+'.gecici.mp3','-f','f32le','-ac','1','-ar','44100','-'],capture_output=True,check=True).stdout; m=np.frombuffer(r,np.float32).astype(np.float64)
        fark=h-lufs(m,44100); yer=-1.65-tepe_db(m,44100)   # tepe sınırı her zaman önce gelir
        if yer>=-.1 and (abs(fark)<.12 or (fark>0 and yer<.05)): break
        if tur>=3:   # salınıyorsa artık yalnız kıs
            if yer>=-.1: break
            kz*=10**((yer-.03)/20); continue
        kz*=10**(min(fark,yer)/20)
    os.remove(w); os.replace(cikti+'.gecici.mp3',cikti)
    return dict(sure=len(m)/44100,lufs=float(lufs(m,44100)),tp=float(tepe_db(m,44100)),bayt=os.path.getsize(cikti),kaydir=(a0-max(0,int(on*sr)-(a-a0)))/sr,bas=max(on,0)), m
