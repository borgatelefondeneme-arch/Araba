# Yüzey dokuları: 3x2 sayfadan kesilir, büyütülür, altyazı okunsun diye hafif koyulaştırılır.
# kullanım: python araclar/yuzey.py <sayfa.png> <model klasörü> <çıktı klasörü>
import sys,numpy as np; sys.path.insert(0,'araclar')
import buyut; from PIL import Image,ImageEnhance
a=np.array(Image.open(sys.argv[1]).convert('RGB')); net=buyut.load('b',sys.argv[2]); s=a.shape[1]/3
P={'tas':(0,122,506,.8),'formika':(1,121,506,.72),'musamba':(2,120,506,.8),'mermer':(0,616,1018,.62),'tezgah':(1,609,1018,.74),'tasit':(2,597,940,.9)}
for ad,(c,y0,y1,k) in P.items():
    x0,x1=int(c*s)+8,int((c+1)*s)-8; p=Image.fromarray(buyut.up(net,a[y0:y1,x0:x1])); w=800; h=round(w*p.height/p.width); p=p.resize((w,h),Image.LANCZOS)
    g=np.asarray(p).astype(np.float32)*k; v=np.linspace(1,.8,h)[:,None,None]; Image.fromarray(np.clip(g*v,0,255).astype(np.uint8)).save(f'{sys.argv[3]}/y_{ad}.webp',quality=80,method=6); print(ad,w,h)
