# Ses miksi: oyunun müziği + çekim sırasında kaydedilen gerçek oyun sesleri + motor benzetimi + seslendirme.
# Kullanım: python ses.py kurgu.json klip_klasoru cikti.wav
import json, sys, os, numpy as np, soundfile as sf, librosa
from scipy.signal import butter, sosfilt, sosfiltfilt
from scipy.ndimage import maximum_filter1d, uniform_filter1d
tl, clips, out = sys.argv[1:4]; T = json.load(open(tl)); SR = 48000; HERE = os.path.dirname(os.path.abspath(__file__)); SFX = os.path.join(HERE, '../../public/sfx/')
N = int(round(T['frames'] / T['fps'] * SR)); rng = np.random.default_rng(3); _c = {}
def load(p):
    if p not in _c:
        y, sr = sf.read(p, always_2d=True); y = y.T.astype(np.float32)
        if y.shape[0] == 1: y = np.vstack([y, y])
        if sr != SR: y = librosa.resample(y, orig_sr=sr, target_sr=SR)
        _c[p] = y[:2]
    return _c[p]
def rate(y, r): 
    if abs(r - 1) < 1e-3: return y
    n = int(y.shape[1] / r); t = np.arange(n) * r; return np.stack([np.interp(t, np.arange(y.shape[1]), c) for c in y]).astype(np.float32)
def add(bus, y, at, g=1.0, pan=0.0):
    i = int(round(at * SR)); 
    if i < 0: y = y[:, -i:]; i = 0
    n = min(y.shape[1], bus.shape[1] - i)
    if n > 0: bus[0, i:i+n] += y[0, :n] * g * (1 - max(0, pan)); bus[1, i:i+n] += y[1, :n] * g * (1 + min(0, pan))
db = lambda d: 10 ** (d / 20)
def filt(y, f, kind, o=4): return sosfiltfilt(butter(o, f, kind, fs=SR, output='sos'), y).astype(np.float32)
def env(pts, n=N): t = np.arange(n) / SR; p = sorted(pts); return np.interp(t, [a for a, _ in p], [b for _, b in p]).astype(np.float32)
# --- sentez vurgular (sinema geçişleri)
def whoosh(d=0.6, lo=300, hi=5000):
    n = int(d * SR); t = np.linspace(0, 1, n); x = rng.standard_normal((2, n)).astype(np.float32); o = np.zeros_like(x); K = 14
    for k in range(K): c = lo * (hi / lo) ** (k / (K - 1)); b = sosfilt(butter(2, [c * .8, min(c * 1.25, SR * .45)], 'band', fs=SR, output='sos'), x); w = np.exp(-((t - (k / (K - 1)) * .75 - .1) / .13) ** 2); o += b * w
    e = np.sin(np.pi * np.clip(t, 0, 1)) ** 1.5; o *= e; return o / (np.abs(o).max() + 1e-6)
def boom(d=1.4, f0=95, f1=34): # bas gövde + telefon hoparlöründe de duyulan orta katman
    n = int(d * SR); t = np.arange(n) / SR; f = f1 + (f0 - f1) * np.exp(-t * 9); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2); c = rng.standard_normal(n) * np.exp(-t * 60) * .35
    f2 = 90 + 110 * np.exp(-t * 14); y2 = np.sin(2 * np.pi * np.cumsum(f2) / SR) * np.exp(-t * 9) * .55; y = np.tanh((y + y2 + c) * 2.6)
    m = np.stack([sosfilt(butter(2, [320, 3200], 'band', fs=SR, output='sos'), rng.standard_normal(n)) for _ in range(2)]); m = m / np.abs(m).max() * np.exp(-t * 13); h = np.stack([sosfilt(butter(2, 4000, 'high', fs=SR, output='sos'), rng.standard_normal(n)) for _ in range(2)]); h = h / np.abs(h).max() * np.exp(-t * 7) * .35
    return (np.stack([y, y]) * .8 + m * .95 + h).astype(np.float32)
def riser(d=1.6):
    n = int(d * SR); t = np.linspace(0, 1, n); x = rng.standard_normal((2, n)).astype(np.float32); o = np.zeros_like(x); 
    for k in range(12): c = 400 * 18 ** (k / 11); o += sosfilt(butter(2, [c * .85, min(c * 1.2, 20000)], 'band', fs=SR, output='sos'), x) * np.exp(-((t - k / 11) / .16) ** 2)
    f = 180 * 2 ** (t * 2.3); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * .35; o = o / np.abs(o).max() + s; o *= t ** 2.2; return (o / np.abs(o).max()).astype(np.float32)
def revcym(d=1.2): y = whoosh(d, 2500, 9000); n = y.shape[1]; return y * np.linspace(0, 1, n) ** 2
def blast(d=.8): # patlamanın telefonda da duyulan orta bantlı kuyruğu
    n = int(d * SR); t = np.arange(n) / SR; m = np.stack([sosfilt(butter(2, [380, 4200], 'band', fs=SR, output='sos'), rng.standard_normal(n)) for _ in range(2)]); m = m / np.abs(m).max() * (np.exp(-t * 4.2) * .75 + np.exp(-t * 30) * .5) * np.minimum(1, (d - t) / .15); return (np.tanh(m * 1.8) * .8).astype(np.float32)
SYN = {'blast': blast, 'whoosh': whoosh, 'boom': boom, 'riser': riser, 'cym': revcym}
music = np.zeros((2, N), np.float32); fx = np.zeros((2, N), np.float32); eng = np.zeros((2, N), np.float32); vo = np.zeros((2, N), np.float32)
A = T['audio']
for m in A['music']:
    y = load(SFX + m['f']); a = int(m.get('from', 0) * SR); n = int(m['dur'] * SR); y = y[:, a:a+n].copy(); fi, fo = int(m.get('fi', .01) * SR), int(m.get('fo', .02) * SR); y[:, :fi] *= np.linspace(0, 1, fi); y[:, -fo:] *= np.linspace(1, 0, fo); add(music, y, m['at'], db(m.get('g', 0)))
if A.get('musicEnv'): music *= env([(a, db(b)) for a, b in A['musicEnv']])
if A.get('lowpass'): # ağır çekimde müzik suyun altına iner
    lp = filt(music, 520, 'low'); k = env([(0, 0)] + [tuple(p) for p in A['lowpass']] + [(N / SR, 0)]); music = music * (1 - k) + lp * k * 1.35
# --- oyunun kendi ses olayları
MAP = {'star': ('coin2.wav', -15), 'diamond': ('diamond.mp3', -9), 'power': ('powerup.mp3', -11), 'crash': ('crash2.wav', -7), 'bump': ('bump.mp3', -8), 'jump': ('jump.mp3', -8), 'land': ('land.mp3', -5), 'nitro': ('nitro2.wav', -5), 'win': ('win.mp3', -7), 'tires': ('tires.mp3', -11), 'horn': ('horn.mp3', -12), 'pop': ('shift.wav', -4), 'shift': ('shift.wav', -10), 'buy': ('powerup.mp3', -12), 'go': ('go.mp3', -8), 'countdown': ('countdown.mp3', -8)}
LEAD = {'shift.wav': .055, 'bump.mp3': .085, 'land.mp3': .14, 'horn.mp3': .1} # dosyanın başındaki gecikme: asıl vuruş ana otursun
def nitro(): # dosyada iki ayrı püskürme var; güçlü olan başa alınır, arkada sahipsiz ses kalmaz
    y = load(SFX + 'nitro2.wav'); a = y[:, :int(.72 * SR)].copy(); a[:, -int(.1 * SR):] *= np.linspace(1, 0, int(.1 * SR)); b = y[:, int(1.085 * SR):int(1.55 * SR)].copy(); f = int(.18 * SR); b[:, -f:] *= np.linspace(1, 0, f); g = int(.004 * SR); b[:, :g] *= np.linspace(0, 1, g); a[:, :b.shape[1]] += b * .62; return a / max(1., np.abs(a).max())
LAY = [('eng_idle.wav', 900), ('eng_low.wav', 2500), ('eng_mid.wav', 4500), ('eng_high.wav', 6800)]; GE = [9, 15, 22, 30, 40, 70]
for s in T['shots']:
    p = os.path.join(clips, s['clip'] + '.json')
    if not os.path.exists(p): continue
    R = json.load(open(p)); dur = s['n'] / T['fps']; last = -1; yakin = {}; g0 = s.get('fxg', 0)
    log = np.array(R['log'][:s['n']] or [[0, 0, 1, 0]], float); kk = lambda t: log[min(len(log) - 1, int(t * T['fps'])), 2]
    for t, k in R['events']:
        if t > dur: continue
        if k == 'star':
            if t - last < .06: continue
            last = t
        dd = 0
        if k in ('bump', 'power', 'jump', 'crash', 'land'): # aynı anda üst üste binen aynı sesler
            yakin[k] = [q for q in yakin.get(k, []) if t - q < .08]; dd = len(yakin[k])
            if dd >= 2: continue
            yakin[k].append(t)
        r = .55 + .45 * min(1, kk(t)) if kk(t) < .95 else 1
        if k == 'shock': add(fx, rate(load(SFX + 'crash2.wav'), .6), s['at'] + t, db(-6 + g0)); add(fx, load(SFX + 'crash2.wav'), s['at'] + t, db(-7 + g0)); continue
        if k == 'nearMiss': add(fx, whoosh(.35, 700, 6000), s['at'] + t - .12, db(-9 + g0)); add(fx, rate(load(SFX + 'tires.mp3'), 1.3), s['at'] + t, db(-14 + g0)); continue
        if k == 'nitro': # planın kesmesini aşmaz
            y = rate(nitro(), max(r, .75))[:, :max(1, int((dur - t) * SR))].copy(); f = min(y.shape[1], int(.05 * SR)); y[:, -f:] *= np.linspace(1, 0, f); add(fx, y, s['at'] + t, db(-6 + g0)); continue
        if k == 'bump' and dd == 0: add(fx, rate(load(SFX + 'crash2.wav'), 1.35), s['at'] + t, db(-15 + g0))
        if k in MAP: f, g = MAP[k]; j = 1 + (rng.random() - .5) * .08; add(fx, rate(load(SFX + f), r * j), s['at'] + t - LEAD.get(f, 0) / (r * j), db(g + g0 - 6 * dd))
    if s.get('eng', 0) is None or log[:, 0].max() < 1: continue
    # motor: audio.js'teki 4 katmanlı kayıt karışımı
    n = int(dur * SR); ft = np.arange(len(log)) / T['fps']; tt = np.arange(n) / SR; v = log[:, 0]; rp = np.zeros(len(v)); g = next((i for i, x in enumerate(GE) if v[0] <= x), 5); rpm = 4200.
    for i, a in enumerate(v):
        while g < 5 and a > GE[g]: g += 1
        while g > 0 and a < GE[g-1] * .8: g -= 1
        lo = GE[g-1] * .8 if g else 0; tg = 1000 + min(1, max(0, (a - lo) / (GE[g] - lo))) * 5600 + (600 if log[i, 1] else 0) + (350 if log[i, 3] > .3 else 0); rpm += (min(7000, tg) - rpm) * .11; rp[i] = rpm * (.42 + .58 * min(1, log[i, 2] ** .5))
    r = np.interp(tt, ft, rp); w = np.stack([np.maximum(0, 1 - np.abs(np.log(np.maximum(r, 300)) - np.log(c)) / .75) for _, c in LAY]); w /= w.sum(0) + 1e-6; e = np.zeros((2, n), np.float32)
    for (f, c), ww in zip(LAY, w): y = load(SFX + f)[:, int(.15 * SR):-int(.15 * SR)]; ph = np.cumsum(np.clip(r / c, .35, 1.5)) % (y.shape[1] - 1); i0 = ph.astype(int); fr = ph - i0; e += (y[:, i0] * (1 - fr) + y[:, np.minimum(i0 + 1, y.shape[1] - 1)] * fr) * np.sqrt(ww)
    y = load(SFX + 'road.wav'); e += y[:, np.arange(n) % y.shape[1]] * .5; f = int(.03 * SR); e[:, :f] *= np.linspace(0, 1, f); e[:, -f:] *= np.linspace(1, 0, f); bo = np.interp(tt, ft, log[:, 1]) * .35 + 1; add(eng, e * bo, s['at'], db(-15 + s.get('eng', 0)))
    if s.get('siren') is not None: # oyunun siren sesi; [baş, son] verilirse yaklaşır
        ph = np.floor((tt + s['at']) / .4137931) % 2; fr = np.where(ph > 0, 987.8, 659.3); k = int(.03 * SR); fr = np.convolve(np.pad(fr, (k, k), 'edge'), np.ones(k) / k, 'same')[k:-k][:n]; q = np.sign(np.sin(2 * np.pi * np.cumsum(fr) / SR)); q = filt(q[None], 1800, 'low', 2)[0]; q[:f] *= np.linspace(0, 1, f); q[-f:] *= np.linspace(1, 0, f); add(fx, np.stack([q, q]) * db(-25 + np.linspace(*(s['siren'] if isinstance(s['siren'], list) else [s['siren']] * 2), n)), s['at'])
for h in A.get('hits', []):
    if h['k'] in SYN: y = SYN[h['k']](**({'d': h['d']} if 'd' in h else {})); add(fx, y, h['at'] - (y.shape[1] / SR if h['k'] in ('riser', 'cym') else (.3 * y.shape[1] / SR * 1.6 if h['k'] == 'whoosh' else 0)), db(h.get('g', -8)), h.get('pan', 0))
    else: f, g = MAP[h['k']]; add(fx, rate(load(SFX + f), h.get('r', 1)), h['at'] - LEAD.get(f, 0) / h.get('r', 1), db(h.get('g', g)), h.get('pan', 0))
for v in A.get('vo', []):
    if not os.path.exists(v['f']): print('ses yok', v['f']); continue
    y = load(v['f']).copy(); y = filt(y, 90, 'high', 2); pk = np.sqrt((y ** 2).mean() + 1e-9) ; y *= db(-17) / max(pk, 1e-4) ; y = np.tanh(y * 1.25) / 1.1; add(vo, y, v['at'], db(v.get('g', 0)))
# --- seslendirme altında müzik ve efekt kısılır
a = np.abs(vo).max(0); k = int(.02 * SR); a = np.convolve(a, np.ones(k) / k, 'same'); on = (a > .02).astype(np.float32); on = np.convolve(np.pad(on, int(.18 * SR), 'edge'), np.hanning(int(.36 * SR)) / np.hanning(int(.36 * SR)).sum(), 'same')[int(.18 * SR):-int(.18 * SR)][:N]; on = np.clip(on * 1.6, 0, 1); du = 1 - on * (1 - db(-6.5)); df = 1 - on * (1 - db(-5))
kick = np.abs(fx).max(0); mix = music * db(A.get('mg', -4)) * du + fx * df * db(A.get('fg', 0)) + eng * df * db(A.get('eg', 0)) + vo * db(A.get('vg', 1.5))
lo = filt(mix, 150, 'low'); hi = mix - lo; e = uniform_filter1d(maximum_filter1d(np.abs(lo).max(0), int(.03 * SR)), int(.02 * SR)); lo *= np.minimum(1, .34 / np.maximum(e, 1e-4)); mix = lo + hi # bas ayrı sınırlanır, müziği ezmez
if A.get('end'): mix *= env([(0, 0), (.012, 1), (A['end'][0], 1), (A['end'][1], 0)])
mix = np.tanh(mix * .9) ; mix /= max(1, np.abs(mix).max() / .97); sf.write(out, mix.T, SR, subtype='PCM_24')
for n_, b in [('müzik', music), ('efekt', fx), ('motor', eng), ('ses', vo)]: print(n_, 'tepe', round(float(np.abs(b).max()), 2), 'rms dB', round(float(20 * np.log10(np.sqrt((b ** 2).mean()) + 1e-9)), 1))
