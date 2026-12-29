"""Alımları puanla, en iyisini seç. sec.py -> secim.json, kalan.json"""
import os,sys,json,glob,re,math
KOK='/tmp/claude-0/s/466198932768/scratchpad/seslendirme'; sys.path.insert(0,KOK+'/py')
import numpy as np
from yonet import ILK,satirlar,ALT
from olc import lev,norm
REF=json.load(open(KOK+'/ref/olcu.json'))  # ses -> {gomu,f0,...}
def egilim(n):
    n=n.lower(); v=dict(f0=0,ara=0,hiz=0,sesli=0)
    def var(*k): return any(x in n for x in k)
    if var('deadpan','flat','businesslike','emotionless','matter-of-fact','bored','even,','level'): v['ara']-=1
    if var('rising','indignant','outraged','eager','bright','playful','charm','going up','raising','delight','cheer','sugary','terrified','pleading','begging','desperate','startled','alarmed','frightened','breezy','comic','exasperated','flirty','cheeky'): v['ara']+=1; v['f0']+=1
    if var('low','quiet','weary','exhausted','heavy','resigned','drowsy','hollow','dry','calm'): v['f0']-=1
    if var('whisper','barely audible','hushed'): v['sesli']-=1
    if var('slow','unhurried','weary','exhausted','drowsy','weighed','resigned','heavy'): v['hiz']-=1
    if var('quick','brisk','fast','urgent','bursting','bluffing'): v['hiz']+=1
    return {k:max(-1,min(1,x)) for k,x in v.items()}
from difflib import SequenceMatcher
def duyulan(metin,hip):
    """metindeki her kelime bu yazıda eksiksiz duyulmuş mu"""
    W=norm(metin).split(); a=''.join(W); b=norm(hip).replace(' ',''); B=SequenceMatcher(None,a,b,autojunk=False).get_matching_blocks(); c=[];i=0
    for w in W: c.append(any(m.a<=i and i+len(w)<=m.a+m.size for m in B)); i+=len(w)
    return c
def puan(x,r,grup):
    R=REF[x['ses']]; ku=[]; h=norm(x['metin'])
    N=len(h.replace(' ','')); dc=round(r['ctc_cer']*N); wv='yazi' in r; d=lev(norm(r['yazi']).replace(' ',''),h.replace(' ','')) if wv else dc
    fisil='whisper' in x['not_'].lower() or x['fis']
    # metin: Whisper birebir, ya da CTC birebir ve Whisper'da en çok 2 harf
    c1=duyulan(x['metin'],r['ctc'])
    if wv:
        c2=duyulan(x['metin'],r['yazi']); eks=[w for w,p,q in zip(h.split(),c1,c2) if not(p or q)]
        tam=not eks and d<=max(2,.12*N)
        if not tam: ku.append('yanlış duyulan: '+' '.join(eks)+f' d={d}')
    elif dc>max(2,.15*N): ku.append(f'metin ctc={dc}')
    if r['ctc_min']<-7: ku.append(f"harf {r['ctc_min']:.1f}")
    if r['on_fazla']>.30: ku.append(f"başta fazlalık {r['on_fazla']:.2f}")
    if r['art_fazla']>.45: ku.append(f"sonda fazlalık {r['art_fazla']:.2f}")
    if r.get('kes') and (r['kes']['durak']<.06 or r['kes']['dip']>-14): ku.append(f"kesim temiz değil {r['kes']}")
    if r['kirp']>0: ku.append('kırpılma')
    if not r.get('durdu',True): ku.append('durmadı')
    ust=1.9 if len(x['soz'])>40 or '…' in x['soz'] else 1.3
    if r['engece']>ust: ku.append(f"uzun boşluk {r['engece']:.2f}")
    if not 6.0<=r['hiz_net']<=22: ku.append(f"hız {r['hiz_net']:.1f}")
    if r.get('kuyruk_db',-99)>-14: ku.append(f"son kesik {r['kuyruk_db']:.0f}")
    cs=float(np.dot(r['gomu'],R['gomu'])); r['benzer']=cs
    ns=len(h)/r['hiz_net']; alt=.25 if ns<1.2 else .35 if ns<2 else .45
    if fisil: alt-=.08
    if cs<alt: ku.append(f'ses farklı {cs:.2f}')
    st=12*math.log2(r.get('f0',R['f0'])/R['f0']); r['st']=st
    if abs(st)>7: ku.append(f'perde {st:+.1f}yt')
    if r['ovr']<2.0 and not fisil: ku.append(f"gürültü {r['ovr']:.1f}")
    e=egilim(x['not_'])
    def z(k):
        v=[g.get(k,0) for g in grup]; s=np.std(v); return 0 if s<1e-6 else float(np.clip((r.get(k,0)-np.mean(v))/s,-1.5,1.5))
    P=.9*r['utmos']+.4*r['ovr']+2.5*cs+.6*max(-3,r['ctc_p'])+.12*max(-7,r['ctc_min'])
    P+=.22*(e['f0']*z('f0')+e['ara']*z('f0_ara')+e['hiz']*z('hiz_net')+e['sesli']*z('sesli_oran'))
    if e['ara']==0: P+=.10*z('f0_ara')           # düz okumaya karşı hafif tercih
    P-=.4*max(0,abs(st)-3.5)
    if r['ilk']<.02 and r.get('bas_db',-60)>-14: P-=.25; r['ani']=True    # ani başlangıç
    hz=r['hiz_net']; P-=.12*max(0,hz-17)+.12*max(0,9-hz)
    P-=.5*d+.35*sum(not q for q in c1)
    r['puan']=P; r['kusur']=ku; return P-100*len(ku)
def topla(kl='ham'):
    S={f"{x['d']}__{x['b']}_{x['i']}":dict(x,al=[]) for x in satirlar()}
    for f in glob.glob(f'{KOK}/{kl}/*.olc.json'):
        r=json.load(open(f)); k,t=r['id'].rsplit('__',1)
        j=json.load(open(f.replace('.olc.json','.json'))); r['durdu']=j['durdu']
        if k not in S or not any((j['metin'].endswith(')'+m) or j.get('soz')==m) for m in [S[k]['metin']]+ALT.get(k,[])): continue   # senaryo değiştiyse eski alım sayılmaz
        if int(t)<ILK.get(S[k]['kim'],0): continue
        r.setdefault('on_bosluk',r['ilk']); r['take']=t
        if k in S: S[k]['al'].append(r)
    return S
if __name__=='__main__':
    S=topla(); sec={};kalan=[]
    for k,x in S.items():
        if not x['al']: continue
        for r in x['al']:
            r['toplam']=puan(x,r,x['al'])
            if 'yazi' not in r: r['toplam']-=50; r['kusur']=r['kusur']+['yazıya dökülmedi']
        x['al'].sort(key=lambda r:-r['toplam']); b=x['al'][0]
        sec[k]=dict(id=b['id'],kusur=b['kusur'],puan=round(b['puan'],2),gecen=sum(not r['kusur'] for r in x['al']),n=len(x['al']))
        if b['kusur']: kalan.append(k)
        if '-v' in sys.argv or (not b['kusur'] and (b['puan']<4.6 or abs(b['st'])>4)) or b['kusur']: print(k,x['ses'],f"{sec[k]['gecen']}/{sec[k]['n']}",b['take'],f"P{b['puan']:.2f} ut{b['utmos']:.1f} cs{b['benzer']:.2f} st{b['st']:+.1f} hz{b['hiz_net']:.0f} {b['konusma']:.1f}sn",b['kusur'],'|',b.get('yazi',b['ctc']) if b['kusur'] else '')
    json.dump(sec,open(KOK+'/secim.json','w'),ensure_ascii=False,indent=0); json.dump(kalan,open(KOK+'/kalan.json','w'))
    print('satır',len(sec),'kusurlu',len(kalan))
