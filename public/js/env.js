// Çevre modelleri (ağaç, ev, ahır, lamba, bariyer...): yükleme, boyut normalizasyonu, örnekleme (instancing)
import * as THREE from 'three';
import { loadGLTF, toFloat } from './cars.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patch } from './gfx.js';

// h: hedef yükseklik aralığı (m). Grab3D modelleri (CC0).
export const PROPS = {
  'oak-tree': { h: [7, 10] }, 'apple-tree': { h: [4.5, 6] }, 'cypress-tree': { h: [9, 13] }, 'olive-tree': { h: [4, 5.5] },
  'bush': { h: [1.2, 2] }, 'cottage-house': { h: [6, 7], big: 1 }, 'stone-house': { h: [6, 7], big: 1 }, 'farmhouse': { h: [7, 8], big: 1 },
  'barn': { h: [8, 9], big: 1 }, 'windmill': { h: [12, 14], big: 1 }, 'silo': { h: [11, 13], big: 1 }, 'hay-bale': { h: [1.4, 1.6] },
  'hay-bale-stack': { h: [1.6, 1.9] }, 'wooden-fence': { h: [1.1, 1.2] }, 'village-well': { h: [3, 3.4] }, 'sunflower': { h: [1.6, 2.1] },
  'cow': { h: [1.5, 1.6] }, 'power-pole': { h: [9, 10] }, 'pine-tree': { h: [9, 14] }, 'spruce-tree': { h: [10, 16] },
  'birch-tree': { h: [9, 12] }, 'autumn-tree': { h: [7, 9] }, 'tree-stump': { h: [0.6, 0.8] }, 'log-cabin': { h: [6, 7], big: 1 },
  'boulder-rock-set': { h: [1.6, 3] }, 'cactus': { h: [3, 5] }, 'barrel-cactus': { h: [1, 1.4] }, 'palm-tree': { h: [8, 11] },
  'rocky-outcrop': { h: [5, 9] }, 'adobe-house': { h: [6, 7], big: 1 }, 'small-rock-set': { h: [0.6, 1] }, 'snowy-pine-tree': { h: [9, 14] },
  'snowy-cabin': { h: [6, 7], big: 1 }, 'alpine-chalet': { h: [9, 10], big: 1 }, 'snowman': { h: [1.9, 2.2] },
  'apartment-building': { h: [22, 26], big: 1 }, 'high-rise-apartment': { h: [45, 60], big: 1 }, 'office-tower': { h: [40, 55], big: 1 },
  'skyscraper': { h: [60, 80], big: 1 }, 'shop-front': { h: [10, 12], big: 1 }, 'corner-shop': { h: [12, 14], big: 1 },
  'street-light': { h: [7, 7.5] }, 'bus-stop-shelter': { h: [2.6, 2.8] }, 'fire-hydrant': { h: [0.8, 0.9] }, 'traffic-light': { h: [4.5, 5] },
  'park-bench': { h: [0.9, 1] }, 'guard-rail': { h: [0.8, 0.85] }, 'traffic-cone': { h: [0.75, 0.75] }, 'road-barrier': { h: [1.05, 1.05] },
  'construction-barrier': { h: [1.1, 1.1] }, 'jersey-barrier': { h: [0.95, 0.95] }, 'traffic-barrel': { h: [1.05, 1.05] }, 'grass-clump': { h: [0.5, 0.9] },
};
export const THEME_PROPS = {
  village: ['oak-tree', 'apple-tree', 'cypress-tree', 'olive-tree', 'bush', 'cottage-house', 'stone-house', 'farmhouse', 'barn', 'windmill', 'silo', 'hay-bale', 'wooden-fence', 'village-well', 'sunflower', 'cow', 'power-pole', 'street-light', 'grass-clump'],
  forest: ['pine-tree', 'spruce-tree', 'birch-tree', 'autumn-tree', 'tree-stump', 'log-cabin', 'boulder-rock-set', 'bush', 'grass-clump', 'small-rock-set'],
  desert: ['cactus', 'barrel-cactus', 'palm-tree', 'rocky-outcrop', 'adobe-house', 'small-rock-set', 'boulder-rock-set', 'power-pole'],
  snow: ['snowy-pine-tree', 'snowy-cabin', 'alpine-chalet', 'snowman', 'boulder-rock-set', 'street-light'],
  city: ['apartment-building', 'high-rise-apartment', 'office-tower', 'skyscraper', 'shop-front', 'corner-shop', 'street-light', 'bus-stop-shelter', 'fire-hydrant', 'traffic-light', 'park-bench', 'oak-tree'],
};
export const OBSTACLE_PROPS = ['traffic-cone', 'road-barrier', 'construction-barrier', 'jersey-barrier', 'traffic-barrel', 'hay-bale', 'tree-stump', 'boulder-rock-set', 'snowman'];

const cache = new Map();
// kayalardaki yeşil yosun ve çimli taban: çölde kum, karda kar rengine döner
const YOSUN = { value: new THREE.Vector4(0, 0, 0, 0) }; export const yosunRengi = (tema) => YOSUN.value.set(...({ desert: [0.60, 0.43, 0.25, 1], snow: [0.80, 0.86, 0.95, 1] }[tema] || [0, 0, 0, 0]));
function kayaMalzeme(m) {
  m.onBeforeCompile = (s) => { s.uniforms.uYosun = YOSUN; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uYosun;').replace('#include <map_fragment>', '#include <map_fragment>\n { float ye = smoothstep( .015, .07, diffuseColor.g - max( diffuseColor.r, diffuseColor.b ) ) * uYosun.a; diffuseColor.rgb = mix( diffuseColor.rgb, uYosun.rgb * ( .72 + dot( diffuseColor.rgb, vec3( .3, .6, .1 ) ) * .9 ), ye ); }'); };
  m.customProgramCacheKey = () => 'tk-kaya'; m.needsUpdate = true;
}
let Q = { normals: true, propShadows: true };
export function setPropQuality(q) { Q = q; }
// Model şablonu: alt parçalar (geometri+malzeme+yerel matris), taban merkezli normalizasyon bilgisi
export function loadProp(name) {
  if (cache.has(name)) return cache.get(name);
  const p = loadGLTF('env', name).then(g => {
    const root = g.scene; root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
    const parts = [];
    root.traverse(o => { if (o.isMesh) { const mats = Array.isArray(o.material) ? o.material : [o.material]; for (const m of mats) { m.userData.shared = true; if (!Q.normals && m.normalMap) { m.normalMap = null; m.needsUpdate = true; } for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (m[k]) m[k].userData.shared = true; } parts.push({ geometry: o.geometry, material: o.material, local: o.matrixWorld.clone() }); } });
    // tabanı (0,0,0)'a, merkezi eksene getir
    const base = new THREE.Matrix4().makeTranslation(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    for (const pt of parts) pt.local.premultiply(base);
    if (/rock|rocky/.test(name)) for (const m of new Set(parts.map(p => p.material))) if (m.isMeshStandardMaterial) kayaMalzeme(m);
    // yaprak ve kar: ışık içinden süzülür (8. madde)
    if (!Q.lite && /tree|bush|grass|sunflower|snow|chalet/.test(name)) for (const m of new Set(parts.map(p => p.material))) if (m.isMeshStandardMaterial && !m.transparent) patch(m, 'leaf', '', Q);
    return { name, parts: bakeSolids(parts, THEME_PROPS.city.includes(name) && PROPS[name].big ? size : null), size, root };
  });
  cache.set(name, p); p.catch(() => cache.delete(name));
  return p;
}
export const loadProps = (names) => Promise.all([...new Set(names)].map(n => loadProp(n).catch(e => { console.warn('prop', n, e); return null; })));
const ready = new Map();
export async function preloadProps(names) { const r = await loadProps(names); for (const t of r) if (t) ready.set(t.name, t); return r.filter(Boolean).length; }
export const propReady = (n) => ready.get(n);

// Dokusuz, düz renkli parçaları köşe rengine çevirip TEK parçada birleştir (model başına çizim sayısı ~5 kat azalır)
let solidMat = null, cityMat = null;
// gece şehri: pencerelerin bir kısmı içeriden aydınlık (her binada başka pencereler)
function cityMaterial() {
  if (cityMat) return cityMat; const m = cityMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05 }); m.userData.shared = true; m.customProgramCacheKey = () => 'tk-pencere';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIsik;').replace('#include <color_vertex>', `#include <color_vertex>
      vIsik = vec3( 0. ); if ( color.r < - .5 ) { float bh = 0.;
      #ifdef USE_INSTANCING
        bh = fract( sin( floor( instanceMatrix[ 3 ].x ) * 3.71 + floor( instanceMatrix[ 3 ].z ) * 1.37 ) * 91.7 );
      #endif
        float h = fract( - color.r + bh ), k = fract( h * 37. ); if ( color.r < - 2.5 ) h = .1; vColor.rgb = vec3( .05, .09, .16 ); vIsik = h < .44 ? mix( vec3( 1., .52, .17 ), vec3( 1., .74, .42 ), k ) * ( .55 + .5 * k ) : vec3( .012, .02, .04 ); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIsik;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vIsik;');
  }; return m;
}
const t0 = (parts) => { const b = new THREE.Box3(), q = new THREE.Box3(); for (const p of parts) { p.geometry.computeBoundingBox(); b.union(q.copy(p.geometry.boundingBox).applyMatrix4(p.local)); } return b.getCenter(new THREE.Vector3()); };
function bakeSolids(parts, city) {
  const keep = [], solids = [];
  for (const p of parts) {
    const m = p.material;
    if (Array.isArray(m) || m.map || m.transparent || (m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0)) keep.push(p); else solids.push(p);
  }
  if (solids.length < 2) return parts;
  try {
    const geos = solids.map(p => {
      const g = toFloat(p.geometry); g.applyMatrix4(p.local); g.deleteAttribute('uv');
      if (!g.attributes.normal) g.computeVertexNormals();
      if (city && /window_glass|win_glass|glass_blue/.test(p.material.name)) { const P = g.attributes.position, N = g.attributes.normal, u = city.y * 0.006; g.computeBoundingBox(); const m = t0(parts); for (let i = 0; i < P.count; i++) { const x = N.getX(i), z = N.getZ(i), y = x * (P.getX(i) - m.x) + z * (P.getZ(i) - m.z) < 0 ? -u : u; P.setX(i, P.getX(i) + x * y); P.setZ(i, P.getZ(i) + z * y); } } // cam duvarla aynı düzlemde kalıp yarım görünmesin
      const n = g.attributes.position.count, c = new Float32Array(n * 3), col = p.material.color || new THREE.Color(1, 1, 1);
      const cam = city && /window_glass|win_glass|glass_blue/.test(p.material.name), vitrin = city && /display_back/.test(p.material.name), P = g.attributes.position, hu = city ? city.y / (/apartment-b/.test(p.material.name) ? 14 : /shop/.test(p.material.name) ? 7 : 26) : 1;
      let grp = null; if (cam) { const ix = g.index ? g.index.array : null, nT = (ix ? ix.length : n) / 3, par = new Map(), key = (i) => `${Math.round(P.getX(i) / hu * 40)},${Math.round(P.getY(i) / hu * 40)},${Math.round(P.getZ(i) / hu * 40)}`, find = (a) => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; }, ks = Array.from({ length: n }, (_, i) => key(i)); for (const k of ks) par.set(k, k); for (let t = 0; t < nT; t++) { const a = find(ks[ix ? ix[t * 3] : t * 3]), b = find(ks[ix ? ix[t * 3 + 1] : t * 3 + 1]), d = find(ks[ix ? ix[t * 3 + 2] : t * 3 + 2]); par.set(b, a); par.set(find(d), a); }
        const sum = new Map(); for (let i = 0; i < n; i++) { const r = find(ks[i]), q = sum.get(r) || [0, 0, 0, 0]; q[0] += P.getX(i); q[1] += P.getY(i); q[2] += P.getZ(i); q[3]++; sum.set(r, q); } grp = ks.map(k => { const q = sum.get(find(k)), h = Math.sin(Math.floor(q[0] / q[3] / hu) * 12.9 + Math.floor(q[1] / q[3] / hu) * 78.2 + Math.floor(q[2] / q[3] / hu) * 37.7) * 4375.5; return h - Math.floor(h); }); }
      for (let i = 0; i < n; i++) { if (cam || vitrin) { c[i * 3] = vitrin ? -3 : -1 - grp[i]; continue; } c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
    });
    const merged = mergeGeometries(geos, false); if (!merged) return parts;
    solidMat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05 });
    solidMat.userData.shared = true;
    if (city) for (const k of keep) if (/shop_glass/.test(k.material.name)) { k.material.emissive = new THREE.Color(1, 0.66, 0.32); k.material.emissiveIntensity = 1.1; k.material.opacity = 0.5; } // vitrinler ışıklı
    return [...keep, { geometry: merged, material: city ? cityMaterial() : solidMat, local: new THREE.Matrix4() }];
  } catch (e) { console.warn('bake', e); return parts; }
}

// Tek bir sahne nesnesi (engeller için): hedef yükseklik/genişliğe ölçekli klon
export function propObject(name, { h, w } = {}) {
  const t = ready.get(name); if (!t) return null;
  const g = new THREE.Group();
  let s = h ? h / t.size.y : 1; if (w) s = Math.min(s, w / Math.max(t.size.x, 0.01));
  for (const p of t.parts) { const m = new THREE.Mesh(p.geometry, p.material); m.matrixAutoUpdate = false; m.matrix.copy(p.local); m.castShadow = true; m.receiveShadow = true; const holder = new THREE.Group(); holder.add(m); g.add(holder); }
  g.scale.setScalar(s); g.userData.size = t.size.clone().multiplyScalar(s);
  return g;
}

// Örnekleme (instancing) havuzu: her modelin her alt parçası için bir InstancedMesh
export class PropInstancer {
  constructor(scene, cap = 64) { this.scene = scene; this.cap = cap; this.sets = new Map(); }
  ensure(name) {
    if (this.sets.has(name)) return this.sets.get(name);
    const t = ready.get(name); if (!t) return null;
    const cap = PROPS[name]?.big ? Math.ceil(this.cap / 3) : name === 'grass-clump' || name === 'sunflower' ? this.cap * 6 : name === 'guard-rail' ? 160 : this.cap;
    const meshes = t.parts.map(p => { const im = new THREE.InstancedMesh(p.geometry, p.material, cap); im.userData.shared = true; im.castShadow = !!Q.propShadows && name !== 'grass-clump' && name !== 'sunflower'; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; this.scene.add(im); return { im, local: p.local }; });
    const set = { t, meshes, cap, n: 0 }; this.sets.set(name, set); return set;
  }
  // yer dolunca kapasite büyür: karlı dağda ve geriye bakan çekimde ağaçlar eksik kalmasın
  buyut(s) {
    if (s.cap >= this.cap * 8) return false; const cap = s.cap * 2;
    for (const mm of s.meshes) { const a = mm.im, b = new THREE.InstancedMesh(a.geometry, a.material, cap); b.instanceMatrix.array.set(a.instanceMatrix.array); b.userData = a.userData; b.castShadow = a.castShadow; b.receiveShadow = a.receiveShadow; b.frustumCulled = false; b.layers.mask = a.layers.mask; b.renderOrder = a.renderOrder; this.scene.remove(a); this.scene.add(b); a.dispose(); mm.im = b; }
    s.cap = cap; return true;
  }
  begin() { for (const s of this.sets.values()) s.n = 0; }
  mark() { for (const s of this.sets.values()) s.near = s.n; } // yakın örneklerin sayısı (yansımada yalnızca bunlar çizilir)
  limit(on) { for (const s of this.sets.values()) for (const mm of s.meshes) mm.im.count = on ? Math.min(s.n, s.near ?? s.n) : s.n; }
  add(name, x, y, z, height, ry = 0) {
    const s = this.ensure(name); if (!s || (s.n >= s.cap && !this.buyut(s))) return false;
    const k = height / s.t.size.y;
    _q.setFromAxisAngle(_up, ry); _p.set(x, y, z); _s.set(k, k, k); _m.compose(_p, _q, _s);
    for (const mm of s.meshes) { _m2.multiplyMatrices(_m, mm.local); mm.im.setMatrixAt(s.n, _m2); }
    s.n++; return true;
  }
  end() { for (const s of this.sets.values()) for (const mm of s.meshes) { mm.im.count = s.n; mm.im.instanceMatrix.needsUpdate = true; mm.im.computeBoundingSphere?.(); } }
}
const _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
