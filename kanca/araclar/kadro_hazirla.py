# Oyuncu ifade sayfalarını (3x2) keser, arka planı ayıklar, büyütür, yüz noktalarını çıkarır.
# Kullanım: python kadro_hazirla.py <ham klasör> <model klasörü> <çıktı klasörü> [parça no] [parça sayısı]
import sys,os,json,glob; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np; from PIL import Image; import torch, buyut
import mediapipe as mp
from mediapipe.tasks import python as mpp; from mediapipe.tasks.python import vision
ham,mod,cik=sys.argv[1:4]; pi,pn=(int(sys.argv[4]),int(sys.argv[5])) if len(sys.argv)>5 else (0,1)
torch.set_num_threads(1 if pn>1 else 4)
AD=['sakin','mutlu','ofkeli','uzgun','saskin','sinsi']; INK=np.array([26,22,28],float)
net=buyut.load('b',mod)
lm=vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=mpp.BaseOptions(model_asset_path=mod+'/face.task'),num_faces=1,min_face_detection_confidence=.2,min_face_presence_confidence=.2))
def ayikla(a):
    rgb=a[...,:3].astype(float); al=a[...,3].astype(float)/255
    if al.min()>.95:
        g=rgb[...,1]; m=np.maximum(rgb[...,0],rgb[...,2]); d=g-m
        al=1-np.clip((d-18)/(120-18),0,1); rgb[...,1]=np.where(d>0,m+np.minimum(d,6),g)
    al=np.clip((al-.04)/.92,0,1); return rgb,al
for i,f in enumerate(sorted(glob.glob(ham+'/*.png'))):
    if i%pn!=pi: continue
    kid=os.path.basename(f)[:-4]; a=np.array(Image.open(f).convert('RGBA')); H,W=a.shape[:2]; out={}
    for k in range(6):
        c,r=k%3,k//3; x0=round(c*W/3)+(3 if c else 0); x1=round((c+1)*W/3)-(3 if c<2 else 0); p=a[r*H//2:(r+1)*H//2,x0:x1]
        rgb,al=ayikla(p); comp=rgb*al[...,None]+INK*(1-al[...,None])
        big=buyut.up(net,comp.clip(0,255).astype(np.uint8)); ab=buyut.up(net,np.repeat((al*255).astype(np.uint8)[...,None],3,2))[...,0]
        ab=np.clip((ab.astype(float)-20)/(235-20),0,1)
        w,h=840,1264
        im=Image.fromarray(np.dstack([big,(ab*255).astype(np.uint8)]),'RGBA').resize((w,h),Image.LANCZOS)
        g=Image.new('RGBA',(w,h),(128,128,132,255)); g.alpha_composite(im)
        res=lm.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.array(g.convert('RGB')).copy()))
        if not res.face_landmarks: print('YÜZ YOK',kid,AD[k],flush=True); pts=None
        else:
            L=res.face_landmarks[0]; P=lambda n:[round(L[n].x,4),round(L[n].y,4)]
            pts=dict(gsol=[P(33),P(133),P(159),P(145)],gsag=[P(362),P(263),P(386),P(374)],irisSol=P(468),irisSag=P(473),agiz=[P(61),P(291),P(0),P(17),P(13),P(14)],cene=P(152),alin=P(10),burun=P(1),yanSol=P(234),yanSag=P(454))
        out[AD[k]]=pts; im.save(f'{cik}/{kid}_{AD[k]}.webp',quality=84,method=5,alpha_quality=90)
    json.dump(out,open(f'{cik}/{kid}.json','w')); print('tamam',kid,flush=True)
