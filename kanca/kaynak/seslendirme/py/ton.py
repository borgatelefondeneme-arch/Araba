import sys,numpy as np,soundfile as sf
for f in sys.argv[1:]:
    y,sr=sf.read(f); 
    if y.ndim>1:y=y.mean(1)
    n=8192; w=np.hanning(n); S=np.array([np.abs(np.fft.rfft(y[i:i+n]*w))**2 for i in range(0,len(y)-n,n//4)])
    m=np.percentile(S,10,axis=0); d=10*np.log10(m+1e-20)-10*np.log10(np.convolve(m,np.ones(61)/61,'same')+1e-20)
    fr=np.fft.rfftfreq(n,1/sr); ix=np.argsort(-d[fr>100])[:5]+np.sum(fr<=100)
    tot=10*np.log10(S.mean(0).sum()); print(f[-14:],[(round(fr[i]),round(d[i],1),round(10*np.log10(m[max(0,i-3):i+4].sum())-tot,1)) for i in ix], 'rms',round(20*np.log10(np.sqrt((y**2).mean())),1))
