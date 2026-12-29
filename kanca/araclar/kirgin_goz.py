"""Kırgın yüzün göz altı: gözyaşı silinirken kirpik dibinde kalan beyaz kırıklar, aynı oyuncunun sakin yüzündeki temiz alt kapakla örtülür.
Kullanım: python araclar/kirgin_goz.py [oyuncu ...]   (gozyasi_sil.py'den sonra, kanca/ içinde)"""
import json, sys, cv2, numpy as np
from PIL import Image
Y = json.load(open('site/kadro/yuzler.json'))
TAM = {'e_patron'}   # irisi de bozulanlar: gözün tamamı sakin yüzden gelir
def al(p): return np.array(Image.open(p).convert('RGBA'))
for k in sys.argv[1:] or sorted(Y):
    yol = f'site/kadro/{k}_kirgin.webp'
    try: a, s = al(yol), al(f'site/kadro/{k}_sakin.webp')
    except FileNotFoundError: continue
    H, W = a.shape[:2]; fu, fs = Y[k].get('uzgun') or Y[k]['sakin'], Y[k]['sakin']; son = a.astype(np.float32); O = np.array([W, H], np.float32)
    if s.shape != a.shape: s = cv2.resize(s, (W, H), interpolation=cv2.INTER_AREA)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    for g, ir in (('gsol', 'irisSol'), ('gsag', 'irisSag')):
        p, q = (np.float32([f[g][0], f[g][1], f[g][3]]) * O for f in (fs, fu)); M = cv2.getAffineTransform(np.float32(p), np.float32(q)); t = cv2.warpAffine(s, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)[..., :3].astype(np.float32)
        w = float(np.linalg.norm(q[1] - q[0])); e = (q[1] - q[0]) / w; n = np.array([-e[1], e[0]]); u = ((xx - q[0][0]) * e[0] + (yy - q[0][1]) * e[1]) / w; v = ((xx - q[0][0]) * n[0] + (yy - q[0][1]) * n[1]) / w
        ul, vl = np.dot(q[2] - q[0], e) / w, np.dot(q[2] - q[0], n) / w; c = vl / max(.05, ul * (1 - ul)); kap = c * np.clip(u, 0, 1) * (1 - np.clip(u, 0, 1))   # alt kapağın eğrisi
        ic = np.array(fu[ir]) * O; d = np.hypot(xx - ic[0], yy - ic[1]) / w
        m = ((v > kap - (.5 if k in TAM else .085)) & (v < kap + .42) & (u > -.16) & (u < 1.16) & (np.hypot((u - .5) / .7, (v - kap - .05) / .5) < 1)).astype(np.float32)
        if k not in TAM: m[(d < (.30 if k[0] == 'c' else .205)) & (v < kap + .01)] = 0
        # ten farkı: iki yüzün yumuşak renkleri arasındaki fark eklenir, dikiş görünmez
        cev = lambda r: cv2.GaussianBlur(cv2.medianBlur(r.clip(0, 255).astype(np.uint8), 31), (0, 0), 9).astype(np.float32)
        ten = (v > kap + .16) & (v < kap + .5) & (u > .1) & (u < .9); fark = np.median((cev(son[..., :3]) - cev(t))[ten], axis=0)
        t = t + fark; m = cv2.GaussianBlur(m, (0, 0), 2.2)[..., None]; son[..., :3] = son[..., :3] * (1 - m) + t * m
    Image.fromarray(son.clip(0, 255).astype(np.uint8)).save(sys.argv[0].endswith('.py') and yol, quality=90, method=6); print(k, end=' ', flush=True)
print()
