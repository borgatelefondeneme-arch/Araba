import json,glob,numpy as np,sys
K='/tmp/claude-0/s/466198932768/scratchpad/seslendirme/ref/'; O=json.load(open(K+'olcu.json')); O.pop(sys.argv[2],None)
for f in sorted(glob.glob(K+f'aday/{sys.argv[1]}_*.olc.json')):
    r=json.load(open(f)); g=np.array(r['gomu']); s=sorted(((round(float(g@np.array(v['gomu'])),2),b) for b,v in O.items()),reverse=True)[:3]
    print(f"{r['id']:10s} f0 {r['f0']:4.0f} [{r['f0_10']:.0f}-{r['f0_90']:.0f}] hnr {r['hnr']:4.1f} ut {r['utmos']:.2f} ovr {r['ovr']:.2f} hız {r['hiz_net']:4.1f} boş {r['engece']:.2f} ctc {r['ctc_cer']:.2f} min {r['ctc_min']:.1f} kırp {r['kirp']} müz {float(g@np.array(O['Müzeyyen']['gomu'])):.2f} {s} | {r['ctc'][:60]}")
