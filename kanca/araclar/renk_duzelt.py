"""Yeşil fondan kalan renk sızmasını giderir: patronun bıyığı, sarışının saç uçları. python araclar/renk_duzelt.py"""
import glob, numpy as np
from PIL import Image
D = 'site/kadro/'
def ac(y): return np.asarray(Image.open(y).convert('RGBA')).astype(np.float32)
def yaz(y, a): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(y, quality=88, method=6, exact=False)
for y in glob.glob(D + 'e_patron_*.webp'):
    a = ac(y); b = a[440:760, 180:660]; r, g, m = b[..., 0], b[..., 1], b[..., 2]
    l = r * .3 + g * .59 + m * .11; w = np.clip((np.minimum(g, m) - r + 6) / 14, 0, 1) * np.clip((230 - l) / 30, 0, 1)
    h = b.shape[0]; w *= np.clip((h - np.arange(h)[:, None]) / 40, 0, 1)
    l = l * 1.12
    for i, k in enumerate((1.03, 1.0, .985)): b[..., i] = b[..., i] * (1 - w) + l * k * w
    yaz(y, a)
for y in glob.glob(D + 'k_sari_*.webp'):
    a = ac(y); a[..., 1] = np.where((a[..., 1] > a[..., 0]) & (a[..., 1] > a[..., 2]), np.maximum(a[..., 0], a[..., 2]), a[..., 1]); yaz(y, a)
