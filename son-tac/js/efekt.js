// Efektler: parçacıklar, hasar yazıları, can çubukları, alevler, uçan kaynaklar, oklar
import { THREE, U } from './motor.js';
const CELL = 64, GRID = 8, CI = {};
function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = CELL * GRID; const g = c.getContext('2d'); let n = 0;
  const cell = (name, f) => { const x = (n % GRID) * CELL, y = (n / GRID | 0) * CELL; g.save(); g.beginPath(); g.rect(x, y, CELL, CELL); g.clip(); g.translate(x + CELL / 2, y + CELL / 2); f(g); g.restore(); CI[name] = n++; };
  const rad = (st) => (g) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 31); st.forEach(([o, a]) => q.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(-32, -32, 64, 64); };
  for (const ch of '0123456789+-K!') cell(ch, g => { g.font = '900 54px "Kor Rakam", "Alegreya Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 11; g.strokeStyle = 'rgba(18,14,16,.95)'; g.strokeText(ch, 0, 4); g.fillStyle = '#fff'; g.fillText(ch, 0, 4); });
  cell('glow', rad([[0, 1], [.25, .55], [.6, .14], [1, 0]])); cell('disc', rad([[0, 1], [.7, 1], [.85, 0], [1, 0]])); cell('puff', g => { for (const [x, y, r, a] of [[0, 0, 24, .55], [-11, 5, 16, .5], [12, 3, 17, .5], [2, -11, 16, .6]]) { const q = g.createRadialGradient(x, y - 4, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(.7, `rgba(235,235,240,${a * .8})`); q.addColorStop(1, 'rgba(220,220,230,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
  cell('ring', g => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.stroke(); }); cell('ringSoft', rad([[0, 0], [.6, .05], [.85, .9], [.93, .5], [1, 0]]));
  cell('spark', g => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, r = i % 2 ? 6 : 29; g.lineTo(Math.sin(a) * r, Math.cos(a) * r); } g.fill(); }); cell('box', g => { g.fillStyle = '#fff'; g.fillRect(-32, -32, 64, 64); });
  cell('chip', g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-14, -8); g.lineTo(12, -13); g.lineTo(15, 7); g.lineTo(-9, 13); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(-9, 13); g.lineTo(15, 7); g.lineTo(13, 0); g.lineTo(-12, 5); g.fill(); });
  cell('leaf', g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -22); g.quadraticCurveTo(18, 0, 0, 22); g.quadraticCurveTo(-18, 0, 0, -22); g.fill(); });
  cell('streak', g => { const q = g.createLinearGradient(0, -31, 0, 31); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.7, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, 5, 31, 0, 0, 7); g.fill(); });
  cell('chev', g => { g.lineCap = g.lineJoin = 'round'; for (const [c, w] of [['rgba(38,18,6,.95)', 19], ['#fff', 9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-18, 9); g.lineTo(0, -10); g.lineTo(18, 9); g.stroke(); } }); cell('slash', g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 8, 30, Math.PI * 1.08, Math.PI * 1.92); g.quadraticCurveTo(0, -30, -28, -2); g.fill(); });
  cell('blob', rad([[0, .75], [.5, .5], [1, 0]])); cell('heart', g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 22); g.bezierCurveTo(-34, -2, -18, -28, 0, -10); g.bezierCurveTo(18, -28, 34, -2, 0, 22); g.fill(); });
  cell('frame', g => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-31, -31, 62, 62, 14); g.fill(); }); cell('bang', g => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, r = i % 2 ? 17 : 30 - (i % 4) * 2; g.lineTo(Math.sin(a) * r, Math.cos(a) * r); } g.fill(); }); cell('arrowDown', g => { g.fillStyle = '#fff'; g.strokeStyle = 'rgba(60,25,5,.9)'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-10, -26); g.lineTo(10, -26); g.lineTo(10, -2); g.lineTo(25, -2); g.lineTo(0, 27); g.lineTo(-25, -2); g.lineTo(-10, -2); g.closePath(); g.stroke(); g.fill(); });
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 2; return t;
}
class Batch {
  constructor(max, tex, scene, { flat = false, depth = true, order = 6 } = {}) {
    this.max = max; this.n = 0; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.p = A('iP', 3); this.o = A('iO', 4); this.u = A('iU', 3); this.c = A('iC', 4); g.instanceCount = 0; this.g = g;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: depth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: { t: { value: tex } },
      vertexShader: `attribute vec3 iP, iU; attribute vec4 iO, iC; varying vec2 q; varying vec4 c; varying float ad; void main(){ float s = sin(iU.x), k = cos(iU.x); vec2 v = position.xy * iO.zw; v = vec2(v.x*k - v.y*s, v.x*s + v.y*k); q = (vec2(mod(iU.y, 8.), floor(iU.y / 8.)) + vec2(position.x + .5, .5 - position.y) * .97 + .015) / 8.; c = iC; ad = iU.z;
        ${flat ? 'gl_Position = projectionMatrix * viewMatrix * vec4(iP + vec3(v.x, 0., -v.y), 1.);' : 'vec4 mv = viewMatrix * vec4(iP, 1.); mv.xy += iO.xy + v; gl_Position = projectionMatrix * mv;'} }`,
      fragmentShader: 'uniform sampler2D t; varying vec2 q; varying vec4 c; varying float ad; void main(){ vec4 x = texture2D(t, q); float a = x.a * c.a; if (a < .004) discard; gl_FragColor = vec4(x.rgb * c.rgb * c.a * (x.a > 0. ? 1. : 0.), a * (1. - ad)); }' });
    tex.premultiplyAlpha = true; this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = order; scene.add(this.m);
  }
  add(x, y, z, ox, oy, w, h, rot, cell, ad, r, g, b, a) { const i = this.n; if (i >= this.max) return; this.n++; this.p.setXYZ(i, x, y, z); this.o.setXYZW(i, ox, oy, w, h); this.u.setXYZ(i, rot, cell, ad); this.c.setXYZW(i, r, g, b, a); }
  flush() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; if (this.n) for (const a of [this.p, this.o, this.u, this.c]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } this.n = 0; }
}
class Flames {
  constructor(max, scene) {
    this.max = max; this.n = 0; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); this.b = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); this.g = g;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime },
      vertexShader: 'attribute vec4 iA; attribute vec3 iB; varying vec2 q; varying vec3 b; void main(){ q = vec2(position.x * 2., position.y); b = iB; vec4 mv = viewMatrix * vec4(iA.xyz, 1.); mv.xy += position.xy * vec2(iA.w * .9, iA.w * 1.25) - vec2(0., iA.w * .12); mv.z += iA.w * .25; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float uTime; varying vec2 q; varying vec3 b; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ float t = uTime * 1.6 + b.x * 17.; vec2 p = q; float y = p.y; float w = n(vec2(p.x * 1.7 + b.x * 9., y * 2.2 - t * 1.5)) * .65 + n(vec2(p.x * 3.8, y * 4.4 - t * 2.6)) * .35; p.x += (w - .5) * .7 * y; float wd = mix(.62, .95, smoothstep(0., .28, y)) * (1. - y * y * .75); float sh = 1. - abs(p.x) / wd; float f = sh * .9 - y * .5 + (w - .42) * 1.15 * (.35 + y); f *= smoothstep(-.02, .12, y) * smoothstep(1., .72, y);
          float a = smoothstep(.02, .22, f), c = smoothstep(.16, .5, f), d = smoothstep(.42, .85, f); vec3 lo = mix(vec3(1.05, .13, .01), vec3(.05, .4, .45), b.y), mi = mix(vec3(1.75, .52, .045), vec3(.25, 1.4, 1.3), b.y), hi = mix(vec3(2.1, 1.35, .42), vec3(1.2, 2.3, 2.2), b.y); vec3 col = mix(lo, mi, c); col = mix(col, hi, d); a *= b.z; gl_FragColor = vec4(col * a, a * .75); }` });
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 4; scene.add(this.m);
  }
  add(x, y, z, s, ph = 0, cold = 0, al = 1) { const i = this.n; if (i >= this.max) return; this.n++; this.a.setXYZW(i, x, y, z, s); this.b.setXYZ(i, ph, cold, al); }
  flush() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; this.a.needsUpdate = this.b.needsUpdate = true; this.n = 0; }
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
class Items { // örneklenmiş küçük nesneler (kütük, taş, altın, ok, gülle)
  constructor(pack, name, max, scene, base) { this.m = pack.inst(name, Array.from({ length: max }, () => new THREE.Matrix4()), pack.itemMat ||= pack.makeMat({ key: 'item', snow: false }), true); this.m.count = 0; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.max = max; this.n = 0; this.base = base; scene.add(this.m); }
  add(x, y, z, rx, ry, rz, s) { if (this.n >= this.max) return; this.m.setMatrixAt(this.n++, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.setScalar(s * this.base))); }
  flush() { this.m.count = this.n; this.m.visible = this.n > 0; if (this.n) this.m.instanceMatrix.needsUpdate = true; this.n = 0; }
}
const rnd = (a, b) => a + Math.random() * (b - a);
export class FX {
  constructor(eng, pack) {
    this.e = eng; const t = atlas(), s = eng.scene; this.w = new Batch(900, t, s); this.f = new Batch(220, t, s, { flat: true, order: 2 }); this.o = new Batch(700, t, s, { depth: false, order: 9 }); this.fl = new Flames(56, s);
    this.it = { odun: new Items(pack, 'resource_lumber', 90, s, 1.35), tas: new Items(pack, 'resource_stone', 60, s, 1.5), altin: new Items(pack, 'coin', 130, s, 1.05), ok: new Items(pack, 'arrow', 110, s, 1), gulle: new Items(pack, 'projectile_catapult', 12, s, 3), kemik: new Items(pack, 'bone_A', 60, s, .9) };
    this.ci = CI; this.ps = []; this.ts = []; this.fly = []; this.lights = []; this.k = 1; this.debris = [];
  }
  // tek parçacık
  p(o) { if (this.ps.length > 700) return; o.t = 0; o.g ??= 0; o.dr ??= 0; this.ps.push(o); }
  burst(x, y, z, n, o) { n = Math.max(1, Math.round(n * this.k)); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, sp = rnd(o.sp * .4, o.sp); this.p({ x: x + rnd(-.1, .1) * (o.spread || 1), y: y + rnd(-.1, .1), z: z + rnd(-.1, .1) * (o.spread || 1), vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: rnd(o.up * .4, o.up), l: rnd(o.l * .6, o.l), s0: o.s0 * rnd(.7, 1.3), s1: o.s1 ?? 0, c: o.cell, ad: o.ad || 0, col: Array.isArray(o.col[0]) ? o.col[Math.random() * o.col.length | 0] : o.col, a: o.a ?? 1, g: o.g ?? 0, dr: o.dr ?? 1, r: Math.random() * 6, vr: rnd(-4, 4) * (o.spin ?? 1), bounce: o.bounce }); } }
  light(x, z, r, c, l) { this.lights.push({ x, z, r, c, l, t: 0 }); }
  dust(x, z, n = 6, c = [.8, .75, .68]) { this.burst(x, .2, z, n, { sp: 2.4, up: 1.4, l: .7, s0: .5, s1: 1.3, cell: 'puff', col: c, a: .5, dr: 3 }); }
  hit(x, y, z, crit) { this.burst(x, y, z, crit ? 8 : 4, { sp: 5, up: 3, l: .28, s0: .35, cell: 'spark', ad: 1, col: crit ? [2.6, 1.2, .3] : [2, 1.7, 1.1] }); this.burst(x, y, z, 3, { sp: 3.4, up: 4, l: .6, s0: .22, s1: .1, cell: 'chip', col: [.93, .9, .8], g: 14, spin: 3 }); }
  text(x, y, z, str, col, big = 1) { if (this.ts.length > 44) this.ts.shift().t = 9; const q = { x: x + rnd(-.25, .25), y, z, s: '' + str, col, big, t: 0, vx: rnd(-.5, .5) }; this.ts.push(q); return q; }
  ring(x, z, r0, r1, l, col, w = 1) { this.p({ x, y: .09, z, vx: 0, vy: 0, vz: 0, l, s0: r0 * 2, s1: r1 * 2, c: 'ringSoft', ad: 1, col, a: w, r: 0, vr: 0, flat: 1 }); }
  // kaynak uçuşu: from -> hedef fonksiyonu
  send(kind, fx, fy, fz, to, cb, dur = .5, h = 2.2, delay = 0) { this.fly.push({ kind, fx, fy, fz, to, cb, t: -delay, dur, h, r: Math.random() * 6 }); }
  bones(x, z, n = 4) { if (this.debris.length > 50) return; for (let i = 0; i < n; i++) this.debris.push({ x, y: .8, z, vx: rnd(-3, 3), vy: rnd(3, 6), vz: rnd(-3, 3), r: Math.random() * 6, vr: rnd(-9, 9), t: 0 }); }
  update(dt) {
    const w = this.w, f = this.f, o = this.o;
    for (let i = this.ps.length - 1; i >= 0; i--) {
      const q = this.ps[i]; q.t += dt; if (q.t >= q.l) { this.ps[i] = this.ps[this.ps.length - 1]; this.ps.pop(); continue; } const k = q.t / q.l; if (q.t < 0) continue;
      q.vy -= q.g * dt; if (q.dr) { const d = Math.max(0, 1 - q.dr * dt); q.vx *= d; q.vz *= d; if (!q.g) q.vy *= d; } q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += q.vr * dt; if (q.g && q.y < .08) { q.y = .08; q.vy *= -.35; q.vx *= .6; q.vz *= .6; }
      const s = q.s0 + (q.s1 - q.s0) * (q.flat ? 1 - (1 - k) ** 3 : k), a = q.a * (k > .6 ? (1 - k) / .4 : 1); (q.flat ? f : w).add(q.x, q.y, q.z, 0, 0, s, q.sy ? s * q.sy : s, q.r, CI[q.c], q.ad, q.col[0], q.col[1], q.col[2], a);
    }
    for (let i = this.ts.length - 1; i >= 0; i--) {
      const q = this.ts[i]; q.t += dt; if (q.t > .85) { this.ts.splice(i, 1); continue; } const k = q.t / .85, pop = q.t < .1 ? .5 + q.t * 7 : 1.2 - Math.min(.2, (q.t - .1) * 1.4), s = .72 * q.big * pop, a = k > .65 ? (1 - k) / .35 : 1, W = s * .56, y = q.y + 1.5 * (1 - (1 - k) ** 2); let x = -W * (q.s.length - 1) / 2 + q.vx * q.t; for (const ch of q.s) { if (CI[ch] !== undefined) o.add(q.x, y, q.z, x, 0, s, s, 0, CI[ch], 0, q.col[0], q.col[1], q.col[2], a); x += W; }
    }
    for (let i = this.fly.length - 1; i >= 0; i--) {
      const q = this.fly[i]; q.t += dt; if (q.t < 0) continue; const k = Math.min(1, q.t / q.dur), t = q.to(), e = k * k * (3 - 2 * k); if (k >= 1) { this.fly.splice(i, 1); q.cb?.(); continue; }
      this.it[q.kind].add(q.fx + (t[0] - q.fx) * e, q.fy + (t[1] - q.fy) * e + Math.sin(k * Math.PI) * q.h, q.fz + (t[2] - q.fz) * e, k * 5, q.r + k * 6, 0, q.kind === 'altin' ? .9 : .8);
    }
    for (let i = this.debris.length - 1; i >= 0; i--) { const q = this.debris[i]; q.t += dt; if (q.t > 1.6) { this.debris.splice(i, 1); continue; } q.vy -= 16 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .1) { q.y = .1; q.vy *= -.4; q.vx *= .6; q.vz *= .6; q.vr *= .5; } q.r += q.vr * dt; this.it.kemik.add(q.x, q.y, q.z, q.r, q.r * .7, 0, q.t > 1.2 ? (1.6 - q.t) * 2.5 : 1); }
    for (let i = this.lights.length - 1; i >= 0; i--) { const q = this.lights[i]; q.t += dt; if (q.t > q.l) { this.lights.splice(i, 1); continue; } const k = 1 - q.t / q.l; this.e.light.add(q.x, q.z, q.r, q.c[0] * k, q.c[1] * k, q.c[2] * k); }
  }
  // sade: sahnelerde dünyadaki çubuklar ve oklar gizlenir
  bar(x, y, z, w, k, col, h = .17) { if (this.sade) return; const o = this.o; o.add(x, y, z, 0, 0, w + .1, h + .1, 0, CI.box, 0, .06, .05, .07, .85); o.add(x, y, z, 0, 0, w, h, 0, CI.box, 0, .28, .1, .12, .9); if (k > 0) { o.add(x, y, z, -w * (1 - k) / 2, 0, w * k, h, 0, CI.box, 0, col[0], col[1], col[2], 1); o.add(x, y, z, -w * (1 - k) / 2, h * .22, w * k, h * .3, 0, CI.box, 1, .3, .3, .3, .8); } }
  flat(cell, x, z, w, h, rot, col, a, ad = 0, y = .06) { this.f.add(x, y, z, 0, 0, w, h, rot, CI[cell], ad, col[0], col[1], col[2], a); }
  spr(cell, x, y, z, s, col, a, ad = 1, rot = 0, sy = 1) { this.w.add(x, y, z, 0, 0, s, s * sy, rot, CI[cell], ad, col[0], col[1], col[2], a); }
  top(cell, x, y, z, s, col, a, ad = 0, rot = 0, oy = 0) { if (this.sade) return; this.o.add(x, y, z, 0, oy, s, s, rot, CI[cell], ad, col[0], col[1], col[2], a); }
  flame(x, y, z, s, ph, cold, al) { this.fl.add(x, y, z, s, ph, cold, al); }
  flush() { this.w.flush(); this.f.flush(); this.o.flush(); this.fl.flush(); for (const k in this.it) this.it[k].flush(); }
}
