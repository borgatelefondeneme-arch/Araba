"""Saydam zeminli 3x3 nesne sayfasını keser, büyütür ve site/esya altına yazar.
   python araclar/esya_sayfa.py <sayfa.png> <model klasörü> ad1 ad2 ... ad9"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch, cv2, buyut; from PIL import Image
sayfa, mod, *AD = sys.argv[1:]; torch.set_num_threads(2); net = buyut.load('v', mod)
a = np.array(Image.open(sayfa).convert('RGBA')); H = a.shape[0]; n, et, ist, mer = cv2.connectedComponentsWithStats((a[..., 3] > 12).astype(np.uint8), connectivity=8)
hucre = [min(2, int(y * 3 / H)) * 3 + min(2, int(x * 3 / H)) for x, y in mer]
for i, ad in enumerate(AD):
    if ad == '-': continue
    maske = np.isin(et, [q for q in range(1, n) if hucre[q] == i and ist[q][4] > 30]); ys, xs = np.where(maske); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; pay = 10; k = max(y1 - y0, x1 - x0) + 2 * pay; cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
    p = np.zeros((k, k, 4), np.uint8); oy, ox = k // 2 - (cy - y0), k // 2 - (cx - x0); s = a[y0:y1, x0:x1].copy(); s[..., 3] = np.where(maske[y0:y1, x0:x1], s[..., 3], 0); p[oy:oy + y1 - y0, ox:ox + x1 - x0] = s
    al = np.clip((p[..., 3] / 255 - .04) / .92, 0, 1); comp = p[..., :3] * al[..., None] + np.array([26, 22, 28]) * (1 - al[..., None]); b = buyut.up(net, comp.astype(np.uint8)); ab = buyut.up(net, np.repeat((al * 255).astype(np.uint8)[..., None], 3, 2))[..., 0]; ab = np.clip((ab.astype(float) - 20) / 215, 0, 1)
    Image.fromarray(np.dstack([b, (ab * 255).astype(np.uint8)]), 'RGBA').resize((820, 820), Image.LANCZOS).save(f'site/esya/{ad}.webp', quality=84, method=5); print(ad, k, flush=True)
