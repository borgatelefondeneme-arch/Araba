/* Kanca seslendirme işçisi: metin -> ses kimlikleri -> VITS (onnxruntime-web, tek iş parçacığı) -> karakter ve duygu işleme.
   Node'da require edilirse yalnız işlemler dışa verilir (sınama için). */
(function (kok) {
'use strict';
const ISCI = typeof importScripts === 'function' && typeof module === 'undefined';
if (ISCI) importScripts('tts-g2p.js');
const G2P = ISCI ? self.TTSG2P : require('./tts-g2p.js');

/* ---------- kadro: her oyuncunun sesi ----------
   ses: model; perde: temel perde çarpanı; formant: gırtlak boyu (küçük = iri gövde); hiz: süre çarpanı (büyük = yavaş)
   alt/ust: raf süzgeci dB (200 Hz altı / 3,5 kHz üstü); orta: [Hz, dB]; nefes: hışırtı; titreme: yaşlılık; puruz: hırıltı; oynaklik: ezgi genişliği */
const OYUNCU = {
  k_zumrut: { ses: 'kadin', perde: 1.00, formant: 1.000, hiz: 1.00, alt: 0, ust: 0, orta: [2600, 0], nefes: 0.10, oynaklik: 1.05 },
  k_kot: { ses: 'kadin', perde: 1.12, formant: 1.045, hiz: 0.94, alt: -1.5, ust: 1.5, orta: [3000, 1], nefes: 0, oynaklik: 1.15 },
  k_sari: { ses: 'kadin', perde: 0.91, formant: 0.985, hiz: 1.02, alt: 1, ust: 1, orta: [2200, 1.5], nefes: 0, oynaklik: 0.85 },
  k_gozluk: { ses: 'kadin', perde: 0.95, formant: 0.955, hiz: 0.97, alt: -0.5, ust: -0.5, orta: [1500, 2], nefes: 0, oynaklik: 0.92 },
  k_gul: { ses: 'kadin', perde: 1.05, formant: 1.020, hiz: 1.03, alt: 1.5, ust: -2, orta: [900, 1], nefes: 0.18, oynaklik: 1.0 },
  k_bordo: { ses: 'kadin', perde: 0.88, formant: 0.930, hiz: 1.08, alt: 2, ust: -1, orta: [1100, 1.5], nefes: 0, oynaklik: 1.0 },
  k_nine: { ses: 'kadin', perde: 0.94, formant: 0.925, hiz: 1.15, alt: -1, ust: -3, orta: [1300, 2], nefes: 0.28, titreme: 0.65, oynaklik: 1.05 },
  k_ogretmen: { ses: 'kadin', perde: 0.90, formant: 0.945, hiz: 1.06, alt: 0, ust: -1.5, orta: [1700, 2], nefes: 0.10, titreme: 0.3, oynaklik: 1.0 },
  k_safir: { ses: 'kadin', perde: 0.84, formant: 0.965, hiz: 1.11, alt: 1.5, ust: 0.5, orta: [2300, 1.5], nefes: 0, titreme: 0.35, oynaklik: 0.8 },
  k_mercan: { ses: 'kadin', perde: 0.98, formant: 0.940, hiz: 0.99, alt: 1.5, ust: -1.5, orta: [750, 2], nefes: 0.08, oynaklik: 1.1 },
  k_bakir: { ses: 'kadin', perde: 1.08, formant: 1.030, hiz: 0.97, alt: -1, ust: 0.5, orta: [3600, 1.5], nefes: 0.08, oynaklik: 1.1 },
  c_yagmur: { ses: 'kadin', perde: 1.42, formant: 1.150, hiz: 0.98, alt: -3, ust: 0, orta: [3400, 1], nefes: 0.08, oynaklik: 1.1 },
  e_damat: { ses: 'erkek', perde: 1.08, formant: 1.015, hiz: 0.98, alt: 0, ust: 0.5, orta: [2000, 1], nefes: 0.04, oynaklik: 1.1 },
  e_tulum: { ses: 'erkek', perde: 0.93, formant: 0.955, hiz: 1.00, alt: 2, ust: -0.5, orta: [900, 1.5], nefes: 0.05, puruz: 0.15, oynaklik: 1.0 },
  e_polis: { ses: 'erkek', perde: 0.90, formant: 0.970, hiz: 0.96, alt: 1.5, ust: 0, orta: [1500, 1.5], nefes: 0, oynaklik: 0.75 },
  e_asci: { ses: 'erkek', perde: 0.98, formant: 0.915, hiz: 1.02, alt: 2.5, ust: -1, orta: [700, 1], nefes: 0.1, puruz: 0.1, oynaklik: 1.2 },
  k_onluk: { ses: 'kadin', perde: 0.90, formant: 0.965, hiz: 1.00, alt: 1, ust: -0.5, orta: [1700, 1.5], nefes: 0.1, oynaklik: 1.05 },
  k_hemsire: { ses: 'kadin', perde: 1.07, formant: 1.025, hiz: 1.00, alt: -0.5, ust: 0.5, orta: [2700, 0.5], nefes: 0.08, oynaklik: 1.0 },
  k_yakut: { ses: 'kadin', perde: 0.86, formant: 0.950, hiz: 0.98, alt: 1.5, ust: 0.5, orta: [1500, 2], nefes: 0, oynaklik: 1.15 },
  k_gelin: { ses: 'kadin', perde: 1.03, formant: 1.010, hiz: 1.02, alt: 0, ust: 0.5, orta: [2500, 0.5], nefes: 0.14, oynaklik: 1.05 },
  k_kina: { ses: 'kadin', perde: 1.03, formant: 1.010, hiz: 1.02, alt: 0, ust: 0.5, orta: [2500, 0.5], nefes: 0.14, oynaklik: 1.05 },
  k_lila: { ses: 'kadin', perde: 1.15, formant: 1.060, hiz: 0.95, alt: -1.5, ust: 1, orta: [3200, 0.5], nefes: 0.06, oynaklik: 1.15 },
  k_polis: { ses: 'kadin', perde: 0.93, formant: 0.970, hiz: 0.95, alt: 0.5, ust: 0.5, orta: [2000, 1.5], nefes: 0, oynaklik: 0.8 },
  e_genc: { ses: 'erkek', perde: 1.18, formant: 1.045, hiz: 0.96, alt: -1, ust: 1, orta: [2300, 0.5], nefes: 0, oynaklik: 1.1 },
  e_kivircik: { ses: 'erkek', perde: 1.21, formant: 1.055, hiz: 0.99, alt: -1.5, ust: 0.5, orta: [2600, 0.8], nefes: 0.1, oynaklik: 1.05 },
  k_lise: { ses: 'kadin', perde: 1.18, formant: 1.075, hiz: 0.93, alt: -1.5, ust: 0.8, orta: [2900, 0.8], nefes: 0.02, oynaklik: 1.12 },
  e_kolej: { ses: 'erkek', perde: 1.1, formant: 1.02, hiz: 0.94, alt: 0.5, ust: 0.8, orta: [1900, 1], nefes: 0, puruz: 0.12, oynaklik: 1.05 },
  e_doktor: { ses: 'erkek', perde: 0.97, formant: 0.980, hiz: 1.03, alt: 1, ust: -1, orta: [1000, 1], nefes: 0.06, oynaklik: 0.9 },
  e_bez: { ses: 'erkek', perde: 1.04, formant: 0.940, hiz: 1.10, alt: 1, ust: -2, orta: [1300, 1.5], nefes: 0.12, puruz: 0.2, titreme: 0.4, oynaklik: 1.1 },
  k_zincir: { ses: 'kadin', perde: 0.96, formant: 0.960, hiz: 1.05, alt: 0.5, ust: -0.5, orta: [1900, 1.5], nefes: 0.12, titreme: 0.25, oynaklik: 1.1 },
  k_orgu: { ses: 'kadin', perde: 0.82, formant: 0.920, hiz: 1.12, alt: 1, ust: -2, orta: [1200, 2], nefes: 0.18, titreme: 0.5, oynaklik: 0.85 },
  e_fume: { ses: 'erkek', perde: 0.87, formant: 0.925, hiz: 1.06, alt: 3, ust: -1.5, orta: [600, 1.5], nefes: 0.05, puruz: 0.25, oynaklik: 0.85 },
  e_mudur: { ses: 'erkek', perde: 0.99, formant: 0.955, hiz: 1.07, alt: 0, ust: -1, orta: [1500, 2], nefes: 0.06, puruz: 0.12, oynaklik: 0.9 },
  e_kazak: { ses: 'erkek', perde: 1.00, formant: 1.000, hiz: 1.04, alt: 1, ust: -1.5, orta: [1600, 0.5], nefes: 0.16, oynaklik: 0.9 },
  c_can: { ses: 'kadin', perde: 1.34, formant: 1.120, hiz: 0.96, alt: -2.5, ust: 0.5, orta: [3000, 1], nefes: 0.05, oynaklik: 1.15 },
  e_siyah: { ses: 'erkek', perde: 0.95, formant: 0.970, hiz: 1.02, alt: 2, ust: 0, orta: [2400, 0.5], nefes: 0.10, oynaklik: 0.95 },
  e_haki: { ses: 'erkek', perde: 1.08, formant: 1.015, hiz: 0.97, alt: 0, ust: 0.5, orta: [1800, 0.5], nefes: 0.05, oynaklik: 1.1 },
  e_kobalt: { ses: 'erkek', perde: 1.24, formant: 1.060, hiz: 0.95, alt: -2, ust: 2, orta: [2800, 1], nefes: 0, oynaklik: 1.2 },
  e_kadife: { ses: 'erkek', perde: 1.01, formant: 0.990, hiz: 1.06, alt: 1, ust: -2.5, orta: [700, 1.5], nefes: 0.20, oynaklik: 0.95 },
  e_mavi: { ses: 'erkek', perde: 1.03, formant: 1.030, hiz: 1.01, alt: 0.5, ust: -0.5, orta: [2000, 1], nefes: 0.08, oynaklik: 1.1 },
  e_deri: { ses: 'erkek', perde: 0.90, formant: 0.930, hiz: 1.00, alt: 2.5, ust: 0.5, orta: [1400, 1.5], nefes: 0, puruz: 0.55, oynaklik: 0.85 },
  e_patron: { ses: 'erkek', perde: 0.91, formant: 0.945, hiz: 1.08, alt: 3, ust: -1, orta: [500, 1.5], nefes: 0, puruz: 0.15, oynaklik: 1.05 },
  e_dede: { ses: 'erkek', perde: 1.15, formant: 0.955, hiz: 1.17, alt: -1.5, ust: -3, orta: [1200, 2], nefes: 0.26, titreme: 0.8, oynaklik: 1.05 },
};
/* ses türü (kadro.ses) oyuncu tanımının üzerine küçük bir kaydırma */
const TUR = { ince: { perde: 1.05, formant: 1.02 }, orta: {}, kalin: { perde: 0.95, formant: 0.98 }, yasli: { titreme: 0.6, hiz: 1.05 }, cocuk: { perde: 1.06, formant: 1.03 } };
/* duygu: hiz süre çarpanı; g/gs modelin değişkenliği; perde yarım ton; oynaklik ezgi çarpanı; duzey dB; parlak üst raf dB; nefes; gergin doygunluk; bitis son sözcükte yarım ton */
const DUYGU = {
  sakin: { hiz: 1.03, g: 0.42, gs: 0.45, perde: 0, oynaklik: 1.0, duzey: 0, parlak: 0, nefes: 0, gergin: 0, bitis: 0 },
  mutlu: { hiz: 0.96, g: 0.52, gs: 0.50, perde: 1.3, oynaklik: 1.28, duzey: 0.8, parlak: 1.5, nefes: 0, gergin: 0, bitis: 0.6 },
  ofkeli: { hiz: 0.93, g: 0.55, gs: 0.45, perde: 1.2, oynaklik: 1.30, duzey: 2, parlak: 2.5, nefes: 0, gergin: 0.5, bitis: -0.8 },
  uzgun: { hiz: 1.13, g: 0.40, gs: 0.45, perde: -0.9, oynaklik: 0.78, duzey: -1.5, parlak: -2.5, nefes: 0.22, gergin: 0, bitis: -1.2 },
  kirgin: { hiz: 1.10, g: 0.40, gs: 0.45, perde: -0.6, oynaklik: 0.86, duzey: -1.0, parlak: -1.5, nefes: 0.10, gergin: 0, bitis: -1.0 },
  saskin: { hiz: 0.99, g: 0.52, gs: 0.52, perde: 1.8, oynaklik: 1.38, duzey: 0.6, parlak: 1, nefes: 0.10, gergin: 0, bitis: 1.4 },
  korkmus: { hiz: 0.97, g: 0.55, gs: 0.55, perde: 1.5, oynaklik: 1.22, duzey: -1.2, parlak: 0.5, nefes: 0.28, gergin: 0, bitis: 0.8 },
  sinsi: { hiz: 1.10, g: 0.40, gs: 0.40, perde: -1.0, oynaklik: 0.85, duzey: -0.8, parlak: -0.5, nefes: 0.20, gergin: 0, bitis: -0.6 },
};
const TABAN = { kadin: { f0: 202, alt: 120, ust: 400, g: 0.8 }, erkek: { f0: 108, alt: 62, ust: 260, g: 0.75 } };
const HEDEF_LUFS = -18;

/** İstekten tek ses tanımı üretir */
function kisilik(ist) {
  // bilinmeyen kod: ilk harfe (k/e/c), o da yoksa ses türüne göre yakın bir oyuncuya düşer
  const h = /^[kec]_?/.test(ist.oyuncu || '') ? ist.oyuncu[0] : ist.ses === 'cocuk' ? 'c' : ist.ses === 'kalin' ? 'e' : 'k', ya = ist.ses === 'yasli';
  const ad = OYUNCU[ist.oyuncu] ? ist.oyuncu : h === 'c' ? 'c_yagmur' : h === 'e' ? (ya ? 'e_dede' : 'e_siyah') : ya ? 'k_nine' : 'k_zumrut';
  const o = Object.assign({ titreme: 0, puruz: 0 }, OYUNCU[ad]);
  const kendi = { c_yagmur: 'cocuk', k_nine: 'yasli', e_dede: 'yasli', k_safir: 'yasli', k_ogretmen: 'yasli', k_bakir: 'ince' }[ad];
  const t = ist.ses && ist.ses !== kendi && TUR[ist.ses];
  if (t && ad !== 'c_yagmur') { o.perde *= t.perde || 1; o.formant *= t.formant || 1; o.hiz *= t.hiz || 1; o.titreme = Math.max(o.titreme, t.titreme || 0); }
  return o;
}

/* ---------- işaret işleme ---------- */
/** Pencereli sinc ile yeniden örnekleme: çıkış[n] = x(n*k) */
function yenidenOrnekle(x, k) {
  if (Math.abs(k - 1) < 1e-4) return x.slice();
  const n = Math.floor((x.length - 1) / k), y = new Float32Array(n), Y = 12, kes = Math.min(1, 1 / k) * 0.97;
  const A = 512, T = new Float32Array((Y + 1) * A + 2);              // çekirdek tablosu
  for (let i = 0; i < T.length; i++) { const t = i / A; T[i] = t >= Y ? 0 : (t === 0 ? kes : Math.sin(Math.PI * kes * t) / (Math.PI * t)) * (0.5 + 0.5 * Math.cos(Math.PI * t / Y)); }
  for (let i = 0; i < n; i++) {
    const p = i * k, b = Math.floor(p); let s = 0;
    for (let j = Math.max(0, b - Y + 1), e = Math.min(x.length - 1, b + Y); j <= e; j++) { const d = Math.abs(p - j) * A, q = d | 0; s += x[j] * (T[q] + (T[q + 1] - T[q]) * (d - q)); }
    y[i] = s;
  }
  return y;
}
/** RBJ biquad: tur 'alt' | 'ust' | 'tepe' | 'yg' (yüksek geçiren) | 'ag' */
function katsayi(tur, f, sr, dB, Q) {
  const A = Math.pow(10, dB / 40), w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, c = Math.cos(w), s = Math.sin(w), al = s / 2 / (Q || 0.707), r = 2 * Math.sqrt(A) * al;
  let b0, b1, b2, a0, a1, a2;
  if (tur === 'alt') { b0 = A * (A + 1 - (A - 1) * c + r); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - r); a0 = A + 1 + (A - 1) * c + r; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - r; }
  else if (tur === 'ust') { b0 = A * (A + 1 + (A - 1) * c + r); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - r); a0 = A + 1 - (A - 1) * c + r; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - r; }
  else if (tur === 'tepe') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
  else if (tur === 'yg') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
function suz(x, k) { let z1 = 0, z2 = 0; const [b0, b1, b2, a1, a2] = k; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; x[i] = y; } return x; }

/** Perde izi: normalleştirilmiş çapraz ilinti + Viterbi. f0[i] = 0 ünsüz/sessiz. adım: 5 ms */
function perdeIzi(x, sr, enAz, enCok) {
  const D = 4, sd = sr / D, h = Math.round(sr * 0.005), n = Math.floor(x.length / h), f0 = new Float32Array(n);
  const y = new Float32Array(Math.ceil(x.length / D)); { const t = suz(suz(x.slice(), katsayi('ag', 900, sr)), katsayi('yg', 50, sr)); for (let i = 0; i < y.length; i++) y[i] = t[i * D]; }
  const L0 = Math.floor(sd / enCok), L1 = Math.ceil(sd / enAz), W = Math.round(Math.max(1.6 * sd / enAz, sd * 0.018)), NC = 5;
  let tepe = 0; const en = new Float32Array(n);
  for (let i = 0; i < n; i++) { let e = 0; const m = Math.round(i * h / D); for (let j = Math.max(0, m - W / 2 | 0); j < Math.min(y.length, m + W / 2); j++) e += y[j] * y[j]; en[i] = Math.sqrt(e / W); tepe = Math.max(tepe, en[i]); }
  const aday = [], c = new Float32Array(L1 + 2);
  for (let i = 0; i < n; i++) {
    const l = []; aday.push(l); if (en[i] < tepe * 0.035) continue;
    const m = Math.round(i * h / D);
    for (let L = L0 - 1; L <= L1 + 1; L++) {
      const a = Math.max(0, m - (W + L >> 1)), b = Math.min(y.length - L, a + W); let s = 0, e1 = 1e-9, e2 = 1e-9;
      for (let j = a; j < b; j++) { const p = y[j], q = y[j + L]; s += p * q; e1 += p * p; e2 += q * q; }
      c[L] = s / Math.sqrt(e1 * e2);
    }
    for (let L = L0; L <= L1; L++) if (c[L] > 0.35 && c[L] >= c[L - 1] && c[L] > c[L + 1]) {
      const d = c[L - 1] - 2 * c[L] + c[L + 1], o = d < 0 ? 0.5 * (c[L - 1] - c[L + 1]) / d : 0; l.push({ f: sd / (L + o), c: c[L] - 0.12 * L / L1 });
    }
    l.sort((a, b) => b.c - a.c); l.length = Math.min(l.length, NC);
  }
  // Viterbi; aday yoksa ünsüz
  const Uc = 0.5; let on = [{ f: 0, s: 0, g: null }];
  for (let i = 0; i < n; i++) {
    const yeni = [];
    const hal = aday[i].concat([{ f: 0, c: Uc }]);
    for (const a of hal) {
      let eb = -1e9, eg = null;
      for (const p of on) { const g = !p.f && !a.f ? 0 : !p.f || !a.f ? 0.22 : Math.min(1.5, 2.6 * Math.abs(Math.log(a.f / p.f))); const s = p.s - g; if (s > eb) { eb = s; eg = p; } }
      yeni.push({ f: a.f, s: eb + a.c, g: eg });
    }
    on = yeni;
  }
  let b = on.reduce((a, c) => c.s > a.s ? c : a); for (let i = n - 1; i >= 0; i--) { f0[i] = b.f; b = b.g; }
  // 25 ms'den kısa sesli adacıkları at
  for (let i = 0; i < n;) { if (!f0[i]) { i++; continue; } let j = i; while (j < n && f0[j]) j++; if (j - i < 5) f0.fill(0, i, j); i = j; }
  return { f0, h };
}
const ortanca = a => { const b = a.filter(v => v > 0).sort((p, q) => p - q); return b.length ? b[b.length >> 1] : 0; };

/** Perde imleri: sesli bölgede dönem eş zamanlı, dışında 5 ms aralıklı */
function perdeImleri(x, iz, sr) {
  const { f0, h } = iz, n = f0.length, im = [], N = x.length, y = suz(x.slice(), katsayi('ag', 1200, sr));
  const T = p => { const i = Math.min(n - 1, Math.max(0, Math.round(p / h))); return f0[i] ? sr / f0[i] : 0; };
  const ara = Math.round(sr * 0.005); let son = 0;
  const bos = (a, b) => { for (let p = a + ara; p < b - ara / 2; p += ara) im.push({ p, T: ara, v: 0 }); };
  im.push({ p: 0, T: ara, v: 0 });
  for (let i = 0; i < n;) {
    if (!f0[i]) { i++; continue; } let j = i; while (j < n && f0[j]) j++;
    const A = i * h, B = Math.min(N - 1, j * h);
    let e = 0, c = (A + B) >> 1, yon = 1; for (let p = A; p < B; p++) if (Math.abs(y[p]) > e) { e = Math.abs(y[p]); c = p; yon = Math.sign(y[p]); }
    const yuru = s => {                                             // s: +1 ileri, -1 geri
      const r = []; let p = c;
      for (;;) {
        const t = T(p); if (!t) break; const q = p + s * t; if (q >= B || q <= A) break;
        const w = Math.round(t * 0.5), d = Math.max(2, Math.round(t * 0.14)), m = Math.round(q); let eb = -1e9, ep = m;
        for (let k = m - d; k <= m + d; k++) {
          if (k - w < 0 || k + w >= N || p - w < 0 || p + w >= N) continue; let c1 = 0, e1 = 1e-9, e2 = 1e-9;
          for (let u = -w; u <= w; u += 2) { const a = y[p + u], b = y[k + u]; c1 += a * b; e1 += a * a; e2 += b * b; }
          const v = c1 / Math.sqrt(e1 * e2) + 0.12 * yon * y[k] / e - 0.15 * Math.abs(k - q) / d; if (v > eb) { eb = v; ep = k; }
        }
        if (ep === p) break; r.push(ep); p = ep;
      }
      return r;
    };
    const l = yuru(-1).reverse().concat([c], yuru(1));
    bos(son, l[0]); for (const p of l) im.push({ p, T: T(p) || ara, v: 1 }); son = l[l.length - 1]; i = j;
  }
  bos(son, N); im.push({ p: N - 1, T: ara, v: 0 }); return im;
}
/** TD-PSOLA: süre aynı, perde hedef(p) -> Hz */
function psola(x, sr, iz, hedef) {
  const im = perdeImleri(x, iz, sr), N = x.length, y = new Float32Array(N + 8), g = new Float32Array(N + 8);
  for (let i = 1; i < im.length; i++) if (im[i].v && im[i - 1].v) im[i].T = im[i].p - im[i - 1].p;
  const koy = (m, t, Ts) => {                                      // m imindeki dalga parçasını t konumuna koy
    const L = Math.max(8, m.v ? Math.min(m.T * 1.15, Math.max(m.T, Math.min(Ts, m.T * 1.15))) : m.T), a = Math.ceil(t - L), b = Math.floor(t + L);
    for (let k = Math.max(0, a); k <= Math.min(N - 1, b); k++) {
      const u = k - t, q = m.p + u, i = Math.floor(q), f = q - i; if (i < 1 || i + 2 >= N) continue;
      const c0 = x[i], c1 = 0.5 * (x[i + 1] - x[i - 1]), c2 = x[i - 1] - 2.5 * x[i] + 2 * x[i + 1] - 0.5 * x[i + 2], c3 = 0.5 * (x[i + 2] - x[i - 1]) + 1.5 * (x[i] - x[i + 1]);
      const w = 0.5 + 0.5 * Math.cos(Math.PI * u / L); y[k] += w * (f ? ((c3 * f + c2) * f + c1) * f + c0 : c0); g[k] += w;
    }
  };
  for (let i = 0; i < im.length;) {
    if (!im[i].v) { koy(im[i], im[i].p, im[i].T); i++; continue; }
    let j = i; while (j + 1 < im.length && im[j + 1].v) j++;
    let t = im[i].p, k = i; const bit = im[j].p;
    while (t <= bit + 1) {
      while (k < j && Math.abs(im[k + 1].p - t) <= Math.abs(im[k].p - t)) k++;
      const Ts = sr / hedef(t); koy(im[k], t, Ts); t += Ts;
    }
    i = j + 1;
  }
  const c = new Float32Array(N); for (let k = 0; k < N; k++) c[k] = y[k] / Math.max(g[k], 0.42); return c;
}

/** BS.1770 bütünleşik yükseklik (tek kanal, kapılı) */
function lufs(x, sr) {
  // K ağırlığı: raf + yüksek geçiren
  const y = suz(suz(x.slice(), katsayi('ust', 1500, sr, 4)), katsayi('yg', 38, sr, 0, 0.5)), B = Math.min(y.length, Math.round(sr * 0.4)), H = Math.max(1, B >> 2), e = [];
  for (let i = 0; i + B <= y.length; i += H) { let s = 0; for (let j = i; j < i + B; j++) s += y[j] * y[j]; e.push(s / B); }
  const L = v => -0.691 + 10 * Math.log10(v + 1e-12), ort = a => a.reduce((p, q) => p + q, 0) / a.length;
  let k = e.filter(v => L(v) > -70); if (!k.length) return -70; const es = L(ort(k)) - 10; k = k.filter(v => L(v) > es); return L(ort(k));
}
/** İleri bakışlı sınırlayıcı */
function sinirla(x, sr, tavan) {
  const n = x.length, b = Math.round(sr * 0.004), k = new Float32Array(n).fill(1); let var1 = false;
  for (let i = 0; i < n; i++) { const a = Math.abs(x[i]); if (a > tavan) { var1 = true; const g = tavan / a; for (let j = Math.max(0, i - b); j <= Math.min(n - 1, i + b); j++) if (k[j] > g) k[j] = g; } }
  if (!var1) return x; const bir = Math.exp(-1 / (sr * 0.05)); let g = 1;
  for (let i = 0; i < n; i++) { g = k[i] < g ? k[i] + (g - k[i]) * 0.9 : 1 - (1 - g) * bir > k[i] ? k[i] : 1 - (1 - g) * bir; x[i] = Math.max(-tavan, Math.min(tavan, x[i] * g)); }
  return x;
}
/** Ağız açıklığı: 60 kare/sn, 0..255 */
function agizZarfi(x, sr) {
  const y = suz(suz(x.slice(), katsayi('yg', 160, sr)), katsayi('ag', 3200, sr)), n = Math.ceil(x.length / sr * 60), z = new Float32Array(n), W = sr / 60;
  for (let i = 0; i < n; i++) { const a = Math.max(0, Math.floor((i - 0.4) * W)), b = Math.min(y.length, Math.ceil((i + 1.4) * W)); let s = 0; for (let j = a; j < b; j++) s += y[j] * y[j]; z[i] = Math.sqrt(s / Math.max(1, b - a)); }
  const s = Float32Array.from(z).sort(), T = s[Math.floor(n * 0.94)] || 1e-6, o = new Uint8Array(n); let v = 0;
  for (let i = 0; i < n; i++) { const h = Math.pow(Math.max(0, Math.min(1, (z[i] / T - 0.06) / 0.94)), 0.75); v += (h - v) * (h > v ? 0.65 : 0.38); o[i] = Math.round(255 * Math.min(1, v)); }
  return o;
}

/* ---------- metinden model girişine ---------- */
const DUR = { '.': 0.16, '!': 0.14, '?': 0.2, '…': 0.34, ',': 0.03, ';': 0.08, ':': 0.1 };   // modelin kendi durağına ek sessizlik (sn)
/** -> [{ids, hiz, soz:[{ilk, son}], durak:[{k, im, sn}], cumle:[{ilk, son, im}]}] ; soz sırası metindeki sözcük sırası */
function hazirla(metin, kimlik) {
  const p = G2P.parcala(G2P.normallestir(metin)), blok = []; let b = null; const say = { n: 0 };
  const yeni = () => { b = { ids: [kimlik['^'], kimlik._], hiz: [1, 1], soz: [], durak: [], cumle: [], bas: say.n }; blok.push(b); };
  p.forEach((q, qi) => {
    const uz = q.sozler.reduce((a, s) => a + s.ses.length + 1, 0);
    if (!b || (b.ids.length / 2 + uz > 230 && b.soz.length)) yeni();
    const ek = (c, h) => { const k = kimlik[c]; if (k === undefined) return; b.ids.push(k, kimlik._); b.hiz.push(h, h); };
    if (b.soz.length) ek(' ', 1);
    const ilk = b.soz.length;
    q.sozler.forEach((s, i) => {
      if (i && !s.bitisik) ek(' ', 1);
      const a = b.ids.length, son = i === q.sozler.length - 1; const h = [...s.ses];
      let uzat = h.length; if (son && (q.son === '…')) uzat = Math.max(0, h.map(c => 'aeɛæiɪoɔuʊyøœɯ'.includes(c)).lastIndexOf(true));
      const un = c => c && 'aeɛæiɪoɔuʊyøœɯ'.includes(c), yan = (k, y) => { let j = k + y; if ('ˈˌ'.includes(h[j] || ' ')) j += y; return h[j]; };
      // yumuşak g'den doğan yan yana ünlüler (düğün, ışığı) yutulmasın diye biraz uzatılır
      h.forEach((c, k) => ek(c, k >= uzat ? 1.45 : un(c) && (un(yan(k, 1)) || un(yan(k, -1))) ? 1.22 : 1));
      b.soz.push({ ilk: a, son: b.ids.length, yazi: s.yazi }); say.n++;
    });
    const bitti = qi === p.length - 1, im = q.son || (bitti ? '.' : ',');
    const k = b.ids.length; ek(im === '…' ? (bitti ? '.' : ',') : im, 1);
    b.durak.push({ k, im, sn: bitti ? 0 : DUR[im] || 0 });
    b.cumle.push({ ilk, son: b.soz.length - 1, im });
  });
  for (const q of blok) q.ids.push(kimlik.$), q.hiz.push(1);
  return blok;
}

const SORU = /^(ne|neden|niye|niçin|nasıl|nerede|nereye|nereden|neresi|kim|kimi|kimin|kime|kimden|hangi|hangisi|kaç|neyi|neyin|neye|neler)/;
/** Model çıktısını oyuncuya ve duyguya göre işler. ham: Float32Array, soz: [{a,b,yazi}] saniye (ham zamanında) */
function isle(ham, sr, kisi, d, ic, cumleler, rast) {
  const taban = TABAN[kisi.ses], al = kisi.formant; let x = yenidenOrnekle(ham, al);
  // baştaki sonraki sessizliği kırp
  const iz = perdeIzi(x, sr, taban.alt * al, taban.ust * al), m = ortanca(Array.from(iz.f0)) || taban.f0 * al, B = taban.f0 * al;
  const hedefOrta = taban.f0 * kisi.perde * Math.pow(2, (d.perde + (ic ? -0.5 : 0)) / 12) * Math.pow(m / B, 0.5);
  const g = kisi.oynaklik * d.oynaklik * (ic ? 0.85 : 1), n = iz.f0.length, lh = new Float32Array(n);
  // boşlukları doldurulmuş, hafif yumuşatılmış log perde
  let s = Math.log(m); for (let i = 0; i < n; i++) { if (iz.f0[i]) s = Math.log(iz.f0[i]); lh[i] = s; }
  for (let i = n - 2; i >= 0; i--) if (!iz.f0[i]) lh[i] = lh[i + 1];
  const ol = new Float32Array(n), YT = Math.LN2 / 12, tf = 4.6 + rast() * 0.8, tz = rast() * 6;
  for (let i = 0; i < n; i++) {
    const t = i * iz.h / sr; let a = 0, c = 0; for (let k = -2; k <= 2; k++) if (i + k >= 0 && i + k < n) { a += lh[i + k]; c++; }
    let e = g * (a / c - Math.log(m)); const S = 9 * YT; e = S * Math.tanh(e / S);                            // aşırı ezgi olmasın
    for (const q of cumleler) {
      if (t < q.a - 0.05 || t > q.b + 0.15) continue;
      const u = (t - q.a) / Math.max(0.2, q.b - q.a), sonU = Math.max(0, Math.min(1, (t - Math.max(q.a, q.sonA)) / Math.max(0.12, q.b - q.sonA)));
      e += YT * d.bitis * sonU * sonU;
      if (q.im === '…') e -= YT * 1.0 * sonU;
      for (const v of q.vurgu) { const w = (t - (v.a + v.b) / 2) / Math.max(0.12, (v.b - v.a) * 0.75); e += YT * v.st * Math.exp(-w * w * 1.6); }
      e -= YT * 0.35 * Math.min(1, Math.max(0, u)); break;
    }
    if (kisi.titreme) e += kisi.titreme * (0.017 * Math.sin(2 * Math.PI * tf * t + tz) + 0.006 * Math.sin(2 * Math.PI * tf * 1.73 * t));
    ol[i] = Math.log(hedefOrta) + e;
  }
  const hedef = p => { const q = p / iz.h, i = Math.min(n - 1, q | 0), j = Math.min(n - 1, i + 1), f = Math.min(1, q - i); return Math.exp(ol[i] + (ol[j] - ol[i]) * f); };
  x = psola(x, sr, iz, hedef);
  // tını
  const tepeRms = Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length) || 1e-6;
  const ge = d.gergin + kisi.puruz * 0.6; if (ge > 0) { const k = 0.9 * ge / (tepeRms * 3.2); for (let i = 0; i < x.length; i++) { const v = x[i]; x[i] = v + (Math.tanh(k * v + 0.12 * ge) / k - 0.12 * ge / k - v) * Math.min(0.7, ge); } }
  if (kisi.puruz) { let a = 1; for (let i = 0, k = 0; i < x.length; i++) { const f = hedef(i); k += f / 2 / sr; a = 1 - 0.16 * kisi.puruz * (0.5 + 0.5 * Math.sin(2 * Math.PI * k)); x[i] *= a; } }   // yarı perde: hafif hırıltı
  if (kisi.titreme) for (let i = 0; i < x.length; i++) x[i] *= 1 - 0.09 * kisi.titreme * (0.5 + 0.5 * Math.sin(2 * Math.PI * tf * i / sr + tz + 1));
  suz(x, katsayi('yg', 60, sr));
  const alt = kisi.alt + (ic ? 2.5 : 0), ust = kisi.ust + d.parlak + (ic ? -1.5 : 0);
  if (alt) suz(x, katsayi('alt', 200, sr, alt)); if (ust) suz(x, katsayi('ust', 3500, sr, ust)); if (kisi.orta[1]) suz(x, katsayi('tepe', kisi.orta[0], sr, kisi.orta[1], 0.9));
  // nefes: ses zarfını izleyen hışırtı
  const nf = kisi.nefes + d.nefes + (ic ? 0.12 : 0);
  if (nf > 0) {
    const r = new Float32Array(x.length); for (let i = 0; i < r.length; i++) r[i] = rast() * 2 - 1; suz(suz(r, katsayi('yg', 1800, sr)), katsayi('ag', 6500, sr)); let z = 0; const kz = Math.exp(-1 / (sr * 0.012));
    for (let i = 0; i < x.length; i++) { z = Math.max(Math.abs(x[i]), z * kz); const j = Math.min(n - 1, i / iz.h | 0); x[i] += r[i] * z * nf * (iz.f0[j] ? 0.12 : 0.03); }
  }
  return { x, k: al, f0: hedefOrta };
}

/** Uçları kırpar -> [baş, son] örnek */
function uclar(x, sr) {
  const W = Math.round(sr * 0.01), n = Math.floor(x.length / W), e = []; let t = 0; for (let i = 0; i < n; i++) { let s = 0; for (let j = i * W; j < (i + 1) * W; j++) s += x[j] * x[j]; e.push(Math.sqrt(s / W)); t = Math.max(t, e[i]); }
  const es = t * 0.018; let a = 0, b = n - 1; while (a < b && e[a] < es) a++; while (b > a && e[b] < es) b--;
  return [Math.max(0, (a - 3) * W), Math.min(x.length, (b + 6) * W)];
}

/** Okunur sözcük anlarını yazıdaki boşlukla ayrılmış sözcüklere eşler ("250 TL" dört sözcük okunur, iki sözcük yazılır) */
function yaziyaEsle(metin, anlar) {
  const y = metin.trim().split(/\s+/), say = y.map(w => G2P.parcala(G2P.normallestir(w)).reduce((a, p) => a + p.sozler.length, 0)), top = say.reduce((a, b) => a + b, 0), o = []; let k = 0;
  for (const n of say) { const i = top ? k * anlar.length / top : 0; o.push(anlar[Math.min(anlar.length - 1, Math.round(i))] || 0); k += n; }
  return o;
}
/** Tüm üretim. calistir(ses, ids:number[], hiz:number[], [g, gs]) -> {ses:Float32Array, sure:Float32Array} */
async function uret(ist, modeller, calistir) {
  const kisi = kisilik(ist), d = DUYGU[ist.duygu] || DUYGU.sakin, ic = !!ist.ic, M = modeller[kisi.ses], sr = M.oran, adim = M.adim;
  let tohum = 7; for (const c of ist.metin + ist.oyuncu) tohum = (tohum * 31 + c.charCodeAt(0)) >>> 0; const rast = () => { tohum = (tohum * 1664525 + 1013904223) >>> 0; return tohum / 4294967296; };
  const bloklar = hazirla(ist.metin, M.kimlik), parca = [], kelimeler = []; let zaman = 0;
  if (!bloklar.length) return { pcm: new Float32Array(Math.round(sr * 0.2)), oran: sr, zarf: new Uint8Array(12), kelimeler: ist.metin.trim() ? ist.metin.trim().split(/\s+/).map(() => 0) : [] };
  const L = kisi.hiz * d.hiz * (ic ? 1.07 : 1) * kisi.formant, tg = TABAN[kisi.ses].g;
  for (const b of bloklar) {
    const r = await calistir(kisi.ses, b.ids, b.hiz.map(h => h * L), [d.g * tg, d.gs]);
    const kum = new Float64Array(b.ids.length + 1); for (let i = 0; i < b.ids.length; i++) kum[i + 1] = kum[i] + r.sure[i];
    const sn = k => kum[k] * adim / sr / kisi.formant;
    const soz = b.soz.map(s => ({ a: sn(s.ilk), b: sn(s.son), yazi: s.yazi }));
    const cum = b.cumle.map(c => {
      const l = soz.slice(c.ilk, c.son + 1), v = [], mi = l.findIndex(s => /^m[iıuü](y|s|d|$)/.test(s.yazi));
      if (c.im === '?') { if (mi > 0) v.push({ a: l[mi - 1].a, b: l[mi - 1].b, st: 1.6 }); else { const q = l.find(s => SORU.test(s.yazi)); if (q) v.push({ a: q.a, b: q.b, st: 1.4 }); v.push({ a: l[l.length - 1].b - 0.16, b: l[l.length - 1].b, st: 1.0 }); } }
      if (c.im === '!') { v.push({ a: l[0].a, b: l[0].b, st: 0.9 }); }
      return { a: l[0].a, b: l[l.length - 1].b, sonA: l[l.length - 1].a, im: c.im, vurgu: v };
    });
    const o = isle(r.ses, sr, kisi, d, ic, cum, rast); let x = o.x;
    const [bas, son] = uclar(x, sr);
    // duraklara sessizlik ekle: noktalamanın en sessiz yerinden kes
    const kes = b.durak.filter((q, i) => q.sn > 0.02 && i < b.durak.length - 1).map(q => {
      const a = Math.floor(sn(q.k) * sr), e = Math.min(x.length - 1, Math.ceil(sn(q.k + 4) * sr)), W = Math.round(sr * 0.008); let eb = 1e9, ep = a;
      for (let p = a; p + W <= e; p += W >> 1) { let s = 0; for (let j = p; j < p + W; j++) s += x[j] * x[j]; if (s < eb) { eb = s; ep = p + (W >> 1); } }
      return { p: ep, n: Math.round(q.sn * d.hiz * sr) };
    }).filter(q => q.p > bas && q.p < son);
    let p = bas; const kayma = [];
    const ekle = (a, e) => { if (e <= a) return; const y = x.slice(a, e), F = Math.min(y.length >> 1, Math.round(sr * 0.005)); for (let i = 0; i < F; i++) { const w = 0.5 - 0.5 * Math.cos(Math.PI * i / F); y[i] *= w; y[y.length - 1 - i] *= w; } parca.push(y); kayma.push({ a, e, z: zaman }); zaman += y.length; };
    for (const q of kes) { ekle(p, q.p); parca.push(new Float32Array(q.n)); zaman += q.n; p = q.p; } ekle(p, son);
    for (const s of soz) { const q = s.a * sr, k = kayma.find(t => q < t.e) || kayma[kayma.length - 1]; kelimeler.push(Math.max(0, (k.z + Math.max(0, q - k.a)) / sr)); }
    if (b !== bloklar[bloklar.length - 1]) { const n = Math.round(sr * 0.18); parca.push(new Float32Array(n)); zaman += n; }
  }
  const pcm = new Float32Array(zaman); { let p = 0; for (const y of parca) { pcm.set(y, p); p += y.length; } }
  if (/(\.{2,}|…)["'”’\s]*$/.test(ist.metin)) { const F = Math.min(pcm.length, Math.round(sr * 0.35)); for (let i = 0; i < F; i++) pcm[pcm.length - 1 - i] *= 0.35 + 0.65 * i / F; }   // yarım kalan söz sönerek biter
  const zarf0 = agizZarfi(pcm, sr);
  const hedefDb = HEDEF_LUFS + d.duzey + (ic ? -2.5 : 0), kaz = Math.pow(10, Math.min(30, hedefDb - lufs(pcm, sr)) / 20); for (let i = 0; i < pcm.length; i++) pcm[i] *= kaz;
  sinirla(pcm, sr, 0.89);
  { const F = Math.min(pcm.length >> 1, Math.round(sr * 0.005)); for (let i = 0; i < F; i++) { pcm[i] *= i / F; pcm[pcm.length - 1 - i] *= i / F; } }
  return { pcm, oran: sr, zarf: zarf0, kelimeler: yaziyaEsle(ist.metin, kelimeler).map(v => Math.round(v * 1000) / 1000) };
}

const IS = { OYUNCU, DUYGU, TUR, kisilik, hazirla, uret, isle, perdeIzi, psola, yenidenOrnekle, lufs, sinirla, agizZarfi, ortanca, katsayi, suz };
if (!ISCI) { module.exports = IS; return; }

/* ---------- işçi: yükleme ve kuyruk ---------- */
let ortHazir = null, acik = {}, modeller = {};
const adres = (k, y) => new URL('../ses-model/' + y, k || self.location.href).href;
/** İndirme; ilerleme gerçek bayt sayısıyla bildirilir */
async function indir(url, bildir) {
  const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url);
  if (!r.body || !r.body.getReader) { const b = new Uint8Array(await r.arrayBuffer()); bildir(b.length); return b; }
  const o = r.body.getReader(), l = []; let n = 0; for (;;) { const { done, value } = await o.read(); if (done) break; l.push(value); n += value.length; bildir(value.length); }
  const b = new Uint8Array(n); let p = 0; for (const v of l) { b.set(v, p); p += v.length; } return b;
}
async function calistirici() {
  const bildir = b => self.postMessage({ t: 'bayt', ses: 'ort', b });
  if (ortHazir) return ortHazir;
  return ortHazir = (async () => {
    const wasm = await indir(adres(0, 'ort.bin'), bildir), asil = self.fetch.bind(self);
    importScripts(adres(0, 'ort.js'));
    ort.env.wasm.numThreads = 1; ort.env.wasm.simd = true; ort.env.wasm.proxy = false; ort.env.logLevel = 'error';
    // bu sürümde wasmBinary ayarı yok: wasm isteğini elimizdeki baytlarla karşıla
    let bayt = wasm; self.fetch = (u, a) => /ort-wasm[^/]*\.wasm/.test(String(u && u.url || u)) && bayt ? Promise.resolve(new Response(bayt, { headers: { 'content-type': 'application/wasm' } })) : asil(u, a);
    return () => { bayt = null; self.fetch = asil; };
  })().catch(e => { ortHazir = null; throw e; });
}
async function sesYukle(ad, bildir) {
  if (acik[ad]) return acik[ad];
  return acik[ad] = (async () => {
    const [bitir, ayar, bayt] = await Promise.all([calistirici(), fetch(adres(0, ad + '.json')).then(r => r.json()), indir(adres(0, ad + '.bin'), bildir)]);
    const s = await ort.InferenceSession.create(bayt, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', enableCpuMemArena: true, enableMemPattern: false }); bitir();
    modeller[ad] = Object.assign(ayar, { oturum: s });
    await uret({ metin: 'Merhaba, nasılsın?', oyuncu: ad === 'kadin' ? 'k_zumrut' : 'e_siyah' }, modeller, calistir);   // ısınma: ilk replik gecikmesin
  })().catch(e => { delete acik[ad]; throw e; });
}
async function calistir(ad, ids, hiz, [g, gs]) {
  const T = ort.Tensor, n = ids.length, r = await modeller[ad].oturum.run({
    input: new T('int64', BigInt64Array.from(ids, BigInt), [1, n]), input_lengths: new T('int64', BigInt64Array.of(BigInt(n)), [1]),
    scales: new T('float32', Float32Array.of(g, 1, gs), [3]), hiz: new T('float32', Float32Array.from(hiz), [1, 1, n]) });
  const c = { ses: r.ses.data, sure: r.sure.data }; return c;
}
let sira = Promise.resolve();
self.onmessage = e => {
  const m = e.data;
  if (m.t === 'yukle') { sesYukle(m.ses, b => self.postMessage({ t: 'bayt', ses: m.ses, b })).then(() => self.postMessage({ t: 'yuklendi', ses: m.ses }), h => self.postMessage({ t: 'yuklenemedi', ses: m.ses, hata: String(h && h.message || h) })); return; }
  if (m.t === 'uret') sira = sira.then(async () => {
    try {
      const ad = kisilik(m.ist).ses; await sesYukle(ad, () => {}); const t = performance.now(), r = await uret(m.ist, modeller, calistir); r.ms = performance.now() - t;
      self.postMessage({ t: 'sonuc', id: m.id, r }, [r.pcm.buffer, r.zarf.buffer]);
    } catch (h) { self.postMessage({ t: 'hata', id: m.id, hata: String(h && h.message || h) }); }
  });
};
})(typeof self !== 'undefined' ? self : this);
