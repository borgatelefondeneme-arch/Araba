"""İple bağlı karton dosyanın kapağına "DOSYA" etiketi basar; etiketsizken mektup destesi sanılıyordu.
Kullanım: python araclar/dosya_etiket.py <etiketsiz.webp> <hedef.webp> <kalın yazı tipi.ttf>"""
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

a = Image.open(sys.argv[1]).convert('RGBA')
W, H = 880, 500
e = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(e)
d.rounded_rectangle([6, 6, W - 7, H - 7], 26, fill=(246, 238, 219, 255), outline=(58, 34, 28, 255), width=12)
d.rounded_rectangle([36, 36, W - 37, H - 37], 14, outline=(150, 52, 44, 255), width=9)
f = ImageFont.truetype(sys.argv[3], 190); b = d.textbbox((0, 0), 'DOSYA', font=f)
d.text(((W - b[2] + b[0]) / 2 - b[0], 60), 'DOSYA', font=f, fill=(58, 30, 30, 255))
for y, x1 in ((338, 780), (408, 610)):
    d.line([(100, y), (x1, y)], fill=(120, 96, 92, 255), width=10)
u, v, m = np.array([.959, .284]), np.array([.593, -.805]), np.array([536., 592.]); g, y = 118, 72
hedef = np.float32([m - u * g + v * y, m + u * g + v * y, m + u * g - v * y, m - u * g - v * y])
M = cv2.getPerspectiveTransform(np.float32([[0, 0], [W, 0], [W, H], [0, H]]), hedef)
k = np.asarray(e).astype(np.float32); k[..., :3] *= k[..., 3:] / 255
k = cv2.warpPerspective(cv2.GaussianBlur(k, (0, 0), 1.6), M, a.size, flags=cv2.INTER_AREA)
t = np.asarray(a).astype(np.float32); al = k[..., 3:] / 255
golge = np.clip(cv2.GaussianBlur(np.roll(k[..., 3], (5, 4), (0, 1)), (0, 0), 4), 0, 255)[..., None] / 255
isik = 1 - .16 * (np.indices(t.shape[:2])[1][..., None] - 420) / 240
t[..., :3] = (t[..., :3] * (1 - .28 * golge * (1 - al))) * (1 - al) + k[..., :3] * np.clip(isik, .78, 1.02)
Image.fromarray(np.clip(t, 0, 255).astype(np.uint8), 'RGBA').save(sys.argv[2], 'WEBP', quality=90, method=6)
