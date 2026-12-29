"""Son dosyaların uçtan uca denetimi (yayındaki MP3'ler üzerinden)."""
import sys,json,subprocess,collections; sys.path.insert(0,'/tmp/claude-0/s/466198932768/scratchpad/seslendirme/py')
from olc import *; from son import lufs,tepe_db; from yonet import satirlar
from faster_whisper import WhisperModel
KAYIT='/home/user/Araba/kanca/kaynak/ses/'; SITE='/home/user/Araba/kanca/site/'; T=int(sys.argv[1]); D=KOK+'/denetim.json'; Q=json.load(open(D)) if os.path.exists(D) else {}
class W: pass
w=W(); w.wh=WhisperModel(KOK+'/model/whisper',device='cpu',compute_type='int8',cpu_threads=T); OZ=json.load(open(KOK+'/ozet.json'))
for x in satirlar():
    k=f"{x['d']}__{x['b']}_{x['i']}"; f=f"{KAYIT}{x['d']}/{x['b']}_{x['i']}.mp3"
    OZ=json.load(open(KOK+'/ozet.json'))
    if not os.path.exists(f) or k not in OZ: print('DOSYA YOK',k); continue
    import hashlib; md=hashlib.md5(open(f,'rb').read()).hexdigest()
    if Q.get(k,{}).get('md')==md: continue
    r=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-f','f32le','-ac','1','-ar','44100','-'],capture_output=True,check=True).stdout; m=np.frombuffer(r,np.float32)
    y=soxr.resample(m,44100,16000).astype(np.float32); t=Olcer.yaz(w,y); n=int(.005*44100)
    e=20*np.log10(np.array([np.sqrt(np.mean(m[i:i+n]**2)+1e-12) for i in range(0,len(m)-n,n)])); a=np.where(e>np.percentile(e,95)-35)[0]
    Q[k]=dict(md=md,id=OZ[k]['id'],yazi=t,cer=cer(t,x['soz']),wer=wer(t,x['soz']),nk=len(norm(x['soz']).split()),hk=round(wer(t,x['soz'])*len(norm(x['soz']).split())),sure=len(m)/44100,lufs=float(lufs(m.astype(float),44100)),tp=float(tepe_db(m.astype(float),44100)),bas=float(a[0]*.005),son=float(len(m)/44100-(a[-1]+1)*.005),bayt=os.path.getsize(f),kim=x['kim'],b=x['b'],d=x['d'],soz=x['soz'])
    json.dump(Q,open(D,'w'),ensure_ascii=False)
    for a,b in SOY.items():
        if a in x['soz'].lower() and a not in t.lower(): Q[k]['gevsek']=f'{a} yerine {b} duyuldu, hata sayılmadı'; print(k,Q[k]['gevsek'],'|',t)
    if Q[k]['hk']: print(k,Q[k]['hk'],'|',x['soz'],'|',t,flush=True)
print('gevşek sayılan:',[k for k,q in Q.items() if q.get('gevsek')])
print('kelime hatası',sum(q['hk'] for q in Q.values()),'/',sum(q['nk'] for q in Q.values()),'dosya',len(Q),'bayt',sum(q['bayt'] for q in Q.values()))
print('LUFS',min(q['lufs'] for q in Q.values()),max(q['lufs'] for q in Q.values()),'TP en çok',max(q['tp'] for q in Q.values()),'baş',min(q['bas'] for q in Q.values()),max(q['bas'] for q in Q.values()),'son',min(q['son'] for q in Q.values()),max(q['son'] for q in Q.values()))
c=collections.defaultdict(list); s=collections.defaultdict(float)
for k,q in Q.items(): c[q['kim']].append((OZ[k]['f0'],OZ[k]['f0_10'],OZ[k]['f0_90'],OZ[k]['benzer'])); s[q['d'],q['b']]+=q['sure']
for a,v in c.items(): v=np.array(v); print(f"{a}: {len(v)} satır, orta perde {np.median(v[:,0]):.0f} Hz (satırlar {v[:,0].min():.0f}-{v[:,0].max():.0f}), konuşma aralığı {np.median(v[:,1]):.0f}-{np.median(v[:,2]):.0f}, benzerlik {v[:,3].mean():.2f} (en az {v[:,3].min():.2f})")
for a,v in s.items(): print(a,round(v,1),'sn')
