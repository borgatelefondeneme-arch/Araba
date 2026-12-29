import sys,time
sys.path.insert(0,'/tmp/claude-0/s/466198932768/scratchpad/seslendirme/py')
from motor import *
import torch.profiler as tp
M=Motor(is_parcacik=1); print('ok',flush=True)
d=M.m.feat_decoder.estimator
with torch.inference_mode():
  for B in (2,8,16,32):
    x=torch.randn(B,64,4).bfloat16(); mu=torch.randn(B,2048).bfloat16(); t=torch.ones(B).bfloat16()
    d(x,mu,t,x,t); t0=time.time(); c0=time.process_time()
    for _ in range(3): d(x,mu,t,x,t)
    print('dit B',B,round((time.time()-t0)/3,3),'cpu',round((time.process_time()-c0)/3,3),flush=True)
  for B in (1,4,8,16):
    K=torch.zeros(2,28,B,2,200,128).bfloat16(); mk=torch.ones(B,200,dtype=torch.bool); x=torch.randn(B,2048).bfloat16()
    M._adim(M.m.base_lm,x,K,mk,150,torch.full((B,),150)); t0=time.time();c0=time.process_time()
    for _ in range(3): M._adim(M.m.base_lm,x,K,mk,150,torch.full((B,),150))
    print('lm B',B,round((time.time()-t0)/3,3),'cpu',round((time.process_time()-c0)/3,3),flush=True)
  x=torch.randn(12,4,64); t0=time.time();c0=time.process_time(); M.vae_coz(x); print('vae 12 kare',round(time.time()-t0,2),round(time.process_time()-c0,2),flush=True)
  x=torch.randn(16,64,4).bfloat16(); mu=torch.randn(16,2048).bfloat16(); t=torch.ones(16).bfloat16()
  with tp.profile(activities=[tp.ProfilerActivity.CPU]) as p: d(x,mu,t,x,t)
  print(p.key_averages().table(sort_by='self_cpu_time_total',row_limit=12,max_name_column_width=40)[:2600])
