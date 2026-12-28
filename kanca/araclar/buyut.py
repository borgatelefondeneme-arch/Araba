import torch,torch.nn as nn,torch.nn.functional as F,numpy as np
class RDB(nn.Module):
    def __init__(s,n=64,g=32):
        super().__init__()
        s.conv1=nn.Conv2d(n,g,3,1,1);s.conv2=nn.Conv2d(n+g,g,3,1,1);s.conv3=nn.Conv2d(n+2*g,g,3,1,1);s.conv4=nn.Conv2d(n+3*g,g,3,1,1);s.conv5=nn.Conv2d(n+4*g,n,3,1,1);s.l=nn.LeakyReLU(0.2,True)
    def forward(s,x):
        a=s.l(s.conv1(x));b=s.l(s.conv2(torch.cat((x,a),1)));c=s.l(s.conv3(torch.cat((x,a,b),1)));d=s.l(s.conv4(torch.cat((x,a,b,c),1)));e=s.conv5(torch.cat((x,a,b,c,d),1));return e*0.2+x
class RRDB(nn.Module):
    def __init__(s): super().__init__(); s.rdb1=RDB();s.rdb2=RDB();s.rdb3=RDB()
    def forward(s,x): return s.rdb3(s.rdb2(s.rdb1(x)))*0.2+x
class RRDBNet(nn.Module):
    def __init__(s,nb=6):
        super().__init__(); n=64
        s.conv_first=nn.Conv2d(3,n,3,1,1); s.body=nn.Sequential(*[RRDB() for _ in range(nb)]); s.conv_body=nn.Conv2d(n,n,3,1,1)
        s.conv_up1=nn.Conv2d(n,n,3,1,1); s.conv_up2=nn.Conv2d(n,n,3,1,1); s.conv_hr=nn.Conv2d(n,n,3,1,1); s.conv_last=nn.Conv2d(n,3,3,1,1); s.l=nn.LeakyReLU(0.2,True)
    def forward(s,x):
        f=s.conv_first(x); f=f+s.conv_body(s.body(f)); f=s.l(s.conv_up1(F.interpolate(f,scale_factor=2))); f=s.l(s.conv_up2(F.interpolate(f,scale_factor=2))); return s.conv_last(s.l(s.conv_hr(f)))
class SRVGG(nn.Module):
    def __init__(s,n=64,nc=16):
        super().__init__(); b=[nn.Conv2d(3,n,3,1,1),nn.PReLU(n)]
        for _ in range(nc): b+=[nn.Conv2d(n,n,3,1,1),nn.PReLU(n)]
        b.append(nn.Conv2d(n,48,3,1,1)); s.body=nn.ModuleList(b)
    def forward(s,x):
        o=x
        for l in s.body:o=l(o)
        return F.pixel_shuffle(o,4)+F.interpolate(x,scale_factor=4,mode='nearest')
def load(kind,dl):
    if kind=='b': m=RRDBNet(); w=torch.load(dl+'/anime6b.pth',map_location='cpu',weights_only=True)
    else: m=SRVGG(); w=torch.load(dl+'/animevideo.pth',map_location='cpu',weights_only=True)
    m.load_state_dict(w.get('params_ema',w.get('params',w)),strict=True); return m.eval()
@torch.inference_mode()
def up(m,rgb): # HxWx3 uint8
    x=torch.from_numpy(rgb.astype(np.float32)/255).permute(2,0,1)[None]
    y=m(x)[0].clamp(0,1).permute(1,2,0).numpy(); return (y*255+.5).astype(np.uint8)
