"""Sakalın ortasında kalan ten rengi ince çizgiyi siler: python araclar/sakal_cizgi.py e_tulum"""
import sys, glob, json, os, numpy as np, cv2
from PIL import Image
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site', 'kadro'); Y = json.load(open(K + '/yuzler.json')); o = sys.argv[1]
for p in sorted(glob.glob(f'{K}/{o}_*.webp')):
    d = os.path.basename(p)[len(o) + 1:-5]; f = Y[o].get(d) or Y[o]['uzgun']; im = Image.open(p).convert('RGBA'); a = np.array(im); H, W = a.shape[:2]
    cx, cy = f['cene'][0] * W, f['cene'][1] * H; r = .1 * W; x0, x1, y0, y1 = int(cx - r * .42), int(cx + r * .42), int(cy - r * 1.12), int(cy + r * .12)
    b = cv2.cvtColor(a[:, :, :3], cv2.COLOR_RGB2BGR); g = cv2.cvtColor(b, cv2.COLOR_BGR2GRAY); th = cv2.morphologyEx(g, cv2.MORPH_TOPHAT, cv2.getStructuringElement(cv2.MORPH_RECT, (max(9, int(W * .02)) | 1, 1)))
    m = np.zeros((H, W), np.uint8); m[y0:y1, x0:x1] = (th[y0:y1, x0:x1] > 26).astype(np.uint8) * 255; n, l, s, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    for i in range(1, n):
        if s[i, cv2.CC_STAT_AREA] < W * .02: m[l == i] = 0
    m = cv2.dilate(m, np.ones((3, 5), np.uint8)); y = cv2.inpaint(b, m, 5, cv2.INPAINT_TELEA); a[:, :, :3] = cv2.cvtColor(y, cv2.COLOR_BGR2RGB); e = os.path.getsize(p); Image.fromarray(a).save(p, 'WEBP', quality=90, method=6, alpha_quality=95); print(d, (W, H), int((m > 0).sum()), e, '->', os.path.getsize(p))
