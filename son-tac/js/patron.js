// Patron hareketleri, gece kuralları ve özel düşman davranışları (Game sınıfına eklenir). İlk diyarın patronları oyun.js'tedir
import * as D from './veri.js';
import { NO, W, GOR } from './diyar.js';
import { GATES, HALF } from './bolge.js';
import { U } from './motor.js';
import { OTE_TUR } from './otekural.js';
const rnd = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// uyarı halkalarının renkleri: [halka, toz, kıymık, ses]
export const TURLER = {
  buz: [[.3, 1.4, 2.2], [.75, .92, 1], [.7, .95, 1.1], 'buz'], yer: [[2.2, .35, .2], undefined, [.6, .5, .42], 'deprem'], don: [[2.2, .35, .2], undefined, [.6, .5, .42], 'deprem'], kum: [[2.4, 1.3, .3], [.92, .76, .5], [.95, .75, .4], 'deprem'], zehir: [[1.1, 2.2, .2], [.6, .8, .3], [.5, .9, .2], 'buz'],
  lav: [[3, .8, .1], [.4, .3, .3], [2.4, .8, .1], 'patlama'], ag: [[1.8, 1.8, 2.4], [.9, .9, 1], [.9, .9, 1], 'buz'], kabus: [[1.6, .3, 2.6], [.4, .25, .6], [.8, .3, 1.4], 'buyu'], dalga: [[.2, 1.6, 2.1], [.6, .9, .95], [.5, 1, 1.1], 'buz'], yildiz: [[2.4, 1.9, .8], [.9, .85, 1], [1.6, 1.4, 2], 'patlama'],
  ...OTE_TUR,
};

export const Patron = {
  tk(ty) { return D.ENEMY[ty.replace('!', '')]; },
  uyar(x, z, r, kind, o = {}) { this.zones.push({ ty: 'uyari', kind, x, z, r, t: 0, l: 1.2, ...o }); },
  yardimci(ty, u, n, r, o = {}) { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(0, 1), q = this.enemy(ty, u.x + Math.sin(a) * r, u.z + Math.cos(a) * r, { lane: u.lane, wait: 1.1, gold: 0, ...o }); q.an.once('Skeletons_Awaken_Floor', 2, true); this.fx.dust(q.x, q.z, 8, GOR.toz); if (this.night && !o.klon) this.night.total++; } },
  yetenek(u, dt) {
    if (u.kalkan > 0) u.kalkan -= dt; u.ab -= dt; if (u.ab > 0 || u.casting > 0 || u.stun > 0 || u.dash) return; const K = this.king, T = !this.kingDown && hyp(K.x - u.x, K.z - u.z) < 17 ? K : this.near(u, 15, this._A), L = D.ENEMY[u.ty].yet; if (!T) { u.ab = .6; return; }
    const ad = L[(u.yi = (u.yi ?? -1) + 1) % L.length], ofke = u.hp < u.max * .5, d = u.dmg; u.ab = ofke ? 4.8 : 6.4; u.ry = Math.atan2(T.x - u.x, T.z - u.z); const dx = Math.sin(u.ry), dz = Math.cos(u.ry), an = (n, s, c) => { u.casting = c; u.an.once(n, s, true); }, A = () => this._A[Math.random() * this._A.length | 0] || K; this.emit('patronYet', u, ad);
    if (ad === 'yer') { an('2H_Melee_Attack_Chop', .85, 1.5); for (let i = 0; i < 5; i++) this.uyar(u.x + dx * (3 + i * 2.7), u.z + dz * (3 + i * 2.7), 2.1, 'yer', { t: -i * .12, dmg: d * 1.1 }); if (ofke) for (const s of [-1, 1]) { const y = u.ry + s * .55; for (let i = 0; i < 4; i++) this.uyar(u.x + Math.sin(y) * (3 + i * 2.7), u.z + Math.cos(y) * (3 + i * 2.7), 1.9, 'yer', { t: -.25 - i * .12, dmg: d }); } }
    else if (ad === 'don') { an('2H_Melee_Attack_Spin', .95, 2.4); this.uyar(u.x, u.z, 5.4, 'don', { dmg: d * 1.2, own: u }); }
    else if (ad === 'er') { an('Spellcast_Summon', 2.2, 1.6); this.ses.play('buyu'); this.yardimci('er', u, ofke ? 7 : 5, 3.4); }
    else if (ad === 'yavru') { an('Spellcast_Summon', 2.2, 1.2); this.ses.play('buyu'); const Y = [W.dusman.Y].flat(); this.yardimci(D.ENEMY[u.m]?.boss ? Y[0] : D.ENEMY[u.m] ? u.m : Y[this.S.day % Y.length], u, ofke ? 6 : 4, 3.6, { yavru: 1 }); }
    else if (ad === 'atil') { u.casting = 1; u.an.play(u.idle); const x = T.x, z = T.z; this.uyar(x, z, 3, u.m === 'akrep' ? 'zehir' : 'yer', { l: 1.05, dmg: d * 1.25 }); this.after(.62, () => { if (!u.dead) { u.casting = 0; u.dash = { x, z, sp: 27 }; } }); }
    else if (ad === 'zehir') { an('Spellcast_Shoot', 1.2, 1.1); for (let i = 0; i < 5; i++) { const t = i ? A() : T; this.uyar(t.x + (i ? rnd(-2.4, 2.4) : 0), t.z + (i ? rnd(-2.4, 2.4) : 0), 2, 'zehir', { t: -i * .14, dmg: d * .6, iz: 4.5 }); } }
    else if (ad === 'lav') { an('Spellcast_Summon', 2.4, 1.3); this.ses.play('mancinik', .8); for (let i = 0; i < (ofke ? 8 : 6); i++) { const t = i ? A() : T; this.uyar(t.x + (i ? rnd(-3, 3) : 0), t.z + (i ? rnd(-3, 3) : 0), 2.2, 'lav', { t: -i * .18, l: 1.35, dmg: d, iz: 3, dus: 1 }); } }
    else if (ad === 'yagmur') { an('Spellcast_Summon', 2.4, 1.6); this.ses.play('buyu'); for (let i = 0; i < 8; i++) { const t = A(); this.uyar(t.x + rnd(-1.6, 1.6), t.z + rnd(-1.6, 1.6), 2, u.shot === 'kor' ? 'lav' : 'buz', { t: -i * .16, l: 1.25, dmg: d }); } }
    else if (ad === 'yildiz') { an('Spellcast_Raise', 1.6, 1.4); this.ses.play('buyu'); for (let i = 0; i < 10; i++) { const t = i % 3 ? A() : K; this.uyar(t.x + rnd(-3, 3), t.z + rnd(-3, 3), 2, 'yildiz', { t: -i * .2, l: 1.3, dmg: d, dus: 1 }); } }
    else if (ad === 'kum') { an('Spellcast_Summon', 2.4, 1.4); this.ses.play('buyu'); const x = T.x, z = T.z; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; this.uyar(x + Math.sin(a) * 4.4, z + Math.cos(a) * 4.4, 2.1, 'kum', { t: -.05 * i, l: 1.1, dmg: d }); } this.uyar(x, z, 2.7, 'kum', { t: -1.1, l: 1.1, dmg: d * 1.2 }); }
    else if (ad === 'dalga') { an('2H_Melee_Attack_Chop', .85, 1.6); this.ses.play('buz'); for (let i = 0; i < 5; i++) { const bos = (Math.random() * 5 | 0) - 2; for (let j = -2; j <= 2; j++) if (j !== bos) this.uyar(u.x + dx * (3.4 + i * 3.1) + dz * j * 3.1, u.z + dz * (3.4 + i * 3.1) - dx * j * 3.1, 1.75, 'dalga', { t: -i * .34, l: 1.25, dmg: d }); } }
    else if (ad === 'ag') { an('Spellcast_Shoot', 1.2, 1); for (let i = 0; i < 3; i++) this.uyar(T.x + T.vx * .5 + (i ? rnd(-3, 3) : 0), T.z + T.vz * .5 + (i ? rnd(-3, 3) : 0), 2.6, 'ag', { t: -i * .3, l: 1, dmg: d * .4, yavas: 3 }); }
    else if (ad === 'kabus') { an('Spellcast_Raise', 1.6, 1.2); this.ses.play('buyu'); for (let i = 0; i < 5; i++) this.after(i * .55, () => { if (!u.dead && !u.yield && !this.kingDown) this.uyar(K.x + K.vx * .25, K.z + K.vz * .25, 2.1, 'kabus', { l: 1, dmg: d * .9 }); }); }
    else if (ad === 'kabuk') { u.kalkan = 4; u.casting = 1; u.an.once('Block', 1, true); this.ses.play('buz'); this.fx.ring(u.x, u.z, 1, 5, .5, [1.4, 1.6, 2]); this.after(3.2, () => { if (!u.dead && !u.yield) { u.casting = 1.6; u.an.once('2H_Melee_Attack_Spin', .95, true); this.uyar(u.x, u.z, 5, 'don', { dmg: d * 1.15, own: u }); } }); }
    else if (ad === 'klon') { u.casting = .7; this.ses.play('buyu'); this.sis(u.x, u.z); const n = ofke ? 4 : 3; for (const q of this.units) if (q.klon === u && !q.dead) q.gone = true; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + 1, q = this.enemy(u.ty, clamp(u.x + Math.sin(a) * 4.4, -60, 60), u.z + Math.cos(a) * 4.4, { lane: u.lane, gold: 0, klon: u, boss: 0, wait: .4 }); this.bossU = u; q.max = q.hp = u.max * .035; q.dmg = d * .4; q.ry = u.ry; this.sis(q.x, q.z); if (i === (Math.random() * n | 0)) { const x = q.x, z = q.z; q.x = u.x; q.z = u.z; u.x = x; u.z = z; } } }
    else if (ad === 'kayb') { u.casting = 1.5; this.ses.play('buyu'); this.sis(u.x, u.z); u.hide = true; this.after(.95, () => { u.hide = false; if (u.dead || u.yield) return; const y = this.kingDown ? { x: 0, z: 0, ry: 0 } : K; u.x = clamp(y.x - Math.sin(y.ry) * 2.6, -42, 42); u.z = clamp(y.z - Math.cos(y.ry) * 2.6, -42, 17); u.ry = Math.atan2(y.x - u.x, y.z - u.z); this.sis(u.x, u.z); this.uyar(u.x, u.z, 4, NO > 6 ? 'diken' : u.m === 'golge' || NO >= 5 ? 'kabus' : 'buz', { l: .95, dmg: d * 1.15 }); u.an.once(u.at, .8, true); }); }
    else if (!this.oteHareket(ad, u, T, ofke, an, A)) u.ab = 1;
  },
  sis(x, z, c = NO === 2 ? [.95, .78, .5] : NO > 6 ? GOR.toz : [.28, .2, .42]) { for (let i = 0; i < 12; i++) this.fx.p({ x: x + rnd(-.8, .8), y: rnd(.4, 2.6), z: z + rnd(-.5, .5), vx: rnd(-1.4, 1.4), vy: rnd(.2, 1.4), vz: rnd(-1, 1), l: rnd(.5, .9), s0: 1.2, s1: 2.6, c: 'puff', ad: 0, col: c, a: .75, r: rnd(0, 6), vr: 1 }); },

  // ---------- özel düşmanlar ----------
  ozel(u, dt) { // true: bu adımda başka bir şey yapmasın
    const t = u.tk; if (!t) return false; if (NO > 6 && this.oteOzel(u, dt)) return true; if (u.camp) return false;
    if (u.dal > 0) { u.dal -= dt; if (Math.random() < dt * 22) this.fx.dust(u.x + (u.ax - u.x) * (1 - u.dal / 1.7), u.z + (u.az - u.z) * (1 - u.dal / 1.7), 1, GOR.toz); if (u.dal <= 0) { u.hide = false; u.x = u.ax; u.z = u.az; u.wait = .5; u.an.once('Skeletons_Awaken_Floor', 3.4, true); this.fx.dust(u.x, u.z, 14, GOR.toz); this.fx.burst(u.x, .3, u.z, 10, { sp: 5, up: 7, l: .7, s0: .35, s1: .2, cell: 'chip', col: [.62, .46, .28], g: 15 }); this.ses.play('kazma', .7); this.emit('dalis', u); } return true; }
    if (t.dalar && !u.daldi && u.lane && this.wallUp(u.lane)) { const G = GATES[u.lane], h = u.lane === 'N', s = h ? G.z - u.z : (u.x - G.x) * Math.sign(G.x); if (s > 0 && s < 7.5) { u.daldi = 1; u.dal = 1.7; u.hide = true; u.ax = h ? clamp(u.x, -9, 9) : G.x - Math.sign(G.x) * 3.6; u.az = h ? G.z + 3.6 : clamp(u.z, -9, 6); this.fx.dust(u.x, u.z, 12, GOR.toz); this.ses.play('kazma', .5); return true; } }
    if (t.tirman && u.lane) { const G = GATES[u.lane], q = Math.abs(u.lane === 'N' ? u.z - G.z : u.x - G.x), b = u.boss ? 2.6 : 1.7; u.y = this.wallUp(u.lane) && q < b ? (1 - (q / b) ** 2) * 2.7 : 0; }
    u.oz = (u.oz ?? rnd(1.5, 4)) - dt; if (u.oz > 0) return false; u.oz = 1;
    if (t.sifa) { let n = 0; for (const q of this._E) if (q !== u && !(q.sfk > 0) && q.hp < q.max * .98 && hyp(q.x - u.x, q.z - u.z) < 6.5) { this.heal(q, q.max * (q.boss ? .012 : .12)); q.sfk = 3; n++; // aynı düşmanı üç saniyede bir şifacı iyileştirir, sürü ölümsüz olmasın
      this.fx.p({ x: q.x, y: 1.6 * q.sc, z: q.z, vx: 0, vy: 1.4, vz: 0, l: .8, s0: .7, s1: .2, c: 'glow', ad: 1, col: [.3, 2, .7], a: 1, r: 0, vr: 0 }); } if (n) { u.oz = 3.2; this.fx.ring(u.x, u.z, .6, 6.5, .7, [.3, 1.6, .6]); } }
    else if (t.atil && !u.boss) { const K = this.king, d = hyp(K.x - u.x, K.z - u.z); if (!this.kingDown && d < 12 && d > 3) { this.sis(u.x, u.z); u.x = K.x - Math.sin(K.ry) * 1.5 + rnd(-.5, .5); u.z = K.z - Math.cos(K.ry) * 1.5; u.ry = K.ry; this.sis(u.x, u.z); u.cd = .5; u.wait = .25; u.oz = 7; this.ses.play('kilic', .4); } }
    return false;
  },
  zehirle(u, dt) { if (!(u.zh > 0)) return; if (u === this.king && this.S.yad?.merhem) { u.zh = 0; return; } u.zh -= dt; u.zt = (u.zt || 0) - dt; if (u.zt > 0) return; u.zt = .5; if (Math.random() < .7) this.fx.p({ x: u.x + rnd(-.3, .3), y: rnd(.6, 1.7), z: u.z + .2, vx: 0, vy: 1, vz: 0, l: .6, s0: .4, s1: .1, c: 'disc', ad: 0, col: [.45, .8, .15], a: .8, r: 0, vr: 0 }); this.damage(u, u.zd * .5, { sessiz: 1, zehir: 1 }); },
  patla(u) { const r = u.tk.patlar; this.after(.12, () => { this.fx.burst(u.x, .6, u.z, 14, { sp: 7, up: 5, l: .55, s0: .9, cell: 'glow', ad: 1, col: [[3, 1, .15], [3, 1.9, .5]], dr: 2 }); this.fx.ring(u.x, u.z, .4, r + .7, .35, [3, 1.1, .2]); this.fx.light(u.x, u.z, 6, [3, 1.2, .25], .4); this.ses.play('patlama', .35); this.boom(u.x, u.z, r, u.dmg * 1.7, 'E', { kb: 5 }); this.boom(u.x, u.z, r, u.max * .5, 'A', { kb: 3, sessiz: 1 }); for (const k of 'NEW') if (this.wallUp(k)) { const G = GATES[k], q = k === 'N' ? Math.abs(u.z - G.z) : Math.abs(u.x - G.x); if (q < r && Math.abs(k === 'N' ? u.x : u.z) < HALF + 1) this.hitWall(k, u.dmg * 1.6, { x: u.x, z: u.z, ry: 0 }); } }); },
  // ölüler bir kez daha kalkar: ateşle ya da ışıkla düşen kalkmaz
  dirilir(u) { return this.kural === 'dirilis' && !u.boss && !u.dirildi && !u.isik && !(u.burn > 0) && u.m.startsWith('i_') && Math.random() < Math.min(.75, .42 + .02 * this.S.day) * this.kuralK(); },
  dirilt(u) { u.dead = false; u.dirildi = 1; u.kalkacak = 0; u.dt = 0; u.y = 0; u.hp = u.max = u.max * (this.S.day < 10 ? .4 : .5); u.gold = 0; u.an.hold = false; u.an.stop(); u.an.play(u.idle); u.an.once('Skeletons_Awaken_Floor', 2.6, true); u.wait = .9; if (this.night) this.night.total++; this.fx.ring(u.x, u.z, .3, 2, .5, [1.5, .5, 2.6]); this.fx.burst(u.x, .4, u.z, 6, { sp: 2, up: 5, l: .8, s0: .5, cell: 'glow', ad: 1, col: [1.4, .5, 2.6] }); },

  // ---------- gece kuralları ----------
  kuralK() { return D.ANIT_GUC[this.S.b.anit || 0]; },
  kuralBas() {
    const k = this.kural = D.kuralNe ? D.kuralNe(this.S.day) : null; this.menzil = 1; this.lavT = 5; const q = this.kuralK(); this.oteBas(k, q); if (!k) return;
    if (k === 'firtina') { this.menzil = 1 - .42 * q; this.w.snowU.storm.value = .45 + .6 * q; this.e.sis = 1 - .3 * q; } if (k === 'kabarma') this.warmTo = this.halka() * (1 - .45 * q); if (k === 'dirilis') this.e.sis = 1 - .18 * q; this.emit('kural', k);
  },
  kuralBit() { this.oteBit(); if (!this.kural && !this.w.snowU.storm.value) { this.e.sis = 1; return; } const k = this.kural; this.kural = null; this.menzil = 1; this.w.snowU.storm.value = 0; this.e.sis = 1; if (k === 'kabarma' && this.S) this.warmTo = this.S.flags.bitti ? 200 : this.halka(); },
  halka() { return D.WARM[this.S.b.ocak || 0] || -6; },
  suda(u) { return this.kural === 'kabarma' && hyp(u.x, u.z) > U.uWarm.value.z + .4; }, // kabaran suyun içinde
  stepKural(dt) {
    this.oteAdim(dt);
    if (this.kural === 'lavtopu') { this.lavT -= dt; if (this.lavT <= 0) { const q = this.kuralK(); this.lavT = rnd(2.2, 3.4) / Math.max(.25, q); const L = Math.random() < .5 ? this._A : this._E, h = Math.random() < .4 ? this.king : L[Math.random() * L.length | 0] || this.king; this.uyar(h.x + (h.vx || 0) * .8 + rnd(-1.4, 1.4), h.z + (h.vz || 0) * .8 + rnd(-1.4, 1.4), 2.7, 'lav', { l: 1.7, dmg: 15 * D.ZOR.dmg(this.S.day), iki: 1, dus: 1, iz: 2.4 }); this.ses.play('mancinik', .4); } }
    if (this.kural === 'kabarma' && Math.random() < dt * 9) { const k = this.king; if (this.suda(k) && hyp(k.vx, k.vz) > 1) this.fx.p({ x: k.x + rnd(-.3, .3), y: .15, z: k.z, vx: rnd(-1, 1), vy: 2, vz: rnd(-1, 1), l: .4, s0: .25, s1: .1, c: 'disc', ad: 0, col: [.8, .95, 1], a: .8, r: 0, vr: 0 }); }
    const C = this.S.cards; if (C.yildiz && this.phase === 'gece' && this._E.length) { this.yilT = (this.yilT ?? 6) - dt; if (this.yilT <= 0) { this.yilT = 10; for (let i = 0; i < C.yildiz; i++) { const t = this.cluster(3) || this._E[0]; if (t) this.after(i * .4, () => this.zones.push({ ty: 'meteor', x: t.x + rnd(-1, 1), z: t.z + rnd(-1, 1), r: 2.6, t: 0, l: .6, dmg: this._st.dmg * 3 })); } } }
    if (C.gelgit && this.phase === 'gece') { this.gelT = (this.gelT || 0) + dt; if (this.gelT > 1) { this.gelT = 0; const q = .003 * C.gelgit; this.hearthHp = Math.min(this.hearthMax(), this.hearthHp + this.hearthMax() * q); for (const k of 'NEW') if (this.wallUp(k)) { this.S.wall[k] = Math.min(this.wallMax(k), this.S.wall[k] + this.wallMax(k) * q); this.surGorun(k); } } }
  },
  // kuyu/kor/zehir birikintisi
  stepIz(z, dt) { z.tk = (z.tk || 0) - dt; if (z.tk <= 0) { z.tk = .5; this.boom(z.x, z.z, z.r, z.dmg, 'E', { sessiz: 1 }); if (z.iki) this.boom(z.x, z.z, z.r, z.dmg, 'A', { sessiz: 1 }); } },

  // mancınığın diyara göre değişen etkisi
  topEtki(s) { const T = W.top, r = s.sp + .4; if (!T) return; const oc = this.oteTop(s, T, r); for (const u of this._E) { if (u.dead || hyp(u.x - s.tx, u.z - s.tz) > r + u.r) continue; if (T === 'alev' || T === 'yildiz') u.burn = Math.max(u.burn || 0, 3); if (T === 'yavas') u.yavas = 3; if ((T === 'sersem' || T === 'yildiz') && !u.boss) u.stun = Math.max(u.stun || 0, T === 'sersem' ? 1.3 : .7); if (T === 'isik') u.isik = 4; } const c = oc || { alev: [3, 1.6, .4], yavas: [.3, 1.6, 2], sersem: [2, 2, 2.2], isik: [2.6, 2.4, 1.6], yildiz: [2.4, 2, 3] }[T]; this.fx.burst(s.tx, .5, s.tz, 14, { sp: 7, up: 5, l: .6, s0: .9, cell: 'glow', ad: 1, col: c, dr: 2 }); this.fx.light(s.tx, s.tz, s.sp + 4, c, .4); },
};
