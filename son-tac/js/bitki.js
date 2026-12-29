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
};
// altın hücresinden parlayan benekler (mantar noktaları, yıldız meyveleri)
export const ISIK = { mantar: 'if (vMapUv.x > .1875 && vMapUv.x < .25 && vMapUv.y > .125 && vMapUv.y < .25) outgoingLight += vec3(.55, 1.5, 1.9) * (.3 + .7 * uNight) * (.75 + .25 * sin(uTime * 1.6 + vWP.x + vWP.z));', yildizagac: 'if (vMapUv.x > .1875 && vMapUv.x < .25 && vMapUv.y > .125 && vMapUv.y < .25) outgoingLight += vec3(2.2, 1.6, .7) * (.35 + .65 * uNight) * (.7 + .3 * sin(uTime * 2.2 + vWP.x * 2. + vWP.y * 5.));' };
