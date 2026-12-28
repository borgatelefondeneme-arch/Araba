# Gökyüzü pişirici: Poly Haven CC0 HDRI (2k .hdr) -> public/sky/<bölge>.jpg (görünen renk) + <bölge>_g.jpg (parlaklık kazancı, log2/6)
# Kullanım: python tools/gok.py <hdr klasörü>     (gerekli: numpy, opencv-python)
import cv2, json, sys, os
import numpy as np
SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'public', 'sky')
W, H, K = 2048, 1024, 6.0
# el: güneşin oyundaki yüksekliği (fotoğraf buna göre esnetilir), avg: gökyüzünün ortalama parlaklığı, sat: doygunluk, warm: güneş çevresi sıcaklığı
CFG = {
  'village': dict(src='kloofendal_48d_partly_cloudy_puresky', el=44, avg=.50, sat=1.12, ground=(.20, .22, .12)),
  'forest':  dict(src='evening_road_01_puresky', el=21, avg=.40, sat=1.25, ground=(.16, .13, .08)),
  'desert':  dict(src='lonely_road_afternoon_puresky', el=20, avg=.50, sat=1.10, ground=(.36, .26, .16)),
  'snow':    dict(src='rocky_ridge_puresky', el=15, avg=.36, sat=1.18, ground=(.42, .46, .56)),
  'city':    dict(src='kloppenheim_02_puresky', el=17, avg=.045, sat=1.30, ground=(.02, .02, .03)),
}
lum = lambda a: a @ np.array([.2126, .7152, .0722], np.float32)
meta = {}
for name, c in CFG.items():
  a = cv2.imread(os.path.join(SRC, c['src'] + '.hdr'), cv2.IMREAD_UNCHANGED)
  if a is None: a = cv2.imread(os.path.join(SRC, c['src'] + '_2k.hdr'), cv2.IMREAD_UNCHANGED)
  a = cv2.resize(a[:, :, ::-1].astype(np.float32), (W, H), interpolation=cv2.INTER_AREA)
  L = lum(a); y, x = np.unravel_index(L[:H // 2].argmax(), (H // 2, W)); e0 = (.5 - (y + .5) / H) * 180
  # güneşi istenen yüksekliğe taşı (ufuk ve tepe noktası sabit)
  el = (.5 - (np.arange(H // 2) + .5) / H) * 180; se = np.interp(el, [0, c['el'], 90], [0.2, e0, 90]); sy = ((.5 - se / 180) * H - .5).astype(np.float32)
  mx, my = np.meshgrid(np.arange(W, dtype=np.float32), sy); top = cv2.remap(a, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
  w = np.cos(np.radians(90 - el))[:, None] * np.cos(np.radians(el))[:, None]; cl = np.minimum(top, np.percentile(lum(top), 97) * 2)
  top *= c['avg'] / float((lum(cl) * w).sum() / (w.sum() * W)); l = lum(top)[..., None]; top = np.maximum(l + (top - l) * c['sat'], 0); top = np.minimum(top, 60)
  # alt yarı: gökyüzünün bulanık yansıması + zemin rengi (dolaylı ışık için)
  mir = top[::-1].copy(); small = cv2.resize(np.minimum(mir, 2.), (128, 32), interpolation=cv2.INTER_AREA); small = np.concatenate([small[:, -24:], small, small[:, :24]], 1); small = cv2.GaussianBlur(small, (0, 0), 5)[:, 24:-24]
  bl = cv2.resize(small, (W, H // 2), interpolation=cv2.INTER_CUBIC); g = np.array(c['ground'], np.float32) * c['avg'] * 2.0; t = np.linspace(0, 1, H // 2)[:, None, None] ** .35
  bot = np.maximum(bl * (1 - t) + g * t, 0); hdr = np.concatenate([top, bot], 0).astype(np.float32)
  l = lum(hdr); b = np.where(l < .5, l, .5 + (1 - np.exp(-(l - .5) / .5)) * .48); gain = np.clip(np.log2(np.maximum(l / np.maximum(b, 1e-5), 1)) / K, 0, 1)
  gs = cv2.resize(gain.astype(np.float32), (512, 256), interpolation=cv2.INTER_AREA); gq = np.round(gs * 255) / 255; gu = cv2.resize(gq.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
  base = np.clip(hdr / np.exp2(gu * K)[..., None], 0, 1); s = np.where(base <= .0031308, base * 12.92, 1.055 * np.power(np.maximum(base, 1e-8), 1 / 2.4) - .055)
  s = np.clip(s * 255 + np.random.default_rng(1).uniform(-.5, .5, s.shape), 0, 255).astype(np.uint8)
  cv2.imwrite(f'{OUT}/{name}.jpg', s[:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, 84, cv2.IMWRITE_JPEG_PROGRESSIVE, 1]); cv2.imwrite(f'{OUT}/{name}_g.jpg', np.round(gs * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])
  hz = hdr[int(H * .5) - 24:int(H * .5) - 4]; hz = np.minimum(hz, 1.2); far = np.abs((np.arange(W) + .5) / W - (x + .5) / W); far = np.minimum(far, 1 - far) > .2; hc = hz[:, far].mean((0, 1))
  meta[name] = dict(u=round((x + .5) / W, 4), el=c['el'], horizon=[round(float(v), 3) for v in hc], src=c['src'], license='CC0 polyhaven.com')
  print(name, meta[name], 'jpg', os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB +', os.path.getsize(f'{OUT}/{name}_g.jpg') // 1024, 'KB')
json.dump(meta, open(f'{OUT}/sky.json', 'w'), indent=1)
