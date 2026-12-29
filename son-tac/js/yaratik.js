// Diyarların yaratıkları: akrep, yengeç, köz böceği, örümcek. Gövdeleri kodla kurulur, bacak-kıskaç-kuyruk hareketi ekran kartında hesaplanır.
// Crowd ile aynı arayüz: begin/put/end; anim nesnesi de Anim ile aynı adları taşır (play/once/stop/cut/update/frac/hold)
import { THREE, patch } from './motor.js';
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M4 = new THREE.Matrix4(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);

export class YAnim {
  constructor() { this.clip = null; this.over = null; this.ph = Math.random() * 6; this.w = 0; this.at = 0; this.d = 0; this.y = 0; this.t = 0; this.sp = 1; this.ot = 0; this.os = 1; this.hold = false; this.full = false; }
  play(n, sp = 1) { this.clip = n; this.sp = sp; }
  once(n, sp = 1, full) { this.over = n; this.ot = 0; this.os = sp; this.full = !!full; }
  stop() { this.over = null; } cut() { }
  get done() { return !this.over; }
  sure() { return /Death/.test(this.over) ? .7 : /Awaken|Spawn/.test(this.over) ? 2.2 : .95; }
  frac() { return this.over ? Math.min(1, this.ot / this.sure()) : 1; }
  update(dt) {
    const yur = /Walk|Run/.test(this.clip || ''), uyu = /Sit/.test(this.clip || ''), k = 1 - Math.exp(-dt * 10); this.w += ((yur ? 1 : 0) - this.w) * k; this.y += ((uyu ? 1 : 0) - this.y) * k * .5; this.ph += dt * (yur ? 13 * this.sp : 1.6);
    if (this.over) { this.ot += dt * this.os; const f = this.ot / this.sure(); if (/Death/.test(this.over)) this.d = Math.min(1, f); else if (/Awaken|Spawn/.test(this.over)) this.y = Math.max(0, 1 - f); else this.at = f < 1 ? Math.sin(Math.min(1, f * 1.25) * Math.PI) * (f < .35 ? -.45 : 1) : 0; if (f >= 1 && !(this.hold && /Death/.test(this.over))) { this.over = null; this.at = 0; } } else { this.at *= 1 - k; if (!this.hold) this.d = 0; }
  }
}

// ---------- gövde kurucu ----------
class Govde {
  constructor() { this.P = []; this.N = []; this.C = []; this.G = []; this.K = []; }
  // tip: 0 gövde, 1 bacak, 2 kıskaç, 3 kuyruk; f evre, w(x,y,z) hareket ağırlığı, par: ışıma
  ek(g, renk, m = {}, { tip = 0, f = 0, w = 0, par = 0, koyu = .55 } = {}) {
    g = g.index ? g.toNonIndexed() : g; M4.compose(V.set(m.x || 0, m.y || 0, m.z || 0), Q.setFromEuler(E.set(m.rx || 0, m.ry || 0, m.rz || 0, m.o || 'XYZ')), S.set(m.sx ?? m.s ?? 1, m.sy ?? m.s ?? 1, m.sz ?? m.s ?? 1)); g.applyMatrix4(M4); if (m.duz !== 0) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(renk); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yb = g.boundingBox.max.y - y0 || 1;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = par ? 1 : koyu + (1 - koyu) * (y - y0) / yb; this.P.push(x, y, z); this.N.push(n.getX(i), n.getY(i), n.getZ(i)); this.C.push(c.r * k, c.g * k, c.b * k); this.G.push(par); this.K.push(tip, f, typeof w === 'function' ? w(x, y, z) : w, 0); } return this;
  }
  // kalçadan dize, dizden yere: iki parçalı bacak
  bacak(yan, z, a, uz, h, r, renk, f, diz = .62) {
    const dx = Math.cos(a) * yan, dz = Math.sin(a), ort = [dx * uz * .5, h * 1.55 * diz + h * .35, dz * uz * .5], uc = [dx * uz, 0, dz * uz], kok = [yan * .22, h, z], L = [[kok, [kok[0] + ort[0], ort[1] + h * .2, z + ort[2]], r, r * .8, 0, .5], [[kok[0] + ort[0], ort[1] + h * .2, z + ort[2]], [kok[0] + uc[0], .02, z + uc[2]], r * .85, r * .25, .5, 1]];
    for (const [A, B, ra, rb, wa, wb] of L) { const u = V.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]), l = u.length(), g = new THREE.CylinderGeometry(rb, ra, l, 5, 1).translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, u.clone().normalize())); const n = g.toNonIndexed(); this.ek(n, renk, { x: A[0], y: A[1], z: A[2] }, { tip: 1, f, w: (x, y, zz) => { const t = Math.min(1, Math.hypot(x - A[0], y - A[1], zz - A[2]) / l); return wa + (wb - wa) * t; }, koyu: .7 }); } return this;
  }
  son() { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(this.P, 3)); g.setAttribute('normal', F(this.N, 3)); g.setAttribute('color', F(this.C, 3)); g.setAttribute('aGlow', F(this.G, 1)); g.setAttribute('aPar', F(this.K, 4)); return g; }
}
const top = (r, a = 9, b = 6) => new THREE.SphereGeometry(r, a, b), koni = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n, 1).translate(0, h / 2, 0), ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);

const KIM = {
  akrep() {
    const G = new Govde(), A = '#c4702e', B = '#8a4218', K = '#5a2810'; G.ek(top(.42, 10, 6), A, { y: .42, z: .1, sx: 1, sy: .52, sz: 1.15 }).ek(top(.3), B, { y: .42, z: .56, sx: 1.05, sy: .55, sz: .8 }); for (let i = 0; i < 4; i++) G.ek(top(.4 - i * .045, 10, 5), i % 2 ? A : B, { y: .47 - i * .005, z: .22 - i * .2, sx: 1.02, sy: .5, sz: .34 });
    for (const y of [-1, 1]) { G.ek(top(.05, 6, 5), '#ffcf5a', { x: y * .12, y: .56, z: .76 }, { par: 1 }); for (let i = 0; i < 4; i++) G.bacak(y, .34 - i * .2, .62 - i * .42, .62, .4, .055, B, i * 1.57 + (y > 0 ? 3.14 : 0));
      const w = { tip: 2, f: y, w: (x, yy, z) => Math.min(1, Math.max(0, (z - .55) / .7)) }; G.ek(top(.1, 7, 5), B, { x: y * .36, y: .4, z: .72, sz: 1.7, ry: y * .5 }, w).ek(top(.2, 8, 6), A, { x: y * .54, y: .4, z: 1.02, sx: .8, sy: .62, sz: 1.15, ry: -y * .1 }, w).ek(koni(.085, .4, 5), K, { x: y * .6, y: .4, z: 1.16, rx: Math.PI / 2, rz: y * .12 }, w).ek(koni(.07, .34, 5), K, { x: y * .44, y: .4, z: 1.16, rx: Math.PI / 2, rz: -y * .2 }, w); }
    let x = 0, y = .5, z = -.5, a = -.5; for (let i = 0; i < 6; i++) { const r = .17 - i * .014, t = i / 6; G.ek(ico(r, 1), i % 2 ? A : B, { x, y, z, sy: 1.05 }, { tip: 3, w: t * t + .02 }); y += Math.cos(a) * .27; z += Math.sin(a) * .27; a += .5; } G.ek(ico(.15, 1), K, { y: y + .02, z: z + .02 }, { tip: 3, w: 1 }).ek(koni(.09, .36, 6), '#ff9a2e', { y: y - .02, z: z + .08, rx: 2.2 }, { tip: 3, w: 1.05, par: .8 }); return G.son();
  },
  yengec() {
    const G = new Govde(), A = '#d8583a', B = '#a8341f', K = '#f2c596'; G.ek(top(.62, 12, 7), A, { y: .52, sx: 1.12, sy: .56, sz: .84 }).ek(top(.56, 11, 5), K, { y: .4, sx: 1.08, sy: .4, sz: .82 }); for (const [x, z, s] of [[0, -.1, .17], [-.32, .02, .12], [.32, .02, .12], [-.16, -.34, .11], [.18, -.32, .1], [.02, .24, .09]]) G.ek(ico(s, 1), x ? B : '#4fae9e', { x, y: .8 - Math.abs(x) * .25 - Math.abs(z) * .16, z, sy: .7 }); for (let i = 0; i < 5; i++) G.ek(koni(.07, .2, 5), K, { x: (i - 2) * .2, y: .7 - Math.abs(i - 2) * .05, z: -.38, rx: -.9 });
    for (const y of [-1, 1]) { G.ek(new THREE.CylinderGeometry(.035, .045, .26, 5), B, { x: y * .17, y: .84, z: .4, rx: .3 }).ek(top(.085, 7, 6), '#fff4d8', { x: y * .17, y: .99, z: .45 }).ek(top(.045, 6, 5), '#1a1210', { x: y * .17, y: 1, z: .52 }); for (let i = 0; i < 3; i++) G.bacak(y, .16 - i * .24, .3 - i * .5, .62, .42, .07, B, i * 2.1 + (y > 0 ? 3.14 : 0));
      const w = { tip: 2, f: y, w: (x, yy, z) => Math.min(1, Math.max(0, (z - .15) / .8)) }, b = y > 0 ? 1.28 : .98; G.ek(top(.13, 7, 5), B, { x: y * .66, y: .48, z: .36, sz: 1.5, ry: y * .4 }, w).ek(top(.27 * b, 9, 6), A, { x: y * .74, y: .52, z: .78, sx: .82, sy: .72, sz: 1.05 }, w).ek(koni(.13 * b, .42 * b, 6), K, { x: y * .84, y: .54, z: .94, rx: Math.PI / 2, rz: y * .15 }, w).ek(koni(.1 * b, .36 * b, 6), K, { x: y * .62, y: .5, z: .96, rx: Math.PI / 2, rz: -y * .25 }, w); } return G.son();
  },
  kozbocek() {
    const G = new Govde(), A = '#33262a', B = '#4a363a', K = '#1c1416', L = '#ff7a1e'; G.ek(top(.47, 12, 8), L, { y: .5, z: -.12, sx: 1.07, sy: .82, sz: 1.22 }, { par: 1.1, w: 1, tip: 4 }).ek(ico(.33, 1), B, { y: .46, z: .46, sx: 1.1, sy: .8, sz: .9 }).ek(ico(.2, 1), K, { y: .4, z: .74 });
    for (let i = 0; i < 26; i++) { const h = 1 - i / 25 * 1.5, a = i * 2.4, r = Math.sqrt(Math.max(0, 1 - h * h)), nx = Math.cos(a) * r, nz = Math.sin(a) * r; G.ek(new THREE.DodecahedronGeometry(.165, 0), i % 3 ? A : B, { x: nx * .5, y: .5 + h * .385, z: -.12 + nz * .575, sz: .5, ry: Math.atan2(nx, nz), rx: -Math.asin(h), o: 'YXZ' }); }
    G.ek(koni(.09, .5, 5), K, { y: .5, z: .82, rx: .9 }); for (const y of [-1, 1]) { G.ek(top(.06, 6, 5), '#ffe08a', { x: y * .12, y: .5, z: .88 }, { par: 1.2 }).ek(koni(.06, .32, 5), K, { x: y * .12, y: .34, z: .86, rx: Math.PI / 2, rz: -y * .5 }, { tip: 2, f: y, w: .5 }); for (let i = 0; i < 3; i++) G.bacak(y, .3 - i * .3, .5 - i * .5, .58, .4, .07, K, i * 2.1 + (y > 0 ? 3.14 : 0)); } return G.son();
  },
  orumcek() {
    const G = new Govde(), A = '#4a3570', B = '#2c1f48', K = '#1c1432', L = '#6af2ff'; G.ek(top(.46, 11, 7), A, { y: .66, z: -.46, sx: 1, sy: .92, sz: 1.2 }).ek(top(.28, 9, 6), B, { y: .52, z: .16, sx: 1, sy: .75, sz: 1.1 }).ek(top(.17, 8, 5), K, { y: .5, z: .44 }); for (const [y, z, s] of [[1.04, -.3, .1], [1.08, -.52, .13], [.98, -.76, .1], [.8, -.94, .07]]) G.ek(ico(s, 0), L, { y, z, sy: .45, sx: 1.3 }, { par: .7 });
    for (const y of [-1, 1]) { G.ek(top(.05, 6, 4), L, { x: y * .07, y: .58, z: .57 }, { par: 1.4 }).ek(top(.035, 6, 4), L, { x: y * .13, y: .62, z: .5 }, { par: 1.2 }).ek(koni(.04, .2, 5), '#d8c8ff', { x: y * .07, y: .44, z: .56, rx: 2.6 }, { tip: 2, f: y, w: .4 }); for (let i = 0; i < 4; i++) G.bacak(y, .3 - i * .13, .95 - i * .62, .92, .5, .05, i % 2 ? B : A, i * 1.57 + (y > 0 ? 3.14 : 0), .95); } return G.son();
  },
};
const BAS = /* glsl */`attribute vec4 aAnim, aPar; attribute float aGlow;
mat2 dn(float a){ float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }`;
const KAY = /* glsl */`{ float w = aPar.z, ph = aAnim.x, yr = aAnim.y, at = aAnim.z, ol = max(0., aAnim.w), uy = max(0., -aAnim.w);
  if (aPar.x > .5 && aPar.x < 1.5) { float q = ph + aPar.y; transformed.z += sin(q) * w * .26 * yr; transformed.y += max(0., cos(q)) * w * .24 * yr; transformed.xz *= 1. - (ol * .5 + uy * .28) * w; transformed.y += ol * w * .3; }
  else if (aPar.x > 1.5 && aPar.x < 2.5) { transformed.z += at * w * .42; transformed.y += at * w * .22 + sin(ph * .5 + aPar.y) * w * .04; transformed.x -= at * w * aPar.y * .16; }
  else if (aPar.x > 2.5 && aPar.x < 3.5) { transformed.z += at * w * 1.15; transformed.y -= max(0., at) * w * .5; transformed.x += sin(ph * .55) * w * .16; }
  else if (aPar.x > 3.5) transformed *= 1. + .035 * sin(ph * 1.7);
  if (aPar.x < .5 || aPar.x > 1.5) { transformed.y += abs(sin(ph)) * .05 * yr - uy * .24; transformed.x += sin(ph) * .035 * yr; }
  if (ol > 0.) { transformed.y -= .45; transformed.xy = dn(ol * 2.85) * transformed.xy; transformed.y += .45 + sin(ol * 3.14159) * .5 - ol * .06; } }`;
export class Yaratik {
  constructor(id, max, sc) {
    this.max = max; this.n = 0; this.set = { clips: {} }; const s = KIM[id](), g = new THREE.InstancedBufferGeometry(); for (const k in s.attributes) g.setAttribute(k, s.attributes[k]);
    const A = () => new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAnim', this.anim = A()); g.setAttribute('aTint', this.tint = A());
    const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0, flatShading: false }), { key: 'yaratik', snow: false, vHead: BAS + 'attribute vec4 aTint; varying vec4 vTint; varying float vGlow;', vBody: KAY + 'vTint = aTint; vGlow = aGlow;', fHead: 'varying vec4 vTint; varying float vGlow;', fLight: 'outgoingLight += vColor.rgb * vGlow * (1.5 + .5 * sin(uTime * 4. + vWP.x)); { float tl = dot(outgoingLight, vec3(.35, .5, .15)); outgoingLight = vTint.a < 0. ? mix(outgoingLight, (tl * 1.15 + .025) * vTint.rgb * 1.75, -vTint.a) : mix(outgoingLight, vTint.rgb, vTint.a); } { float rim = pow(1. - max(0., dot(normal, normalize(vViewPosition))), 3.); outgoingLight += rim * mix(vec3(.14,.12,.09), vec3(.09,.2,.28), uNight) * (.5 + diffuseColor.rgb); }' }), obc = mat.onBeforeCompile;
    mat.onBeforeCompile = (q) => { obc(q); q.vertexShader = q.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif (aAnim.w > 0.) objectNormal.xy = dn(aAnim.w * 2.85) * objectNormal.xy;'); };
    this.mesh = new THREE.InstancedMesh(g, mat, max); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\n' + BAS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + KAY); }; dm.customProgramCacheKey = () => 'yaratikGolge';
    this.mesh.customDepthMaterial = dm; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0; sc.add(this.mesh);
  }
  yeni() { return new YAnim(); }
  begin() { this.n = 0; }
  put(x, y, z, ry, sc, a, r, g, b, k) { const i = this.n; if (i >= this.max) return; this.n++; this.mesh.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, ry), S.set(sc, sc, sc))); this.anim.setXYZW(i, a.ph, a.w, a.at, a.d > 0 ? a.d : -a.y); this.tint.setXYZW(i, r, g, b, k); }
  end() { const m = this.mesh; m.count = this.n; m.visible = this.n > 0; if (this.n) m.instanceMatrix.needsUpdate = this.anim.needsUpdate = this.tint.needsUpdate = true; }
}
export const YARATIK = Object.keys(KIM);
