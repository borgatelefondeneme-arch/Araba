"""Yırtan erkek ellerinin resminden, iki kâğıt parçasının arasında yanık gibi duran koyu gövdeyi siler.
Kullanım: python araclar/yirtma_temizle.py <kaynak.webp> <hedef.webp>"""
import sys
import cv2
import numpy as np
from PIL import Image

a = Image.open(sys.argv[1]).convert('RGBA'); boy = a.size
p = np.asarray(a.resize((1024, 1536), Image.LANCZOS)).astype(np.float32)
l = p[..., 0] * .3 + p[..., 1] * .59 + p[..., 2] * .11
bolge = np.zeros((1536, 1024), np.uint8)
ust = [(0, 0), (460, 0), (530, 230), (700, 400), (689, 432), (664, 424), (636, 480), (604, 508), (580, 566), (594, 660), (588, 756), (574, 700), (550, 600), (510, 512), (480, 430), (460, 350), (436, 258), (400, 262), (394, 215), (384, 198), (268, 144), (196, 163), (160, 192), (60, 256), (0, 292)]
cv2.fillPoly(bolge, [np.array(ust, np.int32)], 255)
cv2.fillPoly(bolge, [np.array([(740, 925), (770, 935), (868, 975), (880, 1030), (740, 1030)], np.int32)], 255)
koyu = ((l < 92) & (bolge > 0) & (p[..., 3] > 0)).astype(np.uint8)
kahve = ((p[..., 0] - p[..., 2] > 18) & (l < 125) & (bolge > 0)).astype(np.uint8)
sil = cv2.dilate(koyu | kahve, np.ones((3, 3), np.uint8)) & (bolge > 0)
n, et, ist, _ = cv2.connectedComponentsWithStats(sil.astype(np.uint8), connectivity=8)
sil = np.isin(et, [i for i in range(1, n) if ist[i, cv2.CC_STAT_AREA] > 60])
kal = cv2.GaussianBlur((~sil).astype(np.float32), (0, 0), 1.1)
p[..., 3] *= np.clip((kal - .35) / .5, 0, 1)
Image.fromarray(p.astype(np.uint8), 'RGBA').resize(boy, Image.LANCZOS).save(sys.argv[2], 'WEBP', quality=88, alpha_quality=92, method=6)
