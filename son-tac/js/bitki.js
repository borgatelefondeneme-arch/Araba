// Diyarların kendi ağaçları: hepsi kodla kurulur, renkleri dunya.png hücrelerinden gelir. Boyları 1–1,3 birimdir, dünya ölçekler.
import { THREE } from './motor.js';
const YAPRAK = [1, 2], GOVDE = [6, 0], CATI = [0, 3], BEYAZ = [1, 0], ALTIN = [3, 1], E = new THREE.Euler(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
const rs = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
// parçaları tek geometride birleştirir; hücrenin üstü açık, altı koyudur: v parçanın yüksekliğine göre seçilir
class Kur {
  constructor() { this.A = []; this.N = []; this.T = []; this.K = []; }
  ek(g, h, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, a = .15, b = .9) {
    g = g.index ? g.toNonIndexed() : g; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yb = g.boundingBox.max.y - y0 || 1, p0 = g.attributes.position, uy = []; for (let i = 0; i < p0.count; i++) uy.push((p0.getY(i) - y0) / yb);
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); g.applyMatrix4(M); if (g.kose) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { this.A.push(p.getX(i), p.getY(i), p.getZ(i)); this.N.push(n.getX(i), n.getY(i), n.getZ(i)); this.T.push((h[0] + .5) / 16, (h[1] + 1 - (a + (b - a) * uy[i])) / 8); } return this;
  }
  son() { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(this.A, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(this.T, 2)); o.computeBoundingSphere(); o.computeBoundingBox(); return o; }
}
const top = (r, d = 1) => { const g = new THREE.IcosahedronGeometry(r, d); g.kose = d < 2; return g; }, sil = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n, 1).translate(0, h / 2, 0), koni = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n, 1).translate(0, h / 2, 0);
// iki yüzlü, ortası katlı yaprak şeridi: [ileri, yukarı, yarı en] durakları
function serit(D) { const A = [], q = (a, b, c) => A.push(...a, ...b, ...c); for (let i = 0; i < D.length - 1; i++) { const [f, y, w] = D[i], [f2, y2, w2] = D[i + 1], k = .35; for (const s of [-1, 1]) { const a = [0, y, f], b = [s * w, y - w * k, f], c = [0, y2, f2], d = [s * w2, y2 - w2 * k, f2]; if (s > 0) { q(a, b, c); q(b, d, c); q(c, b, a); q(c, d, b); } else { q(a, c, b); q(b, c, d); q(b, c, a); q(d, c, b); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.computeVertexNormals(); return g; }

export const BITKI = {
  palmiye() {
    const K = new Kur(); let x = 0, y = 0, eg = .02; for (let i = 0; i < 6; i++) { const r = .058 - i * .005; K.ek(sil(r * .8, r * 1.12, .17, 7), GOVDE, x, y, 0, 0, i, -eg, 1, 1, 1, .2, .8); x += Math.sin(eg) * .16; y += Math.cos(eg) * .155; eg += .05; }
    for (let i = 0; i < 9; i++) { const a = i * .698 + (i % 2) * .16, u = i % 3 === 0 ? .06 : 0; K.ek(serit([[0, .02, .015], [.13, .1 + u, .062], [.28, .09 + u, .075], [.42, -.02 + u, .055], [.52, -.16 + u, .006]]), YAPRAK, x, y - .01, 0, 0, a, 0, 1, 1, 1, .25, .95); }
    for (let i = 0; i < 4; i++) K.ek(top(.042, 1), ALTIN, x + Math.sin(i * 1.6) * .055, y - .035, Math.cos(i * 1.6) * .055, 0, 0, 0, 1, 1.15, 1, .1, .6); return K.son();
  },
  kaktus() {
    const K = new Kur(), kol = (x, y, r, h, s) => { K.ek(sil(r, r * 1.05, h, 8), YAPRAK, x, y, 0, 0, .3, 0, 1, 1, 1, .15, .8); K.ek(top(r, 1), YAPRAK, x, y + h, 0, 0, 0, 0, 1, .9, 1, .7, .95); if (s) K.ek(koni(.05, .06, 5), ALTIN, x, y + h + r * .75, 0); };
    kol(0, 0, .13, .72, 1); for (const [s, y, h] of [[1, .28, .26], [-1, .4, .2]]) { K.ek(sil(.07, .075, .2, 7), YAPRAK, s * .08, y, 0, 0, 0, -s * 1.5, 1, 1, 1, .2, .7); K.ek(top(.078, 1), YAPRAK, s * .27, y + .01, 0); kol(s * .27, y, .072, h, s > 0); } return K.son();
  },
  sogut() {
    const K = new Kur(), R = rs(19); K.ek(sil(.045, .085, .5, 7), GOVDE, 0, 0, 0, .04, 0, -.05); K.ek(top(.3, 1), YAPRAK, .02, .74, 0, 0, .4, 0, 1.12, .78, 1.12, .45, .95); K.ek(top(.2, 1), YAPRAK, -.2, .68, .1, 0, 0, 0, 1, .8, 1, .4, .85); K.ek(top(.2, 1), YAPRAK, .22, .68, -.08, 0, 0, 0, 1, .8, 1, .4, .85);
    for (let i = 0; i < 17; i++) { const a = i * .37 + R() * .2, r = .24 + R() * .16, h = .34 + R() * .24; K.ek(koni(.055, h, 5), YAPRAK, Math.sin(a) * r, .7 + R() * .08, Math.cos(a) * r, Math.PI, 0, 0, 1, 1, .7, .2, .75); } return K.son();
  },
  yanik() {
    const K = new Kur(), R = rs(5); K.ek(sil(.05, .095, .48, 6), GOVDE, 0, 0, 0, .05, 0, .04, 1, 1, 1, .05, .5); K.ek(koni(.05, .5, 5), GOVDE, -.02, .46, .02, .08, 0, .12, 1, 1, 1, .05, .5);
    for (let i = 0; i < 6; i++) { const a = i * 1.13, y = .3 + i * .085, l = .36 - i * .03; K.ek(koni(.032, l, 5), GOVDE, 0, y, 0, .95, a, 0, 1, 1, 1, .05, .5); if (i % 2 === 0 || i > 3) { const q = l * .82; K.ek(top(.085 + R() * .05, 1), YAPRAK, Math.sin(a) * Math.sin(.95) * q, y + Math.cos(.95) * q, Math.cos(a) * Math.sin(.95) * q, R() * 3, R() * 3, 0, 1, .75, 1, .3, .95); } } K.ek(top(.12, 1), YAPRAK, -.08, .92, .06, 0, 0, 0, 1, .8, 1, .4, .95); return K.son();
  },
  mantar() {
    const K = new Kur(), bir = (x, z, h, r, e) => { K.ek(sil(r * .26, r * .4, h, 9), BEYAZ, x, 0, z, e, 0, e * .6, 1, 1, 1, .25, .8); const tx = x - Math.sin(e * .6) * h, tz = z + Math.sin(e) * h; K.ek(new THREE.SphereGeometry(r, 14, 6, 0, 6.2832, 0, 1.6), CATI, tx, h - r * .12, tz, 0, 0, 0, 1, .78, 1, .25, .95); K.ek(new THREE.ConeGeometry(r * .99, r * .3, 14, 1, true).rotateX(Math.PI), BEYAZ, tx, h - r * .26, tz, 0, 0, 0, 1, 1, 1, .1, .5); for (let i = 0; i < 7; i++) { const a = i * 2.4, t = .35 + (i % 3) * .34, s = r * (.1 + (i % 2) * .05); K.ek(new THREE.SphereGeometry(s, 7, 4), ALTIN, tx + Math.sin(a) * Math.sin(t) * r, h - r * .12 + Math.cos(t) * r * .78, tz + Math.cos(a) * Math.sin(t) * r, 0, 0, 0, 1, .55, 1, .7, .95); } };
    bir(0, 0, .78, .37, .05); bir(.28, .12, .38, .19, -.12); bir(-.24, .18, .26, .14, .14); return K.son();
  },
  yildizagac() {
    const K = new Kur(), R = rs(29); K.ek(sil(.04, .085, .56, 7), BEYAZ, 0, 0, 0, 0, 0, .05, 1, 1, 1, .2, .8); for (const [x, y, z, s] of [[0, .82, 0, .3], [.2, .7, .08, .19], [-.19, .72, -.05, .2], [.02, .68, .2, .17], [0, 1.06, 0, .17]]) K.ek(top(s, 1), YAPRAK, x, y, z, R() * 3, R() * 3, 0, 1, .86, 1, .35, .95);
    for (let i = 0; i < 11; i++) { const a = R() * 6.28, t = .4 + R() * 1.5, r = .33; K.ek(new THREE.OctahedronGeometry(.036 + R() * .02), ALTIN, Math.sin(a) * Math.sin(t) * r, .84 + Math.cos(t) * r * .95, Math.cos(a) * Math.sin(t) * r, 0, R() * 3, 0, 1, 1.5, 1, .8, .97); } return K.son();
  },
  // yel adaları: rüzgâra yatmış çam
  egikcam() {
    const K = new Kur(); let x = 0, y = 0, e = .12; for (let i = 0; i < 5; i++) { K.ek(sil(.05 - i * .007, .062 - i * .007, .2, 6), GOVDE, x, y, 0, 0, 0, -e); x += Math.sin(e) * .185; y += Math.cos(e) * .185; e += .1; }
    for (const [a, b, r, h, q] of [[.02, .3, .3, .3, .3], [.12, .5, .25, .28, .44], [.24, .68, .2, .26, .6], [.36, .83, .14, .26, .78]]) { K.ek(koni(r, h, 7), YAPRAK, a, b, 0, 0, .4, -q, 1.35, 1, .8, .2, .95); for (let i = -1; i < 2; i++) K.ek(koni(.05, .24, 4), YAPRAK, a + r * .7, b + .04 + i * .015, i * r * .4, 0, i * .3, -1.75, 1, 1, .5, .3, .9); } return K.son();
  },
  // altın bozkır: ince uzun kavak ve dev başak
  kavak() {
    const K = new Kur(), R = rs(13); K.ek(sil(.028, .05, .34, 6), BEYAZ, 0, 0, 0, 0, 0, .02); for (let i = 0; i < 7; i++) { const t = i / 6, r = .15 * Math.sin(.5 + t * 2.3) + .03; K.ek(top(r, 1), YAPRAK, (R() - .5) * .05, .32 + t * .82, (R() - .5) * .05, R(), R() * 3, 0, 1, 1.5, 1, .25 + t * .2, .95); } for (let i = 0; i < 6; i++) { const a = R() * 6.28, t = R(); K.ek(top(.05, 1), ALTIN, Math.sin(a) * .13, .4 + t * .55, Math.cos(a) * .13, 0, 0, 0, 1, 1.3, 1, .4, .9); } return K.son();
  },
  basak() {
    const K = new Kur(), bir = (x, z, h, e, a0) => { let px = x, py = 0, pz = z, q = e * .3; const dx = Math.sin(a0), dz = Math.cos(a0); for (let i = 0; i < 5; i++) { const l = h / 5; K.ek(sil(.013, .018, l, 5), YAPRAK, px, py, pz, q * dz, 0, -q * dx, 1, 1, 1, .2, .7); px += Math.sin(q) * dx * l; pz += Math.sin(q) * dz * l; py += Math.cos(q) * l; q += e * .26; } for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const t = i / 5, w = .045 * (1 - t * .5); K.ek(top(w, 1), ALTIN, px + dx * t * .16 + dz * s * w * .8, py + t * .26, pz + dz * t * .16 - dx * s * w * .8, q * dz, 0, -q * dx, .8, 1.7, .8, .3, .95); if (i % 2) K.ek(koni(.008, .16, 3), ALTIN, px + dx * t * .16 + dz * s * w, py + t * .26 + .04, pz + dz * t * .16 - dx * s * w, q * dz, 0, -q * dx - s * .4, 1, 1, 1, .7, .95); } K.ek(serit([[0, .2, .012], [.12, .36, .03], [.26, .3, .022], [.36, .16, .003]]), YAPRAK, x, h * .1, z, 0, a0 + 1.4, 0, 1, 1, 1, .3, .8); };
    bir(0, 0, .74, .5, .4); bir(.12, .05, .6, .7, 1.7); bir(-.12, .03, .66, .6, 4.4); bir(.02, -.13, .52, .8, 3.1); return K.son();
  },
  // billur mağara: kristal dallı taş ağaç ve dikit
  billur() {
    const K = new Kur(), R = rs(7); K.ek(sil(.06, .12, .46, 6), [2, 2], 0, 0, 0, .05, 0, .06, 1, 1, 1, .1, .7); for (let i = 0; i < 9; i++) { const a = i * 2.4, t = .25 + (i % 3) * .34, l = .34 + R() * .22; K.ek(koni(.07, l, 5), i % 3 === 0 ? ALTIN : YAPRAK, Math.sin(a) * .04, .4 + (i % 3) * .05, Math.cos(a) * .04, t * Math.cos(a), 0, -t * Math.sin(a), 1, 1, 1, .15, .97); } K.ek(koni(.09, .62, 6), ALTIN, 0, .42, 0, 0, .5, 0, 1, 1, 1, .2, .97); for (let i = 0; i < 4; i++) K.ek(koni(.045, .16 + R() * .1, 5), YAPRAK, Math.sin(i * 1.7) * .16, 0, Math.cos(i * 1.7) * .16, Math.cos(i * 1.7) * .4, 0, -Math.sin(i * 1.7) * .4, 1, 1, 1, .2, .95); return K.son();
  },
  dikit() { const K = new Kur(), R = rs(3); for (const [x, z, h, r] of [[0, 0, 1, .17], [.2, .08, .62, .12], [-.18, .1, .5, .11], [.04, -.2, .4, .1], [-.12, -.14, .28, .08]]) { K.ek(koni(r, h, 7), [2, 2], x, -.02, z, (R() - .5) * .12, R() * 3, (R() - .5) * .12, 1, 1, 1, .1, .85); K.ek(sil(r * .72, r * .86, h * .1, 7), [2, 2], x, h * .2, z, 0, 0, 0, 1, 1, 1, .3, .9); } return K.son(); },
  // zehir bahçesi: dişli ağzıyla etobur çiçek ve dev lale
  etobur() {
    const K = new Kur(), bas = (x, y, z, r, a, ac) => { const g = (ust) => { const o = new THREE.SphereGeometry(r, 10, 5, 0, 6.2832, 0, 1.5).scale(1, .62, 1.25); if (!ust) o.rotateX(Math.PI); return o; }; for (const s of [1, 0]) { const m = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeRotationX(s ? -ac : ac * .35)), v = new THREE.Vector3(0, s ? .01 : -.01, r * .9).applyMatrix4(m); const o = g(s).applyMatrix4(m); K.ek(o, CATI, x + v.x, y + v.y, z + v.z, 0, 0, 0, 1, 1, 1, .25, .95); const ic = new THREE.SphereGeometry(r * .9, 9, 3, 0, 6.2832, 0, 1.5).scale(1, s ? -.12 : .12, 1.25); if (s) ic.index && ic.setIndex([...ic.index.array].reverse()); ic.computeVertexNormals(); K.ek(ic.applyMatrix4(m), BEYAZ, x + v.x, y + v.y, z + v.z, 0, 0, 0, 1, 1, 1, .02, .16); for (let i = -3; i <= 3; i++) { const q = i * .36, d = new THREE.ConeGeometry(.018, .11, 4).translate(0, .05, 0); if (s) d.rotateX(Math.PI); d.translate(Math.sin(q) * r * .92, 0, Math.cos(q) * r * 1.16 ).applyMatrix4(m); K.ek(d, BEYAZ, x + v.x, y + v.y, z + v.z, 0, 0, 0, 1, 1, 1, .6, .95); } } };
    let x = 0, y = 0, z = 0, e = -.2; for (let i = 0; i < 6; i++) { K.ek(sil(.035, .045, .14, 6), YAPRAK, x, y, z, e, 0, 0, 1, 1, 1, .1, .6); y += Math.cos(e) * .13; z += Math.sin(e) * .13; e += .11; } bas(0, y, z, .24, 0, .75); K.ek(sil(.02, .026, .4, 5), YAPRAK, .05, 0, 0, .1, 0, -.42, 1, 1, 1, .1, .6); bas(.21, .4, .03, .13, .9, .6); K.ek(sil(.018, .024, .28, 5), YAPRAK, -.05, 0, 0, 0, 0, .5, 1, 1, 1, .1, .6); bas(-.18, .28, .02, .1, -.8, .5);
    for (let i = 0; i < 6; i++) K.ek(serit([[0, .02, .03], [.14, .12, .075], [.3, .1, .07], [.44, .01, .006]]), YAPRAK, 0, 0, 0, 0, i * 1.05 + .4, 0, 1, 1, 1, .2, .85); return K.son();
  },
  lale() {
    const K = new Kur(), bir = (x, z, h, r, e) => { K.ek(sil(.03, .045, h, 6), YAPRAK, x, 0, z, 0, 0, e, 1, 1, 1, .1, .7); const tx = x - Math.sin(e) * h; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, o = new THREE.SphereGeometry(r, 6, 5).scale(.62, 1.15, .3).translate(0, r * .95, r * .55).rotateX(i % 2 ? .22 : .06).rotateY(a); K.ek(o, i % 2 ? CATI : [0, 2], tx, h - .02, z, 0, 0, 0, 1, 1, 1, .2, .97); } for (let i = 0; i < 3; i++) K.ek(top(r * .16, 1), ALTIN, tx + Math.sin(i * 2.1) * r * .2, h + r * 1.7, z + Math.cos(i * 2.1) * r * .2, 0, 0, 0, 1, 1, 1, .6, .97); };
    bir(0, 0, .66, .21, .05); bir(.24, .1, .4, .14, -.2); bir(-.2, .14, .3, .11, .25); for (let i = 0; i < 5; i++) K.ek(serit([[0, .02, .03], [.1, .2, .06], [.2, .36, .05], [.3, .42, .004]]), YAPRAK, 0, 0, 0, 0, i * 1.26, 0, 1, 1, 1, .2, .85); return K.son();
  },
  // çarklı şehir: çarktan yapraklar ve baca
  carkagac() {
    const K = new Kur(), cark = (x, y, z, r, k, rx, rz, h) => { const n = Math.max(7, Math.round(r * 38)); K.ek(new THREE.CylinderGeometry(r, r, k, 16), h, x, y, z, rx, 0, rz, 1, 1, 1, .35, .9); const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)); for (let i = 0; i < n; i++) { const a = i / n * 6.283; K.ek(new THREE.BoxGeometry(r * .17, k * .92, r * .26).translate(0, 0, r * 1.06).rotateY(a).applyMatrix4(m), h, x, y, z, 0, 0, 0, 1, 1, 1, .4, .9); } K.ek(new THREE.CylinderGeometry(r * .3, r * .3, k * 1.7, 8), GOVDE, x, y, z, rx, 0, rz, 1, 1, 1, .3, .9); };
    K.ek(sil(.035, .06, .92, 8), [2, 0], 0, 0, 0, 0, 0, 0, 1, 1, 1, .15, .8); K.ek(sil(.1, .12, .07, 8), GOVDE, 0, 0, 0); cark(0, .52, 0, .31, .06, .1, .06, YAPRAK); cark(.03, .72, 0, .235, .055, -.08, -.1, ALTIN); cark(-.01, .9, 0, .16, .05, .06, .1, YAPRAK); cark(.2, .33, .02, .12, .045, 1.3, .2, ALTIN); cark(-.2, .4, .05, .1, .045, 1.4, -.3, YAPRAK); K.ek(top(.055, 1), ALTIN, 0, 1.0, 0, 0, 0, 0, 1, 1, 1, .6, .97); return K.son();
  },
  baca() { const K = new Kur(); K.ek(sil(.12, .17, .82, 9), [2, 0], 0, 0, 0, 0, 0, 0, 1, 1, 1, .1, .85); for (const y of [.12, .42, .74]) K.ek(new THREE.CylinderGeometry(.175 - y * .055, .175 - y * .05, .05, 9), ALTIN, 0, y, 0, 0, 0, 0, 1, 1, 1, .4, .9); K.ek(sil(.16, .12, .1, 9), GOVDE, 0, .82, 0, 0, 0, 0, 1, 1, 1, .2, .8); K.ek(sil(.045, .045, .3, 6), ALTIN, .16, .2, 0, 0, 0, 0, 1, 1, 1, .3, .9); K.ek(sil(.045, .045, .1, 6), ALTIN, .16, .48, 0, 0, 0, 1.57, 1, 1, 1, .3, .9); return K.son(); },
  // boş taht: kara gövdeli altın yapraklı ağaç
  altinagac() {
    const K = new Kur(), R = rs(41); K.ek(sil(.05, .1, .4, 7), [2, 2], 0, 0, 0, .03, 0, -.05, 1, 1, 1, .02, .4); for (let i = 0; i < 5; i++) { const a = i * 1.26 + .3; K.ek(koni(.035, .42, 5), [2, 2], .02, .34, 0, Math.cos(a) * .75, 0, -Math.sin(a) * .75, 1, 1, 1, .02, .4); K.ek(koni(.03, .24, 5), [2, 2], Math.sin(a) * .06, 0, Math.cos(a) * .06, Math.cos(a) * 1.35, 0, -Math.sin(a) * 1.35, 1, 1, 1, .02, .3); }
    for (let i = 0; i < 30; i++) { const a = i * 2.4, t = Math.acos(1 - (i + .5) / 30 * 1.35), r = .36 + R() * .05; K.ek(new THREE.OctahedronGeometry(.1 + R() * .035), i % 4 ? YAPRAK : ALTIN, Math.sin(a) * Math.sin(t) * r, .66 + Math.cos(t) * r * .82, Math.cos(a) * Math.sin(t) * r, R() * 3, R() * 3, 0, 1, .42, 1.15, .35, .97); } K.ek(top(.24, 1), YAPRAK, 0, .7, 0, 0, 0, 0, 1.1, .8, 1.1, .1, .6); return K.son();
  },
};
// altın hücresinden parlayan benekler (mantar noktaları, yıldız meyveleri)
export const ISIK = { mantar: 'if (vMapUv.x > .1875 && vMapUv.x < .25 && vMapUv.y > .125 && vMapUv.y < .25) outgoingLight += vec3(.55, 1.5, 1.9) * (.3 + .7 * uNight) * (.75 + .25 * sin(uTime * 1.6 + vWP.x + vWP.z));', billur: 'if (vMapUv.x < .25 && vMapUv.x > .0625 && (vMapUv.x > .1875 ? vMapUv.y > .125 && vMapUv.y < .25 : vMapUv.x < .125 && vMapUv.y > .25 && vMapUv.y < .375)) outgoingLight += diffuseColor.rgb * (.5 + 1.1 * uNight) * (.7 + .3 * sin(uTime * 1.3 + vWP.x + vWP.y * 3.));', lale: 'if (vMapUv.x > .1875 && vMapUv.x < .25 && vMapUv.y > .125 && vMapUv.y < .25) outgoingLight += vec3(1.9, 1.5, .4) * (.2 + .8 * uNight);', altinagac: 'if (vMapUv.x > .1875 && vMapUv.x < .25 && vMapUv.y > .125 && vMapUv.y < .25) outgoingLight += vec3(1.7, 1.15, .35) * (.3 + .7 * uNight) * (.7 + .3 * sin(uTime * 1.7 + vWP.x * 2. + vWP.y * 4.));', yildizagac: 'if (vMapUv.x > .1875 && vMapUv.x < .25 && vMapUv.y > .125 && vMapUv.y < .25) outgoingLight += vec3(2.2, 1.6, .7) * (.35 + .65 * uNight) * (.7 + .3 * sin(uTime * 2.2 + vWP.x * 2. + vWP.y * 5.));' };
