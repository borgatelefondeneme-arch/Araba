"""Avuca bırakılan anahtar: eldeki anahtarı hikâyedeki kırmızı ipli anahtarla değiştirir, iki kolu nötr griye çevirir.
Kollar oynatılırken veren ve alan kişinin giysisine boyanır (sahne.js, anahtarKur). Kaynak: kaynak/plan/anahtarver.webp ve plan_maske."""
import os, cv2, numpy as np
from PIL import Image, ImageDraw
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '')
W, H = 1024, 1536
KOL = [[(0,0),(110,0),(160,28),(270,88),(290,116),(262,120),(238,146),(218,186),(203,240),(212,250),(249,280),(217,333),(115,434),(0,356)],
       [(1023,600),(905,634),(870,670),(834,684),(810,696),(806,712),(822,745),(824,862),(780,856),(798,1000),(845,1118),(1023,1108)]]

def cokgen(p):
    q = Image.new('L', (W, H)); ImageDraw.Draw(q).polygon(p, fill=255); return np.array(q) > 0

a = Image.open(K + 'kaynak/plan/anahtarver_kesik.webp').convert('RGBA'); b = Image.open(K + 'site/esya/anahtar.webp').convert('RGBA')
m = np.array(a); y, x = np.mgrid[:H, :W]
m[(x > 450) & (x < 600) & (y > 404) & (y < 645), 3] = 0          # eski anahtar
m[cokgen([(392,338),(408,346),(432,372),(452,392),(478,394),(486,408),(432,414),(388,380)]), 3] = 0   # parmak altında kalan kırıntı
f = m.astype(np.float32); L = f[..., :3].mean(2); al = m[..., 3] > 0
for p in KOL:
    M = cokgen(p) & al; bl = cv2.GaussianBlur(np.where(M, 255, 0).astype(np.uint8), (0, 0), 1.2) / 255. * M
    d = cv2.bilateralFilter(L, 7, 9, 5); loc = cv2.GaussianBlur(np.where(M, d, 20).astype(np.float32), (0, 0), 26); orta = np.percentile(d[M], 50)
    g = np.clip(.62 + (d - loc) / 46. + (loc - orta) / 170., .12, 1.08) * 214
    for r in range(3): f[..., r] = f[..., r] * (1 - bl) + np.clip(g, 0, 255) * bl
el = Image.fromarray(f.clip(0, 255).astype(np.uint8))
s, ox, oy = .45, 506, 418; k = b.resize((int(900 * s), int(900 * s)), Image.LANCZOS); bas = (410 * s, 284 * s)
pad = Image.new('RGBA', (W, H)); pad.paste(k, (int(ox - bas[0]), int(oy - bas[1]))); pad = pad.rotate(38, resample=Image.BICUBIC, center=(ox, oy))
o = Image.new('RGBA', (W, H)); o.alpha_composite(pad); o.alpha_composite(el)
o.save(K + 'site/plan/anahtarver.webp', quality=88, method=6, alpha_quality=92)
