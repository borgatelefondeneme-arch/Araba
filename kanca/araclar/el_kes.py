"""Hazır karelerdeki boyalı elleri keser: olay resimlerinde her oyuncunun kendi ten ve kumaş rengiyle kullanılır.
Çıktı: kaynak/el/<ad>.webp (ten katmanı) ve kaynak/el/<ad>_k.webp (kol ağzı katmanı). Renkler griye yakın ortalamaya çekilir, sahnede çarpılarak boyanır."""
import os, sys, numpy as np, cv2, json
from PIL import Image
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site'); P = os.path.join(KOK, 'plan')

def kare_yolu(ad):   # anahtar resminin kolları artık gri: el parçaları renkli ilk hâlinden kesilir
    return os.path.join(KOK, '..', 'kaynak', 'plan', 'anahtarver_kesik.webp') if ad == 'anahtarver' else os.path.join(P, ad + '.webp')
# ad: (kare, kırpma, ölçek, ten çokgeni, kumaş çokgeni, çıkarılacak çokgenler); çokgenler kırpmanın ölçeklenmiş hâlinde
E = {
 'tut': ('yirtma', (650, 300, 1024, 900), 1.0333, [(36,136),(52,92),(150,42),(192,38),(228,70),(268,78),(304,130),(324,188),(348,262),(342,335),(322,430),(252,356),(262,330),(236,302),(206,308),(178,292),(138,270),(108,262),(90,238),(62,242),(38,202)], [(322,190),(386,226),(386,604),(300,590),(236,512),(212,470),(250,366),(320,432),(346,335),(350,262)], []),
 'avuc': ('anahtarver', (270, 600, 1024, 1130), 1.1698, [(12,50),(80,25),(170,48),(340,115),(480,85),(560,95),(645,125),(648,310),(560,302),(280,322),(130,240)], [(620,120),(740,60),(884,14),(884,592),(668,602),(596,300),(640,305)], [(280,0),(370,0),(370,52),(280,52)]),
 'cimdik': ('anahtarver', (0, 0, 580, 560), 1.1071, [(228,270),(262,205),(300,140),(330,128),(420,132),(520,112),(560,150),(618,236),(612,300),(580,400),(576,440),(556,446),(532,436),(500,420),(440,372),(352,328),(270,308)], [(0,0),(90,0),(300,96),(318,122),(266,200),(226,272),(236,338),(214,374),(130,474),(0,380)], [(430,384),(500,424),(520,440),(536,440),(552,448),(620,448),(620,620),(430,620)]),
 'yaka': ('sarilma', (0, 370, 680, 1060), .8986, [(286,256),(362,196),(368,146),(410,56),(480,18),(506,30),(504,44),(470,84),(528,64),(574,70),(576,106),(548,130),(594,128),(596,170),(584,184),(586,212),(562,220),(570,250),(546,262),(470,286),(420,300),(312,390)], [(0,372),(170,296),(284,240),(296,254),(320,384),(344,398),(346,424),(230,480),(0,612)], []),
 'dayan': ('omuzael', (0, 500, 620, 1300), .775, [(104,192),(130,120),(190,60),(222,44),(280,34),(330,36),(414,56),(414,72),(388,82),(372,120),(340,184),(400,140),(428,134),(432,156),(390,220),(318,272),(262,292),(240,290),(150,196)], [(0,300),(60,216),(110,190),(160,196),(206,228),(240,280),(258,310),(258,380),(200,470),(190,520),(120,566),(0,620)], []),
}
def yap(ad):
    kare, k, s, ten, kum, cik = E[ad]; a = np.array(Image.open(kare_yolu(kare)).convert('RGBA').crop(k)); h, w = a.shape[:2]; g = lambda l: (np.array(l, np.float32) / s).round().astype(np.int32)
    b = a[..., :3][..., ::-1].copy(); al = a[..., 3]; hsv = cv2.cvtColor(b, cv2.COLOR_BGR2HSV)
    def bolge(l, bu, ob):
        m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [g(l)], 1); o = np.zeros((h, w), np.uint8); cv2.fillPoly(o, [g(ob)], 1); ic = cv2.erode(m, np.ones((13, 13))); dis = cv2.dilate(m, np.ones((11, 11)))
        t = np.full((h, w), cv2.GC_BGD, np.uint8); t[dis > 0] = cv2.GC_PR_BGD; t[m > 0] = cv2.GC_PR_FGD; t[ic > 0] = cv2.GC_FGD; t[al < 60] = cv2.GC_BGD; t[(o > 0) & (m == 0)] = cv2.GC_BGD
        for c in cik and [cik] or []: z = np.zeros((h, w), np.uint8); cv2.fillPoly(z, [g(c)], 1); t[z > 0] = cv2.GC_BGD
        cv2.grabCut(b, t, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK); r = ((t == 1) | (t == 3)).astype(np.uint8); n, et, ist, _ = cv2.connectedComponentsWithStats(r); 
        if n > 1: r = (et == 1 + np.argmax(ist[1:, 4])).astype(np.uint8)
        r = cv2.morphologyEx(r, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); return r
    mt, mk = bolge(ten, 't', kum), bolge(kum, 'k', ten); mk[mt > 0] = 0
    if ad in ('yaka', 'dayan'):   # parmak arasında kalan arka kumaş atılır
        koyu = ((hsv[..., 1] < 90) & (hsv[..., 2] < 130) & (mt > 0)).astype(np.uint8); koyu = cv2.morphologyEx(koyu, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); mt[cv2.dilate(koyu, np.ones((5, 5))) > 0] = 0; n, et, ist, _ = cv2.connectedComponentsWithStats(mt); mt = (et == 1 + np.argmax(ist[1:, 4])).astype(np.uint8)
    birlik = cv2.morphologyEx((mt | mk), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); bos = (birlik > 0) & (mt == 0) & (mk == 0) & (al > 60); mk[bos] = 1
    kom = cv2.dilate(mk, np.ones((3, 3), np.uint8), iterations=7) * mt   # kol ağzı tenin altına sürer: araya zemin sızmaz
    f = b.astype(np.float32); out = {}
    for tur, m in (('', mt), ('_k', mk)):
        if m.sum() < 50: continue
        sec = m > 0; m = m | kom if tur else m; ort = np.array([np.median(f[..., i][sec & (f.mean(-1) > np.percentile(f.mean(-1)[sec], 35))]) for i in range(3)])
        if tur: y = f.mean(-1, keepdims=True); q = np.repeat(y / max(1, np.median(y[..., 0][sec])) * 120, 3, 2); q = np.where(q > 120, 120 + (q - 120) * .6, q); q[(kom > 0)] = np.minimum(q[(kom > 0)], 62)
        else: q = f / ort * np.array([128., 158., 205.]); ust = q.max(-1, keepdims=True); q = q * np.where(ust > 226, (226 + (ust - 226) * .35) / np.maximum(ust, 1), 1)   # parlak ışık çizgisi yumuşar
        A = cv2.GaussianBlur(cv2.erode(m, np.ones((3, 3))).astype(np.float32), (0, 0), 1.0) * (al / 255. if al.min() < 250 else 1)
        out[tur] = np.dstack([np.clip(q, 0, 255), A * 255]).astype(np.uint8)
    hepsi = cv2.max(out[''][..., 3], out['_k'][..., 3] if '_k' in out else 0); ys, xs = np.where(hepsi > 8); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; olc = min(1, 460 / max(x1 - x0, y1 - y0))
    for tur, c in out.items():
        c = c[y0:y1, x0:x1]; c = cv2.resize(c, None, fx=olc, fy=olc, interpolation=cv2.INTER_AREA); Image.fromarray(c[..., [2, 1, 0, 3]], 'RGBA').save(os.path.join(KOK, '..', 'kaynak', 'el', ad + tur + '.webp'), quality=90, method=6)
    ty, tx = np.where(mt > 0); print(ad, c.shape[1], c.shape[0], 'ten', [round(float(v), 3) for v in ((tx.min() - x0) / (x1 - x0), (ty.min() - y0) / (y1 - y0), (tx.max() - x0) / (x1 - x0), (ty.max() - y0) / (y1 - y0))])
for ad in sys.argv[1:] or E: yap(ad)
