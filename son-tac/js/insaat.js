// İnşaat: kurmak ve geliştirmek zaman alır. Usta ekipleri sırayla çalışır, kral yanlarında durunca iş iki kat hızlanır (Game sınıfına eklenir)
import { THREE } from './motor.js';
import * as D from './veri.js';
import { GATES } from './bolge.js';
import { iz } from './ikon.js';

const hyp = Math.hypot, rnd = (a, b) => a + Math.random() * (b - a), EV = ['ev1', 'ev2', 'ev3'], ASAMA = ['building_stage_A', 'building_stage_B', 'building_stage_C'];
export const sureYaz = (s) => { s = Math.max(0, Math.ceil(s)); return s < 60 ? `${s} sn` : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };

export const Insaat = {
  // S.insa: [{ id, t: geçen, T: toplam saniye }], ilk ekip() tanesi aynı anda yürür
  ekip(S = this.S) { return Math.max(1, EV.filter(k => S.b[k]).length); },
  insada(id) { return this.S.insa.find(q => q.id === id); },
  insaDurum(id) { const L = this.S.insa, i = L.findIndex(q => q.id === id); if (i < 0) return null; const q = L[i], kalan = Math.max(0, q.T - q.t); return { kalan, k: Math.min(1, q.t / q.T), sira: Math.max(0, i - this.ekip() + 1), altin: Math.max(3, Math.ceil(kalan * .6)) }; },
  insaBasla(id) {
    const S = this.S, lv = S.b[id] || 0, b = D.BUILD[id]; if (this.insada(id) || lv >= b.c.length) return false; delete S.pay[id]; this.dropPad(id); const q = { id, t: 0, T: Math.round(D.insaSn(id, lv + 1) * (S.yad?.alet ? .7 : 1)) }; S.insa.push(q); if (!lv) this.w.clearFor(b.x, b.z, (b.r || 1) + 1.4);
    const s = this.sahaKur(q); this.fx.dust(s.x, s.z, 12); this.fx.ring(s.x, s.z, .6, 3.4, .5, [2, 1.3, .5]); this.ses.play('insa', .7); this.ustalar(); this.refreshPads(); this.emit('insaat', id, lv + 1, S.insa.length > this.ekip()); this.emit('res'); return true;
  },
  insaBit(id) { this.S.insa = this.S.insa.filter(q => q.id !== id); this.sahaSok(id); this.build(id); this.ustalar(); },
  hemenBitir(id) { const d = this.insaDurum(id); if (!d || this.S.res.g < d.altin) return false; this.S.res.g -= d.altin; this.insaBit(id); return true; },
  oneAl(id) { const q = this.insada(id); if (!q) return; this.S.insa = [q, ...this.S.insa.filter(o => o !== q)]; this.ustalar(); },
  // oyun kapalıyken de çalışırlar; kayıt yüklenmeden önce doğrudan veriye işlenir
  insaYokken(S) { let sn = Math.min(7200, (Date.now() - (S.an || Date.now())) / 1000); const o = []; if (sn < 15) return o; while (sn > 0 && S.insa?.length) { const L = S.insa.slice(0, this.ekip(S)), m = Math.min(sn, ...L.map(q => q.T - q.t)); for (const q of L) q.t += m; sn -= Math.max(m, .01); S.insa = S.insa.filter(q => { if (q.t < q.T - .01) return true; S.b[q.id] = (S.b[q.id] || 0) + 1; o.push(q.id); return false; }); } return o; },

  yaninda(s, u, p) { if (!s.wall) return hyp(u.x - s.x, u.z - s.z) < s.b.r + p; const G = GATES[s.wall], hor = s.wall === 'N'; return Math.abs(hor ? u.z - G.z : u.x - G.x) < p + 1 && Math.abs(hor ? u.x : u.z) < 14.5; },
  stepInsa(dt) {
    const L = this.S.insa; this.yar = null; if (!L.length || this.phase === 'yenilgi' || this.phase === 'final') return; const n = this.ekip(); let biten = null;
    L.forEach((q, i) => {
      const s = this.saha[q.id]; s.aktif = i < n; s.dur = s.aktif && this._E.some(u => !u.asleep && !u.yield && this.yaninda(s, u, 5)); s.hiz = 1; if (!s.aktif || s.dur || !dt) return;
      if (!this.kingDown && this.yaninda(s, this.king, 3.2)) { s.hiz = 2; this.yar = s; } q.t += dt * s.hiz; if (q.t >= q.T) (biten ||= []).push(q.id); else this.sahaAsama(s);
    }); if (biten) for (const id of biten) this.insaBit(id);
  },

  // ---------- şantiye ----------
  sahaKur(q) {
    const id = q.id, b = D.BUILD[id], lv = this.S.b[id] || 0, P = this.p, g = new THREE.Group(), w = b.wall, G = w && GATES[w], hor = w === 'N', B = this.builds[id], s = this.saha[id] = { id, b, q, g, lv, wall: w, x: w ? G.x : b.x, z: w ? G.z : b.z, r: lv || w ? 0 : b.r, as: -1, aktif: false, hiz: 1, n: w || id === 'kale' || id === 'ocak' ? 3 : 2, yer: [] }, r = b.r || 1;
    const koy = (n, sc, x, z, ry = 0, y = 0) => { const m = P.mesh(n, sc); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; }; g.position.set(s.x, 0, s.z);
    if (w) { // duvar parça parça örülür
      const ic = hor ? 1 : -Math.sign(G.x), at = (t, d) => hor ? [t, d * ic] : [d * ic, t - G.z]; for (const t of [-9.5, 9.5]) { koy(lv ? 'resource_stone' : 'resource_lumber', 2.8, ...at(t, 1.9), t); koy('pallet', 3, ...at(t + 2, 2), .4); } koy('wheelbarrow', 4, ...at(4.6, 2.2), .7); s.yer = [-10.6, 6.2, -6.4, 10.4, -3.8, 8.4, 3.2].map(t => { const [x, z] = at(t, 1.25); return [s.x + x, s.z + z, s.x + (hor ? x : 0), s.z + (hor ? 0 : z)]; });
      if (!lv) { const W = { g: new THREE.Group(), mat: P.mat }; this.wallMesh(W, w, 1); W.g.position.set(-s.x, 0, -s.z); g.add(W.g); s.par = [...W.g.children].sort((a, c) => (hor ? Math.abs(a.position.x) - Math.abs(c.position.x) : Math.abs(a.position.z - G.z) - Math.abs(c.position.z - G.z))); s.par.forEach(m => { m.visible = false; }); } s.y = 4.3;
    } else {
      koy('resource_lumber', 1.9 + r * .3, -r - .95, r * .55, 1.3); koy('resource_stone', 1.8 + r * .3, r + .9, r * .5, .5); if (r > 1.6) koy('wheelbarrow', 4, r * .75, r + .95, .8); if (id === 'ocak') for (const [x, z] of [[-2.9, -1.6], [2.9, -1.7]]) koy('resource_stone', 2.4, x, z, x);
      for (let i = 0; i < 7; i++) { const a = (-1.95 + ((i * 3) % 7) * .65), R = r + .72; s.yer.push([b.x + Math.sin(a) * R, b.z + Math.cos(a) * R, b.x, b.z]); } if (lv && id !== 'ocak') koy('building_scaffolding', r * 1.5, 0, 0); s.y = lv ? (B?.ust || 4) + 1 : 2.2 + r;
    }
    const c = s.c = document.createElement('canvas'); c.width = 288; c.height = 96; s.tx = new THREE.CanvasTexture(c); s.tx.colorSpace = THREE.SRGBColorSpace; const e = s.et = new THREE.Sprite(new THREE.SpriteMaterial({ map: s.tx, transparent: true, depthTest: false, depthWrite: false, fog: false })); e.scale.set(3.3, 1.1, 1); e.position.set(s.x, s.y, s.z + (w ? .5 : 0)); e.renderOrder = 9; this.e.scene.add(e);
    this.group.add(g); this.sahaAsama(s, true); this.etiket(s); return s;
  },
  sahaSok(id) { const s = this.saha[id]; if (!s) return; this.group.remove(s.g); this.e.scene.remove(s.et); s.tx.dispose(); s.et.material.dispose(); delete this.saha[id]; },
  sahaAsama(s, sessiz) { // yeni yapı: temel, iskelet, çatı; sur: dizi dizi
    if (s.lv) return; const k = s.q.t / s.q.T; if (s.par) { const n = 1 + Math.floor(k * s.par.length); if (n === s.as) return; for (let i = 0; i < n; i++) if (!s.par[i].visible) { s.par[i].visible = true; if (!sessiz) this.fx.dust(s.par[i].position.x, s.par[i].position.z, 5); } s.as = n; return; }
    const n = k < .34 ? 0 : k < .68 ? 1 : 2; if (n === s.as) { if (s.zp > 0) { s.zp = Math.max(0, s.zp - .05); s.m.scale.y = s.m.scale.x * (1 - s.zp * s.zp * .55); } return; } s.as = n; if (s.m) s.g.remove(s.m); s.m = this.p.mesh(ASAMA[n], s.b.r * 1.9); s.g.add(s.m); if (n === 2) { const m = this.p.mesh('building_scaffolding', s.b.r * 1.4); s.g.add(m); } if (!sessiz) { s.zp = 1; this.fx.dust(s.x, s.z, 12); this.ses.play('koy', .5, .7); }
  },
  etiket(s) { // yapının üstündeki süre levhası
    const q = s.q, k = Math.min(1, q.t / q.T), y = !s.aktif ? 'Sırada' : s.dur ? 'Düşman var' : sureYaz(q.T - q.t), im = y + (k * 60 | 0) + s.hiz; if (s.im === im) return; s.im = im; const g = s.c.getContext('2d'); g.clearRect(0, 0, 288, 96); g.fillStyle = 'rgba(20,16,24,.88)'; g.beginPath(); g.roundRect(3, 3, 282, 90, 24); g.fill(); g.lineWidth = 5; g.strokeStyle = s.hiz > 1 ? '#ffcf4a' : 'rgba(255,226,173,.55)'; g.stroke();
    g.save(); g.translate(17, 19); g.scale(2.4, 2.4); g.fillStyle = s.aktif ? s.dur ? '#ff8a7a' : '#ffcf4a' : '#a99c8c'; g.fill(this._cek ||= iz('cekic')); g.restore(); const x = 88, w = 182; g.fillStyle = 'rgba(255,255,255,.17)'; g.beginPath(); g.roundRect(x, 22, w, 52, 13); g.fill(); g.save(); g.clip(); g.fillStyle = s.dur ? '#a8322c' : s.aktif ? '#e8861d' : '#6d6258'; g.fillRect(x, 22, w * k, 52); g.restore();
    g.font = `900 ${s.dur && s.aktif ? 33 : 41}px "Kor Rakam", "Alegreya Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,14,18,.85)'; const t = s.hiz > 1 && s.aktif && !s.dur ? y + ' ×2' : y; g.strokeText(t, x + w / 2, 50); g.fillStyle = '#fff'; g.fillText(t, x + w / 2, 50); s.tx.needsUpdate = true;
  },
  drawInsa(real) { const t = this.e.target; for (const id in this.saha) { const s = this.saha[id], v = Math.abs(s.x - t.x) < 20 && Math.abs(s.z - t.z) < 26; s.et.visible = v && !this.fx.sade; if (!v) continue; this.etiket(s); if (s.aktif && !s.dur && !this.paused && Math.random() < real * 1.6) { const y = s.yer[Math.random() * s.yer.length | 0]; this.fx.dust(y[0], y[1], 1); } } },

  // ---------- ustalar ----------
  ustalar(yerinde) {
    const S = this.S, L = S.insa.slice(0, this.ekip()), U = this.units.filter(u => u.ust && !u.gone), bos = U.filter(u => !L.some(q => q.id === u.isYer)); S.insa.forEach((q, i) => { this.saha[q.id].aktif = i < L.length; });
    if (S.b.kule1) for (const q of L) { // ilk kuleyi kral kendi yapar, köylüler ondan sonra gelir
      const s = this.saha[q.id]; for (let n = U.filter(u => u.isYer === q.id).length; n < s.n; n++) {
        let i = bos.findIndex(u => hyp(u.x - s.x, u.z - s.z) < 45), u = i < 0 ? null : bos.splice(i, 1)[0]; if (!u) { const y = s.yer[n], [x, z] = this.ustaEv(s); u = this.spawnUnit('koylu', 'A', yerinde ? y[0] : x + rnd(-1, 1), yerinde ? y[1] : z + rnd(-.6, .6), { vil: true, ust: 1, sp: 4.2, run: 'Running_A', idle: 'Unarmed_Idle', hp: 9999, max: 9999, sc: .92 }); } u.isYer = q.id; u.sy = n; u.wt = 0; u.tt = 0; u.hide = false;
      }
    } for (const u of bos) { u.isYer = null; u.cik = 4.5; }
  },
  ustaEv(s) { const h = EV.find(k => this.S.b[k]), b = h ? D.BUILD[h] : { x: 0, z: 9 }, d = hyp(b.x - s.x, b.z - s.z); return d < 34 ? [b.x, b.z + 2.6] : [s.x - s.x / hyp(s.x, s.z) * 7, s.z - s.z / hyp(s.x, s.z) * 7]; },
  cekicVur(x, z, ses = .15) { const q = hyp(x - this.king.x, z - this.king.z); if (q > 14) return; this.ses.play('balta', ses * (1 - q / 16), 1.5); this.fx.burst(x, .9, z, 3, { sp: 2.4, up: 3, l: .5, s0: .2, s1: .14, cell: 'chip', col: Math.random() < .5 ? [.72, .45, .25] : [.66, .7, .74], g: 13, spread: 2 }); },
  stepUsta(u, dt) {
    const s = this.saha[u.isYer]; if (!s?.aktif) { const h = this.ustaEv({ x: u.x, z: u.z }); if ((u.cik = (u.cik ?? 4.5) - dt) < 0 || this.goTo(u, h[0], h[1], dt, u.sp, .7)) u.gone = true; u.an.play(u.run, 1); u.an.update(dt); return; }
    if (s.dur) { u.hide = true; return; } u.hide = false; const y = s.yer[u.sy % s.yer.length];
    if (u.wt > 0) { u.wt -= dt; u.vx = u.vz = 0; u.ry = Math.atan2(y[2] - u.x, y[3] - u.z); u.an.play(u.idle); if ((u.vt -= dt) <= 0) { u.vt = rnd(.75, .95); u.an.once('1H_Melee_Attack_Chop', 1.9); this.after(.24, () => this.cekicVur(u.x + Math.sin(u.ry) * .7, u.z + Math.cos(u.ry) * .7)); } if (u.wt <= 0) { u.sy += s.n; u.tt = 0; } u.an.update(dt); return; }
    if (this.goTo(u, y[0], y[1], dt, u.sp, .3) || (u.tt = (u.tt || 0) + dt) > 7) { if (u.tt > 7) { u.x = y[0]; u.z = y[1]; this.fx.dust(u.x, u.z, 3); } u.wt = rnd(3.5, 6.5); u.vt = rnd(0, .4); } this.solids(u, true); u.an.play(u.run, 1); u.an.update(dt);
  },
};
