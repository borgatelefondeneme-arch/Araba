import sys,os,subprocess
from concurrent.futures import ThreadPoolExecutor
url,out,size=sys.argv[1],sys.argv[2],int(sys.argv[3]); P=48<<20
d=out+'.parca'; os.makedirs(d,exist_ok=True)
n=(size+P-1)//P
def al(i):
    a=i*P; b=min(size,a+P)-1; f=f'{d}/{i}'
    for _ in range(12):
        if os.path.exists(f) and os.path.getsize(f)==b-a+1: return
        subprocess.run(['curl','-L','-sS','-m','120','--speed-limit','50000','--speed-time','15','-r',f'{a}-{b}','-o',f,url])
    raise SystemExit(f'parca {i} olmadi')
with ThreadPoolExecutor(6) as e: list(e.map(al,range(n)))
with open(out,'wb') as o:
    for i in range(n):
        o.write(open(f'{d}/{i}','rb').read()); os.remove(f'{d}/{i}')
os.rmdir(d); print('ok',out,os.path.getsize(out)==size)
