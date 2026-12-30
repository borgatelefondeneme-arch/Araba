"""Gündüz ya da gün batımı çizilmiş kapalı yerlerin pencere maskesi: hikâye geceyse yalnız camın dışı gece göğüne döner, içerisi lamba ışığında kalır.
python araclar/pencere_maske.py [önizleme klasörü]  ->  kaynak/derinlik/mekan/<yer>_p.webp (paketle.mjs derinlik.json içine koyar)"""
import sys, numpy as np, cv2, os
K = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
# köşeler 380x570 ızgarada; ikinci değer: bu parlaklığın altı (çerçeve, saksı, koltuk) dışarıda kalır
P = {
 'dolmus': ([[(86,130),(288,130),(281,223),(150,221),(118,211),(116,186),(88,188)],[(0,57),(20,70),(9,216),(0,236)],[(36,89),(63,114),(61,222),(23,224)],[(311,118),(330,92),(339,222),(313,220)],[(346,82),(380,58),(380,238),(357,232)]], .10),
 'esnaf': ([[(136,96),(290,96),(290,226),(136,222)]], .16),
 'kuafor': ([[(0,0),(66,0),(66,150),(72,330),(0,345)]], 0),
 'terzi': ([[(188,92),(258,92),(258,234),(188,234)]], .08),
 'tamirhane': ([[(304,136),(380,96),(380,300),(352,268),(306,262)]], .10),
 'kutuphane': ([[(126,292),(126,84),(140,52),(165,30),(190,20),(215,30),(240,52),(254,84),(254,292)]], .06),
 'kantin': ([[(0,0),(42,14),(42,226),(0,232)],[(46,26),(70,42),(70,214),(46,222)],[(82,66),(112,84),(112,206),(82,212)]], .30),
 'sinif': ([[(286,90),(308,78),(308,224),(286,216)],[(324,54),(380,22),(380,242),(324,228)]], .22),
 'holding': ([[(46,46),(123,46),(123,274),(46,276)],[(128,46),(267,46),(267,274),(128,274)],[(273,46),(380,46),(380,254),(273,272)]], .16),
 'mutfak': ([[(124,64),(276,64),(276,250),(124,250)]], .14),
 'mahkeme': ([[(159,40),(219,40),(219,222),(159,222)],[(358,52),(380,44),(380,152),(358,164)],[(0,62),(20,70),(20,150),(0,156)]], .22),
 'lokanta': ([[(0,0),(40,0),(76,48),(76,238),(0,262)]], .20),
 'okul': ([[(0,0),(50,0),(62,46),(62,232),(0,256)],[(72,78),(106,102),(106,216),(72,224)],[(150,182),(190,182),(190,228),(150,228)]], .34),
 'hastaoda': ([[(122,56),(303,56),(303,215),(122,215)]], .20),
 'belediye': ([[(278,112),(319,100),(319,216),(278,216)],[(334,74),(380,30),(380,236),(334,222)]], .34),
}
W, H = 256, 384
def maske(ad):
    a = cv2.imread(f'{K}site/mekan/{ad}.webp'); h, w = a.shape[:2]; pol, esik = P[ad]; m = np.zeros((h, w), np.uint8)
    for p in pol: cv2.fillPoly(m, [np.int32([(x * w / 380, y * h / 570) for x, y in p])], 255)
    m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 3)
    if esik:
        l = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255; l = cv2.GaussianBlur(l, (0, 0), 1.6); m = m * np.clip((l - esik * .7) / (esik * .6), 0, 1)
    return cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA)
for ad in P:
    m = maske(ad); cv2.imwrite(f'{K}kaynak/derinlik/mekan/{ad}_p.webp', (m * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 55])
    print(ad, os.path.getsize(f'{K}kaynak/derinlik/mekan/{ad}_p.webp'))
    if len(sys.argv) > 1:
        a = cv2.resize(cv2.imread(f'{K}site/mekan/{ad}.webp'), (W, H)).astype(np.float32); y = a * (1 - m[..., None]) + m[..., None] * np.float32([255, 0, 255]) * .8; cv2.imwrite(f'{sys.argv[1]}/{ad}.png', y)
