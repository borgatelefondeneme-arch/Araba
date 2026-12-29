# isler_uret.py cikti.json bolumler(virgullu) take_sayisi [ilk_take_no]
import sys,json; sys.path.insert(0,'/tmp/claude-0/s/466198932768/scratchpad/seslendirme/py')
from yonet import satirlar,KISI
KOK='/tmp/claude-0/s/466198932768/scratchpad/seslendirme'
bol=sys.argv[2].split(','); N=int(sys.argv[3]); a=int(sys.argv[4]) if len(sys.argv)>4 else 0; DZ=sys.argv[5].split(',') if len(sys.argv)>5 else None
CFG=[2.0,2.0,2.5,2.0,1.7,2.3,2.0,2.8]; YAS={'Nine':'elderly woman, ','Halil':'elderly man, ','Hikmet':'elderly man, '}
J=[]
for x in satirlar():
    if x['b'] not in bol or (DZ and x['d'] not in DZ): continue
    for k in range(a,a+N):
        J.append(dict(id=f"{x['d']}__{x['b']}_{x['i']}__{k}",metin=f"({YAS.get(x['ses'],'')}{x['not_']}){x['metin']}",soz=x['metin'],ref=f"{KOK}/ref/{x['ses']}.wav",tohum=7919*(k+1)+31*x['i']+ord(x['b'][-1])+len(x['soz']),cfg=CFG[k%8],ust=int((len(x['soz'])/6.5+3)*6.25),sira=bol.index(x['b'])))
json.dump(J,open(sys.argv[1],'w'),ensure_ascii=False); print(len(J))
