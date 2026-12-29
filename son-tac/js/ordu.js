// Ordu: kışlada yetişen askerler, birlikler, komutanlar ve yerleştirme (Game sınıfına eklenir)
import * as D from './veri.js';
import { BOLGE, GATES, bolgede, inRiver, VADI_R, rota } from './bolge.js';

const hyp = Math.hypot, rnd = (a, b) => a + Math.random() * (b - a), DINLEN = [[-2.9, -7, Math.PI], [2.9, -7, Math.PI], [-6.9, .2, -Math.PI / 2], [6.9, .2, Math.PI / 2]]; // gündüz bekledikleri yerler

export const Ordu = {
  orduKur() { // eksik alanları tamamla (eski kayıtlar dâhil)
    const S = this.S, lv = S.b.kisla || 0; if (!S.ordu) S.ordu = { b: [], bos: { k: 0, o: 0 }, tur: 'k', e: 0, oto: 1 }; const O = S.ordu, ilk = !O.b.length && lv > 0; while (O.b.length < D.ORDU.birlik[lv]) O.b.push({ kom: null, mod: 'oto', x: 0, z: 0, k: 0, o: 0 });
    if (ilk && S.eskiAsker) { for (let i = 0; i < S.eskiAsker; i++) O.b[i % O.b.length].k++; delete S.eskiAsker; } for (const b of O.b) if (b.kom && !S.heroes[b.kom]) b.kom = null; return O;
  },
  orduYukle() { const O = this.orduKur(); O.b.forEach((b, i) => { for (const t of ['k', 'o']) for (let j = 0; j < b[t]; j++) this.asker(i, t, true); }); for (const t of ['k', 'o']) for (let j = 0; j < O.bos[t]; j++) this.asker(-1, t, true); this.diz(); this.orduGuc(true); this.bayraklar(); },
  askerler(i) { return this.units.filter(u => u.soldier && !u.dead && !u.gone && (i === undefined || u.bl === i)); },
  asker(bl, tur, yerinde) {
    const T = D.ASKER[tur], b = D.BUILD.kisla, u = this.spawnUnit(T.m, 'A', b.x + rnd(-1, 1), b.z + 3, { soldier: true, tur, bl, max: T.hp, hp: T.hp, dmg: T.dmg, rate: T.rate, range: T.range, sp: T.sp, at: T.at, shot: T.shot, sc: T.sc, idx: 0 }); this.diz(); this.orduGuc(); if (yerinde) { const h = this.askerYeri(u); u.x = h[0]; u.z = h[1]; } return u;
  },
  // birlik içi sıra numaraları: önde kılıçlılar, arkada okçular
  diz() { const n = {}; for (const t of ['k', 'o']) for (const u of this.units) if (u.soldier && !u.dead && !u.gone && u.tur === t) { n[u.bl] ??= [0, 0]; u.idx = n[u.bl][t === 'k' ? 0 : 1]++; } for (const u of this.units) if (u.soldier) u.nk = n[u.bl]?.[0] || 0; },
  say() { const O = this.S.ordu; if (!O) return; for (const b of [...O.b, O.bos]) b.k = b.o = 0; for (const u of this.askerler()) (O.b[u.bl] || O.bos)[u.tur]++; },
  orduGuc(tam) { // seviye, kart ve komutan etkileri
    const S = this.S, O = S.ordu, g = this.army() * (1 + .055 * S.day) * (1 + .1 * Math.max(0, (S.b.kisla || 1) - 1)); for (const u of this.units) if (u.soldier && !u.dead) { const T = D.ASKER[u.tur], kom = O?.b[u.bl]?.kom, k = kom ? 1.2 : 1, hp = u.hp / u.max, m = T.hp * g * k * (kom === 'boran' ? 1.5 : 1); u.max = m; u.hp = tam ? m : m * hp; u.dmg = T.dmg * g * k * (kom === 'ece' && u.tur === 'o' ? 1.5 : 1); u.rate = T.rate * (kom === 'kuzgun' ? 1.4 : 1); u.yak = kom === 'mira'; u.guc = g * k; }
  },
  kapasite() { return D.ORDU.kap[this.S.b.kisla || 0] + (this.S.yad?.tabak && this.S.b.kisla ? 2 : 0); },
  enBos() { const O = this.S.ordu; let i = -1, m = 1e9; O.b.forEach((b, j) => { const n = this.askerler(j).length - (b.kom ? .5 : 0); if (n < m) { m = n; i = j; } }); return i; },
  egit() { const O = this.S.ordu, lv = this.S.b.kisla || 0, tur = lv < 2 ? 'k' : O.tur === 'ko' ? (this.askerler().filter(u => u.tur === 'o').length * 2 < this.askerler().length ? 'o' : 'k') : O.tur, u = this.asker(O.oto ? this.enBos() : -1, tur); this.say(); this.fx.dust(u.x, u.z, 8); this.fx.ring(u.x, u.z, .4, 1.8, .4, [2, 1.3, .5]); this.ses.play('kart', .5); this.emit('asker', u); return u; },
  stepKisla(dt) { if (!this.S.b.kisla || this.phase === 'final' || this.phase === 'yenilgi') return; const O = this.S.ordu; if (this.askerler().length >= this.kapasite()) { O.e = 0; return; } O.e += dt / D.ORDU.sure[this.S.b.kisla]; if (O.e >= 1) { O.e = 0; this.egit(); } },
  egitFiyat() { return Math.round((D.ORDU.egitAltin[this.S.b.kisla || 0] || 0) * (1 + (this.phase === 'gece' ? (this.night?.alim || 0) * .3 : 0))); }, // gece her yeni asker bir öncekinden pahalı
  hemenEgit() { const f = this.egitFiyat(); if (!f || this.S.res.g < f || this.askerler().length >= this.kapasite()) return false; this.S.res.g -= f; if (this.night) this.night.alim = (this.night.alim || 0) + 1; this.egit(); return true; },
  aktar(i, n) { // n>0: boştakilerden (yoksa en kalabalık birlikten) al, n<0: boşa çıkar. nereden: asker alınan birlik
    const al = (L) => L.sort((a, b) => b.idx - a.idx)[0]; let u, nereden = -1; if (n > 0) { u = al(this.askerler(-1)); if (!u) { let j = -1, m = 0; this.S.ordu.b.forEach((_, q) => { const c = this.askerler(q).length; if (q !== i && c > m) { m = c; j = q; } }); if (j < 0) return false; nereden = j; u = al(this.askerler(j)); } u.bl = i; } else { u = al(this.askerler(i)); if (!u) return false; u.bl = -1; } this.diz(); this.orduGuc(); this.say(); return { nereden };
  },
  ata(i, h) { const O = this.S.ordu; for (const b of O.b) if (b.kom === h) b.kom = null; if (O.b[i]) O.b[i].kom = h; this.orduGuc(); const u = this[h]; if (u) u.mvg = true; this.emit('komutan', i, h); },
  gorevi(h) { return this.S.ordu ? this.S.ordu.b.findIndex(b => b.kom === h) : -1; },
  gecerli(x, z) { const r = hyp(x, z); if (inRiver(x, z) || (Math.abs(x) < 1.6 && Math.abs(z - 21) < 4)) return false; if (r < VADI_R - 1) return z < 17 || !!this.S.flags.guney; const b = bolgede(x, z, -.6); return !!b && this.acik(b); },
  konuslan(i, mod, x = 0, z = 0) { const b = this.S.ordu.b[i]; Object.assign(b, { mod, x, z }); this.S.flags.o_ordu = 1; for (const u of this.askerler(i)) u.mvg = true; this.bayraklar(); if (mod === 'nokta') { this.fx.ring(x, z, .5, 5, .7, this.bRenk(i)); this.fx.dust(x, z, 8); } this.ses.play('boynuz', .5); this.emit('konuslan', i, mod); },
  bRenk(i, k = 2) { const c = (this._br ||= D.BIRLIK.map(b => new this.T3.Color(b.renk)))[i]; return [c.r * k, c.g * k, c.b * k]; },
  bayraklar() { this.bay ||= []; D.BIRLIK.forEach((B, i) => { const b = this.S.ordu?.b[i], on = b && b.mod === 'nokta'; if (on && !this.bay[i]) { const m = this.bay[i] = this.p.mesh(B.bay, 17, B.mor ? this.p.makeMat({ key: 'mor', fColor: 'if (diffuseColor.r > diffuseColor.g * 1.7) diffuseColor.rgb = vec3(.95, .2, .82) * diffuseColor.r;' }) : undefined); this.e.scene.add(m); } const m = this.bay[i]; if (m) { m.visible = !!on; if (on) m.position.set(b.x, 0, b.z); } }); },
  // birliğin durduğu nokta ve baktığı yön
  merkez(i) { const b = this.S.ordu.b[i], K = this.king; if (b.mod === 'nokta') return [b.x, b.z, Math.atan2(b.x, b.z)]; if (b.mod === 'izle') { const a = i * 1.57 + .8; return [K.x + Math.sin(a) * 2.6, K.z + 1.4 + Math.cos(a) * 1.2, K.ry]; }
    if (this.phase === 'gece' && this.night) { const L = this.lanes(), k = L[i % L.length], G = GATES[k], s = this.S.ordu.b.filter((q, j) => j < i && q.mod === 'oto' && L[j % L.length] === k).length * 2.4; return k === 'N' ? [G.x - s, G.z + 2.8, Math.PI] : [G.x - Math.sign(G.x) * 2.8, G.z + s, k === 'E' ? Math.PI / 2 : -Math.PI / 2]; } return DINLEN[i]; },
  askerYeri(u) {
    if (u.bl < 0 || !this.S.ordu.b[u.bl]) { const a = u.idx * .75 + 2.6 + (u.tur === 'o' ? .4 : 0); return [Math.sin(a) * 4.6, Math.cos(a) * 4.4, 9]; } const M = this.merkez(u.bl), b = this.S.ordu.b[u.bl], o = u.tur === 'o', en = 4, sira = (o ? Math.ceil(u.nk / en) : 0) + (u.idx / en | 0), kol = u.idx % en, n = Math.min(en, (o ? this.askerler(u.bl).length - u.nk : u.nk) - (u.idx / en | 0) * en), sx = (kol - (n - 1) / 2) * 1.35, d = .4 - sira * 1.3, s = Math.sin(M[2]), c = Math.cos(M[2]); return [M[0] + s * d + c * sx, M[1] + c * d - s * sx, b.mod === 'nokta' ? 9.5 : 9, M[2]];
  },
  komutanYeri(i) { const M = this.merkez(i); return [M[0] + Math.sin(M[2]) * 1.9, M[1] + Math.cos(M[2]) * 1.9, 11, M[2]]; },
  // surları, köprüyü ve geçitleri dolanarak yürü
  yolYuru(u, x, z, dt, sp) { const [a, b] = rota(u, x, z, (k) => this.wallUp(k)); return this.goTo(u, a, b, dt, sp, a === x && b === z ? .15 : .6); },
};
