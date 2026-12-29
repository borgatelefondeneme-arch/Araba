import json,shutil,os
import numpy as np
from PIL import Image,ImageFilter
K='/home/user/Araba/kanca/site/kadro/'; Y='/tmp/claude-0/s/466198932768/scratchpad/dis_yedek/'; J=json.load(open(K+'yuzler.json')); PAY={'k_nine':.05,'k_hemsire':.09,'e_dede':.1}
for o in ['k_nine','e_bez','e_dede','k_hemsire','k_bordo','e_deri','e_fume','e_mavi','e_polis','k_safir']:
    p=K+o+'_saskin.webp'
    if not os.path.exists(Y+o+'_saskin.webp'): shutil.copy(p,Y+o+'_saskin.webp')
    im=Image.open(Y+o+'_saskin.webp').convert('RGBA'); w,h=im.size; a=np.asarray(im).astype(float); g=J[o]['saskin']['agiz']; x0,x1=g[0][0]*w,g[1][0]*w; cx,hw=(x0+x1)/2,(x1-x0)/2; ust,alt=g[2][1]*h,g[3][1]*h; ort=ust+(alt-ust)*.42
    yy,xx=np.mgrid[0:h,0:w]; t=np.abs(xx-cx)/hw; rgb=a[...,:3]; mx,mn=rgb.max(-1),rgb.min(-1); l=rgb@np.array([.3,.59,.11]); sat=(mx-mn)/np.maximum(mx,1)
    # dudak parlamasi degil: ustunde koyu agiz ici olan parlak satir
    koyu=np.zeros((h,w),bool); k=max(3,int(h*.012))
    d=(l<95); c=np.cumsum(d,0); koyu[k:]=(c[k:]-c[:-k])>0
    i4,i5=g[4][1]*h,g[5][1]*h; kose=(g[0][1]+g[1][1])/2*h; kav=kose+(i5-kose)*(1-np.clip(t,0,1)**2.2); m=(t<.93)&(yy>i4+(i5-i4)*.35)&(yy<kav+hw*PAY.get(o,.07))&(l>105)&(sat<.42)&koyu
    M=Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.1)); M=np.asarray(M)/255.
    f=np.clip(.66-.62*np.clip(t,0,1)**1.6,.08,1); ic=np.array([58,22,26.])
    hedef=rgb*f[...,None]+ic*(1-f[...,None]); a[...,:3]=rgb*(1-M[...,None])+hedef*M[...,None]
    Image.fromarray(a.clip(0,255).astype('uint8'),'RGBA').save(p,quality=93,method=6,exact=True); print(o,int(m.sum()),os.path.getsize(Y+o+'_saskin.webp'),os.path.getsize(p))
