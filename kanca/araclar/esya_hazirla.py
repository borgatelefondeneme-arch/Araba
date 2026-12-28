# Nesne sayfasını (3x3) keser, telefon ekranındaki yeşili karartır, mektubu dönüştürür.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,torch,buyut; from PIL import Image
ham,mod,cik=sys.argv[1:4]; torch.set_num_threads(2); net=buyut.load('v',mod)
AD=['yuzuk','anahtar','zarf','dosya','kolye','patik','saat','usb','foto']
a=np.array(Image.open(ham+'/esyalar.png').convert('RGBA')); H=a.shape[0]
for i,ad in enumerate(AD):
    c,r=i%3,i//3; p=a[round(r*H/3):round((r+1)*H/3),round(c*H/3):round((c+1)*H/3)]; al=np.clip((p[...,3]/255-.04)/.92,0,1); comp=p[...,:3]*al[...,None]+np.array([26,22,28])*(1-al[...,None])
    big=buyut.up(net,comp.astype(np.uint8)); ab=buyut.up(net,np.repeat((al*255).astype(np.uint8)[...,None],3,2))[...,0]; ab=np.clip((ab.astype(float)-20)/215,0,1)
    Image.fromarray(np.dstack([big,(ab*255).astype(np.uint8)]),'RGBA').resize((900,900),Image.LANCZOS).save(f'{cik}/{ad}.webp',quality=86,method=5)
t=np.array(Image.open(ham+'/telefon.png').convert('RGB')).astype(float); d=t[...,1]-np.maximum(t[...,0],t[...,2]); m=d>60; ys,xs=np.where(m); print('ekran',xs.min()/t.shape[1],ys.min()/t.shape[0],xs.max()/t.shape[1],ys.max()/t.shape[0],t.shape)
k=np.clip(d/90,0,1)[...,None]; mx=np.maximum(t[...,0],t[...,2]); t[...,1]=np.where(d>0,mx+np.minimum(d,8),t[...,1]); t=t*(1-k)+np.array([20,10,15])*k; Image.fromarray(t.astype(np.uint8)).save(cik+'/telefon.webp',quality=84,method=5)
Image.open(ham+'/mektup.png').convert('RGB').save(cik+'/mektup.webp',quality=84,method=5)
