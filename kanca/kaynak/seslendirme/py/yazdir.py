"""Whisper aşaması: secim sırasındaki en iyi alımları yazıya döker, geçen bulunana dek sürer. yazdir.py [iplik]"""
import sys,json,os; KOK='/tmp/claude-0/s/466198932768/scratchpad/seslendirme'; sys.path.insert(0,KOK+'/py')
from sec import *; from olc import *
from faster_whisper import WhisperModel
T=int(sys.argv[1]); en=int(sys.argv[2]) if len(sys.argv)>2 else 3
class W: pass
w=W(); w.wh=WhisperModel(KOK+'/model/whisper',device='cpu',compute_type='int8',cpu_threads=T); S=topla()
for k,x in S.items():
    for _ in range(en):
        if not x['al']: break
        for r in x['al']: r['toplam']=puan(x,r,x['al'])
        x['al'].sort(key=lambda r:-r['toplam']); b=x['al'][0]
        if b['kusur'] or 'yazi' in b: break
        y,sr=sf.read(f"{KOK}/ham/{b['id']}.wav",dtype='float32'); y16=soxr.resample(y,sr,16000).astype(np.float32)
        b['yazi']=Olcer.yaz(w,y16); b['cer']=cer(b['yazi'],x['metin']); b['wer']=wer(b['yazi'],x['metin'])
        f=f"{KOK}/ham/{b['id']}.olc.json"; r=json.load(open(f)); r.update(yazi=b['yazi'],cer=b['cer'],wer=b['wer']); json.dump(r,open(f,'w'),ensure_ascii=False)
        print(b['id'],round(b['cer'],2),b['yazi'],flush=True)
print('yazdir bitti')
