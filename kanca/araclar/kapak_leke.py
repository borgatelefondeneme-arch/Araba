"""kapak_cizgi.py'den sonra: kapanan gözün kuyruğunda kalan eski kirpik uçlarını (elle işaretli) ve göz altındaki tek tük koyu benekleri ten rengiyle örter.
   Sonra: node araclar/paketle.mjs"""
import json, numpy as np, cv2
from PIL import Image
D = 'site/kadro/'; K = json.load(open(D + 'kapak.json'))
ELLE = {   # yama içindeki piksel konumları
 'k_onluk:sinsi': [[(8,35),(30,22),(42,19),(64,20),(92,37),(106,52),(99,51),(80,40),(60,31),(42,32),(36,41),(24,45),(12,43)]],
 'k_sari:mutlu': [[(9,33),(28,18),(62,16),(88,31),(104,48),(97,49),(80,36),(62,27),(36,28),(20,37),(12,37)]],
 'k_sari:uzgun': [[(12,39),(11,31),(28,19),(72,16),(88,27),(105,47),(98,48),(80,32),(60,27),(42,29),(38,36),(24,41)]],
 'k_sari:saskin': [[(15,24),(31,16),(30,38),(20,42),(15,38)]],
 'k_sari:sinsi': [[(8,43),(8,27),(36,21),(31,34),(27,43)]],
 'k_zumrut:sakin': [[(8,36),(7,22),(26,13),(23,28),(19,37)]],
 'k_zumrut:mutlu': [[(8,41),(9,25),(26,19),(21,35),(17,42)]],
 'k_zumrut:uzgun': [[(10,47),(9,29),(38,21),(34,36),(29,47)]],
 'k_zumrut:saskin': [[(15,32),(20,18),(30,17),(29,41),(20,45),(16,42)]],
 'k_zumrut:sinsi': [[(8,63),(10,51),(30,51),(36,57),(24,63)]],
 'k_lila:sinsi': [[(296,27),(297,9),(314,12),(316,25),(306,28)]],
 'k_gul:sinsi': [[(308,26),(308,13),(317,13),(317,26)]],
 'k_lise:sinsi': [[(280,24),(280,9),(294,12),(294,27)]],
 'k_lila:mutlu': [[(314,32),(314,15),(324,17),(324,34)]]}
for o, ds in sorted(K.items()):
    at = np.asarray(Image.open(f'kaynak/kapak/{o}_kapak.webp').convert('RGBA')).copy(); T, G = at.shape[:2]; top = []
    for d, v in ds.items():
        if not isinstance(v, list): continue
        x, y, w, h, ac, ay, ah, aw = v; im = np.asarray(Image.open(f'{D}{o}_{d}.webp').convert('RGBA')); H, W = im.shape[:2]; px, py = round(x * W), round(y * H); ay0 = round(ay * T); pw, ph = round(aw * G), round(ah * T); p = at[ay0:ay0 + ph, :pw]
        z = im[py:py + ph, px:px + pw, :3].astype(np.float32); a = p[..., 3:].astype(np.float32) / 255
        if z.shape != p[..., :3].shape: continue
        son = (z * (1 - a) + p[..., :3] * a).astype(np.uint8); L = cv2.cvtColor(son.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)[..., 0]; m = np.zeros((ph, pw), np.uint8)
        kara = cv2.morphologyEx(L, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))); koyu = (L < 34).astype(np.uint8); n0, e0, s0, _ = cv2.connectedComponentsWithStats(koyu, connectivity=8); buyuk = np.isin(e0, [i for i in range(1, n0) if s0[i][4] > 60]).astype(np.uint8); uzak = cv2.distanceTransform(1 - buyuk, cv2.DIST_L2, 5)
        n, et, st, _ = cv2.connectedComponentsWithStats((kara > 5).astype(np.uint8), connectivity=8)
        for i in range(1, n):
            bx, by, bw, bh, al = st[i]; s = et == i
            if bw > 17 or bh > 13 or al < 5 or bx <= 1 or by <= 1 or bx + bw >= pw - 1 or by + bh >= ph - 1 or kara[s].max() < 13 or uzak[s].min() < 4: continue
            if al < bw * bh * .34: continue        # ince kırışık çizgisi kalır
            m[s] = 255
        m = cv2.dilate(m, np.ones((5, 5)))
        for c in ELLE.get(f'{o}:{d}', []): cv2.fillPoly(m, [np.array(c, np.int32)], 255)
        if not m.any(): continue
        dol = cv2.inpaint(son, m, 7, cv2.INPAINT_TELEA); dol = np.where(m[..., None] > 0, cv2.GaussianBlur(dol, (0, 0), 1.4), dol); y_ = np.maximum(cv2.GaussianBlur(m, (0, 0), 1)[..., None] / 255., (m[..., None] > 0) * .9)
        ust = np.where(a > .02, p[..., :3], z); p[..., :3] = (dol * y_ + ust * (1 - y_)).astype(np.uint8); p[..., 3] = np.maximum(p[..., 3], (y_[..., 0] * 255).astype(np.uint8)); top.append(d)
    if top: Image.fromarray(at).save(f'kaynak/kapak/{o}_kapak.webp', quality=90, method=4, exact=True); print(o, *top)
