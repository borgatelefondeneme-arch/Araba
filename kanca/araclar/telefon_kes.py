"""Telefonu tutan eli arkasındaki odadan keser: kaynak/esya/telefon_odali.webp -> site/esya/telefon.webp (saydam arka plan).
Oynatıcı böylece telefonun arkasına sahnenin kendi mekânını koyar."""
import cv2, numpy as np
from pathlib import Path
from PIL import Image
K = Path(__file__).resolve().parent.parent
im = cv2.cvtColor(np.array(Image.open(K / 'kaynak/esya/telefon_odali.webp').convert('RGB')), cv2.COLOR_RGB2BGR)
h, w = im.shape[:2]; f = w / 820; O = 4   # O: kenar yumuşatma için büyük çizim
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
ten = ((hsv[..., 0] < 22) & (hsv[..., 1] > 55) & (hsv[..., 1] < 190) & (hsv[..., 2] > 120)).astype(np.uint8)
ten[:int(375 * f)] = 0; ten[:, int(694 * f):] = 0; ten[int(1042 * f):, int(446 * f):] = 0; ten[int(1000 * f):, int(500 * f):] = 0
ten = cv2.morphologyEx(ten, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
n, l, st, _ = cv2.connectedComponentsWithStats(ten); m = np.zeros((h, w), np.uint8)
for i in range(1, n):
    x, y, bw, bh, a = st[i]
    if a > 3000 and not (x < 60 * f and y > 580 * f and x + bw < 60 * f): m[l == i] = 255
c, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); cv2.drawContours(m, c, -1, 255, -1)
m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
b = np.zeros((h * O, w * O), np.uint8); q = lambda *p: tuple(int(v * f * O) for v in p)
def yuvarlak(x0, y0, x1, y1, r):
    cv2.rectangle(b, q(x0 + r, y0), q(x1 - r, y1), 255, -1); cv2.rectangle(b, q(x0, y0 + r), q(x1, y1 - r), 255, -1)
    for a, e in [(x0 + r, y0 + r), (x1 - r, y0 + r), (x0 + r, y1 - r), (x1 - r, y1 - r)]: cv2.circle(b, q(a, e), int(r * f * O), 255, -1)
yuvarlak(186.5, 127, 634, 1043.5, 61)
for x0, y0, x1, y1 in [(181, 257, 190, 297), (181, 327, 190, 394), (630, 352, 638, 456)]: yuvarlak(x0, y0, x1, y1, 2)
cv2.fillPoly(b, [np.array([q(*p) for p in [(0, 1023), (18, 1026), (48, 1036), (84, 1055), (118, 1078), (150, 1106), (178, 1140), (202, 1180), (228, 1230), (0, 1230)]], np.int32)], 255)
b = cv2.resize(b, (w, h), interpolation=cv2.INTER_AREA)
a = np.maximum(cv2.GaussianBlur(m, (0, 0), 1.1), b)
rgb = cv2.cvtColor(im, cv2.COLOR_BGR2RGB)
Image.fromarray(np.dstack([rgb, a])).save(K / 'site/esya/telefon.webp', quality=90, method=6)
