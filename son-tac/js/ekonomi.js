// Gün akışı, kendiliğinden üretim, yapı geliştirme, pazar ve açılan bölgeler (Game sınıfına eklenir)
import { U } from './motor.js';
import * as D from './veri.js';
import { BOLGE, BID } from './bolge.js';
import { GOR, NO, W } from './diyar.js';

const hyp = Math.hypot, rnd = (a, b) => a + Math.random() * (b - a), KN = { w: 'odun', s: 'tas', g: 'altin' };

export const Ekonomi = {
  // ---------- gündüz saati: gece kendiliğinden gelir ----------
  gunBoy() { return D.GUN_BOY(this.S.day) * (this.geceAyar === 'uzun' && this.S.day > 1 ? 1.8 : 1); },
  // ayarda “ben başlatayım” seçiliyse gün, kral hazır diyene kadar bitmez
  geceTutan() { return this.geceAyar === 'ben' && this.S.day > 1 && this.S.flags.ilk; },
  kalan() { return Math.max(0, this.gunBoy() - (this.S.saat || 0)); },
  stepSaat(dt) {
    if (this.phase !== 'gunduz' || this.saatDur?.()) return; const S = this.S, B = this.gunBoy(), once = S.saat || 0; if (this.geceTutan() && once + dt > B - 50) { S.saat = Math.max(once, B - 50); if (this.tutGun !== S.day) { this.tutGun = S.day; this.setEnv('ikindi', .07); this.emit('geceBekler'); } return; } S.saat = once + dt; const k = S.saat / B, gec = (s) => B - once > s && B - S.saat <= s;
    if (k > .66 && this.envTo === 'gunduz') this.setEnv('ikindi', .07); if (gec(45)) this.emit('aksamYakin', 45); if (gec(24)) this.setEnv('aksam', .11); if (gec(12)) { this.emit('aksamYakin', 12); this.ses.play('can', .6); } if (S.saat >= B) { S.saat = B; this.emit('gunBitti'); return; }
    // günde bir kez gökten taş düşebilir
    if (S.day > 2 && S.gk !== S.day && k > this.gokAn) { S.gk = S.day; if (Math.random() < .75) this.gokTasi(); }
  },
  gokTasi() {
    const k = this.king, t = { tur: 'gok', bolge: 'vadi' }; let y = null; for (let i = 0; i < 12 && !y; i++) { const q = this.w.yerBul(t, Math.random, k); if (q && hyp(q[0] - k.x, q[1] - k.z) < 34 && q[1] < 15) y = q; } if (!y) return; const [x, z] = y;
    this.zones.push({ ty: 'gok', x, z, r: 3, t: 0, l: 1.7 }); this.ses.play('mancinik', .8);
  },
  gokVur(z) { this.w.gokDus(z.x, z.z); this.fx.burst(z.x, .5, z.z, 30, { sp: 9, up: 9, l: .9, s0: 1, cell: 'glow', ad: 1, col: [[3, 1, .15], [3, 1.8, .5]], dr: 1.6 }); this.fx.dust(z.x, z.z, 24); this.fx.ring(z.x, z.z, .5, 7, .7, [3, 1.3, .3]); this.fx.light(z.x, z.z, 14, [3.4, 1.5, .3], 1.2); this.e.shake = Math.max(this.e.shake, .9); this.ses.play('patlama', .8); this.boom(z.x, z.z, 3.4, 60, 'A', { kb: 8 }); for (let i = 0; i < 5; i++) this.zones.push({ ty: 'alev', x: z.x + rnd(-2, 2), z: z.z + rnd(-2, 2), r: 1, t: 0, l: rnd(2, 4), s: rnd(.9, 1.6) }); this.emit('gokTasi', z.x, z.z); },

  // uzaktan köye dönüş: kor kapısı
  koyeDon() {
    const k = this.king; if (this.donus || this.kingDown || this._E?.some(u => !u.asleep && hyp(u.x - k.x, u.z - k.z) < 14)) return false; this.donus = 1; k.frozen = true; this.ses.play('buyu'); k.an.once('Spellcast_Raise', 1.4, true); this.fx.ring(k.x, k.z, 3, .5, .7, [3, 1.3, .3]); this.fx.light(k.x, k.z, 9, [3, 1.4, .3], .9);
    for (let i = 0; i < 30; i++) this.after(i * .02, () => { const a = i * .9, r = 1.7 - i * .04; this.fx.p({ x: k.x + Math.sin(a) * r, y: .1 + i * .08, z: k.z + Math.cos(a) * r, vx: 0, vy: 1.6, vz: 0, l: .6, s0: .6, s1: .1, c: 'glow', ad: 1, col: [3, 1.2, .25], a: 1, r: 0, vr: 0 }); });
    this.after(.75, () => { this.donus = 0; k.frozen = false; k.x = 0; k.z = 4.2; k.vx = k.vz = 0; for (const h of ['ece', 'boran', 'mira', 'kuzgun']) { const u = this[h]; if (u && !u.dead && this.gorevi(h) < 0) { u.x = rnd(-2.5, 2.5); u.z = 5.6; } } for (const u of this.units) if (u.soldier && !u.dead && this.S.ordu.b[u.bl]?.mod === 'izle') { u.x = rnd(-3, 3); u.z = 6.5; } this.cam(0, 4.2, true); this.fx.ring(0, 4.2, .4, 4, .7, [3, 1.3, .3]); this.fx.burst(0, .6, 4.2, 24, { sp: 6, up: 6, l: .8, s0: .7, cell: 'glow', ad: 1, col: [3, 1.2, .25], dr: 2 }); this.fx.light(0, 4.2, 9, [3, 1.4, .3], .8); this.ses.play('ates'); }); return true;
  },

  // ---------- kendiliğinden üretim ----------
  hiz(id, lv = this.S.b[id] || 0) { const u = lv ? D.BUILD[id].uret?.[lv - 1] || null : null; return u && this.S.yad?.anahtar ? Object.fromEntries(Object.entries(u).map(([k, v]) => [k, Math.round(v * 1.3)])) : u; }, // dakikada
  toplamHiz() { const o = { w: 0, s: 0, g: 0 }; for (const id in this.S.b) { const u = this.hiz(id); for (const k in u) o[k] += u[k]; } return o; },
  stepUret(dt) {
    if (this.phase === 'yenilgi' || this.phase === 'final') return; const t = this.e.target; for (const id in this.builds) { const B = this.builds[id], u = this.hiz(id); if (!u) continue; const a = B.bir ||= {}; for (const k in u) { a[k] = (a[k] || 0) + u[k] * dt / 60; const esik = Math.max(1, Math.round(u[k] / 14)); if (a[k] < esik) continue; const n = Math.floor(a[k]); a[k] -= n; this.S.res[k] += n; if (hyp(B.x - t.x, B.z - t.z) < 19 && !this.cs) { this.fx.send(KN[k], B.x, 1.6, B.z + B.r * .5, () => [B.x, (B.ust || 4) + 1.1, B.z], null, .8, .4); this.fx.text(B.x + .3, B.ust || 4, B.z, '+' + n, { w: [1, .78, .5], s: [.85, .92, 1], g: [1, .85, .3] }[k], .85); } } }
  },
  // oyun kapalıyken biriken (geçen sürenin altıda biri; bir oyun gününde en çok on dakikalık üretim)
  yokken() { const S = this.S; if (S.yk?.d !== S.day) S.yk = { d: S.day, sn: 0 }; const sn = Math.min(600 - S.yk.sn, ((Date.now() - (S.an || Date.now())) / 1000 - 60) / 6); if (sn < 20) return null; S.yk.sn += sn; const h = this.toplamHiz(), o = {}; for (const k in h) { const n = Math.floor(h[k] * sn / 60); if (n > 0) { S.res[k] += n; o[k] = n; } } return Object.keys(o).length ? o : null; },

  // ---------- yapı bilgisi ve geliştirme ----------
  durum(id) {
    const b = D.BUILD[id], S = this.S, lv = S.b[id] || 0, son = lv >= b.c.length, o = { id, b, lv, son, L: null, eksik: null, kilit: null, insa: this.insaDurum(id) }; if (son) return o; o.L = this.left(id); o.eksik = o.L.map((v, i) => Math.max(0, Math.ceil(v - S.res['wsg'[i]]))); const r = b.req[lv]; if (b.bolge && !this.acik(b.bolge)) o.kilit = `${BOLGE[b.bolge].ad} ${BOLGE[b.bolge].gun}. günde açılır`; else if ((S.b.ocak || 0) < r[1]) o.kilit = `Önce Ulu Ocak’ı ${r[1]}. seviyeye çıkar`; else if (S.day < r[0]) o.kilit = `${r[0]}. günde açılır`; o.hazir = !o.insa && !o.kilit && o.eksik.every(v => v <= 0); return o;
  },
  gelistir(id) { const o = this.durum(id); if (!o.hazir || !['gunduz', 'aksam', 'gece'].includes(this.phase)) return false; o.L.forEach((v, i) => { this.S.res['wsg'[i]] -= v; }); return this.insaBasla(id); },
  // eksik odun ve taşı pazardan altınla tamamla
  tamamlaFiyat(id) { const lv = this.S.b.pazar || 0, o = this.durum(id); if (!lv || o.son || o.kilit || o.insa || !(o.eksik[0] || o.eksik[1])) return null; const f = D.PAZAR.al[lv], a = Math.ceil(o.eksik[0] / f.w) + Math.ceil(o.eksik[1] / f.s); return a + o.L[2] <= Math.floor(this.S.res.g) ? a : null; },
  tamamla(id) { const a = this.tamamlaFiyat(id); if (a === null) return false; const o = this.durum(id); this.S.res.g -= a; this.S.res.w += o.eksik[0]; this.S.res.s += o.eksik[1]; return this.gelistir(id); },
  takas(k, al, altin) { const lv = this.S.b.pazar; if (!lv) return 0; const S = this.S; if (al) { altin = Math.min(altin, Math.floor(S.res.g)); const n = Math.floor(altin * D.PAZAR.al[lv][k]); if (n < 1) return 0; S.res.g -= altin; S.res[k] += n; return n; } const f = D.PAZAR.sat[lv][k], v = Math.min(altin, Math.floor(S.res[k])), g = Math.floor(v * f); if (g < 1) return 0; S.res[k] -= v; S.res.g += g; return g; },
  kuleGuc() { return (1 + .3 * (this.S.cards.kule || 0)) * (1 + .15 * (this.S.up.tower || 0)) * (this.S.yad?.fener ? 1.2 : 1); },
  // [etiket, değer] satırları; levha şimdiki ve sonraki seviyeyi yan yana gösterir
  ozellik(id, lv) {
    const b = D.BUILD[id], S = this.S, o = []; if (!lv) return o; const n = (v) => Math.round(v), sr = 1 + .3 * (S.cards.sur || 0);
    if (id === 'ocak') o.push(['Dayanıklılık', n(D.HEARTH_HP[lv] * sr)], ['Bahar halkası', n(D.WARM[lv]) + ' adım']); if (b.wall) o.push(['Dayanıklılık', n(D.WALL_HP[lv] * sr)]);
    if (b.tower) { const T = D.TOWER[lv]; o.push(['Hasar', n(T.dmg * this.kuleGuc())], ['Ok sayısı', T.n], ['Saniyede atış', T.rate.toLocaleString('tr')], ['Menzil', n(T.range) + ' adım']); } if (b.cata) { const T = D.CATA[lv]; o.push(['Hasar', n(T.dmg * this.kuleGuc())], ['Menzil', n(T.range) + ' adım'], ['Etki alanı', T.sp.toLocaleString('tr') + ' adım']); }
    for (const k in b.uret?.[lv - 1]) o.push([{ w: 'Odun', s: 'Taş', g: 'Altın' }[k] + ' (dakikada)', this.hiz(id, lv)[k]]); if (b.tax) o.push(['Sabah vergisi', b.tax[lv - 1]]);
    if (b.anit) o.push([b.ek, '%' + n((1 - D.ANIT_GUC[lv]) * 100)], ['Asker ve yoldaş gücü', '+%' + lv * 10]); if (id === 'kisla') o.push(['En çok asker', D.ORDU.kap[lv]], ['Birlik sayısı', D.ORDU.birlik[lv]], ['Yeni asker', D.ORDU.sure[lv] + ' sn’de bir'], ['Okçu eğitimi', lv > 1 ? 'Var' : 'Yok']); if (id === 'asevi') o.push(['Kral iyileşmesi', '+' + lv * 2 + ' / sn'], ['Ordu iyileşmesi', '+' + ((1 + lv) * 1.5).toLocaleString('tr') + ' / sn']); if (id === 'kale') o.push(['Kral ve ordu gücü', '+%' + n((D.KALE[lv] - 1) * 100)]); if (id === 'pazar') { const a = D.PAZAR.al[lv]; o.push(['10 altına odun', n(a.w * 10)], ['10 altına taş', n(a.s * 10)]); } if (id === 'demirci') o.push(['Geliştirme', Object.values(S.up).reduce((a, v) => a + v, 0) + ' kez']);
    return o;
  },
  guc(id, lv = this.S.b[id] || 0) {
    if (!lv) return 0; const b = D.BUILD[id]; let g = 20 * lv; if (id === 'ocak') g += D.HEARTH_HP[lv] * .4; if (b.wall) g += D.WALL_HP[lv] * .35; if (b.tower) { const T = D.TOWER[lv]; g += T.dmg * T.rate * T.n * 5 * this.kuleGuc(); } if (b.cata) { const T = D.CATA[lv]; g += T.dmg * T.rate * T.sp * 3.4 * this.kuleGuc(); } for (const k in b.uret?.[lv - 1]) g += b.uret[lv - 1][k] * (k === 'g' ? 5 : 3); if (b.tax) g += b.tax[lv - 1]; if (b.anit) g += lv * 130; if (id === 'kisla') g += D.ORDU.kap[lv] * 22; if (id === 'kale') g += (D.KALE[lv] - 1) * 900; if (id === 'asevi') g += lv * 45; if (id === 'demirci') g += Object.values(this.S.up).reduce((a, v) => a + v, 0) * 14; return Math.round(g);
  },
  toplamGuc() { let g = 0; for (const id in this.S.b) g += this.guc(id); const s = this.stat(); return Math.round(g + s.dmg * s.rate * s.multi * 3 + s.hp * .4 + this.units.reduce((a, u) => a + (u.soldier && !u.dead ? 22 * (u.guc || 1) : u.hero && !u.dead ? 90 : 0), 0)); },
  onarFiyat(k) { const m = this.wallMax(k), h = this.S.wall[k] || 0; return h >= m * .995 ? 0 : Math.max(1, Math.ceil((m - h) / 30)); },
  // sabah ustalar surları kaldırır; ilk hafta bedava, sonra taşı kasadan düşer
  sabahOnar() { const S = this.S, o = { n: 0, tas: 0, yarim: 0 }; for (const k of 'NEW') { const f = S.b['sur' + k] ? this.onarFiyat(k) : 0; if (!f) continue; o.n++; const v = S.day < 7 ? f : Math.min(f, Math.floor(S.res.s)); if (S.day >= 7) { S.res.s -= v; o.tas += v; } const m = this.wallMax(k), h = S.wall[k] || 0; S.wall[k] = v >= f ? m : Math.max(m * .5, h + (m - h) * v / f); if (v < f) { o.yarim = k; o.ys = (o.ys || 0) + 1; } this.surGorun(k); } return o; },
  surVuruluyor(k) { return this.phase === 'gece' && U.uTime.value - (this.vs?.[k] ?? -99) < 3; },
  onar(k) { const f = this.onarFiyat(k); if (!f || this.S.res.s < f || this.surVuruluyor(k)) return false; this.S.res.s -= f; this.fixWall(k); this.ses.play('insa'); const b = D.BUILD['sur' + k]; this.fx.dust(b.pad[0], b.pad[1], 14); return true; },

  // ---------- zamanla açılan bölgeler ----------
  acik(id) { return !!this.S?.flags['b_' + id]; },
  yeniBolge() { return BID.filter(k => !this.acik(k) && this.S.day >= BOLGE[k].gun); },
  bolgeKur() { this.w.engelKur(k => this.acik(k)); this.isi = {}; for (const k of BID) this.isi[k] = this.S.b['b_' + k] ? BOLGE[k].r + 1 : 0; },
  bolgeAc(k) { this.S.flags['b_' + k] = 1; this.w.engelAc(k); const G = this.w.engel[k], [x, z] = G.c; this.ses.play('buz'); this.ses.play('deprem', .8); this.e.shake = 1; this.fx.burst(x, 2, z, 46, { sp: 8, up: 9, l: 1.4, s0: .6, s1: .2, cell: 'chip', col: GOR.parca, g: 13, spread: 40 }); this.fx.dust(x, z, 26, NO === 1 ? [.85, .93, 1] : GOR.toz); this.fx.ring(x, z, 1, 11, 1.1, GOR.parca.map(v => v * 2)); this.fx.light(x, z, 16, GOR.parca.map(v => v * 1.6), 1.3); this.bekci(k); this.refreshPads(); },
  // bölgenin bekçileri; tesis kurulunca bir daha gelmezler
  bekci(k) { const S = this.S, B = BOLGE[k]; if (!this.acik(k) || S.b['b_' + k]) return; if (S.san?.d === S.day && S.san.b.includes(k)) return; const ilk = !S.flags['t_' + k]; if (!ilk && (S.day * 7 + BID.indexOf(k) * 3) % 20 < 7) return; const n = Math.min(9, (ilk ? 3 : 2) + (S.day / 3 | 0)), gx = B.x + (B.g[0] - B.x) * .16, gz = B.z + (B.g[1] - B.z) * .16; for (let j = 0; j < n; j++) { const a = j / n * 6.28; this.camp(j === 0 && S.day > 4 ? 'zirh' : j % 4 === 2 ? 'okcu' : NO > 1 && j % 2 ? [W.dusman.Y].flat()[(S.day + j) % [W.dusman.Y].flat().length] : j % 6 === 5 && S.day > 8 ? 'buyucu' : 'er', gx + Math.sin(a) * 3, gz + Math.cos(a) * 3, { bolge: k }); } if (ilk) this.sandikKoy(gx, gz, 20 + S.day * 7, 8 + S.day * 3, k); },
  stepBolge(real) { // tesis kurulan bölgeye bahar gelir; yalnız en yakın bölgenin sıcaklığı çizilir
    const t = this.e.target; let y = null, m = 1e9; for (const k of BID) { const B = BOLGE[k], h = this.S?.b['b_' + k] ? B.r + 1 : 0; if (this.isi[k] < h) this.isi[k] = Math.min(h, this.isi[k] + real * 5); const d = hyp(t.x - B.x, t.z - B.z); if (d < m) { m = d; y = k; } } const v = U.uWarm2.value; if (this.isi[y] > 0) v.set(BOLGE[y].x, BOLGE[y].z, this.isi[y]); else v.set(0, 0, -99);
  },
};
