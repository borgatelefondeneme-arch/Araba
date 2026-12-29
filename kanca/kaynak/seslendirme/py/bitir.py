"""Seçilenleri depoya yaz: MP3 + kz + sesli. bitir.py bolumler  (kusursuz seçilenler; --hepsi: kusurlular da)"""
import os,sys,json,re
KOK='/tmp/claude-0/s/466198932768/scratchpad/seslendirme'; sys.path.insert(0,KOK+'/py')
from olc import *; from son import isle,tepe_db; from yonet import satirlar
KAYIT='/home/user/Araba/kanca/kaynak/ses/'; SITE='/home/user/Araba/kanca/site/'
bol=sys.argv[1].split(','); sec=json.load(open(KOK+'/secim.json')); hepsi='--hepsi' in sys.argv
OZ=json.load(open(KOK+'/ozet.json')) if os.path.exists(KOK+'/ozet.json') else {}
REF=json.load(open(KOK+'/ref/olcu.json')); O=None
torch.set_num_threads(1)
for x in satirlar():
    k=f"{x['d']}__{x['b']}_{x['i']}"
    if x['b'] not in bol or k not in sec: continue
    s=sec[k]
    if s['kusur'] and not hepsi: print('atlandi',k,s['kusur']); continue
    hedef=f"{KAYIT}{x['d']}/{x['b']}_{x['i']}.mp3"
    if OZ.get(k,{}).get('id')==s['id'] and os.path.exists(hedef): continue
    if O is None: O=Olcer(2,whisper=False,mos=False)
    fis=2.5 if x['fis'] else 1.2 if re.search('whisper|barely audible',x['not_'].lower()) else 0
    b,m=isle(f"{KOK}/ham/{s['id']}.wav",hedef,erkek=x['ses'] in('Mert','Yusuf','Halil','Tolga','Cevdet','Hikmet','Uğur'),fisilti=fis)
    y16=soxr.resample(m,44100,16000).astype(np.float32); acg,p,pm,bas,bit=O.hizala(y16,x['metin'])
    W=x['soz'].split(); assert len(W)==len(bas)==len(x['metin'].split()),(k,W,bas)
    n=80; e=np.array([np.sqrt(np.mean(y16[i:i+160]**2)+1e-13) for i in range(0,len(y16)-160,n)]); db=20*np.log10(e); on=np.where(db>np.percentile(db,95)-30)[0][0]*n/16000
    kz=[];on_=0
    for j,v in enumerate(bas):
        v=on_ if v is None else v
        v=max(0.,min(on,v)) if j==0 else max(on_+.02,v-.03)   # CTC sıçraması sesin başından ~30 ms geç gelir
        kz.append(round(float(v),2)); on_=v
    gm=O.gomu(y16); b.update(id=s['id'],kz=kz,ctc=acg,ctc_cer=cer(acg,x['metin']),ses=x['ses'],soz=x['soz'],kar=len(x['soz']),benzer=float(np.dot(gm,REF[x['ses']]['gomu'])))
    snd=parselmouth.Sound(y16.astype(np.float64),16000); f=snd.to_pitch_ac(time_step=.01,pitch_floor=60,pitch_ceiling=450).selected_array['frequency']; f=f[f>0]; b['f0']=float(np.median(f)); b['f0_10'],b['f0_90']=map(float,np.percentile(f,[10,90]))
    OZ[k]=b; json.dump(OZ,open(KOK+'/ozet.json','w'),ensure_ascii=False)
    print(k,f"{b['sure']:.2f}sn {b['lufs']:.1f}LUFS tp{b['tp']:.1f} f0 {b['f0']:.0f} cs{b['benzer']:.2f}",kz,flush=True)
def birlestir(d):
    """dosyayı o anda oku, yalnız sesli ve kz alanlarını koy, geri kalan her şeyi olduğu gibi bırak"""
    yol=f'{SITE}vitrin/{d}.json'; ham=open(yol,encoding='utf-8').read(); Y=json.loads(ham)
    sesli={q:[] for q in ('1','1a','1b')}
    for q in sesli:
        for p,P in enumerate(Y['bolumler'][q]['planlar']):
            P.pop('kz',None); k=f'{d}__{q}_{p}'
            if P.get('soz') and k in OZ and OZ[k]['soz']==P['soz'] and os.path.exists(f'{KAYIT}{d}/{q}_{p}.mp3'):
                P['kz']=OZ[k]['kz']; sesli[q].append(p); assert len(P['kz'])==len(P['soz'].split()),k
    Z={}; var='sesli' in Y
    for a,v in Y.items():
        Z[a]=sesli if a=='sesli' else v
        if a=='tema' and not var: Z['sesli']=sesli
    yeni=json.dumps(Z,ensure_ascii=False,indent=2)+('\n' if ham.endswith('\n') else '')
    duz=lambda m:m[1]+'['+re.sub(r'\s+',' ',m[2]).strip()+']'
    yeni=re.sub(r'("kz": )\[([^\]]*)\]',duz,yeni); yeni=re.sub(r'("(?:1|1a|1b)": )\[([^\]]*)\]',duz,yeni)
    E=json.loads(ham);N=json.loads(yeni)
    for D in (E,N):
        D.pop('sesli',None)
        for q in D['bolumler'].values():
            for p in q['planlar']: p.pop('kz',None)
    assert E==N
    if open(yol,encoding='utf-8').read()!=ham: return birlestir(d)
    if yeni!=ham: open(yol+'.yeni','w',encoding='utf-8').write(yeni); os.replace(yol+'.yeni',yol)
    print(d,sesli)
for d in ('sesli-mesaj','sahte-torun','yarim-tarif','eksi-bir','kareli-defter'): birlestir(d)
