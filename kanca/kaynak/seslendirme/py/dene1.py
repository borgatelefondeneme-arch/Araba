import sys,time,json,numpy as np,soundfile as sf,resource
sys.path.insert(0,'/tmp/claude-0/s/466198932768/scratchpad/seslendirme/py')
t=time.time(); from motor import *
M=Motor(is_parcacik=int(sys.argv[1])); print('yukleme',round(time.time()-t,1),'eksik',M.eksik[:5],'fazla',M.fazla[:5],'RSS',resource.getrusage(resource.RUSAGE_SELF).ru_maxrss//1024,flush=True)
B=int(sys.argv[2])
r=M.uret([dict(metin='(A young Turkish woman around 28, low-pitched, dry, guarded voice, close microphone)Anne, helvanı yaktım. Kırkında rezil ettim seni. ',tohum=k) for k in range(B)],ilerleme=True)
print({k:round(v,2) for k,v in M.sure.items()},[ (x['n'],x['durdu']) for x in r])
for i,x in enumerate(r): sf.write(f'{KOK}/w/dene_{i}.wav',x['wav'],48000)
