"""k_gelin'in beyaz gelinliğinden kına gecesi kıyafeti çıkarır: al bindallı, altın işleme, kırmızı duvak. Yüz, saç, el değişmez.
   python araclar/kina_gelini.py [önizleme.png]  ->  site/kadro/k_kina_*.webp"""
import sys, shutil, numpy as np, cv2
from PIL import Image
D = 'site/kadro/'; O = 4 / 3; pol = lambda m, p, v=255: cv2.fillPoly(m, [np.round(np.array(p) * O).astype(np.int32)], v)
B = [(0, 948), (0, 700), (12, 650), (30, 622), (75, 598), (150, 586), (205, 573), (222, 560), (232, 540), (236, 500), (250, 512), (270, 528), (290, 538), (302, 552), (314, 572), (319, 548), (330, 536), (346, 530), (362, 520), (378, 510), (388, 498), (394, 530), (402, 552), (416, 566), (470, 582), (550, 598), (596, 622), (616, 660), (630, 720), (630, 948)]
G = [(124, 948), (112, 800), (124, 768), (170, 746), (215, 742), (262, 762), (300, 798), (314, 818), (332, 796), (370, 764), (415, 746), (458, 752), (496, 776), (508, 800), (490, 948)]
yum = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def renk(L, kara, orta, acik):
    k, o, a = [np.array(c, np.float32) for c in (kara, orta, acik)]; t = L[..., None]; return np.where(t < .5, k + (o - k) * (t / .5), o + (a - o) * ((t - .5) / .5))
on = []
for d in ['sakin', 'mutlu', 'ofkeli', 'uzgun', 'kirgin', 'saskin', 'sinsi']:
    im = np.asarray(Image.open(f'{D}k_gelin_{d}.webp').convert('RGBA')).astype(np.float32); H, W = im.shape[:2]; c = im[..., :3]
    hsv = cv2.cvtColor(c / 255, cv2.COLOR_RGB2HSV); h, s = hsv[..., 0], hsv[..., 1]; L = (c * [.299, .587, .114]).sum(-1) / 255
    gov = pol(np.zeros((H, W), np.uint8), B); gog = pol(np.zeros((H, W), np.uint8), G); yan = np.zeros((H, W), np.uint8); pol(yan, [(150, 320), (0, 620), (0, 948), (245, 948), (245, 470), (200, 400)]); pol(yan, [(475, 315), (630, 640), (630, 948), (380, 948), (380, 470), (430, 400)])
    for ex, ey in ((197, 396), (423, 396)): cv2.ellipse(yan, (round(ex * O), round(ey * O)), (round(12 * O), round(26 * O)), 0, 0, 360, 0, -1)   # küpeler
    y = lambda m, r: cv2.GaussianBlur(m, (0, 0), r).astype(np.float32) / 255
    gm = y(gov, 1.2); bm = y(gog, 1.5) * gm; ten = yum(.27, .36, s) * ((h < 31) | (h > 345)) * yum(.3, .42, L); duv = y(yan, 2) * (1 - gm) * yum(.40, .56, L) * (1 - cv2.GaussianBlur(ten.astype(np.float32), (0, 0), 1.2)); sac = yum(.42, .3, L)
    dantel = yum(.80, .875, L + (.2 - s) * .35) * (1 - bm); Ln = np.clip(L / .97, 0, 1)
    kadife = renk(yum(.05, 1.02, Ln ** 1.7), (30, 2, 8), (134, 14, 30), (196, 40, 48)); altin = renk(np.clip((Ln - .45) / .52, 0, 1), (92, 48, 16), (182, 128, 54), (244, 204, 124)); saten = renk(yum(.30, 1.05, Ln ** 2.2), (36, 2, 10), (150, 16, 34), (208, 46, 54))
    al = kadife * (1 - dantel[..., None]) + altin * dantel[..., None]; al = al * (1 - bm[..., None]) + saten * bm[..., None]
    k = cv2.morphologyEx(gog, cv2.MORPH_GRADIENT, np.ones((7, 7))); k[int(850 * O):] = 0; ser = (y(k, 1.2) * gm)[..., None] * .85; al = al * (1 - ser) + altin * ser
    tul = renk(yum(.42, 1.0, L), (74, 4, 16), (168, 22, 36), (232, 74, 66)); out = c * (1 - gm[..., None]) + al * gm[..., None]; out = out * (1 - duv[..., None]) + tul * duv[..., None]
    r = np.dstack([np.clip(out, 0, 255), im[..., 3]]).astype(np.uint8); Image.fromarray(r).save(f'{D}k_kina_{d}.webp', quality=88, method=6, exact=True); on.append(r)
shutil.copy('kaynak/kapak/k_gelin_kapak.webp', 'kaynak/kapak/k_kina_kapak.webp')
if len(sys.argv) > 1:
    j = Image.new('RGBA', (630 * 2 + 320 * 3, 948), (70, 50, 60, 255))
    for i, r in enumerate([on[0], on[1]]): j.alpha_composite(Image.fromarray(r).resize((630, 948)), (i * 630, 0))
    for i, r in enumerate([on[2], on[3], on[5]]): j.alpha_composite(Image.fromarray(r).resize((320, 481)), (1260 + i * 320, 0))
    j.convert('RGB').save(sys.argv[1])
