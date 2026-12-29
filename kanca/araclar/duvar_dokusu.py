"""Duvarda asılı duran nesnelerin arkasındaki sıva dokusu: site/esya/y_duvar.webp (numpy, opencv, pillow ister)"""
import cv2, numpy as np
from PIL import Image
r = np.random.default_rng(7); W, H = 576, 1024; f = np.zeros((H, W), np.float32)
for s, g in ((3, .30), (8, .26), (24, .20), (90, .10), (300, .06)): f += g * cv2.resize(r.normal(0, 1, (max(3, s * H // W), s)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
f = cv2.GaussianBlur(f, (0, 0), .8); f /= f.std(); L = 176 + 12 * f
# mala izleri: geniş, hafif yaylar
iz = np.zeros((H, W), np.float32)
for _ in range(46):
    x, y = r.uniform(0, W), r.uniform(0, H); cv2.ellipse(iz, (int(x), int(y)), (int(r.uniform(60, 190)), int(r.uniform(30, 90))), r.uniform(0, 180), 0, r.uniform(50, 140), float(r.uniform(-1, 1)), int(r.uniform(3, 10)))
L += 9 * cv2.GaussianBlur(iz, (0, 0), 3)
# kılcal çatlaklar
c = np.zeros((H, W), np.float32)
for x, y, a in ((W * .86, H * .04, 1.9), (W * .1, H * .93, -1.1), (W * .95, H * .62, 2.7)):
    for _ in range(26): nx, ny = x + 13 * np.cos(a), y + 13 * np.sin(a); cv2.line(c, (int(x), int(y)), (int(nx), int(ny)), 1., 1, cv2.LINE_AA); x, y, a = nx, ny, a + r.normal(0, .38)
L -= 34 * cv2.GaussianBlur(c, (0, 0), .7); L += 12 * cv2.GaussianBlur(np.roll(c, 2, 0), (0, 0), 1.2)
yy, xx = np.mgrid[0:H, 0:W]; isik = np.exp(-(((xx - W * .42) / (W * .62)) ** 2 + ((yy - H * .36) / (H * .42)) ** 2)); L *= .62 + .5 * isik
rgb = np.clip(L[..., None] * np.array([1.0, .955, .885]), 0, 255).astype(np.uint8); Image.fromarray(rgb).save('site/esya/y_duvar.webp', quality=80, method=6)
