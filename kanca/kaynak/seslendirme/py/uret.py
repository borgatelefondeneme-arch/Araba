"""Kullanım: uret.py isler.json cikti_klasoru isci_sayisi [batch]. Kaldığı yerden sürer."""
import sys,os,json,time,gc
open('/proc/self/oom_score_adj','w').write('700')
sys.path.insert(0,'/tmp/claude-0/s/466198932768/scratchpad/seslendirme/py')
from motor import *
import soundfile as sf, librosa
isler=json.load(open(sys.argv[1])); cik=sys.argv[2]; W=int(sys.argv[3]); BB=int(sys.argv[4]) if len(sys.argv)>4 else 8
os.makedirs(cik,exist_ok=True)
isler=[q for q in isler if not os.path.exists(f"{cik}/{q['id']}.wav")]
if not isler: print('is yok'); sys.exit()
t0=time.time(); M=Motor(is_parcacik=1); print('yuklendi',round(time.time()-t0,1),'is',len(isler),flush=True)
ref={}
yarim=[q for q in isler if os.path.exists(f"{cik}/{q['id']}.gz.npy")]
for q in yarim:
    y=M.vae_coz(torch.from_numpy(np.load(f"{cik}/{q['id']}.gz.npy").astype(np.float32))); sf.write(f"{cik}/{q['id']}.t.wav",y,48000,subtype='FLOAT'); os.replace(f"{cik}/{q['id']}.t.wav",f"{cik}/{q['id']}.wav")
isler=[q for q in isler if q not in yarim]
if yarim: print('yarim kalan cozuldu',len(yarim),flush=True)
for r in sorted({q['ref'] for q in isler if q.get('ref')}):
    y,_=librosa.load(r,sr=16000,mono=True); ref[r]=M.ref_kodla(y)
onc=sorted({q.get('sira',0) for q in isler}); parti=[]
for o in onc:
    g=sorted([q for q in isler if q.get('sira',0)==o],key=lambda q:-q['ust'])
    parti+=[g[i:i+BB] for i in range(0,len(g),BB)]
import threading
kilit=threading.Lock(); sira=iter(range(len(parti))); hata=[]
def isci(w):
    torch.set_num_threads(1)
    while True:
        with kilit: n=next(sira,None)
        if n is None: return
        atla=set(json.load(open(KOK+'/atla.json'))) if os.path.exists(KOK+'/atla.json') else set()
        g=[q for q in parti[n] if q['id'] not in atla]; t=time.time()
        if not g: continue
        def bit(j,x,d): np.save(f"{cik}/{g[j]['id']}.gz.npy",x.float().numpy().astype(np.float16)); json.dump(dict(id=g[j]['id'],n=len(x),durdu=d,tohum=g[j].get('tohum'),cfg=g[j].get('cfg',2.0),metin=g[j]['metin'],soz=g[j]['soz'],on=g[j].get('on')),open(f"{cik}/{g[j]['id']}.json",'w'),ensure_ascii=False)
        def coz(j,y): f=f"{cik}/{g[j]['id']}.wav"; sf.write(f[:-4]+'.t.wav',y,48000,subtype='FLOAT'); os.replace(f[:-4]+'.t.wav',f)
        try: son,su=M.uret([dict(q,ref=ref.get(q.get('ref'))) for q in g],adim=g[0].get('adim',10),bitince=bit,cozunce=coz)
        except Exception as e:
            import traceback; traceback.print_exc(); hata.append(n); continue
        print(f"[{w}] parti {n+1}/{len(parti)} b={len(g)} {time.time()-t:.0f}s ses={su['ses']:.0f}s vae={su['vae']:.0f}s",flush=True)
T=[threading.Thread(target=isci,args=(w,)) for w in range(W)]
[x.start() for x in T]; [x.join() for x in T]
print('bitti',round(time.time()-t0),'hatali parti',hata,flush=True)
