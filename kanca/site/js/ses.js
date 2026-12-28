/* Kanca · ses.js → window.K.ses
 * Dizi müziği, efekt, ortam sesi ve kayıtlı replik. Hiç örnek dosyası yok, hepsi burada sentezlenir.
 *
 * Nasıl çalışır
 *  - Notalar düz JS ile Float32Array'e yazılır (kısa dilimlerle, arayüzü dondurmadan). Yankı yarı hızda
 *    OfflineAudioContext'te, ana iş parçacığının dışında hesaplanır. Çıkan tampon döngüye alınır.
 *    Çalarken canlı osilatör yoktur: bir tema iki tampon kaynağı ile birkaç kazanç düğümüdür.
 *  - Döngü dikişsizdir: notalar tampona çember gibi yazılır, yankının kuyruğu başa eklenir.
 *  - Marka fikri: beş notalık "kanca" ezgisi (La Si♭ Do♯ Mi Re, hicaz). 'jenerik' beş notayı da çalar,
 *    'son' dördüncüde asılı kalır, 'secim' eksik kalan çözülüşü (Mi Re) tamamlar.
 */
(function () {
  'use strict';
  const K = (window.K = window.K || {});

  const OH = 24000;              // iç örnekleme hızı: dizi müziği için yeter, telefonda bellek ve işlem yarıya iner
  const TAU = Math.PI * 2;
  const T_BOY = 1024;            // dalga tablosu boyu

  /* ------------------------------------------------------------------ */
  /* Küçük yardımcılar                                                    */
  /* ------------------------------------------------------------------ */

  function zar(tohum) {          // belirlenimci rastgele sayı (mulberry32)
    let a = tohum >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const sinirla = (x, a, b) => (x < a ? a : x > b ? b : x);
  const simdi = () => (window.performance ? performance.now() : Date.now());

  const ADIM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function perde(s) {            // "Eb5" → 75
    const e = /^([A-G])([#b]?)(-?\d)$/.exec(s);
    return 12 * (+e[3] + 1) + ADIM[e[1]] + (e[2] === '#' ? 1 : e[2] === 'b' ? -1 : 0);
  }
  const perdeler = (s) => s.trim().split(/\s+/).map(perde);

  // "A4:1 Bb4/A4:2 R:1" → [{m, b, s, on}]  b: başlangıç, s: süre (birim cinsinden), on: çarpma notası
  function ezgi(yazi, bas, birim) {
    let b = bas || 0;
    const c = [], u = birim || 1;
    yazi.replace(/\|/g, ' ').trim().split(/\s+/).forEach(function (p) {
      const i = p.indexOf(':'), s = +p.slice(i + 1) * u, ad = p.slice(0, i);
      if (ad !== 'R') {
        const k = ad.split('/');
        c.push({ m: perde(k[k.length - 1]), on: k.length > 1 ? perde(k[0]) : 0, b: b, s: s });
      }
      b += s;
    });
    return c;
  }

  // Uzun hesabı dilimlere bölen nefes: setTimeout'un 4 ms bekletmesine takılmaz
  const kanal = typeof MessageChannel !== 'undefined' ? new MessageChannel() : null;
  const bekleyen = [];
  if (kanal) kanal.port1.onmessage = function () { const f = bekleyen.shift(); if (f) f(); };
  function nefes() {
    return new Promise(function (r) {
      if (!kanal) return setTimeout(r, 0);
      bekleyen.push(r); kanal.port2.postMessage(0);
    });
  }
  async function yurut(uretec) {
    let t0 = simdi();
    while (!uretec.next().done) {
      if (simdi() - t0 > 7) { await nefes(); t0 = simdi(); }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Karıştırma tuvali                                                    */
  /* ------------------------------------------------------------------ */

  // don: true ise tampon çemberdir, sondan taşan nota baştan devam eder
  function tuval(sure, don, vurus, tohum, yalniz) {
    const n = Math.round(sure * OH / 2) * 2;                                   // çift: yankı yarı hızda çalışır
    return {
      n: n, don: don, vurus: vurus || 1, r: zar(tohum || 1), yalniz: yalniz || null, kanal: '',
      esnek: 0, sapma: 0.006,
      L: new Float32Array(n), R: new Float32Array(n), Y: new Float32Array(n), yankiVar: false
    };
  }

  // x: mono Float32Array ya da {l, r}. b: saniye. uzun: verilirse nota orada bırakılır.
  function koy(t, x, b, kaz, pan, yan, uzun, birak) {
    if (t.yalniz && t.yalniz !== t.kanal) return;
    const l = x.l || x, r = x.r || x, a = ((pan || 0) + 1) * Math.PI / 4;
    const gl = kaz * Math.cos(a), gr = kaz * Math.sin(a), gy = kaz * (yan || 0) * 0.5;
    const n = t.n, L = t.L, R = t.R, Y = t.Y;
    let m = l.length, i = Math.round(b * OH), k = 0;
    if (gy) t.yankiVar = true;
    let kes = m, br = 1;
    if (uzun) {
      br = Math.round((birak || 0.12) * OH);
      kes = Math.min(m, Math.round(uzun * OH));
      m = Math.min(m, kes + br);
    }
    if (t.don) i = ((i % n) + n) % n;
    else if (i < 0) { k = -i; i = 0; }
    while (k < m) {
      const son = Math.min(m, k + n - i), duz = Math.min(son, kes);
      if (l === r) yazMono(L, R, Y, l, k, duz, i, gl, gr, gy * 2); else yazCift(L, R, Y, l, r, k, duz, i, gl, gr, gy);
      i += Math.max(0, duz - k); k = Math.max(k, duz);
      for (; k < son; k++, i++) {
        const e = 1 - (k - kes) / br, u = l[k] * e, v = r[k] * e;
        L[i] += u * gl; R[i] += v * gr; Y[i] += (u + v) * gy;
      }
      if (!t.don) break;
      i = 0;
    }
  }
  function yazMono(L, R, Y, x, k, son, j, gl, gr, gy) {
    for (; k < son; k++, j++) { const u = x[k]; L[j] += u * gl; R[j] += u * gr; Y[j] += u * gy; }
  }
  function yazCift(L, R, Y, l, r, k, son, j, gl, gr, gy) {
    for (; k < son; k++, j++) { const u = l[k], v = r[k]; L[j] += u * gl; R[j] += v * gr; Y[j] += (u + v) * gy; }
  }

  // vuruş → saniye; esnek: cümle sonlarında hafif ağırlaşma (iki katman aynı eğriyi kullanır)
  function an(t, b) {
    const top = t.n / OH, z = b * t.vurus;
    return t.esnek ? z - t.esnek * Math.sin((z / top) * 2 * TAU) : z;
  }
  // İnsan eli: birkaç milisaniye kayma, küçük kuvvet farkı
  function nota(t, x, b, kaz, pan, yan, uzunVurus, birak) {
    const z = an(t, b) + (t.r() - 0.5) * 2 * t.sapma;
    koy(t, x, z, kaz * (0.92 + t.r() * 0.16), pan, yan, uzunVurus ? uzunVurus * t.vurus : 0, birak);
  }

  /* ------------------------------------------------------------------ */
  /* Yapı taşları                                                         */
  /* ------------------------------------------------------------------ */

  function tepeyeGetir(y, hedef) {
    const l = y.l || y, r = y.r || null;
    let p = 1e-9;
    for (let i = 0; i < l.length; i++) { const a = Math.abs(l[i]); if (a > p) p = a; }
    if (r) for (let i = 0; i < r.length; i++) { const a = Math.abs(r[i]); if (a > p) p = a; }
    const g = (hedef || 1) / p;
    for (let i = 0; i < l.length; i++) l[i] *= g;
    if (r) for (let i = 0; i < r.length; i++) r[i] *= g;
    return y;
  }

  // Sönen tek sinüs (iki çarpma): piyano, çan, vurmalılar bunun toplamıdır
  function kip(y, f, a, t60, i0, faz) {
    if (f > OH * 0.47) return;
    const w = TAU * f / OH, r = Math.pow(10, -3 / (t60 * OH)), c = 2 * r * Math.cos(w), d = r * r;
    const p = faz || 0;
    let y1 = a * Math.sin(p - w) / r, y2 = a * Math.sin(p - 2 * w) / d;
    const b = i0 || 0, son = Math.min(y.length, b + Math.ceil(t60 * 1.1 * OH));
    for (let i = b; i < son; i++) { const v = c * y1 - d * y2; y2 = y1; y1 = v; y[i] += v; }
  }

  // Zamanla değişen süzgeçli gürültü. f, g: sayı ya da saniyenin fonksiyonu
  function gurultu(n, o) {
    const y = new Float32Array(n), blok = 64;
    const ff = typeof o.f === 'function' ? o.f : null, gf = typeof o.g === 'function' ? o.g : null;
    let s = (o.tohum || 7) * 2654435761 | 0, i1 = 0, i2 = 0;
    const kk = 1 / (o.q || 0.8), tur = o.tur || 'band';
    let a1 = 0, a2 = 0, a3 = 0;
    function kur(f) {
      const g = Math.tan(Math.PI * sinirla(f, 10, OH * 0.46) / OH);
      a1 = 1 / (1 + g * (g + kk)); a2 = g * a1; a3 = g * a2;
    }
    if (!ff) kur(o.f);
    let ga = gf ? gf(0) : (o.g === undefined ? 1 : o.g);
    for (let b = 0; b < n; b += blok) {
      if (ff) kur(ff(b / OH));
      const son = Math.min(n, b + blok), gb = gf ? gf(son / OH) : ga, dg = (gb - ga) / (son - b);
      let g = ga;
      for (let i = b; i < son; i++) {
        s = (Math.imul(s, 1664525) + 1013904223) | 0;
        const x = s * 4.6566e-10, v3 = x - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3;
        i1 = 2 * v1 - i1; i2 = 2 * v2 - i2;
        y[i] = g * (tur === 'band' ? v1 * kk : tur === 'alcak' ? v2 : x - kk * v1 - v2);
        g += dg;
      }
      ga = gb;
    }
    return y;
  }
  function ekle(y, x, i0, g) {
    const b = Math.round(i0 || 0), k = g === undefined ? 1 : g, n = Math.min(x.length, y.length - b);
    for (let i = Math.max(0, -b); i < n; i++) y[b + i] += x[i] * k;
    return y;
  }
  function suz(y, tur, f, q) {   // tek geçiş, ikinci derece süzgeç (yerinde)
    const w = TAU * f / OH, cs = Math.cos(w), al = Math.sin(w) / (2 * (q || 0.707)), a0 = 1 + al;
    const u = tur === 'alcak' ? (1 - cs) / 2 : tur === 'yuksek' ? (1 + cs) / 2 : al;
    const b0 = u / a0, b1 = (tur === 'alcak' ? 2 * u : tur === 'yuksek' ? -2 * u : 0) / a0;
    const b2 = (tur === 'band' ? -u : u) / a0, a1 = -2 * cs / a0, a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) {
      const x = y[i], v = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = v; y[i] = v;
    }
    return y;
  }
  function ucYumusat(y, giris, cikis) {
    const a = Math.round((giris || 0) * OH), b = Math.round((cikis || 0) * OH), n = y.length;
    for (let i = 0; i < a && i < n; i++) y[i] *= i / a;
    for (let i = 0; i < b && i < n; i++) y[n - 1 - i] *= i / b;
    return y;
  }
  const doygun = (y, k) => { for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] * k); return y; };

  // Bant sınırlı dalga tablosu: her perde için kendi tınısı pişirilir
  function tablo(f, enCok, genlik) {
    const T = new Float32Array(T_BOY + 1), H = Math.max(1, Math.min(enCok, Math.floor(0.45 * OH / f)));
    let e = 0;
    for (let k = 1; k <= H; k++) {
      const a = genlik(k, f * k);
      if (a < 1e-4) continue;
      e += a * a;
      const w = TAU * k / T_BOY, cw = Math.cos(w), sw = Math.sin(w), p = k * k * 0.37;
      let s = Math.sin(p), c = Math.cos(p);
      for (let i = 0; i < T_BOY; i++) { T[i] += a * s; const u = s * cw + c * sw; c = c * cw - s * sw; s = u; }
    }
    const g = 0.36 / Math.sqrt(e / 2);
    for (let i = 0; i < T_BOY; i++) T[i] *= g;
    T[T_BOY] = T[0];
    return T;
  }
  const tepe = (f, m, g, v) => 1 + v * Math.exp(-Math.pow(Math.log2(f / m) / g, 2));   // rezonans tümseği
  const kesim = (f, c, u) => 1 / Math.sqrt(1 + Math.pow(f / c, u || 4));
  const TINI = {
    // Ney: temel ses, belirgin ikinci ve üçüncü doğuşkan; soluk gürültüsü ayrıca eklenir
    ney: [9, (k, f) => [0, 1, 0.5, 0.36, 0.13, 0.08, 0.04, 0.025, 0.012, 0.008][k] * kesim(f, 3600)],
    // Klarnet: tek doğuşkanlar önde
    klarnet: [22, (k, f) => (k & 1 ? 1 / Math.pow(k, 0.95) : 0.1 / Math.sqrt(k)) * tepe(f, 1500, 0.7, 0.7) * kesim(f, 3600)],
    // Solo keman / viyolonsel
    keman: [40, (k, f) => (1 / k) * tepe(f, 290, 0.35, 0.5) * tepe(f, 520, 0.35, 0.7) * tepe(f, 1250, 0.5, 0.5) * tepe(f, 2600, 0.45, 0.6) * kesim(f, 3900)],
    // Yaylı topluluğu: daha koyu
    yay: [34, (k, f) => (1 / k) * tepe(f, 480, 0.5, 0.6) * tepe(f, 1100, 0.6, 0.4) * kesim(f, 2500, 4)],
    yayAcik: [40, (k, f) => (1 / k) * tepe(f, 520, 0.4, 0.5) * tepe(f, 2300, 0.6, 0.7) * kesim(f, 4200, 5)],
    // Bakır üflemeli: kısık ve açık iki hâl arasında gidilir
    bakirKisik: [16, (k, f) => (1 / k) * tepe(f, 420, 0.6, 0.6) * kesim(f, 620, 4)],
    bakirAcik: [44, (k, f) => (1 / Math.pow(k, 0.72)) * tepe(f, 900, 0.8, 0.8) * kesim(f, 2900, 5)],
    nabiz: [20, (k, f) => (1 / k) * tepe(f, 330, 0.7, 0.8) * kesim(f, 900, 5)]
  };

  /* ------------------------------------------------------------------ */
  /* Çalgılar. Hepsi {c} önbelleğini kullanır, tema bitince atılır          */
  /* ------------------------------------------------------------------ */

  function calgilar() {
    const c = new Map();
    const al = (ad, f) => { let v = c.get(ad); if (!v) { v = f(); c.set(ad, v); } return v; };
    const tab = (tini, m) => al('T' + tini + m, () => tablo(hz(m), TINI[tini][0], TINI[tini][1]));

    // Karplus-Strong tek tel
    function tel(y, f, kaz, t60, koyu, mizrap, yumusak, tohum) {
      const P = OH / f, S = koyu, N = Math.max(2, Math.floor(P - S - 0.3)), d = P - S - N, a = (1 - d) / (1 + d);
      const h = new Float32Array(N), g = new Float32Array(N), r = zar(tohum);
      let lp = 0, ort = 0;
      for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) {
        if (!k) g[i] = r() * 2 - 1;
        lp += (g[i] - lp) * yumusak; if (k) h[i] = lp;
      }
      const kay = Math.max(1, Math.round(N * mizrap));
      for (let i = 0; i < N; i++) { g[i] = h[i] - 0.85 * h[(i + kay) % N]; ort += g[i]; }
      ort /= N;                                       // doğru akım kalmasın
      let e = 1e-9;
      for (let i = 0; i < N; i++) { h[i] = g[i] - ort; e += h[i] * h[i]; }
      e = kaz * 0.35 / Math.sqrt(e / N);
      const rho = Math.pow(10, -3 / (f * t60));
      let p = 0, x1 = 0, ax = 0, ay = 0;
      for (let i = 0; i < y.length; i++) {
        const v = h[p], w = rho * ((1 - S) * v + S * x1); x1 = v;
        const u = a * (w - ay) + ax; ax = w; ay = u;
        h[p] = u; if (++p === N) p = 0;
        y[i] += v * e;
      }
    }
    // Telli çalgı: gövde rezonansı, çift tel, mızrap tıkırtısı
    function telli(m, o) {
      const y = new Float32Array(Math.round(o.boy * OH)), f = hz(m);
      tel(y, f, 1, o.t60, o.koyu, o.mizrap, o.yumusak, m * 7 + 1);
      if (o.cift) tel(y, f * Math.pow(2, o.cift / 1200), 0.8, o.t60 * 0.9, o.koyu, o.mizrap * 1.3, o.yumusak, m * 11 + 5);
      if (o.ust) tel(y, f * 2.002, o.ust, o.t60 * 0.6, o.koyu * 0.8, o.mizrap, o.yumusak, m * 13 + 9);
      const g1 = suz(y.slice(), 'band', o.govde, 1.6), g2 = suz(y.slice(), 'band', o.govde * 2.3, 2);
      for (let i = 0; i < y.length; i++) y[i] += g1[i] * 0.9 + g2[i] * 0.5;
      if (o.tikirti) ekle(y, gurultu(Math.round(0.02 * OH), { f: 2600, q: 0.8, g: (z) => o.tikirti * Math.exp(-z / 0.003), tohum: m }), 0);
      return tepeyeGetir(ucYumusat(y, 0.0008, 0.05));
    }
    const baglama = (m) => al('bg' + m, () => telli(m, { boy: 1.9, t60: 2.3, koyu: 0.17, mizrap: 0.13, yumusak: 0.62, cift: 5, ust: m < 76 ? 0.22 : 0, govde: 330, tikirti: 0.35 }));
    const ud = (m) => al('ud' + m, () => telli(m, { boy: 1.7, t60: 2.1, koyu: 0.36, mizrap: 0.2, yumusak: 0.34, cift: 3, ust: 0, govde: 210, tikirti: 0.12 }));
    const pizz = (m) => al('pz' + m, () => telli(m, { boy: 0.7, t60: m < 55 ? 0.8 : 0.55, koyu: 0.42, mizrap: 0.24, yumusak: 0.4, cift: 0, ust: 0, govde: 290, tikirti: 0.1 }));

    // Keçeli piyano: yumuşak tokmak, uyumsuzluk payı, çift tel dalgalanması
    const piyano = (m) => al('py' + m, function () {
      const f = hz(m), t = sinirla(7.5 * Math.pow(2, -(m - 45) / 15), 1.2, 7), n = Math.round(Math.min(3.2, t * 1.1) * OH);
      const y = new Float32Array(n), B = 0.00035;
      for (let k = 1; k <= 11; k++) {
        const fk = f * k * Math.sqrt(1 + B * k * k), a = (0.25 + Math.abs(Math.sin(Math.PI * k / 7.6))) / Math.pow(k, 1.25) * Math.exp(-fk / 1900);
        if (a < 0.0015 && k > 3) break;
        const tk = t / (1 + 0.42 * (k - 1));
        if (k < 4) { kip(y, fk * 1.0004, a * 0.6, tk, 0, k); kip(y, fk * 0.9997, a * 0.45, tk * 1.25, 0, k * 1.3); } else kip(y, fk, a, tk, 0, k);
      }
      const son = Math.round(0.006 * OH);
      for (let i = 0; i < son; i++) y[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / son);
      ekle(y, gurultu(Math.round(0.07 * OH), { tur: 'alcak', f: 520, q: 0.7, g: (z) => 0.3 * Math.min(1, z / 0.003) * Math.exp(-z / 0.014), tohum: m + 3 }), 0);
      return tepeyeGetir(ucYumusat(y, 0, 0.3));
    });

    // Müzik kutusu ile çelesta arası çan
    const can = (m) => al('cn' + m, function () {
      const f = hz(m), y = new Float32Array(Math.round(3.6 * OH));
      [[1, 1, 3.4], [1.0035, 0.35, 2.8], [2.003, 0.3, 1.5], [2.76, 0.16, 0.7], [4.07, 0.1, 0.45], [5.42, 0.07, 0.22], [0.5, 0.12, 1.6]]
        .forEach((p, i) => { if (f * p[0] < 7500) kip(y, f * p[0], p[1], p[2], 0, i * 0.9); });
      return tepeyeGetir(ucYumusat(y, 0.0015, 0.4));
    });

    // Yaylı topluluğu → {l, r}. ms: tek perde ya da akor dizisi (akor tek tampona yazılır, ucuzdur).
    // titrek: yay titretme hızı, kabar: ortada yükselme, art: sona doğru yükselme
    function yayli(ms, sure, o) {
      o = o || {};
      const pl = typeof ms === 'number' ? [ms] : ms;
      return al('yy' + [pl, sure.toFixed(2), o.atak, o.birak, o.titrek, o.tini, o.kabar, o.vib, o.ses, o.art].join(), function () {
        const atak = o.atak || 0.35, birak = o.birak || 0.6, ses = o.ses || 4, n = Math.round((sure + birak) * OH), blok = 64, B = Math.ceil(n / blok);
        const y = { l: new Float32Array(n), r: new Float32Array(n) }, vd = o.vib === undefined ? 8 : o.vib, zarf = new Float32Array(B);
        for (let q = 0; q < B; q++) {                                          // ortak zarf bir kez hesaplanır
          const z = Math.min(n, (q + 1) * blok) / OH;
          let e = z < atak ? Math.sin(z / atak * Math.PI / 2) : 1;
          if (o.kabar) e *= 1 - o.kabar + o.kabar * Math.sin(Math.min(1, z / sure) * Math.PI);
          if (o.art) e *= 1 - o.art + o.art * Math.pow(Math.min(1, z / sure), 1.6);
          if (z > sure) { const k = Math.max(0, 1 - (z - sure) / birak); e *= k * k; }
          zarf[q] = e;
        }
        pl.forEach(function (m, s) {
          const T = tab(o.tini || 'yay', m), R = zar(m * 131 + ses), f = hz(m) * T_BOY / OH, g = 1.1 / Math.sqrt(ses / 2);
          const pan = pl.length > 1 ? (s / (pl.length - 1) - 0.5) * 0.7 : 0;     // akorda pes sola, tiz sağa yaslanır
          for (let v = 0; v < ses; v++) {
            const sag = (v + s) & 1, Y = sag ? y.r : y.l, yay = ((v / (ses - 1)) * 2 - 1) * 8 + (R() - 0.5) * 3, gv = g * (sag ? 1 + pan : 1 - pan);
            const baz = f * Math.pow(2, yay / 1200), vh = (4.5 + R() * 1.3) * TAU, vp = R() * TAU, dp = R() * TAU, tp = R();
            let ph = R() * T_BOY, e0 = 0, vurma = -1, vk = 1;
            for (let q = 0; q < B; q++) {
              const b = q * blok, son = Math.min(n, b + blok), z = son / OH;
              let e = zarf[q] * gv;
              if (o.titrek) {
                const u = z * o.titrek + tp * 0.35, k = Math.floor(u);
                if (k !== vurma) { vurma = k; vk = 0.72 + R() * 0.28; }
                e *= vk * (0.38 + 0.62 * Math.pow(Math.sin((u - k) * Math.PI), 0.7));
              }
              const inc = baz * (1 + (vd * Math.min(1, z / 0.8) * Math.sin(vp + z * vh) + 2.5 * Math.sin(dp + z * 1.7)) * 0.000578);
              ph = tara(Y, T, b, son, ph, inc, e0, (e - e0) / (son - b));
              e0 = e;
            }
          }
        });
        return y;
      });
    }
    function tara(Y, T, b, son, ph, inc, e, de) {                              // tablo okuyucu: en sıcak döngü
      for (let i = b; i < son; i++) {
        const j = ph | 0, a = T[j];
        Y[i] += e * (a + (T[j + 1] - a) * (ph - j));
        e += de; ph += inc; if (ph >= T_BOY) ph -= T_BOY;
      }
      return ph;
    }
    // Kısa yay (spiccato)
    const kisaYay = (m) => al('ky' + m, function () {
      const y = yayli(m, 0.07, { atak: 0.006, birak: 0.13, ses: 4, tini: 'yayAcik', vib: 0 });
      const g = gurultu(Math.round(0.05 * OH), { f: 1900, q: 0.8, g: (z) => 0.22 * Math.exp(-z / 0.01), tohum: m });
      const s = { l: y.l.slice(), r: y.r.slice() };
      ekle(s.l, g, 0); ekle(s.r, g, 0);
      return s;
    });

    // Bakır üflemeli: kuvvetlendikçe parlar
    function bakir(m, sure, o) {
      o = o || {};
      return al('bk' + [m, sure, o.atak, o.birak, o.acik].join(), function () {
        const atak = o.atak || 0.05, birak = o.birak || 0.3, acik = o.acik === undefined ? 1 : o.acik, n = Math.round((sure + birak) * OH);
        const y = { l: new Float32Array(n), r: new Float32Array(n) }, A = tab('bakirKisik', m), B = tab('bakirAcik', m), R = zar(m + 77);
        const f = hz(m) * T_BOY / OH, blok = 64;
        for (let v = 0; v < 4; v++) {
          const Y = v & 1 ? y.r : y.l, baz = f * Math.pow(2, (v - 1.5) * 4 / 1200), vp = R() * TAU;
          let ph = R() * T_BOY, e0 = 0, p0 = 0;
          for (let b = 0; b < n; b += blok) {
            const son = Math.min(n, b + blok), z = son / OH;
            let e = 1 - Math.exp(-z / (atak * 0.5));
            e *= 0.72 + 0.28 * Math.exp(-z / 0.25);
            if (z > sure) { const q = Math.max(0, 1 - (z - sure) / birak); e *= q * q; }
            const p = acik * Math.min(1, e * e * 1.05), de = (e - e0) / (son - b), dp = (p - p0) / (son - b);
            const inc = baz * (1 - 0.012 * Math.exp(-z / 0.03) + 0.0025 * Math.sin(vp + z * 31) * Math.min(1, z));
            for (let i = b; i < son; i++) {
              const j = ph | 0, q = ph - j, u = A[j] + (A[j + 1] - A[j]) * q, w = B[j] + (B[j + 1] - B[j]) * q;
              Y[i] += e0 * (u + (w - u) * p0);
              e0 += de; p0 += dp; ph += inc; if (ph >= T_BOY) ph -= T_BOY;
            }
            e0 = e; p0 = p;
          }
        }
        return tepeyeGetir(y);
      });
    }
    const nabiz = (m) => al('nb' + m, function () {
      const n = Math.round(0.34 * OH), y = new Float32Array(n), T = tab('nabiz', m), inc = hz(m) * T_BOY / OH;
      let p = 0;
      for (let i = 0; i < n; i++) {
        const j = p | 0, z = i / OH;
        y[i] = (T[j] + (T[j + 1] - T[j]) * (p - j)) * Math.min(1, z / 0.004) * Math.exp(-z / 0.085);
        p += inc; if (p >= T_BOY) p -= T_BOY;
      }
      return tepeyeGetir(ucYumusat(y, 0, 0.05));
    });

    /* Tek sesli ezgi çizgisi: ney, klarnet, solo keman. Kayma, titreme, soluk, çarpma.
     * Bitişik notalar tek solukta bağlanır. Bir cümle bir tampon döner: [{b, y}] */
    const SOLO = {
      ney: { tini: 'ney', soluk: 0.36, atak: 0.055, birak: 0.11, vh: 5.0, vd: 17, vg: 0.32, kay: 0.028, alt: 0.7 },
      klarnet: { tini: 'klarnet', soluk: 0.035, atak: 0.014, birak: 0.03, vh: 5.6, vd: 11, vg: 0.2, kay: 0.014, alt: 0.35 },
      keman: { tini: 'keman', soluk: 0.06, atak: 0.06, birak: 0.12, vh: 5.5, vd: 20, vg: 0.16, kay: 0.024, alt: 0.3 },
      cello: { tini: 'keman', soluk: 0.05, atak: 0.08, birak: 0.16, vh: 4.9, vd: 14, vg: 0.25, kay: 0.03, alt: 0.3 }
    };
    function* solo(t, tur, notalar, kaz, pan, yan, kisalt) {
      const o = SOLO[tur], kume = [];
      notalar.forEach(function (x) {
        const s = kume[kume.length - 1];
        const y = { m: x.m, on: x.on, a: an(t, x.b), z: an(t, x.b + x.s * (kisalt || 1)), k: 0.88 + t.r() * 0.2, vur: x.b };
        if (s && y.a - s[s.length - 1].z < 0.02) s.push(y); else kume.push([y]);
      });
      for (const g of kume) {
        const bas = g[0].a, son = g[g.length - 1].z, n = Math.round((son - bas + o.birak * 5) * OH), y = new Float32Array(n), R = zar(Math.round(bas * 1000) + 3);
        const blok = 32, fis = o.soluk;
        let i = 0, no = -1, T = null, U = null, kar = 1, ph = 0, mc = g[0].m - o.alt, e0 = 0, vf = 0, f1 = 0, f2 = 0, a1 = 0, a2 = 0, a3 = 0, s = 12345, hp = 0, nz = 0;
        const kk = 1 / 5;
        for (let b = 0; b < n; b += blok) {
          if (b && b % 24000 === 0) yield;             // uzun cümle arayüzü dondurmasın
          const z = bas + b / OH;
          while (no + 1 < g.length && z >= g[no + 1].a) { no++; U = T; T = tab(o.tini, g[no].m); kar = U ? 0 : 1; nz = 0; }
          if (no < 0) { no = 0; T = tab(o.tini, g[0].m); }
          const q = g[no], uz = q.z - q.a, tz = z - q.a;
          const hedefM = q.on && tz < 0.055 ? q.on : q.m;
          mc += (hedefM - mc) * (1 - Math.exp(-blok / (OH * (q.on && tz < 0.1 ? 0.007 : o.kay))));
          const vd = o.vd * sinirla((tz - o.vg) / 0.35, 0, 1) * (uz > 0.35 ? 1 : 0.4);
          vf += (o.vh + Math.sin(z * 2.1) * 0.35) * TAU * blok / OH;
          const f = hz(mc + vd / 100 * Math.sin(vf)), inc = f * T_BOY / OH;
          let h = q.k * (0.8 + 0.2 * Math.sin(Math.PI * sinirla(tz / uz, 0, 1)));
          if (no > 0 && tz < 0.03) h *= g[no - 1].m === q.m ? 0.12 : 0.7;       // aynı ses yinelenirse dil vuruşu
          let tau = o.atak;
          if (z >= son) { h = 0; tau = o.birak; } else if (h < e0) tau = 0.012;
          const e = e0 + (h - e0) * (1 - Math.exp(-blok / (OH * tau * 0.5))), de = (e - e0) / blok;
          const gg = Math.tan(Math.PI * Math.min(f * 1.0, 9000) / OH); a1 = 1 / (1 + gg * (gg + kk)); a2 = gg * a1; a3 = gg * a2;
          const pat = fis * (1 + 1.6 * Math.exp(-nz / 0.045)); nz += blok / OH;
          const ucu = Math.min(n, b + blok);
          for (i = b; i < ucu; i++) {
            const j = ph | 0, r = ph - j;
            let x = T[j] + (T[j + 1] - T[j]) * r;
            if (kar < 1) { x = x * kar + (U[j] + (U[j + 1] - U[j]) * r) * (1 - kar); kar += 0.0012; }
            s = (Math.imul(s, 1664525) + 1013904223) | 0;
            const w = s * 4.6566e-10, v3 = w - f2, v1 = a1 * f1 + a2 * v3, v2 = f2 + a2 * f1 + a3 * v3;
            f1 = 2 * v1 - f1; f2 = 2 * v2 - f2;
            hp += (w - hp) * 0.35;                                               // geniş bant soluk, tizi kırpılmış
            y[i] = e0 * (x + pat * (v1 * kk * 2.6 + hp * 0.2));
            e0 += de; ph += inc; if (ph >= T_BOY) ph -= T_BOY;
          }
          e0 = e;
        }
        koy(t, y, bas, kaz, pan, yan);
        yield;
      }
    }

    /* Vurmalılar. v: çeşitleme numarası, her vuruş aynı duyulmasın */
    function zarSuren(f0, f1, duser, soner, n) {
      const y = new Float32Array(n);
      let p = 0;
      for (let i = 0; i < n; i++) { const z = i / OH; p += TAU * (f1 + (f0 - f1) * Math.exp(-z / duser)) / OH; y[i] = Math.sin(p) * Math.exp(-z / soner); }
      return y;
    }
    const VURMA = {
      dum(v) {
        const y = zarSuren(210 + v * 8, 98, 0.016, 0.13, Math.round(0.5 * OH));
        kip(y, 172, 0.3, 0.2); kip(y, 246, 0.2, 0.14);
        ekle(y, gurultu(1600, { tur: 'alcak', f: 1500, g: (z) => 0.5 * Math.exp(-z / 0.004), tohum: 11 + v }), 0);
        return doygun(y, 1.5);
      },
      tek(v) {
        const y = new Float32Array(Math.round(0.16 * OH));
        [[395, 0.5, 0.09], [640, 0.6, 0.08], [1010, 0.4, 0.06], [1530, 0.3, 0.045], [2350, 0.2, 0.03]].forEach((p, i) => kip(y, p[0] * (1 + v * 0.012), p[1], p[2], 0, i));
        return ekle(y, gurultu(2600, { f: 2700, q: 0.7, g: (z) => 0.75 * Math.exp(-z / 0.011), tohum: 23 + v }), 0);
      },
      ka(v) {
        const y = new Float32Array(Math.round(0.11 * OH));
        [[470, 0.5, 0.06], [760, 0.5, 0.05], [1180, 0.3, 0.04]].forEach((p, i) => kip(y, p[0] * (1 + v * 0.015), p[1], p[2], 0, i));
        return ekle(y, gurultu(1500, { f: 2100, q: 0.8, g: (z) => 0.5 * Math.exp(-z / 0.008), tohum: 31 + v }), 0);
      },
      bendir(v) {
        const y = zarSuren(128, 84 + v, 0.03, 0.24, Math.round(0.95 * OH));
        kip(y, 137, 0.35, 0.5); kip(y, 183, 0.22, 0.4); kip(y, 236, 0.16, 0.3); kip(y, 310, 0.1, 0.22);
        ekle(y, gurultu(9000, { f: 900, q: 0.6, g: (z) => 0.16 * Math.exp(-z / 0.05), tohum: 41 + v }), 0);
        return suz(ucYumusat(y, 0.002, 0.1), 'yuksek', 55);
      },
      davul(v) {
        const y = zarSuren(190, 66, 0.03, 0.3, Math.round(1.1 * OH));
        kip(y, 118, 0.4, 0.45); kip(y, 181, 0.3, 0.3); kip(y, 262, 0.2, 0.2);
        ekle(y, gurultu(2400, { f: 700, q: 0.6, g: (z) => 0.9 * Math.exp(-z / 0.008), tohum: 51 + v }), 0);
        return suz(doygun(ucYumusat(y, 0.001, 0.15), 1.6), 'yuksek', 50);
      },
      calpara(v) {                                                            // def zili: kısa, yumuşatılmış
        const y = new Float32Array(Math.round(0.14 * OH));
        [[4150, 0.5, 0.09], [5230, 0.45, 0.07], [6410, 0.3, 0.05]].forEach((p, i) => kip(y, p[0] * (1 + v * 0.01), p[1], p[2], 0, i));
        return ekle(y, gurultu(3000, { f: 5200, q: 1, g: (z) => 0.5 * Math.exp(-z / 0.018), tohum: 61 + v }), 0);
      },
      kabuk(v) { return gurultu(Math.round(0.09 * OH), { f: 4300, q: 0.9, g: (z) => Math.min(1, z / 0.012) * Math.exp(-Math.max(0, z - 0.012) / 0.018), tohum: 71 + v }); },
      tik(v) {
        const y = new Float32Array(Math.round(0.09 * OH)), k = v ? 0.78 : 1;
        [[2050, 0.8, 0.035], [3250, 0.4, 0.02], [910, 0.6, 0.05], [1420, 0.3, 0.03]].forEach((p, i) => kip(y, p[0] * k, p[1], p[2], 0, i));
        return y;
      },
      zil(v) {                                                               // büyük zil, uzun söner
        const n = Math.round(2.4 * OH), y = gurultu(n, { f: (z) => 5200 - 1700 * Math.min(1, z), q: 0.55, g: (z) => 0.8 * Math.exp(-z / 0.12) + 0.45 * Math.exp(-z / 0.7), tohum: 81 + v });
        [523, 811, 1187, 1633, 2210, 2987, 3754].forEach((f, i) => kip(y, f, 0.03, 1.4 - i * 0.12, 0, i));
        return ucYumusat(y, 0.001, 0.4);
      }
    };
    const vur = (ad, v) => al('vr' + ad + (v || 0), () => tepeyeGetir(VURMA[ad](v || 0)));
    const timpani = (m) => al('tp' + m, function () {
      const f = hz(m), y = new Float32Array(Math.round(2.2 * OH));
      [[1, 1, 1.7], [1.5, 0.6, 1.2], [1.99, 0.42, 0.9], [2.44, 0.25, 0.6], [2.98, 0.15, 0.4], [0.86, 0.25, 0.25]].forEach((p, i) => kip(y, f * p[0], p[1], p[2], 0, i * 1.7));
      ekle(y, gurultu(3000, { tur: 'alcak', f: 900, g: (z) => 0.9 * Math.exp(-z / 0.009), tohum: m }), 0);
      return tepeyeGetir(ucYumusat(y, 0.0015, 0.3));
    });

    return { baglama, ud, pizz, piyano, can, yayli, kisaYay, bakir, nabiz, solo, vur, timpani };
  }

  // Desen çalıcı: "D..t.k" gibi yazılmış vuruş düzeni
  const VURUS = { D: ['dum', 1], T: ['tek', 0.8], t: ['tek', 0.42], k: ['ka', 0.36], B: ['bendir', 1], b: ['bendir', 0.55], V: ['davul', 1], v: ['davul', 0.6], z: ['calpara', 0.7], s: ['kabuk', 0.55], S: ['kabuk', 1] };
  function desen(t, C, yazi, bas, adim, kaz, pan, yan) {
    for (let i = 0; i < yazi.length; i++) {
      const v = VURUS[yazi[i]];
      if (v) nota(t, C.vur(v[0], (bas * 3 + i) % 3 | 0), bas + i * adim, kaz * v[1], pan, yan);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Besteler                                                             */
  /* ------------------------------------------------------------------ */

  // İki katmanın paylaştığı yaylı dokuları: bir kez üretilir
  const YUMUSAK = { atak: 0.8, birak: 1, kabar: 0.4, tini: 'yayAcik', ses: 3 }, SALLANAN = { atak: 0.45, birak: 0.7, kabar: 0.3, tini: 'yayAcik', ses: 3 };

  const TEMALAR = {

    /* HÜZÜN · Re nihavent, 56 vuruş. Piyano ezgiyi söyler, ney dört ölçü sonra bir üst perdeden alır.
     * Dördüncü ölçüde Do♯ Si♭ La: hicaz iç çekişi. */
    huzun: {
      vurus: 60 / 56, uzun: 32, kaz: [0.27, 0.33], esnek: 0.09,
      akor: ['D3 A3 D4 F4', 'D3 Bb3 D4 F4', 'D3 Bb3 D4 G4', 'E3 G3 C#4 A4', 'F3 A3 D4 A4', 'G3 Bb3 D4 G4', 'E3 G3 Bb3 E4', 'D3 A3 D4 F4'],
      *taban(t, C) {
        t.kanal = 'piyano';
        const arp = ['D3 A3 D4 F4 E4 F4 D4 A3', 'Bb2 F3 Bb3 D4 F4 D4 Bb3 F3', 'G2 D3 Bb3 D4 F4 D4 Bb3 D3', 'A2 E3 A3 C#4 G4 C#4 A3 E3',
          'F2 D3 A3 D4 F4 D4 A3 D3', 'Bb2 G3 Bb3 D4 G4 D4 Bb3 G3', 'E3 Bb3 D4 G4 A2 G3 C#4 E4', 'D3 A3 D4 F4'];
        for (let o = 0; o < 8; o++) {
          const p = perdeler(arp[o]);
          for (let i = 0; i < p.length; i++) {
            nota(t, C.piyano(p[i]), o * 4 + i * 0.5, i === 0 ? 0.3 : i === 4 ? 0.2 : 0.155, (p[i] - 60) / 60, 0.5, Math.min(2.5, 4.2 - i * 0.5), 0.4);
            yield;
          }
        }
        nota(t, C.piyano(perde('D2')), 0, 0.2, -0.2, 0.4, 3.5, 0.4); nota(t, C.piyano(perde('D2')), 28, 0.22, -0.2, 0.4, 3.8, 0.5);
        t.kanal = 'ezgi';
        for (const x of ezgi('A4:1 D5:1 F5:1.5 E5:.5 | D5:2.5 F5:.5 E5:.5 D5:.5 | G4:1 Bb4:1 D5:1.5 C5:.5 | C#5:1.5 Bb4:.5 A4:2')) {
          nota(t, C.piyano(x.m), x.b, 0.46, 0.1, 0.7, x.s + 0.5, 0.4); yield;
        }
        t.kanal = 'ney';
        yield* C.solo(t, 'ney', ezgi('A4:1 D5:1 A5:1.5 G5:.5 | G5/F5:1.5 E5:.5 F5:.5 G5:.5 D5:1 | E5:1.5 F5:.5 E5:.5 C#5:.5 Bb4:.5 C#5:.5 | D5:3 R:1', 16), 0.36, -0.12, 1.05);
        t.kanal = 'yayli';
        for (let o = 0; o < 8; o++) { nota(t, C.yayli(perdeler(this.akor[o]), 4, YUMUSAK), o * 4, 0.045, 0, 0.6); yield; }
      },
      *ust(t, C) {
        t.kanal = 'yayli';
        for (let o = 0; o < 8; o++) { nota(t, C.yayli(perdeler(this.akor[o]), 4, YUMUSAK), o * 4, 0.12, 0, 0.6); yield; }
        t.kanal = 'cello';                                                    // karşı ezgi, piyanonun altında iner
        yield* C.solo(t, 'cello', ezgi('D3:3 E3:1 | F3:3 D3:1 | Bb2:2 D3:1 F3:1 | E3:2 C#3:2 | D3:3 F3:1 | G3:2 Bb3:1 A3:1 | G3:2 E3:2 | D3:4'), 0.3, 0.25, 0.7);
        t.kanal = 'keman';
        yield* C.solo(t, 'keman', ezgi('A5:4 | F5:3 A5:1 | D5:3 F5:1 | E5:2 C#5:2 | A5:1 D5:1 A5:1.5 G5:.5 | G5:1.5 E5:.5 F5:.5 G5:.5 D5:1 | E5:1.5 F5:.5 E5:.5 C#5:.5 Bb4:.5 C#5:.5 | D5:4'), 0.17, -0.3, 0.9);
        t.kanal = 'vurma';
        for (let o = 0; o < 8; o++) { desen(t, C, o % 2 ? 'B..b..b.' : 'B..b....', o * 4, 0.5, 0.26, 0, 0.5); yield; }
      }
    },

    /* AŞK · Mi nihavent, 6/8 salınım. Ud kırık akor, ilk sekiz ölçü bağlama, sonra keman tepeye çıkar. */
    ask: {
      vurus: 0.345, uzun: 96, kaz: [0.37, 0.4], esnek: 0.05,
      akor: ['E3 B3 G4', 'D3 B3 G4', 'C3 G3 E4 B4', 'B2 G3 D4', 'A2 E3 C4 E4', 'G2 E3 B3 E4', 'F#2 A3 C4 E4', 'B2 A3 D#4 F#4', 'E3 B3 G4', 'F#2 A3 D4 A4', 'C3 G3 E4 G4', 'G2 D4 G4 B4', 'A2 E4 A4 C5', 'B2 A3 D#4 F#4', 'E3 B3 E4 G4', 'E3 B3 E4 G4'],
      *taban(t, C) {
        t.kanal = 'ud';
        const arp = ['E3 B3 E4 G4 E4 B3', 'D3 B3 E4 G4 E4 B3', 'C3 G3 B3 E4 B3 G3', 'B2 G3 B3 D4 B3 G3', 'A2 A3 C4 E4 C4 A3', 'G2 G3 B3 E4 B3 G3', 'F#2 A3 C4 E4 C4 A3', 'B2 A3 B3 D#4 F#4 D#4',
          'E3 B3 E4 G4 B4 G4', 'F#2 A3 D4 F#4 A4 F#4', 'C3 G3 C4 E4 G4 E4', 'G2 G3 B3 D4 G4 D4', 'A2 A3 C4 E4 A4 E4', 'B2 A3 D#4 F#4 A4 F#4', 'E3 B3 E4 G4 B4 G4', 'E3 B3 E4 F#4 G4 B4'];
        for (let o = 0; o < 16; o++) {
          const p = perdeler(arp[o]);
          for (let i = 0; i < 6; i++) { nota(t, C.ud(p[i]), o * 6 + i, i === 0 ? 0.3 : i === 3 ? 0.23 : 0.17, -0.25 + (p[i] - 55) / 60, 0.45, 6.5 - i, 0.25); yield; }
        }
        t.kanal = 'baglama';
        for (const x of ezgi('B4:3 E5:2 F#5:1 | G5:4 F#5:1 E5:1 | F#5/E5:3 D5:2 E5:1 | D5:5 B4:1 | C5:3 E5:2 D5:1 | B4:3 G4:2 A4:1 | A4:2 C5:2 E5:2 | E5/D#5:3 C5:1 B4:2')) {
          if (x.on) nota(t, C.baglama(x.on), x.b - 0.17, 0.27, 0.2, 0.5, 0.17, 0.03);
          nota(t, C.baglama(x.m), x.b, 0.52, 0.2, 0.65, x.s + 0.6, 0.2); yield;
        }
        t.kanal = 'keman';
        yield* C.solo(t, 'keman', ezgi('B4:3 E5:2 F#5:1 | A5:4 G5:1 F#5:1 | G5:3 E5:2 G5:1 | B5:5 A5:1 | C6:3 B5:2 A5:1 | A5:2 F#5:2 D#5:2 | F#5/E5:6 | E5:2 R:4', 48), 0.22, 0.12, 0.9);
        t.kanal = 'yayli';
        for (let o = 0; o < 16; o++) { nota(t, C.yayli(perdeler(this.akor[o]), 2, SALLANAN), o * 6, 0.05, 0, 0.6); yield; }
      },
      *ust(t, C) {
        t.kanal = 'yayli';
        for (let o = 0; o < 16; o++) { nota(t, C.yayli(perdeler(this.akor[o]), 2, SALLANAN), o * 6, 0.115, 0, 0.55); yield; }
        t.kanal = 'keman';
        yield* C.solo(t, 'keman', ezgi('B5:12 | G5:6 | B5:5 A5:1 | A5:6 | G5:6 | A5:6 | F#5:4 D#5:2 | B5:3 E5:2 F#5:1 | A5:4 G5:1 F#5:1 | G5:3 E5:2 G5:1 | B5:5 A5:1 | C6:3 B5:2 A5:1 | A5:2 F#5:2 D#5:2 | E5:8 R:4'), 0.16, -0.3, 1);
        t.kanal = 'cello';
        yield* C.solo(t, 'cello', ezgi('R:48 | G3:4 B3:2 | A3:4 D4:2 | E4:3 D4:1 C4:2 | D4:4 B3:2 | C4:3 E4:3 | D#4:3 B3:3 | B3:4 G3:2 | E3:6'), 0.26, 0.3, 0.7);
        t.kanal = 'vurma';
        for (let o = 0; o < 16; o++) { desen(t, C, o % 4 === 3 ? 'B..b.b' : 'B..b..', o * 6, 1, 0.24, 0, 0.45); desen(t, C, 's.ss.s', o * 6, 1, 0.035, 0.35, 0.3); yield; }
      }
    },

    /* GERİLİM · Re hicaz, 96 vuruş. Saat, 3-3-2 nabız, viyolonselde Re Mi♭ Fa♯ sorusu. */
    gerilim: {
      vurus: 60 / 96, uzun: 48, kaz: [0.31, 0.9],
      akor: ['D4 A4', 'D4 A4', 'D4 Bb4', 'D4 Bb4', 'D4 A4', 'D4 A4', 'D4 G4 Bb4', 'C#4 G4 A4', 'D4 Eb4 A4', 'D4 F#4 A4', 'Eb4 G4 Bb4', 'C#4 E4 G4 Bb4'],
      kok: 'D2 D2 D2 D2 D2 D2 Bb2 A2 D2 D2 Eb2 A2',
      *taban(t, C) {
        const kok = perdeler(this.kok);
        t.kanal = 'nabiz';
        const vg = [1, 0.45, 0.5, 0.9, 0.45, 0.5, 0.85, 0.5];
        for (let o = 0; o < 12; o++) for (let i = 0; i < 8; i++) {
          nota(t, C.nabiz(kok[o]), o * 4 + i * 0.5, 0.54 * vg[i], 0, 0.12);
          if (vg[i] > 0.8) nota(t, C.nabiz(kok[o] + 12), o * 4 + i * 0.5, 0.3 * vg[i], 0.1, 0.25);
          yield;
        }
        t.kanal = 'saat';
        for (let i = 0; i < 48; i++) nota(t, C.vur('tik', i & 1), i, i & 1 ? 0.15 : 0.2, i & 1 ? 0.35 : -0.35, 0.4);
        t.kanal = 'titrek';
        for (let o = 0; o < 12; o++) { nota(t, C.yayli(perdeler(this.akor[o]), 2.45, { atak: 0.25, birak: 0.35, titrek: 12.8, kabar: 0.45, vib: 3 }), o * 4, 0.12, 0, 0.45); yield; }
        t.kanal = 'cello';
        yield* C.solo(t, 'cello', ezgi('D3:1.5 Eb3:.5 F#3:1 Eb3:1 | D3:4 | D3:1.5 Eb3:.5 F#3:1 G3:1 | A3:2 Bb3:2 | A3:1.5 G3:.5 F#3:1 Eb3:1 | D3:3 C3:1 | Bb2:1.5 C3:.5 D3:1 G3:1 | C#3:3 R:1'), 0.4, -0.1, 0.6);
        t.kanal = 'keman';
        yield* C.solo(t, 'keman', ezgi('D4:1.5 Eb4:.5 F#4:1 G4:1 | A4:2 C5:1 A4:1 | Bb4:1.5 A4:.5 G4:1 Bb4:1 | A4:1 G4:1 E4:1 C#4:1', 32), 0.3, 0.15, 0.75);
      },
      *ust(t, C) {
        const kok = perdeler(this.kok);
        t.kanal = 'vurma';
        for (let o = 0; o < 12; o++) {
          desen(t, C, o % 4 === 3 ? 'V..v..V.v.V.v.vv' : 'V.....v.....v...', o * 4, 0.25, 0.36, 0, 0.45);
          desen(t, C, 'k.kkt.kkk.kkt.kt', o * 4, 0.25, 0.085, 0.3, 0.3); yield;
        }
        t.kanal = 'yay16';                                                   // on altılık diken üstü yaylılar
        for (let o = 0; o < 12; o++) {
          const p = perdeler(this.akor[o]), a = p[0] + 12, u = p[p.length - 1] + 12;
          const d = [a, a, a + 1, a, u, a, a + 1, a];
          for (let i = 0; i < 16; i++) { nota(t, C.kisaYay(o === 7 || o === 11 ? p[i % p.length] + 12 : d[i % 8]), o * 4 + i * 0.25, i % 6 === 0 ? 0.13 : 0.075, i & 1 ? 0.3 : -0.3, 0.35); yield; }
        }
        t.kanal = 'bakir';
        for (const o of [3, 7, 10, 11]) for (const a of [0, 7]) {
          nota(t, C.bakir(kok[o] + 12 + (a && o !== 10 ? a : a ? 4 : 0), 1.9, { atak: 1.4, birak: 0.5, acik: 0.55 }), o * 4, 0.17, a ? 0.25 : -0.25, 0.5); yield;
        }
        t.kanal = 'tiz';
        for (const [m, b] of [['A5', 0], ['Bb5', 8], ['A5', 16], ['G5', 24], ['A5', 32], ['Bb5', 40]]) {
          nota(t, C.yayli(perde(m), 4.9, { atak: 1.5, birak: 0.5, titrek: 13.5, art: 0.6, vib: 3 }), b, 0.085, -0.2, 0.7); yield;
        }
        t.kanal = 'yukselen';
        nota(t, gurultu(Math.round(5 * OH), { f: (z) => 350 * Math.pow(9, z / 5), q: 1.6, g: (z) => Math.pow(z / 5, 2.2) * (z > 4.93 ? (5 - z) / 0.07 : 1), tohum: 91 }), 40, 0.14, 0, 0.35);
      }
    },

    /* KOMEDİ · La hicaz, 9/8 Roman havası (2+2+2+3). Klarnet sorar, pizzicato sinsice cevap verir. */
    komedi: {
      vurus: 0.205, uzun: 144, kaz: [0.5, 0.7],
      esas: 'A4:1 Bb4:1 C#5:1 D5:1 F5/E5:2 E5:3 | F5:1 E5:1 D5:1 C#5:1 D5:2 F5/E5:3 | A4:1 Bb4:1 C#5:1 D5:1 E5:2 A5/G5:3 | F5:1 E5:1 D5:1 C#5:1 C#5/Bb4:2 A4:3',
      armoni: ['A', 'D', 'A', 'DA', 'D', 'D', 'G', 'A', 'D', 'D', 'G', 'D', 'A', 'D', 'A', 'DA'],
      *taban(t, C) {
        t.sapma = 0.005;
        const A = { A: ['A2', 'E3', 'C#4 E4 G4'], D: ['D3', 'A2', 'D4 F4 A4'], G: ['G2', 'D3', 'D4 G4 Bb4'] };
        t.kanal = 'bas';
        for (let o = 0; o < 16; o++) {
          const h = this.armoni[o], a = A[h[0]], z = A[h[h.length - 1]], b = o * 9;
          nota(t, C.pizz(perde(a[0])), b, 0.42, -0.1, 0.25);
          nota(t, C.pizz(perde(h.length > 1 ? z[0] : a[1])), b + 4, 0.36, -0.1, 0.25);
          for (const m of perdeler(a[2])) nota(t, C.pizz(m), b + 2, 0.13, 0.25, 0.35);
          for (const m of perdeler(z[2])) { nota(t, C.pizz(m), b + 6, 0.14, 0.25, 0.35); if (o % 4 !== 3) nota(t, C.pizz(m), b + 8, 0.085, 0.25, 0.35); }
          yield;
        }
        t.kanal = 'pizz';
        for (const x of ezgi('D5:2 A4:2 F4:2 E4:1 F4:1 G4:1 | A4:2 Bb4:1 A4:1 G#4:2 A4:3 | G4:2 Bb4:2 D5:2 C#5:1 D5:1 E5:1 | F5:2 E5:2 D5:2 A4:3', 72)) {
          nota(t, C.pizz(x.m), x.b, 0.44, 0.05, 0.4); nota(t, C.pizz(x.m - 12), x.b, 0.22, -0.2, 0.35); yield;
        }
        t.kanal = 'klarnet';
        const e = this.esas + ' | D5:2 F5:2 A5:2 G5:1 F5:1 E5:1 | F5:1 E5:1 E5/D5:2 D5:2 A4:3 | G5:1 F5:1 E5:1 D5:1 E5:2 G5/F5:3 | E5:2 C#5:2 Bb4:2 A4:3';
        yield* C.solo(t, 'klarnet', ezgi(e), 0.25, 0.1, 0.45, 0.86);
        yield* C.solo(t, 'klarnet', ezgi('R:6 E5:1 F5:1 E5:1 | R:9 | R:6 A4:.6 C#5:.4 E5:.4 G5:.4 A5:1.2', 81), 0.2, 0.15, 0.5, 0.95);
        yield* C.solo(t, 'klarnet', ezgi(this.esas.replace('C#5/Bb4:2 A4:3', 'Bb4:2 A4:1 R:2'), 108), 0.25, 0.1, 0.45, 0.86);
        t.kanal = 'darbuka';
        for (let o = 0; o < 16; o++) { desen(t, C, o % 4 === 3 ? 'D.T.D.T.D' : 'D.t.D.T.t', o * 9, 1, 0.2, 0, 0.25); yield; }
      },
      *ust(t, C) {
        t.sapma = 0.005;
        t.kanal = 'darbuka';
        for (let o = 0; o < 16; o++) {
          desen(t, C, o % 4 === 3 ? 'D.kkT.k.D.kkT.TkTk' : o % 2 ? 'D.kkT.k.D.kkT.k.tk' : 'D.k.T.kkD.k.T.k.t.', o * 9, 0.5, 0.36, 0.05, 0.3);
          desen(t, C, '..z...z.....z...z.', o * 9, 0.5, 0.075, -0.35, 0.3); yield;
        }
        t.kanal = 'tuba';
        const kok = { A: 'A2', D: 'D3', G: 'G2' };
        for (let o = 0; o < 16; o++) {
          const h = this.armoni[o];
          nota(t, C.bakir(perde(kok[h[0]]), 0.22, { atak: 0.03, birak: 0.12, acik: 0.35 }), o * 9, 0.3, -0.15, 0.25);
          nota(t, C.bakir(perde(kok[h[h.length - 1]]) + (h.length > 1 ? 0 : h === 'D' ? -5 : 7), 0.2, { atak: 0.03, birak: 0.12, acik: 0.35 }), o * 9 + 4, 0.24, -0.15, 0.25); yield;
        }
        t.kanal = 'pizz';
        const e = ezgi(this.esas + ' | D5:2 F5:2 A5:2 G5:1 F5:1 E5:1 | F5:1 E5:1 D5:2 D5:2 A4:3 | G5:1 F5:1 E5:1 D5:1 E5:2 F5:3 | E5:2 C#5:2 Bb4:2 A4:3').concat(ezgi(this.esas, 108));
        for (const x of e) { nota(t, C.pizz(x.m), x.b, 0.24, -0.3, 0.35); yield; }
        t.kanal = 'yayli';
        for (let o = 8; o < 12; o++) for (const m of perdeler({ D: 'D4 F4', G: 'D4 G4' }[this.armoni[o]])) for (const b of [0, 4, 7]) nota(t, C.kisaYay(m), o * 9 + b, 0.15, 0.3, 0.35);
      }
    },

    /* GİZEM · Mi hicaz, 58 vuruş. Müzik kutusu Si Do Sol♯ sorar, son ölçüde ney uzaktan yineler. */
    gizem: {
      vurus: 60 / 58, uzun: 32, kaz: [0.38, 0.38], esnek: 0.06,
      *taban(t, C) {
        t.kanal = 'dem';
        const D = ['E2 B2 E3', 'E2 B2 E3', 'E2 C3 A3', 'E2 B2 G#3', 'E2 C3 F3', 'E2 C3 A3', 'E2 C3 F3', 'E2 B2 E3'];
        for (let o = 0; o < 8; o++) { nota(t, C.yayli(perdeler(D[o]), 4.3, { atak: 1.4, birak: 1.6, vib: 5 }), o * 4, 0.125, 0, 0.4); yield; }
        t.kanal = 'can';
        for (const x of ezgi('B5:1 C6:1 G#5:2 | A5:1.5 F5:.5 E5:2 | B5:1 C6:1 E6:2 | D6:1 C6:1 B5:2 | C6:1 B5:1 G#5:1 F5:1 | A5:3 G#5:1 | F5:1.5 G#5:.5 E5:2')) {
          nota(t, C.can(x.m), x.b, 0.27, 0.15, 1.1); yield;
          if (x.s >= 2) nota(t, C.can(x.m - 12), x.b + 1.02, 0.09, -0.4, 1.2);
        }
        nota(t, C.can(perde('E4')), 28, 0.2, -0.1, 1);
        t.kanal = 'ney';
        yield* C.solo(t, 'ney', ezgi('B4:1 C5:1 G#4:1.8', 28), 0.17, -0.4, 1.5);
        t.kanal = 'soluk';                                                    // odanın havası
        for (let o = 0; o < 4; o++) { nota(t, gurultu(Math.round(8 * OH), { f: (z) => 520 + 260 * Math.sin(z * 0.8 + o), q: 2.2, g: (z) => Math.pow(Math.sin(z / 8 * Math.PI), 2), tohum: 101 + o }), o * 8, 0.045, o & 1 ? 0.5 : -0.5, 0.5); yield; }
      },
      *ust(t, C) {
        t.kanal = 'vurma';
        for (let o = 0; o < 8; o++) { desen(t, C, o % 4 === 3 ? 'B..b..bb' : 'B..b....', o * 4, 0.5, 0.34, 0, 0.7); yield; }
        t.kanal = 'cam';                                                      // çok ince, buz gibi yaylı
        for (const [m, b] of [['B5', 0], ['C6', 8], ['B5', 16], ['A5', 20], ['C6', 24], ['B5', 28]]) {
          nota(t, C.yayli(perde(m), b === 0 || b === 8 ? 8 : 4, { atak: 1.8, birak: 1.2, titrek: 9, vib: 3, kabar: 0.4 }), b, 0.065, 0.35, 1); yield;
        }
        t.kanal = 'cello';
        yield* C.solo(t, 'cello', ezgi('E3:3 F3:1 | E3:4 | A3:3 G#3:1 | F3:1 G#3:1 E3:2 | F3:3 E3:1 | C3:2 D3:1 F3:1 | A2:2 G#2:2 | E3:4'), 0.3, -0.2, 0.8);
        t.kanal = 'nabiz';
        for (let i = 0; i < 32; i++) { nota(t, C.nabiz(perde('E2')), i, i % 4 ? 0.16 : 0.26, 0, 0.3); nota(t, C.nabiz(perde('E3')), i + 0.5, 0.07, 0.2, 0.5); yield; }
        t.kanal = 'ters';                                                     // ters çan: motif gelmeden içeri çeker
        for (const b of [7, 15, 23, 31]) {
          const x = C.can(perde(b === 15 ? 'E5' : 'B4')).slice(0, Math.round(1.6 * OH)).reverse();
          koy(t, ucYumusat(x, 0.3, 0.03), an(t, b + 1) - 1.6, 0.2, b & 8 ? -0.4 : 0.4, 0.8); yield;
        }
      }
    },

    /* AKSİYON · Re hicaz, 128 vuruş. On altılık yaylı ısrarı, davul, bağlama ile bakırın omuz omuza ezgisi. */
    aksiyon: {
      vurus: 60 / 128, uzun: 64, kaz: [0.39, 0.52],
      dizi: ['D', 'D', 'Eb', 'D', 'G', 'G', 'A', 'A', 'D', 'D', 'Eb', 'C', 'G', 'A', 'D', 'D'],
      uc: { D: 'D4 Eb4 F#4', Eb: 'Eb4 F4 G4', G: 'G4 A4 Bb4', A: 'A3 Bb3 C#4', C: 'C4 D4 Eb4' },
      esas: 'D4:3 D4:1 Eb4:2 F#4:2 | G4:3 F#4:1 Eb4:2 D4:2 | G4:3 G4:1 A4:2 Bb4:2 | A4:6 R:2 | Bb4:3 A4:1 G4:2 Bb4:2 | D5:4 C5:2 Bb4:2 | A4:3 Bb4:1 A4:2 G4:2 | A4:2 C#5:2 E5:4',
      doruk: 'D5:3 D5:1 Eb5:2 F#5:2 | G5:3 F#5:1 Eb5:2 D5:2 | G5:3 A5:1 Bb5:2 G5:2 | G5:2 F5:2 Eb5:2 C5:2 | D5:3 Bb4:1 G4:2 Bb4:2 | C#5:3 Bb4:1 A4:2 C#5:2 | D5:6 A4:2 | D5:4 R:4',
      *taban(t, C) {
        t.sapma = 0.004;
        t.kanal = 'israr';
        for (let o = 0; o < 16; o++) {
          const p = perdeler(this.uc[this.dizi[o]]), d = [0, 0, 1, 0, 2, 0, 1, 0];
          for (let i = 0; i < 16; i++) { nota(t, C.kisaYay(p[d[i % 8]] - (i % 8 ? 0 : 12)), o * 4 + i * 0.25, i % 4 === 0 ? 0.24 : 0.15, i & 1 ? 0.35 : -0.35, 0.25); yield; }
        }
        t.kanal = 'bas';
        const kok = { D: 'D2', Eb: 'Eb2', G: 'G2', A: 'A2', C: 'C3' };
        for (let o = 0; o < 16; o++) for (let i = 0; i < 8; i++) { nota(t, C.nabiz(perde(kok[this.dizi[o]]) + (i === 3 || i === 6 ? 12 : 0)), o * 4 + i * 0.5, i % 3 === 0 ? 0.52 : 0.36, 0, 0.1); yield; }
        t.kanal = 'davul';
        for (let o = 0; o < 16; o++) {
          desen(t, C, o === 15 ? 'V.....v.V.v.V.vv' : 'V.....v...V.....', o * 4, 0.25, 0.42, 0, 0.25);
          desen(t, C, '....T..k..k.T...', o * 4, 0.25, 0.26, 0.15, 0.3); yield;
        }
        t.kanal = 'baglama';
        for (const x of ezgi(this.esas, 0, 0.5).concat(ezgi(this.doruk, 32, 0.5))) {
          // uzun notada tezene taraması
          const adet = x.s >= 1.5 ? Math.round(x.s / 0.25) : 1;
          for (let i = 0; i < adet; i++) nota(t, C.baglama(x.m), x.b + i * 0.25, i ? (i & 1 ? 0.16 : 0.22) : 0.42, 0.12, 0.4, adet > 1 ? 0.32 : x.s + 0.1, 0.06);
          yield;
        }
        t.kanal = 'bakir';
        for (const x of ezgi(this.esas, 0, 0.5)) { nota(t, C.bakir(x.m - 12, Math.round(x.s * t.vurus * 85) / 100, { atak: 0.05, birak: 0.12, acik: 0.6 }), x.b, 0.17, -0.2, 0.4); yield; }
        t.kanal = 'keman';
        yield* C.solo(t, 'keman', ezgi(this.doruk, 32, 0.5), 0.19, -0.15, 0.6, 0.95);
      },
      *ust(t, C) {
        t.sapma = 0.004;
        t.kanal = 'davul';
        for (let o = 0; o < 16; o++) {
          desen(t, C, o % 4 === 3 ? 'V..V..V.v.vvV.vv' : 'V..v..V..v..V.v.', o * 4, 0.25, 0.42, -0.05, 0.35);
          desen(t, C, o % 4 === 3 ? 'D.kkT.kkD.TkTkTk' : 'D.kkT.kkD.k.T.kk', o * 4, 0.25, 0.26, 0.3, 0.3);
          desen(t, C, 'S.s.S.s.S.s.S.s.', o * 4, 0.25, 0.06, -0.4, 0.2); yield;
        }
        t.kanal = 'bakir';
        const ak = { D: 'D3 A3 D4', Eb: 'Eb3 Bb3 Eb4', G: 'G2 D3 Bb3', A: 'A2 E3 C#4', C: 'C3 G3 Eb4' };
        for (let o = 0; o < 16; o++) for (const m of perdeler(ak[this.dizi[o]])) {
          nota(t, C.bakir(m, 0.36, { atak: 0.03, birak: 0.25, acik: 0.85 }), o * 4, 0.13, (m - 54) / 24, 0.4);
          nota(t, C.bakir(m, 0.16, { atak: 0.03, birak: 0.14, acik: 0.8 }), o * 4 + 1.5, 0.1, (m - 54) / 24, 0.4); yield;
        }
        t.kanal = 'keman';
        yield* C.solo(t, 'keman', ezgi(this.esas, 0, 0.5).map((x) => ({ m: x.m + 12, b: x.b, s: x.s })), 0.15, -0.3, 0.7, 0.95);
        yield* C.solo(t, 'keman', ezgi(this.doruk, 32, 0.5).map((x) => ({ m: x.m > 80 ? x.m : x.m + 12, b: x.b, s: x.s })), 0.12, 0.3, 0.7, 0.95);
        t.kanal = 'zil';
        nota(t, C.vur('zil'), 0, 0.12, 0.2, 0.5); nota(t, C.vur('zil'), 32, 0.14, -0.2, 0.5);
      }
    }
  };

  /* ------------------------------------------------------------------ */
  /* Efektler: {sure, tepe, yap(t, C)}   tepe: ana karışımdaki hedef genlik  */
  /* ------------------------------------------------------------------ */

  // Marka ezgisi: La Si♭ Do♯ Mi Re
  const KANCA = perdeler('A4 Bb4 C#5 E5 D5');

  const EFEKTLER = {
    carpma: { sure: 2.9, tepe: 0.8, *yap(t, C) {
      koy(t, C.timpani(perde('D2')), 0, 0.8, 0, 0.5); koy(t, C.vur('davul'), 0, 0.75, 0, 0.4);
      for (const m of perdeler('D2 A2 D3 F3')) koy(t, C.bakir(m, 0.42, { atak: 0.02, birak: 0.75, acik: 1 }), 0.004, 0.3, (m - 45) / 30, 0.55);
      yield;
      for (const m of perdeler('D4 A4 C#5 F5')) {
        koy(t, C.yayli(m, 0.2, { atak: 0.008, birak: 0.35, tini: 'yayAcik', vib: 0 }), 0, 0.3, (m - 70) / 14, 0.7);
        koy(t, C.yayli(m, 1.1, { atak: 0.1, birak: 1.1, titrek: 13, vib: 4 }), 0.12, 0.11, (m - 70) / 14, 0.7);
        yield;
      }
      koy(t, C.vur('zil'), 0, 0.22, 0.1, 0.4);
    } },
    vurus2: { sure: 3.4, tepe: 0.8, *yap(t, C) {                                // dan dan daaan
      const vurus = function* (z, ps, g, u) {
        koy(t, C.timpani(ps[0] + (ps[0] < 36 ? 12 : 0)), z, 0.7 * g, 0, 0.45); koy(t, C.vur('davul'), z, 0.55 * g, 0, 0.35);
        for (let i = 0; i < ps.length; i++) {
          const m = ps[i], uz = u > 0.5;
          koy(t, i < 3 ? C.bakir(m, u, { atak: 0.025, birak: uz ? 0.9 : 0.12, acik: 1 }) : C.yayli(m, u, { atak: 0.01, birak: uz ? 0.9 : 0.12, tini: 'yayAcik', titrek: uz ? 13 : 0 }), z, (i < 3 ? 0.3 : 0.24) * g, (i - 2) * 0.22, 0.5);
          yield;
        }
      };
      yield* vurus(0, perdeler('D2 A2 D3 F4 A4'), 0.72, 0.13);
      yield* vurus(0.3, perdeler('D2 A2 D3 F4 A4'), 0.78, 0.13);
      yield* vurus(0.66, perdeler('G#2 D3 G#3 B4 D5 F5'), 1, 1.15);
      koy(t, C.vur('zil'), 0.66, 0.2, 0, 0.4);
    } },
    flas: { sure: 1.1, tepe: 0.4, *yap(t, C) {
      koy(t, C.vur('tik', 0), 0, 0.5, 0, 0.3); koy(t, C.vur('tik', 1), 0.045, 0.35, 0, 0.3);
      koy(t, gurultu(Math.round(0.6 * OH), { f: (z) => 1400 + 4200 * Math.exp(-z / 0.13), q: 0.7, g: (z) => Math.min(1, z / 0.01) * Math.exp(-z / 0.13), tohum: 5 }), 0.01, 0.6, -0.2, 0.35);
      const y = new Float32Array(Math.round(0.8 * OH));                         // şarj olan flaşın ince ıslığı
      let p = 0;
      for (let i = 0; i < y.length; i++) { const z = i / OH; p += TAU * (2400 + 2300 * z) / OH; y[i] = Math.sin(p) * Math.min(1, z / 0.1) * Math.exp(-z / 0.2); }
      koy(t, y, 0.08, 0.09, 0.3, 0.6);
    } },
    sarsinti: { sure: 2, tepe: 0.7, *yap(t) {
      const n = Math.round(1.8 * OH), zarf = (z) => Math.min(1, z / 0.06) * Math.exp(-Math.max(0, z - 0.25) / 0.5) * (0.65 + 0.35 * Math.sin(z * 61) * Math.sin(z * 23));
      koy(t, gurultu(n, { tur: 'alcak', f: (z) => 260 - 90 * z, q: 1.2, g: (z) => 1.9 * zarf(z), tohum: 3 }), 0, 0.8, -0.4, 0.25);
      koy(t, gurultu(n, { tur: 'alcak', f: (z) => 240 - 80 * z, q: 1.2, g: (z) => 1.9 * zarf(z), tohum: 4 }), 0, 0.8, 0.4, 0.25);
      const y = new Float32Array(n);
      for (let i = 0; i < n; i++) { const z = i / OH; y[i] = Math.sin(TAU * 58 * z + 3 * Math.sin(TAU * 7 * z)) * zarf(z); }
      koy(t, doygun(y, 2), 0, 0.45, 0, 0.1);
      koy(t, gurultu(n, { f: 330, q: 0.9, g: (z) => 1.5 * zarf(z), tohum: 6 }), 0, 0.5, 0, 0.3);
      const r = zar(17);                                                       // dökülen kırıntı, telefon hoparlöründe de duyulsun
      for (let i = 0; i < 16; i++) { const k = new Float32Array(2600), f = 380 + r() * 900; kip(k, f, 1, 0.05, 0, 0); kip(k, f * 1.63, 0.5, 0.03, 0, 1); koy(t, k, 0.08 + Math.pow(r(), 1.3) * 1.2, 0.1 * r() + 0.03, r() * 1.4 - 0.7, 0.4); }
    } },
    kalp: { sure: 1.9, tepe: 0.65, *yap(t) {
      const vurus = (f0, f1, s, g, z) => {
        const n = Math.round(0.4 * OH), y = new Float32Array(n); let p = 0;
        for (let i = 0; i < n; i++) { const q = i / OH; p += TAU * (f1 + (f0 - f1) * Math.exp(-q / 0.035)) / OH; y[i] = Math.sin(p) * Math.min(1, q / 0.006) * Math.exp(-q / s); }
        doygun(y, 3.4);
        kip(y, f0 * 1.55, 0.7, 0.13, 0, 0); kip(y, f0 * 2.4, 0.45, 0.09, 0, 0);   // göğüs tınısı: küçük hoparlörde de duyulsun
        ekle(y, gurultu(3000, { tur: 'alcak', f: 480, g: (q) => 0.5 * Math.min(1, q / 0.004) * Math.exp(-q / 0.02), tohum: 9 }), 0);
        koy(t, ucYumusat(y, 0, 0.05), z, g, 0, 0.18);
      };
      for (const z of [0, 0.86]) { vurus(170, 76, 0.075, 0.9, z); vurus(195, 92, 0.055, 0.62, z + 0.27); }
    } },
    karart: { sure: 2.3, tepe: 0.5, *yap(t, C) {                                // ters kabarma, sonra boşluk
      const s = 1.7, n = Math.round(s * OH);
      const yuksel = (z) => Math.pow(z / s, 3) * (z > s - 0.02 ? Math.max(0, (s - z) / 0.02) : 1);
      koy(t, gurultu(n, { f: (z) => 500 + 3200 * Math.pow(z / s, 2), q: 0.6, g: yuksel, tohum: 21 }), 0, 0.35, -0.3, 0.12);
      koy(t, gurultu(n, { f: (z) => 480 + 3000 * Math.pow(z / s, 2), q: 0.6, g: yuksel, tohum: 22 }), 0, 0.35, 0.3, 0.12);
      for (const m of perdeler('D3 A3 D4 F4')) {
        const y = C.yayli(m, s - 0.03, { atak: 0.3, birak: 0.03, art: 1 });
        koy(t, y, 0, 0.32, (m - 58) / 20, 0.18); yield;
      }
    } },
    gecis: { sure: 0.85, tepe: 0.2, *yap(t) {
      const zarf = (z) => Math.pow(Math.sin(Math.min(1, z / 0.55) * Math.PI), 1.6);
      for (const k of [-1, 1]) koy(t, gurultu(Math.round(0.56 * OH), { f: (z) => 420 + 1900 * Math.sin(Math.min(1, (z + (k > 0 ? 0.04 : 0)) / 0.55) * Math.PI), q: 0.9, g: zarf, tohum: 30 + k }), 0, 0.6, k * 0.55, 0.25);
    } },
    mesaj: { sure: 1.3, tepe: 0.38, *yap(t) {                                  // cam gibi, iki kısa nota
      [['A5', 0], ['E6', 0.105]].forEach(([ad, z]) => {
        const f = hz(perde(ad)), y = new Float32Array(Math.round(0.8 * OH));
        kip(y, f, 1, 0.75); kip(y, f * 2.01, 0.25, 0.3, 0, 1); kip(y, f * 3.95, 0.12, 0.08, 0, 2);
        koy(t, ucYumusat(y, 0.001, 0.2), z, 0.5, 0.1, 0.25);
      });
    } },
    titresim: { sure: 1.15, tepe: 0.36, *yap(t) {
      for (const z0 of [0, 0.52]) {
        const n = Math.round(0.36 * OH), y = new Float32Array(n), r = zar(5); let p = 0, a = 0;
        for (let i = 0; i < n; i++) {
          const z = i / OH; p += TAU * (168 + 6 * Math.sin(z * 40) - 60 * Math.exp(-z / 0.02)) / OH;
          a += (r() * 2 - 1 - a) * 0.4;
          const s = Math.sin(p);
          y[i] = (Math.tanh(s * 2.6) * 0.5 + Math.sin(p * 2) * 0.25 + (s > 0.6 ? a * 0.55 : 0)) * Math.min(1, z / 0.02) * Math.min(1, (0.36 - z) / 0.04);   // masa üstünde takırdama
        }
        koy(t, suz(y, 'yuksek', 130), z0, 0.6, 0, 0.1);
      }
    } },
    kagit: { sure: 0.95, tepe: 0.3, *yap(t) {
      const r = zar(29);
      koy(t, gurultu(Math.round(0.5 * OH), { f: (z) => 1800 + 1700 * Math.sin(z * 9), q: 0.8, g: (z) => 0.35 * Math.pow(Math.sin(Math.min(1, z / 0.5) * Math.PI), 1.5) * (0.6 + 0.4 * Math.sin(z * 55)), tohum: 40 }), 0, 0.6, -0.1, 0.12);
      for (let i = 0; i < 22; i++) {
        const z = Math.pow(r(), 0.8) * 0.62, s = 0.004 + r() * 0.012;
        koy(t, gurultu(900, { f: 1500 + r() * 3000, q: 1, g: (q) => Math.exp(-q / s), tohum: 50 + i }), z, 0.12 + 0.3 * r() * r(), r() * 0.8 - 0.4, 0.15);
      }
    } },
    kapi: { sure: 1.6, tepe: 0.6, *yap(t) {
      [0, 0.24, 0.5].forEach((z, k) => {
        const y = new Float32Array(Math.round(0.35 * OH)), d = 1 + k * 0.012;
        [[128, 0.8, 0.16], [203, 0.9, 0.13], [331, 0.6, 0.1], [520, 0.45, 0.07], [845, 0.25, 0.045], [1390, 0.14, 0.03]].forEach((p, i) => kip(y, p[0] * d, p[1], p[2], 0, i * 0.8));
        ekle(y, gurultu(700, { f: 1300, q: 0.7, g: (q) => 0.9 * Math.exp(-q / 0.0035), tohum: 60 + k }), 0);
        koy(t, y, z, 0.42 * [0.9, 0.85, 1][k], 0.05, 0.3);
      });
    } },
    cizik: { sure: 1.05, tepe: 0.3, *yap(t) {                                  // plak çiziği: el ileri, geri, çek
      const n = Math.round(0.72 * OH), y = new Float32Array(n), a = gurultu(OH, { f: 1500, q: 0.6, tohum: 70 });
      const T = tablo(120, 40, (k, f) => (1 / Math.sqrt(k)) * kesim(f, 3200));
      let p = 4000, q = 0;
      for (let i = 0; i < n; i++) {
        const z = i / OH;
        const h = z < 0.14 ? 2.4 * Math.sin(z / 0.14 * Math.PI) : z < 0.3 ? -2.8 * Math.sin((z - 0.14) / 0.16 * Math.PI) : 3.4 * Math.exp(-(z - 0.3) / 0.13) * Math.min(1, (z - 0.3) / 0.03);
        p += h; q += h * 120 * T_BOY / OH * 1.7; if (p < 0) p += OH - 2; if (p >= OH - 1) p -= OH - 2;
        q = ((q % T_BOY) + T_BOY) % T_BOY;
        const j = p | 0, b = q | 0;
        y[i] = (a[j] + (a[j + 1] - a[j]) * (p - j) + 0.55 * T[b]) * Math.min(1, Math.abs(h) * 0.7);
      }
      koy(t, suz(ucYumusat(y, 0.002, 0.06), 'yuksek', 300), 0, 0.6, 0, 0.18);
    } },
    pirilti: { sure: 2.2, tepe: 0.24, *yap(t) {
      const r = zar(83), D = perdeler('A6 D7 E7 F#7 A7 D8');
      for (let i = 0; i < 15; i++) {
        const y = new Float32Array(Math.round(0.9 * OH)), f = hz(D[Math.min(5, (i * 0.38 + r() * 1.4) | 0)]);
        kip(y, f, 1, 0.5 + r() * 0.35); kip(y, f * 1.004, 0.5, 0.5, 0, 1); kip(y, f * 0.5, 0.25, 0.3, 0, 2);
        koy(t, ucYumusat(y, 0.002, 0.1), i * 0.052 + r() * 0.03, 0.16 * (1 - i / 22), r() * 1.5 - 0.75, 0.9);
      }
    } },
    jenerik: { sure: 4.2, tepe: 0.8, *yap(t, C) {
      // Dört nota tırmanır, beşincisi kanca gibi geri kıvrılıp oturur
      const Z = [0.06, 0.25, 0.44, 0.66, 1.06];
      for (let i = 0; i < 5; i++) {
        const m = KANCA[i], g = [0.42, 0.44, 0.5, 0.6, 0.72][i];
        koy(t, C.baglama(m), Z[i], g, -0.12, 0.55, i === 4 ? 2 : 0.4, 0.1);
        koy(t, C.baglama(m - 12), Z[i] + 0.006, g * 0.5, 0.2, 0.4, i === 4 ? 2 : 0.3, 0.1);
        koy(t, C.can(m + 12), Z[i], g * 0.32, 0.25, 0.8, i === 4 ? 2.5 : 0.5, 0.3);
        yield;
      }
      for (const m of perdeler('A2 G3 C#4 E4')) { koy(t, C.yayli(m, 0.95, { atak: 0.25, birak: 0.12, art: 0.9, tini: 'yayAcik' }), 0.05, 0.2, (m - 55) / 20, 0.4); yield; }
      koy(t, C.timpani(perde('D2')), Z[4], 0.62, 0, 0.45); koy(t, C.vur('davul'), Z[4], 0.6, 0, 0.35); koy(t, C.vur('zil'), Z[4], 0.16, 0, 0.4);
      for (const m of perdeler('D2 A2 D3')) { koy(t, C.bakir(m, 0.8, { atak: 0.03, birak: 1.1, acik: 0.75 }), Z[4], 0.2, (m - 45) / 24, 0.45); yield; }
      for (const m of perdeler('D3 A3 D4 F4 A4 E5')) { koy(t, C.yayli(m, 0.95, { atak: 0.03, birak: 1.5, tini: 'yayAcik' }), Z[4], 0.17, (m - 64) / 22, 0.6); yield; }
    } },
    son: { sure: 3.1, tepe: 0.8, *yap(t, C) {
      // Kancanın ilk dört notası; Re gelmez, cevap izleyicide kalır
      const Z = [0.02, 0.2, 0.38, 0.6];
      koy(t, C.timpani(perde('A2')), 0, 0.5, 0, 0.4); koy(t, C.vur('davul'), 0, 0.5, 0, 0.3);
      for (let i = 0; i < 4; i++) {
        koy(t, C.baglama(KANCA[i]), Z[i], 0.5 + i * 0.07, -0.1, 0.45, i === 3 ? 1.3 : 0.35, 0.08);
        koy(t, C.bakir(KANCA[i] - 24, i === 3 ? 0.9 : 0.13, { atak: 0.03, birak: 0.12, acik: 0.8 }), Z[i], 0.24, 0.15, 0.35);
        yield;
      }
      for (const m of perdeler('C#4 G4 Bb4 E5 E6')) { koy(t, C.yayli(m, 1.28, { atak: 0.1, birak: 0.06, art: 0.8, titrek: 14, tini: 'yayAcik', vib: 4 }), Z[3], m > 80 ? 0.12 : 0.26, (m - 72) / 22, 0.4); yield; }
      koy(t, C.timpani(perde('A2')), 1.92, 0.75, 0, 0.6); koy(t, C.vur('davul'), 1.92, 0.8, 0, 0.6);
      for (const m of perdeler('A2 E3 Bb3')) koy(t, C.bakir(m, 0.1, { atak: 0.015, birak: 0.18, acik: 1 }), 1.92, 0.24, 0, 0.6);
    } },
    secim: { sure: 1.4, tepe: 0.38, *yap(t, C) {                                // eksik nota tamamlanır: Mi → Re
      [[KANCA[3], 0], [KANCA[4], 0.11]].forEach(([m, z], i) => {
        koy(t, C.baglama(m), z, 0.36, -0.1, 0.35, i ? 0.7 : 0.14, 0.08); koy(t, C.can(m + 12), z, 0.2, 0.1, 0.5, i ? 1 : 0.2, 0.15);
      });
      koy(t, C.vur('dum'), 0.11, 0.24, 0, 0.2);
    } },
    dokun: { sure: 0.12, tepe: 0.11, *yap(t) {
      const y = new Float32Array(Math.round(0.06 * OH));
      kip(y, 1250, 0.8, 0.035); kip(y, 2100, 0.3, 0.018, 0, 1); kip(y, 620, 0.4, 0.03, 0, 2);
      koy(t, ucYumusat(y, 0.0008, 0.01), 0, 0.5, 0, 0);
    } }
  };

  /* ------------------------------------------------------------------ */
  /* Ortam sesleri: {sure, kaz, yap(L, R, ...)} dikişsiz döngü             */
  /* ------------------------------------------------------------------ */

  // Gürültü döngüsü: fazladan üretilen kuyruk başa eşit güçle karıştırılır
  function donguGurultu(n, o) {
    const x = Math.round(0.6 * OH), y = gurultu(n + x, o), c = y.slice(0, n);
    for (let i = 0; i < x; i++) { const a = i / x * Math.PI / 2; c[i] = y[i] * Math.sin(a) + y[n + i] * Math.cos(a); }
    return c;
  }
  // Döngüye tam oturan sinüs demeti (frekans döngü boyuna yuvarlanır)
  function donguTon(y, f, a, sal, salA) {
    const n = y.length, w = TAU * Math.round(f * n / OH) / n, s = TAU * (sal || 0) / n;
    for (let i = 0; i < n; i++) y[i] += a * Math.sin(w * i) * (1 + (salA || 0) * Math.sin(s * i));
  }
  function civilti(f0, f1, s, tekrar, hizi) {
    const n = Math.round(s * OH), y = new Float32Array(n); let p = 0;
    for (let i = 0; i < n; i++) {
      const z = i / n, k = (z * tekrar) % 1;
      p += TAU * (f0 + (f1 - f0) * k + (hizi || 0) * Math.sin(z * TAU * 9)) / OH;
      y[i] = Math.sin(p) * Math.pow(Math.sin(k * Math.PI), 1.4) * Math.sin(z * Math.PI);
    }
    return y;
  }
  const ORTAMLAR = {
    *deniz(t) {
      const S = t.n / OH, dalga = (z, f) => Math.pow(0.5 + 0.5 * Math.sin(TAU * (z / S * 3 + f)), 2) * 0.75 + 0.25 * (0.5 + 0.5 * Math.sin(TAU * (z / S * 5 + f * 2)));
      for (const k of [-1, 1]) {
        koy(t, donguGurultu(t.n, { tur: 'alcak', f: (z) => 330 + 420 * dalga(z % S, 0.03 * k), q: 0.7, g: (z) => 0.25 + 0.9 * dalga(z % S, 0.03 * k), tohum: 200 + k }), 0, 0.5, k * 0.7, 0); yield;
        koy(t, donguGurultu(t.n, { f: 2300, q: 0.6, g: (z) => 0.2 * Math.pow(dalga(z % S, -0.09 + 0.03 * k), 2), tohum: 210 + k }), 0, 0.5, k * 0.8, 0.2); yield;
      }
      for (const [z, f] of [[4.2, 1], [4.75, 0.97], [5.3, 0.93], [14.6, 1.12]]) koy(t, civilti(1500 * f, 1050 * f, 0.42, 1, 60), z, 0.022, 0.5, 2.5);   // uzakta martı
    },
    *yagmur(t) {
      const r = zar(300);
      for (const k of [-1, 1]) {
        koy(t, donguGurultu(t.n, { f: 1500, q: 0.45, g: 0.55, tohum: 301 + k }), 0, 0.5, k * 0.8, 0); yield;
        koy(t, donguGurultu(t.n, { tur: 'alcak', f: 260, q: 0.7, g: 0.5, tohum: 311 + k }), 0, 0.5, k * 0.5, 0); yield;
      }
      for (let i = 0; i < 260; i++) {
        const y = new Float32Array(900), f = 900 + r() * r() * 3200; kip(y, f, 1, 0.012 + r() * 0.014); kip(y, f * 1.5, 0.4, 0.01, 0, 1);
        koy(t, y, r() * t.n / OH, 0.02 + 0.13 * Math.pow(r(), 4), r() * 1.8 - 0.9, 0.15); if (i % 20 === 0) yield;
      }
    },
    *sehir(t) {
      const S = t.n / OH;
      for (const k of [-1, 1]) {
        koy(t, donguGurultu(t.n, { tur: 'alcak', f: 210, q: 0.8, g: 1.1, tohum: 400 + k }), 0, 0.5, k * 0.6, 0); yield;
        koy(t, donguGurultu(t.n, { f: 620, q: 0.7, g: (z) => 0.12 + 0.2 * Math.pow(0.5 + 0.5 * Math.sin(TAU * (z / S * 2 + 0.25 * k)), 4), tohum: 410 + k }), 0, 0.5, k * 0.8, 0.2); yield;
      }
      for (const [z, f, g] of [[3.1, 392, 0.02], [3.42, 392, 0.02], [11.4, 330, 0.013]]) {   // uzak korna
        const y = new Float32Array(Math.round(0.26 * OH)); donguTon(y, f, 0.6); donguTon(y, f * 1.26, 0.5); donguTon(y, f * 2, 0.2);
        koy(t, ucYumusat(y, 0.03, 0.08), z, g, -0.5, 2.5);
      }
    },
    *hastane(t) {
      const u = new Float32Array(t.n); donguTon(u, 100, 0.5); donguTon(u, 200, 0.28, 3, 0.2); donguTon(u, 300, 0.12); donguTon(u, 400, 0.06, 5, 0.3);
      koy(t, u, 0, 0.09, 0, 0); yield;
      for (const k of [-1, 1]) { koy(t, donguGurultu(t.n, { f: 480, q: 0.5, g: 0.35, tohum: 500 + k }), 0, 0.5, k * 0.7, 0); yield; }
      for (let i = 0; i < 12; i++) {                                           // nabız monitörü, koridorun ucunda
        const y = new Float32Array(Math.round(0.11 * OH)); donguTon(y, 988, 0.8); donguTon(y, 1976, 0.12);
        koy(t, ucYumusat(y, 0.006, 0.02), 0.4 + i * t.n / OH / 12, 0.03, 0.45, 1.6);
      }
    },
    *metro(t) {
      const S = t.n / OH;
      for (const k of [-1, 1]) {
        koy(t, donguGurultu(t.n, { tur: 'alcak', f: (z) => 190 + 90 * Math.sin(TAU * z / S), q: 1.1, g: (z) => 1 + 0.35 * Math.sin(TAU * z / S), tohum: 600 + k }), 0, 0.55, k * 0.6, 0); yield;
        koy(t, donguGurultu(t.n, { f: 780, q: 0.8, g: (z) => 0.2 + 0.1 * Math.sin(TAU * (z / S * 2)), tohum: 610 + k }), 0, 0.5, k * 0.8, 0.4); yield;
      }
      const u = new Float32Array(t.n); donguTon(u, 118, 0.5, 2, 0.4); donguTon(u, 236, 0.3, 3, 0.4); donguTon(u, 589, 0.05, 2, 0.8); koy(t, u, 0, 0.09, 0, 0.3); yield;
      for (let i = 0; i < 8; i++) for (const d of [0, 0.16]) {                  // ray eki: tak-tak
        const y = new Float32Array(3600); kip(y, 176, 1, 0.09); kip(y, 412, 0.5, 0.05, 0, 1); kip(y, 905, 0.2, 0.03, 0, 2);
        koy(t, y, 0.5 + i * S / 8 + d, 0.05, 0.1, 0.9);
      }
    },
    *kus(t) {
      const r = zar(700);
      for (const k of [-1, 1]) { koy(t, donguGurultu(t.n, { f: 700, q: 0.4, g: 0.12, tohum: 701 + k }), 0, 0.5, k * 0.7, 0); yield; }
      const S = t.n / OH;
      for (let i = 0; i < 13; i++) {
        const z = (i + r() * 0.7) * S / 13, f = 2300 + r() * 1700, p = r() * 1.6 - 0.8, g = 0.035 + r() * 0.05, tur = i % 3;
        if (tur === 0) for (let j = 0; j < 3 + (r() * 3 | 0); j++) koy(t, civilti(f * 1.15, f * 0.85, 0.09, 1), z + j * 0.14, g, p, 1.2);
        else if (tur === 1) koy(t, civilti(f * 0.9, f * 1.12, 0.5, 6), z, g * 0.8, p, 1.2);
        else { koy(t, civilti(f * 0.8, f, 0.16, 1), z, g, p, 1.2); koy(t, civilti(f * 0.95, f * 0.7, 0.24, 1), z + 0.2, g, p, 1.2); }
        yield;
      }
    },
    *gece(t) {
      const S = t.n / OH;
      for (const k of [-1, 1]) { koy(t, donguGurultu(t.n, { tur: 'alcak', f: (z) => 330 + 120 * Math.sin(TAU * z / S), q: 0.6, g: (z) => 0.3 + 0.12 * Math.sin(TAU * (z / S + k * 0.2)), tohum: 800 + k }), 0, 0.5, k * 0.7, 0); yield; }
      // cırcır böcekleri: iki yanda, biraz farklı hızda, döngüye tam sığan sayıda
      for (const [f, adet, g, p] of [[3900, 17, 0.02, -0.7], [4350, 21, 0.013, 0.75]]) for (let i = 0; i < adet; i++) { koy(t, civilti(f, f * 1.01, 0.3, 8), i * S / adet, g, p, 0.5); if (i % 4 === 0) yield; }
      for (let i = 0; i < 5; i++) koy(t, civilti(1270, 1215, 0.24, 1), 1.3 + i * S / 5, 0.03, 0.35, 2);   // ishak kuşu
    },
    *ates(t) {
      const r = zar(900), S = t.n / OH;
      for (const k of [-1, 1]) { koy(t, donguGurultu(t.n, { tur: 'alcak', f: 380, q: 0.6, g: (z) => 0.5 + 0.16 * Math.sin(TAU * (z / S * 7 + k * 0.1)) + 0.12 * Math.sin(TAU * z / S * 11), tohum: 901 + k }), 0, 0.5, k * 0.6, 0); yield; }
      for (let i = 0; i < 150; i++) {
        const s = 0.0012 + r() * 0.006;
        koy(t, gurultu(700, { f: 700 + r() * 2600, q: 1.4, g: (q) => Math.exp(-q / s), tohum: 910 + i }), r() * S, 0.05 + 0.5 * Math.pow(r(), 5), r() * 1.2 - 0.6, 0.12); if (i % 15 === 0) yield;
      }
    },
    *araba(t) {
      const u = new Float32Array(t.n); [[56, 0.35], [84, 0.6], [112, 0.55], [168, 0.4], [224, 0.22], [336, 0.1]].forEach((p, i) => donguTon(u, p[0], p[1], 2 + i, 0.15));
      koy(t, u, 0, 0.14, 0, 0); yield;
      const S = t.n / OH;
      for (const k of [-1, 1]) {
        koy(t, donguGurultu(t.n, { tur: 'alcak', f: 420, q: 0.6, g: (z) => 0.8 + 0.12 * Math.sin(TAU * (z / S * 3 + k * 0.1)), tohum: 950 + k }), 0, 0.5, k * 0.6, 0); yield;
        koy(t, donguGurultu(t.n, { f: 1100, q: 0.5, g: 0.07, tohum: 960 + k }), 0, 0.5, k * 0.8, 0); yield;
      }
    }
  };
  // [süre, kazanç]
  const ORTAM_AYAR = { deniz: [20, 0.24], yagmur: [10, 0.1], sehir: [16, 0.27], hastane: [14.4, 0.25], metro: [14, 0.2], kus: [16, 0.4], gece: [16, 0.72], ates: [12, 0.52], araba: [12, 0.18] };

  /* ------------------------------------------------------------------ */
  /* Yankı ve tampona dökme                                               */
  /* ------------------------------------------------------------------ */

  const YANKI_BOY = 2, YH = OH / 2, ETIKET = 44100;
  let yankiVeri = null;
  function yankiKur() {          // üretilmiş oda: ilk yansımalar + tizi gittikçe kapanan kuyruk
    if (yankiVeri) return yankiVeri;
    const n = Math.round(YANKI_BOY * YH), cift = [];
    for (let k = 0; k < 2; k++) {
      const y = new Float32Array(n), r = zar(1234 + k * 99);
      let s = 777 + k * 5555, a = 0, b = 0, hp = 0, e = 0;
      const on = Math.round((0.017 + k * 0.003) * YH);
      for (let i = on; i < n; i++) {
        const z = (i - on) / YH;
        s = (Math.imul(s, 1664525) + 1013904223) | 0;
        const c = 0.26 + 0.6 * Math.exp(-z / 0.35);
        a += (s * 4.6566e-10 - a) * c; b += (a - b) * c; hp += (b - hp) * 0.075;
        y[i] = (b - hp) * Math.exp(-z * 6.9 / 2.1) * Math.min(1, z / 0.012 + 0.25) / Math.sqrt(c);
      }
      for (let i = 0; i < 7; i++) y[on + Math.round((0.004 + r() * 0.055) * YH)] += (r() > 0.5 ? 1 : -1) * 0.7 * (1 - i / 9);
      ucYumusat(y, 0, 0.6);
      for (let i = 0; i < n; i++) e += y[i] * y[i];
      e = 1 / Math.sqrt(e);
      for (let i = 0; i < n; i++) y[i] *= e;
      cift.push(y);
    }
    return (yankiVeri = cift);
  }

  // Yarım bant süzgeç: hızı ikiye bölmek ve geri katlamak için (tek katsayılar; çift olanlar sıfır)
  const YB = [1, 3, 5, 7].map((k) => Math.sin(Math.PI * k / 2) / (Math.PI * k) * (0.54 + 0.46 * Math.cos(Math.PI * k / 8)));
  (function () { const t = 2 * (YB[0] + YB[1] + YB[2] + YB[3]); for (let i = 0; i < 4; i++) YB[i] *= 0.5 / t; })();
  function yarila(x, don) {
    const n = x.length, m = n >> 1, y = new Float32Array(m), a = YB[0], b = YB[1], c = YB[2], d = YB[3];
    const al = (i) => (don ? x[((i % n) + n) % n] : i < 0 || i >= n ? 0 : x[i]);
    for (let i = 0; i < m; i++) {
      const j = 2 * i;
      y[i] = j < 7 || j > n - 8
        ? 0.5 * x[j] + a * (al(j - 1) + al(j + 1)) + b * (al(j - 3) + al(j + 3)) + c * (al(j - 5) + al(j + 5)) + d * (al(j - 7) + al(j + 7))
        : 0.5 * x[j] + a * (x[j - 1] + x[j + 1]) + b * (x[j - 3] + x[j + 3]) + c * (x[j - 5] + x[j + 5]) + d * (x[j - 7] + x[j + 7]);
    }
    return y;
  }
  function katlaEkle(h, y, don) {                                              // y'yi iki kat hıza çıkarıp h'ye ekler
    const m = y.length, a = 2 * YB[0], b = 2 * YB[1], c = 2 * YB[2], d = 2 * YB[3];
    const al = (i) => (don ? y[((i % m) + m) % m] : i < 0 || i >= m ? 0 : y[i]);
    for (let i = 0; i < m; i++) {
      h[2 * i] += y[i];
      h[2 * i + 1] += i < 3 || i > m - 5
        ? a * (al(i) + al(i + 1)) + b * (al(i - 1) + al(i + 2)) + c * (al(i - 2) + al(i + 3)) + d * (al(i - 3) + al(i + 4))
        : a * (y[i] + y[i + 1]) + b * (y[i - 1] + y[i + 2]) + c * (y[i - 2] + y[i + 3]) + d * (y[i - 3] + y[i + 4]);
    }
  }
  function altKes(y, f, don) {                                                 // alt kesim; döngüde önce kuyrukla ısınır, dikiş kalmaz
    const w = TAU * f / OH, cs = Math.cos(w), al = Math.sin(w) / 1.3, a0 = 1 + al, b0 = (1 + cs) / 2 / a0, a1 = -2 * cs / a0, a2 = (1 - al) / a0, n = y.length;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    if (don) for (let i = n - 6000; i < n; i++) { const x = y[i], v = b0 * (x - 2 * x1 + x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = v; }
    for (let i = 0; i < n; i++) { const x = y[i], v = b0 * (x - 2 * x1 + x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = v; y[i] = v; }
  }

  const Cevrimdisi = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  function bosTampon(kanalSay, n, hiz) {
    try { return new AudioBuffer({ numberOfChannels: kanalSay, length: n, sampleRate: hiz }); } catch (e) { return ac().createBuffer(kanalSay, n, hiz); }
  }
  // İki yankı hattı tek evrişimde: sol kanal birinci katman, sağ kanal ikinci katman.
  // Evrişim hızı umursamaz; bağlam 44.1 kHz etiketi taşır ki her tarayıcı kabul etsin.
  async function evris(a, b) {
    const n = a.length, yk = yankiKur(), c = new Cevrimdisi(2, n + yk[0].length, ETIKET);
    const cv = c.createConvolver(), ir = bosTampon(2, yk[0].length, ETIKET), g = c.createBufferSource(), gt = bosTampon(2, n, ETIKET);
    ir.copyToChannel(yk[0], 0); ir.copyToChannel(yk[1], 1); gt.copyToChannel(a, 0); gt.copyToChannel(b, 1);
    cv.normalize = false; cv.buffer = ir; g.buffer = gt; g.connect(cv); cv.connect(c.destination); g.start(0);
    const s = await new Promise(function (r, h) {
      c.oncomplete = (e) => r(e.renderedBuffer);
      const p = c.startRendering(); if (p && p.then) p.then(r, h);
    });
    return [s.getChannelData(0), s.getChannelData(1)];
  }
  // Tuvalleri yankılayıp AudioBuffer'a döker. Döngüde kuyruk başa katlanır.
  async function dok(tuvaller, kazlar, altKesim) {
    const don = tuvaller[0].don, y = [];
    if (tuvaller.some((t) => t.yankiVar)) try {
      const a = yarila(tuvaller[0].Y, don); await nefes();
      const b = tuvaller[1] ? yarila(tuvaller[1].Y, don) : a; await nefes();
      for (const s of await evris(a, b)) {
        const m = a.length, k = s.slice(0, m);
        if (don) for (let i = m; i < s.length; i++) k[i - m] += s[i];
        y.push(k);
      }
    } catch (e) { y.length = 0; }                                              // yankı yoksa kuru çalar
    const cikti = [];
    for (let q = 0; q < tuvaller.length; q++) {
      const t = tuvaller[q], tamp = bosTampon(2, t.n, OH);
      for (let k = 0; k < 2; k++) {
        const h = k ? t.R : t.L;
        if (y.length) {
          let w = y[tuvaller.length > 1 ? q : k];
          if (tuvaller.length > 1) {                                           // tek yankıdan geniş sahne: birbirini tamamlayan iki tarak
            const g = k ? -0.75 : 0.75, u = w, m = u.length, d = 137 + q * 26; w = new Float32Array(m);
            for (let i = 0; i < d; i++) w[i] = 0.8 * (u[i] + g * u[m - d + i]);
            for (let i = d; i < m; i++) w[i] = 0.8 * (u[i] + g * u[i - d]);
          }
          katlaEkle(h, w, don); await nefes();
        }
        altKes(h, altKesim || 48, don);
        const g = kazlar[q];
        for (let i = 0; i < h.length; i++) h[i] *= g;
        tamp.copyToChannel(h, k);
        await nefes();
      }
      cikti.push(tamp);
    }
    return cikti;
  }

  /* Üretim kuyrukları ve önbellek ------------------------------------- */

  const efektTampon = new Map(), temaTampon = new Map(), ortamTampon = new Map();

  let temaIsi = 0;               // şu an üretilen tema sayısı
  function temaUret(ad, secenek) {
    temaIsi++;
    const p = temaYaz(ad, secenek), bit = () => { temaIsi--; };
    p.then(bit, bit);
    return p;
  }
  function temaYaz(ad, secenek) {
    const T = TEMALAR[ad], o = secenek || {}, C = calgilar();
    const kur = async function (hangi, i) {
      const t = tuval(T.uzun * T.vurus, true, T.vurus, 1000 + i * 7 + ad.length, o.yalniz);
      t.esnek = T.esnek || 0;
      await yurut(T[hangi](t, C));
      return t;
    };
    if (o.katman) { const i = o.katman === 'ust' ? 1 : 0; return kur(o.katman, i).then((t) => dok([t], [T.kaz[i]])).then((p) => p[0]); }
    return kur('taban', 0).then((a) => kur('ust', 1).then((b) => dok([a, b], T.kaz))).then((p) => ({ taban: p[0], ust: p[1] }));
  }

  async function efektUret(ad) {
    const E = EFEKTLER[ad], t = tuval(E.sure, false, 1, 99), C = calgilar();
    await yurut(E.yap(t, C));
    const b = (await dok([t], [1], 45))[0];
    const l = b.getChannelData(0), r = b.getChannelData(1);
    let p = 1e-9;
    for (let i = 0; i < l.length; i++) { const a = Math.abs(l[i]), c = Math.abs(r[i]); if (a > p) p = a; if (c > p) p = c; }
    const g = E.tepe / p, n = l.length, s = Math.min(n, Math.round(0.25 * E.sure * OH));
    for (let i = 0; i < n; i++) { const e = i > n - s ? Math.pow((n - i) / s, 1.5) : 1; l[i] *= g * e; r[i] *= g * e; }
    return b;
  }
  async function ortamUret(ad) {
    const a = ORTAM_AYAR[ad], t = tuval(a[0], true, 1, 55);
    await yurut(ORTAMLAR[ad](t));
    return (await dok([t], [a[1]], 60))[0];
  }
  // Son kullanılan n tanesini tut
  function onbellek(harita, ad, n, uret) {
    let p = harita.get(ad);
    if (p) { harita.delete(ad); harita.set(ad, p); return p; }
    p = uret(ad); harita.set(ad, p);
    p.catch(() => harita.delete(ad));
    while (harita.size > n) harita.delete(harita.keys().next().value);
    return p;
  }
  const temaAl = (ad) => onbellek(temaTampon, ad, 3, temaUret);
  const ortamAl = (ad) => onbellek(ortamTampon, ad, 3, ortamUret);
  const efektAl = (ad) => onbellek(efektTampon, ad, 99, efektUret);

  /* ------------------------------------------------------------------ */
  /* Canlı zincir                                                         */
  /* ------------------------------------------------------------------ */

  let ctx = null, H = null;      // H: hatlar
  let duraklatildi = false, susturuldu = false, isitildi = false;

  function hatKur(c) {
    const g = (v) => { const x = c.createGain(); x.gain.value = v; return x; };
    const h = {};
    h.ana = g(1);
    // Sınırlayıcı. Tarayıcı kompresörü kendiliğinden kazanç ekler: (tavan)^-0.6; geri alınır.
    const k = c.createDynamicsCompressor(), esik = -6, oran = 20;
    k.threshold.value = esik; k.knee.value = 0; k.ratio.value = oran; k.attack.value = 0.002; k.release.value = 0.16;
    h.geri = g(Math.pow(10, 0.6 * (esik - esik / oran) / 20) * 0.5);           // 0.5: aşağıdaki kırpıcı 2.0'a kadar yer görsün
    const s = c.createWaveShaper(), N = 2049, e = new Float32Array(N), D = 0.72, U = 0.95;
    for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * 2, a = Math.abs(x); e[i] = Math.sign(x) * (a < D ? a : D + (U - D) * Math.tanh((a - D) / (U - D))); }
    s.curve = e;
    h.son = g(1); h.cikis = g(1);
    h.ana.connect(k); k.connect(h.geri); h.geri.connect(s); s.connect(h.son); h.son.connect(h.cikis); h.cikis.connect(c.destination);
    // Müzik: konuşma sırasında kısılır, ayrıca 1.8 kHz çevresinde yer açar
    h.muzik = g(1); h.kisma = g(1); h.oyuk = c.createBiquadFilter(); h.oyuk.type = 'peaking'; h.oyuk.frequency.value = 1800; h.oyuk.Q.value = 0.7; h.oyuk.gain.value = 0;
    h.muzik.connect(h.oyuk); h.oyuk.connect(h.kisma); h.kisma.connect(h.ana);
    h.ortam = g(1); h.ortam.connect(h.ana);
    h.efekt = g(1); h.efekt.connect(h.ana);
    // Replik: alt gürültü kesilir, anlaşılırlık bandı hafif açılır
    h.ses = c.createBiquadFilter(); h.ses.type = 'highpass'; h.ses.frequency.value = 85; h.ses.Q.value = 0.6;
    const v = c.createBiquadFilter(); v.type = 'peaking'; v.frequency.value = 3000; v.Q.value = 0.8; v.gain.value = 2;
    h.ses.connect(v); v.connect(h.ana);
    return h;
  }
  function ac() {
    if (ctx) return ctx;
    const A = window.AudioContext || window.webkitAudioContext;
    ctx = new A();
    H = hatKur(ctx);
    H.cikis.gain.value = susturuldu ? 0 : 1;
    // Telefon görüşmesi, kilit ekranı ya da sekme dönüşünde sesi geri getir
    const don = function () { if (!document.hidden && isitildi && !duraklatildi && ctx.state !== 'running' && ctx.state !== 'closed') surdur(); };
    document.addEventListener('visibilitychange', don);
    ctx.onstatechange = function () { if (ctx.state === 'suspended') don(); };
    return ctx;
  }
  function surdur() { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); return p || Promise.resolve(); } catch (e) { return Promise.resolve(); } }
  // Parametreyi şimdiki değerinden hedefe yumuşakça götürür
  function git(param, hedef, tau) {
    const z = ctx.currentTime, v = param.value;
    param.cancelScheduledValues(z); param.setValueAtTime(v, z); param.setTargetAtTime(hedef, z, Math.max(0.005, tau));
  }

  function uyandir() {
    return new Promise(function (r) {
      let c;
      try {
        c = ac();
        // iPhone sessiz tuşu açıkken de dizi duyulsun (iOS 16.4+)
        try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) { /* yoksa olsun */ }
        if (duraklatildi) return r(false);                                     // elle duraklatma dokunuşla bozulmaz
        if (!isitildi) { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start(0); }
        const p = surdur(), bit = () => { r(c.state === 'running'); };
        p.then(bit, bit); setTimeout(bit, 1200);                               // Safari'de söz bazen hiç dönmez
        if (!isitildi) { isitildi = true; isit(); }
      } catch (e) { r(false); }
    });
  }
  // İlk dokunuştan sonra efektler sırayla, boş anlarda hazırlanır: ilk çarpma gecikmesin
  async function isit() {
    for (const ad of ['dokun', 'secim', 'jenerik', 'carpma', 'gecis', 'son', 'vurus2', 'flas', 'kalp', 'sarsinti', 'karart', 'mesaj', 'titresim', 'kagit', 'kapi', 'pirilti', 'cizik']) {
      do await new Promise((r) => setTimeout(r, 60)); while (temaIsi > 0);     // istenen müzik önce gelir
      try { await efektAl(ad); } catch (e) { /* sırası gelince yeniden denenir */ }
    }
  }

  /* Müzik -------------------------------------------------------------- */

  let istenen = null, calan = null, yog = 0.35;
  const suzgecHz = (x) => 1500 * Math.pow(9.5, x);
  const tabanK = (x) => 0.92 + 0.2 * x;
  const ustK = (x) => (x <= 0.12 ? 0 : Math.pow((x - 0.12) / 0.88, 1.15));

  function kaldir(m, tau) {
    git(m.kaz.gain, 0, tau);
    const son = ctx.currentTime + tau * 7;
    m.kaynak.forEach((s) => { try { s.stop(son); } catch (e) { /* zaten durmuş */ } });
    m.kaynak[0].onended = function () { try { m.kaz.disconnect(); } catch (e) { /* bitti */ } };
  }
  function muzik(tema, secenek) {
    const gecis = secenek && secenek.gecis !== undefined ? +secenek.gecis : 1.2;
    const ad = !tema || tema === 'sus' ? null : TEMALAR[tema] ? tema : null;
    if (ad === istenen) return Promise.resolve();
    istenen = ad;
    try { ac(); } catch (e) { return Promise.resolve(); }
    const tau = Math.max(0.02, gecis / 3);
    if (!ad) { if (calan) { kaldir(calan, tau); calan = null; } return Promise.resolve(); }
    return temaAl(ad).then(function (b) {
      if (istenen !== ad || (calan && calan.ad === ad)) return;                // bu arada başka tema istendi
      if (calan) kaldir(calan, tau);
      const z = ctx.currentTime + 0.03, kaz = ctx.createGain(), sz = ctx.createBiquadFilter(), g1 = ctx.createGain(), g2 = ctx.createGain();
      sz.type = 'lowpass'; sz.Q.value = 0.4; sz.frequency.value = suzgecHz(yog); g1.gain.value = tabanK(yog); g2.gain.value = ustK(yog);
      kaz.gain.setValueAtTime(0, z); kaz.gain.setTargetAtTime(1, z, tau * 0.7);
      const kaynak = [b.taban, b.ust].map(function (t, i) {
        const s = ctx.createBufferSource(); s.buffer = t; s.loop = true; s.connect(i ? g2 : g1); s.start(z); return s;
      });
      g1.connect(sz); g2.connect(sz); sz.connect(kaz); kaz.connect(H.muzik);
      calan = { ad: ad, kaz: kaz, sz: sz, g1: g1, g2: g2, kaynak: kaynak };
    }, function () { if (istenen === ad) istenen = calan ? calan.ad : null; });
  }
  function yogunluk(x) {
    yog = sinirla(+x || 0, 0, 1);
    if (!calan) return;
    git(calan.sz.frequency, suzgecHz(yog), 0.35); git(calan.g1.gain, tabanK(yog), 0.35); git(calan.g2.gain, ustK(yog), 0.35);
  }
  function kis(acik) {
    try { ac(); } catch (e) { return; }
    git(H.kisma.gain, acik ? 0.42 : 1, acik ? 0.07 : 0.32);                    // konuşurken yaklaşık -7.5 dB
    git(H.oyuk.gain, acik ? -4 : 0, acik ? 0.07 : 0.32);
    git(H.ortam.gain, acik ? 0.7 : 1, acik ? 0.1 : 0.35);
  }

  /* Efekt ------------------------------------------------------------- */

  let efektSira = 0;
  function efekt(ad, secenek) {
    if (!EFEKTLER[ad]) return Promise.resolve();
    const siddet = secenek && secenek.siddet !== undefined ? sinirla(+secenek.siddet || 0, 0, 1.5) : 1;
    try { ac(); } catch (e) { return Promise.resolve(); }
    return efektAl(ad).then(function (b) {
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = b; g.gain.value = siddet;
      // Sık yinelenen küçük sesler tıpatıp aynı duyulmasın
      if (ad === 'dokun' || ad === 'kagit' || ad === 'gecis') s.playbackRate.value = [1, 1.035, 0.97, 1.015, 0.985][efektSira++ % 5];
      s.connect(g); g.connect(H.efekt);
      s.onended = function () { try { g.disconnect(); } catch (e) { /* bitti */ } };
      s.start();
    }).catch(function () {});
  }

  /* Ortam ------------------------------------------------------------- */

  let ortamIstenen = null, ortamCalan = null, ortamSeviye = 1;
  function ortam(ad, secenek) {
    const a = ad && ORTAMLAR[ad] ? ad : null;
    ortamSeviye = secenek && secenek.seviye !== undefined ? sinirla(+secenek.seviye || 0, 0, 3) : 1;
    if (a === ortamIstenen) { if (ortamCalan && ortamCalan.ad === a) git(ortamCalan.kaz.gain, ortamSeviye, 0.3); return Promise.resolve(); }
    ortamIstenen = a;
    try { ac(); } catch (e) { return Promise.resolve(); }
    if (!a) { if (ortamCalan) { kaldir(ortamCalan, 0.45); ortamCalan = null; } return Promise.resolve(); }
    return ortamAl(a).then(function (b) {
      if (ortamIstenen !== a || (ortamCalan && ortamCalan.ad === a)) return;
      if (ortamCalan) kaldir(ortamCalan, 0.45);
      const s = ctx.createBufferSource(), kaz = ctx.createGain(), z = ctx.currentTime + 0.02;
      s.buffer = b; s.loop = true; kaz.gain.setValueAtTime(0, z); kaz.gain.setTargetAtTime(ortamSeviye, z, 0.4);
      s.connect(kaz); kaz.connect(H.ortam); s.start(z);
      ortamCalan = { ad: a, kaz: kaz, kaynak: [s] };
    }, function () { if (ortamIstenen === a) ortamIstenen = ortamCalan ? ortamCalan.ad : null; });
  }

  /* Kayıtlı replik ---------------------------------------------------- */

  function coz(ab) {
    return new Promise(function (r, h) {
      const p = ctx.decodeAudioData(ab, r, (e) => h(e || new Error('ses çözülemedi')));
      if (p && p.then) p.then(r, h);
    });
  }
  // Seviye eşitleme ve dudak eğrisi: 10 ms'lik dilimlerin gücü
  function incele(b) {
    const x = b.getChannelData(0), d = Math.max(1, Math.round(b.sampleRate * 0.01)), n = Math.ceil(x.length / d), g = new Float32Array(n);
    let enb = 0, tepeD = 0;
    for (let i = 0; i < n; i++) {
      let e = 0, son = Math.min(x.length, (i + 1) * d);
      for (let j = i * d; j < son; j++) { const v = x[j]; e += v * v; if (v > tepeD) tepeD = v; else if (-v > tepeD) tepeD = -v; }
      g[i] = Math.sqrt(e / Math.max(1, son - i * d)); if (g[i] > enb) enb = g[i];
    }
    let top = 0, say = 0;                                                      // yalnız konuşulan yerler sayılır
    for (let i = 0; i < n; i++) if (g[i] > enb * 0.07 && g[i] > 0.002) { top += g[i] * g[i]; say++; }
    const guc = say ? Math.sqrt(top / say) : 0;
    const kaz = guc ? Math.min(sinirla(0.115 / guc, 0.25, 6), 1.4 / Math.max(tepeD, 1e-4)) : 1;
    const agiz = new Float32Array(n), ref = guc * 1.5 || 1;
    let a = 0;
    for (let i = 0; i < n; i++) {
      const h = sinirla((g[i] / ref - 0.05) / 0.95, 0, 1);
      a += (Math.pow(h, 0.75) - a) * (h > a ? 0.7 : 0.3); agiz[i] = a;
    }
    return { kaz: kaz, agiz: agiz };
  }
  async function cal(kaynak) {
    ac();
    let b = kaynak;
    if (typeof kaynak === 'string') {
      const y = await fetch(kaynak);
      if (!y.ok && y.status !== 0) throw new Error('ses bulunamadı: ' + y.status);
      b = await y.arrayBuffer();
    }
    if (!b || typeof b.getChannelData !== 'function') {                         // AudioBuffer ise doğrudan çalınır
      if (!b || !(ArrayBuffer.isView(b) || b.slice)) throw new Error('ses kaynağı tanınmadı');
      if (ArrayBuffer.isView(b)) b = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
      else b = b.slice(0);                                                     // çözücü tamponu tüketir, çağıranınki kalsın
      b = await coz(b);
    }
    if (!b || !b.length) throw new Error('ses boş');
    const bilgi = incele(b), s = ctx.createBufferSource(), g = ctx.createGain(), bas = ctx.currentTime + 0.012;
    s.buffer = b; g.gain.value = bilgi.kaz; s.connect(g); g.connect(H.ses);
    let bitti = false, coz2, bekci = 0, olu = 0;
    const soz = new Promise((r) => { coz2 = r; });
    function bitir() { if (bitti) return; bitti = true; clearInterval(bekci); try { g.disconnect(); } catch (e) { /* bitti */ } coz2(); }
    s.onended = bitir;
    s.start(bas);
    // Bağlam hiç uyanmazsa (dokunuş gelmedi) oynatıcı sonsuza dek beklemesin
    bekci = setInterval(function () {
      if (duraklatildi) return;                                                // duraklatmada replik de bekler, söz tutulmaz
      if (ctx.state === 'running') { if (ctx.currentTime > bas + b.duration + 0.4) bitir(); return; }
      if (ctx.state !== 'suspended' || document.hidden) return;                // telefon görüşmesi, arka plan: dönünce sürer
      olu += 0.25; if (olu > b.duration + 1) bitir();
    }, 250);
    return {
      bitti: soz,
      sure: b.duration,
      seviye: function () {
        if (bitti) return 0;
        const z = ctx.currentTime - bas - (ctx.outputLatency || ctx.baseLatency || 0), i = Math.floor(z * 100);
        return i >= 0 && i < bilgi.agiz.length ? bilgi.agiz[i] : 0;
      },
      durdur: function () {
        if (bitti) return;
        try { git(g.gain, 0, 0.015); s.stop(ctx.currentTime + 0.08); } catch (e) { bitir(); }
        setTimeout(bitir, 160);
      }
    };
  }

  /* Genel denetim ------------------------------------------------------ */

  function duraklat(b) {
    duraklatildi = !!b;
    if (!ctx) return Promise.resolve();
    if (!duraklatildi) return surdur();
    try { return Promise.resolve(ctx.suspend()).catch(() => {}); } catch (e) { return Promise.resolve(); }
  }
  function sessiz(b) {
    susturuldu = !!b;
    if (ctx) git(H.cikis.gain, susturuldu ? 0 : 1, 0.012);
  }
  let kayit = null;
  // Sınırlayıcıdan sonra, sessiz düğmesinden önce: hoparlör kapalıyken de video sesli çıkar
  function kayitDugumu() {
    if (!kayit) { ac(); kayit = ctx.createMediaStreamDestination(); H.son.connect(kayit); }
    return kayit;
  }

  K.ses = {
    ac, uyandir, muzik, yogunluk, kis, efekt, ortam, cal, duraklat, sessiz, kayitDugumu,
    // Bölüm açılmadan temaları arka planda üretmek için: K.ses.hazirla(['huzun', 'gerilim'])
    hazirla: (adlar) => (adlar || []).reduce((p, ad) => p.then(() => (TEMALAR[ad] ? temaAl(ad) : ORTAMLAR[ad] ? ortamAl(ad) : EFEKTLER[ad] ? efektAl(ad) : null)).catch(() => {}), Promise.resolve()),
    // Yalnız sınama için
    _adlar: { tema: Object.keys(TEMALAR), efekt: Object.keys(EFEKTLER), ortam: Object.keys(ORTAMLAR) },
    _render: function (ad, o) {
      if (TEMALAR[ad]) return temaUret(ad, o && o.katman === 'hepsi' ? {} : Object.assign({ katman: 'taban' }, o));
      if (EFEKTLER[ad]) return efektUret(ad);
      if (ORTAMLAR[ad]) return ortamUret(ad);
      return Promise.reject(new Error('bilinmeyen ses: ' + ad));
    },
    _egri: { suzgecHz: suzgecHz, tabanK: tabanK, ustK: ustK },
    _hatKur: hatKur
  };
})();
