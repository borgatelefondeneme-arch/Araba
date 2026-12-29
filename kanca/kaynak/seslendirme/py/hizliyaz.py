import sys; sys.path.insert(0,'/tmp/claude-0/s/466198932768/scratchpad/seslendirme/py')
from olc import *; from faster_whisper import WhisperModel
class W: pass
w=W(); w.wh=WhisperModel(KOK+'/model/whisper',device='cpu',compute_type='int8',cpu_threads=2)
for f in sys.argv[1:]:
    y,sr=sf.read(f,dtype='float32'); print(f.split('/')[-1],Olcer.yaz(w,soxr.resample(y,sr,16000).astype(np.float32)),flush=True)
