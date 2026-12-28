// Dünya: zemin, nehir, orman, taş ocağı, süsler, hava durumu
import { THREE, U, patch } from './motor.js';

export const HALF = 14, MAP_R = 45, RIVER_Z = 21.5;
export const GATES = { N: { x: 0, z: -HALF, dx: 0, dz: -1 }, E: { x: HALF, z: -4, dx: 1, dz: 0 }, W: { x: -HALF, z: -4, dx: -1, dz: 0 } };
export const SPAWN = { N: [0, -43], E: [43, -5], W: [-43, -5] };
export const POI = { boran: [21, -27], mira: [-27, -23], kuzgun: [2, 35] };
export const riverZ = (x) => RIVER_Z + Math.sin(x * .11) * 1.6 + Math.sin(x * .05 + 1) * 1.8 - .85;
export const inRiver = (x, z) => Math.abs(z - riverZ(x)) < 2.9 && Math.abs(x) > 1.55;

let seed = 7; export const srand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const lin = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export const mat4 = (x, y, z, ry = 0, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), new THREE.Vector3(s, sy, s));

const roads = [[[0, 0], [0, -14], [1.5, -24], [-1, -34], [0, -50]], [[0, 0], [7, -1.5], [14, -4], [24, -3], [34, -6], [52, -5]], [[0, 0], [-7, -1.5], [-14, -4], [-24, -6], [-34, -4], [-52, -5]], [[0, 0], [0, 14], [0, 24], [1, 30], [2, 36]], [[8, -26], [14, -28], [21, -27]], [[1.5, -24], [8, -26]], [[-24, -6], [-26, -15], [-27, -22]]];
export function roadDist(x, z) { let m = 99; for (const r of roads) for (let i = 1; i < r.length; i++) { const [ax, az] = r[i - 1], [bx, bz] = r[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return m; }

function maskTexture() {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), k = N / 104, X = (x) => (x + 52) * k;
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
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

const noise2 = (x, z) => Math.sin(x * .31 + 1.7) * Math.cos(z * .27) + Math.sin(x * .13 - z * .17) * .8;
export function groundY(x, z) {
  const r = Math.hypot(x, z); let y = r > 46 ? Math.min(1, (r - 46) / 16) ** 1.4 * (5 + noise2(x, z) * 2.2) : 0;
  const d = Math.abs(z - riverZ(x)); if (d < 3.4) y -= 1.35 * Math.min(1, (3.4 - d) / 1.3); return y;
}

export class World {
  constructor(eng, pack) {
    this.e = eng; this.p = pack; const sc = eng.scene;
    // ---- zemin ----
    const g = new THREE.PlaneGeometry(170, 170, 170, 170); g.rotateX(-Math.PI / 2); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, groundY(a.getX(i), a.getZ(i))); g.computeVertexNormals();
    const uniforms = { uMask: { value: maskTexture() }, uCob: { value: cobbleTexture() } };
    const gm = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 }), {
      key: 'ground', uniforms, snow: false, fHead: 'uniform sampler2D uMask, uCob;', fColor: `
      { vec2 p = vWP.xz; vec3 mk = texture2D(uMask, (p + 52.) / 104.).rgb; float n1 = vn(p * .35), n2 = vn(p * 1.9), n3 = vn(p * 7.);
        vec3 gr = mix(${lin('#6a9a3c')}, ${lin('#93b950')}, n1); gr = mix(gr, ${lin('#4c8238')}, smoothstep(.55, .9, n2) * .5); gr *= .92 + .16 * n3;
        vec3 dirt = mix(${lin('#b98a56')}, ${lin('#d3a873')}, n2) * (.9 + .2 * n3); float bank = smoothstep(-.05, -.5, vWP.y); 
        float road = smoothstep(.25, .75, mk.r + (n2 - .5) * .5); gr = mix(gr, dirt, max(road, bank));
        vec3 cob = texture2D(uCob, p * .3).rgb * vec3(.95, .9, .84); float pl = smoothstep(.3, .7, mk.g + (n2 - .5) * .35); gr = mix(gr, cob, pl);
        float sk = snowAt(p); float edge = sk * (1. - sk) * 4.; gr = mix(gr, ${lin('#5d4a33')}, edge * .55);
        vec3 sn = mix(${lin('#d3e0f2')}, ${lin('#f4f8ff')}, vn(p * .8 + 3.)); sn = mix(sn, ${lin('#b9cbe4')}, road * .55 + pl * .3); sn += step(.965, h21(floor(p * 14.))) * .35 * step(.5, fract(h21(floor(p * 14.) + 3.) + uTime * .25));
        diffuseColor.rgb = mix(gr, sn, smoothstep(.35, .75, sk)); }`,
    });
    this.ground = new THREE.Mesh(g, gm); this.ground.receiveShadow = true; sc.add(this.ground);
    // ---- nehir ----
    const wg = new THREE.PlaneGeometry(150, 9, 150, 1); wg.rotateX(-Math.PI / 2); const w = wg.attributes.position; for (let i = 0; i < w.count; i++) w.setZ(i, w.getZ(i) + riverZ(w.getX(i))); wg.computeVertexNormals();
    const wm = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .25 }), { key: 'water', snow: false, fColor: `
      { vec2 p = vWP.xz; float ice = smoothstep(.3, .7, snowAt(p)); vec2 f = vec2(p.x * .5 - uTime * .55, p.y * 1.5 + sin(p.x * .5) * .6); float a = vn(f), b = vn(f * 2.3 + 7. - uTime * .2); float foam = smoothstep(.62, .7, a * .6 + b * .4);
        vec3 wc = mix(${lin('#1f7fb0')}, ${lin('#49b9cf')}, a); wc = mix(wc, vec3(.85, .97, 1.), foam * .55); float ed = vn(p * 1.1); float cr = smoothstep(.03, .0, abs(vn(p * .9) - .5)) * .6;
        vec3 ic = mix(${lin('#a9d3ea')}, ${lin('#dff2fb')}, ed) + cr * .25; diffuseColor.rgb = mix(wc, ic, ice); }` });
    this.water = new THREE.Mesh(wg, wm); this.water.position.y = -.55; this.water.receiveShadow = true; sc.add(this.water);
    const br = pack.mesh('building_bridge_A', 1, pack.mat); br.scale.set(2.5, 2, 4.2); br.position.set(0, -.12, riverZ(0)); br.castShadow = false; sc.add(br);
    this.plants(); this.edges(); this.graves(); this.sky();
  }
  free(x, z, r = 0) { return roadDist(x, z) > 1.9 + r && Math.abs(z - riverZ(x)) > 4 + r; }
  plants() {
    const sc = this.e.scene, p = this.p, T = this.trees = [], R = this.rocks = []; seed = 11;
    const near = (x, z, r, L) => L.some(o => (o.x - x) ** 2 + (o.z - z) ** 2 < r * r);
    const add = (x, z, s, deco) => T.push({ x, z, s, k: srand() < .5 ? 0 : 1, ry: srand() * 6.3, hp: 4, alive: true, deco, sh: 0, gone: false, tree: true });
    // öğretici için köy içindeki ilk ağaçlar
    for (const [x, z] of [[-5.2, 8.8], [-7.6, 9.8], [-6.2, 11.6], [-9, 12], [-10.6, 9.6], [5.4, 9], [7.8, 10.2], [6.4, 12], [9.8, 11.4], [-11.4, 5.4], [11.2, 5.6], [-10.6, -8.6], [10.4, -9.4], [11.6, -7]]) add(x, z, 3.4 + srand() * .8);
    let n = 0; while (T.length < 175 && n++ < 6000) { const a = srand() * 6.283, r = 17 + Math.pow(srand(), .8) * 26, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < HALF + 2.6 && Math.abs(z) < HALF + 2.6) continue; if (z > 23) continue; if (!this.free(x, z, .6) || near(x, z, 2.3, T)) continue; if (Object.values(POI).some(q => Math.hypot(x - q[0], z - q[1]) < 6.5)) continue; if (Math.hypot(x - 20, z - 9) < 4.6 || Math.hypot(x + 20, z - 9) < 4.6) continue; add(x, z, 3.3 + srand() * 1.7); }
    n = 0; const c0 = T.length; while (T.length < c0 + 250 && n++ < 6000) { const a = srand() * 6.283, r = 45.5 + srand() * 14, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(z - riverZ(x)) < 4 || roadDist(x, z) < 2.4 || near(x, z, 1.9, T)) continue; add(x, z, 3.8 + srand() * 2.4, true); }
    this.tm = [0, 1].map(k => { const L = T.filter(t => t.k === k); L.forEach((t, i) => t.i = i); const m = p.inst(k ? 'tree_single_B' : 'tree_single_A', L.map(() => new THREE.Matrix4()), p.treeMat ||= p.makeMat({ key: 'tree', sway: .012, snowLo: -.1, snowHi: .45 })); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sc.add(m); return m; });
    this.sm = p.inst('tree_single_A_cut', T.map(() => mat4(0, -9, 0, 0, .001))); sc.add(this.sm); T.forEach((t, i) => { t.si = i; this.setTree(t); });
    // taş damarları
    const rk = [[18.4, 7.4], [20.6, 6.6], [22.4, 8.6], [21.4, 11], [18.8, 11.2], [23.8, 11.2], [-18.6, 7.2], [-20.8, 6.8], [-22.6, 9], [-21, 11.4], [-18.6, 10.8], [-24, 6.4], [25, -14], [27, -13], [-17.5, -20], [-15.8, -21.2], [12, -22], [13.8, -21]];
    for (const [x, z] of rk) R.push({ x, z, s: 6.2 + srand() * 2.4, ry: srand() * 6.3, hp: 4, alive: true, sh: 0, rock: true });
    this.rm = p.inst('rock_single_E', R.map(() => new THREE.Matrix4())); this.rm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sc.add(this.rm); R.forEach((r, i) => { r.i = i; this.setRock(r); });
    // çim ve çiçek: yalnızca bahar halkasında büyür
    const blades = [], cols = [], bc = new THREE.Color('#5c8f38'), tc = new THREE.Color('#b5d565'); for (let i = 0; i < 6; i++) { const an = i * 1.05 + .3, x = Math.sin(an) * .13, z = Math.cos(an) * .13, h = .3 + (i % 3) * .1, w = .055, dx = Math.cos(an) * w, dz = -Math.sin(an) * w; blades.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x * 2.1, h, z * 2.1); cols.push(bc.r, bc.g, bc.b, bc.r, bc.g, bc.b, tc.r, tc.g, tc.b); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(blades.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const gm = patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), { key: 'grass', upN: true, sway: .3, grow: true, snow: false }); const mats = []; n = 0;
    while (mats.length < 2600 && n++ < 20000) { const a = srand() * 6.283, r = 5.8 + Math.sqrt(srand()) * 38, x = Math.sin(a) * r, z = Math.cos(a) * r; if (!this.free(x, z, -.5) || (vnoise(x, z) < .1 && srand() < .8)) continue; mats.push(mat4(x, 0, z, srand() * 6, .8 + srand() * .9)); }
    const gi = this.grass = new THREE.InstancedMesh(gg, gm, mats.length); mats.forEach((m, i) => gi.setMatrixAt(i, m)); gi.frustumCulled = false; gi.receiveShadow = true; sc.add(gi);
    const fp = [], fc = [], add3 = (a, b, c, col) => { fp.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) fc.push(...col); }; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, b = a + .95; add3([0, .34, 0], [Math.sin(a) * .15, .39, Math.cos(a) * .15], [Math.sin(b) * .15, .39, Math.cos(b) * .15], [1, 1, 1]); } add3([-.05, .4, .04], [.05, .4, .04], [0, .4, -.06], [1.6, 1.0, .1]); add3([-.02, 0, 0], [.02, 0, 0], [0, .36, 0], [.15, .4, .1]);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(fp.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const fm = patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), { key: 'flower', upN: true, sway: .25, grow: true, snow: false }), fl = []; n = 0; while (fl.length < 420 && n++ < 9000) { const a = srand() * 6.283, r = 6 + Math.sqrt(srand()) * 37, x = Math.sin(a) * r, z = Math.cos(a) * r; if (!this.free(x, z)) continue; for (let i = 0; i < 4; i++) fl.push([x + (srand() - .5) * 1.6, z + (srand() - .5) * 1.6]); }
    const fi = new THREE.InstancedMesh(fg, fm, fl.length), pal = ['#ffffff', '#ff7a9c', '#ffd34d', '#b48cff', '#ff9a4d'].map(c => new THREE.Color(c)); fl.forEach(([x, z], i) => { fi.setMatrixAt(i, mat4(x, 0, z, srand() * 6, .8 + srand() * .6)); fi.setColorAt(i, pal[(i >> 2) % 5]); }); fi.frustumCulled = false; sc.add(fi);
  }
  setTree(t) { const m = this.tm[t.k]; m.setMatrixAt(t.i, t.alive ? M.compose(P.set(t.x, groundY(t.x, t.z), t.z), Q.setFromEuler(new THREE.Euler(Math.sin(t.sh * 26) * t.sh * .22, t.ry, Math.cos(t.sh * 23) * t.sh * .16)), S.setScalar(t.s * (t.gs ?? 1))) : M.makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; if (t.wasAlive !== t.alive) { this.sm.setMatrixAt(t.si, !t.alive && !t.gone && !t.deco ? mat4(t.x, 0, t.z, t.ry, t.s * .95) : M.makeScale(0, 0, 0)); this.sm.instanceMatrix.needsUpdate = true; t.wasAlive = t.alive; } }
  setRock(r) { const k = r.alive ? (.55 + .45 * r.hp / 4) * (1 + Math.sin(r.sh * 30) * r.sh * .25) : .16; this.rm.setMatrixAt(r.i, M.compose(P.set(r.x, 0, r.z), Q.setFromAxisAngle(UP, r.ry), S.set(r.s, r.s * k, r.s))); this.rm.instanceMatrix.needsUpdate = true; }
  clearFor(x, z, r) { for (const t of this.trees) if (!t.gone && Math.hypot(t.x - x, t.z - z) < r) { t.gone = true; t.alive = false; t.wasAlive = null; this.setTree(t); } }
  regrow(all) { for (const t of this.trees) if (!t.alive && !t.gone) { t.alive = true; t.hp = 4; t.gs = 1; t.sh = 0; this.setTree(t); } for (const r of this.rocks) { r.alive = true; r.hp = 4; this.setRock(r); } }
  update(dt) { for (const L of [this.trees, this.rocks]) for (const t of L) if (t.sh > 0) { t.sh = Math.max(0, t.sh - dt * 2.4); t.tree ? this.setTree(t) : this.setRock(t); } if (this.pts) this.pts.position.set(0, 0, 0); }
  edges() {
    const p = this.p, sc = this.e.scene, by = {}; seed = 23; const put = (n, x, z, s, sy) => (by[n] ||= []).push(mat4(x, groundY(x, z) - .4, z, srand() * 6.3, s, sy));
    for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283 + srand() * .1, r = 60 + srand() * 6, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(z - riverZ(x)) < 9) continue; put(['mountain_A', 'mountain_B', 'mountain_C', 'mountain_A_grass_trees', 'mountain_C_grass_trees'][i % 5], x, z, 8 + srand() * 4); }
    put('mountain_C', 24.6, 6.2, 2.5); put('mountain_A', 24.6, 14.4, 2.6); put('mountain_B', -25.6, 13, 2.6); put('mountain_C', -25.4, 3.6, 2.2); put('hills_A_trees', 33, 9, 4); put('hills_B_trees', -33, 6, 4); put('hills_A_trees', 12, -33, 4); put('hills_B_trees', -12, -31, 4.4); put('hills_A_trees', 33, -20, 4.4); put('hills_B_trees', -36, -14, 4);
    for (let i = 0; i < 60; i++) { const a = srand() * 6.283, r = 16 + srand() * 27, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < HALF + 2 && Math.abs(z) < HALF + 2) continue; if (this.free(x, z)) put(['rock_single_A', 'rock_single_C', 'rock_single_D'][i % 3], x, z, 3.5 + srand() * 2.5); }
    for (let i = 0; i < 44; i++) { const x = (i / 44 - .5) * 84 + srand(), z = riverZ(x) + (srand() < .5 ? -3.2 : 3.1); if (Math.abs(x) > 2.4) put(i % 2 ? 'waterplant_C' : 'waterplant_A', x, z, 4); }
    this.solid = [[24.6, 6.2, 2.3], [24.6, 14.4, 2.4], [-25.6, 13, 2.4], [-25.4, 3.6, 2.1], [33, 9, 3], [-33, 6, 3], [12, -33, 3], [-12, -31, 3.2], [33, -20, 3.2], [-36, -14, 3]];
    for (const n in by) { const m = p.inst(n, by[n]); if (n.startsWith('waterplant')) m.castShadow = false; sc.add(m); }
  }
  graves() {
    const p = this.p, sc = this.e.scene, by = {}, put = (n, x, z, ry, s) => (by[n] ||= []).push(mat4(x, 0, z, ry, s)); seed = 31; const [gx, gz] = POI.kuzgun;
    for (let i = 0; i < 16; i++) { const x = gx - 8 + (i % 4) * 5 + (srand() - .5), z = gz - 5 + (i >> 2) * 3.4; if (Math.abs(x - gx) < 1.8) continue; put(['gravestone', 'grave_A', 'gravemarker_A', 'grave_B'][i % 4], x, z, (srand() - .5) * .5, 1.15); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, x = gx + Math.sin(a) * 12, z = gz + 1 + Math.cos(a) * 8.5; if (z < gz - 7.5) continue; put(['tree_dead_large', 'tree_dead_medium', 'tree_dead_small'][i % 3], x, z, a, 1.1); }
    put('crypt', gx, gz + 6.4, 0, 1.1); put('arch', gx - .6, gz - 7.2, 0, 1.15); put('post_skull', gx - 3.4, gz - 7, .3, 1.2); put('post_skull', gx + 2.8, gz - 7, -.3, 1.2);
    // yıkık kule (Boran) ve tapınak (Mira)
    const [bx, bz] = POI.boran, [mx, mz] = POI.mira; put('building_destroyed', bx + 1, bz - 4.4, .4, 4); put('rubble_large', bx - 4.6, bz - 1, .8, .9); put('rubble_half', bx + 4.6, bz + .6, 2, .9); put('fence_broken', bx - 3.4, bz + 3.2, .3, 1.1); put('skull', bx + 2.4, bz + 3, .5, .85); put('ribcage', bx - 1.8, bz + 3.6, 2, 1.3);
    put('shrine_candles', mx, mz - 3.6, 0, 1.4); for (const s of [-1, 1]) { put('pillar_decorated', mx + s * 3.6, mz - 2.4, 0, .9); put('pillar', mx + s * 4.4, mz + 1.6, 0, .9); } put('rubble_half', mx + 4.4, mz + 3.6, 1, .8);
    const sol = [[bx + 1, bz - 4.4, 2.6], [mx, mz - 3.8, 1.4], [mx - 3.6, mz - 2.4, .8], [mx + 3.6, mz - 2.4, .8], [mx - 4.4, mz + 1.6, .8], [mx + 4.4, mz + 1.6, .8], [gx, gz + 6.4, 2.6], [bx - 4.6, bz - 1, 1.4]]; this.solid.push(...sol);
    for (const n in by) sc.add(p.inst(n, by[n]));
    // yol kenarında savaş izleri
    const d = {}; const pd = (n, x, z, ry, s) => (d[n] ||= []).push(mat4(x, 0, z, ry, s)); for (const [n, x, z, r, s] of [['skull', 3.2, -21, 1, .8], ['ribcage', -3.4, -27, 2, 1.2], ['bone_A', 2.8, -30, 1, 1.4], ['bone_B', 26, -1, 2, 1.4], ['ribcage', 30, -9, 0, 1.2], ['skull', -28, -1.2, 3, .8], ['post_skull', 3.4, -36, 0, 1.3], ['post_skull', -3.4, -36, .4, 1.3], ['post_skull', 36, -8.5, 0, 1.3], ['post_skull', -36, -7.5, 0, 1.3]]) pd(n, x, z, r, s); for (const n in d) sc.add(p.inst(n, d[n]));
  }
  sky() {
    // kar taneleri (soğukta), polen/ateş böceği (bahar halkasında)
    const N = 620, a = new Float32Array(N * 3), b = new Float32Array(N); for (let i = 0; i < N; i++) { a[i * 3] = Math.random() * 34; a[i * 3 + 1] = Math.random() * 14; a[i * 3 + 2] = Math.random() * 40; b[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('r', new THREE.BufferAttribute(b, 1));
    this.snowU = { c: { value: new THREE.Vector3() }, k: { value: 1 }, ps: { value: 1 }, storm: { value: 0 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...this.snowU, uTime: U.uTime, uWarm: U.uWarm, uSnow: U.uSnow, uNight: U.uNight },
      vertexShader: `attribute float r; uniform vec3 c, uWarm; uniform float uTime, k, ps, uSnow, uNight, storm; varying vec4 vc; void main(){ vec3 p = position; float cold = uSnow * smoothstep(uWarm.z - 2., uWarm.z + 2.5, 0.);
        p.y = mod(p.y - uTime * (1.4 + r * 1.6 + storm * 3.), 14.); p.x += sin(uTime * (.5 + r) + r * 40.) * .8 - uTime * storm * 5.; p.z += cos(uTime * .4 + r * 30.) * .5; vec3 o = c - vec3(17., 0., 25.); p.xz = mod(p.xz - o.xz, vec2(34., 40.)) + o.xz;
        float s = uSnow * smoothstep(uWarm.z - 2., uWarm.z + 2.5, distance(p.xz, uWarm.xy)); float on = step(r, k); vec4 mv;
        if (s < .5) { p.y = .6 + r * 2.6 + sin(uTime * (.6 + r) + r * 60.) * .5; float bl = .5 + .5 * sin(uTime * (1.5 + r * 2.) + r * 90.); float sel = step(fract(r * 7.13), .3); vc = mix(vec4(1., .95, .7, .5) * .5, vec4(1.8, 1.9, .5, 0.) * bl * 1.4, uNight) * (1. - s * 2.) * on * sel; mv = viewMatrix * vec4(p, 1.); gl_PointSize = ps * mix(2.2, 4.5, uNight) * 30. / -mv.z; }
        else { vc = vec4(.95, .98, 1., 1.) * (.5 + .4 * r) * (s * 2. - 1.) * on * mix(1., .6, uNight); mv = viewMatrix * vec4(p, 1.); gl_PointSize = ps * (3. + r * 4.) * 30. / -mv.z; } gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'varying vec4 vc; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .3, d); if (a * max(vc.a, vc.r) < .01) discard; gl_FragColor = vc * a; }' });
    this.snow = new THREE.Points(g, m); this.snow.frustumCulled = false; this.snow.renderOrder = 5; this.e.scene.add(this.snow);
  }
}
const vnoise = (x, z) => Math.sin(x * .5) * Math.cos(z * .45) + Math.sin(x * .21 + z * .3) * .6 + .3;
