// Krallar Defteri: gece puanı, diyar yıldızı, sıralama ve arkadaş kodu.
// Her diyarın en iyi sonucu sayılır. Rakipler hikâyenin krallarıdır ("efsane" diye yazılır), gerçek oyuncu gibi gösterilmez.
// Defter kaydın içinde taşınır (S.dft); böylece hesaptaki kayıtla, yedekle ve kayıt koduyla birlikte gider.
import { DIYAR, SONNO } from './diyar.js';
import { PATRON } from './diyarveri.js';
const YER = 'sontac_defter', AD1 = { yuzbasi: 'Kemik Yüzbaşı', cadi: 'Buz Cadısı', kemikkral: 'Alaz' }, P1 = { 5: 'yuzbasi', 10: 'cadi', 15: 'kemikkral' };
const patronlar = (no) => DIYAR[no].patron || P1, sonGun = (no) => DIYAR[no].son || 15, yuvar = Math.round, kis = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const DENEME = [1, .6, .4, .25]; // aynı gece kaçıncı denemede geçildi
export const TEMIZ = 500; // diyarı hiç yenilmeden bitirme ödülü
export const carpan = (no, tur = 0) => (1 + .15 * (no - 1)) * (1 + .5 * tur);
const patronPuan = (no, gun) => { const g = Object.keys(patronlar(no)).map(Number).sort((a, b) => a - b), i = g.indexOf(gun); return i < 0 ? 0 : [150, 200, 400][i]; };
// ocak, sur, asker, acele: 0–1 arası oranlar; deneme: o gece kaç kez yenilindi
export function gecePuan({ no, tur = 0, gun, ocak = 1, sur = 1, asker = 1, acele = 0, deneme = 0 }) {
  const n = 100 + 5 * Math.min(gun, 20) + 100 * kis(ocak) ** 2 + 60 * kis(sur) + 40 * kis(asker) + 40 * kis(acele) + patronPuan(no, gun), son = sonGun(no), nobet = gun <= son ? 1 : gun <= son + 10 ? .5 : 0; // bitmiş diyarda ilk on nöbet yarım yazılır, sonrası yazılmaz
  return yuvar(n * carpan(no, tur) * DENEME[Math.min(3, deneme)] * nobet);
}
export const enCok = (no, tur = 0) => { let t = TEMIZ * carpan(no, tur); for (let g = 1; g <= sonGun(no); g++) t += gecePuan({ no, tur, gun: g, acele: 1 }); return yuvar(t); };
// puan tutulmadan önce geçilen günler için ortalama bir oyuncunun puanı
export const tahmin = (no, tur, gun) => { let t = 0; for (let g = 1; g <= gun; g++) t += gecePuan({ no, tur, gun: g, ocak: .8, sur: .6, asker: .6 }); return t; };
export const yildizi = (no, tur, p) => { const o = p / enCok(no, tur); return o >= .8 ? 3 : o >= .62 ? 2 : 1; };

export const patronAd = (k) => AD1[k] || PATRON[k].ad;
// diyarın üç rakibi: orada tahtı bekleyenler; puanları o diyarın en çok puanına göredir
export const rakipler = (no) => Object.values(patronlar(no)).map((k, i) => ({ k, ad: patronAd(k), p: yuvar(enCok(no) * [.35, .55, .74][i] / 10) * 10 + [3, 7, 1][i] }));
// genel sıralamanın kralları: n. diyarın kralı, ilk n diyarı ortalamanın biraz üstünde geçmiş biri kadar puanlıdır
let KR; const krallar = () => KR ||= (() => { let t = 0; return Array.from({ length: SONNO }, (_, i) => { const no = i + 1, k = Object.values(patronlar(no)).at(-1); t += enCok(no) * .64; return { k, ad: patronAd(k), alt: DIYAR[no].ad, p: yuvar(t / 10) * 10 + (no * 7) % 10, tip: 'efsane' }; }); })();

export const temizAd = (t) => [...String(t || '').replace(/[\p{C}<>&"'`]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 16).join('');
const sayi = (v) => Number.isFinite(+v) ? Math.max(0, Math.min(9e5, Math.round(+v))) : 0;
export const defter = {
  ad: '', at: 0, kim: '', k: {}, ark: [], // k: { diyar: { p, y, g, u, b } } — puan, yıldız, gün, yolculuk, bitti
  oku() { try { this.kat(JSON.parse(localStorage.getItem(YER))); } catch { /* bellek kapalı */ } return this; },
  yaz() { try { localStorage.setItem(YER, JSON.stringify(this.disa())); } catch { /* bellek kapalı */ } },
  disa() { return { a: this.ad, t: this.at, i: this.kim ||= Math.random().toString(36).slice(2, 8), k: this.k, r: this.ark }; },
  kat(o) { // iki defteri birleştirir: diyar başına iyisi kalır
    if (!o || typeof o !== 'object') return this; if ((o.t || 0) > this.at) { this.ad = temizAd(o.a); this.at = o.t; } if (o.i && (!this.kim || (o.t || 0) >= this.at)) this.kim = String(o.i).slice(0, 8);
    for (const no in o.k || {}) if (DIYAR[no]) this.isle(+no, o.k[no]); for (const r of o.r || []) this.arkadas(r); return this;
  },
  isle(no, { p, y = 0, g = 1, u = 0, b = 0 }) { const e = this.k[no], n = { p: sayi(p), y: Math.min(3, sayi(y)), g: sayi(g), u: sayi(u), b: b ? 1 : 0 }; this.k[no] = !e ? n : { ...(n.p > e.p ? n : e), y: Math.max(e.y, n.y), b: e.b | n.b }; },
  arkadas(r) { if (!r?.i || r.i === this.kim) return false; const n = { i: String(r.i).slice(0, 8), a: temizAd(r.a) || 'Kral', p: Array.from({ length: SONNO }, (_, i) => sayi(r.p?.[i])), t: r.t || 0 }, i = this.ark.findIndex(q => q.i === n.i); if (i < 0) { this.ark = [...this.ark, n].slice(-30); return true; } if (n.t >= this.ark[i].t) this.ark[i] = n; return true; },
  sil(i) { this.ark = this.ark.filter(r => r.i !== i); this.yaz(); },
  adKoy(a) { this.ad = temizAd(a); this.at = Date.now(); this.yaz(); },
  // kayıttaki koşu: S.puan { n puan, g son yazılan gün, y yenilgi sayısı }
  hazirla(S) { // eski kayıtta puan yoktur: geçilmiş günler ortalama puanla yazılır
    if (!S?.flags?.ilk) return; this.kat(S.dft); for (const q of S.gecmis || []) if (!q.atla && !this.k[q.no] && DIYAR[q.no]) { const p = tahmin(q.no, q.tur || 0, Math.min(q.gun - 1, sonGun(q.no))); this.isle(q.no, { p, y: yildizi(q.no, q.tur || 0, p), g: q.gun, u: q.tur || 0, b: 1 }); }
    const no = S.dunya || 1; if (!S.puan) S.puan = { n: S.day > 1 ? tahmin(no, S.tur || 0, S.day - 1) : 0, g: S.day - 1, y: 0 }; this.isleS(S);
  },
  isleS(S) { const no = S.dunya || 1, u = S.tur || 0, P = S.puan; if (P?.n) { const b = P.g >= sonGun(no); this.isle(no, { p: P.n, y: b ? yildizi(no, u, P.n) : 0, g: P.g, u, b }); } this.yaz(); },
  // geçilen geceyi yazar; aynı gece iki kez yazılmaz. Döner: { n, sira, gecti }
  gece(S, o) {
    const P = S.puan ||= { n: 0, g: S.day - 1, y: 0 }, d = S.day, no = S.dunya || 1, tur = S.tur || 0; if (P.g >= d) return null; const once = this.sira(), n = gecePuan({ no, tur, gun: d, ...o }); if (o.deneme) P.y += o.deneme; P.n += n; P.g = d;
    const temiz = d === sonGun(no) && !P.y ? yuvar(TEMIZ * carpan(no, tur)) : 0; P.n += temiz; this.isleS(S); const s = this.sira(); return { n: n + temiz, temiz, sira: s.s, on: s.on, gecti: s.s < once.s ? once.on : null, deneme: o.deneme || 0 };
  },
  toplam() { let t = 0; for (const n in this.k) t += this.k[n].p; return t; }, yildiz() { let t = 0; for (const n in this.k) t += this.k[n].y; return t; },
  ben() { return { tip: 'ben', ad: this.ad || 'Sen', p: this.toplam() }; },
  liste(ek = []) { return [...krallar(), ...this.ark.map(r => ({ tip: 'arkadas', i: r.i, ad: r.a, p: r.p.reduce((a, b) => a + b, 0) })), ...ek, this.ben()].sort((a, b) => b.p - a.p || (a.tip === 'ben' ? -1 : 1)); },
  sira(ek) { const L = this.liste(ek), i = L.findIndex(r => r.tip === 'ben'); return { s: i + 1, on: L[i - 1] || null, L }; },
  // ---- arkadaş kodu ----
  kod() { const s = [this.kim ||= Math.random().toString(36).slice(2, 8), Math.floor(Date.now() / 1e3).toString(36), ...Array.from({ length: SONNO }, (_, i) => (this.k[i + 1]?.p || 0).toString(36)), this.ad || 'Kral'].join('|'), u = new TextEncoder().encode(s); let b = ''; for (const c of u) b += String.fromCharCode(c); return 'TAC-' + btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + ozet(u); },
  kodOku(t) { // bozuk kod: null, kendi kodun: 'ben'
    for (const s of [String(t), String(t).replace(/\s+/g, '')]) { const r = this.kodCoz(s.match(/TAC-([\w-]{12,})/)?.[1]); if (r) return r; } return null;
  },
  kodCoz(h) {
    if (!h) return null; try { const u = Uint8Array.from(atob(h.slice(0, -3).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (ozet(u) !== h.slice(-3)) return null; const a = new TextDecoder().decode(u).split('|'), r = { i: a[0], t: parseInt(a[1], 36) * 1e3, p: a.slice(2, 2 + SONNO).map(v => parseInt(v, 36)), a: a.slice(2 + SONNO).join(' ') }; if (r.i === this.kim) return 'ben'; if (!this.arkadas(r)) return null; this.yaz(); return this.ark.find(q => q.i === r.i); } catch { return null; }
  },
};
const ozet = (u) => { let h = 7; for (const c of u) h = (h * 31 + c) % 46656; return h.toString(36).padStart(3, '0'); };

// ---- hesapla girenlerin ortak sayfası (claude.ai): herkes yalnız kendi satırını yazar, ad yazılmadıysa hiçbir şey gönderilmez ----
export const ortak = {
  L: [], son: '', async gonder(bulut, S) { if (bulut.durum !== 'hazir' || !defter.ad) return; const v = { ad: defter.ad, puan: defter.toplam(), yildiz: defter.yildiz(), diyar: S?.dunya || 1, gun: S?.day || 1 }, s = JSON.stringify(v); if (s === this.son) return; this.son = s; try { await bulut.db.doc('skor/' + bulut.id).set({ ...v, t: Date.now() }); } catch { this.son = ''; } },
  async sil(bulut) { this.son = ''; if (bulut.durum === 'hazir') try { await bulut.db.doc('skor/' + bulut.id).delete(); } catch { /* satır yoktu */ } },
  async oku(bulut) { if (bulut.durum !== 'hazir') return this.L; try { const s = await Promise.race([bulut.db.collection('skor').orderBy('puan', 'desc').limit(50).get(), new Promise((_, x) => setTimeout(x, 8000))]); this.L = s.docs.filter(d => d.id !== bulut.id).map(d => { const v = d.data(); return { tip: 'oyuncu', ad: temizAd(v.ad) || 'Kral', p: sayi(v.puan), alt: `${sayi(v.diyar)}. diyar, ${sayi(v.gun)}. gün` }; }).filter(r => r.p); } catch { /* bağlantı yok: eldeki liste kalır */ } return this.L; },
};
