import sys,numpy as np,soundfile as sf
for f in sys.argv[1:]:
    y,sr=sf.read(f); n=int(.02*sr); e=[20*np.log10(np.sqrt((y[i:i+n]**2).mean())+1e-9) for i in range(0,len(y)-n+1,n)]; t=np.percentile(e,95)
    print(f[-14:],round(len(y)/sr,2),'bas',[round(x-t) for x in e[:8]],'son',[round(x-t) for x in e[-12:]])
