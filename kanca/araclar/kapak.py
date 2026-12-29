"""Her oyuncu ve ifade için kapalı göz parçası üretir: gözün içi çevredeki ten renginden doldurulur, kirpik çizgisi alta iner.
   Çıktı: kaynak/kapak/<oyuncu>_kapak.webp (altı ifade alt alta) ve site/kadro/kapak.json. python araclar/kapak.py [oyuncu ...]; sonra node araclar/paketle.mjs"""
import json, sys, numpy as np, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter1d, median_filter
D = 'site/kadro/'; Y = json.load(open(D + 'yuzler.json')); SIRA = ['sakin', 'mutlu', 'ofkeli', 'uzgun', 'saskin', 'sinsi']
KIRPMAZ = {'ofkeli'}   # öfkede kaş göze değer, temiz kapanmaz
KIR_SINIR = .006         # göz çukurunda bundan çok koyu kalıntı varsa o ifade göz kırpmaz
ELE = {('k_orgu', 'sakin'), ('k_sari', 'sakin'), ('c_can', 'saskin')}   # saç teli kirpiğe karışıyor: bu ifade göz kırpmaz
HIC = {'k_gozluk'}      # kalın gözlük çerçevesi üst kirpiğe değiyor: kapak çerçeveyi bozar, bu oyuncu göz kırpmaz
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def goz(rgb, lab, g, disSol, gevsek=False):
    """tek göz: doldurulmuş renk, saydamlık ve açıklık döner"""
    H, W = lab.shape[:2]; P = np.array([[x * W, y * H] for x, y in g]); (x0, y0), (x1, y1), t, b = P; w = x1 - x0; h = max(b[1] - t[1], w * .28)
    bx0, bx1 = int(x0 - w * .34), int(x1 + w * .34); by0, by1 = int(t[1] - h * 1.5), int(b[1] + h * 2.1); L = lab[by0:by1, bx0:bx1]; im = rgb[by0:by1, bx0:bx1].astype(np.float32); n, m = L.shape[:2]; yy, xx = np.mgrid[0:n, 0:m].astype(np.float32)
    cx0, cx1, ty, dy = x0 - bx0, x1 - bx0, t[1] - by0, b[1] - by0
    yanak = L[int(dy + h * .75):int(dy + h * 1.6), int(cx0 + w * .15):int(cx1 - w * .15)].reshape(-1, 3); ten = np.median(yanak[yanak[:, 0] > np.percentile(yanak[:, 0], 40)], 0)
    fark = np.hypot(L[..., 1] - ten[1], L[..., 2] - ten[2]); tenli = (fark < 15) & (L[..., 0] > ten[0] - 24) & (L[..., 0] < ten[0] + 20)
    ust, alt, xs, kp = [], [], [], []; kose = lambda x: np.interp(x, [cx0, cx1], [y0 - by0, y1 - by0])
    dl, sl = (.36, .12) if disSol else (.12, .36)
    for x in range(int(cx0 - w * dl), int(cx1 + w * sl)):
        if not 0 <= x < m: continue
        u = np.clip((x - (cx0 + cx1) / 2) / (w / 2), -1.3, 1.3); p_ = max(0, 1 - u * u); kapak = kose(x) + (ty - kose((cx0 + cx1) / 2)) * p_; orta = kose(x) + ((ty + dy) / 2 - kose((cx0 + cx1) / 2)) * p_; o = int(orta); s = tenli[:, x]
        a = o
        while a > 3 and a > kapak - h * 2.4 and not s[a - 2:a + 1].all(): a -= 1
        # göz akındaki gölge ten sanılmış olabilir: hemen üstte ince ve koyu bir kirpik varsa onun üstüne çık
        for _ in range(2):
            yk = L[max(0, int(a - h * .42)):a, x, 0]; koyu_ = np.where(yk < ten[0] - 34)[0]
            if not len(koyu_): break
            e = max(0, int(a - h * .42)) + koyu_[-1]; f_ = e
            while f_ > 2 and L[f_, x, 0] < ten[0] - 20: f_ -= 1
            if e - f_ > h * .5: break   # bu kadar kalını kaştır
            a = f_ - 1
        ust.append(kapak - a if s[a - 2:a + 1].all() else np.nan); kp.append(kapak)
        d = o
        while d < n - 4 and d < orta + h * 1.35 and not s[d:d + 4].all(): d += 1
        alt.append(max(d, kose(x) + (dy + 2 - kose((cx0 + cx1) / 2)) * p_)); xs.append(x)
    xs = np.array(xs, float); ust = np.array(ust, float); alt = np.array(alt, float); u = (xs - (cx0 + cx1) / 2) / (w / 2)
    # kirpik kalınlığı; kaşla birleşen sütunda kaşa dokunulmaz, bulunamayan komşularından tamamlanır
    dis_ = -u if disSol else u; ici = ust[(np.abs(u) < .9) & np.isfinite(ust)]; ort = np.clip(np.percentile(ici, 30) if len(ici) else h * .2, h * .1, h * .36)
    sinir = ort * np.interp(dis_, [-.3, .5, 1], [1.7, 2.2, 3]) + 3; tek_ = np.isfinite(ust) & (ust <= sinir); bitisik = np.isfinite(ust) & (ust > sinir); yeni = np.where(tek_, ust, np.where(bitisik, ort * .75, np.nan)); iyi_ = np.isfinite(yeni); ust = np.array(kp) - (np.interp(xs, xs[iyi_], yeni[iyi_]) + 1 if iyi_.sum() > 5 else ort)
    egri = lambda v: gaussian_filter1d(median_filter(v, 11, mode='nearest'), 3, mode='nearest')
    U, A = egri(ust), np.maximum(egri(alt), egri(ust) + .5); ac = A - U; acik = max(6., float(np.max(ac[np.abs(u) < .6])))
    # doldurma: çevredeki ten pikselinden yumuşak geçiş
    Uy = np.interp(xx[0], xs, U, left=1e4, right=1e4); Ay = np.interp(xx[0], xs, A, left=-1e4, right=-1e4)
    # üst kirpikten artakalan küçük koyu parçalar da kapağın içine alınır; kaşa değen büyük parçaya dokunulmaz
    kalan = ((L[..., 0] < ten[0] - 22) & (yy < Uy[None] + 1) & (yy > Uy[None] - h * (1.25 if gevsek else .95))).astype(np.uint8); nk, et, ist, _ = cv2.connectedComponentsWithStats(kalan, connectivity=8)
    for q in range(1, nk):
        qx, qy, qw, qh, qa = ist[q]
        if qa < 4 or qa > w * h * (.34 if gevsek else .16) or qw > w * (.95 if gevsek else .62) or (yy - Uy[None])[et == q].min() < -h * (1.12 if gevsek else .85): continue
        for c in range(max(0, qx - 1), min(m, qx + qw + 1)):
            if abs(Uy[c]) < 9e3: Uy[c] = min(Uy[c], qy - 1.5 if qw < 4 else np.where((et[:, max(0, c - 1):c + 2] == q).any(1))[0].min(initial=int(Uy[c]) + 2) - 2.)
    gec = np.abs(Uy) < 9e3; Uy[gec] = np.minimum(Uy[gec], gaussian_filter1d(Uy[gec], 1.6, mode='nearest')) if gec.sum() > 3 else Uy[gec]
    ic = (yy > Uy[None] - 2.5) & (yy < Ay[None] + 2.5); iyi = tenli & ~cv2.dilate(ic.astype(np.uint8), np.ones((3, 3))).astype(bool); iyi = cv2.erode(iyi.astype(np.uint8), np.ones((3, 3))).astype(np.float32)
    dol = np.zeros_like(im); ag = np.full((n, m), 1e-6, np.float32)
    for s_, k in ((3, 1.), (7, .12), (15, .012), (34, .0012)): dol += k * cv2.GaussianBlur(im * iyi[..., None], (0, 0), s_); ag += k * cv2.GaussianBlur(iyi, (0, 0), s_)
    dol = cv2.GaussianBlur(dol / ag[..., None], (0, 0), 3.2)
    # kirpik çizgisi: köşeden köşeye, ortada göz altına yaslanır
    uu = (xx - (cx0 + cx1) / 2) / (w / 2); kx = np.interp(xx[0], [cx0, cx1], [y0 - by0, y1 - by0]); km = (y0 + y1) / 2 - by0; dip = float(np.median(A[np.abs(u) < .25])) - acik * .1; dis = -uu if disSol else uu; cz = kx[None] + (dip - km) * np.clip(1 - uu * uu, 0, 1) ** .85 - w * .16 * np.clip(dis - .95, 0, 1)
    koyu = im[(ic) & (L[..., 0] < np.percentile(L[..., 0][ic], 18))].mean(0) * .8; kal = np.clip(w * .06, 2.8, 7.5) * np.where(dis > 0, np.clip(1 - np.abs(dis / 1.42) ** 2.2, 0, 1), np.clip(1 - np.abs(dis / 1.05) ** 3, 0, 1)) ** .8 * (.85 + .35 * np.clip(dis, -1, 1))
    al = ss(kal / 2 + .9, kal / 2 - .9, np.abs(yy - cz)) * (dis < 1.42) * (dis > -1.05)
    golge = 1 - .11 * np.exp(-np.clip(cz - yy, 0, None) / (acik * .3)) - .05 * ss(0, 1, 1 - np.abs(yy - Uy[None] - 2) / (acik * .25))
    golge = np.where(yy > cz, 1 - .04 * np.exp(-(yy - cz) / 3), golge)   # kapanan gözün altı gölgelenmez
    renk = dol * golge[..., None] * np.array([1., .985, .975]); renk = renk * (1 - al[..., None]) + koyu * al[..., None]
    ortu = ss(-1.6, .6, yy - Uy[None]) * ss(1.6, -.2, yy - np.maximum(Ay[None], cz + kal / 2)) * ss(1.7, 1.56, dis) * ss(-1.2, -1.06, dis); ortu = np.maximum(ortu, al)
    # alt kirpikler ve göz akından kalan ince parlak çizgi: leke görülen sütunlarda göz altındaki dar şerit ten rengiyle örtülür
    Ag = np.where(np.abs(Ay) < 9e3, Ay, -1e4)[None]; dipc = np.maximum(Ag, cz); serit = (yy > cz + kal / 2 - 1) & (yy < dipc + h * .46) & (np.abs(uu) < 1.42)
    yerel = cv2.GaussianBlur(L[..., 0] * iyi, (0, 0), 11) / np.maximum(cv2.GaussianBlur(iyi, (0, 0), 11), 1e-3); leke = serit & ((L[..., 0] < yerel - 9) | (L[..., 0] > yerel + 10)); sut = cv2.dilate((leke.sum(0) >= 2).astype(np.uint8)[None], np.ones((1, max(5, int(w * .14))))).astype(np.float32)[0]; sut = gaussian_filter1d(sut, 4)
    alt_ = ss(-1.5, .8, yy - (cz + kal / 2 - 1)) * ss(h * .5, h * .3, yy - dipc) * ss(1.46, 1.3, np.abs(uu)) * np.clip(sut * 1.3, 0, 1)[None]; ortu = np.maximum(ortu, alt_ * (1 - al))
    # kalıntı ölçümü: kapandıktan sonra göz çukurunda hâlâ koyu duran piksel (kapanan göze oranı)
    son = im * (1 - ortu[..., None]) + renk * ortu[..., None]; sL = cv2.cvtColor(np.clip(son, 0, 255).astype(np.float32) / 255, cv2.COLOR_RGB2LAB)[..., 0]; kpy = np.interp(xx[0], xs, np.array(kp), left=1e4, right=1e4)
    bolge = (np.abs(uu) < 1.02) & (yy > kpy[None] - h * .22) & (yy < cz - kal / 2 - 3); koyu2 = bolge & (sL < ten[0] - 24)
    if koyu2.sum() > 8:   # göz çukurunda kalan parça: üstündeki kaşa kadar değil, yalnız göz açıklığının içinde ten rengiyle örtülür
        ek = cv2.GaussianBlur((cv2.dilate(koyu2.astype(np.uint8), np.ones((9, 9))) & cv2.dilate(bolge.astype(np.uint8), np.ones((3, 3)))).astype(np.float32), (0, 0), 1.3); ortu = np.maximum(ortu, np.clip(ek * 1.6, 0, 1) * (yy < cz))
        son = im * (1 - ortu[..., None]) + renk * ortu[..., None]; sL = cv2.cvtColor(np.clip(son, 0, 255).astype(np.float32) / 255, cv2.COLOR_RGB2LAB)[..., 0]
    kir = (bolge & (sL < ten[0] - 30)).sum() / (w * h)
    return renk, ortu, (bx0, by0), acik, kir

def oyuncu(o):
    hucre = []; bilgi = {}; kirler = {}
    for d in SIRA:
        rgb = np.asarray(Image.open(f'{D}{o}_{d}.webp').convert('RGBA'))[..., :3]; H, W = rgb.shape[:2]; lab = cv2.cvtColor(rgb.astype(np.float32) / 255, cv2.COLOR_RGB2LAB); f = Y[o][d]; r = [goz(rgb, lab, f['gsol'], True, d != 'ofkeli'), goz(rgb, lab, f['gsag'], False, d != 'ofkeli')]
        kirler[d] = max(q[4] for q in r)
        x0 = min(q[2][0] for q in r); y0 = min(q[2][1] for q in r); x1 = max(q[2][0] + q[0].shape[1] for q in r); y1 = max(q[2][1] + q[0].shape[0] for q in r); renk = np.zeros((y1 - y0, x1 - x0, 3), np.float32); al = np.zeros((y1 - y0, x1 - x0), np.float32)
        for c, a, (bx, by), _, _ in r: yv, xv = slice(by - y0, by - y0 + a.shape[0]), slice(bx - x0, bx - x0 + a.shape[1]); k = a > al[yv, xv]; al[yv, xv] = np.maximum(al[yv, xv], a); renk[yv, xv][k] = c[k]
        yer = np.where(al.max(1) > .02)[0]; s0, s1 = max(0, yer[0] - 6), min(al.shape[0], yer[-1] + 7); hucre.append((renk[s0:s1], al[s0:s1])); bilgi[d] = [x0 / W, (y0 + s0) / H, (x1 - x0) / W, (s1 - s0) / H, max(r[0][3], r[1][3]) / H]
    G = max(c.shape[1] for c, _ in hucre); G += G % 2; T = sum(c.shape[0] for c, _ in hucre); atlas = np.zeros((T, G, 4), np.uint8); y = 0
    for d, (c, a) in zip(SIRA, hucre): atlas[y:y + c.shape[0], :c.shape[1], :3] = np.clip(c, 0, 255); atlas[y:y + c.shape[0], :c.shape[1], 3] = np.clip(a * 255, 0, 255); bilgi[d] = [round(float(v), 5) for v in bilgi[d] + [y / T, c.shape[0] / T, c.shape[1] / G]]; y += c.shape[0]
    for d in SIRA:
        if d in KIRPMAZ or (o, d) in ELE or kirler[d] > KIR_SINIR: bilgi.pop(d, None)
    print(o, ' '.join(f'{d}:{kirler[d] * 100:.2f}{"" if d in bilgi else " x"}' for d in SIRA))
    Image.fromarray(atlas).save(f'kaynak/kapak/{o}_kapak.webp', quality=86, method=6); return bilgi

if __name__ == '__main__':
    try: K = json.load(open(D + 'kapak.json'))
    except FileNotFoundError: K = {}
    for o in sys.argv[1:] or sorted(Y):
        if o in HIC: K.pop(o, None)
        else: K[o] = oyuncu(o)
    json.dump(K, open(D + 'kapak.json', 'w'), separators=(',', ':')); print(len(K), 'oyuncu')
