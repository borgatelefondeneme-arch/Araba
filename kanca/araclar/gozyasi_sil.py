"""Üzgün yüzün gözyaşı silinmiş hâli: kadro/<oyuncu>_kirgin.webp
Kullanım: python araclar/gozyasi_sil.py [oyuncu ...]   (kanca/ içinde; opencv-python-headless ve pillow ister)
Yaş, göz altından ağza inen ince ve parlak bir çizgidir: yalnız o dar bölgede, çevresinden belirgin açık olan ince izler doldurulur."""
import json, os, sys, cv2, numpy as np
from PIL import Image
Y = json.load(open('site/kadro/yuzler.json'))
for k in sys.argv[1:] or sorted(Y):
    yol = f'site/kadro/{k}_uzgun.webp'
    if not os.path.exists(yol): continue
    im = Image.open(yol).convert('RGBA'); a = np.array(im); H, W = a.shape[:2]; f = Y[k].get('uzgun') or Y[k]['sakin']
    rgb = a[..., :3].copy(); L = cv2.blur(cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)[..., 0], (1, 5))   # dik çizgi kalsın, gözenek ve gren düşsün
    th = cv2.morphologyEx(L, cv2.MORPH_TOPHAT, np.ones((1, 17), np.uint8)).astype(np.int16)
    bol = np.zeros((H, W), np.uint8); agy = f['agiz'][2][1]; cy = f['cene'][1]
    for g, dis in ((f['gsol'], 0), (f['gsag'], 1)):
        x0, x1 = g[0][0], g[1][0]; w = x1 - x0; alt = g[3][1]
        ic = .16  # burun tarafı dışarıda kalır
        p = [(x0 - (.22 if not dis else -ic) * w, alt + .006), (x1 + (.22 if dis else -ic) * w, alt + .006), (x1 + (.12 if dis else -.05) * w, agy - .01), (x1 - (.12 if dis else .05) * w, cy - .03), (x0 + (.12 if not dis else .05) * w, cy - .03), (x0 - (.12 if not dis else -.05) * w, agy - .01)]
        cv2.fillPoly(bol, [np.int32([(x * W, y * H) for x, y in p])], 1)
    if k == 'e_asci': bol[int(agy * H):int((agy + .05) * H), int((f['gsol'][0][0] - .01) * W):int((f['gsol'][0][0] + .035) * W)] = 1   # yaş bıyığın yanından aşağı iniyor
    mx0, mx1 = f['agiz'][0][0], f['agiz'][1][0]; bol[int((agy - .012) * H):int((f['agiz'][3][1] + .02) * H), int((mx0 - .02) * W):int((mx1 + .02) * W)] = 0   # dudak
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.int16); med = cv2.medianBlur(rgb, 41); med = cv2.cvtColor(med, cv2.COLOR_RGB2LAB).astype(np.int16)
    # yalnız yanak teni: sakal, çene çizgisi, gözlük, kirpik dışarıda kalır
    ten = np.zeros((H, W), bool)
    for g in (f['gsol'], f['gsag']):
        cx = int((g[0][0] + g[1][0]) / 2 * W); yy = int((g[3][1] * .55 + agy * .45) * H); o = np.median(lab[yy - 14:yy + 14, cx - 16:cx + 16].reshape(-1, 3), axis=0); ten |= (np.abs(med - o) * [.55, 1.4, 1.4]).sum(-1) < 24
    koyu = cv2.dilate((L < cv2.medianBlur(L, 41).astype(np.int16) - 34).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0   # koyu çizgi komşusu
    if k not in ('e_kadife', 'e_kivircik', 'k_gozluk'): koyu[int((max(f['gsol'][3][1], f['gsag'][3][1]) + .022) * H):] = False   # kirpik hizasının altındaki koyu iz yaşın gölgesidir; gözlüklüde çerçevedir
    gm = cv2.medianBlur(L, 41).astype(np.int16)
    dam = cv2.morphologyEx(L, cv2.MORPH_TOPHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23))).astype(np.int16); th = np.maximum(th, np.where(dam > 16, dam, 0)); bol[~ten | (koyu & (th < 14))] = 0
    m = ((th > 7) & (bol > 0) & (a[..., 3] > 250)).astype(np.uint8)
    # sakal ve bıyık telleri kalsın: ağız hizasından aşağıda yalnız uzun, tek ve dik iz silinir
    n, par, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 3), np.uint8)))
    son = np.zeros_like(m)
    for i in range(1, n):
        x, y, w, h, s = st[i]
        if s < 10 or h < 5: continue
        if y > (agy + .004) * H and (h < 30 or w > h * .8): continue
        son[par == i] = 255
    son = cv2.dilate(son, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))); son[(koyu & (cv2.dilate(m, np.ones((3, 3), np.uint8)) == 0)) | (koyu & (cv2.dilate((L < gm - 40).astype(np.uint8), np.ones((2, 2), np.uint8)) > 0))] = 0
    r = cv2.inpaint(rgb, son, 5, cv2.INPAINT_TELEA); y = cv2.GaussianBlur(son, (0, 0), 1.2)[..., None] / 255.
    a[..., :3] = np.clip(rgb * (1 - y) + r * y, 0, 255).astype(np.uint8)
    Image.fromarray(a).save(f'site/kadro/{k}_kirgin.webp', quality=88, method=6)
    print(k, int((son > 0).sum()), os.path.getsize(yol), os.path.getsize(f'site/kadro/{k}_kirgin.webp'))
