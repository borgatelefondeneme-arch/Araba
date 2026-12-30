// Ortam: gerçek gökyüzü fotoğrafı (HDRI), tepeli arazi, PBR asfalt/zemin dokuları, 3D çevre modelleri (instanced)
import * as THREE from 'three';
import { makeFacadeTexture, makeWindowTexture, makeSignTexture, ROAD, rng } from './textures.js';
import { PropInstancer, preloadProps, THEME_PROPS, OBSTACLE_PROPS, propReady, setPropQuality, yosunRengi } from './env.js';
import { assetURL } from './assets.js';
import { GU, LAKES, Contacts, Planar, lakeR, lampCones, linearFog, patch, skyDome, skyEnv } from './gfx.js';

// Gökyüzü: Poly Haven CC0 HDRI'lerden pişirildi (tools/gok.py): <ad>.jpg renk, <ad>_g.jpg parlaklık. u: güneşin görüntüdeki yatay yeri, el: yüksekliği (derece),
// az: güneşin oyundaki yönü [x, z] (-z ileri), horizon: ufuk rengi (doğrusal), look: renk düzeltme sırası, head: far şiddeti, lamp: sokak lambası ışığı
export const THEMES = {
  village: { sky: 'village', look: 0, u: 0.595, el: 44, az: [-0.94, -0.35], horizon: [0.40, 0.46, 0.58], fogD: 0.0026, sun: 0xffecd0, sunI: 3.9, hemiS: 0xcfe4ff, hemiG: 0x5a6b3a, hemiI: 0.35, env: 0.95, exposure: 1.12, ground: 'leafy_grass', groundTint: 0xdcecc0, hills: { near: 18, far: 90 }, bloom: 0.16, shafts: 0 },
  forest: { sky: 'forest', look: 1, u: 0.596, el: 21, az: [-0.72, -0.69], horizon: [0.40, 0.42, 0.40], fogD: 0.0036, sun: 0xffc27a, sunI: 4.4, hemiS: 0xffe2c4, hemiG: 0x2f4020, hemiI: 0.35, env: 1.0, exposure: 1.2, ground: 'forest_floor', groundTint: 0xffffff, hills: { near: 26, far: 140 }, bloom: 0.18, shafts: 0.2, head: 0.25 },
  desert: { sky: 'desert', look: 2, u: 0.600, el: 20, az: [-0.90, -0.44], horizon: [0.62, 0.60, 0.54], fogD: 0.0024, sun: 0xffd9a0, sunI: 4.6, hemiS: 0xfff0d8, hemiG: 0xb88a50, hemiI: 0.3, env: 0.85, exposure: 1.05, ground: 'aerial_sand', groundTint: 0xffe9c4, hills: { near: 10, far: 70, dunes: true }, bloom: 0.15, shafts: 0.1 },
  snow: { sky: 'snow', look: 3, u: 0.639, el: 15, az: [-0.40, -0.92], horizon: [0.34, 0.37, 0.47], fogD: 0.0038, sun: 0xffcfa0, sunI: 4.4, hemiS: 0xb8d0ff, hemiG: 0x8fa4c8, hemiI: 0.35, env: 0.95, exposure: 1.12, ground: 'snow_02', groundTint: 0xffffff, hills: { near: 30, far: 240 }, bloom: 0.17, shafts: 0.14, head: 0.7, lamp: [2.6, 1.5, 0.62], cone: 0.10 },
  city: { sky: 'city', look: 4, night: true, u: 0.599, el: 17, az: [-0.80, -0.60], horizon: [0.030, 0.042, 0.075], fogD: 0.0046, sun: 0x9fb4ff, sunI: 1.3, hemiS: 0x5468b4, hemiG: 0x3a3034, hemiI: 1.35, env: 1.7, exposure: 1.55, ground: 'grass_path_2', groundTint: 0x4c5260, hills: { near: 0, far: 0 }, bloom: 0.5, bloomT: 0.75, shafts: 0, head: 0.6, lamp: [15, 9.4, 4.4], cone: 0.34 },
};

// ---------- önden yükleme (gökyüzü, dokular, modeller) ----------
const texCache = new Map();
const texLoader = new THREE.TextureLoader();
function loadTex(url, srgb) {
  if (texCache.has(url)) return texCache.get(url);
  const p = new Promise((ok) => texLoader.load(assetURL(url), (t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, () => ok(null)));
  texCache.set(url, p); return p;
}
const loaded = {};
export async function preloadWorld(theme, quality) {
  if (quality) setPropQuality(quality);
  const T = THEMES[theme];
  const [sky, gain, gd, gn, gr, ad, an, ar] = await Promise.all([
    loadTex(`sky/${T.sky}.jpg`, true), loadTex(`sky/${T.sky}_g.jpg`),
    loadTex(`tex/${T.ground}_diff.jpg`, true), loadTex(`tex/${T.ground}_nor_gl.jpg`), loadTex(`tex/${T.ground}_rough.jpg`),
    loadTex('tex/asphalt_02_diff.jpg', true), loadTex('tex/asphalt_02_nor_gl.jpg'), loadTex('tex/asphalt_02_rough.jpg'),
  ]);
  loaded[theme] = { sky, gain, gd, gn, gr, ad, an, ar };
  await preloadProps([...THEME_PROPS[theme], ...OBSTACLE_PROPS]);
}

// ---------- arazi yüksekliği (z yönünde 1200 m periyodik) ----------
const PERIOD = 1200;
const LAKE_Y = -0.3; // su yüzeyi
function terrainH(hills, x, z, seed, lakes) {
  const ax = Math.abs(x); if (!hills || (!hills.near && !hills.far)) return 0;
  const w = (k) => (2 * Math.PI * k) / PERIOD, sx = x > 0 ? 1.7 : 0.6;
  const n1 = 0.5 + 0.25 * Math.sin(w(3) * z + sx + seed) + 0.15 * Math.sin(w(7) * z + x * 0.021) + 0.1 * Math.sin(w(13) * z + x * 0.05 + seed * 2);
  const n2 = 0.55 + 0.3 * Math.sin(w(2) * z + sx * 2 + seed) + 0.15 * Math.sin(w(5) * z + x * 0.008);
  const s = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  let h = hills.near * s(16, 90, ax) * n1 + hills.far * s(120, 420, ax) * n2;
  if (hills.dunes) h += 2.2 * s(14, 40, ax) * (Math.sin(x * 0.09 + w(17) * z) * 0.5 + 0.5) * Math.sin(w(23) * z + x * 0.03);
  const lk = lakeR(lakes, x, -z); if (lk < 3) h = h * s(1.02, 2.1, lk) - 1.1 * (1 - s(0.84, 1.07, lk)); // göl çanağı
  return h;
}

// Yol dokusu: gerçek asfalt fotoğrafı + şerit çizgileri
function roadTextures(L, theme) {
  const W = 512, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const px = W / (ROAD.halfWidth * 2), toX = (m) => (m + ROAD.halfWidth) * px;
  const tileW = W / 3, tileH = tileW;
  const tile = (img, ctx) => { for (let ty = 0; ty < H; ty += tileH) for (let tx = 0; tx < W; tx += tileW) ctx.drawImage(img, tx, ty, tileW, tileH); };
  if (L.ad?.image) tile(L.ad.image, x); else { x.fillStyle = '#3a3b3e'; x.fillRect(0, 0, W, H); }
  x.fillStyle = theme === 'city' ? 'rgba(10,12,16,0.35)' : 'rgba(30,30,32,0.18)'; x.fillRect(0, 0, W, H);
  for (const lx of [-3.4, 0, 3.4]) { const g = x.createLinearGradient(toX(lx - 1.1), 0, toX(lx + 1.1), 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, 'rgba(0,0,0,0.16)'); g.addColorStop(0.5, 'rgba(0,0,0,0.02)'); g.addColorStop(0.7, 'rgba(0,0,0,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(toX(lx - 1.1), 0, 2.2 * px, H); }
  const mark = (x0, x1, y0, y1, col = '#f1f1ee') => { x.fillStyle = col; x.globalAlpha = 0.93; x.fillRect(toX(x0), y0, (x1 - x0) * px, y1 - y0); x.globalAlpha = 1; };
  for (const e of [-5.2, 5.05]) mark(e, e + 0.15, 0, H);
  const cz = theme === 'city' ? 0.1 : 0.07; for (const d of [-1.7, 1.7]) { mark(d - cz, d + cz, 0, H * 0.25); mark(d - cz, d + cz, H * 0.5, H * 0.75); }
  // kenar: toprak / kar / kaldırım
  const sh = { desert: '#b08c5c', snow: '#e9eef5', city: '#6b6e74', forest: '#5a4a35', village: '#6f6247' }[theme];
  x.fillStyle = sh; x.fillRect(0, 0, toX(-5.75), H); x.fillRect(toX(5.75), 0, W - toX(5.75), H);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const mk = (img) => { if (!img?.image) return null; const cc = document.createElement('canvas'); cc.width = W; cc.height = H; tile(img.image, cc.getContext('2d')); return new THREE.CanvasTexture(cc); };
  const normal = mk(L.an), rough = mk(L.ar);
  for (const t of [map, normal, rough]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  return { map, normal, rough };
}

// ---------- tabela tanımları ----------
const SIGNS = {
  village: [['warn', '🐄'], ['warn', '🚸'], ['warn', '🚜'], ['warn', '🐑'], ['limit', '50'], ['dir', 'Köy Meydanı|2 km'], ['name', 'YEŞİL KÖY']],
  forest: [['warn', '🦌'], ['warn', '🐻'], ['warn', '🌲'], ['limit', '70'], ['dir', 'Şelale|5 km'], ['name', 'ÇAM ORMANI']],
  desert: [['warn', '🐪'], ['warn', '☀️'], ['warn', '🦂'], ['limit', '90'], ['dir', 'Vaha|12 km'], ['name', 'KIZGIN ÇÖL']],
  snow: [['warn', '❄️'], ['warn', '⛷️'], ['warn', '🦌'], ['limit', '40'], ['dir', 'Kayak Merkezi|3 km'], ['name', 'KARLI DAĞ']],
  city: [['warn', '🚦'], ['warn', '🚸'], ['warn', '🚲'], ['limit', '60'], ['dir', 'Şehir Merkezi|1 km'], ['name', 'GECE ŞEHRİ']],
};
function buildingGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
  const uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); uv.setXY(i, uv.getX(i) * (nx > 0.5 ? d : w) / 9, uv.getY(i) * (ny > 0.5 ? d : h) / 18); }
  return g;
}

export class World {
  constructor(engine, theme, seed = 1) {
    this.engine = engine; this.theme = theme; this.T = THEMES[theme]; this.seed = seed;
    const T = this.T, L = loaded[theme] || {}, q = engine.quality; yosunRengi(theme);
    const scene = this.scene = new THREE.Scene();
    scene.fog = linearFog(T.horizon, T.fogD); this.lakes = LAKES[theme]; this.t = 0;
    (GU.uLk.value).forEach((v, i) => { const l = this.lakes?.[i]; l ? v.set(...l) : v.set(0, 0, 0, 0); });
    GU.uLamp.value.set(...(T.lamp || [0, 0, 0])); GU.uHead.value.set(1, 0.9, 0.72).multiplyScalar(T.head || 0); GU.uRefOn.value = 0; GU.uBlur.value = 0;
    // gökyüzü, güneş ve yansımalar (gerçek parlaklık değerleriyle)
    const wantAz = Math.atan2(T.az[1], T.az[0]), el = THREE.MathUtils.degToRad(T.el); this.skyRot = (T.u - 0.5) * Math.PI * 2 - wantAz;
    this.sunDir = new THREE.Vector3(Math.cos(el) * Math.cos(wantAz), Math.sin(el), Math.cos(el) * Math.sin(wantAz)).normalize(); this.sunCol = new THREE.Color(T.sun).multiplyScalar(T.sunI);
    if (L.sky) {
      for (const t of [L.sky, L.gain]) if (t && t.minFilter !== THREE.LinearFilter) { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; }
      const gain = L.gain || new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); gain.needsUpdate = true;
      this.envRT = skyEnv(engine.renderer, L.sky, gain); scene.environment = this.envRT.texture; scene.environmentRotation.set(0, this.skyRot, 0); scene.environmentIntensity = T.env;
      this.dome = skyDome(L.sky, gain, this.skyRot, { dir: this.sunDir, col: this.sunCol }, scene.fog); scene.add(this.dome); scene.background = null;
    } else { scene.background = new THREE.Color(...T.horizon); }
    // ışıklar
    this.hemi = new THREE.HemisphereLight(T.hemiS, T.hemiG, T.hemiI); scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(T.sun, T.sunI);
    sun.castShadow = q.shadows > 0;
    if (sun.castShadow) {
      sun.shadow.mapSize.set(q.shadows, q.shadows);
      const c = sun.shadow.camera; c.left = -40; c.right = 40; c.top = 60; c.bottom = -40; c.near = 1; c.far = 220;
      sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 1;
    }
    scene.add(sun); scene.add(sun.target);
    // arazi (tepeler ve dağlar)
    this.buildTerrain(L);
    // yol
    const rt = roadTextures(L, theme), RL = 600;
    for (const t of [rt.map, rt.normal, rt.rough]) if (t) t.repeat.set(1, RL / ROAD.texLen);
    const road = this.road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD.halfWidth * 2, RL, 2, 60), new THREE.MeshStandardMaterial({ // küçük parçalar: tek dev üçgende derinlik hassasiyeti bozulup neon ve gölge kesiliyordu
      map: rt.map, normalMap: q.lite ? null : rt.normal, roughnessMap: q.fx ? rt.rough : null, normalScale: new THREE.Vector2(0.9, 0.9), roughness: theme === 'city' ? 0.55 : 1, metalness: 0 })); if (q.lite && theme === 'city') { road.material.emissive.set(0xffffff); road.material.emissiveMap = rt.map; road.material.emissiveIntensity = 0.13; } /* düşük kalitede gece yolu ve çizgiler seçilsin */ patch(road.material, 'road', theme, q); if (!q.fx) { rt.map.anisotropy = q.lite ? 2 : 4; if (rt.normal) rt.normal.anisotropy = 2; }
    road.rotation.x = -Math.PI / 2; road.position.y = 0.01; road.receiveShadow = true; scene.add(road); this.roadLen = RL;
    // kaldırım taşı (bordür)
    const curbMat = new THREE.MeshStandardMaterial({ color: theme === 'snow' ? 0xcfdcee : theme === 'city' ? 0x7d7f86 : 0xa9a498, roughness: 0.8 });
    this.curbs = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.16, RL), curbMat); m.position.set(s * (ROAD.halfWidth + 0.1), 0.06, 0); m.receiveShadow = true; scene.add(m); return m; });
    // metal korkuluk: 2 sürekli kiriş + sık direk (çok ucuz)
    const railMat = new THREE.MeshStandardMaterial({ color: 0xc7ccd2, metalness: 0.85, roughness: 0.32 });
    this.rails = theme === 'village' ? [] : [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, RL), railMat); m.position.set(s * 6.78, 0.62, 0); m.castShadow = true; scene.add(m); return m; });
    const pg = new THREE.BoxGeometry(0.12, 0.75, 0.12); pg.translate(0, 0.375, 0);
    this.posts = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: 0x7d838a, metalness: 0.6, roughness: 0.5 }), 400); this.posts.count = 0; this.posts.frustumCulled = false; scene.add(this.posts);
    // göller
    this.lakeMesh = []; if (this.lakes) { const lm = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, roughness: 0.05, depthWrite: true }), 'lake', theme, q); this.lakeMat = lm; for (const [c, cx, rx, rs] of this.lakes) { const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2.4, rs * 2.4), lm); m.rotation.x = -Math.PI / 2; m.position.set(cx, LAKE_Y, -c); m.receiveShadow = true; m.renderOrder = 1; m.userData.c = c; m.userData.r = rs; scene.add(m); this.lakeMesh.push(m); } }
    if (q.fx && (this.lakes || theme === 'city')) { const w = Math.min(960, Math.round(innerWidth * 0.6)); this.planar = new Planar(w, Math.max(200, Math.round(w / engine.aspect))); this.refN = 0; }
    this.contacts = new Contacts(scene, this.sunDir, !q.propShadows && !T.night);
    // dekor
    this.props = new PropInstancer(scene, Math.round(70 * q.props));
    for (const n of THEME_PROPS[theme]) this.props.ensure(n); // tüm örnek kümeleri baştan (yarış ortasında oluşturma takılması olmasın)
    this.buildSigns();
    if (theme === 'city') this.buildCityBlocks();
    this.chunks = new Map(); this.chunkLen = 40; this.lastKey = '';
    if (T.lamp) { this.buildLampGlow(); if (!q.lite) this.cones = lampCones(scene, T.cone); }
  }

  buildTerrain(L) {
    const T = this.T, W = 1000, LEN = PERIOD * 2, lite = this.engine.quality.lite, q = this.engine.quality, SX = lite ? 56 : q.fx ? 180 : 120, SZ = lite ? 160 : q.fx ? 480 : 300;
    const g = new THREE.PlaneGeometry(W, LEN, SX, SZ); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i); const z = p.getZ(i);
      // yol kenarına daha sık köşe noktası
      const ax = Math.abs(x); if (ax < 100) x = Math.sign(x) * (ax * ax / 100);
      p.setX(i, x); p.setY(i, terrainH(T.hills, x, z, this.seed % 7, this.lakes) - 0.04);
      uv.setXY(i, x / 9.0226, z / 9.0226); // 1200 m'de tam sayı tekrar: arazi kayınca doku zıplamaz
    }
    g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ map: L.gd || null, normalMap: this.engine.quality.lite ? null : L.gn || null, roughnessMap: q.fx ? L.gr || null : null, color: L.gd ? T.groundTint : 0x6d8a4a, roughness: 1, normalScale: new THREE.Vector2(1.2, 1.2) }); patch(mat, 'ground', this.theme, q);
    for (const t of [L.gd, L.gn, L.gr]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = q.fx ? 8 : 4; }
    this.terrain = new THREE.Mesh(g, mat); this.terrain.receiveShadow = true; this.scene.add(this.terrain);
  }
  heightAt(x, z) { return terrainH(this.T.hills, x, z, this.seed % 7, this.lakes); }

  buildSigns() {
    const S = this.scene, th = this.theme;
    this.signDefs = SIGNS[th] || SIGNS.village; this.signInst = [];
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x8a9098, metalness: 0.8, roughness: 0.35 });
    const poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 8); poleGeo.translate(0, 0.5, 0);
    this.poles = new THREE.InstancedMesh(poleGeo, poleMat, 60); this.poles.count = 0; this.poles.castShadow = true; this.poles.frustumCulled = false; S.add(this.poles);
    this.signDefs.forEach(([kind, text]) => {
      const t = makeSignTexture(kind, text), big = kind === 'name' || kind === 'dir';
      const w = big ? 2.4 : 1.25, h = big ? 1.2 : 1.25, g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0);
      const mat = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: th === 'city' ? 0.35 : 0.06 }); mat.customProgramCacheKey = () => 'tk-tabela'; mat.onBeforeCompile = (h) => { h.fragmentShader = h.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if ( ! gl_FrontFacing ) diffuseColor.rgb = vec3( .30, .32, .35 );').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if ( ! gl_FrontFacing ) totalEmissiveRadiance = vec3( 0. );'); }; // arkası düz metal, yazı ters görünmez
      const im = new THREE.InstancedMesh(g, mat, 30); im.count = 0; im.castShadow = true; im.frustumCulled = false; S.add(im); this.signInst.push(im);
    });
  }
  buildCityBlocks() {
    this.bVariants = [];
    for (let i = 0; i < 9; i++) {
      const w = i > 5 ? 15 : 12 + (i % 3) * 6, h = i > 5 ? [13, 17, 21][i - 6] : 30 + i * 12, d = i > 5 ? 9 : 14; // son üçü: yol kenarındaki boşlukları dolduran alçak bloklar
      const mat = new THREE.MeshStandardMaterial({ map: makeFacadeTexture(30 + i), emissiveMap: makeWindowTexture(50 + i, this.engine.quality.lite ? 0.27 : 0.45), emissive: 0xffffff, emissiveIntensity: this.engine.quality.lite ? 1.15 : 1.7, roughness: 0.35, metalness: 0.4 });
      const im = new THREE.InstancedMesh(buildingGeo(w, h, d), mat, 60); im.count = 0; im.frustumCulled = false; this.scene.add(im);
      this.bVariants.push({ w, h, d, im });
    }
  }
  buildLampGlow() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.14, 'rgba(255,220,150,0.75)'); g.addColorStop(0.35, 'rgba(255,190,110,0.22)'); g.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    this.glowGeo = new THREE.BufferGeometry(); this.glowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(600 * 3), 3));
    this.glow = new THREE.Points(this.glowGeo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: this.T.night ? 3.2 : 1.7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }));
    this.glow.frustumCulled = false; this.scene.add(this.glow);
  }

  // 40 m'lik parça içeriği (deterministik)
  chunkProps(k) {
    const r = rng(this.seed * 31 + k * 977 + 13), th = this.theme, items = [], z0 = -k * this.chunkLen, CL = this.chunkLen, q = this.engine.quality.props;
    const pick = (a) => a[Math.floor(r() * a.length)];
    const P = (name, x, z, h, ry = r() * 6.28) => { if (Math.abs(x) > 8.5 && lakeR(this.lakes, x, -z) < 1.1) return; items.push({ name, x, z, h, ry, y: this.heightAt(x, z) - (name === 'rocky-outcrop' ? h * 0.085 : name === 'boulder-rock-set' ? h * 0.04 : 0) }); }; // kayanın kalın tabanı toprağa gömülür // göle dekor koyma
    const H = (name) => { const pr = { 'oak-tree': [7, 10], 'apple-tree': [4.5, 6], 'cypress-tree': [9, 13], 'olive-tree': [4, 5.5], 'bush': [1.2, 2], 'pine-tree': [9, 14], 'spruce-tree': [10, 16], 'birch-tree': [9, 12], 'autumn-tree': [7, 9], 'snowy-pine-tree': [9, 14], 'cactus': [3, 5], 'barrel-cactus': [1, 1.4], 'palm-tree': [8, 11], 'rocky-outcrop': [5, 9], 'boulder-rock-set': [1.6, 3], 'small-rock-set': [0.6, 1], 'grass-clump': [0.5, 0.9], 'sunflower': [1.6, 2.1], 'tree-stump': [0.6, 0.8] }[name] || [1, 1]; return pr[0] + r() * (pr[1] - pr[0]); };
    const side = () => (r() < 0.5 ? -1 : 1);
    const far = (a, b) => a + Math.pow(r(), 1.4) * (b - a);
    const scatter = (names, n, a, b) => { for (let i = 0; i < n; i++) { const s = side(), nm = pick(names); P(nm, s * far(a, b), z0 - r() * CL, H(nm)); } };
    const house = (names, a, b, h) => { const s = side(), nm = pick(names); P(nm, s * (a + r() * (b - a)), z0 - 6 - r() * (CL - 12), h ?? 7, s > 0 ? -Math.PI / 2 : Math.PI / 2); };
    // korkuluk (bariyer) sırası
    // korkuluk direkleri (kirişler ayrı, sürekli kutu olarak çizilir)
    if (th !== 'village') for (const s of [-1, 1]) for (let z = z0; z > z0 - CL; z -= 4) items.push({ post: true, x: s * 6.85, z });
    if (th === 'village') {
      scatter(['grass-clump'], Math.round(26 * this.engine.quality.grass), 7, 18);
      scatter(['oak-tree', 'apple-tree', 'olive-tree', 'oak-tree', 'bush'], Math.round(9 * q), 11, 90);
      if (r() < 0.6) { const s = side(), x0 = s * (12 + r() * 3); for (let i = 0; i < 5; i++) P('cypress-tree', x0, z0 - i * 7 - r() * 2, H('cypress-tree')); }
      if (r() < 0.75) house(['cottage-house', 'stone-house', 'farmhouse'], 18, 34, 6.5 + r() * 1.5);
      if (r() < 0.25) house(['barn', 'silo', 'windmill'], 34, 70, 10 + r() * 3);
      if (r() < 0.35 * Math.min(1, this.engine.quality.grass * 2)) { const s = side(), x0 = s * (16 + r() * 10), zc = z0 - 8 - r() * 20, nr = this.engine.quality.grass >= 1 ? 7 : 4, nc = this.engine.quality.grass >= 1 ? 4 : 3; for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) P('sunflower', x0 + s * j * 1.4 + (r() - 0.5) * 0.4, zc - i * 1.3, H('sunflower'), r() * 0.6 - 0.3 + (s > 0 ? -1.2 : 1.2)); }
      if (r() < 0.3) { const s = side(); P('cow', s * (14 + r() * 14), z0 - r() * CL, 1.55); }
      if (r() < 0.35) { const s = side(); P(pick(['hay-bale', 'hay-bale', 'village-well']), s * (12 + r() * 10), z0 - r() * CL, r() < 0.7 ? 1.5 : 3.2); }
      if (r() < 0.5) { const s = side(), x = s * (8.6 + r() * 0.4), zc = z0 - r() * 30; for (let i = 0; i < 4; i++) P('wooden-fence', x, zc - i * 2.6, 1.15, 0); }
      P('power-pole', 9.6, z0 - 20, 9.5, 0);
    } else if (th === 'forest') {
      scatter(['grass-clump'], Math.round(16 * this.engine.quality.grass), 7, 16);
      scatter(['pine-tree', 'spruce-tree', 'pine-tree', 'birch-tree', 'autumn-tree'], Math.round(22 * q * (this.engine.quality.lite ? 1.5 : 1)), 9.5, this.engine.quality.lite ? 60 : 85);
      scatter(['tree-stump', 'small-rock-set', 'boulder-rock-set', 'bush'], Math.round(5 * q), 8, 30);
      if (r() < 0.12) house(['log-cabin'], 20, 34, 6.5);
    } else if (th === 'desert') {
      scatter(['cactus', 'barrel-cactus', 'cactus', 'small-rock-set'], Math.round(9 * q), 9, 70);
      scatter(['rocky-outcrop', 'boulder-rock-set'], Math.round(3 * q), 18, 110);
      for (let i = 0, n = Math.round(5 + 4 * q); i < n; i++) { const s = side(), nm = pick(['small-rock-set', 'barrel-cactus', 'boulder-rock-set', 'cactus', 'small-rock-set', 'barrel-cactus']); P(nm, s * (8.6 + r() * 5), z0 - (i + r()) / n * CL, { 'small-rock-set': 0.7, 'barrel-cactus': 1.1, 'boulder-rock-set': 1.3, cactus: 2.4 }[nm] * (0.8 + r() * 0.5)); } // korkuluğun hemen arkası: yakından geçen kaya ve kaktüsler hızı hissettirir
      if (r() < 0.12) { const s = side(), x0 = s * (20 + r() * 25), zc = z0 - r() * CL; for (let i = 0; i < 4; i++) P('palm-tree', x0 + (r() - 0.5) * 9, zc + (r() - 0.5) * 9, H('palm-tree')); }
      if (r() < 0.15) house(['adobe-house'], 18, 36, 6.5);
      if (k % 2 === 0) P('power-pole', -9.6, z0 - 12, 9.5, 0);
    } else if (th === 'snow') {
      scatter(['snowy-pine-tree'], Math.round(20 * q), 9.5, 90);
      scatter(['boulder-rock-set'], Math.round(2 * q), 10, 40);
      if (r() < 0.35) house(['snowy-cabin', 'alpine-chalet'], 18, 34, 7 + r() * 2);
      if (r() < 0.2) { const s = side(); P('snowman', s * (8.5 + r() * 4), z0 - r() * CL, 2, s > 0 ? -1.2 : 1.2); }
    } else if (th === 'city') {
      for (const s of [-1, 1]) {
        let z = z0 - r() * 4;
        while (z > z0 - CL) { const nm = pick(['shop-front', 'corner-shop', 'apartment-building', 'shop-front']); const h = nm === 'apartment-building' ? 24 : 11 + r() * 2; const adim = (16 + r() * 4) / Math.min(1, q * 1.8); P(nm, s * (15 + h * 0.18), z - 7, h, s > 0 ? -Math.PI / 2 : Math.PI / 2); for (let b = 17; b < adim - 6; b += 15.5) items.push({ block: 6 + (this.sonB = ((this.sonB || 0) + 1 + Math.floor(r() * 2)) % 3), x: s * (19.5 + r()), z: z - 7 - b, ry: Math.PI / 2 }); z -= adim; }
        for (let j = 0; j < 2; j++) items.push({ block: 6 + Math.floor(r() * 3), x: s * (33 + r() * 4), z: z0 - 8 - j * 20 - r() * 4, ry: Math.PI / 2 }); // arka sıra: kulelerin dibi boş kalmasın
        if (r() < 0.6 * Math.min(1, q * 1.2)) P(pick(['office-tower', 'high-rise-apartment', 'skyscraper']), s * (40 + r() * 30), z0 - r() * CL, 40 + r() * 30, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      }
      if (r() < (this.engine.quality.lite ? 0.9 : 0.6)) { const s = side(); P(pick(['bus-stop-shelter', 'park-bench', 'fire-hydrant']), s * 8.4, z0 - r() * CL, 1, s > 0 ? -Math.PI / 2 : Math.PI / 2); }
      if (r() < 0.6) { const s = side(); P('oak-tree', s * (8.8 + r()), z0 - r() * CL, 6 + r() * 2); }
      // uzak ışıklı bloklar
      for (const s of [-1, 1]) { const v = Math.floor(r() * 6); items.push({ block: v, x: s * (90 + r() * 60), z: z0 - r() * CL, ry: Math.PI / 2 }); }
    }
    // sokak lambaları
    if (th === 'city' || th === 'village' || th === 'snow') for (const s of [-1, 1]) { const z = z0 - (s > 0 ? 4 : 24); P('street-light', s * 6.75, z, 7.2, -s * Math.PI / 2); items.push({ glow: true, x: s * 6.06, y: 7.02, z }); /* kol yola bakar, ışık tam lamba başının altında */ }
    // levhalar
    if (k % 3 === 1 || k % 25 === 3) {
      const nameIdx = this.signDefs.findIndex(d => d[0] === 'name'); const i = k % 25 === 3 ? nameIdx : Math.floor(r() * this.signDefs.length);
      const s = k % 25 === 3 ? 1 : (r() < 0.75 ? 1 : -1), big = this.signDefs[i][0] === 'name' || this.signDefs[i][0] === 'dir';
      items.push({ sign: i, x: s * 7.9, z: z0 - 30, big, ry: s > 0 ? -0.25 : 0.25 });
    }
    return items;
  }

  rebuildInstances(minK, maxK) {
    for (let k = minK; k <= maxK; k++) if (!this.chunks.has(k)) this.chunks.set(k, this.chunkProps(k));
    for (const k of this.chunks.keys()) if (k < minK - 1 || k > maxK + 1) this.chunks.delete(k);
    const m = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    this.props.begin(); const CT = this.contacts, nearK = Math.min(maxK, minK + (this.geri ? 9 : 5)); CT.begin();
    const signN = this.signInst.map(() => 0); let poleN = 0, postN = 0; const bN = (this.bVariants || []).map(() => 0); const glows = [];
    for (let k = minK; k <= maxK; k++) { if (k === nearK) this.props.mark(); for (const it of this.chunks.get(k) || []) {
      if (it.name) { if (this.props.add(it.name, it.x, it.y || 0, it.z, it.h, it.ry) && k <= nearK) this.contact(it); }
      else if (it.post) { if (postN < 400) { m.makeTranslation(it.x, 0, it.z); this.posts.setMatrixAt(postN++, m); } }
      else if (it.glow) glows.push(it.x, it.y, it.z);
      else if (it.sign !== undefined) {
        const im = this.signInst[it.sign]; if (signN[it.sign] >= 30) continue;
        qt.setFromAxisAngle(up, it.ry); pos.set(it.x + (it.big ? 0.45 : 0), it.big ? 2 : 2.1, it.z + 0.05); m.compose(pos, qt, one); im.setMatrixAt(signN[it.sign]++, m);
        for (const dx of it.big ? [0, 0.9] : [0]) { if (poleN >= 60) break; pos.set(it.x + dx, 0, it.z); m.compose(pos, qt, new THREE.Vector3(1, it.big ? 2.2 : 2.3, 1)); this.poles.setMatrixAt(poleN++, m); }
      } else if (it.block !== undefined) {
        const b = this.bVariants[it.block]; if (bN[it.block] >= 60) continue; qt.setFromAxisAngle(up, it.ry); pos.set(it.x, 0, it.z); m.compose(pos, qt, one); b.im.setMatrixAt(bN[it.block]++, m);
      }
    } }
    this.props.end(); CT.end();
    if (this.cones) { let n = 0; for (let i = 0; i < glows.length && n < 40; i += 3) this.cones.setMatrixAt(n++, m.makeTranslation(glows[i], glows[i + 1] - 0.1, glows[i + 2])); this.cones.count = n; this.cones.instanceMatrix.needsUpdate = true; }
    this.signInst.forEach((im, i) => { im.count = signN[i]; im.instanceMatrix.needsUpdate = true; });
    this.poles.count = poleN; this.poles.instanceMatrix.needsUpdate = true;
    this.posts.count = postN; this.posts.instanceMatrix.needsUpdate = true;
    (this.bVariants || []).forEach((b, i) => { b.im.count = bN[i]; b.im.instanceMatrix.needsUpdate = true; });
    if (this.glow) { const a = this.glowGeo.attributes.position; a.array.fill(0); a.array.set(glows.slice(0, 1800)); a.needsUpdate = true; this.glowGeo.setDrawRange(0, Math.min(600, glows.length / 3)); }
  }

  // ağaç/ev dibindeki temas gölgesi
  contact(it) {
    const t = propReady(it.name); if (!t || it.name === 'grass-clump' || it.name === 'sunflower') return; const k = it.h / t.size.y, tree = /tree|cactus|bush/.test(it.name), r = Math.max(t.size.x, t.size.z) * k * (tree ? 0.42 : 0.68), y = it.y || 0;
    this.contacts.add(it.x, y, it.z, Math.max(0.5, r), it.h, (this.heightAt(it.x + 1, it.z) - y), (this.heightAt(it.x, it.z + 1) - y), tree);
  }
  // gerçek yansıma: göl görünürken ya da ıslak şehir yolunda (iki karede bir)
  reflect(camera, hide, on) {
    const P = this.planar; if (!P) return; let show = this.theme === 'city', pz = camera.position.z;
    for (const m of this.lakeMesh) if (m.visible && m.position.z - m.userData.r < pz + 10 && m.position.z + m.userData.r > pz - 230) show = true;
    if (!on || !show) { GU.uRefOn.value = 0; return; }
    if (this.refN++ % 2 === 0 || !GU.uRefOn.value) { this.props.limit(true); P.render(this.engine.renderer, this.scene, camera, this.lakes ? LAKE_Y : 0.01, [this.road, ...this.lakeMesh, this.contacts.a, ...(this.contacts.b ? [this.contacts.b] : []), ...(this.lakes ? [] : [this.terrain]), ...hide], 240); this.props.limit(false); }
    GU.uRefOn.value = 1;
  }

  update(pz, camera, dt) {
    this.t += dt; GU.uTime.value = this.t % 1000;
    for (const m of this.lakeMesh) { m.position.z = -m.userData.c - Math.round((-pz + 60 - m.userData.c) / PERIOD) * PERIOD; m.visible = Math.abs(m.position.z - pz + 90) < 420; }
    this.terrain.position.z = Math.round(pz / PERIOD) * PERIOD;
    this.road.position.z = Math.round(pz / 12) * 12 - this.roadLen / 2 + (this.geri ? 252 : 120);
    for (const c of this.curbs) c.position.z = this.road.position.z;
    for (const c of this.rails) c.position.z = this.road.position.z;
    const s = this.sun; s.target.position.set(0, 0, pz - 22); s.position.copy(s.target.position).addScaledVector(this.sunDir, 120);
    const ck = Math.floor(-pz / this.chunkLen), range = this.engine.quality.range;
    const minK = ck - (this.geri ? 5 : 1), maxK = ck + Math.ceil(range / this.chunkLen), key = minK + ':' + maxK;
    if (key !== this.lastKey) { this.lastKey = key; this.rebuildInstances(minK, maxK); }
  }

  dispose() {
    this.envRT?.dispose(); this.contacts.dispose(); this.planar?.dispose(); GU.uRefOn.value = 0; GU.uRef.value = null; if (this.dome) { this.dome.geometry.dispose(); this.dome.material.dispose(); } for (const m of this.lakeMesh) m.geometry.dispose(); this.lakeMat?.dispose(); if (this.cones) { this.cones.geometry.dispose(); this.cones.material.dispose(); }
    // örnekleme tamponları ve bu dünyaya ait doku/malzemeler (paylaşılan model malzemeleri hariç)
    this.scene.traverse(o => {
      if (o.isInstancedMesh) o.dispose();
      if ((o.isInstancedMesh && !o.userData.shared) || o === this.glow) { const m = o.material; if (m && !m.userData?.shared) { for (const k of ['map', 'emissiveMap']) if (m[k] && !m[k].userData?.shared) m[k].dispose(); } }
    });
    this.glowGeo?.dispose(); this.poles?.geometry.dispose();
    this.terrain.geometry.dispose(); this.terrain.material.dispose(); this.road.material.map?.dispose(); this.road.material.normalMap?.dispose(); this.road.material.roughnessMap?.dispose();
  }
}
