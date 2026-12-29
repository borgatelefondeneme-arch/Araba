"""kapak.py'den sonra: göz kapağının kenarında kalan kirpik parçası ten rengiyle örtülür, kaşa değen yerde kapak geri çekilir.
   Kutular tüm resme göre orandır (x0, y0, x1, y1); 'ort' örter, 'ac' kapağı o kutuda kaldırır. python araclar/kapak_rotus.py"""
import json, numpy as np, cv2
from PIL import Image
D = 'site/kadro/'; K = json.load(open(D + 'kapak.json'))
def kutu(o, d, k): x, y, w, h = K[o][d][:4]; X0, Y0, WW, HH = x - .02, y - .05, w + .04, h + .08; return [X0 + k[0] / 700 * WW, Y0 + k[1] / 250 * HH, X0 + k[2] / 700 * WW, Y0 + k[3] / 250 * HH]
IS = [('k_bakir', 'saskin', 'ort', (60, 98, 112, 128)), ('k_kot', 'sinsi', 'ort', (640, 88, 668, 120)), ('k_kot', 'sinsi', 'ac', (496, 50, 536, 96)), ('k_kot', 'uzgun', 'ort', (196, 96, 238, 122))]   # kutular 700x250'lik göz kesitinde ölçüldü
for o in sorted({q[0] for q in IS}):
    at = np.asarray(Image.open(f'kaynak/kapak/{o}_kapak.webp').convert('RGBA')).copy(); T, G = at.shape[:2]
    for _, d, ne, k in [q for q in IS if q[0] == o]:
        x, y, w, h, ac, ay, ah, aw = K[o][d]; im = Image.open(f'{D}{o}_{d}.webp').convert('RGBA'); W, H = im.size; px, py = round(x * W), round(y * H); ay0 = round(ay * T); pw, ph = round(aw * G), round(ah * T); parca = at[ay0:ay0 + ph, :pw]
        zemin = np.asarray(im)[py:py + ph, px:px + pw, :3].astype(np.float32); a = parca[..., 3:].astype(np.float32) / 255; son = (zemin * (1 - a) + parca[..., :3] * a).astype(np.uint8)
        b = kutu(o, d, k); x0, y0, x1, y1 = [max(0, int(v)) for v in (b[0] * W - px, b[1] * H - py, b[2] * W - px, b[3] * H - py)]; m = np.zeros((ph, pw), np.uint8)
        if ne == 'ac': m[y0:y1, x0:x1] = 255; parca[..., 3] = (parca[..., 3] * (1 - cv2.GaussianBlur(m, (0, 0), 1.5) / 255.)).astype(np.uint8); continue
        L = cv2.cvtColor(son.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)[..., 0]; kes = L[y0:y1, x0:x1]; m[y0:y1, x0:x1] = (kes < np.percentile(kes, 70) - 7) * 255; m = cv2.dilate(m, np.ones((5, 5))); dol = cv2.inpaint(son, m, 7, cv2.INPAINT_TELEA); y_ = cv2.GaussianBlur(m, (0, 0), 1.0)[..., None] / 255.
        yeni = np.where(m[..., None] > 0, dol, parca[..., :3]); parca[..., :3] = (yeni * y_ + parca[..., :3] * (1 - y_)).astype(np.uint8); parca[..., 3] = np.maximum(parca[..., 3], (y_[..., 0] * 255).astype(np.uint8)); print(o, d, (m > 0).sum())
    Image.fromarray(at).save(f'kaynak/kapak/{o}_kapak.webp', quality=90, method=6, exact=True)
