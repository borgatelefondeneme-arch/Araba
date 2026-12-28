# Mekân resimlerini webp'ye çevirir ve derinlik haritası üretir (yakın=beyaz).
import sys,os,glob,numpy as np,onnxruntime as ort; from PIL import Image,ImageFilter
ham,mod,cik=sys.argv[1:4]; s=ort.InferenceSession(mod+'/depth.onnx'); n=s.get_inputs()[0].name
for f in sorted(glob.glob(ham+'/*.png')):
    k=os.path.basename(f)[:-4]; im=Image.open(f).convert('RGB'); im.save(f'{cik}/{k}.webp',quality=82,method=5)
    x=np.array(im.resize((518,770),Image.BICUBIC),np.float32)/255; x=(x-[.485,.456,.406])/[.229,.224,.225]
    d=s.run(None,{n:x.transpose(2,0,1)[None].astype(np.float32)})[0].squeeze(); lo,hi=np.percentile(d,1),np.percentile(d,99); d=np.clip((d-lo)/(hi-lo),0,1)
    Image.fromarray((d*255).astype(np.uint8)).resize((340,510),Image.LANCZOS).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.6)).save(f'{cik}/{k}_d.webp',quality=80); print(k,flush=True)
