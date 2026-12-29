import sys,time
sys.path.insert(0,'/tmp/claude-0/s/466198932768/scratchpad/seslendirme/py')
from motor import *; import glob,torch.profiler as tp
torch.set_num_threads(1); yol=KOK+'/model/vox'
cfg=VoxCPMConfig.model_validate_json(open(yol+'/config.json').read())
v=AudioVAEV2(config=cfg.audio_vae_config); ck=torch.load(yol+'/audiovae.pth',map_location='cpu',weights_only=True); v.load_state_dict(ck.get('state_dict',ck),strict=False); v=v.float().eval()
from torch.nn.utils import remove_weight_norm
x=torch.from_numpy(np.load(sorted(glob.glob(KOK+'/ref/aday/*1.gz.npy'))[0]).astype(np.float32))[:12]; z=x.reshape(-1,64).T[None]
@torch.inference_mode()
def o(ad,f):
    f(); a=time.process_time();b=time.time(); y=f(); print(ad,'cpu',round(time.process_time()-a,2),'duvar',round(time.time()-b,2),'ses',y.shape[-1]/48000,flush=True); return y.float().squeeze()
y0=o('fp32',lambda:v.decode(z))
n=0
for m in v.modules():
    try: remove_weight_norm(m); n+=1
    except Exception: pass
print('wn',n); y1=o('wn yok',lambda:v.decode(z))
snr=lambda a,b:float(10*torch.log10((a**2).mean()/((a-b)**2).mean()))
print('snr',snr(y0,y1))
with torch.inference_mode(), tp.profile(activities=[tp.ProfilerActivity.CPU]) as p: v.decode(z)
print(p.key_averages().table(sort_by='self_cpu_time_total',row_limit=8,max_name_column_width=40)[:1800])
def bf():
    with torch.autocast('cpu',dtype=torch.bfloat16): return v.decode(z)
y2=o('bf16',bf); print('snr bf16',snr(y0,y2))
