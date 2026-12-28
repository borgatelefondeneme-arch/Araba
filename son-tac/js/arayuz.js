// Arayüz: üst satır, görev şeridi, konuşmalar, kart seçimi, levhalar
import * as D from './veri.js';
import { ik, has } from './ikon.js';

const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const bekle = (ms) => new Promise(r => setTimeout(r, ms));
export const KISI = {
  aras: ['Aras', 'Kral'], ece: ['Ece', 'Korucu'], boran: ['Boran', 'Ayı Postlu'], mira: ['Mira', 'Kor Büyücüsü'], kuzgun: ['Kuzgun', 'Gölge'],
  kemikkral: ['Kemik Kral', ''], alaz: ['Alaz', 'İlk Kral'], gunluk: ['Alaz’ın Günlüğü', ''], yuzbasi: ['Kemik Yüzbaşı', ''], cadi: ['Buz Cadısı', ''],
};
const YUZ = { alaz: 'img/kemikkral.jpg', gunluk: 'img/kemikkral.jpg', yuzbasi: 'img/yuzbasi.jpg', cadi: 'img/cadi.jpg' }, SOGUK = { kemikkral: 1, alaz: 1, gunluk: 1, yuzbasi: 1, cadi: 1 };
const yuz = (k) => YUZ[k] || `img/${k}.jpg`, IM = (n) => `img/i/${n}.webp`;
export const BIK = { ocak: 'ocak', kule1: 'kule', kule2: 'kule', kuleE: 'kule', kuleW: 'kule', surN: 'sur', surE: 'sur', surW: 'sur', ev1: 'ev', ev2: 'ev', ev3: 'ev' };
const RESIM = new Set(['odun', 'tas', 'altin', 'kule', 'sur', 'ev', 'demirci', 'kisla', 'oduncu', 'maden', 'asevi', 'mancinik', 'degirmen', 'kale', 'sandik', 'kalkan', 'er', 'okcu', 'zirh', 'buyucu', 'kemikkral', 'asker']);
const simge = (n) => n === 'ocak' ? ik('alev') : RESIM.has(n) || !has(n) ? `<img src="${IM(n)}" alt="">` : ik(n);

export class UI {
  constructor(g, ses) {
    this.g = g; this.ses = ses; this.hud = document.getElementById('hud'); this.ust = document.getElementById('ust'); this.canAcik = false; this.goster = { w: 0, s: 0, g: 0 }; this.yollar = {}; this.yonler = {}; this.kur(); this.kol(); this.modal = 0;
  }
  kur() {
    this.hud.innerHTML = `<div class="satir1"><div class="kral"><div class="halka"><img src="img/aras.jpg" alt=""></div><b></b></div>
      <div class="kaynak">${['w', 's', 'g'].map(k => `<div data-k="${k}" title="${D.RESN[k]}"><img src="${IM(D.RES[k])}" alt="${D.RESN[k]}"><span>0</span></div>`).join('')}</div>
      <button class="yuvar ayarb" aria-label="Ayarlar">${ik('ayar')}</button></div>
      <button class="gorev" hidden></button>
      <div class="gecebar" hidden><div class="bar dusman">${ik('kafa')}<u><i></i></u><b></b></div><div class="bar ocakb">${ik('alev')}<u><i></i></u><b></b></div><div class="bar patron" hidden><u><i></i></u><img alt=""><b></b></div></div>
      <button class="dug yakin" hidden><img src="${IM('demirci')}" alt="">Demirci</button>
      <button class="can" hidden aria-label="Geceyi başlat">${ik('can')}<span></span></button>
      <div class="beceri" hidden><button class="kor" aria-label="Kor Patlaması">${ik('patlama')}</button></div>
      <button class="hizli" hidden aria-label="Oyun hızı">1×</button>`;
    const q = (s) => this.hud.querySelector(s); this.$ = { kral: q('.halka'), gun: q('.kral b'), res: Object.fromEntries(['w', 's', 'g'].map(k => [k, q(`[data-k=${k}]`)])), gorev: q('.gorev'), gece: q('.gecebar'), dus: q('.dusman'), ocak: q('.ocakb'), pat: q('.patron'), can: q('.can'), bec: q('.beceri'), kor: q('.kor'), hiz: q('.hizli'), yakin: q('.yakin') };
    const bas = (e, f) => e.addEventListener('click', (ev) => { ev.stopPropagation(); this.ses.ac(); f(); });
    bas(q('.ayarb'), () => { this.ses.play('dugme'); this.ayarlar(); }); bas(this.$.can, () => { this.ses.play('dugme'); this.onCan?.(); }); bas(this.$.gorev, () => { this.ses.play('dugme'); this.onGorev?.(); }); bas(this.$.yakin, () => { this.ses.play('dugme'); this.demirci(); });
    bas(this.$.hiz, () => { this.g.hizli = !this.g.hizli; this.$.hiz.textContent = this.g.hizli ? '2×' : '1×'; this.$.hiz.classList.toggle('on', this.g.hizli); this.ses.play('dugme'); });
    // beceriler savaşta hızlı tepki vermeli: basınca çalışır
    this.$.kor.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.ses.ac(); if (this.g.useKing()) this.onBeceri?.('kral'); });
    const g = this.g; g.on('res', (k) => { if (!k) return; const e = this.$.res[k]; e.classList.remove('zip'); void e.offsetWidth; e.classList.add('zip'); }); g.on('need', (id, L) => { ['w', 's', 'g'].forEach((k, i) => { if (L[i] > 0) { const e = this.$.res[k]; e.classList.remove('yok'); void e.offsetWidth; e.classList.add('yok'); } }); });
    g.on('hearthHit', () => { const e = this.$.ocak; if (e.classList.contains('vur')) return; e.classList.add('vur'); setTimeout(() => e.classList.remove('vur'), 420); });
  }
  // ---------- kontrol ----------
  kol() {
    const d = document.getElementById('dokun'), k = document.getElementById('kol'), t = k.firstElementChild, J = this.g.joy; let id = null, bx = 0, by = 0; const R = 46;
    const set = (x, y) => { let dx = x - bx, dy = y - by; const m = Math.hypot(dx, dy); if (m > R * 1.5) { bx = x - dx / m * R * 1.5; by = y - dy / m * R * 1.5; k.style.left = bx + 'px'; k.style.top = by + 'px'; dx = x - bx; dy = y - by; } const c = Math.min(1, R / (m || 1)); t.style.transform = `translate(${dx * c}px,${dy * c}px)`; J.x = Math.max(-1, Math.min(1, dx / R)); J.y = Math.max(-1, Math.min(1, dy / R)); };
    const son = () => { id = null; J.x = J.y = 0; J.on = false; k.hidden = true; }; this.kolSon = son;
    d.addEventListener('pointerdown', (e) => { this.ses.ac(); if (id !== null || this.kilit) return; id = e.pointerId; try { d.setPointerCapture(id); } catch { /* yok say */ } bx = e.clientX; by = e.clientY; k.hidden = false; k.style.left = bx + 'px'; k.style.top = by + 'px'; t.style.transform = ''; J.on = true; });
    d.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e.clientX, e.clientY); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) d.addEventListener(n, (e) => { if (e.pointerId === id) son(); });
    for (const n of ['touchstart', 'touchmove']) d.addEventListener(n, (e) => e.preventDefault(), { passive: false }); document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('contextmenu', (e) => e.preventDefault());
    const T = {}, M = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }, yap = () => { if (id !== null) return; let x = 0, y = 0; if (!this.kilit) for (const c in T) if (T[c]) { x += M[c][0]; y += M[c][1]; } const m = Math.hypot(x, y) || 1; J.x = x / m; J.y = y / m; };
    addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; if (M[e.code]) { T[e.code] = 1; yap(); e.preventDefault(); } if (e.repeat) return; if (e.code === 'Space' && !this.modal) { e.preventDefault(); if (this.g.useKing()) this.onBeceri?.('kral'); } if (/^Digit[1-4]$/.test(e.code)) { const h = Object.keys(this.yollar)[+e.code[5] - 1]; if (h && this.g.useHero(h)) this.onBeceri?.(h); } if ((e.code === 'Space' || e.code === 'Enter') && this.ileri) { e.preventDefault(); this.ileri(); } });
    addEventListener('keyup', (e) => { if (M[e.code]) { T[e.code] = 0; yap(); } }); addEventListener('blur', () => { for (const c in T) T[c] = 0; son(); });
  }
  kilitle(on) { this.kilit = on; if (on) this.kolSon(); }
  // Oyunu durduran pencere; kapanınca hepsi geri açılır
  ac(node, { dur = true } = {}) { this.ust.append(node); this.modal++; this.kilitle(true); if (dur) { this.durSay = (this.durSay || 0) + 1; this.g.paused = true; } node._dur = dur; return node; }
  kapa(node) { if (node._kapali || !node.isConnected) return; node._kapali = true; node.remove(); this.modal--; if (node._dur && --this.durSay === 0) this.g.paused = false; if (!this.modal) this.kilitle(false); }
  sifirla() { this.ust.replaceChildren(); this.modal = 0; this.durSay = 0; this.ileri = null; this.beceriGizli = false; this.canAcik = false; this.hud.classList.remove('sus', 'ilk'); this.kilitle(false); clearTimeout(this.bt); this.gorev(null); }
  // Sahne sırasında kralı durdurur; dönen işlev serbest bırakır
  perdeSiz(dur = false) { const n = this.ac(el('<div style="pointer-events:none"></div>'), { dur }); return () => this.kapa(n); }
  jenerik(S) { return new Promise(r => { const n = this.ac(el(`<div class="kartlar"><h2>Son Taç</h2><p>Hikâye burada bitti, nöbet bitmedi.</p><p>${S.kills} iskelet uykusuna döndü.<br>${Object.values(S.b).filter(Boolean).length} yapı ayakta. Ocak hâlâ yanıyor.</p><button class="dug">Nöbete devam et</button></div>`)); n.querySelector('.dug').onclick = () => { this.ses.play('dugme'); this.kapa(n); r(); }; }); }
  hudGoster(on) { this.hud.hidden = false; this.hud.classList.toggle('gizli', !on); }

  // ---------- sürekli güncelleme ----------
  tick(dt) {
    const g = this.g, S = g.S, $ = this.$; if (!S) return; this.tk = (this.tk || 0) - dt;
    for (const k in this.goster) { const a = Math.floor(S.res[k] + .001), b = this.goster[k]; if (a !== b) { const d = a - b; this.goster[k] = Math.abs(d) < 3 ? a : b + Math.trunc(d * Math.min(1, dt * 9)) + Math.sign(d); $.res[k].lastElementChild.textContent = this.goster[k]; } }
    const gece = g.phase === 'gece' || g.phase === 'aksam', dusman = g._E?.some(u => !u.asleep && !u.yield && Math.hypot(u.x - g.king.x, u.z - g.king.z) < 15), savas = g.phase === 'gece' || dusman;
    if (g.king) { const p = g.kingDown ? 0 : Math.max(0, g.king.hp / g.king.max); if (Math.abs(p - this.kp) > .004 || this.kp === undefined) { this.kp = p; $.kral.style.setProperty('--p', p.toFixed(3)); $.kral.style.setProperty('--kc', p < .3 ? '#e8453a' : p < .6 ? '#f0a833' : '#79d14b'); } }
    // beceriler
    const bg = savas && (S.flags.skill || Object.keys(this.yollar).length) && !this.beceriGizli; if ($.bec.hidden === !!bg) $.bec.hidden = !bg; $.kor.hidden = !S.flags.skill;
    if (bg) { const c = S.charge, r = c >= 1; if (this.kc !== c) { this.kc = c; $.kor.style.setProperty('--b', (1 - c).toFixed(3)); $.kor.classList.toggle('hazir', r); } for (const h in this.yollar) { const u = g[h], e = this.yollar[h], olu = !u || !!u.dead, k = olu ? 1 : Math.max(0, (u.sk || 0) / D.HERO[h].cd), y = olu ? 'x' : k > 0 ? Math.ceil(u.sk) : ''; if (e.k !== k) { e.k = k; e.b.style.setProperty('--b', k.toFixed(3)); } if (e.y !== y) { e.y = y; e.t.textContent = y === 'x' ? '' : y; e.b.classList.toggle('olu', olu); e.b.classList.toggle('hazir', y === ''); } } }
    if (this.tk > 0) return; this.tk = .1;
    const gn = D.BOLUM && S.day > D.LAST ? `${S.day}. nöbet` : gece ? `${S.day}. gece` : `${S.day}. gün`; if (this.gn !== gn) { this.gn = gn; $.gun.textContent = gn; this.hud.classList.toggle('gece', gece); }
    const cv = this.canAcik && g.phase === 'gunduz' && !dusman; if ($.can.hidden === cv) $.can.hidden = !cv; if (cv && this.cg !== S.day) { this.cg = S.day; $.can.querySelector('span').textContent = 'Geceyi başlat'; }
    const N = g.night, gb = g.phase === 'gece'; if ($.gece.hidden === gb) $.gece.hidden = !gb; $.gorev.classList.toggle('sakla', gb); $.gorev.hidden = gb || !this.gv; $.hiz.hidden = !(gb && S.day > 2);
    if (gb && N) { const kal = Math.max(0, N.total - N.dead); this.bar($.dus, kal / N.total, kal + ' düşman'); this.bar($.ocak, g.hearthHp / g.hearthMax(), Math.ceil(g.hearthHp)); const b = g.bossU && !g.bossU.dead && !g.bossU.yield ? g.bossU : null; $.pat.hidden = !b; if (b) { this.bar($.pat, b.hp / b.max, D.ENEMY[b.ty].ad); const s = IM({ yuzbasi: 'zirh', cadi: 'buyucu', kemikkral: 'kemikkral' }[b.ty]); if (this.ps !== s) { this.ps = s; $.pat.querySelector('img').src = s; } } }
    const kx = g.king, d = g.builds.demirci, yk = d && kx && !g.night && g.phase === 'gunduz' && Math.hypot(kx.x - d.x, kx.z - d.z) < 4.3 && !this.modal && !dusman; if ($.yakin.hidden === !!yk) $.yakin.hidden = !yk; if (yk) $.yakin.classList.toggle('parlat', !S.flags.g_demirci);
    this.yon(gb);
  }
  bar(e, p, t) { p = Math.max(0, Math.min(1, p)); if (e.p !== p) { e.p = p; e.querySelector('i').style.transform = `scaleX(${p.toFixed(3)})`; } if (e.tx !== t) { e.tx = t; e.querySelector('b').textContent = t; } }
  yon(gb) { // ekran dışındaki tehlikeyi kenarda göster
    const g = this.g, L = {}; if (gb && !this.modal) { for (const u of g._E || []) if (u.lane && !u.yield) { const p = this.ekran(u.x, 1, u.z), q = L[u.lane], ic = p.x > 14 && p.x < innerWidth - 14 && p.y > 120 && p.y < innerHeight - 10, h = Math.hypot(u.x, u.z); if (!q || h < q.h) L[u.lane] = { p, h, ic: ic || q?.ic }; else if (ic) q.ic = true; } if (g.hearthHit > 0) { this.ov = 14; } if ((this.ov = (this.ov || 0) - 1) > 0) { const p = this.ekran(0, 1, 0); L.ocak = { p, h: 0, ic: p.x > 10 && p.x < innerWidth - 10 && p.y > 100 && p.y < innerHeight - 20 }; } }
    for (const k of ['N', 'E', 'W', 'ocak']) { const q = L[k], e = this.yonler[k]; if (!q || q.ic) { if (e) e.hidden = true; continue; } const n = e || (this.yonler[k] = this.hud.appendChild(el(`<div class="yon ${k === 'ocak' ? 'ates' : ''}"><i></i>${ik(k === 'ocak' ? 'alev' : 'kafa')}</div>`))); n.hidden = false; const cx = innerWidth / 2, cy = innerHeight * .46, dx = q.p.x - cx, dy = q.p.y - cy, sx = (cx - 34) / Math.abs(dx || 1), sy = (dy < 0 ? cy - 172 : innerHeight - cy - 130) / Math.abs(dy || 1), s = Math.min(sx, sy); n.style.transform = `translate(${cx + dx * s}px,${cy + dy * s}px)`; n.firstElementChild.style.transform = `rotate(${Math.atan2(dx, -dy)}rad)`; }
  }
  ekran(x, y, z) { const v = (this._v ||= this.g.e.target.clone()).set(x, y, z).project(this.g.e.cam); return { x: (v.x * .5 + .5) * innerWidth, y: (-v.y * .5 + .5) * innerHeight }; }
  kahramanlar() { // sağ alttaki yoldaş düğmeleri
    const S = this.g.S; for (const h in this.yollar) this.yollar[h].b.remove(); this.yollar = {}; ['ece', 'boran', 'mira', 'kuzgun'].filter(h => S.heroes[h] && S.flags['y_' + h]).forEach((h, i) => { const a = (187 - i * 37) * Math.PI / 180, R = 94, b = el(`<button class="yol" aria-label="${D.HERO[h].ad}: ${D.HERO[h].yet}" style="transform:translate(${Math.cos(a) * R}px,${-Math.sin(a) * R}px)"><img src="${yuz(h)}" alt=""><span class="t"></span></button>`); b.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.ses.ac(); if (this.g.useHero(h)) this.onBeceri?.(h); }); this.$.bec.append(b); this.yollar[h] = { b, t: b.lastElementChild }; });
  }
  isaretle(h, on) { const e = h === 'kral' ? this.$.kor : this.yollar[h]?.b; e?.classList.toggle('isaret', on); }
  gorev(o) { // {ikon, yazi, say:[a,b], tamam}
    const e = this.$.gorev; if (!o) { this.gv = null; e.hidden = true; return; } const key = o.ikon + o.yazi, s = o.say; if (this.gv !== key) { this.gv = key; e.innerHTML = `${simge(o.ikon)}<span></span><i></i>`; e.classList.remove('yeni', 'tamam'); void e.offsetWidth; e.classList.add('yeni'); this.gs = null; }
    const t = s ? `${s[0]}/${s[1]}` : ''; if (this.gs !== t) { this.gs = t; e.querySelector('span').innerHTML = o.yazi + (s ? ` <em>${t}</em>` : ''); e.lastElementChild.style.transform = `scaleX(${s ? Math.min(1, s[0] / s[1]) : 0})`; } if (o.tamam) e.classList.add('tamam');
  }

  // ---------- konuşma ve hikâye ----------
  async konus(L, { dur = false, gec = true } = {}) {
    this.hud.classList.add('sus'); this.balonKapat();
    const n = this.ac(el(`<div class="konus" role="dialog" aria-live="polite">${gec && L.length > 1 ? '<button class="gec">Geç</button>' : ''}<div></div></div>`), { dur }), w = n.lastElementChild; let atla = false, coz; n.querySelector('.gec')?.addEventListener('click', (e) => { e.stopPropagation(); atla = true; this.ses.play('dugme'); coz?.(); });
    const son = Date.now(); let once = null; for (const [k, metin] of L) {
      if (atla) break; const [ad, un] = KISI[k], yeni = once !== k; once = k; w.className = (k === 'aras' ? 'aras' : 'sag') + (SOGUK[k] ? ' s2' : ''); w.innerHTML = `<div class="kutu ${SOGUK[k] ? 'soguk' : ''} ${yeni ? 'giris' : ''}"><img class="yuz" src="${yuz(k)}" alt=""><div class="isim">${ad}${un ? `<small>${un}</small>` : ''}</div><p><span></span><s></s></p><span class="dvm">Devam etmek için dokun</span></div>`; const a = w.querySelector('p span'), b = w.querySelector('p s'), dv = w.querySelector('.dvm'); dv.style.visibility = 'hidden'; b.textContent = metin;
      await new Promise(r => { let i = 0, bit = false, t0 = performance.now(), gecti = 0; coz = () => { bit = true; r(); }; const f = (t) => { if (bit) return; const m = Math.min(metin.length, (t - t0) / 24 | 0); if (m !== i) { i = m; a.textContent = metin.slice(0, i); b.textContent = metin.slice(i); } if (i < metin.length) requestAnimationFrame(f); else { dv.style.visibility = ''; gecti = t; } }; requestAnimationFrame(f);
        const il = () => { if (Date.now() - son < 250) return; if (i < metin.length) { i = metin.length; a.textContent = metin; b.textContent = ''; t0 = -1e9; dv.style.visibility = ''; } else { this.ses.play('dugme', .5); bit = true; r(); } }; n.onclick = il; this.ileri = il; });
    }
    this.ileri = null; this.kapa(n); this.hud.classList.remove('sus');
  }
  async perde(P) { // tam ekran hikâye panelleri
    const n = this.ac(el('<div class="perde"><div></div><div class="golge"></div><button class="gec">Geç</button></div>')), k = n.firstElementChild; let atla = false, r0; n.querySelector('.gec').onclick = (e) => { e.stopPropagation(); atla = true; this.ses.play('dugme'); r0?.(); }; let img = null;
    for (const [src, metin] of P) { if (atla) break; if (src !== img) { img = src; k.append(el(`<div class="resim" style="background-image:url(img/${src}.jpg)"></div>`)); if (k.children.length > 2) k.firstElementChild.remove(); } n.querySelectorAll('p,.dvm').forEach(e => e.remove()); n.append(el(`<p>${metin}</p>`), el('<span class="dvm">Devam etmek için dokun</span>')); await new Promise(r => { r0 = r; const t = Date.now(), il = () => { if (Date.now() - t > 450) { this.ses.play('dugme', .5); r(); } }; n.onclick = il; this.ileri = il; }); }
    this.ileri = null; n.style.transition = 'opacity .6s'; n.style.opacity = 0; await bekle(550); this.kapa(n);
  }
  duyuru(b, alt = '', { s = 2.6, soguk } = {}) { this.ust.querySelector('.duyuru')?.remove(); const n = el(`<div class="duyuru ${soguk ? 'soguk' : ''}" style="--s:${s}s"><h2>${b}</h2>${alt ? `<p>${alt}</p>` : ''}</div>`); this.ust.append(n); return bekle(s * 1000).then(() => n.remove()); }
  balon(k, metin, sn = 5.5) { clearTimeout(this.bt); this.bn?.remove(); const n = this.bn = el(`<div class="balon ${this.g.phase === 'gece' || !this.$.bec.hidden ? 'yuk' : ''}"><img src="${yuz(k)}" alt=""><p>${metin}</p></div>`); this.ust.prepend(n); this.bt = setTimeout(() => { n.classList.add('cik'); setTimeout(() => n.remove(), 300); }, sn * 1000); return n; }
  balonKapat() { clearTimeout(this.bt); this.bn?.remove(); }
  el(metin) { const n = el(`<div class="el"><div class="cember">${ik('el')}</div><p>${metin}</p></div>`); this.ust.append(n); return () => n.remove(); }
  async katildi(h) { const d = D.HERO[h]; this.ses.play('seviye'); const n = this.ac(el(`<div class="katil"><img class="por" src="${yuz(h)}" alt=""><h2>${d.ad} katıldı!</h2><p>${{ ece: 'Uzaktan ok atar, kralın yanından ayrılmaz.', boran: 'Balyozuyla ön safta durur, düşmanı sersemletir.', mira: 'Kor topları fırlatır, kalabalığı tutuşturur.', kuzgun: 'Gölgeden gölgeye atlar, çok hızlı vurur.' }[h]}</p><div class="yet">${ik({ boran: 'patlama', mira: 'alev', kuzgun: 'kilic', ece: 'cokok' }[h])}Yeteneği: ${d.yet}</div><button class="dug">Hoş geldin</button></div>`)); await new Promise(r => { n.querySelector('.dug').onclick = r; this.ileri = r; }); this.ileri = null; this.ses.play('dugme'); this.kapa(n); }

  // ---------- kart seçimi ----------
  kartlar() {
    const S = this.g.S, H = Object.keys(D.CARDS).filter(k => (S.cards[k] || 0) < D.CARDS[k].max && (!D.CARDS[k].need || S.flags[D.CARDS[k].need]) && (k !== 'kan' || S.day > 1)), sec = []; if (S.day === 1) sec.push('keskin', 'can', 'cift'); else while (sec.length < 3 && H.length) { const i = Math.random() * H.length | 0; sec.push(H.splice(i, 1)[0]); }
    return new Promise(r => { this.ses.play('kart'); const n = this.ac(el(`<div class="kartlar"><h2>Kor seni dinliyor</h2><p>Bir güç seç, hep seninle kalsın.</p>${sec.map(k => { const c = D.CARDS[k], v = S.cards[k] || 0; return `<button class="kart" data-k="${k}"><span class="mad">${simge(c.ik)}</span><div><b>${c.ad}</b><span>${c.ac}</span><div class="pul">${Array.from({ length: c.max }, (_, i) => `<i class="${i < v ? 'd' : i === v ? 'y' : ''}"></i>`).join('')}</div></div></button>`; }).join('')}</div>`)); let ok = false; const t0 = Date.now();
      n.querySelectorAll('.kart').forEach(b => b.onclick = async () => { if (ok || Date.now() - t0 < 500) return; ok = true; const k = b.dataset.k; S.cards[k] = (S.cards[k] || 0) + 1; this.ses.play('seviye'); n.querySelectorAll('.kart').forEach(q => q.classList.add(q === b ? 'secili' : 'diger')); await bekle(520); this.kapa(n); r(k); }); });
  }
  // ---------- levhalar ----------
  levha(html, orta, dur = true) { const n = this.ac(el(`<div class="ortu ${orta ? 'orta' : ''}"><div class="sayfa" role="dialog">${html}</div></div>`), { dur }); return n; }
  geceLevha() {
    const S = this.g.S, n = S.day, w = D.gece(n), y = {}; for (const [, l, t, c] of w) (y[l] ||= {})[t] = (y[l]?.[t] || 0) + c;
    return new Promise(r => { const e = this.levha(`<h2>${n}. gece</h2><p class="alt">Düşman bu yönlerden gelecek:</p><div class="kol2">${['N', 'E', 'W'].filter(l => y[l]).map(l => `<div class="taraf"><b>${ik({ N: 'yukari', E: 'sagok', W: 'solok' }[l])}${D.YON[l]}</b>${Object.entries(y[l]).map(([t, c]) => D.ENEMY[t].boss ? `<span class="pt"><img src="${IM({ yuzbasi: 'zirh', cadi: 'buyucu', kemikkral: 'kemikkral' }[t])}" alt="">${D.ENEMY[t].ad}</span>` : `<span><img src="${IM(t)}" alt="${D.ENEMY[t].ad}">${c}</span>`).join('')}</div>`).join('')}</div><div class="dugs"><button class="dug sade">Daha değil</button><button class="dug">Çanı çal</button></div>`); const [a, b] = e.querySelectorAll('.dugs button'), bit = (v) => { this.ses.play('dugme'); this.kapa(e); r(v); }; a.onclick = () => bit(false); b.onclick = () => bit(true); e.onclick = (q) => q.target === e && bit(false); });
  }
  demirci() {
    const S = this.g.S; S.flags.g_demirci = 1; const e = this.levha(`<button class="kapat" aria-label="Kapat">${ik('kapat')}</button><h2>Demirci</h2><p class="alt">Altının: <span class="bakiye"><img src="${IM('altin')}" alt=""><b></b></span></p><div class="demir"></div>`); const L = e.querySelector('.demir'), ciz = () => {
      e.querySelector('.bakiye b').textContent = Math.floor(S.res.g); L.innerHTML = Object.keys(D.FORGE).map(k => { const f = D.FORGE[k], l = S.up[k] || 0, tam = l >= f.max, p = Math.round(f.c * f.k ** l); return `<div><span class="mad">${simge(f.ik)}</span><div class="yz"><b>${f.ad}<em>${l ? l + '. sv' : ''}</em></b><span>${f.ac}</span></div><button class="dug" data-k="${k}" ${tam || S.res.g < p ? 'disabled' : ''}>${tam ? 'Tamam' : `<img src="${IM('altin')}" alt="altın">${p}`}</button></div>`; }).join('');
      L.querySelectorAll('.dug').forEach(b => b.onclick = () => { const k = b.dataset.k, f = D.FORGE[k], l = S.up[k] || 0, p = Math.round(f.c * f.k ** l); if (S.res.g < p) return; S.res.g -= p; S.up[k] = l + 1; this.ses.play('insa'); if (k === 'hp') { this.g.king.max = this.g.stat().hp; this.g.king.hp = this.g.king.max; } if (k === 'hero') this.g.reviveHeroes(true); this.onDemir?.(k); ciz(); });
    }; ciz(); return new Promise(r => { const bit = () => { this.ses.play('dugme'); this.kapa(e); this.g.save(); r(); }; e.querySelector('.kapat').onclick = bit; e.onclick = (q) => q.target === e && bit(); });
  }
  yardim() {
    const e = this.levha(`<button class="kapat" aria-label="Kapat">${ik('kapat')}</button><h2>Nasıl oynanır</h2><div class="yardim">
      <div><span class="g">${ik('el')}</span><p><b>Yürü:</b> Parmağını ekranın herhangi bir yerine koy, sürükle. Bilgisayarda W A S D.</p></div>
      <div><span class="g">${ik('ok')}</span><p><b>Savaş:</b> Kral yakındaki düşmana kendiliğinden ateş eder. Sen mesafeni koru.</p></div>
      <div><span class="g"><img src="${IM('odun')}" alt=""></span><p><b>Topla:</b> Ağacın ya da kayanın yanında dur. Altın, düşmanlardan ve evlerden gelir.</p></div>
      <div><span class="g"><img src="${IM('kule')}" alt=""></span><p><b>Kur:</b> Çerçeveli alanın içinde dur. Kaynakların kendiliğinden aktarılır.</p></div>
      <div><span class="g">${ik('can')}</span><p><b>Geceyi başlat:</b> Hazır olunca çanı çal. Gündüz süre sınırı yok, acele etme.</p></div>
      <div><span class="g">${ik('alev')}</span><p><b>Ocağı koru:</b> Kral düşerse birazdan kalkar. Ama Ulu Ocak sönerse gece kaybedilir.</p></div></div>`); return new Promise(r => { const bit = () => { this.ses.play('dugme'); this.kapa(e); r(); }; e.querySelector('.kapat').onclick = bit; e.onclick = (q) => q.target === e && bit(); });
  }
  ayarlar(menude) {
    const A = this.ayarV, e = this.levha(`<button class="kapat" aria-label="Kapat">${ik('kapat')}</button><h2>Ayarlar</h2><div class="ayar"><label><span>Müzik</span><input type="range" min="0" max="100" data-a="muzik"></label><label><span>Sesler</span><input type="range" min="0" max="100" data-a="efekt"></label><label><span>Görüntü</span><div class="secim">${[['oto', 'Otomatik'], ['yuksek', 'Yüksek'], ['orta', 'Orta'], ['dusuk', 'Hafif']].map(([k, t]) => `<button data-q="${k}" class="${A.kalite === k ? 'on' : ''}">${t}</button>`).join('')}</div></label></div><div class="dugs"><button class="dug sade" data-b="yardim">Nasıl oynanır</button>${menude ? '' : '<button class="dug koyu" data-b="menu">Ana menü</button>'}</div>`);
    e.querySelectorAll('input').forEach(i => { const k = i.dataset.a; i.value = A[k] * 100; i.style.setProperty('--v', i.value + '%'); i.oninput = () => { A[k] = i.value / 100; i.style.setProperty('--v', i.value + '%'); this.ses.ayar({ muzik: A.muzik, efekt: A.efekt }); if (k === 'efekt') this.ses.play('koy'); this.onAyar?.(); }; }); e.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { A.kalite = b.dataset.q; e.querySelectorAll('[data-q]').forEach(q => q.classList.toggle('on', q === b)); this.ses.play('dugme'); this.onAyar?.('kalite'); });
    return new Promise(r => { const bit = () => { this.ses.play('dugme'); this.kapa(e); r(); }; e.querySelector('.kapat').onclick = bit; e.onclick = (q) => q.target === e && bit(); e.querySelector('[data-b=yardim]').onclick = () => { this.ses.play('dugme'); this.yardim(); }; const m = e.querySelector('[data-b=menu]'); if (m) m.onclick = () => { bit(); this.onMenu?.(); }; });
  }
  sor(b, alt, evet, hayir) { return new Promise(r => { const e = this.levha(`<h2>${b}</h2><p class="alt">${alt}</p><div class="dugs"><button class="dug sade">${hayir}</button><button class="dug kirmizi">${evet}</button></div>`, true), [h, y] = e.querySelectorAll('.dugs button'), bit = (v) => { this.ses.play('dugme'); this.kapa(e); r(v); }; h.onclick = () => bit(false); y.onclick = () => bit(true); }); }
  menu(kayit) {
    return new Promise(r => { const n = this.ac(el(`<div class="tam menu"><div class="kapak"></div><div class="ad"><h1>Son Taç</h1><p>${kayit ? `${D.BOLUM(kayit.day)}, ${kayit.day}. gün` : 'Ateşin son koru sende. Geceyi atlat.'}</p><div class="dugs">${kayit ? '<button class="dug" data-b="devam">Devam et</button><button class="dug sade" data-b="yeni">Yeni oyun</button>' : '<button class="dug" data-b="yeni">Oyna</button>'}<div class="kucuk"><button class="dug koyu" data-b="yardim">Nasıl oynanır</button><button class="dug koyu" data-b="ayar">Ayarlar</button></div></div></div></div>`)); const kp = n.firstElementChild; for (let i = 0; i < 16; i++) kp.append(el(`<i class="koz" style="left:${Math.random() * 100}%;--x:${Math.random() * 120 - 60}px;animation-duration:${6 + Math.random() * 8}s;animation-delay:-${Math.random() * 14}s"></i>`));
      const bit = async (v) => { n.classList.add('cik'); setTimeout(() => this.kapa(n), 600); r(v); }; n.addEventListener('pointerdown', () => { this.ses.ac(); this.ses.music('menu'); }); n.onclick = async (e) => { const b = e.target.closest('[data-b]')?.dataset.b; if (!b) return; this.ses.ac(); this.ses.play('dugme'); if (b === 'devam') bit(b); if (b === 'yardim') this.yardim(); if (b === 'ayar') this.ayarlar(true); if (b === 'yeni' && (!kayit || await this.sor('Baştan mı?', `Kayıtlı oyunun (${kayit.day}. gün) silinecek.`, 'Sil ve başla', 'Vazgeç'))) bit(b); }; });
  }
  kayip(ip) { return new Promise(r => { const n = this.ac(el(`<div class="son"><h2>Ocak söndü</h2><p>Ama külün içinde bir kor kaldı. Bu geceye yeniden hazırlanabilirsin.</p><div class="ipucu">${ip}</div><button class="dug">Yeniden hazırlan</button></div>`)); n.querySelector('.dug').onclick = () => { this.ses.play('dugme'); this.kapa(n); r(); }; }); }
}
