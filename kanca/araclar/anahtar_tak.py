"""Avuca bırakılan anahtarı, hikâyedeki kırmızı ipli anahtarla değiştirir (eylem_kes.py çalıştıktan sonra bir kez)."""
from PIL import Image, ImageFilter
import numpy as np
import os; K=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','')
a=Image.open(K+'site/plan/anahtarver.webp').convert('RGBA'); b=Image.open(K+'site/esya/anahtar.webp').convert('RGBA')
m=np.array(a); r,g,bl=[m[...,i].astype(int) for i in range(3)]
el=m.copy(); y,x=np.mgrid[:1536,:1024]
kutu=(x>450)&(x<600)&(y>404)&(y<645)
el[kutu,3]=0
# parmak ucuna yakın anahtar başı: sarı-kahve ve parmaktan aşağıda
el=Image.fromarray(el)
s=.45; k=b.resize((int(900*s),int(900*s)),Image.LANCZOS); bas=(205*2*s,142*2*s)
k=k.rotate(26,resample=Image.BICUBIC,center=bas,expand=False) if False else k
pad=Image.new('RGBA',(1024,1536)); ox,oy=506,418
pad.paste(k,(int(ox-bas[0]),int(oy-bas[1])))
pad=pad.rotate(38,resample=Image.BICUBIC,center=(ox,oy))
o=Image.new('RGBA',(1024,1536)); o.alpha_composite(pad); o.alpha_composite(el)

o.save(K+'site/plan/anahtarver.webp',quality=86,method=6,alpha_quality=90)
