// Arayüz: üst satır, görev şeridi, konuşmalar, kart seçimi, levhalar
import * as D from './veri.js';
import { ik, has } from './ikon.js';
import { Panel, BIK } from './panel.js';
import { sureYaz } from './insaat.js';
export { BIK } from './panel.js';

const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const bekle = (ms) => new Promise(r => setTimeout(r, ms));
export const KISI = {
  aras: ['Aras', 'Kral'], ece: ['Ece', 'Korucu'], boran: ['Boran', 'Ayı Postlu'], mira: ['Mira', 'Kor Büyücüsü'], kuzgun: ['Kuzgun', 'Gölge'],
  kemikkral: ['Kemik Kral', ''], alaz: ['Alaz', 'İlk Kral'], gunluk: ['Alaz’ın Günlüğü', ''], yuzbasi: ['Kemik Yüzbaşı', ''], cadi: ['Buz Cadısı', ''],
};
const YUZ = { alaz: 'img/kemikkral.jpg', gunluk: 'img/kemikkral.jpg', yuzbasi: 'img/yuzbasi.jpg', cadi: 'img/cadi.jpg' }, SOGUK = { kemikkral: 1, alaz: 1, gunluk: 1, yuzbasi: 1, cadi: 1 };
const yuz = (k) => YUZ[k] || `img/${k}.jpg`, IM = (n) => `img/i/${n}.webp`;
const RESIM = new Set(['odun', 'tas', 'altin', 'kule', 'sur', 'ev', 'demirci', 'kisla', 'oduncu', 'maden', 'asevi', 'mancinik', 'degirmen', 'kale', 'sandik', 'kalkan', 'er', 'okcu', 'zirh', 'buyucu', 'kemikkral', 'asker', 'nisanci', 'koylu', 'pazar', 'araba', 'b_altin', 'b_koru', 'b_tas', 'b_eski', 'b_buz', 'b_guney', 'cadi', 'ocak']);
const PATRON = { yuzbasi: 'zirh', cadi: 'cadi', kemikkral: 'kemikkral' }, ondalik = (v, n = 1) => (+v.toFixed(n)).toLocaleString('tr');
const simge = (n) => RESIM.has(n) || !has(n) ? `<img src="${IM(n)}" alt="">` : ik(n);

export class UI {
  constructor(g, ses) {
    this.g = g; this.ses = ses; this.hud = document.getElementById('hud'); this.ust = document.getElementById('ust'); this.gunAcik = false; this.goster = { w: 0, s: 0, g: 0 }; this.yollar = {}; this.yonler = {}; this.kur(); this.kol(); this.modal = 0;
  }
  kur() {
    this.hud.innerHTML = `<div class="satir1"><div class="kral"><button class="halka" aria-label="Kralın gücü"><img src="img/aras.jpg" alt=""></button><b></b></div>
      <div class="kaynak">${['w', 's', 'g'].map(k => `<div data-k="${k}" title="${D.RESN[k]}"><img src="${IM(D.RES[k])}" alt="${D.RESN[k]}"><span>0</span></div>`).join('')}</div>
      <button class="yuvar ayarb" aria-label="Ayarlar">${ik('ayar')}</button></div>
      <button class="gorev" hidden></button>
      <div class="gecebar" hidden><div class="bar dusman">${ik('kafa')}<u><i></i></u><b></b></div><div class="bar ocakb">${ik('alev')}<u><i></i></u><b></b></div><div class="bar patron" hidden><u><i></i></u><img alt=""><b></b></div></div>
      <button class="saat" hidden aria-label="Geceye kalan süre">${ik('gunes')}<b></b></button>
      <div class="isler" hidden></div>
      <div class="yan" hidden><button data-y="harita" aria-label="Harita">${ik('harita')}<span>Harita</span></button><button data-y="ordu" aria-label="Ordu">${ik('ordu')}<span>Ordu</span><i class="adet"></i></button><button data-y="don" aria-label="Köye dön">${ik('yuva')}<span>Köye dön</span></button></div>
      <button class="dug yakin" hidden></button>
      <div class="beceri" hidden><button class="kor" aria-label="Kor Patlaması">${ik('patlama')}</button></div>
      <button class="hizli" hidden aria-label="Zamanı hızlandır">2×</button>`;
    const q = (s) => this.hud.querySelector(s); this.$ = { kral: q('.halka'), gun: q('.kral b'), res: Object.fromEntries(['w', 's', 'g'].map(k => [k, q(`[data-k=${k}]`)])), gorev: q('.gorev'), gece: q('.gecebar'), dus: q('.dusman'), ocak: q('.ocakb'), pat: q('.patron'), saat: q('.saat'), yan: q('.yan'), yHarita: q('[data-y=harita]'), yOrdu: q('[data-y=ordu]'), yDon: q('[data-y=don]'), bec: q('.beceri'), kor: q('.kor'), hiz: q('.hizli'), isler: q('.isler'), yakin: q('.yakin') };
    const bas = (e, f) => e.addEventListener('click', (ev) => { ev.stopPropagation(); this.ses.ac(); if (!this.yeniKapandi()) f(); });
    bas(this.$.kral, () => { if (this.dokunAcik?.() && !this.modal) { this.ses.play('dugme'); this.kralLevha(); } }); this.g.on('komutan', () => this.kahramanlar());
    bas(q('.ayarb'), () => { this.ses.play('dugme'); this.ayarlar(); }); bas(this.$.saat, () => { this.ses.play('dugme'); this.onSaat?.(); }); bas(this.$.yHarita, () => { this.ses.play('dugme'); this.harita(); }); bas(this.$.yOrdu, () => { this.ses.play('dugme'); this.ordu(); }); bas(this.$.yDon, () => this.koyeDon());
    this.$.res.w.parentElement.addEventListener('click', () => { if (this.g.S.b.pazar && this.dokunAcik?.() && !this.modal && !this.yeniKapandi()) { this.ses.play('dugme'); this.pazar(); } }); bas(this.$.gorev, () => { this.ses.play('dugme'); this.onGorev?.(); }); bas(this.$.yakin, () => this.yakinAc());
    // gündüz her sabah normal hızda başlar, gece son seçimi hatırlar
    bas(this.$.hiz, () => { const g = this.g; g.hizli = !g.hizli; if (g.phase !== 'gunduz') this.geceHiz = g.hizli; g.S.flags.o_hiz = 1; this.ses.play('dugme'); }); this.g.on('phase', (p) => { if (p === 'aksam') this.g.hizli = !!this.geceHiz; if (p === 'gunduz') this.g.hizli = false; });
    this.$.isler.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); e.stopPropagation(); if (!b || this.modal || this.yeniKapandi()) return; this.ses.play('dugme'); this.yapi(b.dataset.i); });
    // beceriler savaşta hızlı tepki vermeli: basınca çalışır
    this.$.kor.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.ses.ac(); this.beceri('kral'); });
    const g = this.g; g.on('res', (k) => { if (!k) return; const e = this.$.res[k]; e.classList.remove('zip'); void e.offsetWidth; e.classList.add('zip'); }); g.on('need', (id, L) => { ['w', 's', 'g'].forEach((k, i) => { if (L[i] > 0) { const e = this.$.res[k]; e.classList.remove('yok'); void e.offsetWidth; e.classList.add('yok'); } }); });
    g.on('hearthHit', () => { const e = this.$.ocak; if (e.classList.contains('vur')) return; e.classList.add('vur'); setTimeout(() => e.classList.remove('vur'), 420); });
  }
  // konuşma ya da pencere yeni kapandıysa son dokunuş arkadaki düğmeye geçmesin (yürümek serbest)
  // konuşmayı geçerken aynı yere art arda inen parmak yapı açıp para harcamasın
  ayniYer(x, y) { const q = this.sonDok; if (!q || Date.now() - q.t > 3000 || q.n > 2 || Math.hypot(x - q.x, y - q.y) > 70) return false; q.t = Date.now(); q.n++; return true; }
  yeniKapandi() { return Date.now() - (this.kt || 0) < 500; }
  koyeDon() { const g = this.g; if (!g.koyeDon() && !g.donus && !g.kingDown) { this.ses.play('koy', .5, .6); this.bildir('Yakında düşman var, önce uzaklaş', ik('kafa')); } }
  beceri(h) { const g = this.g, k = h === 'kral'; if (k ? g.useKing() : g.useHero(h)) return this.onBeceri?.(h); const u = k ? g.king : g[h]; if (g.paused || this.modal || !u || u.dead || (k ? g.kingDown || g.S.charge < 1 : u.sk > 0)) return; this.ses.play('koy', .5, .6); this.bildir('Menzilde düşman yok', ik('goz')); }
  // ---------- kontrol ----------
  kol() {
    const d = document.getElementById('dokun'), k = document.getElementById('kol'), t = k.firstElementChild, J = this.g.joy; let id = null, bx = 0, by = 0, px = 0, py = 0, pt = 0, uz = 0; const R = 46;
    const set = (x, y) => { let dx = x - bx, dy = y - by; const m = Math.hypot(dx, dy); if (m > R * 1.5) { bx = x - dx / m * R * 1.5; by = y - dy / m * R * 1.5; k.style.left = bx + 'px'; k.style.top = by + 'px'; dx = x - bx; dy = y - by; } const c = Math.min(1, R / (m || 1)); t.style.transform = `translate(${dx * c}px,${dy * c}px)`; J.x = Math.max(-1, Math.min(1, dx / R)); J.y = Math.max(-1, Math.min(1, dy / R)); };
    const son = () => { id = null; J.x = J.y = 0; J.on = false; k.hidden = true; }; this.kolSon = son;
    d.addEventListener('pointerdown', (e) => { this.ses.ac(); if (id !== null || this.kilit) return; id = e.pointerId; px = e.clientX; py = e.clientY; pt = performance.now(); uz = 0; try { d.setPointerCapture(id); } catch { /* yok say */ } bx = e.clientX; by = e.clientY; k.hidden = false; k.style.left = bx + 'px'; k.style.top = by + 'px'; t.style.transform = ''; J.on = true; });
    d.addEventListener('pointermove', (e) => { if (e.pointerId === id) { uz = Math.max(uz, Math.hypot(e.clientX - px, e.clientY - py)); set(e.clientX, e.clientY); } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) d.addEventListener(n, (e) => { if (e.pointerId !== id) return; const kisa = n === 'pointerup' && uz < 12 && performance.now() - pt < 300; son(); if (kisa) this.dokunma(px, py); });
    for (const n of ['touchstart', 'touchmove']) d.addEventListener(n, (e) => e.preventDefault(), { passive: false }); document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('contextmenu', (e) => e.preventDefault());
    const T = {}, M = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }, yap = () => { if (id !== null) return; let x = 0, y = 0; if (!this.kilit) for (const c in T) if (T[c]) { x += M[c][0]; y += M[c][1]; } const m = Math.hypot(x, y) || 1; J.x = x / m; J.y = y / m; };
    addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; if (M[e.code]) { T[e.code] = 1; yap(); e.preventDefault(); } if (e.repeat) return; if (!this.modal && this.dokunAcik?.()) { if (e.code === 'KeyM') this.harita(); if (e.code === 'KeyO') this.ordu(); if (e.code === 'KeyE' && !this.$.yakin.hidden) this.yakinAc(); } if (e.code === 'Space' && !this.modal) { e.preventDefault(); this.beceri('kral'); } if (/^Digit[1-4]$/.test(e.code)) { const h = Object.keys(this.yollar)[+e.code[5] - 1]; if (h) this.beceri(h); } if ((e.code === 'Space' || e.code === 'Enter') && this.ileri) { e.preventDefault(); this.ileri(); } });
    addEventListener('keyup', (e) => { if (M[e.code]) { T[e.code] = 0; yap(); } }); addEventListener('blur', () => { for (const c in T) T[c] = 0; son(); });
  }
  kilitle(on) { this.kilit = on; if (on) this.kolSon(); }
  // Oyunu durduran pencere; kapanınca hepsi geri açılır
  ac(node, { dur = true } = {}) { this.ust.append(node); this.modal++; this.kilitle(true); if (dur) { this.durSay = (this.durSay || 0) + 1; this.g.paused = true; } node._dur = dur; return node; }
  kapa(node) { if (node._kapali || !node.isConnected) return; node._kapali = true; node.remove(); this.kt = Date.now(); this.modal--; if (node._dur && --this.durSay === 0) this.g.paused = false; if (!this.modal) this.kilitle(false); }
  sifirla() { this.ust.replaceChildren(); this.modal = 0; this.durSay = 0; this.ileri = null; this.beceriGizli = false; this.gunAcik = false; this.hud.classList.remove('sus', 'ilk'); this.kilitle(false); this.balonKapat(); this.gorev(null); }
  // Sahne sırasında kralı durdurur; dönen işlev serbest bırakır
  perdeSiz(dur = false) { const n = this.ac(el('<div style="pointer-events:none"></div>'), { dur }); return () => this.kapa(n); }
  jenerik(S) { return new Promise(r => { const n = this.ac(el(`<div class="kartlar"><h2>Son Taç</h2><p>Hikâye burada bitti, nöbet bitmedi.</p><p>${S.kills.toLocaleString("tr")} iskelet uykusuna döndü.<br>${Object.values(S.b).filter(Boolean).length} yapı ayakta. Ocak hâlâ yanıyor.</p><button class="dug">Nöbete devam et</button></div>`)); n.querySelector('.dug').onclick = () => { this.ses.play('dugme'); this.kapa(n); r(); }; }); }
  hudGoster(on) { this.hud.hidden = false; this.hud.classList.toggle('gizli', !on); }

  // ---------- sürekli güncelleme ----------
  tick(dt) {
    const g = this.g, S = g.S, $ = this.$; if (!S) return; this.tk = (this.tk || 0) - dt;
    for (const k in this.goster) { const a = Math.floor(S.res[k] + .001), b = this.goster[k]; if (a !== b) { const d = a - b; this.goster[k] = Math.abs(d) < 3 ? a : b + Math.trunc(d * Math.min(1, dt * 9)) + Math.sign(d); $.res[k].lastElementChild.textContent = this.goster[k]; } }
    const gece = g.phase === 'gece' || g.phase === 'aksam', dusman = g._E?.some(u => !u.asleep && !u.yield && Math.hypot(u.x - g.king.x, u.z - g.king.z) < 15), savas = g.phase === 'gece' || dusman;
    if (g.king) { const p = g.kingDown ? 0 : Math.max(0, g.king.hp / g.king.max); if (Math.abs(p - this.kp) > .004 || this.kp === undefined) { this.kp = p; $.kral.style.setProperty('--p', p.toFixed(3)); $.kral.style.setProperty('--kc', p < .3 ? '#e8453a' : p < .6 ? '#f0a833' : '#79d14b'); } }
    // beceriler
    const bg = savas && (S.flags.skill || Object.keys(this.yollar).length) && !this.beceriGizli; if ($.bec.hidden === !!bg) $.bec.hidden = !bg; $.kor.hidden = !S.flags.skill;
    if (bg) { const c = S.charge, r = c >= 1; if (this.kc !== c) { this.kc = c; $.kor.style.setProperty('--b', (1 - c).toFixed(3)); $.kor.classList.toggle('hazir', r); } for (const h in this.yollar) { const u = g[h], e = this.yollar[h], olu = !u || !!u.dead, k = olu ? 0 : Math.max(0, (u.sk || 0) / D.HERO[h].cd), y = olu ? 'x' : k > 0 ? Math.ceil(u.sk) : ''; if (e.k !== k) { e.k = k; e.b.style.setProperty('--b', k.toFixed(3)); } if (e.y !== y) { e.y = y; e.t.textContent = y === 'x' ? 'Yaralı' : y; e.b.classList.toggle('olu', olu); e.b.classList.toggle('hazir', y === ''); } } }
    if (this.tk > 0) return; this.tk = .1;
    const gn = D.BOLUM && S.day > D.LAST ? `${S.day}. nöbet` : gece ? `${S.day}. gece` : `${S.day}. gün`; if (this.gn !== gn) { this.gn = gn; $.gun.textContent = gn; } if (this.gnG !== gece) { this.gnG = gece; this.hud.classList.toggle('gece', gece); this.ust.classList.toggle('gece', gece); } this.hud.classList.toggle('pencere', this.modal > 0 && !!this.ust.querySelector('.sayfa, .kartlar'));
    const acik = this.dokunAcik?.() && !this.beceriGizli, sv = acik && g.phase === 'gunduz'; if ($.saat.hidden === !!sv) $.saat.hidden = !sv; if (sv) { const k = Math.ceil(g.kalan()), dur = !!g.saatDur?.() && !this.modal, t = `${k / 60 | 0}:${String(k % 60).padStart(2, '0')}`; if (this.sd !== dur) { this.sd = dur; $.saat.classList.toggle('dur', dur); $.saat.firstElementChild.outerHTML = ik(dur ? 'dur' : 'gunes'); this.st = null; } if (this.st !== t) { this.st = t; $.saat.lastElementChild.textContent = t; $.saat.classList.toggle('az', k <= 35 && !dur); $.saat.style.setProperty('--p', (1 - g.kalan() / g.gunBoy()).toFixed(3)); } }
    if ($.yan.hidden === !!acik) $.yan.hidden = !acik; if (acik) { const uzak = Math.hypot(g.king.x, g.king.z) > 27 && !dusman && !g.kingDown; if ($.yDon.hidden === uzak) $.yDon.hidden = !uzak; const kv = !!S.b.kisla; if ($.yOrdu.hidden === kv) $.yOrdu.hidden = !kv; $.yOrdu.classList.toggle('parlat', kv && sv && !S.flags.o_orduac); if ($.yHarita.hidden !== gece) $.yHarita.hidden = gece; $.yHarita.classList.toggle('parlat', sv && S.day > 1 && !S.flags.o_harita); if (kv) { const t = '' + g.askerler().length; if (this.ot !== t) { if (this.ot) { $.yOrdu.classList.remove('zip2'); void $.yOrdu.offsetWidth; $.yOrdu.classList.add('zip2'); } this.ot = t; $.yOrdu.lastElementChild.textContent = t; } } }
    const N = g.night, gb = g.phase === 'gece'; if ($.gece.hidden === gb) $.gece.hidden = !gb; $.gorev.classList.toggle('sakla', gb); $.gorev.hidden = gb || !this.gv; const hv = acik && S.flags.ilk && g.phase !== 'aksam'; if ($.hiz.hidden === !!hv) $.hiz.hidden = !hv; if (this.hz !== g.hizli) { this.hz = g.hizli; $.hiz.classList.toggle('on', !!g.hizli); } this.isler(acik && !gb);
    if (gb && N) { const kal = Math.max(0, N.total - N.dead); this.bar($.dus, kal / N.total, kal + ' düşman'); this.bar($.ocak, g.hearthHp / g.hearthMax(), Math.ceil(g.hearthHp)); const b = g.bossU && !g.bossU.dead && !g.bossU.yield ? g.bossU : null; $.pat.hidden = !b; if (b) { this.bar($.pat, b.hp / b.max, b.ad || D.ENEMY[b.ty].ad); const s = IM(PATRON[b.ty]); if (this.ps !== s) { this.ps = s; $.pat.querySelector('img').src = s; } } }
    const yk = acik && !this.modal && !dusman && !g.kingDown && g.phase === 'gunduz' ? this.yakinYapi() : null, yt = yk ? yk.id + yk.t : ''; if (this.yt !== yt) { this.yt = yt; $.yakin.hidden = !yk; if (yk) $.yakin.innerHTML = `<img src="${IM(BIK[yk.id] || yk.id)}" alt="">${yk.t}`; } if (yk) $.yakin.classList.toggle('parlat', (yk.id === 'demirci' && !S.flags.g_demirci) || (yk.id === 'pazar' && !S.flags.o_pazar) || (!S.flags.o_yapi && yk.t.startsWith('Geliştir')));
    this.yon(gb);
  }
  // kralın yanındaki yapı için kısa yol düğmesi
  // süren inşaatlar: nerede olursan ol kalan süreyi gör, dokununca levhası açılır
  isler(on) {
    const g = this.g, L = on ? g.S.insa : [], n = Math.min(L.length, g.ekip()), E = this.$.isler, y = L.map(q => q.id).join() + n; if (this.isy !== y) { this.isy = y; E.hidden = !L.length; E.innerHTML = L.slice(0, n).map(q => `<button data-i="${q.id}"><img src="${IM(BIK[q.id] || q.id)}" alt="${D.BUILD[q.id].ad}"><span></span><u><i></i></u></button>`).join('') + (L.length > n ? `<button class="sirada" data-i="${L[n].id}">+${L.length - n} sırada</button>` : ''); }
    for (let i = 0; i < n; i++) { const q = L[i], b = E.children[i], t = g.saha[q.id]?.dur ? 'Düşman var' : sureYaz(q.T - q.t); if (b._t !== t) { b._t = t; b.children[1].textContent = t; b.lastElementChild.firstElementChild.style.transform = `scaleX(${Math.min(1, q.t / q.T).toFixed(3)})`; } b.classList.toggle('hiz', g.saha[q.id]?.hiz > 1); }
  }
  yakinYapi() {
    const g = this.g, k = g.king; let y = null, m = 1e9; for (const id in { ...g.builds, ...g.saha }) { const b = D.BUILD[id], [x, z] = b.wall ? b.pad : [b.x, b.z], d = Math.hypot(k.x - x, k.z - z) - (b.r || 1); if (d < 2.7 && d < m) { m = d; y = id; } } if (!y) return null;
    const b = D.BUILD[y], t = (g.S.b[y] && { demirci: 'Demirci', pazar: 'Pazar', kisla: 'Kışla' }[y]) || (g.insada(y) ? `Hemen bitir: ${g.insaDurum(y).altin} altın` : '') || (b.wall && g.onarFiyat(b.wall) ? 'Suru onar' : g.durum(y).hazir ? `Geliştir: ${b.ad}` : null); return t && { id: y, t };
  }
  yakinAc() { const y = this.yakinYapi(); if (!y || this.modal) return; this.ses.play('dugme'); this.g.S.flags.o_yapi = 1; if (y.id === 'demirci' && !this.g.durum(y.id).hazir) this.demirci(); else if (y.id === 'pazar' && !this.g.durum(y.id).hazir) this.pazar(); else this.yapi(y.id); }
  bar(e, p, t) { p = Math.max(0, Math.min(1, p)); if (e.p !== p) { e.p = p; e.querySelector('i').style.transform = `scaleX(${p.toFixed(3)})`; } if (e.tx !== t) { e.tx = t; e.querySelector('b').textContent = t; } }
  yon(gb) { // ekran dışındaki tehlikeyi (gece) ya da görevin yerini (gündüz) kenarda göster
    const g = this.g, L = {}, W = innerWidth, H = innerHeight, G = !this.modal && !g.cs && g.guide ? (typeof g.guide === 'function' ? g.guide() : g.guide) : null;
    if (gb && !this.modal) { for (const u of g._E || []) if (u.lane && !u.yield) { const p = this.ekran(u.x, 1, u.z), q = L[u.lane], ic = p.x > 14 && p.x < W - 14 && p.y > 120 && p.y < H - 10, h = Math.hypot(u.x, u.z); if (!q || h < q.h) L[u.lane] = { p, h, ic: ic || q?.ic }; else if (ic) q.ic = true; } if (g.hearthHit > 0) { this.ov = 14; } if ((this.ov = (this.ov || 0) - 1) > 0) { const p = this.ekran(0, 1, 0); L.ocak = { p, h: 0, ic: p.x > 10 && p.x < W - 10 && p.y > 100 && p.y < H - 20 }; } }
    if (G) { const p = this.ekran(G[0], 1, G[1]), t = g.e.target; L.hedef = { p: { x: W / 2 + (G[0] - t.x) * 40, y: H * .46 + (G[1] - t.z) * 30 }, ic: !p.ark && p.x > 20 && p.x < W - 20 && p.y > 110 && p.y < H - 40 }; }
    let B = null; for (const k of ['N', 'E', 'W', 'ocak', 'hedef']) { const q = L[k], e = this.yonler[k]; if (!q || q.ic) { if (e) e.hidden = true; continue; } const n = e || (this.yonler[k] = this.hud.appendChild(el(`<div class="yon ${{ ocak: 'ates', hedef: 'altin' }[k] || ''}"><i></i>${k === 'hedef' ? '<b></b>' : ik(k === 'ocak' ? 'alev' : 'kafa')}</div>`))); n.hidden = false; if (k === 'hedef' && n.im !== this.gik) { n.im = this.gik; n.lastElementChild.innerHTML = simge(this.gik || 'bayrak'); }
      const cx = W / 2, cy = H * .46, dx = q.p.x - cx, dy = q.p.y - cy, sx = (cx - 34) / Math.abs(dx || 1), sy = (dy < 0 ? cy - (H < 500 ? 100 : 172) : H - cy - (H < 500 ? 70 : 130)) / Math.abs(dy || 1), s = Math.min(sx, sy), [x, y] = this.kacin(cx + dx * s, cy + dy * s, B ||= this.engeller()); n.style.transform = `translate(${x}px,${y}px)`; n.firstElementChild.style.transform = `rotate(${Math.atan2(dx, -dy)}rad)`; }
  }
  // işaretler düğmelerin, çubukların ve balonun üstüne binmesin
  engeller() { const L = []; for (const e of [...this.hud.querySelectorAll('button,.gecebar'), this.bn]) { const b = e?.isConnected && e.getBoundingClientRect(); if (b?.width) L.push(b); } return L; }
  kacin(x, y, L, r = 29) { const W = innerWidth, H = innerHeight, dolu = (x, y) => L.some(b => x > b.left - r && x < b.right + r && y > b.top - r && y < b.bottom + r); if (!dolu(x, y)) return [x, y]; for (let d = 8; d < 260; d += 8) for (let i = 0; i < 16; i++) { const u = x + Math.cos(i * Math.PI / 8) * d, v = y + Math.sin(i * Math.PI / 8) * d; if (u > 30 && u < W - 30 && v > 92 && v < H - 30 && !dolu(u, v)) return [u, v]; } return [x, y]; }
  ekran(x, y, z) { const v = (this._v ||= this.g.e.target.clone()).set(x, y, z).project(this.g.e.cam); return { x: (v.x * .5 + .5) * innerWidth, y: (-v.y * .5 + .5) * innerHeight, ark: v.z > 1 }; }
  // toplanan ganimet: konuşma balonu yerine olduğu yerde yükselen yazı
  kazanc(x, y, z, o) { const p = this.ekran(x, y, z), n = el(`<div class="kazanc">${Object.entries(o).filter(([, v]) => Math.round(v) > 0).map(([k, v]) => `<b class="${k}">+${Math.round(v)} ${{ w: 'odun', s: 'taş', g: 'altın' }[k]}</b>`).join('')}</div>`); n.style.left = Math.max(60, Math.min(innerWidth - 60, p.x)) + 'px'; n.style.top = Math.max(150, Math.min(innerHeight - 120, p.y)) + 'px'; this.hud.append(n); setTimeout(() => n.remove(), 2100); }
  kahramanlar() { // sağ alttaki yoldaş düğmeleri
    const S = this.g.S; for (const h in this.yollar) this.yollar[h].b.remove(); this.yollar = {}; ['ece', 'boran', 'mira', 'kuzgun'].filter(h => S.heroes[h] && S.flags['y_' + h]).forEach((h, i) => { const a = (187 - i * 37) * Math.PI / 180, R = 94, b = el(`<button class="yol" aria-label="${D.HERO[h].ad}: ${D.HERO[h].yet}" style="transform:translate(${Math.cos(a) * R}px,${-Math.sin(a) * R}px)"><img src="${yuz(h)}" alt=""><span class="t"></span>${this.g.gorevi(h) >= 0 && this.g.kendi !== false ? `<i class="oto">${ik('oto')}</i>` : ''}</button>`); b.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.ses.ac(); this.beceri(h); }); this.$.bec.append(b); this.yollar[h] = { b, t: b.querySelector('.t') }; });
  }
  isaretle(h, on) { const e = h === 'kral' ? this.$.kor : this.yollar[h]?.b; e?.classList.toggle('isaret', on); }
  gorev(o) { // {ikon, yazi, say:[a,b], tamam}
    const e = this.$.gorev; if (!o) { this.gv = null; e.hidden = true; return; } this.gik = o.ikon; const key = o.ikon + o.yazi, s = o.say; if (this.gv !== key) { this.gv = key; e.innerHTML = `${simge(o.ikon)}<span></span><i></i>`; e.classList.remove('yeni', 'tamam'); void e.offsetWidth; e.classList.add('yeni'); this.gs = null; }
    const t = s ? `${s[0]}/${s[1]}` : ''; if (this.gs !== t) { this.gs = t; e.querySelector('span').innerHTML = o.yazi + (s ? ` <em>${t}</em>` : ''); e.lastElementChild.style.transform = `scaleX(${s ? Math.min(1, s[0] / s[1]) : 0})`; } if (o.tamam) e.classList.add('tamam');
  }

  // ---------- konuşma ve hikâye ----------
  async konus(L, { dur = false, gec = true } = {}) {
    this.hud.classList.add('sus'); this.balonKapat(true);
    const n = this.ac(el(`<div class="konus" role="dialog" aria-live="polite">${gec && L.length > 1 ? '<button class="gec">Geç</button>' : ''}<div></div></div>`), { dur }), w = n.lastElementChild; let atla = false, coz; this.gecDugme(n.querySelector('.gec'), () => { atla = true; coz?.(); });
    const son = Date.now(); let once = null; for (const [k, metin] of L) {
      if (atla) break; const [ad, un] = KISI[k], yeni = once !== k; once = k; if (yeni) this.onSoz?.(k); w.className = (k === 'aras' ? 'aras' : 'sag') + (SOGUK[k] ? ' s2' : ''); w.innerHTML = `<div class="kutu ${SOGUK[k] ? 'soguk' : ''} ${yeni ? 'giris' : ''}"><img class="yuz" src="${yuz(k)}" alt=""><div class="isim">${ad}${un ? `<small>${un}</small>` : ''}</div><p><span></span><s></s></p><span class="dvm">Devam etmek için dokun</span></div>`; const a = w.querySelector('p span'), b = w.querySelector('p s'), dv = w.querySelector('.dvm'); dv.style.visibility = 'hidden'; b.textContent = metin;
      await new Promise(r => { let i = 0, bit = false, t0 = performance.now(), gecti = 0; coz = () => { bit = true; r(); }; const f = (t) => { if (bit) return; const m = Math.min(metin.length, (t - t0) / 24 | 0); if (m !== i) { i = m; a.textContent = metin.slice(0, i); b.textContent = metin.slice(i); } if (i < metin.length) requestAnimationFrame(f); else { dv.style.visibility = ''; gecti = t; } }; requestAnimationFrame(f);
        const il = (e) => { if (e?.clientX) this.sonDok = { x: e.clientX, y: e.clientY, t: Date.now(), n: 0 }; if (Date.now() - son < 400) return; if (i < metin.length) { i = metin.length; a.textContent = metin; b.textContent = ''; t0 = -1e9; dv.style.visibility = ''; } else { this.ses.play('dugme', .5); bit = true; r(); } }; n.onclick = il; this.ileri = il; });
    }
    this.onSoz?.(null); this.ileri = null; this.kapa(n); this.hud.classList.remove('sus'); this.balonSira();
  }
  gecDugme(b, f) { let t = 0; b?.addEventListener('click', (e) => { e.stopPropagation(); this.ses.play('dugme'); if (Date.now() - t < 2500) return f(); t = Date.now(); b.textContent = 'Hepsini geç?'; b.classList.add('emin'); setTimeout(() => { if (b.isConnected && Date.now() - t >= 2400) { b.textContent = 'Geç'; b.classList.remove('emin'); } }, 2500); }); }
  async perde(P) { // tam ekran hikâye panelleri
    const n = this.ac(el('<div class="perde"><div></div><div class="golge"></div><button class="gec">Geç</button></div>')), k = n.firstElementChild; let atla = false, r0; this.gecDugme(n.querySelector('.gec'), () => { atla = true; r0?.(); }); let img = null;
    for (const [src, metin] of P) { if (atla) break; if (src !== img) { img = src; k.append(el(`<div class="resim" style="background-image:url(img/${src}.jpg)"></div>`)); if (k.children.length > 2) k.firstElementChild.remove(); } n.querySelectorAll('p,.dvm').forEach(e => e.remove()); n.append(el(`<p>${metin}</p>`), el('<span class="dvm">Devam etmek için dokun</span>')); await new Promise(r => { r0 = r; const t = Date.now(), il = () => { if (Date.now() - t > 450) { this.ses.play('dugme', .5); r(); } }; n.onclick = il; this.ileri = il; }); }
    this.ileri = null; n.style.transition = 'opacity .6s'; n.style.opacity = 0; await bekle(550); this.kapa(n);
  }
  karart(f) { const n = el('<div class="karar"></div>'); this.ust.append(n); return bekle(300).then(() => { f(); setTimeout(() => n.remove(), 420); return bekle(200); }); } // sahne geçişi
  duyuru(b, alt = '', { s = 2.6, soguk, as } = {}) { this.ust.querySelector('.duyuru')?.remove(); const n = el(`<div class="duyuru ${soguk ? 'soguk' : ''}${as ? ' as' : ''}" style="--s:${s}s"><h2>${b}</h2>${alt ? `<p>${alt}</p>` : ''}</div>`); this.ust.append(n); return bekle(s * 1000).then(() => n.remove()); }
  // Balon sırası: okunmakta olan söz silinmez, yenisi bekler; vakti geçen ipucu hiç çıkmaz. acil: savaş uyarısının önemi (1-3), yol: yol gösteren söz
  balon(k, metin, sn = 5.5, { acil, yol } = {}) {
    const b = this.bn, t = Date.now(); if (b?.isConnected && !b._cik) { if (b._metin === metin) return b; const enaz = Math.min(b._sn, (acil || 0) > (b._acil || 0) && !b._yol ? 1.2 : Math.max(b._acil > 2 ? 4 : 2.6, b._metin.length * .055)) * 1000; if (t - b._t < enaz) { const q = { k, metin, sn, yol, acil, son: t + (yol ? 15000 : 5000) }; this.bs = (this.bs || []).filter(s => s.son > t && s.metin !== metin); this.bs.push(q); this.bs.sort((x, y) => (y.acil || 0) - (x.acil || 0)); clearTimeout(this.bt); this.bt = setTimeout(() => this.balonBit(), enaz - (t - b._t)); return b; } }
    clearTimeout(this.bt); b?.remove(); const n = this.bn = el(`<div class="balon ${this.g.phase === 'gece' || !this.$.bec.hidden ? 'yuk' : ''}"><img src="${yuz(k)}" alt=""><p>${metin}</p></div>`); if (this.g.phase === 'gece') sn = Math.max(6, sn); Object.assign(n, { _t: t, _sn: sn, _metin: metin, _yol: yol, _acil: acil, _k: k }); this.ust.prepend(n); this.bt = setTimeout(() => this.balonBit(), sn * 1000); return n;
  }
  balonBit() { const n = this.bn; clearTimeout(this.bt); if (n) { n._cik = 1; n.classList.add('cik'); setTimeout(() => n.remove(), 300); } this.bt = setTimeout(() => this.balonSira(), 320); }
  balonSira() { if (this.modal || (this.bn?.isConnected && !this.bn._cik)) return; const t = Date.now(); let q; while ((q = this.bs?.shift())) if (q.son > t) return this.balon(q.k, q.metin, q.sn, q); }
  balonKapat(sakla) { const b = this.bn, t = Date.now(); clearTimeout(this.bt); this.bs = sakla ? (this.bs || []).filter(q => q.yol) : []; if (sakla && b?.isConnected && b._yol && !b._cik && t - b._t < 2600) this.bs.unshift({ k: b._k, metin: b._metin, sn: b._sn, yol: 1 }); for (const q of this.bs) q.son = t + 40000; b?.remove(); }
  el(metin) { const n = el(`<div class="el"><div class="cember">${ik('el')}</div><p>${metin}</p></div>`); this.ust.append(n); return () => n.remove(); }
  async katildi(h) { const d = D.HERO[h]; this.ses.play('seviye'); const n = this.ac(el(`<div class="katil"><img class="por" src="${yuz(h)}" alt=""><h2>${d.ad} katıldı!</h2><p>${{ ece: 'Uzaktan ok atar, kralın yanından ayrılmaz.', boran: 'Balyozuyla ön safta durur, düşmanı sersemletir.', mira: 'Kor topları fırlatır, kalabalığı tutuşturur.', kuzgun: 'Gölgeden gölgeye atlar, çok hızlı vurur.' }[h]}</p><div class="yet">${ik({ boran: 'patlama', mira: 'alev', kuzgun: 'kilic', ece: 'cokok' }[h])}Yeteneği: ${d.yet}</div><button class="dug">Hoş geldin</button></div>`)); await new Promise(r => { n.querySelector('.dug').onclick = r; this.ileri = r; }); this.ileri = null; this.ses.play('dugme'); this.kapa(n); }

  // ---------- kart seçimi ----------
  kartlar(ozet = '') { // karta dokun: seçilir; alttaki düğme onaylar
    const S = this.g.S, H = Object.keys(D.CARDS).filter(k => (S.cards[k] || 0) < D.CARDS[k].max && (!D.CARDS[k].need || S.flags[D.CARDS[k].need]) && (k !== 'kan' || S.day > 1)), sec = []; if (S.sec?.every(k => H.includes(k))) sec.push(...S.sec); else if (S.day === 1) sec.push('keskin', 'can', 'cift'); else while (sec.length < 3 && H.length) { const i = Math.random() * H.length | 0; sec.push(H.splice(i, 1)[0]); }
    if (!S.sec) { S.sec = sec; this.g.save(); } this.hud.classList.add('sus'); // aynı üç kart, oyun kapanıp açılsa da değişmez
    return new Promise(r => { this.ses.play('kart'); const n = this.ac(el(`<div class="kartlar secme"><h2>Kor üç yol gösteriyor</h2>${ozet ? `<p class="ozet">${ozet}</p>` : ''}<p>Bir güç seç, hep seninle kalsın.</p>${sec.map(k => { const c = D.CARDS[k], v = S.cards[k] || 0; return `<button class="kart" data-k="${k}"><span class="mad">${simge(c.ik)}</span><div><b>${c.ad}</b><span>${c.ac}</span><div class="pul">${Array.from({ length: c.max }, (_, i) => `<i class="${i < v ? 'd' : i === v ? 'y' : ''}"></i>`).join('')}</div></div></button>`; }).join('')}<button class="dug al" disabled>Bir karta dokun</button></div>`)); let ok = false, secili = null; const t0 = Date.now(), L = [...n.querySelectorAll('.kart')], al = n.querySelector('.al');
      L.forEach(b => b.onclick = () => { if (ok || Date.now() - t0 < 700) return; secili = b; this.ses.play('dugme'); L.forEach(q => q.classList.toggle('isaretli', q === b)); al.disabled = false; al.textContent = `${D.CARDS[b.dataset.k].ad}: bunu al`; });
      al.onclick = async () => { if (ok || !secili) return; ok = true; const k = secili.dataset.k; S.cards[k] = (S.cards[k] || 0) + 1; delete S.sec; this.ses.play('seviye'); al.style.visibility = 'hidden'; L.forEach(q => q.classList.add(q === secili ? 'secili' : 'diger')); await bekle(520); this.kapa(n); this.hud.classList.remove('sus'); r(k); }; });
  }
  // ---------- levhalar ----------
  levha(html, orta, dur = true) {
    const n = this.ac(el(`<div class="ortu ${orta ? 'orta' : ''}"><div class="sayfa" role="dialog">${html}</div></div>`), { dur }), s = n.firstElementChild, k = s.querySelector(':scope > .kapat'), h = s.querySelector(':scope > h2'), t0 = Date.now();
    if (k) { const b = el('<header class="bas"></header>'); s.prepend(b); s.classList.add('bl'); if (h) b.append(h); b.append(k); } // başlık ve Kapat kaydırınca da yerinde kalır
    n.addEventListener('click', (e) => { if (Date.now() - t0 < 350) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); return n; // açan dokunuşun ikincisi içerideki düğmeye basmasın
  }
  // kralın değerleri ve seçtiği güçler
  kralLevha() {
    const g = this.g, S = g.S, s = g.stat(), K = Object.keys(D.CARDS).filter(k => S.cards[k]), L = [['Can', `${Math.ceil(Math.max(0, g.king.hp))} / ${Math.round(g.king.max)}`], ['Ok hasarı', Math.round(s.dmg)], ['Saniyede atış', ondalik(s.rate)], ['Her atışta ok', s.multi], ['Kritik vuruş (2 kat hasar)', '%' + Math.round(s.crit * 100)], ['Saniyede iyileşme', ondalik(s.regen)], ['Savaşta düşen düşman', S.kills]];
    const e = this.sayfaAc(`<button class="kapat" aria-label="Kapat">${ik('kapat')}</button><h2>Kral Aras</h2><p class="alt">Gücün Kor’un yollarından, demirciden ve kaleden gelir.</p><div class="ozel">${L.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div><h3>Seçtiğin güçler</h3>${K.length ? `<div class="guclar">${K.map(k => { const c = D.CARDS[k], v = S.cards[k]; return `<div><span class="mad">${simge(c.ik)}</span><p><b>${c.ad}${v > 1 ? ` <em>${v} kez</em>` : ''}</b>${c.ac}</p></div>`; }).join('')}</div>` : '<p class="not sol">Her şafakta Kor üç yol gösterir, birini seçersin.</p>'}`, 'krals'); return e.son;
  }
  geceLevha() {
    const S = this.g.S, n = S.day, w = D.gece(n), y = {}; for (const [, l, t, c] of w) (y[l] ||= {})[t] = (y[l]?.[t] || 0) + c;
    return new Promise(r => { const e = this.levha(`<h2>${n}. gece</h2><p class="alt">Geceye ${Math.ceil(this.g.kalan())} saniye var, kendiliğinden başlar. Düşman şu yönlerden gelecek:</p><div class="kol2">${['N', 'E', 'W'].filter(l => y[l]).map(l => `<div class="taraf"><b>${ik({ N: 'yukari', E: 'sagok', W: 'solok' }[l])}${D.YON[l]}</b>${Object.entries(y[l]).map(([t, c]) => D.ENEMY[t].boss ? `<span class="pt"><img src="${IM(PATRON[t])}" alt="">${D.ENEMY[t].ad}</span>` : `<span><img src="${IM(t)}" alt="${D.ENEMY[t].ad}">${c}</span>`).join('')}</div>`).join('')}</div><div class="dugs"><button class="dug sade">Şimdi başlasın</button><button class="dug">Tamam</button></div>`); const [a, b] = e.querySelectorAll('.dugs button'), bit = (v) => { this.ses.play('dugme'); this.kapa(e); r(v); }; a.onclick = () => bit(true); b.onclick = () => bit(false); e.onclick = (q) => q.target === e && bit(false); });
  }
  demirci() {
    const S = this.g.S; S.flags.g_demirci = 1; const e = this.levha(`<button class="kapat" aria-label="Kapat">${ik('kapat')}</button><h2>Demirci</h2><p class="alt">Altının: <span class="bakiye"><img src="${IM('altin')}" alt=""><b></b></span></p><div class="demir"></div>`); const L = e.querySelector('.demir'), deger = (k, n) => { const o = S.up[k]; S.up[k] = n; const s = this.g.stat(), v = k === 'dmg' ? Math.round(s.dmg) : k === 'hp' ? Math.round(s.hp) : k === 'rate' ? ondalik(s.rate) : k === 'axe' ? '%' + Math.round(s.gather * 100) : '%' + (100 + 15 * n); S.up[k] = o; return v; }, ciz = () => {
      e.querySelector('.bakiye b').textContent = Math.floor(S.res.g); L.innerHTML = Object.keys(D.FORGE).map(k => { const f = D.FORGE[k], l = S.up[k] || 0, tam = l >= f.max, p = Math.round(f.c * f.k ** l); return `<div><span class="mad">${simge(f.ik)}</span><div class="yz"><b>${f.ad}<em>${l ? l + '. sv' : ''}</em></b><span class="fark">${f.ne} <u>${deger(k, l)}</u>${tam ? '' : `${ik('sagok')}<i>${deger(k, l + 1)}</i>`}</span></div><button class="dug" data-k="${k}" ${tam || S.res.g < p ? 'disabled' : ''}>${tam ? 'Tamam' : `<img src="${IM('altin')}" alt="altın">${p}`}</button></div>`; }).join('');
      L.querySelectorAll('.dug').forEach(b => b.onclick = () => { const k = b.dataset.k, f = D.FORGE[k], l = S.up[k] || 0, p = Math.round(f.c * f.k ** l); if (S.res.g < p) return; S.res.g -= p; S.up[k] = l + 1; this.ses.play('insa'); if (k === 'hp') { this.g.king.max = this.g.stat().hp; this.g.king.hp = this.g.king.max; } if (k === 'hero') this.g.reviveHeroes(true); this.onDemir?.(k); ciz(); });
    }; ciz(); return new Promise(r => { const bit = () => { this.ses.play('dugme'); this.kapa(e); this.kaydet(); r(); }; e.querySelector('.kapat').onclick = bit; e.onclick = (q) => q.target === e && bit(); });
  }
  yardim() {
    const e = this.levha(`<button class="kapat" aria-label="Kapat">${ik('kapat')}</button><h2>Nasıl oynanır</h2><div class="yardim">
      <div><span class="g">${ik('el')}</span><p><b>Yürü:</b> Parmağını ekranın herhangi bir yerine koy, sürükle. Bilgisayarda W A S D.</p></div>
      <div><span class="g">${ik('ok')}</span><p><b>Savaş:</b> Kral yakındaki düşmana kendiliğinden ateş eder. Sen mesafeni koru.</p></div>
      <div><span class="g"><img src="${IM('odun')}" alt=""></span><p><b>Topla:</b> Ağacın, kütüğün, kayanın ya da altın damarının yanında dur. Biten kaynak başka bir yerde yeniden çıkar.</p></div>
      <div><span class="g"><img src="${IM('kule')}" alt=""></span><p><b>Kur:</b> Çerçeveli alanın içinde dur. Kaynakların kendiliğinden aktarılır, sonra ustalar işe başlar.</p></div>
      <div><span class="g">${ik('yukari')}</span><p><b>Geliştir:</b> Yapıya dokun. Gücünü gör, aynı yerden geliştir. Üstünde yeşil ok olan yapı hazır demektir.</p></div>
      <div><span class="g">${ik('cekic')}</span><p><b>İnşaat:</b> Kurmak ve geliştirmek zaman alır. Yanında durursan iki kat hızlanır. Her ev bir usta ekibi getirir, böylece aynı anda birkaç iş yürür.</p></div>
      <div><span class="g"><img src="${IM('oduncu')}" alt=""></span><p><b>Üretim:</b> Marangoz, maden ve evler sen başka iş yaparken de kaynak getirir.</p></div>
      <div><span class="g"><img src="${IM('pazar')}" alt=""></span><p><b>Pazar:</b> Altınla odun ve taş al, fazlasını sat.</p></div>
      <div><span class="g">${ik('harita')}</span><p><b>Harita:</b> Günler geçtikçe yeni bölgeler açılır. Altın, taş ve kristal madenleri oralarda.</p></div>
      <div><span class="g">${ik('ordu')}</span><p><b>Ordu:</b> Kışla zamanla asker yetiştirir. Onları birliklere ayır, başlarına kahraman koy, savunacakları yere bayrak dik.</p></div>
      <div><span class="g">${ik('ay')}</span><p><b>Gece:</b> Süre dolunca kendiliğinden gelir. Sağ üstteki saat kalan zamanı gösterir; duraklat işareti varsa süre işlemiyor demektir. Beklemek istemezsen 2× düğmesi zamanı hızlandırır.</p></div>
      <div><span class="g">${ik('tac')}</span><p><b>Kral:</b> Sol üstteki resmine dokun, canını, hasarını ve seçtiğin güçleri gör.</p></div>
      <div><span class="g">${ik('alev')}</span><p><b>Ocağı koru:</b> Kral düşerse birazdan kalkar. Ama Ulu Ocak sönerse gece kaybedilir.</p></div></div>`); return new Promise(r => { const bit = () => { this.ses.play('dugme'); this.kapa(e); r(); }; e.querySelector('.kapat').onclick = bit; e.onclick = (q) => q.target === e && bit(); });
  }
  ayarlar(menude) {
    const A = this.ayarV, e = this.levha(`<button class="kapat" aria-label="Kapat">${ik('kapat')}</button><h2>Ayarlar</h2><p class="alt durdu">Oyun durdu, seni bekliyor.</p><div class="ayar"><label><span>Müzik</span><input type="range" min="0" max="100" data-a="muzik"></label><label><span>Sesler</span><input type="range" min="0" max="100" data-a="efekt"></label><label><span>Görüntü</span><div class="secim">${[['oto', 'Otomatik'], ['yuksek', 'Yüksek'], ['orta', 'Orta'], ['dusuk', 'Hafif']].map(([k, t]) => `<button data-q="${k}" class="${A.kalite === k ? 'on' : ''}">${t}</button>`).join('')}</div></label><label class="otol"><input type="checkbox" ${A.kendi === false ? '' : 'checked'}><span>Birlik başındaki kahramanlar yeteneğini kendi kullansın</span></label></div><div class="dugs"><button class="dug sade" data-b="yardim">Nasıl oynanır</button>${menude ? '' : '<button class="dug koyu" data-b="menu">Ana menü</button>'}</div>`);
    e.querySelector('.otol input').onchange = (q) => { A.kendi = q.target.checked; this.ses.play('dugme'); this.onAyar?.('kendi'); }; e.querySelectorAll('input[type=range]').forEach(i => { const k = i.dataset.a; i.value = A[k] * 100; i.style.setProperty('--v', i.value + '%'); i.oninput = () => { A[k] = i.value / 100; i.style.setProperty('--v', i.value + '%'); this.ses.ayar({ muzik: A.muzik, efekt: A.efekt }); if (k === 'efekt') this.ses.play('koy'); this.onAyar?.(); }; }); e.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { A.kalite = b.dataset.q; e.querySelectorAll('[data-q]').forEach(q => q.classList.toggle('on', q === b)); this.ses.play('dugme'); this.onAyar?.('kalite'); });
    return new Promise(r => { const bit = () => { this.ses.play('dugme'); this.kapa(e); r(); }; e.querySelector('.kapat').onclick = bit; e.onclick = (q) => q.target === e && bit(); e.querySelector('[data-b=yardim]').onclick = () => { this.ses.play('dugme'); this.yardim(); }; const m = e.querySelector('[data-b=menu]'); if (m) m.onclick = () => { bit(); this.onMenu?.(); }; });
  }
  kaydet() { const g = this.g; if (g.phase === 'gunduz' && g.S.flags.ilk && g.S.flags.g1) g.save(); }
  sor(b, alt, evet, hayir) { return new Promise(r => { const e = this.levha(`<h2>${b}</h2><p class="alt">${alt}</p><div class="dugs"><button class="dug sade">${hayir}</button><button class="dug kirmizi">${evet}</button></div>`, true), [h, y] = e.querySelectorAll('.dugs button'), bit = (v) => { this.ses.play('dugme'); this.kapa(e); r(v); }; h.onclick = () => bit(false); y.onclick = () => bit(true); }); }
  menu(kayit) {
    return new Promise(r => { const n = this.ac(el(`<div class="tam menu"><div class="kapak"></div><div class="ad"><h1>Son Taç</h1><p>${kayit ? `${D.BOLUM(kayit.day)}, ${kayit.day}. gün` : 'Ateşin son koru sende. Geceyi atlat.'}</p><div class="dugs">${kayit ? '<button class="dug" data-b="devam">Devam et</button><button class="dug sade" data-b="yeni">Yeni oyun</button>' : '<button class="dug" data-b="yeni">Oyna</button>'}<div class="kucuk"><button class="dug koyu" data-b="yardim">Nasıl oynanır</button><button class="dug koyu" data-b="ayar">Ayarlar</button></div></div></div></div>`)); const kp = n.firstElementChild; for (let i = 0; i < 16; i++) kp.append(el(`<i class="koz" style="left:${Math.random() * 100}%;--x:${Math.random() * 120 - 60}px;animation-duration:${6 + Math.random() * 8}s;animation-delay:-${Math.random() * 14}s"></i>`));
      const bit = async (v) => { n.classList.add('cik'); setTimeout(() => this.kapa(n), 600); r(v); }; n.addEventListener('pointerdown', () => { this.ses.ac(); this.ses.music('menu'); }); n.onclick = async (e) => { const b = e.target.closest('[data-b]')?.dataset.b; if (!b) return; this.ses.ac(); this.ses.play('dugme'); if (b === 'devam') bit(b); if (b === 'yardim') this.yardim(); if (b === 'ayar') this.ayarlar(true); if (b === 'yeni' && (!kayit || await this.sor('Baştan mı?', `Kayıtlı oyunun (${kayit.day}. gün) silinecek.`, 'Sil ve başla', 'Vazgeç'))) bit(b); }; });
  }
  kayip(ip) { // true: baştan başla
    const d = this.g.S.day; return new Promise(r => {
      const n = this.ac(el(`<div class="son"><h2>Ocak söndü</h2><p>Ama külün içinde bir kor kaldı.</p><div class="ipucu">${ip}</div><button class="dug" data-s="dene">Yeniden dene<small>${d}. günden sürer, köyün durur</small></button><button class="dug koyu" data-s="bas">Yeniden başlat<small>1. günden, her şey sıfırlanır</small></button></div>`));
      n.onclick = async (e) => { const s = e.target.closest('[data-s]')?.dataset.s; if (!s) return; this.ses.play('dugme'); if (s === 'bas' && !await this.sor('Baştan başlansın mı?', `${d} günlük köyün ve kahramanların silinecek.`, 'Sil ve başla', 'Vazgeç')) return; this.kapa(n); r(s === 'bas'); };
    });
  }
}
Object.assign(UI.prototype, Panel);
