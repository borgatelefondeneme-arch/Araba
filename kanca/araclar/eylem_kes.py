# Eylem resimlerinde özneyi arka plandan ayırır: sahne kendi mekânının önünde görünsün.
# Maskeler (kaynak/plan_maske) BiRefNet_lite ile çıkarıldı; burada eksikleri elle tamamlanır. python araclar/eylem_kes.py
import numpy as np,cv2; from PIL import Image
K='kaynak/plan/'; M='kaynak/plan_maske/'
def ac(n): return np.array(Image.open(K+n+'.webp').convert('RGB')),np.array(Image.open(M+n+'.png').convert('L')).astype(np.float32)/255
def yaz(n,a,m):
    m=np.clip((m-.12)/.76,0,1); s=cv2.erode(m,np.ones((3,3))); m=cv2.GaussianBlur(np.minimum(m,s*.6+m*.4),(0,0),.8)
    # kenar rengi eski arka planı taşımasın: dolu bölgenin rengi dışa doğru yayılır
    ic=(m>.93).astype(np.float32); b=a.astype(np.float32)*ic[...,None]; w=ic.copy(); r=a.astype(np.float32).copy()
    for sg in (2,5,14): bb=cv2.GaussianBlur(b,(0,0),sg); ww=cv2.GaussianBlur(w,(0,0),sg); d=bb/np.maximum(ww,1e-4)[...,None]; k=(ic<.5)&(ww>.02); r[k]=d[k]; b=np.where(k[...,None],r,b); w=np.where(k,1,w); ic=np.maximum(ic,k)
    Image.fromarray(np.dstack([np.clip(r,0,255),m*255]).astype(np.uint8),'RGBA').save('site/plan/'+n+'.webp',quality=84,method=6,alpha_quality=90); print(n,m.mean().round(3))
for n in ['anahtarver','bilek','elsik','ense','enseiz','yuzukcikar','kucak','omuzael','yirtma']: a,m=ac(n); yaz(n,a,m)
# el ele: çay bardağı çıkarılır, açık renk örgü kol koyulaştırılır ki kimin olduğu belli olmasın
a,m=ac('elele'); H,W=m.shape; m[:int(H*.49),int(W*.655):]=0; f=a.astype(np.float32); k=np.clip((82-(f[...,0]-f[...,2]))/18,0,1); yy,xx=np.mgrid[0:H,0:W]; k*=(xx<W*.345)&(yy<H*.62)&(yy>H*.2)&~((xx>W*.225)&(yy>H*.44)); k=cv2.GaussianBlur(cv2.morphologyEx(k.astype(np.float32),cv2.MORPH_CLOSE,np.ones((9,9))),(0,0),1.5)[...,None]; g=f.mean(-1,keepdims=True); a=np.clip(f*(1-k)+(g*np.array([.36,.33,.36]))*k,0,255).astype(np.uint8); yaz('elele',a,m)
a,m=ac('sarilma'); H,W=m.shape   # paltonun alt solu maskede eksik
for y in range(int(H*.55),H):
    s=np.where(m[y,:int(W*.93)]>.5)[0]
    if len(s): m[y,:s.max()]=1
yaz('sarilma',a,m)
a,m=ac('bossandalye'); m[:int(m.shape[0]*.2)]=0; yaz('bossandalye',a,m)
a,m=ac('ikicay'); yaz('ikicay',a,m)
# para sayan: lamba ve yüz kadraj dışında kalır; koyu ceket maskede eksik, elle tamamlanır
a,m=ac('parasay'); H,W=m.shape; P=np.array([(.34,.0),(.3,.09),(.12,.17),(.07,.33),(0,.42),(0,.5),(1,.5),(1,.4),(.95,.33),(.89,.17),(.7,.09),(.66,.0)])*[W,H]
g=np.zeros((H,W),np.uint8); cv2.fillPoly(g,[P.astype(np.int32)],255); g=cv2.GaussianBlur(g,(0,0),3).astype(np.float32)/255; m[:int(H*.12)]=0; m=np.maximum(m,g); m[:int(H*.078)]=0; yaz('parasay',a,m)
