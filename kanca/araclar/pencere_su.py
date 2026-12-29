"""Hazır mutfak penceresindeki koyu, deniz kenarı olmayan dizilere uymuyor: su, karanlık ağaçlı vadiye çevrilir."""
import sys, numpy as np, cv2
from PIL import Image
yol = sys.argv[1]; a = np.array(Image.open(yol).convert('RGB')).astype(np.float32); k = a.shape[1] / 413; ox, oy = int(120 * k), int(60 * k)
h, w = a.shape[:2]; m = np.zeros((h, w), np.float32)
for x0, x1, y0, y1 in [(107, 430, 866, 972), (516, 566, 866, 940)]:
    m[int(oy + y0 / 2):int(oy + y1 / 2), int(ox + x0 / 2):int(ox + x1 / 2)] = 1
r, g, b = a[..., 0], a[..., 1], a[..., 2]; l = a.mean(-1)
su = (m > 0) & (b > g + 14) & (l > 76) & (r > g - 34) & (b > 96)
su = cv2.morphologyEx(su.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); su = cv2.morphologyEx(su, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) * (m > 0)
f = cv2.GaussianBlur(cv2.dilate(su.astype(np.float32), np.ones((3, 3))), (0, 0), .9)
rs = np.random.default_rng(5); n = cv2.GaussianBlur(rs.random((h, w)).astype(np.float32), (0, 0), 2.6); n = (n - n.mean()) / n.std()
n2 = cv2.GaussianBlur(rs.random((h, w)).astype(np.float32), (0, 0), 1.1); n2 = (n2 - n2.mean()) / n2.std()
y = np.linspace(0, 1, h)[:, None] * np.ones((1, w)); t = np.clip((y * h - (oy + 442)) / 44, 0, 1)[..., None]
renk = np.array([74, 70, 112], np.float32) * (1 - t) + np.array([58, 50, 84], np.float32) * t + (n * 7 + n2 * 3)[..., None]
isik = (rs.random((h, w)) > .9985) & (f > .9); isik = cv2.GaussianBlur(isik.astype(np.float32), (0, 0), .8); isik /= max(isik.max(), 1e-6)
renk = renk * (1 - isik[..., None]) + np.array([255, 190, 110], np.float32) * isik[..., None]
c = a * (1 - f[..., None]) + renk * f[..., None]; Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).save(sys.argv[2], quality=88, method=6)
