# tekrar.py cikti.json bolumler take_say [ek satırlar virgullu] : kusurlu/eksik satırlar için yeni alımlar
import sys,json,glob,re; sys.path.insert(0,'/tmp/claude-0/s/466198932768/scratchpad/seslendirme/py')
from yonet import satirlar,ALT,ON,ILK,SOYLET
KOK='/tmp/claude-0/s/466198932768/scratchpad/seslendirme'; YAS={'Nine':'elderly woman, ','Halil':'elderly man, ','Hikmet':'elderly man, '}
HO='--on' in sys.argv; sys.argv=[a for a in sys.argv if a!='--on']; bol=sys.argv[2].split(',');N=int(sys.argv[3]); ek=sys.argv[4].split(',') if len(sys.argv)>4 else []
sec=json.load(open(KOK+'/secim.json')); CFG=[2.0,1.8,2.3,2.0,1.6,2.0,2.6,1.9]; J=[]
for x in satirlar():
    k=f"{x['d']}__{x['b']}_{x['i']}"
    if x['b'] not in bol or not (k not in sec or sec[k]['kusur'] or k in ek): continue
    v=[int(f.split('__')[-1].split('.')[0]) for f in glob.glob(f'{KOK}/ham/{k}__*.json')]; a=max(max(v,default=-1)+1,ILK.get(x['kim'],0)); M=ALT.get(k,[])+[x['metin']]
    for n in range(N):
        m=M[n%len(M)] if k in ALT else x['metin']
        L=SOYLET.get(k); t=L[n%len(L)] if L else m
        not_=x['not_'] if n%3!=2 else x['not_'].split(',')[0]   # üçte birinde daha kısa not: kelimeler daha temiz çıkıyor
        on=ON.get(k,'Evet.') if HO and n%5!=4 else None
        J.append(dict(id=f'{k}__{a+n}',metin=f"({YAS.get(x['ses'],'')}{not_}){on+' ' if on else ''}{t}",soz=m,on=on,ref=f"{KOK}/ref/{x['ses']}.wav",tohum=104729+7919*(a+n)+x['i']*37+len(m),cfg=CFG[n%8],ust=int((len(m)/6.5+(4.5 if on else 3))*6.25)))
json.dump(J,open(sys.argv[1],'w'),ensure_ascii=False); print(len(J),sorted({q['id'].rsplit('__',1)[0] for q in J}))
