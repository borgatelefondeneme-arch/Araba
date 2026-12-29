// Görüntü motoru: kar/bahar geçişi, ışık haritası, kalabalık (GPU kemik) çizimi, son işlem
import * as THREE from '../vendor/three.min.js';
import { GOR } from './diyar.js';
export { THREE };

export const U = {
  uTime: { value: 0 }, uWarm: { value: new THREE.Vector3(0, 0, -6) }, uWarm2: { value: new THREE.Vector3(0, 0, -99) }, uSnow: { value: 1 }, uNight: { value: 0 },
  uLight: { value: null }, uLightArea: { value: new THREE.Vector4(0, 0, 1 / 64, 1.6) }, uGlow: { value: new THREE.Color(...GOR.glow) }, uWin: { value: 0 },
};
const COMMON = /* glsl */`
uniform float uTime, uSnow, uNight, uWin; uniform vec3 uWarm, uWarm2, uGlow; uniform sampler2D uLight; uniform vec4 uLightArea;
varying vec3 vWP; varying float vUp;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float snowAt(vec2 p){ return uSnow * smoothstep(-1.3, 1.3, min(distance(p, uWarm.xy) - uWarm.z, distance(p, uWarm2.xy) - uWarm2.z) + (vn(p * .5) - .5) * 3.4); }
vec3 lightAt(vec3 w){ vec2 q = (w.xz - uLightArea.xy) * uLightArea.z + .5; vec2 e = smoothstep(vec2(0.), vec2(.06), q) * smoothstep(vec2(0.), vec2(.06), 1. - q); return texture2D(uLight, q).rgb * uLightArea.w * e.x * e.y * exp(-max(0., w.y - 1.2) * .2); }
`;
const bind = (s, extra) => { for (const k in U) s.uniforms[k] = U[k]; if (extra) Object.assign(s.uniforms, extra); };

// Standart malzemeyi kar + ışık haritası + isteğe bağlı salınım/büyüme/solma ile donat
export function patch(mat, o = {}) {
  const fade = { value: 1 }; mat.userData.fade = fade;
  mat.onBeforeCompile = (s) => {
    bind(s, { uFade: fade, ...(o.uniforms || {}) });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + COMMON + (o.vHead || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vBody || '') + (o.sway ? `
        { vec4 b4 = vec4(0.,0.,0.,1.);
          #ifdef USE_INSTANCING
          b4 = instanceMatrix * b4;
          #endif
          b4 = modelMatrix * b4; float sw = sin(uTime * 1.7 + b4.x * .9 + b4.z * .7) * .5 + sin(uTime * 3.1 + b4.x * 2.) * .25;
          transformed.x += sw * ${o.sway.toFixed(3)} * max(0., position.y); ${o.grow ? 'float gk = 1. - snowAt(b4.xz); transformed *= smoothstep(.35, 1., gk) * (1. + .25 * sin(min(1., gk) * 3.14159));' : ''} }` : ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w4 = vec4(transformed, 1.); vec3 wn = objectNormal;
          #ifdef USE_INSTANCING
          w4 = instanceMatrix * w4; wn = mat3(instanceMatrix) * wn;
          #endif
          w4 = modelMatrix * w4; vWP = w4.xyz; vUp = normalize(mat3(modelMatrix) * wn).y; }`);
    if (o.upN) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFade;\n' + COMMON + (o.fHead || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + `
        if (uFade < 1.) { vec2 fc = mod(gl_FragCoord.xy, 4.); float by = fract((fc.x + fc.y * 2.) * .3125 + floor(fc.y * .5) * .125 + .03); if (by > uFade) discard; }
        ` + (o.fColor || '') + (o.snow === false ? '' : `
        { float sk = snowAt(vWP.xz) * smoothstep(${(o.snowLo ?? .3).toFixed(2)}, ${(o.snowHi ?? .62).toFixed(2)}, vUp + (vn(vWP.xz * 4.) - .5) * .35); ${o.kurut ? `{ float kq = snowAt(vWP.xz), kl = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${o.kurut.slice(0, 3).join(',')}) * (.35 + kl * 1.6), kq * ${o.kurut[3]}); }` : ''} diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${GOR.nesne.join(',')}), sk * .96); }`))
      .replace('#include <opaque_fragment>', `outgoingLight *= 1. - .2 * smoothstep(.45, .72, vn(vWP.xz * .055 + vec2(uTime * .035, uTime * .012))) * (1. - uNight); outgoingLight += diffuseColor.rgb * lightAt(vWP);\n` + (o.fLight || '') + '\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => (o.key || '') + [o.sway, o.grow, o.snow, o.snowLo].join();
  return mat;
}

// ---- Kemik dokulu kalabalık ----
const SKIN_HEAD = (upper) => /* glsl */`
attribute vec4 aJi, aJw; attribute vec4 aAnim; uniform highp sampler2D uBones;
void boneRows(out vec4 ra, out vec4 rb, out vec4 rc){
  ra = vec4(0.); rb = vec4(0.); rc = vec4(0.);
  for (int k = 0; k < 4; k++) { float w = aJw[k]; if (w <= 0.) continue; int x = int(aJi[k] + .5) * 3; int y = int((aJi[k] > ${(upper - .5).toFixed(1)} ? aAnim.y : aAnim.x) + .5);
    vec4 a = texelFetch(uBones, ivec2(x, y), 0), b = texelFetch(uBones, ivec2(x+1, y), 0), c = texelFetch(uBones, ivec2(x+2, y), 0);
    if (aAnim.w > 0.) { int z = int(aAnim.z + .5); a = mix(a, texelFetch(uBones, ivec2(x, z), 0), aAnim.w); b = mix(b, texelFetch(uBones, ivec2(x+1, z), 0), aAnim.w); c = mix(c, texelFetch(uBones, ivec2(x+2, z), 0), aAnim.w); }
    ra += a * w; rb += b * w; rc += c * w; } }
`;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export class Crowd {
  constructor(geo, map, bones, upper, max, scene, glow = 'uGlow', kenar = 1) {
    this.max = max; this.n = 0;
    const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    this.anim = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aAnim', this.anim); g.setAttribute('aTint', this.tint);
    const uB = { uBones: { value: bones } };
    const head = SKIN_HEAD(upper), body = 'vec4 tp = vec4(transformed, 1.); transformed = vec3(dot(ra, tp), dot(rb, tp), dot(rc, tp));';
    const mat = patch(new THREE.MeshStandardMaterial({ map, roughness: .62, metalness: 0, side: THREE.DoubleSide }), {
      key: 'crowd' + upper + glow + kenar, uniforms: uB, snow: false, vHead: head + 'attribute vec4 aTint; attribute float aGlow; varying vec4 vTint; varying float vGlow;', vBody: body + 'vTint = aTint; vGlow = aGlow;', fHead: 'varying vec4 vTint; varying float vGlow;',
      fLight: '{ float tl = dot(outgoingLight, vec3(.35, .5, .15)); outgoingLight = vTint.a < 0. ? mix(outgoingLight, (tl * 1.15 + .025) * vTint.rgb * 1.75, -vTint.a) : mix(outgoingLight, vTint.rgb, vTint.a); } outgoingLight += vGlow * ' + glow + '; { float rim = pow(1. - max(0., dot(normal, normalize(vViewPosition))), 3.); outgoingLight += rim * mix(vec3(.10,.09,.07), vec3(.05,.16,.22), uNight) * ' + kenar.toFixed(1) + ' * (.4 + diffuseColor.rgb); }',
    });
    const obc = mat.onBeforeCompile;
    mat.onBeforeCompile = (s) => { obc(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec4 ra, rb, rc; boneRows(ra, rb, rc);\n#include <beginnormal_vertex>\nobjectNormal = vec3(dot(ra.xyz, objectNormal), dot(rb.xyz, objectNormal), dot(rc.xyz, objectNormal));'); };
    this.mesh = new THREE.InstancedMesh(g, mat, max); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    dm.onBeforeCompile = (s) => { Object.assign(s.uniforms, uB); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + head).replace('#include <begin_vertex>', 'vec4 ra, rb, rc; boneRows(ra, rb, rc);\n#include <begin_vertex>\n' + body); };
    dm.customProgramCacheKey = () => 'crowdDepth' + upper;
    this.mesh.customDepthMaterial = dm; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh);
  }
  begin() { this.n = 0; }
  put(x, y, z, ry, sc, a, r, g, b, k, tilt = 0) {
    const i = this.n; if (i >= this.max) return; this.n++;
    if (tilt) { Q.setFromEuler(E3.set(tilt, ry, 0)); } else Q.setFromAxisAngle(UP, ry);
    this.mesh.setMatrixAt(i, M4.compose(V.set(x, y, z), Q, S.set(sc, sc, sc)));
    this.anim.setXYZW(i, a.lo, a.up, a.pv, a.bl); this.tint.setXYZW(i, r, g, b, k);
  }
  end() { const m = this.mesh; m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = this.anim.needsUpdate = this.tint.needsUpdate = true; } }
}
const E3 = new THREE.Euler(0, 0, 0, 'YXZ');

// İki iskelet takımının ortak olmayan klipleri: yoksa en yakını oynar
const BENZER = { Idle_Combat: 'Idle', Walking_D_Skeletons: 'Walking_A', Skeletons_Awaken_Floor: 'Lie_StandUp', Death_C_Skeletons: 'Death_A', Sit_Floor_Down: 'PickUp', Spawn_Ground_Skeletons: 'Lie_StandUp', Spellcast_Summon: 'Spellcast_Raise', Block: '1H_Melee_Attack_Slice_Diagonal', '2H_Melee_Attack_Slice': '2H_Melee_Attack_Chop', Taunt: 'Cheer', Taunt_Longer: 'Cheer', Cheer: 'Taunt', Interact: '1H_Melee_Attack_Chop' };
// Animasyon oynatıcı (alt ve üst gövde ayrı klip çalabilir)
export class Anim {
  constructor(set) { this.set = set; this.clip = null; this.t = 0; this.sp = 1; this.over = null; this.ot = 0; this.osp = 1; this.full = false; this.lo = this.up = this.pv = 0; this.bl = 0; }
  klip(n) { return this.set.clips[n] ? n : BENZER[n] && this.set.clips[BENZER[n]] ? BENZER[n] : 'Idle'; }
  play(name, sp = 1, force) { name = this.klip(name); if (this.clip === name && !force) { this.sp = sp; return; } this.cut(); this.clip = name; this.t = this.set.clips[name][2] ? Math.random() * .3 : 0; this.sp = sp; }
  // tek seferlik eylem; full=false iken yalnızca üst gövde
  once(name, sp = 1, full = false) { name = this.klip(name); this.cut(); this.over = name; this.ot = 0; this.osp = sp; this.full = full; }
  stop() { if (this.over) { this.cut(); this.over = null; } }
  cut() { this.pv = this.up; this.bl = 1; }
  get done() { return !this.over; }
  frac() { const c = this.set.clips[this.over]; return c ? Math.min(1, this.ot * 30 / c[1]) : 1; }
  update(dt) {
    this.bl = Math.max(0, this.bl - dt * 8); this.t += dt * this.sp;
    const c = this.set.clips[this.clip]; let f = this.t * 30; f = c[2] ? f % c[1] : Math.min(f, c[1] - 1); this.lo = this.up = c[0] + Math.floor(f);
    if (this.over) { this.ot += dt * this.osp; const o = this.set.clips[this.over], g = this.ot * 30; if (g >= o[1] - 1) { if (this.hold) { this.up = o[0] + o[1] - 1; if (this.full) this.lo = this.up; } else { this.cut(); this.over = null; } } else { this.up = o[0] + Math.floor(g); if (this.full) this.lo = this.up; } }
  }
}

// ---- Model paketi ----
export class Pack {
  constructor(bin, json, worldTex, charTex) {
    this.bin = bin; this.j = json; this.cache = {};
    for (const t of [worldTex, charTex]) { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; }
    this.worldTex = worldTex; this.charTex = charTex;
    this.mat = this.makeMat();
    this.anims = {};
    for (const k in json.a) {
      const a = json.a[k], w = json.bones.length * 3, t = new THREE.DataTexture(new Uint16Array(bin, a.at, a.len), w, a.frames, THREE.RGBAFormat, THREE.HalfFloatType);
      t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; this.anims[k] = { tex: t, clips: a.clips };
    }
  }
  // Dünya malzemesi: gece pencereler ışıldar (atlasın koyu hücresi)
  makeMat(o = {}) {
    return patch(new THREE.MeshStandardMaterial({ map: this.worldTex, roughness: .78, metalness: 0 }), {
      key: 'world' + (o.key || ''), ...o, fLight: 'if (uWin > 0. && vMapUv.x < .0625 && vMapUv.y < .125) { float fl = .8 + .2 * sin(uTime * 3. + vWP.x * 5. + vWP.z * 3.); outgoingLight += vec3(1.9, .85, .22) * uWin * fl; }' + (o.isi || ''),
    });
  }
  raw(d) {
    const g = new THREE.BufferGeometry(), src = new Uint16Array(this.bin, d.pos, d.n * 4), p = new Float32Array(d.n * 3), k = d.sc / 65535;
    for (let i = 0; i < d.n; i++) { p[i * 3] = d.mn[0] + src[i * 4] * k; p[i * 3 + 1] = d.mn[1] + src[i * 4 + 1] * k; p[i * 3 + 2] = d.mn[2] + src[i * 4 + 2] * k; }
    const ns = new Int8Array(this.bin, d.nor, d.n * 4), nb = new THREE.InterleavedBuffer(ns, 4);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(nb, 3, 0, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(this.bin, d.uv, d.n * 2), 2, true));
    if (d.ji !== undefined) { g.setAttribute('aJi', new THREE.BufferAttribute(new Uint8Array(this.bin, d.ji, d.n * 4), 4)); g.setAttribute('aJw', new THREE.BufferAttribute(new Uint8Array(this.bin, d.jw, d.n * 4), 4, true)); g.setAttribute('aGlow', new THREE.InterleavedBufferAttribute(nb, 1, 3, true)); }
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(this.bin, d.idx, d.ic), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  geo(name, center) {
    const k = name + (center ? '|c' : ''); if (this.cache[k]) return this.cache[k];
    if (!this.j.s[name]) throw new Error('model yok: ' + name);
    const g = this.raw(this.j.s[name]); if (center) { const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, 0, -(b.min.z + b.max.z) / 2); g.computeBoundingBox(); g.computeBoundingSphere(); } return this.cache[k] = g;
  }
  mesh(name, sc = 1, mat = this.mat, center) {
    const m = new THREE.Mesh(this.geo(name, center), mat); m.scale.setScalar(sc); m.castShadow = m.receiveShadow = true;
    const parts = this.j.s[name].parts; if (parts) { m.parts = []; for (const p of parts) { const q = new THREE.Mesh(this.cache[name + p.name] ||= this.raw(p), mat); q.position.fromArray(p.at); q.quaternion.fromArray(p.q); q.castShadow = true; q.name = p.name; m.add(q); m.parts.push(q); } }
    return m;
  }
  crowd(id, max, scene, glow, { giysi, kenar } = {}) { const d = this.j.c[id], a = this.anims[d.rig], g = this.raw(d); giysi?.(g, this.j.bones); const c = new Crowd(g, this.charTex, a.tex, this.j.upper, max, scene, glow, kenar); c.set = a; return c; }
  inst(name, mats, mat = this.mat, center, shadow = true) { const m = new THREE.InstancedMesh(this.geo(name, center), mat, mats.length); mats.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; return m; }
}

// ---- Işık haritası: sınırsız sayıda renkli nokta ışık, tek doku okuması ----
class LightMap {
  constructor(max = 72) {
    this.max = max; this.rt = new THREE.WebGLRenderTarget(192, 192, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
    this.cam = new THREE.OrthographicCamera(-.5, .5, .5, -.5, 0, 2); this.scene = new THREE.Scene();
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage); this.c = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iA', this.a); g.setAttribute('iC', this.c); this.g = g; g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 iA, iC; varying vec2 q; varying vec3 c; void main(){ q = position.xy; c = iC; gl_Position = vec4((iA.xy + position.xy * iA.z) * 2., 0., 1.); }',
      fragmentShader: 'varying vec2 q; varying vec3 c; void main(){ float d = clamp(1. - length(q), 0., 1.); gl_FragColor = vec4(c * d * d * (1.6 - .6 * d), 1.); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.scene.add(this.mesh); this.n = 0; this.size = 60; this.cx = this.cz = 0; U.uLight.value = this.rt.texture;
  }
  begin(cx, cz) { this.n = 0; this.cx = cx; this.cz = cz; U.uLightArea.value.set(cx, cz, 1 / this.size, 1.5); }
  add(x, z, r, cr, cg, cb) {
    if (this.n >= this.max) return; const h = this.size / 2 + r; if (Math.abs(x - this.cx) > h || Math.abs(z - this.cz) > h) return;
    const i = this.n++; this.a.setXYZ(i, (x - this.cx) / this.size, (z - this.cz) / this.size, r / this.size); this.c.setXYZ(i, cr, cg, cb);
  }
  render(r) { this.g.instanceCount = this.n; this.a.needsUpdate = this.c.needsUpdate = true; r.setRenderTarget(this.rt); r.setClearColor(0, 1); r.clear(); if (this.n) r.render(this.scene, this.cam); r.setRenderTarget(null); }
}

// ---- Son işlem: parıltı, ton eşleme, renk düzeni ----
const FSV = 'varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
class Post {
  constructor() {
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    const M = (f, u) => new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: 'varying vec2 v;\n' + f, uniforms: u, depthTest: false, depthWrite: false });
    this.down = M('uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c = texture2D(t, v + px*vec2(-1,-1)).rgb + texture2D(t, v + px*vec2(1,-1)).rgb + texture2D(t, v + px*vec2(-1,1)).rgb + texture2D(t, v + px*vec2(1,1)).rgb; c *= .25; c = min(c, vec3(12.)); float l = max(c.r, max(c.g, c.b)); if (th > 0.) c *= smoothstep(th, th + .7, l); gl_FragColor = vec4(c, 1.); }', { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.blur = M('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, v).rgb * .2270; c += (texture2D(t, v + d*1.3846).rgb + texture2D(t, v - d*1.3846).rgb) * .3162; c += (texture2D(t, v + d*3.2308).rgb + texture2D(t, v - d*3.2308).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.comp = M(`uniform sampler2D t, b0, b1, b2; uniform float bloom, expo, night, vig, hurt, sat; uniform vec3 fadeC; uniform float fade;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
      void main(){ vec3 c = texture2D(t, v).rgb; c += (texture2D(b0, v).rgb * .5 + texture2D(b1, v).rgb * .6 + texture2D(b2, v).rgb * .7) * bloom; c *= expo;
        vec2 q = v - .5; float vg = dot(q, q); c *= 1. - vg * vig; c = aces(c * .82);
        float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat); c = mix(c, c * vec3(.90, 1.02, 1.12) + vec3(0., .006, .018) * (1. - l), night);
        c = mix(c, vec3(.75,.05,.03), hurt * smoothstep(.12, .5, vg)); c = mix(c, fadeC, fade);
        c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1./2.4)) - .055, step(.0031308, c)); gl_FragColor = vec4(c, 1.); }`,
      { t: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, bloom: { value: .8 }, expo: { value: 1 }, night: { value: 0 }, vig: { value: .75 }, hurt: { value: 0 }, sat: { value: 1.12 }, fadeC: { value: new THREE.Color(0, 0, 0) }, fade: { value: 0 } });
  }
  size(w, h, samples) {
    this.free(); const o = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false };
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, generateMipmaps: false }); this.m = [];
    for (let i = 0; i < 3; i++) { const k = 4 << i, a = Math.max(2, w / k | 0), b = Math.max(2, h / k | 0); this.m.push([new THREE.WebGLRenderTarget(a, b, o), new THREE.WebGLRenderTarget(a, b, o)]); }
  }
  free() { this.main?.dispose(); this.m?.flat().forEach(x => x.dispose()); }
  pass(r, mat, to) { this.q.material = mat; r.setRenderTarget(to); r.render(this.s, this.cam); }
  run(r) {
    let src = this.main;
    this.m.forEach(([a, b], i) => {
      this.down.uniforms.t.value = src.texture; this.down.uniforms.px.value.set((i ? .5 : 1) / src.width, (i ? .5 : 1) / src.height); this.down.uniforms.th.value = i ? 0 : .95; this.pass(r, this.down, a);
      this.blur.uniforms.t.value = a.texture; this.blur.uniforms.d.value.set(1 / a.width, 0); this.pass(r, this.blur, b);
      this.blur.uniforms.t.value = b.texture; this.blur.uniforms.d.value.set(0, 1 / a.height); this.pass(r, this.blur, a); src = a;
    });
    const u = this.comp.uniforms; u.t.value = this.main.texture; u.b0.value = this.m[0][0].texture; u.b1.value = this.m[1][0].texture; u.b2.value = this.m[2][0].texture; this.pass(r, this.comp, null);
  }
}

export const QUALITY = { yuksek: { dpr: 2, msaa: 4, post: true, shadow: 2048, fx: 1 }, orta: { dpr: 1.5, msaa: 2, post: true, shadow: 1024, fx: .7 }, dusuk: { dpr: 1.15, msaa: 0, post: false, shadow: 1024, fx: .45 } };
export class Engine {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false; r.autoClear = true;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog(0x9fb8c8, 42, 92); this.scene.background = new THREE.Color(0x9fb8c8);
    this.cam = new THREE.PerspectiveCamera(30, 1, 4, 170); this.hemi = new THREE.HemisphereLight(0xffffff, 0x8899aa, 1); this.sun = new THREE.DirectionalLight(0xffffff, 2);
    const s = this.sun.shadow; s.bias = -.0006; s.normalBias = .035; s.camera.near = 5; s.camera.far = 110; this.sun.castShadow = true; this.scene.add(this.hemi, this.sun, this.sun.target);
    this.light = new LightMap(); this.post = new Post(); this.target = new THREE.Vector3(); this.shake = 0; this.dist = 40; this.pitch = 52 * Math.PI / 180; this.zoom = 1; this.setQuality('yuksek');
  }
  setQuality(n) {
    this.qname = n; const q = this.q = QUALITY[n], s = this.sun.shadow; s.mapSize.set(q.shadow, q.shadow); s.map?.dispose(); s.map = null; this.resize();
  }
  resize(w = innerWidth, h = innerHeight) {
    this.w = w; this.h = h; const q = this.q; this.dpr = Math.min(q.dpr, devicePixelRatio || 1) * (this.scale || 1); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h;
    // dikey ekranda yatay görüş sabit kalır
    const asp = w / h; this.cam.fov = asp < .75 ? 31 : asp < 1.2 ? 29 : 27; this.base = asp < .75 ? 41 * Math.min(1.25, Math.pow(.5 / asp, .55)) : asp < 1.2 ? 38 : 36; this.cam.updateProjectionMatrix();
    if (q.post) this.post.size(Math.round(w * this.dpr), Math.round(h * this.dpr), q.msaa); else this.post.free();
    this.r.toneMapping = q.post ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  }
  aim(dt) {
    const t = this.target, d = this.base * this.zoom, c = this.cam, sh = this.shake; const fz = Math.max(1, this.zoom / 1.12), si = this.sisS = (this.sisS || 1) + ((this.sis || 1) - (this.sisS || 1)) * Math.min(1, dt); this.scene.fog.near = 42 * fz * (si < 1 ? si * si : 1); this.scene.fog.far = 92 * fz * si; this.shake = Math.max(0, sh - dt * 2.2 * (1 + sh));
    const ox = (Math.random() - .5) * sh * .7, oz = (Math.random() - .5) * sh * .7;
    c.position.set(t.x + ox + (this.yaw || 0) * d, t.y + Math.sin(this.pitch) * d, t.z + oz + Math.cos(this.pitch) * d); c.lookAt(t.x + ox, t.y, t.z + oz);
    const s = this.sun, k = this.sunDir || V.set(-.5, .8, .35), st = 1.0; const ex = Math.max(17, this.base * this.zoom * .5 * Math.max(.75, c.aspect)), sx = Math.round(t.x / st) * st, sz = Math.round((t.z - 3) / st) * st;
    s.target.position.set(sx, 0, sz); s.position.set(sx + k.x * 60, k.y * 60, sz + k.z * 60); const sc = s.shadow.camera; if (sc.right !== ex) { sc.left = -ex; sc.right = ex; sc.top = 26; sc.bottom = -26; sc.updateProjectionMatrix(); }
  }
  render() {
    const r = this.r; r.info.reset(); this.light.render(r);
    if (this.q.post) { r.setRenderTarget(this.post.main); r.render(this.scene, this.cam); this.post.run(r); }
    else { r.toneMappingExposure = this.post.comp.uniforms.expo.value * 1.25; r.setRenderTarget(null); r.render(this.scene, this.cam); }
  }
}
