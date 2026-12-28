// ses.js ölçümü: her tema, efekt ve ortam sesini üretir, seviyeleri ve dikişleri ölçer, canlı zinciri dener.
//   node test/ses_test.mjs            → tablo, hata varsa çıkış kodu 1
//   node test/ses_test.mjs --goruntu  → ayrıca WAV ve spektrogram yazar (KANCA_SES_CIKTI ya da /tmp/claude-0/.../ses)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { loadavg, cpus } from 'node:os';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const KOK = join(dirname(fileURLToPath(import.meta.url)), '..', 'site');
const CIKTI = process.env.KANCA_SES_CIKTI || '/tmp/claude-0/s/466198932768/scratchpad/ses';
const GORUNTU = process.argv.includes('--goruntu');
const bas0 = Date.now();
const hatalar = [];
const bekle = (kosul, mesaj) => { if (!kosul) hatalar.push(mesaj); };
const yuk = () => loadavg()[0];
const db = (x) => (x > 0 ? 20 * Math.log10(x) : -200);
const y = (x, n = 1) => (Number.isFinite(x) ? x.toFixed(n) : String(x));

/* ---- ölçüm ---- */
function biquad(x, b0, b1, b2, a1, a2) {
  const o = new Float64Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; o[i] = v; }
  return o;
}
function kAgirlik(x, fs) {      // BS.1770 K ağırlığı, örnekleme hızına göre yeniden hesaplanır
  let K = Math.tan(Math.PI * 1681.974450955533 / fs), Q = 0.7071752369554196;
  const Vh = Math.pow(10, 3.999843853973347 / 20), Vb = Math.pow(Vh, 0.4996667741545416); let a0 = 1 + K / Q + K * K;
  x = biquad(x, (Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0);
  K = Math.tan(Math.PI * 38.13547087602444 / fs); Q = 0.5003270373238773; a0 = 1 + K / Q + K * K;
  return biquad(x, 1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0);
}
function lufs(kan, fs) {
  const k = kan.map((x) => kAgirlik(x, fs)), b = Math.round(0.4 * fs), a = b >> 2, e = [];
  for (let i = 0; i + b <= k[0].length; i += a) { let t = 0; for (const x of k) { let s = 0; for (let j = i; j < i + b; j++) s += x[j] * x[j]; t += s / b; } e.push(t); }
  if (!e.length) { let t = 0; for (const x of k) { let s = 0; for (const v of x) s += v * v; t += s / x.length; } e.push(t); }
  const L = (t) => -0.691 + 10 * Math.log10(t || 1e-20), ort = (d) => d.reduce((p, c) => p + c, 0) / (d.length || 1);
  const g1 = e.filter((t) => L(t) > -70), esik = L(ort(g1)) - 10;
  return L(ort(g1.filter((t) => L(t) > esik)));
}
const DON = new Map();
// Küçük hoparlör: 350 Hz altı 12 dB/oktav düşer. Efektler telefonda da duyulmalı.
function telefon(kan, fs) {
  const w = 2 * Math.PI * 350 / fs, c = Math.cos(w), al = Math.sin(w) / 1.414, a0 = 1 + al;
  return lufs(kan.map((x) => biquad(x, (1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0, (1 - al) / a0)), fs);
}
function fft(re, im) {
  const n = re.length; let w = DON.get(n);
  if (!w) { w = [new Float64Array(n / 2), new Float64Array(n / 2)]; for (let k = 0; k < n / 2; k++) { w[0][k] = Math.cos(-2 * Math.PI * k / n); w[1][k] = Math.sin(-2 * Math.PI * k / n); } DON.set(n, w); }
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let s = 2; s <= n; s <<= 1) { const h = s >> 1, u = n / s; for (let i = 0; i < n; i += s) for (let k = 0; k < h; k++) { const c = w[0][k * u], d = w[1][k * u], a = i + k, b = a + h, r = re[b] * c - im[b] * d, q = re[b] * d + im[b] * c; re[b] = re[a] - r; im[b] = im[a] - q; re[a] += r; im[a] += q; } }
}
function tayf(kan, fs) {        // bant başına enerji payı (dB, toplama göre)
  const N = 8192, g = new Float64Array(N / 2), x = kan[0].map((v, i) => (v + kan[1][i]) / 2), adim = Math.max(N / 2, Math.floor((x.length - N) / 40));
  for (let i = 0; i + N <= x.length || i === 0; i += adim) {
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let j = 0; j < N && i + j < x.length; j++) re[j] = x[i + j] * (0.5 - 0.5 * Math.cos(2 * Math.PI * j / N));
    fft(re, im); for (let j = 0; j < N / 2; j++) g[j] += re[j] * re[j] + im[j] * im[j];
  }
  const top = g.reduce((p, c) => p + c, 0) || 1e-20, pay = (a, b) => { let t = 1e-20; for (let j = Math.floor(a * N / fs); j < Math.min(N / 2, b * N / fs); j++) t += g[j]; return 10 * Math.log10(t / top); };
  return { alt60: pay(0, 60), bas: pay(60, 250), orta: pay(250, 1000), konusma: pay(1000, 4000), tiz: pay(6000, fs / 2) };
}
function olc({ L, R, fs }, dongu) {
  const n = L.length; let tepe = 0, kare = 0, dcL = 0, dcR = 0, atla = 0, sus = 0, susEnb = 0;
  for (const x of [L, R]) for (let i = 0; i < n; i++) { const a = Math.abs(x[i]); if (a > tepe) tepe = a; kare += x[i] * x[i]; if (!(a >= 0)) hatalar.push('NaN'); if (i > 0) { const d = Math.abs(x[i] - x[i - 1]); if (d > atla) atla = d; } }
  for (let i = 0; i < n; i++) { dcL += L[i]; dcR += R[i]; }
  const d = Math.round(fs * 0.05); // 50 ms'lik dilimlerde -60 dBFS altı sessiz sayılır
  for (let i = 0; i + d <= n; i += d) { let e = 0; for (let j = i; j < i + d; j++) e += L[j] * L[j] + R[j] * R[j]; if (Math.sqrt(e / d / 2) < 0.001) { sus += 0.05; susEnb = Math.max(susEnb, sus); } else sus = 0; }
  // Dikiş: son örnekten ilk örneğe geçişte ikinci fark, çevredeki 2x40 ms'nin en büyük ikinci farkına oranlanır
  let dikis = 0;
  if (dongu) for (const x of [L, R]) {
    const al = (i) => x[((i % n) + n) % n], ik = (i) => Math.abs(al(i + 1) - 2 * al(i) + al(i - 1)), w = Math.round(0.04 * fs);
    let cev = 1e-9; for (let i = -w; i < w; i++) if (i < -3 || i > 3) cev = Math.max(cev, ik(i));
    for (let i = -2; i <= 2; i++) dikis = Math.max(dikis, ik(i) / cev);
  }
  return { sure: n / fs, tepe: db(tepe), rms: db(Math.sqrt(kare / n / 2)), dc: db(Math.max(Math.abs(dcL), Math.abs(dcR)) / n), lufs: lufs([L, R], fs), dikis, susEnb, tayf: tayf([L, R], fs) };
}
function wav({ L, R, fs }) {
  const n = L.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(fs, 24); b.writeUInt32LE(fs * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-1, Math.min(1, L[i])) * 32767 | 0, 44 + i * 4); b.writeInt16LE(Math.max(-1, Math.min(1, R[i])) * 32767 | 0, 46 + i * 4); }
  return b;
}

/* ---- sayfa ---- */
const tarayici = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const sayfa = await tarayici.newPage(), cdp = await tarayici.newBrowserCDPSession();
// Makine başka işlerle doluyken duvar saati yanıltır: sayfa sürecinin harcadığı işlemci süresi de ölçülür
const islemci = async () => (await cdp.send('SystemInfo.getProcessInfo')).processInfo.filter((p) => p.type === 'renderer').reduce((t, p) => t + p.cpuTime, 0) * 1000;
sayfa.on('pageerror', (e) => hatalar.push('sayfa hatası: ' + e.message));
await sayfa.route('**/*', (r) => {
  const u = new URL(r.request().url());
  if (u.pathname === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>ses</title><script src="/js/ses.js"></script>' });
  if (u.pathname === '/replik.wav') return r.fulfill({ contentType: 'audio/wav', body: replik() });
  if (u.pathname === '/bozuk.mp3') return r.fulfill({ contentType: 'audio/mpeg', body: 'ses degil' });
  try { return r.fulfill({ contentType: 'text/javascript', body: readFileSync(join(KOK, u.pathname)) }); } catch { return r.fulfill({ status: 404, body: '' }); }
});
function replik() {             // hece hece konuşmayı andıran 1.6 sn'lik ses, bilerek kısık kaydedilmiş
  const fs = 24000, n = Math.round(1.6 * fs), L = new Float32Array(n);
  for (let i = 0; i < n; i++) { const z = i / fs, h = z > 0.7 && z < 0.95 ? 0 : Math.max(0, Math.sin(z * Math.PI * 9)); let s = 0; for (let k = 1; k < 18; k++) s += Math.sin(2 * Math.PI * 140 * k * z) / k * (1 + 2 * Math.exp(-(((140 * k - 700) / 300) ** 2))); L[i] = 0.03 * h * s; }
  return wav({ L, R: L, fs });
}
await sayfa.goto('http://kanca.test/');
await sayfa.evaluate(() => {
  window.paket = (b) => { const f = (k) => { const x = new Uint8Array(b.getChannelData(k).buffer.slice(0)); let s = ''; for (let i = 0; i < x.length; i += 32768) s += String.fromCharCode.apply(null, x.subarray(i, i + 32768)); return btoa(s); }; return { L: f(0), R: f(1), fs: b.sampleRate }; };
  // Bir temayı gerçek zincirden (süzgeç, kısma, sınırlayıcı) geçirip verir
  window.zincir = async (katmanlar, x, kis, sure) => {
    const S = K.ses, fs = 24000, c = new OfflineAudioContext(2, Math.round(sure * fs), fs), h = S._hatKur(c), sz = c.createBiquadFilter();
    sz.type = 'lowpass'; sz.Q.value = 0.4; sz.frequency.value = S._egri.suzgecHz(x); sz.connect(h.muzik);
    if (kis) { h.kisma.gain.value = 0.42; h.oyuk.gain.value = -4; }
    katmanlar.forEach((b, i) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = i ? S._egri.ustK(x) : S._egri.tabanK(x); s.connect(g); g.connect(sz); s.start(); });
    return c.startRendering();
  };
});
const ac = (p) => { const f = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }; return { L: f(p.L), R: f(p.R), fs: p.fs }; };
const adlar = await sayfa.evaluate(() => K.ses._adlar);
if (GORUNTU) mkdirSync(CIKTI, { recursive: true });
const yaz = (ad, p) => {
  if (!GORUNTU) return;
  const w = join(CIKTI, ad + '.wav'); writeFileSync(w, wav(p));
  try { execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', w, '-lavfi', 'aformat=channel_layouts=mono,showspectrumpic=s=1200x512:mode=combined:scale=log:fscale=log:legend=1:start=40:stop=16000', join(CIKTI, ad + '.png')]); } catch { /* ffmpeg yoksa yalnız WAV */ }
};
const satir = (ad, o, ek = '') => console.log(ad.padEnd(16), y(o.sure, 2).padStart(6), y(o.tepe).padStart(7), y(o.rms).padStart(7), y(o.lufs).padStart(7), y(o.dc, 0).padStart(6), y(o.dikis, 2).padStart(6), y(o.susEnb, 2).padStart(6), '|', [o.tayf.alt60, o.tayf.bas, o.tayf.orta, o.tayf.konusma, o.tayf.tiz].map((v) => y(v, 0).padStart(5)).join(''), ek);
const baslik = () => console.log('ad'.padEnd(16), 'sure'.padStart(6), 'tepe'.padStart(7), 'rms'.padStart(7), 'LUFS'.padStart(7), 'dc'.padStart(6), 'dikis'.padStart(6), 'sus'.padStart(6), '|  <60  bas orta 1-4k  >6k');

/* ---- temalar ---- */
console.log(`\nTEMALAR (tampon) · üretim süresi iki katman birlikte · makine yükü ${y(yuk())} / ${cpus().length} çekirdek`); baslik();
for (const ad of adlar.tema) {
  const i0 = await islemci();
  await sayfa.evaluate((ad) => K.ses._render(ad, { katman: 'hepsi' }).then(() => 0), ad); const cpu = await islemci() - i0;
  const c = await sayfa.evaluate(async (ad) => {
    let ms = 1e9, enUzun = 0, ilk = 0, b;                                                // başka işler makineyi doldurmuş olabilir: en iyi deneme sayılır
    for (let q = 0; q < 2 && (q === 0 || ms > 550); q++) {
      const t0 = performance.now(); let son = t0, enb = 0, acik = true;                  // enb: ana iş parçacığı en çok ne kadar takıldı
      const f = () => { const z = performance.now(); enb = Math.max(enb, z - son); son = z; if (acik) setTimeout(f, 0); }; setTimeout(f, 0);
      b = await K.ses._render(ad, { katman: 'hepsi' }); const g = performance.now() - t0; acik = false; if (!q) ilk = g; if (g < ms) { ms = g; enUzun = enb; }
    }
    const s = b.taban.duration;
    return { ms, enUzun, ilk, taban: paket(b.taban), ust: paket(b.ust), normal: paket(await zincir([b.taban, b.ust], 0.35, false, s)), kisik: paket(await zincir([b.taban, b.ust], 0.35, true, s)), dolu: paket(await zincir([b.taban, b.ust], 1, false, s)) };
  }, ad);
  const t = olc(ac(c.taban), true), u = olc(ac(c.ust), true), n = olc(ac(c.normal), false), k = olc(ac(c.kisik), false), d = olc(ac(c.dolu), false);
  satir(ad, t, `  ilk ${y(c.ilk, 0)} ms, en iyi ${y(c.ms, 0)} ms, işlemci ${y(cpu, 0)} ms, en uzun takılma ${y(c.enUzun, 0)} ms`); satir(ad + ' +ust', u);
  console.log(`  zincir sonrası LUFS  normal ${y(n.lufs)}  konuşma altında ${y(k.lufs)}  tam yoğun ${y(d.lufs)} (tepe ${y(d.tepe)} dBFS)`);
  yaz(ad, ac(c.taban)); yaz(ad + '_ust', ac(c.ust)); yaz(ad + '_dolu', ac(c.dolu));
  const sinir = yuk() > cpus().length ? 1200 : 600;                                      // makine doluyken süre yalnız kaba denetlenir
  bekle(Math.min(c.ms, cpu) < sinir, `${ad}: üretim ${y(c.ms, 0)} ms, işlemci ${y(cpu, 0)} ms (sınır ${sinir})`); bekle(t.sure >= 24 && t.sure <= 40, `${ad}: süre ${t.sure}`);
  for (const [a, o] of [['taban', t], ['ust', u]]) { bekle(o.tepe < -1, `${ad}/${a}: tepe ${y(o.tepe)}`); bekle(o.dc < -60, `${ad}/${a}: DC ${y(o.dc)}`); bekle(o.dikis < 1.5, `${ad}/${a}: dikiş ${y(o.dikis, 2)}`); bekle(o.tayf.alt60 < -14, `${ad}/${a}: 60 Hz altı ${y(o.tayf.alt60)} dB`); bekle(o.tayf.tiz < -20, `${ad}/${a}: 6 kHz üstü ${y(o.tayf.tiz)} dB`); }
  bekle(t.susEnb < 0.5, `${ad}: ${t.susEnb} sn sessizlik`);
  bekle(Math.abs(n.lufs + 24) < 1.5, `${ad}: normal ${y(n.lufs)} LUFS`); bekle(k.lufs < n.lufs - 6, `${ad}: kısma yetersiz`); bekle(d.lufs > n.lufs + 2.5 && d.lufs < -16, `${ad}: tam yoğun ${y(d.lufs)}`); bekle(d.tepe < -0.3, `${ad}: dolu tepe`);
}

/* ---- efektler, ortam ---- */
console.log('\nEFEKTLER'); baslik();
for (const ad of adlar.efekt) {
  const c = await sayfa.evaluate(async (ad) => { const t0 = performance.now(), b = await K.ses._render(ad); return { ms: performance.now() - t0, b: paket(b) }; }, ad);
  const p = ac(c.b), o = olc(p, false), bas = p.L.findIndex((v, i) => Math.abs(v) + Math.abs(p.R[i]) > 0.02) / p.fs * 1000;
  satir(ad, o, `  ${y(c.ms, 0)} ms, ilk ses ${y(bas, 0)} ms, telefonda ${y(telefon([p.L, p.R], p.fs))} LUFS`); yaz('efekt_' + ad, p);
  bekle(ad === 'dokun' || telefon([p.L, p.R], p.fs) > -32, `${ad}: telefon hoparlöründe duyulmaz`);
  bekle(o.tepe < 0 && o.tepe > -30, `${ad}: tepe ${y(o.tepe)}`); bekle(o.dc < -50, `${ad}: DC ${y(o.dc)}`);
  bekle(Math.abs(p.L[p.L.length - 1]) < 0.001, `${ad}: sonu kesik`);
}
console.log('\nORTAM'); baslik();
for (const ad of adlar.ortam) {
  const c = await sayfa.evaluate(async (ad) => { const t0 = performance.now(), b = await K.ses._render(ad); return { ms: performance.now() - t0, b: paket(b) }; }, ad);
  const o = olc(ac(c.b), true); satir(ad, o, `  ${y(c.ms, 0)} ms`); yaz('ortam_' + ad, ac(c.b));
  bekle(o.dikis < 1.6, `${ad}: dikiş ${y(o.dikis, 2)}`); bekle(o.dc < -60, `${ad}: DC`); bekle(o.lufs > -42 && o.lufs < -34, `${ad}: ${y(o.lufs)} LUFS`);
}

/* ---- sınırlayıcı: her şey aynı anda ---- */
const yig = olc(ac(await sayfa.evaluate(async () => {
  const S = K.ses, fs = 48000, c = new OfflineAudioContext(2, fs * 4, fs), h = S._hatKur(c), koy = (b, d, z) => { const s = c.createBufferSource(); s.buffer = b; s.connect(d); s.start(z); };
  const m = await S._render('aksiyon', { katman: 'hepsi' }); koy(m.taban, h.muzik, 0); koy(m.ust, h.muzik, 0);
  for (const e of ['carpma', 'vurus2', 'sarsinti', 'jenerik', 'son', 'kapi']) koy(await S._render(e), h.efekt, 0.5);
  return paket(await c.startRendering());
})), false);
console.log(`\nSINIRLAYICI aksiyon + altı büyük efekt aynı anda: tepe ${y(yig.tepe)} dBFS`); bekle(yig.tepe < -0.3, 'sınırlayıcı taşıyor');
const birim = await sayfa.evaluate(async () => { const c = new OfflineAudioContext(2, 24000, 48000), h = K.ses._hatKur(c), o = c.createOscillator(), g = c.createGain(); g.gain.value = 0.1; o.frequency.value = 500; o.connect(g); g.connect(h.efekt); o.start(); const b = await c.startRendering(); let t = 0; for (const v of b.getChannelData(0).subarray(12000)) t = Math.max(t, Math.abs(v)); return t / 0.1; });
console.log(`zincirin küçük işaret kazancı ${y(db(birim), 2)} dB`); bekle(Math.abs(db(birim)) < 0.3, 'zincir kazancı birim değil');

/* ---- canlı kullanım ---- */
const canli = await sayfa.evaluate(async () => {
  const S = K.ses, uyu = (ms) => new Promise((r) => setTimeout(r, ms)), o = {};
  o.uyandi = await S.uyandir();
  const c = S.ac(), k = S.kayitDugumu(), src = c.createMediaStreamSource(k.stream), sp = c.createScriptProcessor(1024, 2, 2); let kare = 0, say = 0, tepe = 0;
  sp.onaudioprocess = (e) => { for (let q = 0; q < 2; q++) for (const v of e.inputBuffer.getChannelData(q)) { kare += v * v; say++; tepe = Math.max(tepe, Math.abs(v)); } }; src.connect(sp); sp.connect(c.destination);
  const pencere = async (ms) => { kare = say = 0; await uyu(ms); return 10 * Math.log10(kare / Math.max(1, say) || 1e-20); };
  await S.muzik('gerilim'); await S.muzik('gerilim'); S.ortam('yagmur'); S.yogunluk(0.35); await uyu(1500);
  o.normal = await pencere(1500); S.kis(true); await uyu(400); o.kisik = await pencere(1200);
  const h = await S.cal('/replik.wav'), t0 = performance.now(), sv = []; o.sure = h.sure;
  const iz = setInterval(() => sv.push(h.seviye()), 25); o.replik = await pencere(900); await h.bitti; clearInterval(iz); o.bitis = (performance.now() - t0) / 1000; o.svEnb = Math.max(...sv); o.svOrt = sv.reduce((a, b) => a + b, 0) / sv.length; o.svSon = h.seviye();
  const ab = await (await fetch('/replik.wav')).arrayBuffer(), h2 = await S.cal(ab); o.tamponSag = ab.byteLength > 0; await uyu(200); const t1 = performance.now(); h2.durdur(); await h2.bitti; o.durdur = performance.now() - t1;
  // AudioBuffer kabulü; duraklatınca söz beklemeli, devam edince replik kaldığı yerden bitmeli
  const pcm = c.createBuffer(1, 22050, 22050); pcm.getChannelData(0).forEach((v, i, x) => { x[i] = 0.2 * Math.sin(i * 0.06); });
  const h3 = await S.cal(pcm); let son = 0; h3.bitti.then(() => { son = performance.now(); }); await uyu(300); await S.duraklat(true); await uyu(2600); o.durukBitti = son > 0;
  const t2 = performance.now(); await S.duraklat(false); await uyu(150); o.durukSeviye = h3.seviye(); await h3.bitti; o.kalan = (performance.now() - t2) / 1000; o.pcmSure = h3.sure;
  o.bozuk = await S.cal('/bozuk.mp3').then(() => 'kabul', () => 'ret'); o.yok = await S.cal('/yok.mp3').then(() => 'kabul', () => 'ret');
  S.kis(false); S.muzik('komedi'); S.muzik('ask'); S.yogunluk(1); for (const e of ['carpma', 'vurus2', 'son', 'olmayan']) S.efekt(e, { siddet: 1.5 }); await uyu(1500);
  S.sessiz(true); await uyu(100); o.sessizKayit = await pencere(400); S.sessiz(false);
  const z0 = c.currentTime; await S.duraklat(true); const z1 = c.currentTime; await S.uyandir(); await uyu(300); o.dur = c.currentTime - z1; await S.duraklat(false); await uyu(200); o.devam = c.currentTime - z1;
  S.muzik('sus'); S.ortam(null); await uyu(2600); o.sus = await pencere(500); o.tepe = 20 * Math.log10(tepe); return o;
});
console.log('\nCANLI', JSON.stringify(canli, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v)));
bekle(canli.uyandi === true, 'uyandir çalışmadı'); bekle(canli.normal - canli.kisik > 5, 'kısma duyulmuyor'); bekle(canli.replik > canli.kisik + 8, 'replik müziğin üstünde değil');
bekle(Math.abs(canli.bitis - canli.sure) < 0.35, `bitti sözü ${canli.bitis} / ${canli.sure}`); bekle(canli.svEnb > 0.6 && canli.svEnb <= 1 && canli.svSon === 0, 'dudak seviyesi'); bekle(canli.durdur < 300, 'durdur');
bekle(!canli.durukBitti && canli.durukSeviye > 0.2 && canli.kalan > 0.45 && canli.kalan < 1, `duraklatılan replik: ${canli.kalan}`); bekle(canli.pcmSure === 1, 'AudioBuffer süresi');
bekle(canli.bozuk === 'ret' && canli.yok === 'ret', 'bozuk ses reddedilmedi'); bekle(canli.tamponSag, 'çağıranın tamponu tüketildi'); bekle(canli.sessizKayit > -50, 'sessizken kayıt sustu'); bekle(canli.dur < 0.05 && canli.devam > 0.1, 'duraklatma'); bekle(canli.sus < -70, `sus sonrası ${canli.sus} dB`); bekle(canli.tepe < 0, 'canlı tepe');

await tarayici.close();
console.log(`\n${hatalar.length ? 'KALDI:\n  ' + hatalar.join('\n  ') : 'GEÇTİ'}   (${((Date.now() - bas0) / 1000).toFixed(1)} sn)`);
process.exit(hatalar.length ? 1 : 0);
