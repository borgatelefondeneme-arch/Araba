"""Her oyuncunun ten ve giysi ortalamasını çıkarır (olay resimlerindeki eller bu renklere boyanır). Çıktı: site/kadro/ten.json"""
import json, os, glob, numpy as np, cv2
from PIL import Image
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site', 'kadro'); Y = json.load(open(os.path.join(K, 'yuzler.json'))); out = {}
for o, d in Y.items():
    f = d.get('sakin'); p = os.path.join(K, o + '_sakin.webp')
    if not f or not os.path.exists(p): continue
    a = np.array(Image.open(p).convert('RGBA')); h, w = a.shape[:2]; ol = lambda q: (q[0] * w, q[1] * h); s, g, c = ol(f['irisSol']), ol(f['irisSag']), ol(f['cene']); r = abs(g[0] - s[0]); r = r or w * .15; t = []
    for q in (s, g): x, y = int(q[0]), int(q[1] + (c[1] - q[1]) * .42); k = int(r * .16); t.append(a[y - k:y + k, x - k:x + k, :3].reshape(-1, 3))
    ten = np.median(np.concatenate(t), 0); alt = a[int(h * .86):, :].reshape(-1, 4); alt = alt[alt[:, 3] > 230][:, :3].astype(float); fark = np.abs(alt - ten).sum(1); alt = alt[fark > 90] if (fark > 90).sum() > 500 else alt; L = alt.mean(1); kum = np.median(alt[(L > np.percentile(L, 30))], 0)
    out[o] = [int(v) for v in (*ten, *kum)]
json.dump(out, open(os.path.join(K, 'ten.json'), 'w'), separators=(',', ':')); print(len(out)); 
