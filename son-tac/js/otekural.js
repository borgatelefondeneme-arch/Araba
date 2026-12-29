// Öte diyarların (7–12) gece kuralları, düşman huyları ve patron hareketleri (Game sınıfına eklenir)
import * as D from './veri.js';
import { NO, W, GOR } from './diyar.js';
import { GATES, HALF } from './bolge.js';
import { THREE } from './motor.js';
const rnd = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sec = (L) => L[Math.random() * L.length | 0];
const FENER = { N: [3.6, -HALF + 2.8], E: [HALF - 2.8, -.6], W: [-HALF + 2.8, -.6] }; // karanlık gecede kralın yakacağı fenerler: kapıların içi

const TAS = [2, 0], ALT = [3, 1], ODUN = [5, 0], BEYAZ = [1, 0], KUMAS = [0, 3], YAP = [1, 2];
export const OteKural = {
  // ---------- anıtların tepesi: yel gülü, tuğ, ışık aynası, tütsü ocağı, sarkaç, altın halka ----------
  anitUst(B, g, lv, mat, kr) {
    const o = new THREE.Group(), k = .85 + lv * .12, y0 = 1.9 + lv * .25, ek = (geo, c, a = .2, b = .95, h = o) => { const m = this.stone(geo, mat, c, a, b); h.add(m); return m; }, tas = (r, x, y, z = 0, h = o) => { const m = new THREE.Mesh(kr.geometry, kr.material); m.castShadow = true; m.scale.setScalar(r); m.position.set(x, y, z); h.add(m); return m; }; o.position.y = y0; o.scale.setScalar(k); g.add(o); const don = (hiz) => { B.kristal = o; B.ky = y0 + .12; B.kd = hiz; };
    if (NO === 7) { ek(new THREE.CylinderGeometry(.06, .1, 1.9, 8).translate(0, .95, 0), ODUN); for (let i = 0; i < 4; i++) ek(new THREE.SphereGeometry(.22, 8, 6).scale(.35, .5, 2.6).translate(0, 0, .72).rotateX(-.16).rotateY(i * 1.571).translate(0, 1.5, 0), i % 2 ? KUMAS : BEYAZ); ek(new THREE.ConeGeometry(.17, .5, 6).translate(0, 2.1, 0), ALT); for (let i = 0; i < 4; i++) ek(new THREE.OctahedronGeometry(.17).scale(.8, 1.3, .3).rotateY(i * 1.571).translate(Math.sin(i * 1.571) * 1.25, 1.16 - .1 * i, Math.cos(i * 1.571) * 1.25), ALT); don(1.6); }
    else if (NO === 8) { ek(new THREE.CylinderGeometry(.07, .1, 2.7, 8).translate(0, 1.35, 0), ODUN); for (const [y, r] of [[2.2, .42], [1.55, .5], [.95, .56]]) { ek(new THREE.ConeGeometry(r, .85, 12).translate(0, y - .15, 0), y === 1.55 ? BEYAZ : KUMAS); ek(new THREE.TorusGeometry(r * .34, .07, 6, 14).rotateX(Math.PI / 2).translate(0, y + .22, 0), ALT); } ek(new THREE.SphereGeometry(.2, 12, 9).translate(0, 2.8, 0), ALT); for (const s of [-1, 1]) ek(new THREE.TorusGeometry(.34, .07, 6, 14, Math.PI).rotateZ(Math.PI).translate(0, 3.2, 0), ALT); don(.35); }
    else if (NO === 9) { ek(new THREE.CylinderGeometry(.09, .14, .5, 8).translate(0, .25, 0), TAS); ek(new THREE.TorusGeometry(.92, .11, 8, 30).translate(0, 1.5, 0), ALT); const m = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .08, 30).rotateX(Math.PI / 2).translate(0, 1.5, 0), new THREE.MeshStandardMaterial({ color: '#bff2ff', emissive: '#3fc4e8', emissiveIntensity: .55, roughness: .08, metalness: .3 })); m.castShadow = true; o.add(m); for (const [x, y, r] of [[0, 2.56, .2], [-1.02, 1.5, .15], [1.02, 1.5, .15]]) tas(r, x, y); don(.6); }
    else if (NO === 10) { ek(new THREE.LatheGeometry([[.25, 0], [.16, .3], [.3, .5], [.86, .72], [.98, 1.05], [.84, 1.05], [.7, .84], [0, .8]].map(q => new THREE.Vector2(...q)), 14), ALT, .15, .9); for (let i = 0; i < 9; i++) { const a = i * 2.4; ek(new THREE.SphereGeometry(.2, 7, 5).scale(.6, 1.3, .35).rotateY(a).translate(Math.sin(a) * .5, 1.05 + (i % 3) * .1, Math.cos(a) * .5), i % 3 ? YAP : KUMAS); } tas(.34, 0, 1.05); for (let i = 0; i < 3; i++) ek(new THREE.CylinderGeometry(.03, .03, .9, 5).rotateZ(.2).rotateY(i * 2.09).translate(Math.sin(i * 2.09) * .3, 1.4, Math.cos(i * 2.09) * .3), ODUN); B.duman = [.45, .95, .3]; }
    else if (NO === 11) { for (const s of [-1, 1]) ek(new THREE.CylinderGeometry(.1, .15, 2.5, 8).translate(s * .82, 1.25, 0), ALT); ek(new THREE.BoxGeometry(2.1, .26, .34).translate(0, 2.55, 0), ODUN); ek(new THREE.CylinderGeometry(.5, .5, .14, 22).rotateX(Math.PI / 2).translate(0, 2.95, 0), BEYAZ); ek(new THREE.TorusGeometry(.5, .08, 7, 22).translate(0, 2.95, 0), ALT); ek(new THREE.BoxGeometry(.05, .36, .05).translate(0, .15, 0).rotateZ(-.31).translate(0, 2.95, .1), KUMAS); ek(new THREE.BoxGeometry(.06, .27, .05).translate(0, .11, 0).rotateZ(-3.67).translate(0, 2.95, .1), KUMAS); const s = B.sarkac = new THREE.Group(); s.position.y = 2.42; o.add(s); ek(new THREE.CylinderGeometry(.035, .035, 1.7, 6).translate(0, -.85, 0), ODUN, .2, .95, s); ek(new THREE.CylinderGeometry(.36, .36, .14, 20).rotateX(Math.PI / 2).translate(0, -1.75, 0), ALT, .3, .97, s); }
    else { ek(new THREE.TorusGeometry(1, .15, 10, 40).translate(0, 1.35, 0), ALT, .3, .97); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; tas(.17, Math.sin(a) * 1, 1.35 + Math.cos(a) * 1 - .1, .1); } don(.5); }
  },
  // ---------- kurallar ----------
  oteBas(k, q) {
    this.zk = 1; this.es = null; this.esT = 7; this.suruT = 9; this.bulutlar = []; this.bulT = 6; this.zkT = 6;
    if (k === 'karanlik') { this.menzil = 1 - .5 * q; this.e.sis = 1 - .24 * q; this.fenerler = [...'NEW'].map(l => { const [x, z] = FENER[l], m = this.p.mesh('lantern_standing', 1.7); m.position.set(x, 0, z); this.e.scene.add(m); this.w.clearFor(x, z, 1); return { l, x, z, m, t: 0 }; }); }
    if (k === 'zehirsis') this.e.sis = 1 - .12 * q; if (k === 'ruzgar') this.w.snowU.storm.value = .12;
  },
  oteBit() { for (const f of this.fenerler || []) this.e.scene.remove(f.m); this.fenerler = null; this.bulutlar = []; this.es = null; this.zk = 1; },
  oteAdim(dt) {
    const k = this.kural, q = this.kuralK(), K = this.king, S = this.S, gece = this.phase === 'gece';
    if (this.es) this.stepEsinti(dt);
    if (k === 'ruzgar' && gece && !this.es && (this.esT -= dt) <= 0) { this.esT = rnd(6.5, 9.5) / Math.max(.35, q); const a = Math.random() * 6.283; this.esinti(Math.sin(a), Math.cos(a), 2.4 + 2.2 * q, 2.6, 'hepsi'); }
    if (k === 'suru' && gece && (this.suruT -= dt) <= 0) { this.suruT = rnd(11, 15) / Math.max(.35, q); this.suruYol(q); }
    if (k === 'karanlik' && this.fenerler) for (const f of this.fenerler) { if (f.t > 0) f.t -= dt; if (!this.kingDown && gece && f.t < 34 && hyp(K.x - f.x, K.z - f.z) < 2.1) { if (f.t <= 0) { this.ses.play('ates', .7); this.fx.ring(f.x, f.z, .4, 7, .8, [2.6, 1.7, .5]); this.fx.burst(f.x, 2, f.z, 14, { sp: 3, up: 4, l: .9, s0: .6, cell: 'glow', ad: 1, col: [3, 1.8, .5] }); this.emit('fener', f.l); } f.t = 40; } }
    if (k === 'zehirsis' && gece && (this.bulT -= dt) <= 0) { this.bulT = rnd(8, 12) / Math.max(.35, q); if (this.bulutlar.length < 3) { const l = sec(this.night ? this.lanes() : ['N']), h = l === 'N', s = l === 'E' ? 1 : -1; this.bulutlar.push({ x: h ? rnd(-9, 9) : s * 30, z: h ? -30 : rnd(-12, 6), r: 3.3, t: 0, f: Math.random() * 6 }); this.emit('bulut'); } }
    if (this.bulutlar?.length) this.stepBulut(dt, q);
    if (k === 'zaman' && gece) { this.zkT -= dt; if (this.zkT <= 0) { const hizli = this.zk <= 1 && this.zkS !== 1; this.zkS = hizli ? 1 : -1; this.zk = hizli ? 1 + .5 * q : .5; this.zkT = hizli ? 6.5 : 6; this.fx.ring(0, 0, 1, 22, 1.1, hizli ? [2.6, .9, .2] : [.4, 1.2, 2.4]); this.ses.play('boynuz', .28, hizli ? 1.5 : .8); this.emit('zaman', hizli); } }
    if (S.cards.ozsu && gece && !this.kingDown) this.heal(K, K.max * .01 * S.cards.ozsu * dt);
    const b = this.bossU; if (b && !b.dead && D.ENEMY[b.ty]?.yet?.includes('iz')) { this.izT = (this.izT || 0) - dt; if (this.izT <= 0) { this.izT = .22; (this.izler ||= []).push([K.x, K.z]); if (this.izler.length > 14) this.izler.shift(); } }
  },
  // bora: önce yerde yön çizgileri belirir, sonra herkesi iter. kim: 'hepsi' ya da 'A' (yalnız bizimkiler)
  esinti(dx, dz, guc, sure, kim) { this.es = { dx, dz, guc, kim, t: -1.5, l: sure }; this.emit('bora', dx, dz); },
  stepEsinti(dt) {
    const e = this.es, on = e.t < 0; e.t += dt; if (e.t < 0) return; if (on) { this.ses.play('buz', .55, .5); this.e.shake = Math.max(this.e.shake, .35); } this.w.snowU.storm.value = .8; if (e.t > e.l) { this.es = null; this.w.snowU.storm.value = this.kural === 'ruzgar' ? .12 : 0; return; }
    const g = e.guc * Math.min(1, (e.l - e.t) * 2) * 6 * dt; for (const L of e.kim === 'A' ? [this._A] : [this._A, this._E]) for (const u of L) { if (u.boss || u.asleep || u.camp) continue; if (u.side === 'E' && u.lane && this.wallUp(u.lane)) { const s = this.sideOf(u, u.lane); if (s < 0 && s > -4.5) continue; } const m = u.tk?.ucar ? 1.5 : 1; u.kx += e.dx * g * m; u.kz += e.dz * g * m; }
    const t = this.e.target; if (Math.random() < dt * 26) this.fx.p({ x: t.x - e.dx * 12 + rnd(-14, 14), y: rnd(.3, 3), z: t.z - e.dz * 12 + rnd(-14, 14), vx: e.dx * 24, vy: 0, vz: e.dz * 24, l: .7, s0: .5, s1: .2, c: 'leaf', ad: 0, col: [.8, .95, .7], a: .8, r: rnd(0, 6), vr: 9 });
  },
  // koşan sürü: çizgi boyunca uyarı, ardından boğalar geçer; önüne çıkan iki tarafı da ezer
  suruYol(q) {
    const K = this.king, L = this.night ? this.lanes() : ['N'], disari = !this.kingDown && (K.z < -HALF - 1 || Math.abs(K.x) > HALF + 1), l = sec(L), G = GATES[l]; let x, z, a; if (disari && Math.random() < .6) { x = K.x; z = K.z; a = Math.random() < .5 ? Math.PI / 2 : 0; if (Math.abs(K.x) < HALF + 2) a = Math.PI / 2; else if (K.z > -HALF - 2) a = 0; } else if (l === 'N') { x = 0; z = G.z - rnd(4.5, 11); a = Math.PI / 2; } else { x = G.x + Math.sign(G.x) * rnd(4.5, 11); z = -4; a = 0; }
    a += rnd(-.12, .12) + (Math.random() < .5 ? Math.PI : 0); this.suruGec(x, z, a, 17 * D.ZOR.dmg(this.S.day) * (.4 + .6 * q), 6);
  },
  suruGec(x, z, a, dmg, n = 6, ben) {
    const dx = Math.sin(a), dz = Math.cos(a), R = 21, B = 1.5, V = 17; for (let i = 0; i * 2.7 <= R * 2; i++) { const s = i * 2.7 - R; this.zones.push({ ty: 'uyari', kind: 'suru', x: x + dx * s, z: z + dz * s, r: 2, t: -s / V - R / V, l: B, dmg, iki: ben ? 0 : 1, az: 1 }); }
    this.ses.play('deprem', .5, .7); this.after(B - .15, () => { for (let i = 0; i < n; i++) { const o = (i % 3 - 1) * 1.15 + rnd(-.2, .2), g = (i / 3 | 0) * 2.6 + rnd(0, .8), u = this.spawnUnit(this.crowds.boga ? 'boga' : 'i_zirh', 'A', x - dx * (R + g) + dz * o, z - dz * (R + g) - dx * o, { deco: true, sc: rnd(.95, 1.15), ry: a, kos: { dx: dx * V, dz: dz * V, t: (R * 2 + 5) / V } }); u.an.play('Running_A', 1.7); } });
  },
  stepKos(u, dt) { const k = u.kos; u.x += k.dx * dt; u.z += k.dz * dt; u.an.play('Running_A', 1.7); if (Math.random() < dt * 14) this.fx.dust(u.x, u.z, 1, GOR.toz); if ((k.t -= dt) <= 0) u.gone = true; },
  // zehirli bulut köye süzülür; ateş, mancınık ve Kor Patlaması dağıtır
  stepBulut(dt, q) {
    for (let i = this.bulutlar.length - 1; i >= 0; i--) {
      const b = this.bulutlar[i]; b.t += dt; const d = hyp(b.x, b.z) || 1, sp = 1.15 + .5 * q; b.x += (-b.x / d * sp + Math.sin(b.t * .7 + b.f) * .7) * dt; b.z += (-b.z / d * sp + Math.cos(b.t * .6 + b.f) * .5) * dt; b.v = (b.v || 0) - dt;
      if (b.v <= 0) { b.v = .5; const g = D.ZOR.dmg(this.S.day) * (.5 + .5 * q); for (const u of this._A) if (hyp(u.x - b.x, u.z - b.z) < b.r + u.r) { u.zh = Math.max(u.zh || 0, 1.6); u.zd = Math.max(u.zd || 0, (u === this.king ? 5 : 4) * g); } }
      if (d < 3) { this.bulutlar.splice(i, 1); this.hitHearth(this.hearthMax() * .025 * q, { x: b.x, z: b.z }); this.fx.ring(0, 0, 5, 1, .6, [.9, 1.8, .2]); }
    }
  },
  dagit(x, z, r) { for (let i = (this.bulutlar?.length || 0) - 1; i >= 0; i--) { const b = this.bulutlar[i]; if (hyp(b.x - x, b.z - z) > r + b.r) continue; this.bulutlar.splice(i, 1); this.fx.ring(b.x, b.z, 1, 6, .6, [1.6, 2.4, .4]); for (let j = 0; j < 14; j++) this.fx.p({ x: b.x + rnd(-2, 2), y: rnd(.4, 2.6), z: b.z + rnd(-2, 2), vx: rnd(-4, 4), vy: rnd(.5, 2.5), vz: rnd(-4, 4), l: rnd(.5, 1), s0: 1.6, s1: 3.4, c: 'puff', ad: 0, col: [.5, .62, .18], a: .5, r: rnd(0, 6), vr: 1 }); this.ses.play('ates', .5); this.emit('bulutDagildi'); } },
  kuleMenzil(B) { if (this.menzil >= 1) return 1; if (this.fenerler?.some(f => f.t > 0 && hyp(f.x - B.x, f.z - B.z) < 13)) return 1; return this.menzil; },

  // ---------- düşman huyları ----------
  hizE(u) { // düşman yürüyüşünün çarpanı
    let s = this.zk || 1; const t = u.tk; if (t?.kurmali) { const f = (this.time + (u.kf ??= rnd(0, 3.6))) % 3.6; s *= f < 2.1 ? 1.75 : u.boss ? .45 : .14; } if (this.S.cards.sarmasik && u.lane && !u.boss && !t?.ucar && this.wallUp(u.lane)) { const q = this.sideOf(u, u.lane); if (q < 0 && q > -6) s *= 1 - .2 * this.S.cards.sarmasik; } return s;
  },
  oteOzel(u, dt) { // true: bu adımda başka bir şey yapmasın
    const t = u.tk; if (u.zp) { const z = u.zp; z.t += dt / z.s; const k = Math.min(1, z.t); u.x = z.x0 + (z.x1 - z.x0) * k; u.z = z.z0 + (z.z1 - z.z0) * k; u.y = Math.sin(k * Math.PI) * z.h; if (k >= 1) { u.zp = null; u.y = 0; this.fx.dust(u.x, u.z, 5, GOR.toz); } u.an.play(u.run, .3); return true; }
    if (t.ucar && u.lane) { const q = -this.sideOf(u, u.lane), b = 3.4; u.y = this.wallUp(u.lane) && Math.abs(q) < b ? (1 - (q / b) ** 2) * 2.2 : 0; }
    if (u.camp || u.casting > 0) return false;
    if (t.zipla) { u.zz = (u.zz ?? rnd(.6, 2)) - dt; const s = u.lane ? -this.sideOf(u, u.lane) : -1, G = GATES[u.lane]; if (u.lane && this.wallUp(u.lane) && s > 0 && s < 5.2) { const h = u.lane === 'N'; this.atla(u, h ? clamp(u.x + rnd(-1, 1), -9, 9) : G.x - Math.sign(G.x) * 3.4, h ? G.z + 3.4 : clamp(u.z + rnd(-1, 1), -9, 6), 4.4); return true; } if (u.zz <= 0 && !u.boss) { u.zz = rnd(1.5, 2.4); const v = hyp(u.vx, u.vz); if (v > .6) { this.atla(u, u.x + u.vx / v * 3.2, u.z + u.vz / v * 3.2, 1.7); return true; } } }
    if (t.tosla && !u.boss) { u.tz2 = (u.tz2 ?? rnd(1.5, 4)) - dt; if (u.tz2 <= 0) { u.tz2 = .5; const s = u.lane ? -this.sideOf(u, u.lane) : -1, dis = s > 0 && this.wallUp(u.lane), G = GATES[u.lane]; if (dis) { if (s > 3 && s < 9) { u.tz2 = rnd(5, 7); const h = u.lane === 'N', x = h ? clamp(u.x, -10, 10) : G.x + Math.sign(G.x) * 1.4, z = h ? G.z - 1.4 : clamp(u.z, -11, 9); this.hazirlan(u, x, z, () => { if (!u.dead) this.hitWall(u.lane, u.dmg * 3, u); }); return true; } } else { const T = this.near(u, 10.5, this._A, q => !(q === this.king && this.kingDown)), d = T ? hyp(T.x - u.x, T.z - u.z) : 0; if (d > 3.6) { u.tz2 = rnd(5, 7); this.uyar(T.x, T.z, 1.9, 'suru', { l: 1, dmg: u.dmg * 1.5 }); this.hazirlan(u, T.x, T.z); return true; } } } }
    return false;
  },
  atla(u, x, z, h) { u.zp = { x0: u.x, z0: u.z, x1: x, z1: z, h, t: 0, s: .5 + h * .07 }; u.ry = Math.atan2(x - u.x, z - u.z); },
  hazirlan(u, x, z, cb) { u.ry = Math.atan2(x - u.x, z - u.z); u.wait = .62; this.fx.dust(u.x - Math.sin(u.ry), u.z - Math.cos(u.ry), 6, GOR.toz); this.after(.6, () => { if (!u.dead && !(u.stun > 0)) u.dash = { x, z, sp: 19, cb }; }); },
  sekti(T, s) { this.fx.p({ x: s.tx, y: 1.2, z: s.tz, vx: 0, vy: 0, vz: 0, l: .22, s0: .8, s1: 2.2, c: 'spark', ad: 1, col: [1.2, 2.4, 2.8], a: 1, r: rnd(0, 3), vr: 5 }); this.ses.play('kilic', .25, 1.6); const h = s.king ? this.king : this.near(T, 11, this._A); if (h && !h.dead && !(h === this.king && this.kingDown)) this.shoot({ x: s.tx, z: s.tz, side: 'E' }, h, 'ok', T.dmg * (s.king ? .7 : .45), { y: 1.2 }); },

  // ---------- patron hareketleri ----------
  oteHareket(ad, u, T, ofke, an, A) {
    const K = this.king, d = u.dmg, dx = Math.sin(u.ry), dz = Math.cos(u.ry);
    if (ad === 'hortum') { an('Spellcast_Summon', 2.4, 1.3); this.ses.play('buyu'); const n = ofke ? 4 : 3; for (let i = 0; i < n; i++) { const a = u.ry + (i - (n - 1) / 2) * .7; this.zones.push({ ty: 'hortum', x: u.x + Math.sin(a) * 2.6, z: u.z + Math.cos(a) * 2.6, r: 1.7, t: -.5, l: 6.5, a, f: i * 2, dmg: d * .55, v: 0 }); } }
    else if (ad === 'savur') { an('Spellcast_Raise', 1.2, 1.7); this.esinti(dx, dz, 7.5, 1.5, 'A'); for (let i = 0; i < 4; i++) this.uyar(K.x + dx * (5 + i * 1.5) + rnd(-3, 3), K.z + dz * (5 + i * 1.5) + rnd(-3, 3), 2, 'yel', { t: -1.6 - i * .15, l: 1.4, dmg: d }); }
    else if (ad === 'suru') { an('2H_Melee_Attack_Chop', .85, 1.3); this.suruGec(T.x, T.z, u.ry + Math.PI / 2, d * .95, 6, 1); if (ofke) this.after(1.4, () => { if (!u.dead && !u.yield) this.suruGec(K.x, K.z, u.ry, d * .95, 6, 1); }); }
    else if (ad === 'yanki') { an('Spellcast_Raise', 1.6, 1.5); this.ses.play('buyu'); for (let h = 0; h < (ofke ? 4 : 3); h++) { const R = 3.4 + h * 3.3, n = Math.round(R * 6.28 / 3.1), b = Math.random() * n | 0; for (let i = 0; i < n; i++) { if (i === b || i === (b + 1) % n) continue; const a = i / n * 6.283 + h * .4; this.uyar(u.x + Math.sin(a) * R, u.z + Math.cos(a) * R, 1.6, 'billur', { t: -h * .42, l: 1.25, dmg: d * .9, az: i % 3 ? 1 : 0 }); } } }
    else if (ad === 'isin') { an('Spellcast_Shoot', 1.1, 1.2); const y = rnd(0, 1.57), at = (a, t) => { for (let i = -4; i <= 4; i++) this.uyar(K.x + Math.sin(a) * i * 2.5, K.z + Math.cos(a) * i * 2.5, 1.35, 'billur', { t, l: 1.15, dmg: d, az: i % 2 ? 1 : 0 }); }; at(y, 0); at(y + 1.571, 0); if (ofke) { at(y + .785, -.9); at(y + 2.356, -.9); } }
    else if (ad === 'diken') { an('Spellcast_Shoot', 1.2, 1.2); this.ses.play('kazma', .7); const n = ofke ? 4 : 3, y = rnd(0, 6); for (let j = 0; j < n; j++) { const a = y + j / n * 6.283; for (let i = 4; i >= 0; i--) this.uyar(K.x + Math.sin(a) * i * 2.2, K.z + Math.cos(a) * i * 2.2, 1.4, 'diken', { t: -(4 - i) * .13, l: 1.15, dmg: d * .85, az: 1, iz: i % 2 ? 0 : 2.6 }); } }
    else if (ad === 'sarmasik') { an('Spellcast_Raise', 1.6, 1.1); for (let i = 0; i < 4; i++) { const t = i ? A() : K; this.uyar(t.x + (t.vx || 0) * .5 + (i ? rnd(-2, 2) : 0), t.z + (t.vz || 0) * .5 + (i ? rnd(-2, 2) : 0), 2.5, 'diken', { t: -i * .25, l: 1.05, dmg: d * .5, yavas: 3 }); } }
    else if (ad === 'saat') { an('2H_Melee_Attack_Spin', .7, 2.2); this.ses.play('boynuz', .3, 1.4); const kol = (a0, y) => { for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) this.uyar(u.x + Math.sin(a0 + y * i * .524) * (2.8 + j * 2.5), u.z + Math.cos(a0 + y * i * .524) * (2.8 + j * 2.5), 1.35, 'cark', { t: -i * .17, l: 1.1, dmg: d, az: 1 }); }; kol(u.ry - .5, 1); if (ofke) kol(u.ry + 2.6, -1); }
    else if (ad === 'dur') { an('Spellcast_Summon', 2.4, 1.3); this.ses.play('boynuz', .4, .7); this.uyar(K.x, K.z, 5.4, 'cark', { l: 1.15, dmg: d * .3, yavas: 3 }); for (let i = 0; i < 5; i++) this.after(1.3 + i * .42, () => { if (!u.dead && !u.yield && !this.kingDown) this.uyar(K.x, K.z, 2, 'cark', { l: 1, dmg: d * .9 }); }); }
    else if (ad === 'taht') { an('Spellcast_Raise', 1.4, 1.4); const bx = (Math.random() * 3 | 0) - 1, bz = (Math.random() * 3 | 0) - 1; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (i !== bx || j !== bz) this.uyar(K.x + i * 3.5, K.z + j * 3.5, 1.95, 'taht', { t: -rnd(0, .35), l: 1.5, dmg: d * 1.1, dus: 1, az: 1 }); if (ofke) this.uyar(K.x + bx * 3.5, K.z + bz * 3.5, 2, 'taht', { t: -1.6, l: 1.3, dmg: d, dus: 1 }); }
    else if (ad === 'iz') { an('Spellcast_Raise', 1.2, 1.2); this.ses.play('buyu', .8, .7); const L = [...(this.izler || [])]; L.forEach(([x, z], i) => { if (i % 2) return; this.uyar(x, z, 1.8, 'taht', { t: -i * .07, l: 1, dmg: d }); }); this.after(1.2, () => { if (!u.dead && !u.yield && !this.kingDown) this.uyar(K.x, K.z, 2.4, 'taht', { l: 1, dmg: d * 1.1 }); }); }
    else return false; return true;
  },
  stepHortum(z, dt) {
    const K = this.king, T = !this.kingDown ? K : { x: 0, z: 0 }, a = Math.atan2(T.x - z.x, T.z - z.z); let f = (a - z.a) % 6.283; if (f > 3.1416) f -= 6.283; if (f < -3.1416) f += 6.283; if (z.t < 0) return; z.a += clamp(f, -1.15 * dt, 1.15 * dt); z.x += (Math.sin(z.a) * 4.6 + Math.cos(z.t * 2.2 + z.f) * 1.2) * dt; z.z += (Math.cos(z.a) * 4.6 + Math.sin(z.t * 1.8 + z.f) * 1.2) * dt;
    if ((z.v -= dt) <= 0) { z.v = .55; this.boom(z.x, z.z, z.r, z.dmg, 'E', { kb: 9 }); } if (Math.random() < dt * 20) this.fx.dust(z.x, z.z, 1, GOR.toz);
  },

  // ---------- mancınık ----------
  oteTop(s, T, r) {
    if (T === 'hepsi') T = sec(['savur', 'kement', 'billur', 'zehir', 'dur']); const C = { savur: [1.4, 2, 2.4], kement: [2.6, 1.7, .6], billur: [.7, 2.2, 2.8], zehir: [1.2, 2.3, .3], dur: [2.8, 1.6, .4] }[T]; if (!C) return null;
    for (const u of this._E) { const x = u.x - s.tx, z = u.z - s.tz, d = hyp(x, z) || .1; if (u.dead || d > r + u.r) continue; if (T === 'savur' && !u.boss) { u.kx += x / d * 15; u.kz += z / d * 15; } if (T === 'kement') { u.yavas = 3.5; if (!u.boss) { u.kx = -x * 4; u.kz = -z * 4; } } if (T === 'billur') { u.catlak = 4; u.ckat = 1.35; } if (T === 'zehir') { u.zh = 5; u.zd = Math.max(u.zd || 0, this._st.dmg * .55); } if (T === 'dur') { if (u.boss) u.yavas = 2; else u.stun = Math.max(u.stun || 0, 2); } }
    this.dagit(s.tx, s.tz, r + 1.5); return C;
  },

  // ---------- çizim ----------
  drawOte(T, real, n) {
    const fx = this.fx, L = this.e.light, t = this.e.target; if (!this.S) return; const an = this.builds.anit; if (an?.duman && Math.random() < real * 5) fx.p({ x: D.BUILD.anit.x + rnd(-.3, .3), y: 3.9, z: D.BUILD.anit.z, vx: rnd(-.2, .2), vy: 1.1, vz: 0, l: 1.8, s0: .5, s1: 1.7, c: 'puff', ad: 0, col: an.duman, a: .4, r: rnd(0, 6), vr: .6 });
    if (this.es) { const e = this.es, a = e.t < 0 ? Math.min(1, (e.t + 1.5) * 2) : Math.min(1, (e.l - e.t) * 2), r = Math.atan2(-e.dx, -e.dz), h = e.t < 0 ? 2.5 : 14; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const o = ((T * h + (i * 7 + j * 3) * .37) % 4) - 2, x = Math.round(t.x / 5) * 5 + i * 5, z = Math.round(t.z / 5) * 5 + j * 5 - 1; fx.flat('chev', x + e.dx * o, z + e.dz * o, 1.5, e.t < 0 ? 1.5 : 3.2, r, [1.5, 1.9, 2.3], a * (.35 + .5 * (1 - Math.abs(o) / 2)), .6); } }
    for (const f of this.fenerler || []) { const y = f.t > 0; if (y) { fx.spr('glow', f.x, 2.2, f.z, 2.6 + Math.sin(T * 7) * .2, [2.6, 1.5, .4], .8); fx.flat('ringSoft', f.x, f.z, 5, 5, T * .2, [2.4, 1.5, .4], .4, 1); L.add(f.x, f.z, 13, 1.5 * n, .9 * n, .35 * n); fx.bar(f.x, 3.5, f.z, 1.6, f.t / 40, [1, .75, .25], .16); } else { fx.flat('ring', f.x, f.z, 3.4 + Math.sin(T * 4) * .2, 3.4 + Math.sin(T * 4) * .2, 0, [2.4, 1.5, .4], .9, 1); fx.top('arrowDown', f.x, 3.6 + Math.sin(T * 5) * .2, f.z, 1.05, [1, .72, .2], 1); fx.spr('glow', f.x, 2.1, f.z, .8, [.4, .7, 1.4], .5); L.add(f.x, f.z, 3, .2, .16, .1); } }
    for (const b of this.bulutlar || []) { const a = Math.min(1, b.t); fx.flat('disc', b.x, b.z, b.r * 2.1, b.r * 2.1, 0, [.7, 1.3, .1], .2 * a, .4); fx.flat('ring', b.x, b.z, b.r * 2.2, b.r * 2.2, 0, [1.3, 2.4, .3], .7 * a, 1); for (let i = 0; i < 9; i++) { const q = i * 2.4 + T * (.25 + (i % 3) * .08), d = b.r * (.25 + .62 * ((i * .37) % 1)); fx.spr('puff', b.x + Math.sin(q) * d, .9 + (i % 3) * .75 + Math.sin(T + i) * .2, b.z + Math.cos(q) * d * .8, 3 + (i % 4) * .5, i % 2 ? [.42, .56, .12] : [.56, .7, .2], .42 * a, 0, i + T * .15); } L.add(b.x, b.z, b.r + 3, .25, .55, .05); if (Math.random() < real * 5) fx.p({ x: b.x + rnd(-2, 2), y: rnd(.5, 2), z: b.z + rnd(-2, 2), vx: 0, vy: .8, vz: 0, l: 1.1, s0: .3, s1: .6, c: 'disc', ad: 0, col: [.7, 1, .2], a: .7, r: 0, vr: 0 }); }
    for (const z of this.zones) if (z.ty === 'hortum') { const a = z.t < 0 ? 1 + z.t * 2 : Math.min(1, (z.l - z.t) * 2); fx.flat('ringSoft', z.x, z.z, z.r * 2.6, z.r * 2.6, -T * 6, [1.2, 1.8, 2.4], .9 * a, 1); for (let i = 0; i < 11; i++) { const y = i * .42, r = .3 + i * .15, q = T * (9 - i * .3) + i * 1.3; fx.spr('puff', z.x + Math.sin(q) * r + Math.sin(T * 3 + i * .3) * .15 * i * .3, .3 + y, z.z + Math.cos(q) * r * .7, 1 + i * .17, [.8, .9, 1], .5 * a, 0, q); } }
  },
};
export const OTE_TUR = { // uyarı halkaları: [halka, toz, kıymık, ses]
  yel: [[.9, 1.8, 2.4], [.95, .97, 1], [.9, .95, 1], 'buz'], suru: [[2.2, 1.15, .25], [.85, .7, .42], [.8, .62, .35], 'deprem'], billur: [[.5, 2, 2.6], [.6, .8, .95], [.5, 1.5, 1.7], 'buz'], diken: [[1.9, .4, 1.3], [.5, .6, .3], [.4, .65, .2], 'kazma'], cark: [[2.2, 1.15, .3], [.72, .58, .42], [.85, .6, .3], 'kilic'], taht: [[2, 1.4, .5], [.32, .3, .34], [1.7, 1.25, .4], 'deprem'],
};
