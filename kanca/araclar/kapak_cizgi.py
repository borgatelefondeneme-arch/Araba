"""kapak_rotus.py'den sonra: kapanan gözün üstünde yarım kalan eski kıvrım çizgisini (kapak kenarının hemen dışındaki koyu, kısa parça) ten rengiyle örter.
   Kirpik çizgisine ve kaşa dokunmaz. python araclar/kapak_cizgi.py [çıktı önizleme.png]"""
import json, sys, numpy as np, cv2
from PIL import Image
D = 'site/kadro/'; K = json.load(open(D + 'kapak.json')); on = []
for o, ds in sorted(K.items()):
    at = np.asarray(Image.open(f'kaynak/kapak/{o}_kapak.webp').convert('RGBA')).copy(); T, G = at.shape[:2]; top = 0
    for d, (x, y, w, h, ac, ay, ah, aw) in ds.items():
        im = np.asarray(Image.open(f'{D}{o}_{d}.webp').convert('RGBA')); H, W = im.shape[:2]; px, py = round(x * W), round(y * H); ay0 = round(ay * T); pw, ph = round(aw * G), round(ah * T); parca = at[ay0:ay0 + ph, :pw]
        zemin = im[py:py + ph, px:px + pw, :3].astype(np.float32); a = parca[..., 3:].astype(np.float32) / 255
        if zemin.shape != parca[..., :3].shape: continue
        son = (zemin * (1 - a) + parca[..., :3] * a).astype(np.uint8); L = cv2.cvtColor(son.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)[..., 0]
        kara = cv2.morphologyEx(L, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))); n, et, st, _ = cv2.connectedComponentsWithStats((kara > 9).astype(np.uint8), connectivity=8)
        ic = (a[..., 0] > .5).astype(np.uint8); yakin = cv2.dilate(ic, np.ones((15, 15))); m = np.zeros((ph, pw), np.uint8)
        for i in range(1, n):
            bx, by, bw, bh, al = st[i]; s = et == i
            if al < 14 or by <= 1 or bx <= 1 or bx + bw >= pw - 1: continue          # kaş ve saç kadrajın kenarına değer
            if bw > pw * .24 or al > pw * 2.2: continue                               # kirpik çizgisi
            if yakin[s].mean() < .8 or kara[s].max() < 17: continue
            alt = [np.where(L[:, c] < 32)[0] for c in range(bx, bx + bw)]; alt = [q.max() for q in alt if len(q)]
            if alt and by + bh > np.median(alt) - 3: continue                         # kirpiğin kendisi ya da altı
            m[s] = 255
        if not m.any(): continue
        m = cv2.dilate(m, np.ones((5, 5))); m[L < 24] = np.where(kara[L < 24] > 9, m[L < 24], 0); dol = cv2.inpaint(son, m, 6, cv2.INPAINT_TELEA); y_ = cv2.GaussianBlur(m, (0, 0), 1.2)[..., None] / 255.
        yeni = np.where(m[..., None] > 0, dol, np.where(a > .02, parca[..., :3], zemin)); parca[..., :3] = (yeni * y_ + np.where(a > .02, parca[..., :3], zemin) * (1 - y_)).astype(np.uint8); parca[..., 3] = np.maximum(parca[..., 3], (y_[..., 0] * 255).astype(np.uint8)); top += int((m > 0).sum())
        a = parca[..., 3:].astype(np.float32) / 255; on.append((o, d, son, (zemin * (1 - a) + parca[..., :3] * a).astype(np.uint8)))
    if top: Image.fromarray(at).save(f'kaynak/kapak/{o}_kapak.webp', quality=90, method=6, exact=True); print(o, top)
if len(sys.argv) > 1:
    c = 4; h = 120; j = Image.new('RGB', (c * 660, -(-len(on) // c) * h))
    for i, (o, d, e, y) in enumerate(on): j.paste(Image.fromarray(e), ((i % c) * 660, (i // c) * h)); j.paste(Image.fromarray(y), ((i % c) * 660 + 325, (i // c) * h))
    j.save(sys.argv[1]); print(len(on), j.size)
