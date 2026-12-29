import sys,json; sys.path.insert(0,'/tmp/claude-0/s/466198932768/scratchpad/seslendirme/py')
import numpy as np,soundfile as sf
from son import *
SEC=dict(Defne='Defne_00',Nalan='Nalan_00',Deniz='Deniz_11',Nine='Nine_10',Mert='Mert_00',Handan='Handan_11',Cemre='Cemre_10',Yusuf='Yusuf_00',Halil='Halil_10',Tolga='Tolga_03',İpek='İpek_02',Cevdet='Cevdet_02',Hikmet='Hikmet_02',Mualla='Mualla_13',Müzeyyen='Müzeyyen_13',Leman='LemanB_15',Uğur='Uğur_00')
KIRP={'Mualla':2}   # referansın ilk kelimeleri bozuk söylenmiş: baştan bu kadar kelime atılır
if len(sys.argv)>1: SEC={k:v for k,v in SEC.items() if k in sys.argv[1:]}
O=json.load(open(KOK+'/ref/olcu.json')) if os.path.exists(KOK+'/ref/olcu.json') else {}
for k,v in SEC.items():
    y,sr=sf.read(f'{KOK}/ref/aday/{v}.wav'); y=sosfiltfilt(butter(1,60,'hp',fs=sr,output='sos'),y); a,b=sinir(y,sr); y=y[max(0,a-int(.05*sr)):min(len(y),b+int(.1*sr))]
    if k in KIRP: b0=json.load(open(f'{KOK}/ref/aday/{v}.olc.json'))['bas'][KIRP[k]]; y=y[int((b0-.12)*sr)-max(0,a-int(.05*sr)):]; print(k,'kırpıldı',b0)
    y=np.pad(y,(int(.1*sr),int(.15*sr))); y*=10**((-20-lufs(y,sr))/20)
    p=np.abs(y).max(); y=y if p<.95 else y*.95/p
    sf.write(f'{KOK}/ref/{k}.wav',y.astype(np.float32),sr,subtype='FLOAT'); r=json.load(open(f'{KOK}/ref/aday/{v}.olc.json')); O[k]=dict(aday=v,gomu=r['gomu'],f0=r['f0'],f0_ara=r['f0_ara'],hiz=r['hiz_net'],hnr=r['hnr'],istem=json.load(open(f'{KOK}/ref/aday/{v}.json'))['metin']); print(k,v,round(len(y)/sr,1),round(p,2))
json.dump(O,open(KOK+'/ref/olcu.json','w'),ensure_ascii=False)
import itertools
A=list(O); print('yakınlık:',[(a,b,round(float(np.dot(O[a]['gomu'],O[b]['gomu'])),2)) for a,b in [('Defne','Nalan'),('Defne','Deniz'),('Nalan','Deniz'),('Nine','Handan'),('Nine','Defne'),('Nine','Nalan'),('Mert','Nine'),('Yusuf','Halil'),('Cemre','Defne')]])
