// Film sahnesi: oyunun gerçek motorunu (race.js, track.js, world.js, showroom.js) dışarıdan yönetir.
// Oyun dosyaları değişmez; kamera, saat, içerik yerleşimi ve son işleme burada yapılır.
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { buildCar, preloadModels, raceModel, spinWheels, loadModel } from '/js/cars.js';
import { applyMods, animateMods } from '/js/mods.js';
import { CARS, LEVELS, defaultCustom } from '/js/data.js';
import { ROAD, makeLabel } from '/js/textures.js';
import { Showroom } from '/js/showroom.js';
import { sfx } from '/js/audio.js';
import { Post as GamePost } from '/js/post.js';
import { GU } from '/js/gfx.js';

const V3 = THREE.Vector3, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
export const ease = {
  io: (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, in: (t) => { t = clamp(t, 0, 1); return t * t; }, in3: (t) => { t = clamp(t, 0, 1); return t * t * t; },
  out: (t) => { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t); }, out3: (t) => { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); },
  lin: (t) => clamp(t, 0, 1), seg: (t, a, b) => clamp((t - a) / (b - a), 0, 1),
};
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const noise = (t, s) => Math.sin(t * 1.7 + s) * 0.5 + Math.sin(t * 3.1 + s * 2.3) * 0.3 + Math.sin(t * 7.3 + s * 4.1) * 0.2;

// ---------- ses olaylarını kaydet (miks sonradan yapılır) ----------
let events = [], filmT = 0;
for (const k of Object.keys(sfx)) sfx[k] = () => { events.push([+filmT.toFixed(4), k]); return true; };

// ---------- son işleme: hareket bulanıklığı + parlama + ton eşleme + renk ----------
const MAXB = 14;
class Post {
  constructor(renderer, W, H) {
    this.r = renderer; this.W = W; this.H = H;
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt0 = new THREE.WebGLRenderTarget(W, H, { ...o, samples: 4 }); this.rt0.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    this.rt1 = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: true });
    this.bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.25, 0.5, 1.0);
    this.prevVP = new THREE.Matrix4(); this.has = false;
    this.mb = new THREE.ShaderMaterial({
      uniforms: { tC: { value: null }, tD: { value: null }, inv: { value: new THREE.Matrix4() }, pvp: { value: new THREE.Matrix4() }, bc: { value: Array.from({ length: MAXB }, () => new THREE.Vector4(0, -99, 0, 0)) }, bh: { value: Array.from({ length: MAXB }, () => new V3()) }, bv: { value: Array.from({ length: MAXB }, () => new V3()) }, nb: { value: 0 }, sh: { value: 1 }, asp: { value: W / H }, seed: { value: 0 }, nf: { value: new THREE.Vector2(0.3, 6000) }, dof: { value: new THREE.Vector4(10, 0, 0, 0) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `
      varying vec2 vUv; uniform sampler2D tC; uniform highp sampler2D tD; uniform highp mat4 inv, pvp; uniform vec4 bc[${MAXB}]; uniform vec3 bh[${MAXB}]; uniform vec3 bv[${MAXB}]; uniform int nb; uniform float sh, asp, seed; uniform vec2 nf; uniform vec4 dof;
      float lin(float d){ float z=d*2.-1.; return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)); }
      float hash(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715)))); }
      void main(){ // 1. geçiş: piksel hızı (xy), araç kimliği (z), uzaklık (w)
        float d=texture2D(tD,vUv).r; highp vec4 w=inv*vec4(vUv*2.-1.,d*2.-1.,1.); w/=w.w; vec3 p=w.xyz; float id=0.;
        for(int i=0;i<${MAXB};i++){ if(i>=nb) break; vec3 q=abs(p-bc[i].xyz); if(all(lessThan(q,bh[i]))){ p-=bv[i]; id=float(i+1); break; } }
        highp vec4 c=pvp*vec4(p,1.); vec2 v=(c.w>0.)?(vUv-(c.xy/c.w*.5+.5))*sh:vec2(0.); float L=length(v*vec2(asp,1.)); if(L>.075) v*=.075/L;
        gl_FragColor=vec4(v,id,min(lin(d),60000.));
      }`, depthTest: false, depthWrite: false });
    this.rtv = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.ga = new THREE.ShaderMaterial({ uniforms: { tC: { value: null }, tV: { value: null }, asp: { value: W / H }, seed: { value: 0 }, dof: { value: new THREE.Vector4(10, 0, 0, 0) } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `
      varying vec2 vUv; uniform sampler2D tC,tV; uniform float asp,seed; uniform vec4 dof; float hash(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715)))); }
      void main(){ vec4 V=texture2D(tV,vUv); vec2 v=V.xy; float L=length(v*vec2(asp,1.)); vec3 col=texture2D(tC,vUv).rgb; float n=hash(gl_FragCoord.xy+seed*5.588);
        if(L>.0008){ vec3 s=col; float ws=1.; for(int i=0;i<11;i++){ float k=(float(i)+n)/11.-.5; vec2 u=vUv+v*k; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) continue; vec4 q=texture2D(tV,u); float same=step(abs(q.z-V.z),.4); float wt=same>.5?((q.w<V.w-6.&&V.z<.5&&q.w<V.w*.6)?0.:1.):((q.w<V.w)?0.:(V.z<.5?1.:0.)); s+=texture2D(tC,u).rgb*wt; ws+=wt; } col=s/ws; }
        if(dof.y>0.){ float coc=clamp(abs(V.w-dof.x)/max(V.w,.1)*dof.y,0.,dof.z); if(V.w<dof.x) coc*=.6; if(coc>.0009){ vec3 s=col; float ws=1.; for(int i=0;i<18;i++){ float a=(float(i)+n)*2.39996, r=sqrt((float(i)+.5)/18.)*coc; vec2 u=vUv+vec2(cos(a)/asp,sin(a))*r; float ds=texture2D(tV,u).w; float c2=clamp(abs(ds-dof.x)/max(ds,.1)*dof.y,0.,dof.z); float wt=(ds>V.w-.4&&c2>r*.35)||c2>r*.7?1.:0.; s+=min(texture2D(tC,u).rgb,vec3(6.))*wt; ws+=wt; } col=s/ws; } }
        gl_FragColor=vec4(col,1.); }`, depthTest: false, depthWrite: false });
    this.out = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, aces: { value: 0 }, ex: { value: 1 }, con: { value: 1.08 }, sat: { value: 1.14 }, tintS: { value: new V3(0.97, 1.0, 1.05) }, tintH: { value: new V3(1.04, 1.01, 0.96) }, vig: { value: 0.32 }, ca: { value: 0 }, flash: { value: new THREE.Vector4(1, 1, 1, 0) }, fade: { value: 1 }, asp: { value: W / H }, seed: { value: 0 }, lift: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `
      varying vec2 vUv; uniform sampler2D t; uniform float aces; uniform float ex,con,sat,vig,ca,fade,asp,seed,lift; uniform vec3 tintS,tintH; uniform vec4 flash;
      vec3 neutral(vec3 c){ const float S=.8-.04, D=.15; float x=min(c.r,min(c.g,c.b)); float o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<S) return c; float d=1.-S; float np=1.-d*d/(p+d-S); c*=np/p; float g=1.-1./(D*(p-np)+1.); return mix(c,vec3(np),g); }
      vec3 acesT(vec3 c){ const mat3 I=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777)); const mat3 O=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602)); c=I*(c/.6); vec3 a=c*(c+.0245786)-.000090537, b=c*(.983729*c+.4329510)+.238081; return clamp(O*(a/b),0.,1.); }
      vec3 srgb(vec3 c){ return mix(pow(max(c,0.),vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308)))); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453); }
      void main(){ vec2 q=vUv-.5; float r2=dot(q*vec2(min(asp,1.6),1.),q*vec2(min(asp,1.6),1.)); vec3 c; vec2 o=q*ca*r2*4.;
        c=vec3(texture2D(t,vUv-o).r,texture2D(t,vUv).g,texture2D(t,vUv+o).b);
        c=srgb(aces>.5?acesT(c*ex):neutral(c*ex)); c=c+lift*(1.-c);
        float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c*=mix(tintS,tintH,smoothstep(.1,.85,l)); c=mix(c,c*c*(3.-2.*c),(con-1.)*2.); 
        c*=1.-vig*smoothstep(.12,.75,r2*1.4); c=mix(c,flash.rgb,flash.a); c*=fade; c+=(h(gl_FragCoord.xy)-.5)/170.; gl_FragColor=vec4(c,1.); }`, depthTest: false, depthWrite: false });
    this.q = new FullScreenQuad(this.mb);
  }
  render(scene, cam, origin, boxes, o) {
    const r = this.r; cam.updateMatrixWorld(); cam.layers.set(0);
    r.setRenderTarget(this.rt0); r.clear(); r.render(scene, cam);
    // konumlar kameraya yakın bir merkeze göre (hassasiyet)
    const mw = cam.matrixWorld.clone(); mw.elements[12] -= origin.x; mw.elements[13] -= origin.y; mw.elements[14] -= origin.z;
    const vp = cam.projectionMatrix.clone().multiply(mw.clone().invert());
    const pv = this.has ? this.prevVP.clone().multiply(new THREE.Matrix4().makeTranslation(origin.x - this.pO.x, origin.y - this.pO.y, origin.z - this.pO.z)) : vp;
    const u = this.mb.uniforms; u.tD.value = this.rt0.depthTexture; u.inv.value.copy(vp).invert(); u.pvp.value.copy(pv); u.sh.value = this.has ? (o.shutter ?? 1) : 0; u.nf.value.set(cam.near, cam.far); u.seed.value = o.frame % 16;
    u.nb.value = Math.min(MAXB, boxes.length); boxes.slice(0, MAXB).forEach((b, i) => { u.bc.value[i].set(b.c.x - origin.x, b.c.y - origin.y, b.c.z - origin.z, 0); u.bh.value[i].copy(b.h); u.bv.value[i].copy(b.v); });
    this.q.material = this.mb; r.setRenderTarget(this.rtv); this.q.render(r);
    const gu = this.ga.uniforms; gu.tC.value = this.rt0.texture; gu.tV.value = this.rtv.texture; gu.seed.value = o.frame % 16; gu.dof.value.set(o.focus ?? 10, o.dof ?? 0, o.dofMax ?? 0.012, 0); this.q.material = this.ga; r.setRenderTarget(this.rt1); this.q.render(r);
    if (o.labels) { const bg = scene.background, ac = r.autoClear; scene.background = null; r.autoClear = false; cam.layers.set(1); r.render(scene, cam); cam.layers.set(0); scene.background = bg; r.autoClear = ac; }
    this.bloom.strength = o.bloom ?? 0.22; this.bloom.threshold = o.bloomT ?? 1.0; this.bloom.radius = o.bloomR ?? 0.5;
    if (this.bloom.strength > 0) this.bloom.render(r, null, this.rt1, 0, false);
    const f = this.out.uniforms; f.t.value = this.rt1.texture; f.aces.value = o.aces ? 1 : 0; f.ex.value = r.toneMappingExposure * (o.exposure ?? 1); f.seed.value = (o.frame * 0.618) % 1;
    f.con.value = o.con ?? 1.1; f.sat.value = o.sat ?? 1.14; f.vig.value = o.vig ?? 0.3; f.ca.value = o.ca ?? 0; f.fade.value = o.fade ?? 1; f.lift.value = o.lift ?? 0;
    if (o.flash) f.flash.value.set(...o.flash); else f.flash.value.w = 0;
    this.q.material = this.out; r.setRenderTarget(null); this.q.render(r);
    this.prevVP.copy(vp); this.pO = origin.clone(); this.has = true;
  }
  dispose() { this.rt0.dispose(); this.rt0.depthTexture.dispose(); this.rt1.dispose(); this.rtv.dispose(); this.ga.dispose(); this.bloom.dispose(); this.mb.dispose(); this.out.dispose(); }
}

// Yarış planları: oyunun kendi Ultra son işlemesi (post.js), film için daha çok örnek ve isteğe bağlı alan derinliği
class FilmPost extends GamePost {
  constructor(r, W, H) {
    super(r); this.W = W; this.H = H; const A = this.mA, F = this.mF;
    A.fragmentShader = A.fragmentShader.replace(/\[ 8 \]/g, `[ ${MAXB} ]`).replace('i < 10', 'i < 20').replace('/ 10. );', '/ 20. );').replace('ao * .62', 'ao * .31'); for (const k of ['bc', 'bh', 'bv']) A.uniforms[k].value = Array.from({ length: MAXB }, () => new V3());
    F.fragmentShader = F.fragmentShader.replace('i < 12', 'i < 24').replace('/ 12. - .5', '/ 24. - .5');
    this.mDof = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, tV: { value: null }, asp: { value: W / H }, d: { value: new THREE.Vector4() } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `
      varying vec2 vUv; uniform sampler2D t,tV; uniform float asp; uniform vec4 d; float h(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      float C(float z){ float c=clamp(abs(z-d.x)/max(z,.1)*d.y,0.,d.z); return z<d.x?c*.7:c; }
      void main(){ float z=texture2D(tV,vUv).w, c0=C(z), n=h(gl_FragCoord.xy); vec3 s=texture2D(t,vUv).rgb; float w=1.; for(int i=0;i<40;i++){ float a=(float(i)+n)*2.39996, r=sqrt((float(i)+.5)/40.)*d.z; vec2 u=vUv+vec2(cos(a)/asp,sin(a))*r; float q=texture2D(tV,u).w, c=C(q); if(q>z) c=min(c,c0*1.3); float k=smoothstep(r-.0012,r+.0004,c); s+=min(texture2D(t,u).rgb,vec3(8.))*k; w+=k; } gl_FragColor=vec4(s/w,1.); }` });
    this.setSize(W, H);
  }
  setSize(w, h) { super.setSize(w, h); const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.rA.dispose(); this.rA = new THREE.WebGLRenderTarget(w, h, { ...o, count: 2, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.rA.textures[1].minFilter = this.rA.textures[1].magFilter = THREE.LinearFilter; this.rS.dispose(); this.rS = new THREE.WebGLRenderTarget(w >> 1, h >> 1, o); this.rD = new THREE.WebGLRenderTarget(w, h, o); }
  pass(m, rt, clear) {
    if (m === this.mA) { const u = m.uniforms, B = this.B || [], cp = this.cp; u.nb.value = Math.min(MAXB, B.length); for (let i = 0; i < u.nb.value; i++) { u.bc.value[i].copy(B[i].c).sub(cp); u.bh.value[i].copy(B[i].h); u.bv.value[i].copy(B[i].v); } }
    if (m === this.mF && this.dof?.y > 0) { const u = this.mDof.uniforms; u.t.value = this.rt.texture; u.tV.value = this.rA.textures[0]; u.d.value.copy(this.dof); super.pass(this.mDof, this.rD); m.uniforms.t.value = this.rD.texture; }
    super.pass(m, rt, clear);
  }
  dispose() { this.rD.dispose(); this.free(); for (const m of [this.mA, this.mD, this.mU, this.mS, this.mF, this.mDof]) m.dispose(); }
}

const LOOK = { garage: { aces: true, bloom: 0.1, bloomT: 1.8, sat: 1.12, con: 1.06, exposure: 1.0, vig: 0.22 } };
// "7" çıkartması: doku dörtte birine sıkışmasın, iki yüzden de görünsün
// kardan adam uçarken yerdeki kar eteği yerde kalır; altı yuvarlak kapanır
function etekSil(o) {
  o.updateWorldMatrix(true, true); const inv = o.matrixWorld.clone().invert(), v = new THREE.Vector3(), ms = []; o.traverse(m => { if (m.isMesh) ms.push(m); });
  for (const m of ms) { const g = m.geometry = m.geometry.clone(), a = g.attributes.position, M = inv.clone().multiply(m.matrixWorld), y = [], r = []; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); y.push(v.y); r.push(Math.hypot(v.x, v.z)); } const ix = g.index ? Array.from(g.index.array) : y.map((_, i) => i), keep = []; for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; if (t.some(q => y[q] < 0.12 && r[q] > 0.46) || t.every(q => y[q] < 0.1)) continue; keep.push(...t); } g.setIndex(keep); }
  const k = new THREE.Mesh(new THREE.SphereGeometry(0.43, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf1eeea, roughness: 0.85 })); k.scale.y = 0.42; k.position.y = 0.155; k.castShadow = true; o.add(k);
}
// Bazı modellerde ön teker direksiyon kırık halde çizilmiş: dönerken yalpalamasın diye gerçek dingil bulunur, teker düz basılır (oyunun dosyası değişmez)
export function dingil(w) {
  const o = w.obj, P = o.parent; if (!P) return null; P.updateWorldMatrix(true, false); o.updateWorldMatrix(false, true); const inv = P.matrixWorld.clone().invert(), M = new THREE.Matrix4(), v = new THREE.Vector3(), pts = [];
  o.traverse(m => { if (!m.isMesh) return; const a = m.geometry.attributes.position, st = Math.max(1, Math.floor(a.count / 1500)); M.multiplyMatrices(inv, m.matrixWorld); for (let i = 0; i < a.count; i += st) pts.push(v.fromBufferAttribute(a, i).applyMatrix4(M).clone()); }); if (pts.length < 20) return null;
  const c = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length); let n = w.axis.clone(), best = 1e9; const gen = (d) => { let lo = 1e9, hi = -1e9; for (const p of pts) { const q = p.dot(d); if (q < lo) lo = q; if (q > hi) hi = q; } return hi - lo; }; // en ince yön = dingil
  for (let step = 0.6; step > 0.004; step *= 0.6) for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, t1 = new THREE.Vector3(0, 1, 0).cross(n).normalize(), t2 = n.clone().cross(t1), d = n.clone().addScaledVector(t1, Math.cos(a) * step).addScaledVector(t2, Math.sin(a) * step).normalize(), g = gen(d); if (g < best) { best = g; n = d; } }
  if (n.dot(w.axis) < 0) n.negate(); return { n, c, deg: THREE.MathUtils.radToDeg(n.angleTo(w.axis)) };
}
function fixAxle(car) { for (const w of car.userData.wheels || []) { const r = dingil(w); if (!r || r.deg < 3 || r.deg > 50) continue; const q = new THREE.Quaternion().setFromUnitVectors(r.n, w.axis), o = w.obj; o.position.sub(r.c).applyQuaternion(q).add(r.c); w.base = q.clone().multiply(w.base); o.quaternion.copy(w.base); } }
function fix7(car) { fixAxle(car); car.traverse(o => { if (o.name === 'decal') o.traverse(m => { if (m.isMesh && m.material.map?.image?.width === 512) { m.material = m.material.clone(); m.material.side = THREE.DoubleSide; const t = m.material.map = m.material.map.clone(); t.repeat.x = 0.25; t.offset.x = 0.375; t.needsUpdate = true; } }); }); }
const LANE = (e) => (e.x !== undefined ? e.x : ROAD.lanes[e.lane ?? 1]);

// ---------- yarış sahnesi ----------
class RaceStage {
  async setup(s, W, H) {
    this.s = s; events = []; filmT = 0;
    Math.random = mulberry(s.rnd ?? 7);
    const G = window.__game, sv = G.save, car = CARS.find(c => c.id === s.car);
    sv.owned[s.car] = true; sv.car = s.car; sv.custom[s.car] = { ...(s.custom || {}) }; sv.upgrades[s.car] = { ...(s.upg || {}) }; sv.steer = 'free';
    const base = LEVELS.find(l => l.region === s.region && l.mode === 'race');
    const level = this.level = { ...base, length: s.finish ? (s.start ?? 400) + s.finish : 20000, speed: s.speed || 34, seed: s.seed ?? base.seed, density: 0, traffic: 0 };
    const needs = ['compact-car', ...(s.ents || []).filter(e => e.ttype).map(e => e.ttype), ...(s.rivals || []).map(r => raceModel(r.key)), ...(s.police ? ['police-car'] : [])];
    await preloadModels([...new Set(needs)]);
    await G.startRace(level, {});
    const r = this.r = G.race, eng = this.eng = r.engine; r.scene.fog.density *= s.fog ?? 1;
    eng.onSlow = null; eng.render = () => {}; if (eng.post) eng.post.level = 2; r.world.reflect = r.world.constructor.prototype.reflect; // çizimi biz yapıyoruz
    for (const a of r.rivals) r.scene.remove(a.car); r.rivals = []; for (const p of r.police) r.scene.remove(p.car); r.police = [];
    const hud = document.getElementById('hud'); document.body.classList.toggle('film-nohud', !s.hud);
    // oyuncu arabası (istenirse tam ayrıntılı model)
    if (s.fullCar) { await loadModel(car.type); r.scene.remove(r.car); const cu = { ...defaultCustom(car), ...(s.custom || {}) }; const c = buildCar(car.type, cu.paint, { finish: cu.finish }); c.userData.halfW ??= r.halfW; applyMods(c, cu, { ...(s.upg || {}), ...(car.look || {}) }); for (const f of r.flames) c.add(f); c.add(r.bubble); for (const o of [...r.car.children]) if (o.isSpotLight || o.userData.geo) { c.add(o); if (o.target) c.add(o.target); } r.scene.add(c); r.car = c; r.halfL = c.userData.halfL; r.halfW = c.userData.halfW; }
    fix7(r.car); { const k = s.head ?? 1; r.car.traverse(o => { if (o.isSpotLight) o.intensity *= k; }); if (r.beams) r.beams.userData.mat.uniforms.I.value *= k * (s.beam ?? 1); GU.uHead.value.multiplyScalar(k); }
    // içerik
    const t = r.track; for (const e of [...t.active]) t.despawn(e); t.active = []; t.next = 0;
    r.dist = s.start ?? 400; r.speed = s.speed ?? 34; r.state = 'run'; r.cd = 0; document.getElementById('countdown').textContent = '';
    const pre = s.pre ?? 1.2; this.pre = pre;
    const d0 = this.d0 = (s.start ?? 400) + pre * (s.speed ?? 34); // plan başında arabanın yeri
    const ents = []; for (const e of s.ents || []) { const x = LANE(e); if (e.n) for (let i = 0; i < e.n; i++) ents.push({ ...e, z: d0 + e.z + i * (e.step ?? 3.4), x: x + (e.dx ?? 0) * i, y: (e.y ?? 1) + (e.arc ? Math.sin(i / (e.n - 1) * Math.PI) * e.arc : 0) }); else ents.push({ ...e, z: d0 + e.z - (e.speed || 0) * pre, x, y: e.y ?? (['diamond', 'magnet', 'nitro', 'shield', 'star'].includes(e.kind) ? 1.2 : 0), color: e.color ?? 'orig', speed: e.speed ?? 0, len: 7, h: e.kind === 'ramp' ? 1.3 : e.h }); }
    if (s.finish) ents.push({ kind: 'finish', z: level.length, x: 0 });
    ents.sort((a, b) => a.z - b.z); t.ents = ents;
    const kn = r.knock.bind(r); r.knock = (e, dir) => { kn(e, dir); if (e.fv) Object.assign(e.fly, e.fv); };
    const behind = s.behind ?? 30; const self = this;
    const tu = t.update.bind(t); t.update = (dist, dt, time) => { // gerçek güncelleme; yalnızca arkada kalanların silinmesi geciktirilir
      const keep = []; for (let i = t.active.length - 1; i >= 0; i--) { const e = t.active[i]; if (e.z < dist - 24.5 && e.z > dist - behind && !(e.fly && e.fly.t > 2.4)) { keep.push(e); t.active.splice(i, 1); } }
      tu(dist, dt, time);
      for (const e of t.active) { if (e.type === 'snowman' && e.fly && e.obj && !e._k) { e._k = 1; etekSil(e.obj); } if (e.ry !== undefined && e.obj && !e._ry) { e._ry = 1; e.obj.rotation.y = e.ry; } if (e.kind === 'crates' && e.obj && e._v !== e.obj) { e._v = e.obj; e.obj.children.forEach((c, j) => { c.visible = e.one === undefined || j === e.one; }); } if (e.fly && e.fv) { /* şok dalgası kendi değerini yazdıysa geri al */ if (!e._f) { e._f = 1; Object.assign(e.fly, e.fv); } } }
      for (const e of keep) { const o = e.obj; if (!o) continue; if (e.kind === 'traffic' && e.speed > 0 && e.alive) e.z += e.speed * dt; if (e.fly) { e.fly.t += dt; e.fly.vy -= 25 * dt; o.position.x += e.fly.vx * dt; o.position.y = Math.max(0, o.position.y + e.fly.vy * dt); o.position.z -= e.fly.vz * dt; o.rotation.x += e.fly.rx * dt; o.rotation.z += e.fly.rz * dt; } else if (e.collectT > 0) o.visible = false; else o.position.z = -e.z; t.active.push(e); }
    };
    // dünya: kameranın baktığı yöne göre kaç parça kurulacağı
    const w = r.world, back = s.look === 'back'; const bk = s.back ?? (back ? 8 : 2), ah = s.ahead ?? (back ? 2 : 9);
    if (s.shadow !== false) { w.sun.shadow.mapSize.set(4096, 4096); const c = w.sun.shadow.camera, k = s.shadowBox ?? 1; c.left = -36 * k; c.right = 36 * k; c.top = 46 * k; c.bottom = -36 * k; c.updateProjectionMatrix(); w.sun.shadow.map?.dispose(); w.sun.shadow.map = null; w.sun.shadow.bias = -0.0003; w.sun.shadow.normalBias = 0.04; }
    if (w.bVariants) for (const b of w.bVariants) b.im.material.emissiveIntensity *= 0.5; // uzak pencereler hızlı dönüşte titreşmesin
    if (s.sunI) w.sun.intensity *= s.sunI; if (s.env) r.scene.environmentIntensity *= s.env; if (s.hemi) w.hemi.intensity *= s.hemi;
    if (s.noB) { const cp = w.chunkProps.bind(w); w.chunkProps = (k) => cp(k).filter(it => !(it.name && /building|tower|high-rise|skyscraper/.test(it.name) && -it.z - d0 > s.noB[0] && -it.z - d0 < s.noB[1])); w.chunks.clear(); } const rb = w.rebuildInstances.bind(w); w.rebuildInstances = (a, b) => { rb(a, b); w.contacts.begin(); for (let k = a; k <= b; k++) for (const it of w.chunks.get(k) || []) if (it.name) w.contact(it); w.contacts.end(); for (const q of w.props.sets.values()) q.near = q.n; };
    w.update = (pz, cam, dt) => {
      w.t += dt || 0; GU.uTime.value = w.t % 1000; for (const m of w.lakeMesh) { m.position.z = -m.userData.c - Math.round((-pz + (back ? -100 : 100) - m.userData.c) / 1200) * 1200; m.visible = Math.abs(m.position.z - pz) < 620; }
      w.terrain.position.z = Math.round(pz / 1200) * 1200; const rz = Math.round(pz / 12) * 12 + (back ? 200 : -180); w.road.position.z = rz; for (const c of [...w.curbs, ...w.rails]) c.position.z = rz;
      const sn = w.sun; sn.target.position.set(0, 0, pz + (s.sunZ ?? (back ? 14 : -16))); sn.position.copy(sn.target.position).addScaledVector(w.sunDir, 120);
      const ck = Math.floor(-pz / w.chunkLen), a = Math.max(-2, ck - bk), b = ck + ah, key = a + ':' + b; if (key !== w.lastKey) { w.lastKey = key; w.rebuildInstances(a, b); if (s.hideProps) for (const n of s.hideProps) { const st = w.props.sets.get(n); if (st) for (const m of st.meshes) m.im.visible = false; } }
    };
    w.lastKey = '';
    // rakipler / polisler: konumları senaryoya göre
    this.actors = [];
    for (const d of s.rivals || []) {
      const c = buildCar(raceModel(d.key), d.color ?? 'orig', { merge: true, finish: d.finish }); r.scene.add(c); if (d.custom) applyMods(c, d.custom, d.upg || {});
      const a = { car: c, name: d.name, d: 0, x: 0, spin: 0, slowT: 0, hw: c.userData.halfW, hl: c.userData.halfL, f: d.f, tilt: 0 };
      if (d.name) { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeLabel(d.name, d.tag ?? '#ffd54f'), depthTest: false, transparent: true, toneMapped: false })); const k = d.tagS ?? 1; l.scale.set(2.6 * k, 0.65 * k, 1); l.position.y = c.userData.height + 0.9; l.layers.set(1); c.add(l); a.lb = l; }
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.3, 10), new THREE.MeshBasicMaterial({ color: 0x3d8bff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); fl.rotation.x = Math.PI / 2; fl.position.set(0, 0.35, c.userData.halfL + 0.7); fl.visible = false; c.add(fl); a.fl = fl;
      this.actors.push(a); r.rivals.push(a);
    }
    for (const a of this.actors) fix7(a.car);
    if (s.police) { r.makePolice(); r.police.forEach((p, i) => { p.f = s.police[i]; if (!p.f) { r.scene.remove(p.car); return; } p.cop = true; this.actors.push(p); }); r.police = r.police.filter(p => p.f); events = []; }
    r.updateAI = (dt) => {
      const g = self.g, tt = self.t;
      for (const a of self.actors) {
        const q = a.f(g, tt, { r, d0, ease }); const pd = a.d; a.d = q.d !== undefined ? d0 + q.d : r.dist + q.dz; a.speed = dt > 1e-4 && pd ? Math.max(0, (a.d - pd) / dt) : 0; const px = a.x; a.x = q.x; const c = a.car; if (a.lb) a.lb.visible = q.tag ?? (Math.abs(a.d - r.dist) < (s.tagMax ?? 30) && !s.noTags); const vx = dt > 0 ? (a.x - px) / dt : 0; a.vx = lerp(a.vx || 0, clamp(vx, -12, 12), 0.25);
        c.position.set(a.x, q.y ?? 0, -a.d); if (a.spin > 0) a.spin = Math.max(0, a.spin - dt);
        c.rotation.set(q.rx ?? 0, (q.ry ?? 0) - a.vx * 0.03 + (a.spin > 0 ? (1 - a.spin) * Math.PI * 2 : 0), (q.rz ?? 0) + a.vx * 0.01); spinWheels(c, a.d); if (a.fl) { a.fl.visible = !!q.nitro; a.fl.scale.y = 0.8 + Math.random() * 0.5; } c.visible = q.hide !== true;
        if (a.cop) { const b = Math.floor(r.time * 6) % 2 === 0; a.red.visible = a.gr.visible = b; a.blue.visible = a.gb.visible = !b; }
      }
    };
    // kamera
    r.updateCamera = () => {}; r.camera.near = s.near ?? 0.12; r.camera.far = 5000;
    if (s.gameCam) { delete r.updateCamera; }
    r.wind.material.opacity = 0; if (!s.wind) r.updateWind = () => { r.wind.visible = false; };
    if (s.region === 'city' || s.key) { const kk = s.key ?? 1; const K = this.keyL = new THREE.SpotLight(0xffd9b0, 24 * kk, 26, 0.75, 1, 1.4), B = this.rimL = new THREE.SpotLight(0x7fb0ff, 40 * kk, 26, 0.8, 1, 1.4); r.scene.add(K, K.target, B, B.target); }
    if (s.halo) r.scene.traverse(o => { if (o.isSprite && o.material.blending === THREE.AdditiveBlending && o.scale.x > 2.5) { o.scale.multiplyScalar(0.62); o.material.opacity *= s.halo; } }); // uçan polis lambaları top gibi durmasın
    this.far = r.scene.fog.density; if (s.prep) s.prep({ r, THREE, stage: this, buildCar, applyMods });
    this.post?.dispose(); this.post = new FilmPost(eng.renderer, W, H); this.done = new Set(); { const T = r.tracks; for (let d = r.dist - 170; d < r.dist; d += 0.5) T.put(0, d, r.x, true, 0); } this.g = -pre; this.t = 0; this.frame = 0; this.log = []; this.prevPos = new Map();
    // ön koşu: fizik yerleşsin
    this.warm = true; for (let i = 0; i < Math.round(pre * 60); i++) { this.g += 1 / 60; this.sim(1 / 60); } this.warm = false; this.g = 0; events = [];
    r.dist = d0; r.time = 10; this.sim(1e-5); if (!s.noOldTracks) this.actors.forEach((a, i) => { const k = a.cop ? 5 + i : i + 1; if (k < 8 && a.d) { r.tracks.last[k] = null; for (let d = a.d - 120; d < a.d - 1; d += 0.5) r.tracks.put(k, d, a.x, true, 0); } }); this.apply();
  }
  sim(dt) {
    const s = this.s, r = this.r, st = r.stats, v = typeof s.vel === 'function' ? s.vel(this.g, this.t) : (s.speed ?? 34);
    r.level.speed = v - (st.speed - 1) * 1.1 - r.dist / r.level.length * 5; if (s.lockV) r.speed = v;
    r.tx = s.steer ? s.steer(this.g, this.t) : r.tx;
    for (const [i, d] of (s.do || []).entries()) if ((!this.warm || d.w) && !this.done.has(i) && (d.g !== undefined ? this.g >= d.g : this.t >= d.t)) {
      this.done.add(i);
      if (d.a === 'nitro') { r.nitro = 1; r.useNitro(); if (d.dur) r.nitroT = r.nitroDur = d.dur; } else if (d.a === 'jump') { r.jump(); if (d.v) r.vy = d.v; } else if (d.a === 'trick') r.doTrick(d.dir ?? 1); else if (d.a === 'shock') { r.shock = 1; r.useShock(); if (d.quiet) r.shake = 0; } else if (d.a === 'shield') r.shieldT = d.dur ?? 12; else if (d.a === 'magnet') r.magnetT = d.dur ?? 8; else if (typeof d.a === 'function') d.a(r, this); else if (d.a === 'sfx') events.push([+filmT.toFixed(4), d.k]);
    }
    r.hearts = 3; if (s.ghost) r.invT = 0.001; if (s.noHit) r.hit = () => {};
    window.__adv(dt * 1000); r.update(dt);
    if (s.trickT) {} // takla süresi oyundaki gibi
    if (r.shake > 0 && s.noShake) r.shake = 0;
  }
  apply() { // kamerayı yerleştir
    const s = this.s, r = this.r, cam = r.camera; s.tick?.(this, this.t, this.g, ease); if (s.gameCam) return;
    const self = this, c = { t: this.t, T: this.t / s.dur, g: this.g, x: r.x, y: r.y, vy: r.vy, r, dur: s.dur, e: ease, lerp, clamp, fix: (z) => r.dist - this.d0 - z, act: this.actors, run: r.dist - this.d0, v: r.speed };
    const q = s.cam(c), sh = (q.shake ?? s.shake ?? 0) + Math.max(0, r.shake) * (s.hitShake ?? 0.35), n = this.t * 9;
    cam.position.set(q.p[0] + noise(n, 1) * sh * 0.12, Math.max(0.12, q.p[1] + noise(n, 5) * sh * 0.1), -r.dist + q.p[2]);
    if (this.keyL) { const o = s.keyPos || [4.5, 4.2, 3.5], u = s.rimPos || [-4.5, 3.6, -5]; const z = -r.dist; this.keyL.position.set(r.x + o[0], o[1] + r.y, z + o[2]); this.keyL.target.position.set(r.x, 0.5 + r.y, z); this.rimL.position.set(r.x + u[0], u[1] + r.y, z + u[2]); this.rimL.target.position.set(r.x, 0.5 + r.y, z); }
    cam.up.set(0, 1, 0); cam.fov = q.fov ?? 50; cam.aspect = this.post.W / this.post.H; cam.updateProjectionMatrix();
    cam.lookAt(q.l[0] + noise(n * 1.1, 9) * sh * 0.1, q.l[1] + noise(n * 0.9, 3) * sh * 0.1, -r.dist + q.l[2]); if (q.roll) cam.rotateZ(q.roll + noise(n, 7) * sh * 0.01); this.q = q; cam.updateMatrixWorld(); s.after?.(this, this.t, ease);
  }
  boxes() {
    const r = this.r, out = [], add = (o, hw, h, hl, k) => { const p = o.position, pv = this.prevPos.get(k) || p; const v = new V3().subVectors(p, pv); this.prevPos.set(k, p.clone()); if (!o.visible) return; out.push({ c: new V3(p.x, p.y + h / 2 + 0.05, p.z), h: new V3(hw, h / 2 + 0.028, hl), v, dz: Math.abs(p.z + r.dist) }); };
    const flip = r.trick || r.y > 0.3; add(r.car, r.halfW + (flip ? 0.9 : 0.34), (r.car.userData.height || 1.4) + (flip ? 0.8 : 0.35), r.halfL + 0.4, r.car);
    if (flip) { const b = out[out.length - 1]; b.c.y -= 0.5; b.h.y += 0.5; }
    for (const a of this.actors) add(a.car, a.hw + 0.3, a.car.userData.height + 0.5, a.hl + 0.35, a.car);
    for (const e of r.track.active) if (e.obj && e.kind !== 'star' && (e.fly || (e.kind === 'traffic' && e.speed > 3))) add(e.obj, (e.hw || 1) + (e.fly ? 0.8 : 0.1), (e.h || 1.2) + (e.fly ? 0.8 : 0.2), (e.hl || 1) + (e.fly ? 0.8 : 0.1), e.obj);
    out.sort((a, b) => a.dz - b.dz); return out;
  }
  step(dtFilm) {
    const s = this.s, k = s.slow ? s.slow(this.t, ease) : 1, dtg = dtFilm * k, n = Math.max(1, Math.ceil(dtg / (1 / 55)));
    for (let i = 0; i < n; i++) { this.g += dtg / n; filmT = this.t; this.sim(dtg / n); }
    this.dtF = dtFilm;
    this.t += dtFilm; this.frame++; this.apply(); this.log.push([+this.r.speed.toFixed(2), this.r.nitroT > 0 ? 1 : 0, +k.toFixed(3), +this.r.y.toFixed(2)]);
  }
  draw() {
    const s = this.s, r = this.r, P = this.post, w = r.world, q = this.q || {}, fx = { ...(s.look2 || {}), ...(s.fx ? s.fx(this.t, ease) : {}) }, cam = r.camera, dt = this.dtF || 1 / 60;
    w.refN = 0; cam.updateMatrixWorld(); w.reflect(cam, [r.spray.o, r.wind, r.blob, ...(r.spray.air ? [r.spray.air] : [])], s.reflect !== false);
    P.B = this.boxes(); P.cp = new V3().setFromMatrixPosition(cam.matrixWorld); (P.dof ||= new THREE.Vector4()).set(q.focus ?? 8, q.dof ?? 0, q.dofMax ?? 0.01, 0);
    P.render(r.scene, cam, dt, { ...r.fx, vig: 0.26, ...fx, exposure: r.fx.exposure * (s.exp ?? 1) * (fx.exp ?? 1), shutter: s.shutter ?? 1, labels: s.labels !== false, boxes: [] });
  }
}

// ---------- garaj sahnesi (oyunun gerçek garajı) ----------
class GarageStage {
  async setup(s, W, H) {
    this.s = s; events = []; filmT = 0; Math.random = mulberry(5);
    if (!window.__game.race) await window.__game.startRace({ ...LEVELS[0], length: 900 }, {});
    const eng = this.eng = (window.__eng ||= window.__game.race.engine); eng.render = () => {}; document.body.classList.add('film-nohud');
    const sh = this.sh = new Showroom(eng); sh.auto = false; this.bgWait = new Promise(ok => { const t0 = setInterval(() => { if (sh.bg.image?.width) { clearInterval(t0); ok(); } }, 50); }); await this.bgWait;
    sh.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) { o.shadow.mapSize.set(4096, 4096); } });
    this.L0 = []; sh.scene.traverse(o => { if (o.isLight) this.L0.push([o, o.intensity]); }); this.env0 = sh.scene.environmentIntensity; this.k = -1; this.t = 0; this.frame = 0; this.log = []; this.cars = [];
    for (const st of s.steps) { const car = CARS.find(c => c.id === (st.car || s.car)); await loadModel(car.type); const cu = { ...defaultCustom(car), ...st.custom }; sh.car && sh.turn.remove(sh.car); sh.car = null; await sh.setCar(car.type, cu, st.upg || {}); fix7(sh.car); this.cars.push({ car: sh.car, cu, R: sh.R, Hc: sh.Hc, blob: sh.blob.scale.clone() }); }
    { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,226,190,.9)'); g.addColorStop(0.45, 'rgba(255,214,170,.42)'); g.addColorStop(1, 'rgba(255,200,150,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const m = this.pool = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.002; m.renderOrder = -3; sh.scene.add(m); sh.scene.traverse(o => { if (o.isMesh && o.material?.isShadowMaterial) { o.material.opacity = 0.7; o.renderOrder = -2; } }); sh.blob.renderOrder = -1; }
    this.post?.dispose(); this.post = new Post(eng.renderer, W, H); this.cam = new THREE.PerspectiveCamera(35, W / H, 0.05, 200); sh.fitBg(); if (s.bgBlur) sh.scene.backgroundBlurriness = 0; this.place();
  }
  light() { const s = this.s, m = typeof s.light === 'function' ? s.light(this.t, ease) : s.light; if (!m) return; const [bg, env, dir, hemi] = m; this.sh.scene.backgroundIntensity = bg; if (this.pool) this.pool.material.opacity = Math.min(0.34, dir * 0.42); this.sh.scene.environmentIntensity = env; for (const [o, i] of this.L0) if (o !== this.sh.neonLight) o.intensity = i * (o.isHemisphereLight || o.isAmbientLight ? hemi : dir); }
  place() {
    this.light(); const s = this.s, sh = this.sh; let k = 0; s.steps.forEach((st, i) => { if (this.t >= st.t - 1e-6) k = i; });
    if (k !== this.k) { const c = this.cars[k]; if (sh.car) sh.turn.remove(sh.car); sh.car = c.car; sh.turn.add(c.car); sh.blob.scale.copy(c.blob); this.k = k; if (this.frame) { this.popT = 0; filmT = this.t; events.push([+this.t.toFixed(4), s.steps[k].sfx || 'pop']); const n = c.cu.neon; sh.neonLight.intensity = n && n !== 'none' ? 4 : 0; if (n && n[0] === '#') sh.neonLight.color.set(n); this.rb = n === 'rainbow'; } }
    if (this.rb) sh.neonLight.color.setHSL((this.t * 0.4) % 1, 1, 0.55);
    this.popT = (this.popT ?? 9); const p = this.popT, sc = p < 0.22 ? 1 + Math.sin(p / 0.22 * Math.PI) * 0.045 : 1; sh.car.scale.setScalar(sc); animateMods(sh.car, this.t);
    const q = s.cam({ t: this.t, T: this.t / s.dur, e: ease, lerp, clamp, k: this.k, p }); sh.turn.rotation.y = q.rot ?? 0; sh.blob.rotation.z = q.rot ?? 0; const cam = this.cam; cam.position.set(...q.p); cam.up.set(0, 1, 0); cam.fov = q.fov ?? 35; cam.aspect = this.post.W / this.post.H; cam.updateProjectionMatrix(); cam.lookAt(...q.l); if (q.roll) cam.rotateZ(q.roll); this.q = q; if (q.wheel) { for (const w of sh.car.userData.wheels || []) {} spinWheels(sh.car, q.wheel); }
  }
  step(dt) { this.t += dt; this.popT = (this.popT ?? 9) + dt; this.frame++; this.place(); this.log.push([0, 0, 1, 0]); }
  draw() { const s = this.s, q = this.q, fx = s.fx ? s.fx(this.t, ease) : {}, p = this.popT; this.eng.renderer.toneMappingExposure = 0.9; this.post.render(this.sh.scene, this.cam, new V3(), [], { ...LOOK.garage, ...(s.look2 || {}), shutter: 0.8, frame: this.frame, dof: q.dof ?? 0, focus: q.focus, dofMax: q.dofMax, flash: !s.noFlash && p < 0.12 ? [1, 1, 1, 0.35 * (1 - p / 0.12)] : undefined, ...fx }); }
}

let stage = null;
export async function setup(shot, W, H) { const st = document.getElementById('film-css') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'film-css' })); st.textContent = 'body.film-nohud > *:not(#gl){display:none!important} #pop,#banner,#flash,#countdown,#toast,#fps,#hud-pause,#loading{display:none!important} *{animation:none!important;transition:none!important}'; stage = shot.steps ? new GarageStage() : new RaceStage(); await stage.setup(shot, W, H); return true; }
export function step(dt) { stage.step(dt); }
export function draw() { stage.draw(); }
export async function grab(q = 0.96) {
  stage.draw(); const cv = stage.eng.renderer.domElement;
  const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', q)); const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s);
}
export function report() { return { events, log: stage.log }; }
window.Film = { setup, step, draw, grab, report, stage: () => stage };
