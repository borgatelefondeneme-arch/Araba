/* K.tts: cihazda çalışan Türkçe seslendirme. Ağ gerekmez; model dosyaları ses-model/ içinden bir kez yüklenir.
   K.tts.yukle(ilerleme, {sesler:['kadin','erkek']}) ; K.tts.uret({metin, oyuncu, ses, duygu, ic}) -> {pcm, oran, zarf, kelimeler} */
(function () {
'use strict';
const K = window.K = window.K || {};
const BETIK = document.currentScript && document.currentScript.src || new URL('js/tts.js', location.href).href;
const BOYUT = { ort: 10595041, kadin: 18558653, erkek: 18559883 };      // bayt; ilerleme çubuğu için
const BELLEK_EN_COK = 60;

let isci = null, no = 0, durum = {}, dinleyen = new Set(), inen = { ort: 0, kadin: 0, erkek: 0 };
let bekleyen = [], calisan = null;
const bellek = new Map();

/** Oyuncunun hangi modelle konuştuğu: kodun ilk harfi e ise erkek (tts-isci.js içindeki kadroyla aynı kural) */
const sesi = (o, ses) => /^e/.test(o || '') || (ses === 'kalin' && !/^[kc]/.test(o || '')) ? 'erkek' : 'kadin';

let _destek;
function destek() {
  if (_destek !== undefined) return _destek;
  try {
    // SIMD'li küçük bir modül: iOS 16.4+, Chrome 91+
    const simd = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
    _destek = typeof Worker === 'function' && typeof BigInt64Array === 'function' && simd;
  } catch (e) { _destek = false; }
  return _destek;
}

function isciAc() {
  if (isci) return isci;
  isci = new Worker(new URL('tts-isci.js', BETIK));
  isci.onmessage = e => {
    const m = e.data;
    if (m.t === 'bayt') { say(m); return; }
    if (m.t === 'yuklendi' || m.t === 'yuklenemedi') {
      const d = durum[m.ses]; if (!d) return;
      if (m.t === 'yuklendi') { d.hazir = true; inen[m.ses] = BOYUT[m.ses]; inen.ort = BOYUT.ort; bildir(); d.coz(); } else { delete durum[m.ses]; inen[m.ses] = 0; d.ret(new Error(m.hata)); }
      return;
    }
    if (calisan && m.id === calisan.id) { const c = calisan; calisan = null; if (m.t === 'sonuc') { sakla(c.anahtar, m.r); c.coz(m.r); } else c.ret(new Error(m.hata)); sirada(); }
  };
  isci.onerror = e => { const h = new Error('tts işçisi: ' + (e.message || 'yüklenemedi')); hepsiniBirak(h); isciKapat(); };
  return isci;
}
function say(m) { inen[m.ses] = Math.min(BOYUT[m.ses], inen[m.ses] + m.b); bildir(); }
/** Çubuğun son %8'i modelin açılmasına ayrılır (indirme bitse de birkaç saniye sürer) */
function bildir() {
  for (const d of dinleyen) {
    let t = BOYUT.ort, n = inen.ort, acik = 0; for (const s of d.sesler) { t += BOYUT[s]; n += inen[s]; acik += durum[s] && durum[s].hazir ? 1 : 0; }
    const o = 0.92 * n / t + 0.08 * acik / d.sesler.length; if (o > d.son) { d.son = o; try { d.f(Math.min(1, o)); } catch (e) { /* dinleyici hatası yüklemeyi bozmasın */ } }
  }
}
function sesYukle(s) {
  if (durum[s]) return durum[s].soz;
  const d = durum[s] = { hazir: false }; d.soz = new Promise((c, r) => { d.coz = c; d.ret = r; });
  isciAc().postMessage({ t: 'yukle', ses: s }); return d.soz;
}
/** İlerleme 0..1. secenek.sesler verilmezse iki ses de yüklenir. Yineleyen çağrı yeni indirme başlatmaz. */
function yukle(ilerleme, secenek) {
  if (typeof ilerleme === 'object' && ilerleme) { secenek = ilerleme; ilerleme = null; }
  if (!destek()) return Promise.reject(new Error('Bu tarayıcı cihazda seslendirmeyi desteklemiyor'));
  let l = secenek && (secenek.sesler || secenek.oyuncular && secenek.oyuncular.map(o => sesi(o))) || ['kadin', 'erkek']; l = [...new Set(l)];
  const d = ilerleme ? { f: ilerleme, sesler: l, son: -1 } : null; if (d) { dinleyen.add(d); bildir(); }
  // sesler art arda: telefonda bellek tepesi düşük kalsın
  let p = Promise.resolve(); for (const s of l) p = p.then(() => sesYukle(s));
  return p.then(() => { if (d) { dinleyen.delete(d); if (d.son < 1) ilerleme(1); } }, h => { if (d) dinleyen.delete(d); throw h; });
}
/** En az bir ses üretime hazır mı; oyuncu verilirse o oyuncunun sesi hazır mı */
function hazir(oyuncu) { return oyuncu ? !!(durum[sesi(oyuncu)] && durum[sesi(oyuncu)].hazir) : Object.values(durum).some(d => d.hazir); }

function sakla(k, r) { bellek.delete(k); bellek.set(k, r); while (bellek.size > BELLEK_EN_COK) bellek.delete(bellek.keys().next().value); }
function sirada() {
  if (calisan || !bekleyen.length) return; calisan = bekleyen.shift(); const c = calisan;
  if (bellek.has(c.anahtar)) { const r = bellek.get(c.anahtar); sakla(c.anahtar, r); calisan = null; c.coz(r); return sirada(); }
  sesYukle(sesi(c.ist.oyuncu, c.ist.ses)).then(() => { if (calisan === c) isciAc().postMessage({ t: 'uret', id: c.id, ist: c.ist }); }, h => { if (calisan === c) { calisan = null; c.ret(h); sirada(); } });
}
/** Aynı replik bellekteyse hemen döner. pcm paylaşılır: değiştirmeyin. */
function uret(i) {
  if (!destek()) return Promise.reject(new Error('Bu tarayıcı cihazda seslendirmeyi desteklemiyor'));
  const ist = { metin: String(i && i.metin || '').slice(0, 1200), oyuncu: i && i.oyuncu || '', ses: i && i.ses || '', duygu: i && i.duygu || 'sakin', ic: !!(i && i.ic) };
  if (!ist.oyuncu) ist.oyuncu = ist.ses === 'kalin' ? 'e_siyah' : 'k_zumrut';
  const anahtar = [ist.oyuncu, ist.ses, ist.duygu, +ist.ic, ist.metin].join('|');
  if (bellek.has(anahtar)) { const r = bellek.get(anahtar); sakla(anahtar, r); return Promise.resolve(r); }
  return new Promise((coz, ret) => { bekleyen.push({ id: ++no, ist, anahtar, coz, ret }); sirada(); });
}
const iptalHatasi = () => Object.assign(new Error('iptal'), { name: 'AbortError', iptal: true });
function hepsiniBirak(h) { const l = bekleyen; bekleyen = []; if (calisan) l.unshift(calisan); calisan = null; for (const b of l) b.ret(h); for (const s in durum) if (!durum[s].hazir) durum[s].ret(h); }
/** Kuyruğu boşaltır; o an üretilen replik arka planda bitip belleğe girer, sözü iptal hatasıyla döner */
function iptal() {
  const l = bekleyen; bekleyen = []; const h = iptalHatasi(); for (const b of l) b.ret(h);
  if (calisan) { calisan.ret(h); calisan.coz = calisan.ret = () => {}; }
}
function isciKapat() { if (isci) isci.terminate(); isci = null; durum = {}; inen = { ort: 0, kadin: 0, erkek: 0 }; dinleyen.clear(); }
/** İşçiyi ve modelleri bellekten atar; sonra yukle() ya da uret() yeniden açar */
function kapat() { hepsiniBirak(iptalHatasi()); isciKapat(); bellek.clear(); }

K.tts = { destek, yukle, hazir, uret, iptal, kapat };
})();
