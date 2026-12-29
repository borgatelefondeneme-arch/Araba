import json,glob,numpy as np
R=[json.load(open(f)) for f in sorted(glob.glob('/tmp/claude-0/s/466198932768/scratchpad/seslendirme/ref/aday/*.olc.json'))]
for r in R: print(f"{r['id']:10s} f0 {r.get('f0',0):4.0f} [{r['f0_10']:.0f}-{r['f0_90']:.0f}] {r['f0_ara']:4.1f}yt hnr {r['hnr']:4.1f} ut {r['utmos']:.2f} sig {r['sig']:.2f} bak {r['bak']:.2f} hiz {r['hiz_net']:4.1f} boş {r['engece']:.2f} cer {r.get('cer',9):.2f} ctc {r['ctc_cer']:.2f} min {r['ctc_min']:.1f} baş {r.get('bas_db',0):.0f} son {r.get('kuyruk_db',0):.0f} db {r['db']:.0f} {r['sure']:.1f}")
