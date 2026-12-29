"""Hazır listede olmayan yerler için kodla üretilen zeminler: kar, kum, toprak. Üstte ışık alan kenar, aşağı doğru koyulaşan yüzey. Çıktı: site/esya/y_<ad>.webp"""
import numpy as np, cv2
from PIL import Image
W, H = 1024, 640; rng = np.random.default_rng(7)
def gurultu(olc, en=1., tohum=0):
    r = np.random.default_rng(tohum + int(olc)); g = r.standard_normal((int(H / olc * en) + 3, int(W / olc) + 3)).astype(np.float32); return cv2.normalize(cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC), None, 0, 1, cv2.NORM_MINMAX)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = yy / H
def yap(ad, koyu, orta, acik, *, tepe, ince=1., dalga=0, tane=.02, parilti=0, cakil=0):
    per = 1 + 2.2 * d; h = .56 * gurultu(300, 2.6, 1) + .28 * gurultu(130, 3, 2) + ince * (.12 * gurultu(44, 2.4, 3) + .05 * gurultu(14, 1.8, 4))
    if dalga: h = h * .93 + .07 * (.5 + .5 * np.sin((yy * .09 / per + 5 * gurultu(180, 1, 9) + xx * .006) * 6.28 * .55))
    gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=5), cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=5); e = -gx * .8 - gy * 1.1; isik = .5 + .5 * np.tanh(e / e.std() * tepe); t = np.clip(.30 + .55 * isik + .3 * (h - .5) - .34 * d, 0, 1)[..., None]
    k, o, a = [np.array(c, np.float32) for c in (koyu, orta, acik)]; im = np.where(t < .5, k + (o - k) * t * 2, o + (a - o) * (t - .5) * 2)
    if cakil:
        for _ in range(cakil):
            y = int(H * rng.random() ** .8); r = (3 + 17 * y / H) * (.5 + rng.random()); x = int(W * rng.random()); c = orta if rng.random() < .5 else koyu; c = np.array(c) * (.75 + .5 * rng.random()); e = (int(r * 1.3), int(r * .7)); a_ = rng.random() * 40 - 20
            cv2.ellipse(im, (x + 3, y + int(r * .4)), e, a_, 0, 360, [float(v) * .45 for v in koyu], -1, cv2.LINE_AA); cv2.ellipse(im, (x, y), e, a_, 0, 360, [float(v) for v in c], -1, cv2.LINE_AA); cv2.ellipse(im, (x - int(r * .3), y - int(r * .22)), (int(e[0] * .5), int(e[1] * .4)), a_, 0, 360, [float(min(255, v * 1.35)) for v in c], -1, cv2.LINE_AA)
        im = cv2.GaussianBlur(im, (0, 0), .9)
    im *= 1 + rng.normal(0, tane, (H, W, 1)).astype(np.float32); im += (np.array(acik) * .35)[None, None] * np.exp(-yy / 9.)[..., None]   # üst kenar ışığı
    if parilti:
        for _ in range(parilti): x, y = rng.integers(0, W), rng.integers(0, H); cv2.circle(im, (int(x), int(y)), 1, (255., 255., 255.), -1, cv2.LINE_AA)
    Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(f'site/esya/y_{ad}.webp', quality=84, method=6)
yap('kar', (96, 116, 150), (186, 203, 224), (246, 249, 252), tepe=.55, ince=.35, tane=.008, parilti=160)
yap('kum', (112, 78, 48), (190, 148, 98), (236, 204, 152), tepe=.6, ince=.3, dalga=1, tane=.035)
yap('toprak', (44, 30, 22), (92, 66, 46), (146, 112, 80), tepe=.6, tane=.04, cakil=150)
