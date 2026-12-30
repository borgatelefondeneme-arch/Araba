// Yüksek poligonlu glTF araç modelleri: yükleme, boya rengi değiştirme, tekerlek döndürme
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { assetURL } from './assets.js';
import { makeBlobShadow } from './textures.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Grab3D modelleri: CC0 (grab3d.com). CarConcept: Khronos glTF Sample Assets, CC-BY 4.0 (Darmstadt Graphics Group / Eric Chadwick).
export const MODELS = {
  'hatchback': { file: 'hatchback.glb' },
  '1990s-sports-car': { file: '1990s-sports-car.glb' },
  '1990s-off-roader': { file: '1990s-off-roader.glb' },
  '1990s-pickup-truck': { file: '1990s-pickup-truck.glb' },
  'police-car': { file: 'police-car.glb', fixed: true },
  'muscle-car': { file: 'muscle-car.glb' },
  'rally-car': { file: 'rally-car.glb' },
  'monster-truck': { file: 'monster-truck.glb' },
  'fire-truck': { file: 'fire-truck.glb', fixed: true },
  'concept': { file: 'CarConcept.glb', concept: true },
  'concept-race': { file: 'CarConcept-race.glb', concept: true }, // yarış için: iç mekân yok, 48 bin üçgen
  // trafik
  '1990s-taxi': { file: '1990s-taxi.glb', fixed: true },
  'delivery-van': { file: 'delivery-van.glb' },
  'ice-cream-truck': { file: 'ice-cream-truck.glb', fixed: true },
  'compact-car': { file: 'compact-car.glb' },
  'electric-car': { file: 'electric-car.glb' },
  '1990s-suv': { file: '1990s-suv.glb' },
  'coupe': { file: 'coupe.glb' },
  'convertible': { file: 'convertible.glb' },
};
export const TRAFFIC_MODELS = ['compact-car', '1990s-taxi', 'delivery-van', 'ice-cream-truck', 'electric-car', '1990s-suv', 'coupe', 'convertible'];
export const LOW_TRAFFIC = ['compact-car', 'coupe', 'electric-car', 'convertible', '1990s-taxi'];

const manager = new THREE.LoadingManager(); manager.setURLModifier(assetURL);
const loader = new GLTFLoader(manager); loader.setMeshoptDecoder(MeshoptDecoder);
// claude.ai yayınında .glb sunulmadığı için sayfa TURBO_FMT='json' ayarlar (glTF + ayrı dokular)
const FMT = () => window.TURBO_FMT || 'glb';
const cache = new Map();

export function loadModel(key) {
  if (!MODELS[key]) key = 'hatchback';
  if (cache.has(key)) return cache.get(key);
  const name = MODELS[key].file.replace(/\.glb$/, '');
  const p = loadGLTF('models', name).then(g => prepare(key, g.scene));
  cache.set(key, p);
  p.catch(() => cache.delete(key));
  return p;
}
// claude.ai sayfası data:/blob: indirmelerine izin vermeyebilir: geometri .txt (base64), dokular ayrı .jpg/.png
// Genel glTF yükleyici (araçlar 'models', çevre 'env'): sayfa türüne göre glb / json / parçalar
export function loadGLTF(dir, name) {
  return FMT() === 'parts' ? loadParts(dir, name) : loader.loadAsync(`${dir}/${name}.${FMT()}`);
}
async function loadParts(dir, name) {
  const [json, b64] = await Promise.all([fetch(`${dir}/${name}.json`).then(r => r.json()), fetch(`${dir}/${name}.geo.txt`).then(r => r.text())]);
  const bin = Uint8Array.from(atob(b64.trim()), c => c.charCodeAt(0));
  const enc = new TextEncoder().encode(JSON.stringify(json));
  const jl = (enc.length + 3) & ~3, bl = (bin.length + 3) & ~3, total = 12 + 8 + jl + 8 + bl;
  const out = new Uint8Array(total), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); out.fill(0x20, 20, 20 + jl); out.set(enc, 20);
  dv.setUint32(20 + jl, bl, true); dv.setUint32(24 + jl, 0x004E4942, true); out.set(bin, 28 + jl);
  return loader.parseAsync(out.buffer, dir + '/');
}
// Yarış arabası: tekerlekler hariç gövde parçaları malzeme başına birleştirilir (çizim sayısı ~4 kat azalır)
function buildMerged(key, color, opts) {
  const car = buildCarFull(key, color, opts);
  const ud = car.userData, wheelSet = new Set(); for (const w of ud.wheels) w.obj.traverse(o => wheelSet.add(o));
  car.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(ud.body.matrixWorld).invert();
  const groups = new Map(), alias = new Map(), remove = [];
  ud.body.traverse(o => {
    if (!o.isMesh || wheelSet.has(o) || Array.isArray(o.material) || (o.name === 'fabrika_kanat' && !opts.noShadow)) return; // oyuncunun kanadı garajdaki seçime göre gizlenir
    const mat = o.material, mk = (mat.name || '').replace(/\.\d+$/, '') + '|' + mat.uuid;
    const m = alias.get(mk) || (alias.set(mk, mat), mat);
    const g = toFloat(o.geometry); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    (groups.get(m) || groups.set(m, []).get(m)).push(g); remove.push(o);
  });
  for (const o of remove) o.parent.remove(o);
  for (const [mat, list] of groups) { const mg = mergeGeometries(list, false); if (!mg) continue; mg.userData.own = true; const mesh = new THREE.Mesh(mg, mat); mesh.castShadow = !opts.noShadow; mesh.receiveShadow = true; ud.body.add(mesh); }
  return car;
}
// Yarışta kullanılacak (hafif) model anahtarı
export const raceModel = (key) => (MODELS[key + '-race'] ? key + '-race' : key);
export const preloadModels = (keys) => Promise.all([...new Set(keys)].map(loadModel));
const ready = new Map();

// Modelde direksiyonu kırık çizilmiş ön teker (Konsept X) dönerken yalpalar: gerçek dingil bulunur, teker düz basılır
function dingilDuzelt(o, axis) {
  o.updateWorldMatrix(true, true); const inv = o.parent.matrixWorld.clone().invert(), M = new THREE.Matrix4(), pts = [];
  o.traverse(m => { if (!m.isMesh) return; const a = m.geometry.attributes.position, st = Math.max(1, Math.floor(a.count / 900)); M.multiplyMatrices(inv, m.matrixWorld); for (let i = 0; i < a.count; i += st) pts.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(M)); });
  if (pts.length < 20) return; const c = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length), Y = new THREE.Vector3(0, 1, 0);
  const en = (d) => { let lo = 1e9, hi = -1e9; for (const p of pts) { const q = p.dot(d); if (q < lo) lo = q; if (q > hi) hi = q; } return hi - lo; }; let n = axis.clone(), best = en(n);
  for (let step = 0.6; step > 0.004; step *= 0.6) for (let k = 0; k < 24; k++) { const a = k / 12 * Math.PI, t1 = Y.clone().cross(n).normalize(), t2 = n.clone().cross(t1), d = n.clone().addScaledVector(t1, Math.cos(a) * step).addScaledVector(t2, Math.sin(a) * step).normalize(), g = en(d); if (g < best) { best = g; n = d; } }
  if (n.dot(axis) < 0) n.negate(); const deg = n.angleTo(axis) * 57.3; if (deg < 3 || deg > 50) return;
  const q = new THREE.Quaternion().setFromUnitVectors(n, axis); o.position.sub(c).applyQuaternion(q).add(c); o.quaternion.premultiply(q); o.updateWorldMatrix(false, true);
}

const griler = new Map();
// ince panel aralıklarında bozuk normaller göğü beyaz leke gibi yansıtmasın: şüpheli yerde yüzeyin gerçek yönü kullanılır
function panelDuzelt(m) {
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
  float pSapma; { vec3 gn = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ); pSapma = smoothstep( .5, .93, dot( gn, normal ) ); normal = normalize( mix( gn, normal, pSapma ) ); nonPerturbedNormal = normal; }`).replace('#include <opaque_fragment>', 'outgoingLight *= mix( .42, 1., pSapma );\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'tk-panel'; return m;
}
// lastik her ışıkta renksizdir: sarı güneş, turuncu lamba ya da gece ışığı onu kahverengi/lacivert göstermez
export function lastikNotr(m) {
  if (m.onBeforeCompile.notr) return; const eski = m.onBeforeCompile, ek = m.customProgramCacheKey.bind(m), ad = ek();
  m.onBeforeCompile = function (s, r) { eski.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix( vec3( dot( outgoingLight, vec3( .25, .6, .15 ) ) ), outgoingLight, .1 );\n#include <opaque_fragment>'); };
  m.onBeforeCompile.notr = true; m.customProgramCacheKey = () => 'tk-notr' + ad; m.needsUpdate = true;
}
// boyanın içindeki siyah plastikler (çamurluk, tampon, ızgara): yansıma renksizleşir, paslı kahverengi görünmez
export function koyuNotr(m) {
  if (m.onBeforeCompile.koyu) return m; const eski = m.onBeforeCompile, ad = m.customProgramCacheKey();
  m.onBeforeCompile = function (s, r) { eski.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float kM = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), km = min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ), ky = ( 1. - smoothstep( .1, .16, kM ) ) * ( 1. - smoothstep( .45, .7, ( kM - km ) / max( kM, .012 ) ) ); outgoingLight = mix( outgoingLight, vec3( dot( outgoingLight, vec3( .25, .6, .15 ) ) ) * .8, ky * .92 ); }\n#include <opaque_fragment>'); };
  m.onBeforeCompile.koyu = true; m.customProgramCacheKey = () => 'tk-koyu' + ad; m.needsUpdate = true; return m;
}
function griDoku(t) { // lastik dokusu: mavi tonu alınır
  if (griler.has(t.source)) return griler.get(t.source); try { const s = Math.min(512, t.image.width), cv = document.createElement('canvas'); cv.width = s; cv.height = Math.max(1, Math.round(s * t.image.height / t.image.width)); const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(t.image, 0, 0, cv.width, cv.height); const id = x.getImageData(0, 0, cv.width, cv.height), d = id.data; for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.3 + d[i + 1] * 0.5 + d[i + 2] * 0.2, renkli = Math.max(d[i], d[i + 1], d[i + 2]) > 110; if (!renkli) { d[i] = l; d[i + 1] = l; d[i + 2] = l * 1.05; } } x.putImageData(id, 0, 0); const y = t.clone(); y.source = new THREE.Source(cv); y.needsUpdate = true; griler.set(t.source, y); return y; } catch { return t; }
}
function prepare(key, scene) {
  const meta = MODELS[key];
  const outer = new THREE.Group();
  const inner = new THREE.Group(); inner.rotation.y = Math.PI; // modeller +z'ye bakıyor, oyunda -z ileri
  inner.add(scene); outer.add(inner);
  scene.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const fix = (m) => {
      const n = (m.name || '').toLowerCase();
      if (meta.concept && m.transmission > 0) { // pahalı iletim (transmission) yerine hafif cam
        return new THREE.MeshPhysicalMaterial({ name: m.name, color: 0x101820, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.55, clearcoat: 1, envMapIntensity: 1.5, side: THREE.DoubleSide });
      }
      if (n.includes('body_pbr')) { // cilalı otomobil boyası görünümü
        return koyuNotr(new THREE.MeshPhysicalMaterial({ name: m.name, map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, roughness: 1, metalness: 1, side: m.side, clearcoat: 0.9, clearcoatRoughness: 0.06, envMapIntensity: 1.1 }));
      }
      if (meta.concept && /^paint/.test(n)) panelDuzelt(m); if (meta.concept && (n === 'mechanical' || !n)) { m.color.setScalar(n ? 0.13 : 0.03); if (n) m.metalness = 0.35; } // takla atarken altı tek parça siyah görünmesin
      if (/tire/.test(n) && !meta.concept && m.map?.image) { m.map = griDoku(m.map); m.envMapIntensity = 0.5; } if (/_(rim|hubcap)_x/.test(n)) { m.metalness = 0.75; m.roughness = 0.24; } /* jant göğü yansıtır */ if (n.includes('charcoal')) m.color.setRGB(0.04, 0.041, 0.046); // lastik lacivert değil siyah
      if (/_(tire|trim_charcoal|rubber_trim|hubcap_charcoal)|^tire/.test(n)) lastikNotr(m); else if (meta.concept && m.isMeshStandardMaterial && !n.includes('glass') && !/^paint/.test(n)) koyuNotr(m);
      if (n.includes('glass')) { m.envMapIntensity = 1.6; m.roughness = Math.min(m.roughness, 0.06); }
      return m;
    };
    o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material);
  });
  if (key === 'concept-race') inner.add(kabin());
  outer.updateMatrixWorld(true);
  if (key === '1990s-sports-car') scene.traverse(o => { if (!o.isMesh || !/_body$/.test(o.name)) return; const P = o.geometry.attributes.position, v = new THREE.Vector3(), M = o.matrixWorld, I = M.clone().invert(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); if (v.z > 1.955 && Math.min(Math.hypot(v.x - 0.42, v.y - 0.24), Math.hypot(v.x - 0.3, v.y - 0.24)) < 0.0415) { v.y += 0.075; v.z -= 0.05; v.applyMatrix4(I); P.setXYZ(i, v.x, v.y, v.z); } } P.needsUpdate = true; }); // egzoz uçları tampona yaslanır, altında asılı durmaz
  if (key === 'muscle-car') { const I = scene.matrixWorld.clone().invert(), fm = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.18, metalness: 0.1, emissive: 0xfff3d8, emissiveIntensity: 0.22 }), fg = new THREE.SphereGeometry(0.053, 16, 10); fg.scale(1, 1, 0.45); fm.name = 'far_cami'; for (const x of [-0.58, -0.4, 0.4, 0.58]) { const f = new THREE.Mesh(fg, fm); f.applyMatrix4(new THREE.Matrix4().makeTranslation(x, 0.61, Math.abs(x) > 0.5 ? -2.315 : -2.305).premultiply(I)); scene.add(f); } } // far camı gövde boyasıyla boyanmaz
  if (key === '1990s-sports-car') fabrikaKanat(scene);
  // tekerlekler: dönme ekseni = arabanın yan ekseni (dış uzayda +x), her tekerleğin ebeveyn uzayına çevrilir
  const wheels = [];
  const parentQ = new THREE.Quaternion();
  scene.traverse(o => {
    const n = o.name || '';
    if (/_wheel_[fr][lr]$/i.test(n) || /^Wheel(Front|Rear)[LR]$/.test(n)) {
      o.parent.getWorldQuaternion(parentQ);
      const axis = new THREE.Vector3(1, 0, 0).applyQuaternion(parentQ.clone().invert()).normalize();
      if (meta.concept) dingilDuzelt(o, axis);
      const box = new THREE.Box3().setFromObject(o);
      wheels.push({ name: n, axis, base: o.quaternion.clone(), r: (box.max.y - box.min.y) / 2 });
    }
  });
  const box = new THREE.Box3().setFromObject(outer);
  const size = box.getSize(new THREE.Vector3());
  outer.userData = {
    key, wheels, wr: wheels.length ? wheels[0].r : 0.35,
    halfW: Math.min(size.x / 2, 1.05), govW: size.x / 2, halfL: size.z / 2, height: size.y,
  };
  // boya rengi tespiti (Grab3D: doku atlasındaki baskın renk)
  if (!meta.concept && !meta.fixed) outer.userData.paint = detectPaint(scene);
  if (key === 'fire-truck') koyuKirmizi(scene);
  ready.set(key, outer);
  return outer;
}

// Şimşek GT'nin kendi kanadı gövdeden ayrılır: garajda başka kanat takılınca gizlenebilir
function fabrikaKanat(scene) {
  const L = []; scene.traverse(o => { if (o.isMesh && /_body_pbr/.test(o.material.name || '')) L.push(o); });
  for (const o of L) {
    const g = o.geometry, P = g.attributes.position, I = g.index, N = P.count; if (!I) continue; const v = new THREE.Vector3(), ata = Array.from({ length: N }, (_, i) => i), bul = (x) => { while (ata[x] !== x) { ata[x] = ata[ata[x]]; x = ata[x]; } return x; }, yer = new Map(), Y = new Float32Array(N), Z = new Float32Array(N);
    for (let i = 0; i < N; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); Y[i] = v.y; Z[i] = v.z; const k = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`; if (yer.has(k)) ata[bul(i)] = bul(yer.get(k)); else yer.set(k, i); }
    for (let i = 0; i < I.count; i += 3) { const a = bul(I.getX(i)); ata[bul(I.getX(i + 1))] = a; ata[bul(I.getX(i + 2))] = a; }
    const kutu = new Map(); for (let i = 0; i < N; i++) { const r = bul(i), k = kutu.get(r) || { y: 9, z: 9 }; k.y = Math.min(k.y, Y[i]); k.z = Math.min(k.z, Z[i]); kutu.set(r, k); }
    const govde = [], kanat = []; for (let i = 0; i < I.count; i += 3) { const k = kutu.get(bul(I.getX(i))); (k.y > 0.7 && k.z > 1.6 ? kanat : govde).push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); }
    if (!kanat.length || !govde.length) continue; const g2 = new THREE.BufferGeometry(); for (const a in g.attributes) g2.setAttribute(a, g.attributes[a]); g2.setIndex(kanat); g.setIndex(govde);
    const m = new THREE.Mesh(g2, o.material); m.name = 'fabrika_kanat'; m.castShadow = m.receiveShadow = true; o.updateMatrix(); o.matrix.decompose(m.position, m.quaternion, m.scale); o.parent.add(m);
  }
}
// itfaiye altın saat ışığında somona dönmesin: dokudaki kırmızılar koyulaşır ve doygunlaşır
function koyuKirmizi(scene) {
  const gor = new Map(); scene.traverse(o => { const m = o.isMesh && o.material, im = m?.map?.image; if (!im) return; if (gor.has(m.map)) { m.map = gor.get(m.map); return; }
    try { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const D = x.getImageData(0, 0, c.width, c.height), d = D.data;
      for (let i = 0; i < d.length; i += 4) { const r = d[i], k = r > 60 ? Math.min(1, Math.max(0, ((r - Math.max(d[i + 1], d[i + 2])) / r - 0.35) / 0.25)) : 0; if (k) { d[i] = r * (1 - 0.2 * k); d[i + 1] *= 1 - 0.7 * k; d[i + 2] *= 1 - 0.6 * k; } }
      x.putImageData(D, 0, 0); const t = m.map.clone(); t.image = c; t.source = new THREE.Source(c); t.needsUpdate = true; gor.set(m.map, t); m.map = t; } catch (e) { console.warn('itfaiye', e); } });
}
function bodyMaterial(scene) { let b = null; scene.traverse(o => { if (o.isMesh && (o.material.name || '').toLowerCase().includes('body_pbr')) b = o.material; }); return b; }
function rgb2hsv(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx]; }
function imgToCanvas(img, size) { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, size, size); return c; }
function detectPaint(scene) {
  const m = bodyMaterial(scene); if (!m || !m.map?.image) return null;
  const c = imgToCanvas(m.map.image, 96), d = c.getContext('2d').getImageData(0, 0, 96, 96).data;
  const bins = new Array(36).fill(0).map(() => ({ n: 0, r: 0, g: 0, b: 0 }));
  for (let i = 0; i < d.length; i += 4) {
    const [h, s, v] = rgb2hsv(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
    if (s < 0.22 || v < 0.25) continue;
    const bn = bins[Math.floor(h / 10) % 36]; bn.n++; bn.r += d[i]; bn.g += d[i + 1]; bn.b += d[i + 2];
  }
  const best = bins.reduce((a, b) => (b.n > a.n ? b : a));
  if (best.n < 50) return null;
  const r = best.r / best.n, g = best.g / best.n, b = best.b / best.n;
  return { rgb: [r, g, b], hsv: rgb2hsv(r / 255, g / 255, b / 255) };
}

// Belirli renk için boyanmış malzeme seti
// yarış modelinde iç mekân yok: camdan boş kabuk görünmesin diye koyu taban, panel ve koltuklar
function kabin() {
  const k = (w, h, l, x, y, z) => { const g = new THREE.BoxGeometry(w, h, l).toNonIndexed(); g.translate(x, y, -z); return g; };
  const L = [k(1.6, 0.6, 2.45, 0, 0.5, 0.12), k(1.4, 0.1, 0.4, 0, 0.83, -0.82), k(1.3, 0.12, 0.5, 0, 0.86, 1.12)];
  for (const x of [-0.4, 0.4]) L.push(k(0.5, 0.2, 0.17, x, 0.88, 0.3), k(0.26, 0.12, 0.11, x, 1.0, 0.34), k(0.5, 0.05, 0.5, x, 0.81, 0));
  const m = new THREE.Mesh(mergeGeometries(L, false), new THREE.MeshStandardMaterial({ name: 'Kabin', color: 0x1c2028, roughness: 0.75, metalness: 0.1 })); m.castShadow = false; m.receiveShadow = true; return m;
}
const paintCache = new Map();
function paintedMaterials(tpl, color) {
  const key = tpl.userData.key + color;
  if (paintCache.has(key)) return paintCache.get(key);
  const meta = MODELS[tpl.userData.key], map = new Map();
  const target = new THREE.Color(color);
  if (meta.concept) {
    tpl.traverse(o => { if (o.isMesh && /^Paint 1/.test(o.material.name)) { const m = o.material.clone(); m.color.copy(target); m.metalness = 0.6; m.roughness = 0.3; panelDuzelt(m); map.set(o.material, m); } });
  } else if (tpl.userData.paint) {
    const P = tpl.userData.paint, [ph, ps, pv] = P.hsv;
    const tr = target.clone().convertLinearToSRGB(), T = [tr.r * 255, tr.g * 255, tr.b * 255];
    const body = bodyMaterial(tpl);
    const size = Math.min(1024, body.map.image.width);
    const cv = imgToCanvas(body.map.image, size), ctx = cv.getContext('2d'), id = ctx.getImageData(0, 0, size, size), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const [h, s, v] = rgb2hsv(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
      let dh = Math.abs(h - ph); if (dh > 180) dh = 360 - dh;
      if (v < 0.36 && h > 195 && h < 265 && dh > 26) { const g = (d[i] * 0.3 + d[i + 1] * 0.5 + d[i + 2] * 0.2) * 0.75; d[i] = g; d[i + 1] = g; d[i + 2] = g * 1.06; continue; } // koyu lacivert çıta siyaha yakın gri
      if (dh > 26 || s < ps * 0.45) continue;
      const w = Math.min(1, (26 - dh) / 10) * Math.min(1, (s - ps * 0.45) / (ps * 0.3));
      const k = v / pv;
      for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * (1 - w) + Math.min(255, T[j] * k) * w;
    }
    ctx.putImageData(id, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.flipY = body.map.flipY; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const nb = koyuNotr(body.clone()); nb.map = t; map.set(body, nb);
    // boya renginde düz malzemeler (jant kapağı vb.)
    tpl.traverse(o => {
      if (!o.isMesh || map.has(o.material) || o.material.map) return;
      const c = o.material.color.clone().convertLinearToSRGB(); const [h, s] = rgb2hsv(c.r, c.g, c.b);
      let dh = Math.abs(h - ph); if (dh > 180) dh = 360 - dh;
      if (dh < 20 && s > 0.2) { const m = o.material.clone(); m.color.copy(target); map.set(o.material, m); }
    });
  }
  paintCache.set(key, map); return map;
}

// Boya kaplaması: parlak / metalik / mat / sedef / şeker / krom
const FIN = {
  metal: { metalness: 0.65, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04, dropMaps: true },
  matte: { metalness: 0.0, roughness: 0.78, clearcoat: 0, clearcoatRoughness: 0.5, dropMaps: true },
  pearl: { metalness: 0.25, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, iridescence: 1, iridescenceIOR: 1.35, dropMaps: true },
  candy: { metalness: 0.85, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.02, dropMaps: true },
  chrome: { metalness: 1, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02, dropMaps: true },
};
const finCache = new Map();
function finishMaterials(tpl, color, finish, base) {
  const key = tpl.userData.key + color + finish;
  if (finCache.has(key)) return finCache.get(key);
  const f = FIN[finish]; const out = new Map(base || []);
  if (!f) { finCache.set(key, out); return out; }
  tpl.traverse(o => {
    if (!o.isMesh) return;
    const orig = o.material, cur = out.get(orig) || orig, n = (orig.name || '');
    const isPaint = n.toLowerCase().includes('body_pbr') || /^Paint 1/.test(n) || (base && base.has(orig) && !n.toLowerCase().includes('body_pbr'));
    if (!isPaint || !cur.isMeshPhysicalMaterial && !cur.isMeshStandardMaterial) return;
    let m = cur.isMeshPhysicalMaterial ? cur.clone() : new THREE.MeshPhysicalMaterial({ map: cur.map, color: cur.color, normalMap: cur.normalMap });
    if (f.dropMaps) { m.metalnessMap = null; m.roughnessMap = null; }
    Object.assign(m, { metalness: f.metalness, roughness: f.roughness, clearcoat: f.clearcoat, clearcoatRoughness: f.clearcoatRoughness, iridescence: f.iridescence || 0 });
    if (f.iridescenceIOR) m.iridescenceIOR = f.iridescenceIOR;
    if (/_body_pbr/.test(n)) koyuNotr(m); m.needsUpdate = true; out.set(orig, m);
  });
  finCache.set(key, out); return out;
}

// Senkron örnek oluşturma (model önceden yüklenmiş olmalı)
// Trafik araçları: tüm parçalar malzeme başına TEK geometride birleştirilir (çizim sayısı 10-15 kat azalır)
const liteCache = new Map();
export function toFloat(g) {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const a = g.attributes[name]; if (!a) continue;
    const arr = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) arr[i * a.itemSize + k] = a.getComponent(i, k);
    out.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
  }
  if (g.index) out.setIndex(Array.from(g.index.array)); return out;
}
function buildLite(key, color) {
  const tpl = ready.get(key) || ready.get('hatchback'), ck = tpl.userData.key + '|' + color;
  if (!liteCache.has(ck)) {
    const base = color && color !== 'orig' ? paintedMaterials(tpl, color) : null;
    const root = tpl.clone(true); root.updateMatrixWorld(true);
    const groups = new Map();
    root.traverse(o => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material]; if (mats.length > 1) return;
      let mat = (base && base.get(o.material)) || o.material;
      const mk = (mat.name || '').replace(/\.\d+$/, '') + '|' + (mat.color ? mat.color.getHexString() : '') + '|' + (mat.map ? mat.map.uuid : '');
      if (!groups.alias) groups.alias = new Map(); if (groups.alias.has(mk)) mat = groups.alias.get(mk); else groups.alias.set(mk, mat); // aynı görünen tekrar malzemeleri birleştir
      const g = toFloat(o.geometry); g.applyMatrix4(o.matrixWorld);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (!g.attributes.normal) g.computeVertexNormals();
      (groups.get(mat) || groups.set(mat, []).get(mat)).push(g);
    });
    const parts = []; for (const [mat, list] of groups) { const m = mergeGeometries(list, false); if (m) parts.push({ geo: m, mat }); }
    liteCache.set(ck, { parts, ud: tpl.userData });
  }
  const { parts, ud } = liteCache.get(ck), car = new THREE.Group(), inner = new THREE.Group(); car.add(inner);
  for (const p of parts) inner.add(new THREE.Mesh(p.geo, p.mat));
  car.userData = { ...ud, wheels: [], body: inner };
  car.add(shadowBlob(ud));
  return car;
}

// Kameraya çok yaklaşan araç noktalı noktalı saydamlaşır: yandan geçen kamyon ekranı kapatmaz
const solma = new Map();
function yakinSol(car) {
  car.traverse(o => { const m = o.material; if (!o.isMesh || !m?.isMeshStandardMaterial) return;
    if (!solma.has(m)) { const c = m.clone(); c.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  { float yk = length( vViewPosition ); if ( yk < 2.3 && fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) > smoothstep( .9, 2.3, yk ) ) discard; }'); }; c.customProgramCacheKey = () => 'yakin'; if (/_(tire|trim_charcoal|rubber_trim|hubcap_charcoal)|^Tire/.test(m.name || '')) lastikNotr(c); else if (/_body_pbr/.test(m.name || '')) koyuNotr(c); solma.set(m, c); }
    o.material = solma.get(m); }); return car;
}
export function buildCar(key, color, opts = {}) {
  if (opts.yakin) { const { yakin, ...q } = opts; return yakinSol(buildCar(key, color, q)); }
  if (opts.lite && !opts.wheels) { try { return buildLite(key, color); } catch (e) { console.warn('lite', e); } }
  if (opts.merge) { try { return buildMerged(key, color, opts); } catch (e) { console.warn('merge', e); } }
  return buildCarFull(key, color, opts);
}
function buildCarFull(key, color, opts = {}) {
  const tpl = ready.get(key) || ready.get('hatchback') || ready.values().next().value;
  const car = tpl.clone(true);
  const base = color && color !== 'orig' ? paintedMaterials(tpl, color) : null;
  const mats = opts.finish && opts.finish !== 'gloss' ? finishMaterials(tpl, color || 'orig', opts.finish, base) : base;
  car.traverse(o => {
    if (!o.isMesh) return;
    if (mats && mats.has(o.material)) o.material = mats.get(o.material);
    if (opts.noShadow || opts.lite) o.castShadow = false;
    if (opts.lite) o.receiveShadow = false;
  });
  const byName = {}; car.traverse(o => { if (o.name) byName[o.name] = o; });
  const wheels = tpl.userData.wheels.map(w => ({ obj: byName[w.name], axis: w.axis, base: w.base, r: w.r })).filter(w => w.obj);
  car.userData = { ...tpl.userData, wheels, body: car.children[0] };
  if (opts.lite) { const sh = shadowBlob(tpl.userData); car.add(sh); }
  return car;
}
// bu arabaya özel üretilmiş geometri ve ad yazısı bırakılır (paylaşılan modeller kalır)
export function carBirak(car) {
  if (!car) return; const mods = car.getObjectByName('mods'); mods?.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  car.traverse(o => { if (o.isMesh && o.geometry.userData.own) o.geometry.dispose(); if (o.isSprite && o.material.map?.userData.en) { o.material.map.dispose(); o.material.dispose(); } });
}
// gövdenin arka (yon 1) ya da ön (yon -1) yüzeyi: far ve alev havada durmasın. Model başına bir kez hesaplanır.
const YUZEY = new Map(), ray = new THREE.Raycaster();
export function yuzeyZ(car, x, y, yon = 1) {
  const u = car.userData, k = `${u.key}|${x.toFixed(2)}|${y.toFixed(2)}|${yon}`; if (YUZEY.has(k)) return YUZEY.get(k);
  car.updateMatrixWorld(true); const o = car.localToWorld(new THREE.Vector3(x, y, yon * 9)), h = car.localToWorld(new THREE.Vector3(x, y, 0)).sub(o).normalize(); ray.set(o, h); ray.far = 12;
  const m = []; u.body.traverse(q => { if (q.isMesh && q.visible) m.push(q); }); let z = null; try { const v = ray.intersectObjects(m, false)[0]; if (v) z = car.worldToLocal(v.point.clone()).z; } catch { /* yüzey bulunamazsa sabit yer kullanılır */ }
  if (z !== null && Math.abs(z) < u.halfL * 0.5) z = null; YUZEY.set(k, z); return z;
}
export function isLoaded(key) { return ready.has(key); }

const _q = new THREE.Quaternion();
export function spinWheels(car, dist) {
  for (const w of car.userData.wheels) { _q.setFromAxisAngle(w.axis, -dist / w.r); w.obj.quaternion.copy(w.base).premultiply(_q); }
}

// trafik araçları için ucuz yumuşak gölge
let blobTex = null;
function shadowBlob(ud) {
  if (!blobTex) blobTex = makeBlobShadow();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ud.halfW * 2.6, ud.halfL * 2.4), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.03; return m;
}
