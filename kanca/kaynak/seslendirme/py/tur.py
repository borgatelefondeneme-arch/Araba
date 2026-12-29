"""tur.py cikti.json zayif_mi : kusurlu satırlar 8 alım; zayıf=1 ise güçsüz seçilenlere bir kez 4 alım. Eski dizilerden başlar."""
import sys,json,os,subprocess,collections
sys.path.insert(0,'/tmp/claude-0/s/466198932768/scratchpad/seslendirme/py')
from sec import *; from olc import *
S=topla(); sec=json.load(open(KOK+'/secim.json')); gz=set(json.load(open(KOK+'/zayif_yapildi.json'))) if os.path.exists(KOK+'/zayif_yapildi.json') else set()
kus=[k for k in S if k not in sec or sec[k]['kusur']]; zay=[]
if sys.argv[2]=='1':
    for k,v in sec.items():
        if v['kusur'] or k in gz: continue
        r=next(a for a in S[k]['al'] if a['id']==v['id']); puan(S[k],r,S[k]['al']); h=norm(S[k]['metin']).replace(' ','')
        d=lev(norm(r['yazi']).replace(' ',''),h)
        if v['puan']<4.0 or abs(r['st'])>4.6 or d>0: zay.append(k); print('zayif',k,v['puan'],round(r['st'],1),d,r['yazi'])
    json.dump(sorted(gz|set(zay)),open(KOK+'/zayif_yapildi.json','w'))
subprocess.run([sys.executable,'-I',KOK+'/py/tekrar.py',KOK+'/w/tur.json','1,1a,1b','8',','.join(zay) or '-','--on'],check=True,stdout=subprocess.DEVNULL)
SI={d:i for i,d in enumerate(('sahte-torun','sesli-mesaj','yarim-tarif','eksi-bir','kareli-defter'))}; J=[]; c=collections.Counter()
for q in json.load(open(KOK+'/w/tur.json')):
    k=q['id'].rsplit('__',1)[0]; c[k]+=1
    if k in zay and c[k]>4: continue
    q['sira']=(10 if k in zay else 0)+SI[k.split('__')[0]]; J.append(q)
if '--q5' in sys.argv:
    R=[q for q in json.load(open(KOK+'/q5.json')) if not os.path.exists(f"{KOK}/ham/{q['id']}.wav") and q['id'].rsplit('__',1)[0] in S and q['soz']==S[q['id'].rsplit('__',1)[0]]['metin']]
    Z={q['id'].rsplit('__',1)[0] for q in R}; J=[q for q in J if q['sira']%10<3 or (not S[q['id'].rsplit('__',1)[0]]['al'] and q['id'].rsplit('__',1)[0] not in Z)]
    for q in R: q['sira']=SI[q['id'].split('__')[0]]; J.append(q)
json.dump(J,open(sys.argv[1],'w'),ensure_ascii=False); print(len(J),'alım; kusurlu',kus,'; zayif',len(zay))
