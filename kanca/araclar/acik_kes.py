"""Açılmış kutuları (sandık, valiz, kasa, zarf, hediye, dosya) sayfadan keser. Her birinin iki parçası olur: bütünü ve içine konanın önünde duran ön yüzü (_on).
python araclar/acik_kes.py <sayfa.png> <model klasörü>  ->  kaynak/acik/<ad>.webp, <ad>_on.webp; paketle.mjs esya/acik.json içine koyar.
Köşeler 1024'lük sayfadadır; içi: içine bir şey konacak yer. Çıktıda aynı yerler 0-100 arası yazdırılır."""
import sys, os, numpy as np, cv2; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import buyut
from PIL import Image
S = np.array(Image.open(sys.argv[1]).convert('RGBA')); net = buyut.load('b', sys.argv[2]); K = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/kaynak/acik/'
P = {   # ad: (kutu x0,y0,x1,y1, ön yüz köşeleri, içi x0,y0,x1,y1)
 'sandik': ((8, 56, 332, 452), [(0, 283), (340, 283), (340, 460), (0, 460)], (44, 150, 298, 283)),
 'valiz': ((344, 80, 674, 480), [(340, 351), (680, 351), (680, 490), (340, 490)], (376, 200, 642, 351)),
 'kasa': ((694, 98, 1018, 440), None, (740, 256, 888, 360)),
 'zarf': ((12, 558, 326, 880), [(12, 690), (20, 693), (100, 716), (150, 733), (184, 737), (215, 700), (279, 634), (330, 620), (330, 890), (12, 890)], (50, 600, 260, 735)),
 'hediye': ((308, 556, 672, 950), [(300, 719), (568, 719), (568, 560), (680, 560), (680, 960), (300, 960)], (356, 600, 554, 719)),
 'dosya': ((676, 572, 1016, 952), None, (826, 646, 992, 860)),
}
for ad, (k, on, ic) in P.items():
    x0, y0, x1, y1 = k; b = max(x1 - x0, y1 - y0) + 8; X = (x0 + x1 - b) // 2; Y = (y0 + y1 - b) // 2; c = np.zeros((b, b, 4), np.uint8); sx0, sy0, sx1, sy1 = max(0, x0), max(0, y0), min(1024, x1), min(1024, y1); c[sy0 - Y:sy1 - Y, sx0 - X:sx1 - X] = S[sy0:sy1, sx0:sx1]
    al = c[..., 3].astype(float) / 255; al = np.clip((al - .06) / .88, 0, 1); nn, lab, st, _ = cv2.connectedComponentsWithStats((al > .5).astype(np.uint8)); 
    for i in range(1, nn):
        if st[i, 4] < st[1:, 4].max(): al[cv2.dilate((lab == i).astype(np.uint8), np.ones((5, 5))) > 0] = 0
    INK = np.array([40, 24, 20.]); rgb = c[..., :3] * al[..., None] + INK * (1 - al[..., None]); B = buyut.up(net, rgb.clip(0, 255).astype(np.uint8)); A = buyut.up(net, np.repeat((al * 255).astype(np.uint8)[..., None], 3, 2))[..., 0]; A = np.clip((A.astype(float) - 20) / 215, 0, 1) * 255
    def yaz(n, m=None):
        a = A if m is None else A * m; Image.fromarray(np.dstack([B, a.astype(np.uint8)]), 'RGBA').resize((640, 640), Image.LANCZOS).save(K + n + '.webp', quality=82, method=6, alpha_quality=88)
    yaz(ad); o = B.shape[0] / b
    if on: m = np.zeros(B.shape[:2], np.uint8); cv2.fillPoly(m, [np.int32([((x - X) * o, (y - Y) * o) for x, y in on])], 255); yaz(ad + '_on', cv2.GaussianBlur(m, (0, 0), 1.2) / 255.)
    print(ad, 'içi', [round((v - q) * 100 / b) for v, q in zip(ic, (X, Y, X, Y))], os.path.getsize(K + ad + '.webp'))
