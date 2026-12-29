// Dünya: zemin, nehir, orman, kaynaklar, süsler, bölgeler, hava durumu
import { THREE, U, patch } from './motor.js';
import { HALF, BOLGE, BID, TUR, DAGIT, KOR_W, VADI_R, riverZ, inRiver, groundY, disari, bolgede, gecit, roads, roadDist } from './bolge.js';
export { HALF, GATES, riverZ, inRiver, groundY } from './bolge.js';

export const SPAWN = { N: [0, -43], E: [43, -5], W: [-43, -5] };
export const POI = { boran: [21, -27], mira: [-27, -23], kuzgun: [2, 35] };

let seed = 7; export const srand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const lin = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), EU = new THREE.Euler(), hyp = Math.hypot, rnd = (a, b) => a + Math.random() * (b - a);
export const mat4 = (x, y, z, ry = 0, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), new THREE.Vector3(s, sy, s));

const MASK = 96; // maske dokusunun yarı kenarı
function maskTexture() { // kırmızı: yol, yeşil: meydan, mavi: maden toprağı
  const N = 1536, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), k = N / (MASK * 2), X = (x) => (x + MASK) * k;
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
  for (const id of BID) { const b = BOLGE[id]; for (let w = 0; w < 6; w++) { g.fillStyle = 'rgb(0,0,43)'; g.beginPath(); g.arc(X(b.x), X(b.z), (b.r - .5 - w * 1.5) * k, 0, 7); g.fill(); } }
  for (const r of roads) for (let w = 0; w < 6; w++) { g.strokeStyle = 'rgb(43,0,0)'; g.lineWidth = (3.5 - w * .32) * k; g.beginPath(); g.moveTo(X(r[0][0]), X(r[0][1])); for (let i = 1; i < r.length; i++) { const p = r[i - 1], q = r[i]; g.quadraticCurveTo(X(p[0]), X(p[1]), X((p[0] + q[0]) / 2), X((p[1] + q[1]) / 2)); } const e = r[r.length - 1]; g.lineTo(X(e[0]), X(e[1])); g.stroke(); }
  for (let w = 0; w < 6; w++) { g.fillStyle = 'rgb(0,43,0)'; g.beginPath(); g.arc(X(0), X(0), (5.6 - w * .16) * k, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; return t;
}
function cobbleTexture() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#6a6460'; g.fillRect(0, 0, N, N); const n = 6, s = N / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [ox, oy] of [[0, 0], [N, 0], [0, N], [-N, 0], [0, -N]]) {
    const h = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758) % 1, h2 = (h * 7) % 1, px = (x + .5 + (y % 2) * .5) * s + ox + (h - .5) * 6, py = (y + .5) * s + oy + (h2 - .5) * 6, v = 150 + h * 70 | 0;
    g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.beginPath(); g.ellipse(px, py, s * .45, s * .4, h * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.ellipse(px - 3, py - 4, s * .28, s * .22, h * 3, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Kamera çevresini tutan örnek havuzu: uzaktaki ağaç ve kayalar ekran kartına gitmez
export class Havuz {
  constructor(sc, geo, mat, n, { golge = true, pay = 0 } = {}) {
    this.n = n; this.a = new Float32Array(n * 16); this.x = new Float32Array(n).fill(1e6); this.z = new Float32Array(n).fill(1e6); this.sl = new Int32Array(n).fill(-1); this.pay = pay; this.kirli = true;
    const m = this.m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = golge; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; sc.add(m);
  }
  yaz(i, mt) { mt.toArray(this.a, i * 16); const x = mt.elements[12], z = mt.elements[14]; if (x !== this.x[i] || z !== this.z[i]) { this.x[i] = x; this.z[i] = z; this.kirli = true; } else if (this.sl[i] >= 0) { mt.toArray(this.m.instanceMatrix.array, this.sl[i] * 16); this.m.instanceMatrix.needsUpdate = true; } }
  sil(i) { if (this.x[i] < 1e5) { this.x[i] = this.z[i] = 1e6; this.kirli = true; } }
  renk(i, c) { (this.c ||= new Float32Array(this.n * 3).fill(1)).set([c.r, c.g, c.b], i * 3); if (!this.m.instanceColor) this.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 3), 3); }
  kes(x, z, w, on, arka) { const { m, a, sl } = this, d = m.instanceMatrix.array, p = this.pay; let k = 0; for (let i = 0; i < this.n; i++) { const dx = this.x[i] - x, dz = this.z[i] - z; if (dx < -w - p || dx > w + p || dz < -on - p || dz > arka + p) { sl[i] = -1; continue; } sl[i] = k; d.set(a.subarray(i * 16, i * 16 + 16), k * 16); if (this.c) m.instanceColor.array.set(this.c.subarray(i * 3, i * 3 + 3), k * 3); k++; } m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = true; if (this.c) m.instanceColor.needsUpdate = true; this.kirli = false; }
}

// Kayanın üstüne altın (ya da kor) parçaları gömülmüş geometri
export function gomulu(pack, hucre, n, boy, s0) {
  const g = pack.geo('rock_single_E').toNonIndexed(), p = g.attributes.position, nr = g.attributes.normal, uv = g.attributes.uv, A = [], N = [], T = [], v = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { A.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(nr.getX(i), nr.getY(i), nr.getZ(i)); T.push(uv.getX(i), uv.getY(i)); }
  seed = s0; for (let k = 0; k < n; k++) { const i = (srand() * p.count / 3 | 0) * 3; v.fromBufferAttribute(p, i); for (let j = 1; j < 3; j++) v.add(w.fromBufferAttribute(p, i + j)); v.multiplyScalar(1 / 3); if (v.y < .03) { n += n < 60 ? 1 : 0; continue; } const s = boy * (.6 + srand() * .8), q = new THREE.IcosahedronGeometry(s, 0).rotateX(srand() * 3).rotateY(srand() * 3).scale(1, .8, 1), a = q.attributes.position; q.computeVertexNormals(); const b = q.attributes.normal, u = hucre === null ? null : [(hucre[0] + .45) / 16, (hucre[1] + 1 - (.3 + srand() * .55)) / 8]; for (let j = 0; j < a.count; j++) { A.push(a.getX(j) + v.x, a.getY(j) + v.y, a.getZ(j) + v.z); N.push(b.getX(j), b.getY(j), b.getZ(j)); T.push(...u); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); return o;
}
export function kristalGeo() {
  const A = [], N = []; seed = 77; for (let k = 0; k < 7; k++) { const h = k ? .9 + srand() * 1.1 : 2.6, r = k ? .2 + srand() * .14 : .4, an = k * 1.05, ti = k ? .35 + srand() * .3 : .06, g = new THREE.CylinderGeometry(r * .82, r, h * .72, 6, 1).translate(0, h * .36, 0), t = new THREE.ConeGeometry(r * .82, h * .3, 6, 1).translate(0, h * .87, 0); for (const q of [g, t]) { q.rotateX(ti).rotateY(an).translate(k ? Math.sin(an) * .42 : 0, -.1, k ? Math.cos(an) * .42 : 0); const f = q.toNonIndexed(); f.computeVertexNormals(); A.push(...f.attributes.position.array); N.push(...f.attributes.normal.array); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return o;
}

export class World {
  constructor(eng, pack) {
    this.e = eng; this.p = pack; const sc = eng.scene; this.hav = []; this.sus = {}; this.solid = [];
    // ---- zemin: karolar hâlinde, yalnız görünen karo çizilir ----
    const uniforms = { uMask: { value: maskTexture() }, uCob: { value: cobbleTexture() } };
    const gm = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 }), {
      key: 'ground', uniforms, snow: false, fHead: 'uniform sampler2D uMask, uCob;', fColor: `
      { vec2 p = vWP.xz; vec3 mk = texture2D(uMask, (p + ${MASK}.) / ${MASK * 2}.).rgb; float n1 = vn(p * .35), n2 = vn(p * 1.9), n3 = vn(p * 7.);
        vec3 gr = mix(${lin('#6a9a3c')}, ${lin('#93b950')}, n1); gr = mix(gr, ${lin('#4c8238')}, smoothstep(.55, .9, n2) * .5); gr *= .92 + .16 * n3;
        vec3 dirt = mix(${lin('#b98a56')}, ${lin('#d3a873')}, n2) * (.9 + .2 * n3); float bank = smoothstep(-.05, -.5, vWP.y); 
        float road = smoothstep(.25, .75, mk.r + (n2 - .5) * .5); gr = mix(gr, dirt, max(road, bank));
        vec3 cob = texture2D(uCob, p * .3).rgb * vec3(.95, .9, .84); float pl = smoothstep(.3, .7, mk.g + (n2 - .5) * .35); gr = mix(gr, cob, pl);
        if (mk.b > .01) { vec3 ky = mix(${lin('#8b8078')}, ${lin('#b3a898')}, n2) * (.88 + .24 * n3); ${BID.map(k => { const b = BOLGE[k]; return `ky = mix(ky, ${lin(b.renk)} * (.75 + .35 * n2), .5 * smoothstep(${(b.r + 5).toFixed(1)}, ${(b.r - 5).toFixed(1)}, distance(p, vec2(${b.x.toFixed(1)}, ${b.z.toFixed(1)}))));`; }).join(' ')} gr = mix(gr, ky, mk.b * max(smoothstep(.3, .6, vn(p * .3 + 5.)), smoothstep(.4, .52, vn(p * .27 + 9.))) * (1. - road)); }
        float sk = snowAt(p); sk *= 1. - mk.b * smoothstep(.44, .62, vn(p * .27 + 9.)) * .9; float edge = sk * (1. - sk) * 4.; gr = mix(gr, ${lin('#5d4a33')}, edge * .55);
        vec3 sn = mix(${lin('#d3e0f2')}, ${lin('#f4f8ff')}, vn(p * .8 + 3.)); sn = mix(sn, ${lin('#b9cbe4')}, road * .55 + pl * .3); sn += step(.965, h21(floor(p * 14.))) * .35 * step(.5, fract(h21(floor(p * 14.) + 3.) + uTime * .25));
        diffuseColor.rgb = mix(gr, sn, smoothstep(.35, .75, sk)); }`,
    });
    this.ground = new THREE.Group(); sc.add(this.ground); const KB = 28, YE = 112; for (let gx = -YE; gx < YE; gx += KB) for (let gz = -YE; gz < YE; gz += KB) {
      const g = new THREE.PlaneGeometry(KB, KB, KB, KB); g.rotateX(-Math.PI / 2); g.translate(gx + KB / 2, 0, gz + KB / 2); const a = g.attributes.position, nr = g.attributes.normal; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), y = groundY(x, z), nx = groundY(x - .5, z) - groundY(x + .5, z), nz = groundY(x, z - .5) - groundY(x, z + .5), l = hyp(nx, 1, nz); a.setY(i, y); nr.setXYZ(i, nx / l, 1 / l, nz / l); } g.computeBoundingSphere(); const m = new THREE.Mesh(g, gm); m.receiveShadow = true; this.ground.add(m); }
    // ---- nehir ----
    const wg = new THREE.PlaneGeometry(210, 9, 210, 1); wg.rotateX(-Math.PI / 2); const w = wg.attributes.position; for (let i = 0; i < w.count; i++) w.setZ(i, w.getZ(i) + riverZ(w.getX(i))); wg.computeVertexNormals();
    const wm = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .25 }), { key: 'water', snow: false, fColor: `
      { vec2 p = vWP.xz; float ice = smoothstep(.3, .7, snowAt(p)); vec2 f = vec2(p.x * .5 - uTime * .55, p.y * 1.5 + sin(p.x * .5) * .6); float a = vn(f), b = vn(f * 2.3 + 7. - uTime * .2); float foam = smoothstep(.62, .7, a * .6 + b * .4);
        vec3 wc = mix(${lin('#1f7fb0')}, ${lin('#49b9cf')}, a); wc = mix(wc, vec3(.85, .97, 1.), foam * .55); float ed = vn(p * 1.1); float cr = smoothstep(.03, .0, abs(vn(p * .9) - .5)) * .6;
        vec3 ic = mix(${lin('#a9d3ea')}, ${lin('#dff2fb')}, ed) + cr * .25; diffuseColor.rgb = mix(wc, ic, ice); }` });
    this.water = new THREE.Mesh(wg, wm); this.water.position.y = -.55; this.water.receiveShadow = true; sc.add(this.water);
    const br = pack.mesh('building_bridge_A', 1, pack.mat); br.scale.set(2.5, 2, 4.2); br.position.set(0, -.12, riverZ(0)); br.castShadow = false; sc.add(br);
    this.kaynaklar(); this.edges(); this.graves(); this.bolgeSusu(); this.cimen(); this.engeller(); for (const n in this.sus) { const L = this.sus[n], h = this.havuz(n, pack.geo(n), pack.mat, L.length, { golge: !n.startsWith('waterplant'), pay: n.startsWith('mountain') ? 11 : n.startsWith('hill') ? 6 : 3 }); L.forEach((m, i) => h.yaz(i, m)); } this.sus = null; this.sky();
  }
  havuz(ad, geo, mat, n, o) { const h = new Havuz(this.e.scene, geo, mat, n, o); h.ad = ad; this.hav.push(h); return h; }
  koy(n, m) { (this.sus[n] ||= []).push(m); }
  free(x, z, r = 0) { return roadDist(x, z) > 1.9 + r && Math.abs(z - riverZ(x)) > 4 + r; }

  // ---------- kaynaklar: tükenen, başka yerde yeniden çıkar ----------
  kaynaklar() {
    const p = this.p; this.dugum = []; this.trees = []; this.rocks = []; this.altinlar = []; this.izg = new Map(); this.hareket = new Set(); this.bekler = new Set(); seed = 11; this.usler = BID.map(k => [BOLGE[k].x + 2, BOLGE[k].z - 7]);
    this.solid.push([24.6, 6.2, 2.3], [24.6, 14.4, 2.4], [-25.6, 13, 2.4], [-25.4, 3.6, 2.1], [33, 9, 3], [-33, 6, 3], [12, -33, 3], [-12, -31, 3.2], [33, -20, 3.2], [-36, -14, 3]);
    const L = [], ek = (tur, bolge, o) => { const T = TUR[tur], t = { tur, T, bolge, s: T.boy[0] + srand() * (T.boy[1] - T.boy[0]), ry: srand() * 6.3, hp: T.hp || 1, alive: true, sh: 0, gs: 1, tree: T.k === 'w' && tur !== 'kutuk', md: T.m || (srand() < .5 ? 'tree_single_A' : 'tree_single_B'), ...o }; if (!o) { const y = this.yerBul(t, srand); if (!y) return; t.x = y[0]; t.z = y[1]; } L.push(t); this.dugum.push(t); (T.k === 'w' ? this.trees : T.k === 's' ? this.rocks : this.altinlar).push(t); this.izgEkle(t); };
    // öğretici için köy içindeki ilk ağaçlar
    for (const [x, z] of [[-5.2, 8.8], [-7.6, 9.8], [-6.2, 11.6], [-9, 12], [-10.6, 9.6], [5.4, 9], [7.8, 10.2], [6.4, 12], [9.8, 11.4], [-11.4, 5.4], [11.2, 5.6], [-10.6, -8.6], [10.4, -9.4], [11.6, -7]]) ek('agac', 'vadi', { x, z, s: 3.4 + srand() * .8, ilk: [x, z] });
    for (const [x, z] of [[18.4, 7.4], [20.6, 6.6], [21.4, 11], [-18.6, 7.2], [-20.8, 6.8], [-21, 11.4]]) ek('kaya', 'vadi', { x, z });
    for (const b in DAGIT) for (const t of ['dev', 'ulu', 'damar', 'kristal', 'araba', 'kutuk', 'yigin', 'kaya', 'cam', 'kuru', 'agac']) for (let i = 0; i < (DAGIT[b][t] || 0); i++) ek(t, b);
    ek('gok', 'vadi', { x: 1e5, z: 1e5, alive: false, gone: true }); this.gok = L[L.length - 1];
    // kıyıdaki sık orman (kesilmez)
    const deco = []; let n = 0; const yk = new Map(), key = (x, z) => (x / 2 | 0) * 1000 + (z / 2 | 0); while (deco.length < 430 && n++ < 14000) { const x = (srand() - .5) * 190, z = (srand() - .5) * 190, d = disari(x, z); if (d < .7 || d > 13 || Math.abs(z - riverZ(x)) < 4 || yk.has(key(x, z))) continue; yk.set(key(x, z), 1); deco.push({ x, z, s: 3.8 + srand() * 2.4, ry: srand() * 6.3, md: srand() < .5 ? 'tree_single_A' : 'tree_single_B' }); }
    const tm = p.treeMat ||= p.makeMat({ key: 'tree', sway: .012, snowLo: -.1, snowHi: .45 }), kr = patch(new THREE.MeshStandardMaterial({ color: '#a5e4ff', emissive: '#3b6fe0', emissiveIntensity: .5, roughness: .18, flatShading: true }), { key: 'kristal', snow: false }), gk = p.makeMat({ key: 'gok', snow: false }); gk.color.set('#8d7480');
    const say = {}; for (const t of [...L, ...deco]) t.i = (say[t.md] = (say[t.md] ?? -1) + 1); const GE = { '*damar': () => [gomulu(p, [3, 1], 17, .038, 5), p.damarMat ||= p.makeMat({ key: 'damar', snow: false })], '*gok': () => [gomulu(p, [3, 1], 9, .034, 9), gk], '*kristal': () => [kristalGeo(), kr] };
    this.kh = {}; for (const m in say) { const [g, mt] = GE[m]?.() || [p.geo(m), /^tree/.test(m) ? tm : p.mat]; this.kh[m] = this.havuz(m, g, mt, say[m] + 1, { pay: 4 }); }
    for (const t of deco) this.kh[t.md].yaz(t.i, mat4(t.x, groundY(t.x, t.z), t.z, t.ry, t.s)); let si = 0; for (const t of L) { if (t.tree) t.si = si++; this.ciz(t); } this.kutukler = this.havuz('kutuk', p.geo('tree_single_A_cut'), p.mat, si, { pay: 1 });
  }
  gz(x, z) { return ((x + 120) / 6 | 0) * 64 + ((z + 120) / 6 | 0); }
  izgEkle(t) { const k = this.gz(t.x, t.z); t.gk = k; let L = this.izg.get(k); if (!L) this.izg.set(k, L = []); L.push(t); }
  izgSil(t) { const L = this.izg.get(t.gk), i = L ? L.indexOf(t) : -1; if (i >= 0) L.splice(i, 1); }
  cevre(x, z) { const o = this._cv ||= []; o.length = 0; const a = (x + 120) / 6 | 0, b = (z + 120) / 6 | 0; for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const L = this.izg.get(i * 64 + j); if (L) for (const t of L) if (t.alive) o.push(t); } return o; }
  // yeni bir kaynak için boş yer
  yerBul(t, R = Math.random, king) {
    const T = t.T || TUR[t.tur], B = BOLGE[t.bolge]; for (let n = 0; n < 90; n++) {
      let x, z; const a = R() * 6.283; if (B) { const r = Math.sqrt(R()) * (B.r - 1.2 - T.r * .4); x = B.x + Math.sin(a) * r; z = B.z + Math.cos(a) * r; if (roadDist(x, z) < 1.7 + T.r) continue; if (this.usler.some(u => hyp(x - u[0], z - u[1]) < 4.6 + T.r)) continue; }
      else { if (t.tur === 'kutuk' && R() < .6) { x = (R() - .5) * 74; z = riverZ(x) - 4.4 - R() * 1.4; if (Math.abs(x) < 4) continue; } else { const r0 = T.r > .85 || T.ganimet ? 21 : 17; const r = r0 + Math.pow(R(), .8) * (43 - r0); x = Math.sin(a) * r; z = Math.cos(a) * r; if (!this.free(x, z, T.r + .2)) continue; } if (Math.abs(x) < HALF + 2.6 && Math.abs(z) < HALF + 2.6) continue; if (z > 23 || hyp(x, z) > 43.5) continue; if (Object.values(POI).some(q => hyp(x - q[0], z - q[1]) < 6.5) || BID.some(k => gecit(BOLGE[k], x, z) < 3.6)) continue; }
      if (king && hyp(x - king.x, z - king.z) < 9) continue; if (this.solid.some(s => hyp(x - s[0], z - s[1]) < s[2] + T.r + .6)) continue; let ok = true; for (const o of this.cevre(x, z)) if (hyp(o.x - x, o.z - z) < 1.15 + T.r + o.T.r) { ok = false; break; } if (ok) return [x, z];
    } return null;
  }
  ciz(t) {
    const h = this.kh[t.md]; if (!t.alive) { h.sil(t.i); return; } const g = t.gs < 1 ? 1 - (1 - t.gs) ** 3 : 1, y = groundY(t.x, t.z);
    if (t.tree) M.compose(P.set(t.x, y, t.z), Q.setFromEuler(EU.set(Math.sin(t.sh * 26) * t.sh * .22 / (1 + t.T.r), t.ry, Math.cos(t.sh * 23) * t.sh * .16 / (1 + t.T.r))), S.setScalar(t.s * g)); else { const k = (t.T.hp ? .55 + .45 * t.hp / t.T.hp : 1) * (1 + Math.sin(t.sh * 30) * t.sh * .25); M.compose(P.set(t.x, y, t.z), Q.setFromAxisAngle(UP, t.ry), S.set(t.s * g, t.s * k * g, t.s * g)); } h.yaz(t.i, M);
  }
  kutukCiz(t, on) { if (t.si === undefined) return; on ? this.kutukler.yaz(t.si, mat4(t.x, groundY(t.x, t.z), t.z, t.ry, Math.min(6.5, t.tur === 'ulu' ? 6.5 : t.tur === 'agac' ? t.s * .95 : 3.4))) : this.kutukler.sil(t.si); }
  salla(t) { t.sh = 1; this.hareket.add(t); }
  tuket(t) { t.alive = false; this.ciz(t); this.kutukCiz(t, true); if (t.T.don) { t.don = t.T.don * rnd(.75, 1.4); this.bekler.add(t); } else t.gone = true; }
  dogur(t, king, hemen) { const y = this.yerBul(t, Math.random, king); if (!y) { t.don = 12; return false; } this.izgSil(t); [t.x, t.z] = y; t.ry = rnd(0, 6.3); t.s = rnd(...t.T.boy); t.hp = t.T.hp || 1; t.alive = true; t.gone = false; t.gs = hemen ? 1 : .02; t.sh = 0; this.bekler.delete(t); this.izgEkle(t); if (!hemen) this.hareket.add(t); this.ciz(t); return true; }
  // yapı alanını boşalt: oradakiler başka yerde çıkar
  cicekSil(x, z, r) { this.cic?.fl.forEach(([a, b], i) => { if (hyp(a - x, b - z) < r) this.cic.fi.yaz(i, mat4(a, -9, b, 0, .001)); }); } // kasaların, damların içinden çiçek çıkmasın
  clearFor(x, z, r) { for (const t of this.dugum) if (t.alive && hyp(t.x - x, t.z - z) < r + t.T.r * .5) { t.alive = false; this.ciz(t); this.kutukCiz(t, false); if (t.T.don) { t.don = rnd(2, 6); this.bekler.add(t); } } else if (t.si !== undefined && !t.alive && hyp(t.x - x, t.z - z) < r) this.kutukCiz(t, false); }
  // sabah: biten kaynaklar yeni yerlerde, yığınlar ve damarlar da yer değiştirir
  regrow(king, sifir) { for (const t of this.dugum) { if (t === this.gok) { t.alive = false; t.gone = true; this.ciz(t); continue; } if (sifir && t.ilk) { this.izgSil(t); [t.x, t.z] = t.ilk; t.alive = true; t.gone = false; t.hp = t.T.hp; t.gs = 1; this.bekler.delete(t); this.izgEkle(t); this.ciz(t); this.kutukCiz(t, false); continue; } if (!t.alive || (!t.tree && t.bolge === 'vadi' && t.tur !== 'kaya' && Math.random() < .6)) { this.kutukCiz(t, false); t.alive = false; this.dogur(t, king, true) || this.bekler.add(t); } } }
  // kayıt için: eksilen kaynaklar (sıra: kalan vuruş, 0 bitmiş)
  yipranma() { const o = {}; this.dugum.forEach((t, i) => { if (t === this.gok) return; if (!t.alive) o[i] = 0; else if (t.T.hp && t.hp < t.T.hp) o[i] = t.hp; }); return o; }
  yipranmis(m) { for (const i in m) { const t = this.dugum[i]; if (!t?.alive) continue; if (m[i]) { t.hp = m[i]; this.ciz(t); } else this.tuket(t); } }
  gokDus(x, z) { const t = this.gok; this.izgSil(t); t.x = x; t.z = z; t.hp = t.T.hp; t.alive = true; t.gone = false; t.gs = 1; this.izgEkle(t); this.salla(t); this.ciz(t); }

  cimen() {
    const sc = this.e.scene; let n = 0; seed = 41;
    // çim ve çiçek: yalnızca bahar halkasında büyür
    const blades = [], cols = [], bc = new THREE.Color('#5c8f38'), tc = new THREE.Color('#b5d565'); for (let i = 0; i < 6; i++) { const an = i * 1.05 + .3, x = Math.sin(an) * .13, z = Math.cos(an) * .13, h = .3 + (i % 3) * .1, w = .055, dx = Math.cos(an) * w, dz = -Math.sin(an) * w; blades.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x * 2.1, h, z * 2.1); cols.push(bc.r, bc.g, bc.b, bc.r, bc.g, bc.b, tc.r, tc.g, tc.b); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(blades.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const gm = patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), { key: 'grass', upN: true, sway: .3, grow: true, snow: false }); const mats = []; n = 0;
    while (mats.length < 3600 && n++ < 30000) { const a = srand() * 6.283, B = mats.length > 2600 ? BOLGE[BID[mats.length % 6]] : null, r = B ? Math.sqrt(srand()) * B.r : 5.8 + Math.sqrt(srand()) * 38, x = (B?.x || 0) + Math.sin(a) * r, z = (B?.z || 0) + Math.cos(a) * r; if (!this.free(x, z, -.5) || (vnoise(x, z) < .1 && srand() < .8)) continue; mats.push(mat4(x, 0, z, srand() * 6, .8 + srand() * .9)); }
    const gi = this.havuz('cim', gg, gm, mats.length, { golge: false }); mats.forEach((m, i) => gi.yaz(i, m));
    const fp = [], fc = [], add3 = (a, b, c, col) => { fp.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) fc.push(...col); }; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, b = a + .95; add3([0, .34, 0], [Math.sin(a) * .15, .39, Math.cos(a) * .15], [Math.sin(b) * .15, .39, Math.cos(b) * .15], [1, 1, 1]); } add3([-.05, .4, .04], [.05, .4, .04], [0, .4, -.06], [1.6, 1.0, .1]); add3([-.02, 0, 0], [.02, 0, 0], [0, .36, 0], [.15, .4, .1]);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(fp.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const fm = patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), { key: 'flower', upN: true, sway: .25, grow: true, snow: false }), fl = []; n = 0; while (fl.length < 620 && n++ < 9000) { const a = srand() * 6.283, B = fl.length > 420 ? BOLGE[BID[(fl.length >> 2) % 6]] : null, r = B ? Math.sqrt(srand()) * B.r : 6 + Math.sqrt(srand()) * 37, x = (B?.x || 0) + Math.sin(a) * r, z = (B?.z || 0) + Math.cos(a) * r; if (!this.free(x, z)) continue; for (let i = 0; i < 4; i++) fl.push([x + (srand() - .5) * 1.6, z + (srand() - .5) * 1.6]); }
    const fi = this.havuz('cicek', fg, fm, fl.length, { golge: false }), pal = ['#ffffff', '#ff7a9c', '#ffd34d', '#b48cff', '#ff9a4d'].map(c => new THREE.Color(c)); fl.forEach(([x, z], i) => { fi.renk(i, pal[(i >> 2) % 5]); fi.yaz(i, mat4(x, 0, z, srand() * 6, .8 + srand() * .6)); }); this.cic = { fi, fl };
  }
  edges() {
    seed = 23; const put = (n, x, z, s, sy) => this.koy(n, mat4(x, groundY(x, z) - .4, z, srand() * 6.3, s, sy)); let i = 0;
    for (let gx = -110; gx <= 110; gx += 9.5) for (let gz = -110; gz <= 110; gz += 9.5) { const x = gx + srand() * 4, z = gz + srand() * 4, d = disari(x, z); if (d < 16 || d > 25 || Math.abs(z - riverZ(x)) < 9) continue; put(['mountain_A', 'mountain_B', 'mountain_C', 'mountain_A_grass_trees', 'mountain_C_grass_trees'][i++ % 5], x, z, 8 + srand() * 4); }
    put('mountain_C', 24.6, 6.2, 2.5); put('mountain_A', 24.6, 14.4, 2.6); put('mountain_B', -25.6, 13, 2.6); put('mountain_C', -25.4, 3.6, 2.2); put('hills_A_trees', 33, 9, 4); put('hills_B_trees', -33, 6, 4); put('hills_A_trees', 12, -33, 4); put('hills_B_trees', -12, -31, 4.4); put('hills_A_trees', 33, -20, 4.4); put('hills_B_trees', -36, -14, 4);
    for (i = 0; i < 110; i++) { const a = srand() * 6.283, B = i > 59 ? BOLGE[BID[i % 6]] : null, r = B ? Math.sqrt(srand()) * B.r : 16 + srand() * 27, x = (B?.x || 0) + Math.sin(a) * r, z = (B?.z || 0) + Math.cos(a) * r; if (Math.abs(x) < HALF + 2 && Math.abs(z) < HALF + 2) continue; if (this.free(x, z)) put(['rock_single_A', 'rock_single_C', 'rock_single_D'][i % 3], x, z, 3.5 + srand() * 2.5); }
    for (i = 0; i < 44; i++) { const x = (i / 44 - .5) * 84 + srand(), z = riverZ(x) + (srand() < .5 ? -3.2 : 3.1); if (Math.abs(x) > 2.4) put(i % 2 ? 'waterplant_C' : 'waterplant_A', x, z, 4); }
  }
  // bölgelerin kendi süsleri: [model, dx, dz, yön, boy, çarpışma yarıçapı]
  bolgeSusu() {
    const S = {
      altin: [['building_scaffolding', -8.5, -9, .4, 2.1, 2], ['tent', -9.5, 7, .6, 6, 1.6], ['tent', -6.6, 9.4, -.3, 5, 1.3], ['crate_A_big', -11.6, 5, .3, 4], ['crate_B_big', -11, 4.2, 1, 4], ['coin_stack_medium', -8.2, 9.8, .4, .5], ['weaponrack', -4.2, 10.4, .2, 5], ['barrel', 9.6, -8.6, 0, 4], ['flag_red', -5, -11.4, 0, 9]],
      koru: [['tree_dead_large', 10.6, -6, 1, 1.2, .6], ['tree_dead_large', -10, 8, 2, 1.3, .6], ['pumpkin_orange', 8.6, 8.2, .3, 1], ['pumpkin_orange', 7.4, 9.4, 2, .8], ['pumpkin_orange_small', 8.8, 9.8, 1, 1], ['bench', 5.6, 10, .4, .9], ['trees_A_cut', -8, -9, 0, 3.6], ['trees_A_cut', 8, -10, 1.2, 3.2], ['lantern_standing', 4, 10.4, 0, 1]],
      tas: [['arch', -5.6, 9.6, .5, 1.1, 1], ['pillar', 8.6, 7.4, 0, .95, .9], ['pillar_decorated', 11, 2.4, 0, .95, .9], ['column', -10.8, 3.6, 0, 1, .8], ['rubble_large', 7.4, 9.6, 1, .8, 1.2], ['rubble_half', -9.4, -6.4, 2, .9, 1], ['skull', 5.4, 8.4, 1, 1]],
      eski: [['building_destroyed', 9.4, 4.6, .8, 3.6, 2.3], ['building_scaffolding', -9.2, -6.6, 1.8, 2.1, 2], ['crate_long_A', 6.6, 8.4, .5, 4], ['crate_B_big', 5.2, 9.4, .2, 4], ['rubble_large', -7.6, 8, .4, .8, 1.2], ['box_stacked', -10.6, 1.6, .4, .55, 1.1], ['lantern_standing', -4.2, 9.8, 0, 1]],
      buz: [['shrine', -8.8, 4.8, .8, 1.5, 1.3], ['pillar_decorated', 9.4, 5, 0, .95, .9], ['pillar_decorated', 6.6, 9.2, 0, .95, .9], ['tree_dead_medium', -5, 10.6, 1, 1.2, .5], ['ribcage', 8, -9, 1, 1.6]],
      guney: [['building_grain', -8, -4, 0, 3.4], ['building_grain', -9.4, 2.4, 0, 3.4], ['fence', -5.4, 7.4, 0, 1.1], ['fence', -2.8, 8.6, .5, 1.1], ['pumpkin_orange', 6.6, -9, .3, 1.2], ['pumpkin_orange', 8.4, -7.6, 1.3, 1.5], ['pumpkin_orange_small', 7, -7.4, 2, 1.2], ['pumpkin_orange', 9.8, -9, 2, 1], ['bench', 4.6, 9.6, 3, .9], ['tree_pine_yellow_large', 11, 5.6, 0, .85, .6], ['tree_pine_orange_large', -11.4, -8, 1, .85, .6], ['tree_pine_yellow_large', -12, 7, 2, .9, .6], ['keg', 5.8, 10.4, 1, .6]],
    };
    for (const k in S) { const b = BOLGE[k]; for (const [m, dx, dz, ry, s, r] of S[k]) { this.koy(m, mat4(b.x + dx, 0, b.z + dz, ry, s)); if (r) { this.solid.push([b.x + dx, b.z + dz, r]); this.clearFor(b.x + dx, b.z + dz, r + .6); } } const ux = b.x - b.g[0], uz = b.z - b.g[1], l = hyp(ux, uz); for (const s of [-1, 1]) this.koy('post_lantern', mat4(b.g[0] + ux / l * 5 - uz / l * 3.6 * s, 0, b.g[1] + uz / l * 5 + ux / l * 3.6 * s, Math.atan2(ux, uz) + (s > 0 ? 0 : Math.PI), 1.05)); }
  }
  // ---------- kapalı bölgelerin önündeki buz ve bulut ----------
  engeller() {
    this.engel = {}; const buz = patch(new THREE.MeshStandardMaterial({ color: '#c9ecfb', emissive: '#3f8fc0', emissiveIntensity: .35, roughness: .15, flatShading: true }), { key: 'buzduvar', snow: false }), g5 = new THREE.CylinderGeometry(.04, .62, 1, 5).translate(0, .5, 0); g5.computeVertexNormals(); seed = 91; const bul = new THREE.MeshStandardMaterial({ color: '#eaf3fb', roughness: 1, emissive: '#7f93a8', emissiveIntensity: .35 });
    for (const k of BID) { const b = BOLGE[k], G = new THREE.Group(), ux = b.x - b.g[0], uz = b.z - b.g[1], l = hyp(ux, uz), dx = ux / l, dz = uz / l, cx = b.g[0] + dx * 7, cz = b.g[1] + dz * 7; G.p = []; for (let i = 0; i < 15; i++) { const s = (i / 14 - .5) * 13, h = 3 + srand() * 3.4 - Math.abs(s) * .12, m = new THREE.Mesh(g5, buz), o = (i % 2) * 1.5 + srand() * .6; m.position.set(cx - dz * s + dx * o, groundY(cx - dz * s, cz + dx * s) - .2, cz + dx * s + dz * o); m.scale.set(1.5 + srand() * .9, h, 1.5 + srand() * .9); m.rotation.set((srand() - .5) * .5, srand() * 6, (srand() - .5) * .5); m.castShadow = true; m.receiveShadow = true; G.add(m); G.p.push([m, m.position.y, srand() * .5, 0]); }
      for (let i = 0; i < 7; i++) { const t = 11 + i * 3.4, s = (i % 2 ? 1 : -1) * (1.5 + srand() * 4), m = new THREE.Mesh(this.p.geo('cloud_big'), bul); m.position.set(b.g[0] + dx * t - dz * s, 2.6 + srand() * 1.5, b.g[1] + dz * t + dx * s); m.scale.setScalar(2.4 + srand() * 1.1); m.rotation.y = srand() * 6; G.add(m); G.p.push([m, m.position.y, srand() * .8, 1]); } this.e.scene.add(G); G.c = [cx, cz]; this.engel[k] = G; }
  }
  engelKur(acik) { for (const k of BID) { const G = this.engel[k]; G.acik = acik(k); G.visible = !G.acik; G.t = -1; for (const [m, y] of G.p) { m.position.y = y; m.scale.x = Math.abs(m.scale.x); m.visible = true; } } }
  engelAc(k) { const G = this.engel[k]; if (G.acik) return; G.acik = true; G.t = 0; }

  update(dt) {
    for (const t of this.hareket) { if (t.sh > 0) t.sh = Math.max(0, t.sh - dt * 2.4); if (t.gs < 1) t.gs = Math.min(1, t.gs + dt * .5); this.ciz(t); if (t.sh <= 0 && t.gs >= 1) this.hareket.delete(t); }
    for (const k in this.engel) { const G = this.engel[k]; if (G.t >= 0) { G.t += dt; let v = 0; for (const [m, y, d, b] of G.p) { const q = Math.max(0, G.t - d); if (b) { m.position.y = y + q * q * 2.2; m.visible = q < 2.6; } else { m.position.y = y - q * q * 5; m.visible = q < 1.4; } if (m.visible) v++; } if (!v) { G.t = -1; G.visible = false; } } else if (!G.acik) { const n = hyp(this.e.target.x - G.c[0], this.e.target.z - G.c[1]) < 60; if (G.visible !== n) G.visible = n; } }
    const t = this.e.target, z = this.e.zoom, w = (13 + 13 * this.e.cam.aspect) * Math.max(1, z), L = this._ks ||= [1e9, 0, 0]; const tam = Math.abs(t.x - L[0]) > 2 || Math.abs(t.z - L[1]) > 2 || Math.abs(z - L[2]) > .08; if (tam) { L[0] = t.x; L[1] = t.z; L[2] = z; } for (const h of this.hav) if (tam || h.kirli) h.kes(t.x, t.z, w + 2, 36 * Math.max(1, z), 19 * Math.max(1, z));
  }
  // tükenen kaynakların yeniden çıkışı; oyun duruyorsa çağrılmaz
  adim(dt, king) { for (const t of this.bekler) { t.don -= dt; if (t.don <= 0) this.dogur(t, king); } }
  graves() {
    const put = (n, x, z, ry, s) => this.koy(n, mat4(x, 0, z, ry, s)); seed = 31; const [gx, gz] = POI.kuzgun;
    for (let i = 0; i < 16; i++) { const x = gx - 8 + (i % 4) * 5 + (srand() - .5), z = gz - 5 + (i >> 2) * 3.4; if (Math.abs(x - gx) < 1.8) continue; put(['gravestone', 'grave_A', 'gravemarker_A', 'grave_B'][i % 4], x, z, (srand() - .5) * .5, 1.15); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, x = gx + Math.sin(a) * 12, z = gz + 1 + Math.cos(a) * 8.5; if (z < gz - 7.5) continue; put(['tree_dead_large', 'tree_dead_medium', 'tree_dead_small'][i % 3], x, z, a, 1.1); }
    put('crypt', gx - 6.4, gz - 3.6, .5, 1.1); put('arch', gx - .6, gz - 7.2, 0, 1.15); // türbe Kuzgun’un arkasında durur, konuşurken önünü kapatmaz put('post_skull', gx - 3.4, gz - 7, .3, 1.2); put('post_skull', gx + 2.8, gz - 7, -.3, 1.2);
    // yıkık kule (Boran) ve tapınak (Mira)
    const [bx, bz] = POI.boran, [mx, mz] = POI.mira; put('building_destroyed', bx + 1, bz - 4.4, .4, 4); put('rubble_large', bx - 4.6, bz - 1, .8, .9); put('rubble_half', bx + 4.6, bz + .6, 2, .9); put('fence_broken', bx - 3.4, bz + 3.2, .3, 1.1); put('skull', bx + 2.4, bz + 3, .5, .85); put('ribcage', bx - 1.8, bz + 3.6, 2, 1.3);
    put('shrine_candles', mx, mz - 3.6, 0, 1.4); for (const s of [-1, 1]) { put('pillar_decorated', mx + s * 3.6, mz - 2.4, 0, .9); put('pillar', mx + s * 4.4, mz + 1.6, 0, .9); } put('rubble_half', mx + 4.4, mz + 3.6, 1, .8);
    const sol = [[bx + 1, bz - 4.4, 2.6], [mx, mz - 3.8, 1.4], [mx - 3.6, mz - 2.4, .8], [mx + 3.6, mz - 2.4, .8], [mx - 4.4, mz + 1.6, .8], [mx + 4.4, mz + 1.6, .8], [gx - 6.4, gz - 3.6, 2.6], [bx - 4.6, bz - 1, 1.4]]; this.solid.push(...sol);
    // yol kenarında savaş izleri
    for (const [n, x, z, r, s] of [['skull', 3.2, -21, 1, .8], ['ribcage', -3.4, -27, 2, 1.2], ['bone_A', 2.8, -30, 1, 1.4], ['bone_B', 26, -1, 2, 1.4], ['ribcage', 30, -9, 0, 1.2], ['skull', -28, -1.2, 3, .8], ['post_skull', 3.4, -36, 0, 1.3], ['post_skull', -3.4, -36, .4, 1.3], ['post_skull', 36, -8.5, 0, 1.3], ['post_skull', -36, -7.5, 0, 1.3]]) put(n, x, z, r, s);
  }
  sky() {
    // kar taneleri (soğukta), polen/ateş böceği (bahar halkasında)
    const N = 620, a = new Float32Array(N * 3), b = new Float32Array(N); for (let i = 0; i < N; i++) { a[i * 3] = Math.random() * 34; a[i * 3 + 1] = Math.random() * 14; a[i * 3 + 2] = Math.random() * 40; b[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('r', new THREE.BufferAttribute(b, 1));
    this.snowU = { c: { value: new THREE.Vector3() }, k: { value: 1 }, ps: { value: 1 }, storm: { value: 0 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...this.snowU, uTime: U.uTime, uWarm: U.uWarm, uWarm2: U.uWarm2, uSnow: U.uSnow, uNight: U.uNight },
      vertexShader: `attribute float r; uniform vec3 c, uWarm, uWarm2; uniform float uTime, k, ps, uSnow, uNight, storm; varying vec4 vc; void main(){ vec3 p = position; float cold = uSnow * smoothstep(uWarm.z - 2., uWarm.z + 2.5, 0.);
        p.y = mod(p.y - uTime * (1.4 + r * 1.6 + storm * 3.), 14.); p.x += sin(uTime * (.5 + r) + r * 40.) * .8 - uTime * storm * 5.; p.z += cos(uTime * .4 + r * 30.) * .5; vec3 o = c - vec3(17., 0., 25.); p.xz = mod(p.xz - o.xz, vec2(34., 40.)) + o.xz;
        float s = uSnow * smoothstep(-2., 2.5, min(distance(p.xz, uWarm.xy) - uWarm.z, distance(p.xz, uWarm2.xy) - uWarm2.z)); float on = step(r, k); vec4 mv;
        if (s < .5) { p.y = .6 + r * 2.6 + sin(uTime * (.6 + r) + r * 60.) * .5; float bl = .5 + .5 * sin(uTime * (1.5 + r * 2.) + r * 90.); float sel = step(fract(r * 7.13), .3); vc = mix(vec4(1., .95, .7, .5) * .5, vec4(1.8, 1.9, .5, 0.) * bl * 1.4, uNight) * (1. - s * 2.) * on * sel; mv = viewMatrix * vec4(p, 1.); gl_PointSize = ps * mix(2.2, 4.5, uNight) * 30. / -mv.z; }
        else { vc = vec4(.95, .98, 1., 1.) * (.5 + .4 * r) * (s * 2. - 1.) * on * mix(1., .6, uNight); mv = viewMatrix * vec4(p, 1.); gl_PointSize = ps * (3. + r * 4.) * 30. / -mv.z; } gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'varying vec4 vc; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .3, d); if (a * max(vc.a, vc.r) < .01) discard; gl_FragColor = vc * a; }' });
    this.snow = new THREE.Points(g, m); this.snow.frustumCulled = false; this.snow.renderOrder = 5; this.e.scene.add(this.snow);
  }
}
const vnoise = (x, z) => Math.sin(x * .5) * Math.cos(z * .45) + Math.sin(x * .21 + z * .3) * .6 + .3;
