// Yarış: oyuncu fiziği, kontroller, çarpışma, kamera, HUD, çok oyunculu hayalet arabalar
import * as THREE from 'three';
import { World } from './world.js';
import { TrackView } from './track.js';
import { buildCar, spinWheels, raceModel, carBirak, yuzeyZ, lastikNotr } from './cars.js';
import { applyMods, animateMods } from './mods.js';
import { ROAD, makeBlobShadow, makeLabel } from './textures.js';
import { sfx, engineStart, engineSet, engineStop } from './audio.js';
import { GU, Spray, Tracks, headBeams } from './gfx.js';

import { Kamera } from './kamera.js';

const $ = (id) => document.getElementById(id);
const G = 30, HAFIF = new Set(['cones', 'snowman', 'hay', 'barrels']); // çarpınca uçan hafif engeller
let _glow = null;
function glowTex() { if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); _glow = new THREE.CanvasTexture(c); return _glow; }

// kazanınca konfeti (yalnız CSS, oyunu yavaşlatmaz)
function konfeti() {
  const k = document.createElement('div'), R = ['#ffd54f', '#ff6d00', '#40c4ff', '#00e676', '#ff4081', '#ffffff']; k.className = 'konfeti';
  for (let i = 0; i < 54; i++) { const p = document.createElement('i'), r = Math.random; p.style.cssText = `left:${(r() * 100).toFixed(1)}%;background:${R[i % 6]};animation-delay:${(r() * 1.1).toFixed(2)}s;animation-duration:${(2.2 + r() * 1.6).toFixed(2)}s;--sx:${(r() * 120 - 60).toFixed(0)}px;--dn:${(360 + r() * 900).toFixed(0)}deg;width:${(6 + r() * 6).toFixed(0)}px`; k.appendChild(p); }
  document.body.appendChild(k); setTimeout(() => k.remove(), 5200);
}
const hsvCss = ([h, s, v]) => { const l = v * (1 - s / 2), d = Math.min(l, 1 - l); return `hsl(${Math.round(h)} ${Math.round((d ? (v - l) / d : 0) * 100)}% ${Math.round(l * 100)}%)`; };
// ilerleme çubuğundaki nokta: rakibin araba rengi, canlı tonda
const noktaRenk = (c) => { const q = {}; new THREE.Color(/^#/.test(c) ? c : '#e53935').getHSL(q, THREE.SRGBColorSpace); if (q.s < 0.2) return q.l > 0.45 ? '#ffffff' : '#1b2029'; return `hsl(${Math.round(q.h * 360)} ${Math.round(Math.max(q.s, 0.8) * 100)}% ${Math.round(THREE.MathUtils.clamp(q.l, 0.42, 0.56) * 100)}%)`; };
// ekrandaki parmaklar: yükleme ekranında ya da önceki yarışta basılmış parmak yeni yarışta da gaz sayılır
const PARMAK = { n: 0, x: 0, y: 0, id: null, hedef: null };
{ const say = (e) => { PARMAK.n = e.touches.length; const t = e.touches[0]; if (t) { PARMAK.x = t.clientX; PARMAK.y = t.clientY; PARMAK.id = t.identifier; PARMAK.hedef = t.target; } }, W = { capture: true, passive: true };
  addEventListener('touchstart', (e) => { say(e); const h = e.target; if (h && h.id !== 'touch') { const bit = (q) => { say(q); if (!q.touches.length) { h.removeEventListener('touchend', bit); h.removeEventListener('touchcancel', bit); } }; h.addEventListener('touchend', bit); h.addEventListener('touchcancel', bit); } }, W); // hedefi silinen parmak da sayılır
  for (const a of ['touchmove', 'touchend', 'touchcancel']) addEventListener(a, say, W); }

export class Race {
  constructor(engine, opts) {
    this.engine = engine; this.o = opts;
    const { level, carDef, color, stats } = opts;
    this.level = level; this.stats = stats; this.mp = !!opts.mp;
    this.world = new World(engine, level.theme, opts.seed);
    this.scene = this.world.scene;
    this.track = new TrackView(this.scene, level, opts.seed); this.track.yerY = (x, z) => Math.max(0, this.world.heightAt(x, z)); if (this.world.T.night) this.track.gece = (c) => this.geceIsik(c, 0.7);
    // sinema görünümü: bölgeye özel renk, parlama, güneş huzmesi (gfx.js / post.js)
    const T = this.world.T; engine.renderer.toneMapping = THREE.CustomToneMapping; engine.renderer.toneMappingExposure = T.look * 16 + T.exposure;
    this.fx = { look: T.look, exposure: T.exposure, bloom: T.bloom, bloomT: T.bloomT ?? 1.15, vig: 0.24, sunDir: this.world.sunDir, shafts: T.shafts, boxes: [], shutter: 1 };
    this.tracks = new Tracks(); GU.uTr.value = this.tracks.tex; GU.uTD0.value = this.tracks.d0; GU.uTD1.value = this.tracks.d1;
    this.spray = new Spray(this.scene, level.theme, engine.quality, this.world.sunDir, this.world.sunCol);
    this.camera = new THREE.PerspectiveCamera(62, engine.aspect, 0.3, 6000);
    // oyuncu arabası
    this.car = buildCar(raceModel(carDef.type), color, { finish: opts.custom?.finish, merge: true });
    if (!engine.quality.propShadows) this.car.traverse(o => { if (o.isMesh) o.castShadow = o.geometry.index ? o.geometry.index.count < 30000 : true; }); this.scene.add(this.car);
    try { applyMods(this.car, opts.custom || {}, opts.upg || {}); } catch (e) { console.warn('mods', e); }
    if (T.head && !engine.quality.lite) this.beams = headBeams(this.car, T.head * (T.night ? 0.42 : 0.3));
    if (this.world.T.night) { this.benIsik = this.geceIsik(this.car, 1, true).material; // gece farları
      const hl = this.farIsik = new THREE.SpotLight(0xfff1d6, 60, 70, 0.45, 1, 1.2); hl.position.set(0, 0.9, -this.car.userData.halfL); hl.target.position.set(0, 0, -this.car.userData.halfL - 25);
      this.car.add(hl); this.car.add(hl.target);
    }
    this.lastikTon(!!this.world.T.night);
    this.halfW = this.car.userData.halfW; this.halfL = this.car.userData.halfL; this.gW = Math.min(this.car.userData.govW || this.halfW, 1.45); // gW: gövdenin gerçek yarı eni
    { const k = this.car.getObjectByName('spoiler'), b = k ? new THREE.Box3().setFromObject(k) : null; this.kanatY = b ? b.max.y : 0; this.tW = Math.max(this.car.userData.govW || this.halfW, b ? (b.max.x - b.min.x) / 2 : 0); this.tH = Math.max(this.car.userData.height || 1.4, this.kanatY); this.tL = Math.max(this.halfL, b ? b.max.z : 0); } // kamera kanadın üstünden bakar
    { const n = this.car.getObjectByName('neon')?.children[0]; if (n) { n.material.polygonOffset = true; n.material.polygonOffsetFactor = 0; n.material.polygonOffsetUnits = -40; this.scene.add(n); this.neonYer = n; } }
    { const q = this.car.userData.wheels.map(w => { const v = this.car.worldToLocal(w.obj.getWorldPosition(new THREE.Vector3())); return [v.z, w.r]; }).sort((a, b) => a[0] - b[0])[0]; this.onTeker = q ? { z: q[0], r: q[1] } : { z: -this.halfL * 0.6, r: 0.34 }; }
    if (this.world.T.night) { this.dolgu = new THREE.PointLight(0x9fc4ff, 17, 16, 1.6); this.scene.add(this.dolgu); }
    const shadowTex = makeBlobShadow();
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(this.halfW * 2.6, this.halfL * 2.4), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.85 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.02; this.scene.add(blob); this.blob = blob;
    // nitro alevleri
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x3d8bff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
    this.flames = [];
    const agiz = (x) => { const L = [0.34, 0.42, 0.5, 0.58].map(y => [y, yuzeyZ(this.car, x, y)]).filter(q => q[1] !== null), m = Math.max(...L.map(q => q[1])), q = L.find(q => q[1] > m - 0.1); return q ? [q[0], Math.min(q[1], this.halfL)] : [0.3, this.halfL]; }; // alev tampondan çıkar, havada durmaz
    const alev = (R, L) => { const g = new THREE.ConeGeometry(R, L, 14, 4, true), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(Math.max(0, 0.5 - p.getY(i) / L) ** 1.6, i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }; flameMat.vertexColors = true;
    for (const x of [-0.35, 0.35]) { const [y, z] = agiz(x), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x7fb4ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(0.62); s.position.set(x, y, z + 0.1); s.visible = false; this.car.add(s); this.flames.push(s); s.userData.k = 0.62;
      const f = new THREE.Mesh(alev(0.16, 1.25), flameMat); f.rotation.x = Math.PI / 2; f.position.set(x, y, z + 0.46); f.visible = false; this.car.add(f); this.flames.push(f); }
    const core = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const x of [-0.35, 0.35]) { const [y, z] = agiz(x), f = new THREE.Mesh(alev(0.08, 0.62), core); f.rotation.x = Math.PI / 2; f.position.set(x, y, z + 0.2); f.visible = false; this.car.add(f); this.flames.push(f); }
    // kalkan baloncuğu
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshPhysicalMaterial({ color: 0x80deea, transparent: true, opacity: 0.22, roughness: 0, clearcoat: 1, emissive: 0x00bcd4, emissiveIntensity: 0.4, depthWrite: false }));
    this.bubble.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  diffuseColor.a *= mix( .22, 3., pow( 1. - abs( dot( normal, normalize( vViewPosition ) ) ), 2.2 ) );'); }; // içi saydam, kenarı parlak
    this.bubble.scale.set(this.halfW * 1.5, 1.4, this.halfL * 1.3); this.bubble.position.y = 0.8; this.bubble.visible = false; this.car.add(this.bubble);
    // hız çizgileri (rüzgar parçacıkları)
    const N = 160, pos = new Float32Array(N * 6);
    this.windGeo = new THREE.BufferGeometry(); this.windGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); this.windGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    this.wind = new THREE.LineSegments(this.windGeo, new THREE.LineBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.wind.frustumCulled = false; this.scene.add(this.wind); this.windP = Array.from({ length: N }, () => this.newWind(true));

    // durum
    this.state = opts.waitGo ? 'wait' : 'countdown'; this.cd = opts.countdown ?? 3.2; this.lastBeep = 4; this.waitT = 0;
    this.dist = 0; this.speed = 0; this.lane = 1; this.prevLane = 1; this.x = 0; this.y = 0; this.vy = 0; this.onRamp = null;
    this.time = 0; this.starsGot = 0; this.diamondsGot = 0; this.crashes = 0;
    this.maxHearts = 1 + Math.floor(stats.armor / 2); this.hearts = this.maxHearts;
    this.nitro = 0.35; this.nitroT = 0; this.magnetT = 0; this.shieldT = 0; this.invT = 0; this.shake = 0; this.endT = 0;
    this.remotes = new Map(); this.sendT = 0;
    // yeni oyun döngüsü
    this.mode = this.mp ? 'mp' : (level.mode || 'race');
    this.steerMode = opts.steerMode || 'free'; this.tx = 0; this.keyDir = 0;
    this.score = 0; this.combo = 0; this.comboT = 0; this.shock = 0.3; this.boostT = 0; this.trick = null; this.nearMisses = 0;
    this.rivals = []; this.police = []; this.finishedOrder = [];
    if (this.mode === 'race') this.makeRivals(opts.rivals || []);
    if (this.mode === 'police') { this.makePolice(); this.maxHearts = Math.max(3, this.maxHearts); this.hearts = this.maxHearts; }
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 56), new THREE.MeshBasicMaterial({ color: 0x80d8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.4; ring.visible = false; this.scene.add(ring); this.ring = ring; this.ringT = 0;
    this.shock = 0.5; this.lastRank = 0; this.finalBanner = false; this.kazaKur();
    if (this.mp) { // herkes ayrı yerden, yan yana başlar
      const ids = (opts.players || []).map(p => p.id).sort(), n = Math.max(2, ids.length), i = Math.max(0, ids.indexOf(opts.myId)); this.lane = i % 3;
      this.x = this.tx = this.steerMode === 'lane' ? ROAD.lanes[this.lane] : n > 5 ? [-3.6, 0, 3.6][i % 3] : n === 2 ? [-2, 2][i] : -4.4 + 8.8 * i / (n - 1); if (n > 5 && i < 3) this.dist = 5.5;
    }
    this.isik = []; this.car.traverse(o => { const m = o.material; if (o.isMesh && m?.isMeshStandardMaterial && !m.transparent && !this.isik.some(q => q.m === m)) this.isik.push({ m, e: m.emissive.clone(), i: m.emissiveIntensity }); }); // darbe parlaması
    this.touching = false; this.autoGas = !matchMedia('(pointer: coarse)').matches; // dokunmatikte: basılı tut = gaz
    // dikiz aynası (polis ve yarış modlarında): küçük hedefe 3 karede bir çizilir, her karede ekrana yapıştırılır
    if (false) { // dikiz aynası kaldırıldı (telefonda yavaşlatıyordu)
      this.mirrorRT = new THREE.WebGLRenderTarget(360, 120);
      this.mirrorCam = new THREE.PerspectiveCamera(48, 3, 0.5, 170);
      this.mirrorScene = new THREE.Scene(); this.mirrorOrtho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const mt = this.mirrorRT.texture; mt.repeat.x = -1; mt.offset.x = 1; mt.wrapS = THREE.RepeatWrapping; // aynada sağ-sol ters
      this.mirrorScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: mt, depthTest: false })));
      this.mirrorN = 0;
    }
    if (this.mp) for (const p of opts.players || []) if (p.id !== opts.myId) this.addRemote(p);

    // takılma olursa kaliteyi kendiliğinden düşür
    engine.onSlow = (n) => {
      if (n === 1) { this.world.sun.castShadow = false; if (this.spray.air) this.spray.air.visible = false; if (this.world.cones) this.world.cones.visible = false; if (this.beams) this.beams.traverse(o => { o.layers.set(5); }); }
      else if (n === 2) { engine.quality.range = Math.min(engine.quality.range, 150); engine.quality.props = Math.min(engine.quality.props, 0.35); engine.quality.grass = 0; this.world.chunks.clear(); this.world.lastKey = ''; opts.onDegrade?.(); }
      else if (n === 3 && engine.pr > 0.6) { engine.pr = 0.6; engine.resize(); }
    };
    this.kam = new Kamera(this, opts.kamera); this.world.geri = this.kam.geri;
    this.bindInput();
    this.hudInit();
    engineStart();
  }

  newWind(init) { return { x: (Math.random() < 0.5 ? -1 : 1) * (2.6 + Math.random() * 6), y: 0.5 + Math.random() * 5, z: -(init ? Math.random() * 60 : 60), l: 1 + Math.random() * 3 }; }

  addRemote(p) {
    const car = buildCar(p.model || 'hatchback', p.color || 'orig', this.hafif()), renk = ['#40c4ff', '#ffd54f', '#69f0ae', '#ea80fc', '#ff8a80'][this.remotes.size % 5]; if (this.world.T.night) this.geceIsik(car); // çubuktaki nokta ve ad aynı renk: arabalar aynı renkse de karışmaz
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeLabel(p.name, renk), depthTest: false, transparent: true }));
    label.scale.set(2.8, 0.7, 1); label.position.y = car.userData.height + 1.2; car.userData.label = label; label.renderOrder = 10; label.layers.set(1); car.add(label);
    car.visible = false; this.scene.add(car);
    this.mpVar = true; this.remotes.set(p.id, { id: p.id, name: p.name, color: p.color, renk, car, d: 0, x: 0, y: 0, s: 0, rd: 0, rx: 0, has: false, finished: false });
    this.hudMarkers();
  }
  remoteState(m) {
    const r = this.remotes.get(m.id); if (!r) return;
    r.d = m.d; r.x = m.x; r.y = m.y; r.s = m.s; r.ht = this.time; if (!r.has) { r.rd = m.d; r.rx = m.x; } r.has = true;
  }
  mpBitti(r) { return r.finished || (r.rd >= this.level.length && (r.d >= this.level.length || this.time - (r.ht ?? -9) < 0.5)); } // haberi kesilen rakibin tahmini konumu bitiş sayılmaz
  removeRemote(id) { const r = this.remotes.get(id); if (r) { if (r.finished) this.mpOnde = true; if (!r.finished && this.state === 'run') this.popText(`${r.name} yarıştan çıktı`); this.scene.remove(r.car); this.remotes.delete(id); this.hudMarkers(); } }

  // ---------- Kontroller ----------
  bindInput() {
    const el = $('touch');
    let sx = 0, sy = 0, st = 0, used = false, vUsed = false, kaydi = false, yonS = 0, lx = 0, ly = 0, lt = 0, fiske = 0; const iz = []; this._stx = 0;
    const roadW = 10.6;
    // Birden çok parmak: direksiyon tek parmaktadır. Öteki parmak ancak belirgin kayarsa direksiyonu devralır; başlangıç noktası o an sıfırlanır, araba fırlamaz
    const pm = this.pm = new Map(); let pid = null; const kim = (t) => t.identifier ?? 'm', devral = (id, x, y) => { pid = id; sx = lx = x; sy = ly = y; lt = performance.now(); used = vUsed = kaydi = false; this._stx = this.tx; iz.length = 0; };
    this.onTS = (e) => { this.touching = true; if (e.touches) for (const id of [...pm.keys()]) if (id === 'm' || ![...e.touches].some(q => q.identifier === id)) pm.delete(id); // kaçırılan bırakma
      for (const t of e.changedTouches || [e]) { const id = kim(t); pm.set(id, { x: t.clientX, y: t.clientY, t: performance.now() }); if (pid === null || !pm.has(pid) || pid === id) { devral(id, t.clientX, t.clientY); st = lt; } } };
    this.onTM = (e) => {
      if (e.type === 'mousemove' && !(e.buttons & 1)) return;
      if (e.cancelable) e.preventDefault();
      let t = null; for (const q of e.changedTouches || [e]) { const id = kim(q), p = pm.get(id); if (id === pid) t = q; else if (p && Math.hypot(q.clientX - p.x, q.clientY - p.y) > 14) { const o = pm.get(pid); if (o) { o.x = lx; o.y = ly; } devral(id, q.clientX, q.clientY); t = null; break; } }
      if (!t) return;
      const dx = t.clientX - sx, dy = t.clientY - sy, th = Math.min(innerWidth, innerHeight) * 0.06;
      const now = performance.now(), ara = now - lt, vx = (t.clientX - lx) / Math.max(1, ara), durdu = ara > 90 || Math.hypot(t.clientX - lx, t.clientY - ly) / Math.max(1, ara) < 0.12; lx = t.clientX; ly = t.clientY; lt = now;
      if (vUsed && durdu) { vUsed = false; sx = t.clientX; sy = t.clientY; this._stx = this.tx; return; } // fiskeden sonra parmak kalkmadan direksiyona devam
      // havadayken hızlı yatay fiske = takla
      if (this.taklaya && Math.abs(vx) > 1.2 && !this.trick && !this.bek) { this.doTrick(Math.sign(vx)); if (this.trick || this.bek) { used = kaydi = true; yonS = Math.sign(vx); const q = iz.find(a => now - a[0] < 170); if (q) this.tx = q[1]; fiske = now + 180; } } // takla fiskesi direksiyon sayılmaz
      if (now < fiske) { sx = t.clientX; this._stx = this.tx; return; }
      iz.push([now, this.tx]); if (iz.length > 24) iz.shift();
      // dikey fiske: yukarı = zıpla, aşağı = nitro
      if (!vUsed && Math.abs(dy) > th * 1.3 && Math.abs(dy) > Math.abs(dx) * 1.6) { vUsed = true; if (dy < 0) this.jump(); else this.useNitro(); return; }
      if (this.steerMode === 'free') { if (!vUsed) this.tx = THREE.MathUtils.clamp(this._stx + dx * roadW / (Math.min(innerWidth, 900) * 0.75), -5.1, 5.1); }
      else if (used && (durdu || Math.sign(vx) === -yonS)) { used = false; sx = t.clientX; sy = t.clientY; } // parmak kalkmadan yeni kaydırma
      else if (!used && Math.abs(dx) > th && Math.abs(dx) > Math.abs(dy)) { used = kaydi = true; yonS = dx > 0 ? 1 : -1; this.steer(yonS); }
    };
    this.onTE = (e) => {
      this.touching = !!(e.touches && e.touches.length);
      for (const t of e.changedTouches || [e]) { const id = kim(t), p = pm.get(id), ben = id === pid; pm.delete(id);
        if (this.steerMode === 'lane' && p && (ben ? !kaydi && !vUsed && performance.now() - st < 350 : performance.now() - p.t < 350)) this.steer(t.clientX < innerWidth / 2 ? -1 : 1);
        if (ben) { pid = null; const k = [...pm.keys()].pop(), q = k !== undefined && [...(e.touches || [])].find(z => z.identifier === k); if (q) { devral(k, q.clientX, q.clientY); st = -9999; } } } // kalan parmak, durduğu yerden devam eder
    };
    if (PARMAK.n > 0) { this.touching = true; pm.set(PARMAK.id, { x: PARMAK.x, y: PARMAK.y, t: -9999 }); devral(PARMAK.id, PARMAK.x, PARMAK.y); st = -9999; }
    const dis = PARMAK.n > 0 && PARMAK.hedef !== el ? PARMAK.id : null; // yükleme ekranında başlayan dokunuşun olayları oyun alanına gelmez
    this.onDis = (e) => { if (dis === null) return; const t = [...e.changedTouches].find(q => q.identifier === dis); if (!t || t.target === el) return; if (e.type === 'touchmove') this.onTM({ type: 'touchmove', changedTouches: [t] }); else { this.onTE({ touches: e.touches, changedTouches: [t] }); this.disBitir?.(); } };
    if (dis !== null) { const h = PARMAK.hedef, A = ['touchmove', 'touchend', 'touchcancel']; for (const a of A) h.addEventListener(a, this.onDis, { passive: true }); this.disBitir = () => { for (const a of A) h.removeEventListener(a, this.onDis); this.disBitir = null; }; }
    this.onKey = (e) => {
      const k = e.key.toLowerCase(), down = e.type === 'keydown', esc = k === 'escape' || k === 'p';
      if (this.paused) { if (!down) this.keyDir = 0; else if (esc && !e.repeat) this.o.onResume?.(); return; }
      if (k === ' ' || k.startsWith('arrow')) e.preventDefault(); // odakta kalan düğmeye basmasın
      if (k === 'arrowleft' || k === 'a' || k === 'arrowright' || k === 'd') {
        const dir = (k === 'arrowleft' || k === 'a') ? -1 : 1;
        if (this.steerMode === 'lane') { if (down && !e.repeat) { if (this.taklaya) this.doTrick(dir); else this.steer(dir); } }
        else { if (down) { this.keyDir = dir; if (this.taklaya && !e.repeat) this.doTrick(dir); } else if (this.keyDir === dir) this.keyDir = 0; }
        return;
      }
      if (!down || e.repeat) return;
      if (k === 'arrowup' || k === 'w' || k === ' ') this.jump();
      else if (k === 'arrowdown' || k === 's' || k === 'shift') this.useNitro();
      else if (k === 'q' || k === 'e') this.useShock();
      else if (esc) this.o.onPause?.();
    };
    el.addEventListener('touchstart', this.onTS, { passive: true }); el.addEventListener('touchmove', this.onTM, { passive: false }); el.addEventListener('touchend', this.onTE); el.addEventListener('touchcancel', this.onTE);
    el.addEventListener('mousedown', this.onTS); el.addEventListener('mousemove', this.onTM); el.addEventListener('mouseup', this.onTE);
    addEventListener('keydown', this.onKey); addEventListener('keyup', this.onKey);
    this.onNitroBtn = (e) => { e.stopPropagation(); e.preventDefault(); this.gazT = this.time + 0.8; this.useNitro(); };
    $('nitro-btn').addEventListener('pointerdown', this.onNitroBtn);
    this.onShockBtn = (e) => { e.stopPropagation(); e.preventDefault(); this.gazT = this.time + 0.8; this.useShock(); };
    $('shock-btn').addEventListener('pointerdown', this.onShockBtn);
  }
  unbindInput() {
    this.disBitir?.();
    const el = $('touch');
    el.removeEventListener('touchstart', this.onTS); el.removeEventListener('touchmove', this.onTM); el.removeEventListener('touchend', this.onTE); el.removeEventListener('touchcancel', this.onTE);
    el.removeEventListener('mousedown', this.onTS); el.removeEventListener('mousemove', this.onTM); el.removeEventListener('mouseup', this.onTE);
    removeEventListener('keydown', this.onKey); removeEventListener('keyup', this.onKey); $('nitro-btn').removeEventListener('pointerdown', this.onNitroBtn); $('shock-btn').removeEventListener('pointerdown', this.onShockBtn);
  }
  steer(dir) {
    if (this.state !== 'run') return;
    const nl = Math.max(0, Math.min(2, this.lane + dir));
    if (nl !== this.lane) { this.prevLane = this.lane; this.lane = nl; this.tx = ROAD.lanes[nl]; if (this.speed > 20 && Math.random() < 0.6) sfx.tires(); }
  }
  jump() { if (this.state !== 'run' || this.y > 0.05 || this.onRamp) return; this.vy = 9.5; this.zipladi = true; sfx.jump(); }
  useNitro() {
    if (this.state !== 'run' || this.nitroT > 0) return;
    if (this.nitro < 0.95) { const b = $('nitro-btn'); b.classList.remove('bos'); void b.offsetWidth; b.classList.add('bos'); return; } // daha dolmadı: düğme titrer
    this.nitroT = 2.6 + this.stats.nitro * 0.35; this.nitroDur = this.nitroT; sfx.nitro(); this.flash('rgba(64,196,255,.75)'); this.kam.olay('nitro'); this.popText('NİTRO!', 'buz'); if (this.time - (this.sokZ ?? -9) < 1.6) this.yazYan(0); for (const a of this.rivals) if (a.bas) a.nitroCd = Math.min(a.nitroCd, 1.3);
  }

  // ---------- HUD ----------
  hudInit() {
    $('hud').classList.remove('hidden', 'bitti'); $('hud-arka').className = ''; $('touch').classList.remove('hidden');
    $('hud-level').textContent = this.mp ? 'Birlikte Yarış' : `Bölüm ${this.level.n}`;
    $('hud-hearts').classList.toggle('hidden', this.mp || this.mode === 'race');
    $('countdown').textContent = ''; this.hudMarkers(); this.hudT = 0;
    $('hud').classList.toggle('pc', this.autoGas); document.body.classList.toggle('sakin', !this.kam.film);
    $('ipucu').style.transition = ''; $('mirror').classList.toggle('hidden', !this.mirrorRT); $('police-glow').style.opacity = 0; $('police-glow').classList.remove('on');
    $('hud-rank').textContent = ''; $('hud-rank').className = 'hud-rank'; $('banner').className = 'banner'; $('pop').className = ''; $('ipucu').classList.remove('on');
    $('gy-1').textContent = this.level.regionName || 'Turbo Köy'; $('gy-2').textContent = `${this.mp ? 'Birlikte Yarış' : `Bölüm ${this.level.n} · ${this.mode === 'police' ? 'Polis Kovalamacası' : 'Yarış'}`} `; { const s = document.createElement('i'); s.textContent = ' · ' + this.o.carDef.name; $('gy-2').appendChild(s); } this.sinema();
  }
  sinema(dt = 0) { const s = this.kam.sinema; if (this.world.T.night) { const e = this.scene, T = this.world.T, t = T.env * (s ? 2.1 : 1); e.environmentIntensity += (t - e.environmentIntensity) * (dt ? Math.min(1, dt * 4) : 1); } // gece çekimlerinde araba karanlıkta kalmasın
    const g = s && this.state !== 'finish' && this.state !== 'crashed', ad = !this.kam.film && (this.state === 'wait' || (this.state === 'countdown' && this.cd > 1.3)), so = this.state === 'countdown' && this.cd < 1.25, k = (s ? 1 : 0) + (g ? 2 : 0) + (ad ? 4 : 0) + (so ? 8 : 0); if (k === this._sin) return; this._sin = k; document.body.classList.toggle('adgoster', ad); $('giris-yazi').classList.toggle('son', so); document.body.classList.toggle('sinema', s); document.body.classList.toggle('giris', g); }
  // ilk bölümlerde yarış sırasında tek tek, kısa ipuçları
  ipucu() {
    const el = $('ipucu'); if (!this.o.acemi) return; const I = this._ip ||= { bitti: new Set(this.o.ogrendi || []), kaza: 0, simdi: null, t: 0, x: this.tx }, pc = this.autoGas, k = I.simdi;
    const kapat = (oldu) => { I.bitti.add(k); if (oldu) this.o.ogren?.(k); I.simdi = null; I.t = this.time; el.classList.remove('on'); };
    const on = (f, a, b) => this.track.active.some(e => e.alive && f(e) && e.z - this.dist > a && e.z - this.dist < b), rampa = e => e.kind === 'ramp', alcak = e => e.kind === 'obst' && e.h < 1.12 && Math.abs(e.x - this.x) < 2.4;
    if (this.sokAtti && !I.bitti.has('sok') && k !== 'sok') { I.bitti.add('sok'); this.o.ogren?.('sok'); }
    if (this.zipladi && !I.bitti.has('zipla') && k !== 'zipla') { I.bitti.add('zipla'); this.o.ogren?.('zipla'); }
    if (this.state !== 'run') { if (k) kapat(); return; }
    if (k) { const s = this.time - I.t, oldu = k === 'don' ? s > 1 && Math.abs(this.tx - I.x) > 1.4 : k === 'nitro' ? this.nitroT > 0 : k === 'sok' ? this.shock < 0.6 : k === 'takla' ? !!this.trick : this.y > 0.5 && !this.trick;
      const gecti = k === 'takla' ? this.y < 0.2 && !on(rampa, -8, 80) : k === 'zipla' ? !on(alcak, 1, 52) : false; // engel ya da rampa geride kaldıysa yazı hemen gider
      if (k === 'kalp') { if (s > 2.6 || this.crashes > I.kaza) { I.simdi = null; I.t = this.time; el.classList.remove('on'); } return; }
      if (oldu || s > 4.5 || (s > 0.3 && (gecti || this.crashes > I.kaza))) { if (!oldu && s <= 4.5) { I.simdi = null; I.t = this.time; el.classList.remove('on'); } else kapat(oldu); } return; }
    if (this.mode === 'police' && !I.kalp && this.runT > 0.4) { I.kalp = true; I.simdi = 'kalp'; I.kaza = this.crashes; I.t = this.time; el.textContent = '❤️❤️❤️ 3 canın var, polisten kaç!'; el.classList.add('on'); return; }
    if (this.runT < 1.2 || !this.gas || this.time - I.t < 1.2) return;
    const yaz = (ad, t) => { I.simdi = ad; I.kaza = this.crashes; I.t = this.time; I.x = this.tx; el.textContent = t; el.classList.add('on'); };
    if (!I.bitti.has('don')) yaz('don', pc ? '← → tuşlarıyla dön' : '👈 Parmağını kaydır, araba döner 👉');
    else if (!I.bitti.has('takla') && !(this.mode === 'police' && this.hearts < 2) && on(rampa, 12, 75)) yaz('takla', pc ? '🛫 Rampada uç, havada ← ya da →: TAKLA!' : '🛫 Rampada uç, havada yana kaydır: TAKLA!');
    else if (!I.bitti.has('sok') && this.shock >= 1 && !this.sokAtti && (on(e => e.kind === 'obst' || e.kind === 'traffic' || e.kind === 'crates', 8, 34) || this.police.some(p => Math.abs(this.dist - p.d) < 12))) yaz('sok', pc ? '💥 Q tuşuna bas: önündeki her şey uçsun!' : '💥 ŞOK düğmesine bas: hepsi uçsun!');
    else if (!I.bitti.has('nitro') && this.nitro >= 0.95 && this.nitroT <= 0) yaz('nitro', pc ? '🔥 Nitro doldu: Shift tuşuna bas!' : '🔥 Nitro doldu! Parmağını aşağı kaydır');
    else if (!I.bitti.has('zipla') && on(alcak, 18, 48)) yaz('zipla', pc ? '⬆️ Boşluk tuşu: ZIPLA!' : '⬆️ Parmağını yukarı kaydır: ZIPLA!');
  }
  hudMarkers() {
    const box = $('hud-markers'); box.innerHTML = '';
    for (const r of this.remotes.values()) { const m = document.createElement('div'); m.className = 'marker'; m.style.background = r.renk || r.color; m.title = r.name; m.id = 'mk-' + r.id; box.appendChild(m); }
    this.rivals?.forEach((a, i) => { const m = document.createElement('div'); m.className = 'marker rakip' + (a.renk === '#ffffff' ? ' ak' : ''); m.style.background = a.renk; m.id = 'mk-r' + i; box.appendChild(m); a.nokta = m; });
    const me = document.createElement('div'); me.className = 'marker me'; me.id = 'mk-me'; { const P = this.car?.userData.paint?.hsv, o = this.o.color; me.style.background = /^#/.test(o) ? o : P ? hsvCss(P) : this.o.carDef.id === 'police' ? '#1e3a8a' : '#e53935'; } box.appendChild(me);
  }
  setT(id, v) { this._hc ||= {}; if (this._hc[id] === v) return; this._hc[id] = v; $(id).textContent = v; } // sadece değişince yaz
  hud(dt) {
    this.hudT -= dt; if (this.hudT > 0) return; this.hudT = 0.1;
    this.setT('hud-stars', this.starsGot); this.setT('hud-diamonds', this.diamondsGot);
    this.setT('hud-speed', Math.round(this.speed * 3.6));
    this.setT('hud-hearts', '❤️'.repeat(Math.max(0, this.hearts)) + '🖤'.repeat(Math.max(0, this.maxHearts - this.hearts)));
    const p = Math.min(1, this.dist / this.level.length);
    $('hud-bar').style.transform = `scaleX(${p})`; $('mk-me').style.left = (p * 100) + '%';
    for (const r of this.remotes.values()) { const m = $('mk-' + r.id); if (m) m.style.left = Math.min(100, r.rd / this.level.length * 100) + '%'; }
    if (this.rivals.length) { // üst üste binen noktalar birkaç piksel aralanır
      const W = this._cubG === innerWidth ? this._cub : (this._cubG = innerWidth, this._cub = $('hud-markers').clientWidth || 300), ben = p * W, yer = (a) => a.d / this.level.length * W, S = [...this.rivals].sort((a, b) => a.d - b.d); let s = ben + 3;
      for (const a of S) if (a.nokta && a.d >= this.dist) { s = Math.max(yer(a), s + 9); a.nokta.style.left = Math.min(W, s) + 'px'; } s = ben - 3;
      for (const a of S.reverse()) if (a.nokta && a.d < this.dist) { s = Math.min(yer(a), s - 9); a.nokta.style.left = Math.max(0, s) + 'px'; }
    }
    this.arkadan();
    const nb = $('nitro-btn'); nb.style.setProperty('--fill', (this.nitroT > 0 ? this.nitroT / this.nitroDur : Math.min(1, this.nitro)) * 100 + '%');
    nb.classList.toggle('ready', this.nitro >= 0.95 && this.nitroT <= 0); nb.classList.toggle('active', this.nitroT > 0);
    let pw = ''; if (this.magnetT > 0) pw += `<span>🧲 ${Math.ceil(this.magnetT)}</span>`; if (this.shieldT > 0) pw += `<span>🛡️ ${Math.ceil(this.shieldT)}</span>`;
    if (pw !== this._pw) { this._pw = pw; document.body.classList.toggle('gucvar', !!pw); $('hud-power').innerHTML = pw; }
    // sıra / polis mesafesi, puan, kombo, şok
    if (this.mode === 'race') { const rank = this.place || 1 + this.rivals.filter(a => a.d > this.dist).length; this.setT('hud-rank', `${rank}/${this.rivals.length + 1}`); $('hud-rank').classList.toggle('first', rank === 1); }
    else if (this.mode === 'mp') { let k = 1; for (const r of this.remotes.values()) if (r.finished || r.rd > this.dist) k++; if (this.state !== 'finish') this.setT('hud-rank', `${k}/${this.remotes.size + 1}`); $('hud-rank').classList.toggle('first', k === 1); }
    else if (this.mode === 'police') {
      const g = this.policeGap ?? 99, yan = this.yanG = g < (this.yanG ? 8.5 : 6.5), sav = this.polisSavruk && this.state === 'run'; const buyuk = $('pop').classList.contains('go') && performance.now() - this.popT < 1400 && $('pop').textContent.startsWith('POLİS'); this.setT('hud-rank', buyuk ? (sav ? '💫' : yan ? '🚓' : `🚓 ${Math.round(Math.abs(this.policeGos ?? g))} m`) : sav ? '💫 SAVRULDU' : yan ? '🚓 YANINDA!' : this.policeAhead ? '🚓 ÖNÜNDE!' : `🚓 ${Math.round(this.policeGos ?? g)} m`); $('hud-rank').classList.toggle('soz', sav || yan || this.policeAhead); $('hud-rank').classList.toggle('danger', !sav && g < 11); // hep en yakın polis
      const pg = $('police-glow'), k = this.state !== 'run' ? 0 : THREE.MathUtils.clamp((13 - g) / 9, 0, 1); pg.classList.toggle('on', k > 0.02); pg.style.opacity = k * 0.8; // yalnız gerçekten yakındayken
    }
    if (this.mode === 'race' && this.state === 'run') {
      const rank = 1 + this.rivals.filter(a => a.d > this.dist).length;
      if (rank !== this._yeni) { this._yeni = rank; this._yeniT = this.time; } // yan yanayken yazı titremesin: yarım saniye kalıcı olmalı
      const af = this.siraAf; // ekrandaki sıra yazısı eskidiyse hemen düzelir ya da silinir
      if (af && rank !== af.n) { if (performance.now() - af.t < 1500 && $('banner').classList.contains('go')) { if (rank < af.n && this.y <= 0.6) { this.siraYaz(rank); this.lastRank = rank; } else $('banner').classList.remove('go'); } if (this.siraAf === af) this.siraAf = null; }
      if (this.lastRank && (this.time - this._yeniT < 0.3 || this.y > 0.6)) return this.hudSon(); // havadayken sıra yazısı inişi bekler
      if (this.lastRank && rank !== this.lastRank) {
        const yine = this.time - (this.yineT ?? -9) < 1.2 && !(rank === 1 && this.time - (this.liderT ?? -99) > 4); // aynı rakiple yan yana gidip gelirken yazı yağmaz, yalnız sayaç zıplar
        if (yine) { const h = $('hud-rank'); h.classList.remove('zip'); void h.offsetWidth; h.classList.add('zip'); }
        else if (rank < this.lastRank) { if (rank === 1) { this.kam.olay('lider'); this.liderT = this.time; } this.siraYaz(rank); sfx.power(); }
        else { const who = this.rivals.find(a => a.d > this.dist && a.d - this.dist < 15); this.gecN = rank; this.popText(`${who ? who.name : 'Rakip'} seni geçti!`); }
      }
      this.lastRank = rank;
    }
    this.hudSon();
  }
  siraYaz(n) { if (this.state === 'run' && this.level.length - this.dist < Math.max(45, this.speed * 1.3)) { if (n === 1) { const h = $('hud-rank'); h.classList.remove('lider'); void h.offsetWidth; h.classList.add('lider'); clearTimeout(this.lidZ); this.lidZ = setTimeout(() => h.classList.remove('lider'), 1100); } return; } /* bitiş pankartının üstüne yazı binmez, sayaç altın parlar */ const g = this.sonGec && this.time - this.sonGec.t < 2 ? this.sonGec.txt : ''; this.siraAf = { n, t: performance.now() }; this.banner(n === 1 ? 'LİDERSİN! 🏆' : `${n}. SIRAYA YÜKSELDİN!`, 'iyi', g); }
  // arkadan yaklaşan rakip: ekranın altında, geldiği yanda adı ve uzaklığı
  arkadan() {
    const el = $('hud-arka'); let y = null, g = 99; if ($('ipucu').classList.contains('on')) this.ipT = this.time; // ipucu kutusu tamamen kaybolmadan etiket çıkmaz
    if (this.state === 'run' && this.runT > 3 && !this.kam.sinema) for (const a of this.mode === 'mp' ? this.remotes.values() : this.rivals) { const d = this.dist - (a.rd ?? a.d); if (!a.finished && d > 2.5 && d < g) { g = d; y = a; } }
    const on = !!y && g < (this._arka ? 19 : 16) && this.time - (this.ipT ?? -9) > 0.5; this._arka = on; el.classList.toggle('on', on); if (!on) return;
    this.setT('hud-arka', `▼ ${y.name} ${Math.round(g)} m`); el.classList.toggle('dip', g < 8);
    const dik = innerWidth < innerHeight; el.style.left = THREE.MathUtils.clamp(50 + ((y.rx ?? y.x) - this.x) * (dik ? 4.5 : 3.2), dik ? 24 : 30, dik ? 52 : 62) + '%';
  }
  hudSon() {
    if (!this.bitSus && this.state === 'run' && this.level.length - this.dist < Math.max(45, this.speed * 1.3)) { this.bitSus = true; $('banner').classList.add('cekil'); $('pop').classList.add('cekil'); this.sonraPop = null; } // bitiş pankartının üstü boş kalır
    if (!this.finalBanner && this.state === 'run' && this.level.length - this.dist < 300 && !(this.kam.kp || this.kam.slow?.k === 0.36)) { this.finalBanner = true; this.banner('SON 300 METRE! 🏁'); this.kam.olay('son300'); }
    this.setT('hud-score', this.score); this.setT('hud-combo', this.combo > 1 ? `x${this.combo}` : '');
    const sb = $('shock-btn'); sb.style.setProperty('--fill', Math.min(1, this.shock) * 100 + '%'); sb.classList.toggle('ready', this.shock >= 1);
  }
  flash(color) { if (!this.kam.film) return; const f = $('flash'); const dik = this.engine.aspect < 1; color = color.replace(/[\d.]+\)$/, a => Math.min(parseFloat(a), dik ? 0.55 : 0.68) + ')'); f.style.background = `radial-gradient(ellipse at center, transparent 42%, ${color} 115%)`; // yalnız kenarlar parlar, yol hep görünür
    f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  // büyük yazı ile küçük yazı üst üste binmez: büyük yazı varken küçük olan bir satır aşağıda durur
  banner(txt, tur = '', alt = '') { const el = $('banner'), p = $('pop'); if (/^LİDER/.test(txt) && / seni geçti!/.test(p.textContent)) p.classList.remove('go'); el.textContent = txt; if (alt) { const s = document.createElement('small'); s.textContent = alt; el.appendChild(s); p.classList.remove('go'); } else if (performance.now() - (this.popT || -1e9) < 900) p.classList.add('alta'); else p.classList.remove('go'); /* eski yazı yeniden belirmez */ el.className = 'banner ' + tur; void el.offsetWidth; el.classList.add('go'); this.bantT = performance.now(); }
  get bantAcik() { const b = $('banner'); return b.classList.contains('go') && !b.classList.contains('cekil') && !b.classList.contains('gazyazi') && performance.now() - (this.bantT || -1e9) < 1500; }
  // uçarken gelen iyi haberler inişi bekler: en güzel an kapanmaz
  sigdir(el) { el.style.fontSize = ''; const w = el.offsetWidth, m = innerWidth * 0.86; if (w > m) el.style.setProperty('font-size', parseFloat(getComputedStyle(el).fontSize) * m / w + 'px', 'important'); void el.offsetWidth; } // dar telefonda yazı kenardan taşmaz
  // yazı, savrulan aracın ters yanında (yatay) ya da daha yukarıda (dikey) durur
  yazYan(s) { const el = $('pop'); if (el.classList.contains('alta') || this.kam.sinema || (!this.kam.film && s)) return; if (this.engine.aspect < 1 || !s) { el.classList.add('ust'); if (this.engine.aspect >= 1) el.style.setProperty('--vur', '1.06'); } else if (s) { el.style.left = 50 + s * (el.classList.contains('buz') ? 13 : 20) + '%'; el.style.setProperty('--vur', '1.06'); } }
  popText(txt, tur = '', alt = '') {
    if (txt && this.bitSus && this.state === 'run' && tur !== 'kizil') return;
    if (tur === 'buz' && this.y > 0.8) tur = 'yan'; // havada atılan şokun haberi beklemez, küçük çıkar
    if (txt && tur !== 'kizil' && tur !== 'yan' && this.y > 0.8 && this.state === 'run') { this.havaPop = [txt, tur, alt]; return; }
    if (txt && !tur && this.popBuyuk && performance.now() - this.popT < 850) { if (!/^(HIZ|KUTU|SÜRT|DEVİR)/.test(txt)) this.sonraPop ||= [this.time + 0.8, txt, tur, alt]; return; } this.popBuyuk = !!txt && !!tur; // küçük haber, büyük anın yazısını silmez
    const el = $('pop'); el.style.left = ''; const var_ = this.bantAcik || (txt && this.time - (this.kardanT ?? -9) < 0.7); if (var_ && tur === 'kizil') $('banner').classList.remove('go'); el.textContent = txt; if (alt) { const s = document.createElement('small'); s.textContent = alt; el.appendChild(s); }
    el.className = tur + ((var_ && tur !== 'kizil') || (tur === 'yan' && this.y > 0.8 && this.engine.aspect >= 1) ? ' alta' : ''); this.sigdir(el); el.style.setProperty('--vur', Math.max(1.06, Math.min(2, innerWidth * 0.92 / Math.max(1, el.offsetWidth))).toFixed(2)); el.classList.add('go'); this.popT = performance.now();
  }

  // ---------- Güncelleme ----------
  // ana döngü: gerçek süre -> ağır çekimde oyun yavaşlar, kamera akar
  tick(dt) { dt = Math.min(dt, 0.05); this.track.sakin = !this.kam.film; const k = this.kam.hiz(dt); this.rdt = dt; this.update(dt * k); this.rdt = 0; }
  update(dt) {
    dt = Math.min(dt, 0.05);
    this.time += dt;
    const st = this.stats;
    if (this.state === 'wait') {
      this.waitT += dt; const el = $('countdown');
      if (el.dataset.w !== '1') { el.dataset.w = '1'; el.classList.add('waiting'); el.textContent = 'Diğer oyuncular bekleniyor…'; }
      if (this.waitT > 40) this.go(3.2); // oda sahibine ulaşılamazsa sonsuza dek bekleme
    }
    if (this.state === 'countdown') {
      // çok oyunculuda gerçek saat: yavaş cihaz da aynı anda başlar
      if (this.goAt) this.cd = (this.goAt - performance.now()) / 1000; else this.cd -= dt; const n = Math.ceil(this.cd);
      if (n !== this.lastBeep && n >= 0) { this.lastBeep = n; if (n > 0) { $('countdown').textContent = n; sfx.beep(false); if (n === 3 && this.mode === 'police' && !this.mp) this.banner('Polisten KAÇ! 🚓', 'gazyazi'); else if (n === 3 && !this.autoGas && this.o.gazIpucu) this.banner('Ekrana BASILI TUT = GAZ 👆', 'gazyazi'); } else { $('countdown').textContent = 'BAŞLA!'; sfx.beep(true); } }
      if (this.cd <= 0) { this.state = 'run'; $('countdown').textContent = 'BAŞLA!'; setTimeout(() => { if ($('countdown').textContent === 'BAŞLA!') $('countdown').textContent = ''; }, 700); }
    }
    const running = this.state === 'run';
    if (running) this.runT = (this.runT || 0) + dt;
    // hız
    const prog = this.dist / this.level.length;
    let target = this.level.speed + (st.speed - 1) * 1.1 + prog * 5;
    this.baseSpeed = target;
    if (this.touching && !PARMAK.n && !this.pm?.has('m')) { this.touching = false; this.pm?.clear(); } // son parmak düğmenin üstünde kalktıysa gaz takılı kalmaz
    if (this.touching) this.gazT = this.time + 0.32; this.gas = this.autoGas || this.touching || this.nitroT > 0 || this.time < (this.gazT || 0); // parmak düğmeye giderken gaz kesilmez
    if (!this.gas) target = Math.max(7, target * 0.3); // ekrana basılmıyorsa yavaşla
    if (this.nitroT > 0) target *= 1.5;
    if (this.boostT > 0) { this.boostT -= dt; target *= 1.3; }
    if (!running) target = this.state === 'finish' ? 8 : this.state === 'crashed' ? 0 : 0;
    const acc = this.speed < target ? (this.state === 'run' ? 0.9 + st.speed * 0.05 : 2) : (this.gas ? (this.time - (this.nitSon ?? -9) < 1.8 ? 1 : 2.5) : 1.1); // nitro bitince fren yapmış gibi durmaz
    this.speed += (target - this.speed) * Math.min(1, dt * acc);
    if (this.state === 'crashed') this.speed *= Math.pow(0.02, dt);
    this.dist += this.speed * dt;
    // yatay
    if (this.keyDir && this.state === 'run') this.tx = THREE.MathUtils.clamp(this.tx + this.keyDir * (8 + st.handling) * (this.rdt || dt), -5.1, 5.1);
    const tx = this.steerMode === 'lane' ? ROAD.lanes[this.lane] : this.tx, k = 7 + st.handling * 0.9;
    const px = this.x; this.x += (tx - this.x) * (1 - Math.exp(-k * dt));
    const vx = (this.x - px) / Math.max(dt, 1e-4);
    // dikey (zıplama ve rampa)
    this.verticalUpdate(dt);
    // zamanlayıcılar
    if (this.nitroT > 0) { this.nitroT -= dt; this.nitro = Math.max(0, this.nitroT / this.nitroDur); if (this.nitroT <= 0) { this.nitro = 0; this.nitSon = this.time; for (const a of this.rivals) if (a.d > this.dist - 1 && a.d < this.dist + 36) a.nitroCd = Math.max(a.nitroCd, 1.9); } }
    if (this.magnetT > 0) this.magnetT -= dt;
    if (this.shieldT > 0) this.shieldT -= dt;
    if (this.invT > 0) this.invT -= dt; if (this.ceza > 0) this.ceza -= dt;
    // içerik ve çarpışma
    this.track.update(this.dist, dt, this.time);
    if (running) this.collide();
    this.updateAI(dt, running);
    if (running && this.shock < 1) { this.shock = Math.min(1, this.shock + dt / 25); if (this.shock >= 1) { this.popText('ŞOK DALGASI HAZIR! 💥'); sfx.power(); } }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    if (this.ringT > 0) { this.ringT -= dt; const k2 = 1 - this.ringT / 0.7; this.ring.scale.setScalar(2 + k2 * 45); this.ring.material.opacity = 0.8 * (1 - k2); this.ring.position.set(this.x, 0.4, -this.dist); if (this.ringT <= 0) this.ring.visible = false; }
    this.track.writeStars();
    if (running && this.dist >= this.level.length) this.finish();
    if (this.state === 'finish' || this.state === 'crashed') { this.endT += dt; if (this.endT > 2.2 && !this.ended) { this.ended = true; this.o.onEnd?.(this.result()); } }
    if (this.sonraPop && this.time > this.sonraPop[0] && !(/^POLİS SAV/.test(this.sonraPop[1]) && this.time < this.sonraPop[0] + 0.7 && this.police.some(p => p.fly && p.fly.t < 0.86))) { const [, ...q] = this.sonraPop; this.sonraPop = null; const kim = / seni geçti!$/.test(q[0]) ? this.rivals.find(a => q[0].startsWith(a.name + ' ')) : null; if (this.state === 'run' && !(kim && kim.d < this.dist) && !(/ seni geçti!$/.test(q[0]) && 1 + this.rivals.filter(a => a.d > this.dist).length < (this.gecN || 0))) { this.popText(...q); if (q[0].startsWith('POLİS SAVR')) this.yazYan(0); } } // eskiyen haber atılır
    if (this.havaPop && this.y < 0.3) { const q = this.havaPop; this.havaPop = null; if (this.state === 'run') { if (this.taklaT && this.time - this.taklaT < 0.4) this.sonraPop = [this.time + 1.1, ...q]; else this.popText(...q); } }
    // araba görseli
    const c = this.car; c.position.set(this.x, this.y, -this.dist);
    this.roll = THREE.MathUtils.lerp(this.roll || 0, vx * 0.012, 0.2);
    const pitch = this.onRamp ? 0.18 : (this.y > 0.05 ? THREE.MathUtils.clamp(this.vy * 0.015, -0.12, 0.12) : Math.sin(this.time * 30) * 0.002 * this.speed / 30);
    let trickA = 0;
    if (this.trick) { this.trick.t += dt; const k3 = Math.min(1, this.trick.t / this.trick.s); trickA = this.trick.dir * k3 * Math.PI * 2; if (k3 >= 0.75) this.trick.done = true; }
    else if (this.artik) { trickA = this.artik; this.artik *= Math.exp(-dt * 16); if (Math.abs(this.artik) < 0.01) this.artik = 0; } // yere değince dönüşün kalanı yumuşakça tamamlanır
    let sy = 0, sr = 0; if (this.savr) { const s = this.savr; s.t += this.rdt || dt; const k = Math.min(1, s.t / 1.05), o = 1 - (1 - k) ** 3; sy = s.yon * o * 3.95; sr = s.yon * Math.sin(k * Math.PI) * 0.13;
      if (s.takla) { const q = Math.min(1, s.t / 0.9), e = q * q * (3 - 2 * q), a = e * Math.PI * 2, b = THREE.MathUtils.clamp((s.t - 0.9) / 0.28, 0, 1); sy = s.yon * o * 2.7; sr = -s.yon * a; c.position.y += 3.4 * q * (1 - q) + Math.abs(Math.sin(a)) * this.gW * 0.9 + Math.max(0, -Math.cos(a)) * (c.userData.height || 1.4) * 0.6 + Math.sin(b * Math.PI) * 0.16; if (q >= 1 && !s.indi) { s.indi = true; sfx.bump(); this.shake = 0.35; this.spray.burst(this.x, 0.1, -this.dist, 6, 22, 1); } } } // son kaza hızlıysa bir tur yan takla atar, tekerlek üstüne sekip durur
    if (this.yat) { const s = this.yat; s.t += this.rdt || dt; const k = Math.min(1, s.t / 0.55), w = Math.sin(Math.min(1, k * 1.15) * Math.PI) * (1 - k * 0.4); sr += s.yon * w * 0.2; sy += s.yon * w * 0.22; if (k >= 1 && s.t > 2.5) this.yat = null; }
    if (this.state === 'crashed' && this.kam.film) for (const e of this.track.active) if (e.obj && !e.fly && ['ramp', 'obst', 'traffic', 'crates'].includes(e.kind) && e.z + (e.len || 1) > this.dist - 13 && e.z < this.dist + 1.5 && (e.x - this.x) * this.kam.side > 0.6) { e.bat = Math.min(1, (e.bat || 0) + (this.rdt || dt) / 0.3); e.obj.position.y = -4 * e.bat * e.bat; } // çekim kamerasının önünde kalan rampa ve engel yere iner
    if (this.savr || this.yat) this.kazaFx(this.rdt || dt); // kaza: araba kendi çevresinde savrulur, kaputtan duman çıkar
    this.sap = THREE.MathUtils.lerp(this.sap || 0, THREE.MathUtils.clamp(-vx * 0.035, -0.3, 0.3), 1 - Math.exp(-16 * dt));
    if (trickA) { const m = this.tH * 0.42; c.position.x -= Math.sin(trickA) * m; c.position.y += m * (1 - Math.cos(trickA)); } // takla: araba yerdeki noktanın değil gövdesinin ortasında döner
    c.rotation.set(pitch, this.sap + sy, this.roll - trickA + sr);
    spinWheels(c, this.dist); animateMods(c, this.time);
    { const p = this.invT > 0 && this.parla && !this.kam.kc && !this.kam.slow && this.state === 'run' ? (this.kam.film ? 0.5 - 0.5 * Math.cos(this.time * 10) : 0.6 * Math.min(1, this.invT)) : 0; if (p || this._par) for (const q of this.isik) { q.c ||= q.m.color.clone(); q.m.color.copy(q.c); if (p) q.m.color.multiplyScalar(1 + 0.75 * p); q.m.emissive.copy(q.e).multiplyScalar(q.i).addScalar(p * 0.012); q.m.emissiveIntensity = p ? 1 : q.i; if (!p) q.m.emissive.copy(q.e); } this._par = p; } // darbeden sonra araba kaybolmaz, parlar
    for (const f of this.flames) { f.visible = this.nitroT > 0; if (f.isSprite) f.scale.setScalar(f.userData.k * (0.85 + Math.random() * 0.3)); else f.scale.set(1, 0.8 + Math.random() * 0.5, 1); }
    this.bubble.visible = this.shieldT > 0 && this.state === 'run'; this.bubble.material.opacity = 0.18 + Math.sin(this.time * 8) * 0.05;
    this.blob.position.set(this.x, 0.02, -this.dist); this.blob.rotation.z = this.car.rotation.y; this.blob.material.opacity = 0.95 / (1 + this.y * 0.6);
    if (this.neonYer) { const n = this.neonYer; n.position.set(this.x, 0.03, -this.dist); n.rotation.z = this.car.rotation.y; n.material.opacity = 0.95 * Math.max(0, 1 - Math.max(0, this.y - 0.25) / 2); n.visible = this.y < 2.2 && !(this.savr?.takla && this.savr.t < 0.95); n.scale.setScalar(1 + this.y * 0.25); } // neon ışığı yola yapışık kalır, gövde yatınca kesilmez
    if (this.farIsik) { const on = this.state !== 'run' && this.camera.position.z < -this.dist - 1; this.farIsik.intensity += ((on ? 7 : 60) - this.farIsik.intensity) * (on || this.state !== 'run' ? 1 : Math.min(1, dt * 4)); } // kamera öndeyken yolda beyaz leke kalmasın
    if (this.dolgu) { const c = this.camera.position; this.dolgu.position.set(c.x + (this.x > c.x ? -1 : 1) * 1.6, Math.max(2.4, c.y + 1.3), (c.z * 0.55 - this.dist * 0.45)); this.dolgu.color.setHex(this.kam.bit ? 0xf1ede8 : 0x9fc4ff); this.dolgu.intensity = this.kam.bit ? 34 : 17; if (this.y > 1 && !this.kam.bit) { this.dolgu.position.set((this.x + c.x) / 2, Math.max(0.3, this.y - 0.6), -this.dist + 3.2); this.dolgu.color.setHex(0xd2deff); this.dolgu.intensity = 14; } } // gece araba karanlıkta kaybolmasın
    // uzak oyuncular
    for (const r of this.remotes.values()) {
      if (!r.has) continue;
      if (!r.finished) r.d += r.s * dt;
      r.rd += (r.d - r.rd) * Math.min(1, dt * 6); r.rx += (r.x - r.rx) * Math.min(1, dt * 10);
      const rel = r.rd - this.dist;
      r.car.visible = rel > -30 && rel < 300 && !this.kapatir(r.rx, r.rd, r.car.userData) && !this.perde(r.rx, r.rd, r.car.userData, r); this.etiket(r.car.userData.label, r.car, rel);
      r.car.position.set(r.rx, r.y || 0, -r.rd); spinWheels(r.car, r.rd);
    }
    if (this.mp && (this.sendT -= dt) <= 0) { this.sendT = 0.1; this.o.net.send({ t: 'state', d: +this.dist.toFixed(2), x: +this.x.toFixed(2), y: +this.y.toFixed(2), s: +this.speed.toFixed(2) }); }
    this.vx = vx; this.updateCamera(this.rdt || dt);
    this.updateWind(dt);
    this.world.geri = this.kam.geri; this.world.update(-this.dist, this.camera, dt);
    this.updateFx(dt, vx); this.gizle();
    engineSet(this.speed, this.nitroT > 0);
    if (!this.autoGas) $('hud').classList.toggle('nogas', this.state === 'run' && !this.gas);
    this.sinema(dt); this.hud(dt); this.ipucu();
    if (this.benIsik) { const f = running && (!this.gas || this.speed < this._ps - 0.12) ? 1.2 : 0.5; this._stop = (this._stop ?? 0.5) + (f - (this._stop ?? 0.5)) * Math.min(1, dt * 8); this.benIsik.color.setScalar(this._stop); this._ps = this.speed; } // yavaşlayınca stop ışığı parlar
  }

  verticalUpdate(dt) {
    // rampa kontrolü
    if (!this.onRamp && this.y < 0.3) {
      for (const e of this.track.active) if (e.kind === 'ramp' && Math.abs(this.x - e.x) < 1.5 + this.halfW * 0.8 && this.dist >= e.z && this.dist < e.z + e.len) { this.onRamp = e; this.vy = 0; break; }
    }
    if (this.onRamp) {
      const e = this.onRamp;
      if (this.dist >= e.z + e.len || Math.abs(this.x - e.x) > 2.1 + this.halfW * 0.8) { this.onRamp = null; this.vy = 11 + this.speed * 0.02; this.y = e.h; sfx.jump(); if (this.bantAcik && this.siraAf?.n === 1) { /* 'LİDERSİN!' okunana kadar kalır */ } else { $('banner').classList.add('cekil'); this.popText('UÇUŞ! ✈️', 'yan'); if (this.engine.aspect < 1) this.yazYan(0); else $('pop').classList.add('alta'); /* yatayda sol üstte, uçan arabadan uzakta */ } this.kam.olay('rampa'); }
      else { this.y = (this.dist - e.z) / e.len * e.h; const f = this.x - e.x; if (Math.abs(f) > 0.9) this.kaydir(this.tx - Math.sign(f) * 5 * dt); return; } // kenardan binen araba rampaya ortalanır
    }
    if (this.y > 0 || this.vy > 0) {
      this.vy -= G * dt; this.y += this.vy * dt;
      if (this.y <= 0) { if (this.vy < -8) { sfx.land(); this.shake = 0.3; this.kam.olay('inis'); } this.y = 0; this.vy = 0; if (this.trick) { if (this.trick.done && !this.trick.yok) { const p = this.trick.big ? 150 : 60; this.taklaT = this.time; { const h = this.havaPop; this.havaPop = null; this.addScore(p, `TAKLA! 🤸 +${p}`, 'altin'); this.havaPop = h; } this.shock = Math.min(1, this.shock + 0.25); this.nitro = Math.min(1, this.nitro + 0.2); } this.artik = -this.trick.dir * Math.PI * 2 * (1 - Math.min(1, this.trick.t / this.trick.s)); this.trick = null; } }
    }
    if (this.bek) { const b = this.bek; if (this.time - b.t > 0.6) this.bek = null; else if (this.y >= 0.6) { this.bek = null; this.doTrick(b.dir); } } // kalkıştan hemen önce basılan takla
  }

  collide() {
    const dist = this.dist, magnetR = this.magnetT > 0 ? 30 + this.stats.magnet * 2 : 0;
    for (const e of this.track.active) {
      if (!e.alive) continue;
      const dz = e.z - dist;
      if (e.kind === 'star' || e.kind === 'diamond' || e.kind === 'magnet' || e.kind === 'nitro' || e.kind === 'shield') {
        if (magnetR && (e.kind === 'star' || e.kind === 'diamond') && dz < magnetR && dz > -3) { (e.magnet ||= { x: 0, y: 0 }); e.magnet.x = this.x; e.magnet.y = this.y; e.z += (dist - e.z) * Math.min(1, 0.016 * 14); }
        const ey = e.obj ? e.obj.position.y : (e.y || 1);
        if (Math.abs(dz) < this.halfL + 0.6 && Math.abs((e.obj ? e.obj.position.x : e.x) - this.x) < this.halfW + 0.6 && Math.abs(ey - (this.y + 0.9)) < 1.6) this.collect(e);
        continue;
      }
      if (e.kind === 'boost') { if (!e.used && Math.abs(dz) < 4.5 && Math.abs(e.x - this.x) < 1.7 && this.y < 0.5) { e.used = true; this.boostT = 1.6; sfx.power(); this.popText('HIZ! ⚡'); this.shake = 0.15; this.kam.olay('hiz'); } continue; }
      if (e.kind === 'crates') { if (Math.abs(dz) < e.hl + this.halfL * 0.85 && Math.abs(e.x - this.x) < e.hw + this.halfW * 0.8 && this.y < e.h) { this.knock(e, Math.sign(e.x - this.x) || 1); sfx.bump(); this.speed *= 0.96; this.shake = 0.2; this.kam.olay('kutu', Math.sign(this.x - e.x)); this.addScore(25, 'KUTU! +25'); this.shock = Math.min(1, this.shock + 0.08); } continue; }
      if (e.kind === 'obst' || e.kind === 'traffic') {
        if (Math.abs(dz) < e.hl + this.halfL * 0.85 && Math.abs(e.x - this.x) < e.hw + this.halfW * 0.8 && this.y < e.h - 0.05) { this.hit(e, dz); continue; }
        // kıl payı: yanından çok yakın geçince
        const yk = e.kind === 'traffic' && !e.nm && this.invT <= 0 && Math.abs(e.x - this.x) < e.hw + this.halfW + 1.1 && this.y < e.h;
        if (yk && !e.ye && dz > 0 && dz - e.hl - this.halfL < 0.9 && this.speed - (e.speed || 0) > 8) { e.ye = true; this.kam.olay('yakin', Math.sign(e.x - this.x)); } // ağır çekim tam yanından geçerken
        if (e.kind === 'traffic' && !e.nm && dz < e.hl * 0.15) { e.nm = true; if (yk) this.nearMiss(Math.sign(e.x - this.x)); }
      }
    }
  }
  collect(e) {
    e.alive = false; e.collectT = 0.001;
    switch (e.kind) {
      case 'star': this.starsGot++; this.score += 10; this.nitro = Math.min(1, this.nitro + (this.nitroT > 0 ? 0 : 0.03)); this.shock = Math.min(1, this.shock + 0.03); sfx.star(); break;
      case 'diamond': this.diamondsGot++; sfx.diamond(); { const h = $('hud-diamonds').parentElement; h.classList.remove('zip'); void h.offsetWidth; h.classList.add('zip'); } break; // sayaç zıplar, yazı arabayı örtmez
      case 'magnet': this.magnetT = 6 + this.stats.magnet * 1.2; sfx.power(); this.popText('MIKNATIS 🧲'); break;
      case 'nitro': sfx.power(); if (this.nitroT > 0) { this.nitroT = this.nitroDur; this.popText('NİTRO UZADI! 🔥', 'buz'); } else { this.nitro = 1; this.popText('NİTRO HAZIR 🔥', 'buz'); if (this.time - (this.sokZ ?? -9) < 1.6) this.yazYan(0); } break;
      case 'shield': this.shieldT = 12; sfx.power(); this.popText('KALKAN 🛡️'); break;
    }
  }
  knock(e, dir, ben = false) {
    e.alive = false; if (ben && e.obj && !HAFIF.has(e.type)) { const o = e.obj.position, k = (e.hw || 1) + this.gW + 0.1 - Math.abs(o.x - this.x); if (k > 0) o.x += dir * Math.min(k, 0.8); } // büyük araç devrilirken önce yana itilir
    e.fly = { vx: dir * (4 + Math.random() * 7), vy: 8 + Math.random() * 4, vz: this.speed * 0.9 + 10, rx: (Math.random() - 0.5) * 10, rz: (Math.random() - 0.5) * 10, t: 0 };
  }
  // direksiyonu dışarıdan kaydır: parmak ekrandayken de geri zıplamaz
  kaydir(x) { x = THREE.MathUtils.clamp(x, -5.1, 5.1); this._stx = (this._stx || 0) + x - this.tx; this.tx = x; }
  // kenarından değdiysen sürtünme (yumuşakça yana iter), gövdeden girdiysen gerçek çarpma
  hit(e) {
    const W = e.hw + this.halfW * 0.8, dx = Math.abs(e.x - this.x), yan = Math.sign(this.x - e.x) || (this.x > 0 ? -1 : 1), yer = e.x + yan * (W + 0.35); e.nm = true; // çarptığın araç kıl payı sayılmaz
    if (this.nitroT > 0 || this.shieldT > 0 || this.time - (this.nitSon ?? -9) < 0.45) { // nitro biter bitmez çarpma: hâlâ 200 ile gidiyorsun, bu da devirme sayılır
      this.knock(e, -yan, true); sfx.bump(); this.shake = 0.35; this.kam.olay('kutu', yan);
      if (this.nitroT <= 0 && this.shieldT > 0) { this.shieldT = 0; this.popText('KALKAN KIRILDI!'); this.invT = 1; this.parla = true; }
      return;
    }
    const kenar = dx > W * 0.58 && Math.abs(yer) < 5.3 && !this.laneBlocked(yer + yan * 0.5, this.dist - 2, this.dist + 4, e) && (this.steerMode === 'free' || this.prevLane !== this.lane);
    if (this.invT > 0) { if (!kenar) this.knock(e, -yan, true); return; }
    if (kenar) {
      if (this.steerMode === 'free') this.kaydir(yer + yan * 0.25); else { this.lane = this.prevLane; this.tx = ROAD.lanes[this.lane]; }
      this.speed *= 0.86; sfx.bump(); this.shake = 0.3; this.kam.olay('kutu', yan); this.flash('rgba(255,170,0,.8)'); this.surtHit = this.time; if ($('pop').textContent.startsWith('KIL')) this.popBuyuk = false; this.popText('SÜRTTÜN!'); this.spray.burst(this.x - yan * this.halfW, 0.4, -this.dist, this.speed, 14, 0.6); this.invT = 0.4; this.parla = false; return;
    }
    this.knock(e, -yan, true);
    if (HAFIF.has(e.type)) { // duba, saman, varil: uçar gider, can yanmaz, hız az düşer
      this.speed *= this.halfL > 2.25 || this.gW > 1.2 ? 0.9 : 0.84; this.shake = 0.3; this.invT = 0.35; this.parla = false; sfx.bump();
      if (e.type === 'snowman') { Object.assign(e.fly, { vx: -yan * 3.5, vy: 15.5, vz: this.speed + 1.8, rx: 5, rz: -yan * 4 }); e.fly.vx = -yan * 1.6; this.kardanT = this.time; this.kam.olay('kardan', yan); this.addScore(40); this.sonraPop = [this.time + 0.75, 'İYİ UÇUŞLAR! ⛄ +40', 'altin']; } // yazı uçuştan sonra
      else { this.kam.olay('kutu', yan); this.addScore(15, 'DEVİRDİN! 💥 +15'); }
      return;
    }
    this.crashes++; sfx.crash(); this.combo = 0; this.carpT = this.time; this.bek = null; if (this.trick) this.trick.yok = true; /* takla ortasında kaza: puan ve kutlama yok */ this.kam.carpE = e; this.kam.olay('carpma', yan); this.parla = true; this.ceza = 2; // ceza: baş rakip fırsatı kaçırmaz
    this.shake = 0.7; this.flash('rgba(255,40,40,.95)');
    if (this.mp || this.mode === 'race') { this.kaza(yan, true); this.speed *= 0.3; this.invT = 1.6; this.popText('ÇARPIŞMA! 💥', 'kizil'); this.yazYan(-(this.kam.kc?.s || 0)); return; } // yarışta ceza: yavaşlama ve sıra kaybı
    this.hearts--;
    if (this.hearts <= 0) { this.state = 'crashed'; this.endT = 0; this.kaza(yan); { const p = $('ipucu'); p.style.transition = 'none'; p.classList.remove('on'); } if (!this.savr.takla) { this.vy = 4.5; this.y = Math.max(this.y, 0.01); } engineStop(); sfx.lose(); $('hud').classList.add('bitti'); this.kam.olay('son'); if (this.kam.sinema) { this.popText(''); this.banner('KAZA! 💥', 'kizil'); } else this.popText('KAZA! 💥', 'kizil'); }
    else { this.kaza(yan, true); this.speed *= 0.35; this.invT = 2; this.popText('ÇARPIŞMA! 💔', 'kizil', `${this.hearts} can kaldı`); this.yazYan(-(this.kam.kc?.s || 0)); }
  }
  // kaza görüntüsü: duman bulutları ve yola saçılan parçalar (yarış başında hazırlanır, takılma olmaz)
  kazaKur() {
    const D = this.kz = { duman: [], parca: [], n: 0, t: 0 }, tex = glowTex(), koyu = new THREE.MeshLambertMaterial({ color: 0x23262d }), boya = new THREE.MeshLambertMaterial({ color: /^#/.test(this.o.color || '') ? this.o.color : '#d8dbe0' }), krom = new THREE.MeshLambertMaterial({ color: 0xc9ced6 });
    for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: i % 3 ? 0x3c4048 : 0x6c727c, transparent: true, opacity: 0, depthWrite: false })); s.position.set(0, -30, 0); s.renderOrder = 7; this.scene.add(s); D.duman.push({ s, t: 9 }); }
    for (const [w, h, z, m] of [[1.5, 0.16, 0.24, krom], [0.62, 0.05, 0.8, boya], [0.34, 0.34, 0.06, krom], [0.3, 0.2, 0.5, koyu], [0.24, 0.16, 0.12, boya]]) { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, z), m); q.castShadow = true; q.position.set(0, -30, 0); this.scene.add(q); D.parca.push({ m: q }); }
    { const n = 26, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const L = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffc04d, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); L.frustumCulled = false; L.visible = false; this.scene.add(L); D.kiv = { L, t: 9, v: Array.from({ length: n }, () => [0, 0, 0, 0, 0, 0]) }; } // kıvılcım
  }
  kaza(yan, hafif = false) { // hafif: yarış sürer, araba yalnız yatıp toparlar
    if (hafif) this.yat = { t: 0, yon: yan || 1 }; else this.savr = { t: 0, yon: yan || 1, takla: this.kam.film && this.speed > 27 }; const D = this.kz; if (!D) return; const x = this.x, z = -this.dist - this.halfL;
    { const K = D.kiv; K.t = 0; K.L.visible = true; K.v.forEach((q, i) => { const a = Math.random() * 6.28, v = 3 + Math.random() * 6; q[0] = x + (Math.random() - 0.5) * this.halfW; q[1] = 0.6; q[2] = z; q[3] = Math.cos(a) * v; q[4] = 2 + Math.random() * 5; q[5] = Math.sin(a) * v - this.speed * 0.3; }); }
    D.parca.forEach((p, i) => { const a = -0.9 + i * 0.45; p.v = [Math.sin(a) * 5 + (yan || 1) * 1.5, 4.5 + (i * 1.7) % 3.5, -this.speed * (hafif ? 0.3 : 0.45) - 2 - (i * 2.3) % 4]; p.w = [3 + i, 5 - i * 2, 4 - i]; p.m.position.set(x + a * 0.8, 0.7, z); p.on = true; });
    this.spray.burst(x, 0.4, z, this.speed * 0.4, 30, 1.2);
  }
  kazaFx(dt) {
    const D = this.kz; if (!D) return; D.t -= dt; const s = this.savr, c = this.car.rotation.y, px = this.x - Math.sin(c) * this.halfL * 0.72, pz = -this.dist - Math.cos(c) * this.halfL * 0.72;
    { const K = D.kiv; if (K.t < 0.5) { K.t += dt; const a = K.L.geometry.attributes.position; K.v.forEach((q, i) => { q[4] -= 16 * dt; for (let j = 0; j < 3; j++) q[j] += q[j + 3] * dt; if (q[1] < 0.05) { q[1] = 0.05; q[4] *= -0.4; } a.setXYZ(i * 2, q[0], q[1], q[2]); a.setXYZ(i * 2 + 1, q[0] - q[3] * 0.045, q[1] - q[4] * 0.045, q[2] - q[5] * 0.045); }); a.needsUpdate = true; K.L.material.opacity = 1 - K.t / 0.5; if (K.t >= 0.5) K.L.visible = false; } }
    if (s && D.t <= 0 && s.t > 0.12 && s.t < 3.4) { D.t = 0.15; const q = D.duman[D.n++ % D.duman.length]; q.t = 0; q.k = Math.random(); q.s.position.set(px + (q.k - 0.5) * 0.7, 0.95, pz); }
    for (const q of D.duman) { if (q.t > 2) continue; q.t += dt; const k = q.t / 2; q.s.position.y += dt * (1.7 - k * 0.6); q.s.position.x += dt * (q.k - 0.4) * 0.8; q.s.scale.setScalar(0.7 + k * 2.6); q.s.material.opacity = 0.85 * Math.min(1, q.t * 5) * (1 - k); }
    for (const p of D.parca) { if (!p.on) continue; const o = p.m.position; p.v[1] -= 20 * dt; o.x += p.v[0] * dt; o.y += p.v[1] * dt; o.z += p.v[2] * dt; if (o.y < 0.1) { o.y = 0.1; p.v[1] = Math.abs(p.v[1]) > 2 ? -p.v[1] * 0.35 : 0; p.v[0] *= 0.6; p.v[2] *= 0.6; p.w = p.w.map(w => w * 0.55); } p.m.rotation.x += p.w[0] * dt; p.m.rotation.y += p.w[1] * dt; p.m.rotation.z += p.w[2] * dt; }
  }
  finish() {
    const an = this.time - (this.dist - this.level.length) / Math.max(this.speed, 1), once = (a) => a.fin !== undefined && a.fin < an; this.place = 1 + this.rivals.filter(once).length; // aynı karede geçenlerde de burnu önde olan kazanır
    this.sonSira = [...this.rivals].sort((p, q) => (p.fin ?? 1e9) - (q.fin ?? 1e9) || q.d - p.d); // sıra çizgiyi geçtiğin anda kesinleşir
    const mpBir = this.mp && this.mpVar && !this.mpOnde && ![...this.remotes.values()].some(r => this.mpBitti(r));
    $('hud').classList.add('bitti'); this.state = 'finish'; this.o.onCizgi?.(); this.endT = 0; this.finishTime = this.runT || 0; sfx.win(); this.kam.olay('bitis'); $('pop').classList.remove('go'); this.invT = 0; if (mpBir || (this.place === 1 && !this.mp)) { konfeti(); if (this.o.final) { setTimeout(konfeti, 700); setTimeout(konfeti, 1500); } }
    const kr = this.mode === 'race' ? [...this.rivals].sort((p, q) => Math.abs(p.d - this.dist) - Math.abs(q.d - this.dist))[0] : null, fk = kr ? Math.abs(kr.d - this.dist) : 99; this.foto = fk < 6 ? { ad: kr.name, m: fk, s: Math.max(0.05, once(kr) ? an - kr.fin : fk / Math.max(12, this.speed)), onde: once(kr), nitro: this.nitroT > 0, a: kr } : null; // çizgide burun buruna
    this.police.forEach((p, i) => { if (p.d > this.dist - 9) { p.d = this.dist - 13 - i * 5; p.fly = null; p.y = 0; p.sersem = 0; } }); // çekim değişirken öne savrulan polis geride kalır
    this.banner(this.mode === 'race' ? (this.place === 1 ? (this.o.final ? 'ŞAMPİYONSUN! 👑' : 'BİRİNCİSİN! 🏆') : `${this.place}. oldun 🏁`) : this.mode === 'police' ? 'KAÇTIN! 🚓💨' : mpBir ? 'BİRİNCİSİN! 🏆' : this.mp && this.remotes.size ? `${1 + [...this.remotes.values()].filter(r => this.mpBitti(r)).length}. oldun 🏁` : 'BİTİŞ! 🏁', 'iyi', this.foto ? `📸 FOTO FİNİŞ! ${this.foto.ad} ${this.foto.onde ? 'çizgide geçti' : 'burnunun dibinde'}` : '');
    if (this.mp) this.o.net.send({ t: 'finish', time: +this.finishTime.toFixed(2), stars: this.starsGot });
  }
  result() {
    const ratio = this.track.totalStars ? this.starsGot / this.track.totalStars : 1;
    const success = this.state === 'finish';
    let rating = !success ? 0 : (ratio >= 0.7 && this.crashes === 0) ? 3 : ratio >= 0.4 ? 2 : 1;
    if (success && this.mode === 'race') rating = this.place === 1 ? 3 : this.place === 2 ? 2 : 1;
    if (success && this.mode === 'police') rating = this.hearts >= this.maxHearts ? 3 : this.hearts >= 2 ? 2 : 1;
    const standings = this.mode === 'race' ? (() => { const list = (this.sonSira || [...this.rivals].sort((p, q) => q.d - p.d)).map(a => ({ name: a.name })); const pl = success ? (this.place || list.length + 1) : list.length + 1; list.splice(pl - 1, 0, { name: 'Sen', me: true }); return list.map((x, i) => ({ place: i + 1, name: x.name, me: !!x.me })); })() : null;
    return { success, rating, foto: this.foto, neden: this.neden, sokVar: this.shock >= 1, mode: this.mode, place: this.place, standings, racers: this.rivals.length + 1, score: this.score, nearMisses: this.nearMisses, caught: this.caught, stars: this.starsGot, diamonds: this.diamondsGot, total: this.track.totalStars, crashes: this.crashes, time: this.finishTime || this.time, dist: this.dist };
  }

  // ---------- skor, kıl payı, takla, şok dalgası ----------
  addScore(n, txt, tur) { this.score += n; if (txt) this.popText(txt, tur); }
  nearMiss(yon = 0) {
    if (this.time - (this.surtHit ?? -9) < 0.7) return; // sürttüysen kıl payı sayılmaz
    this.kam.olay('kilpayi', yon);
    this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 3; this.nearMisses++; if (this.combo > 1) $('banner').classList.add('cekil'); // peş peşe kıl payı, sıra yazısının önüne geçer
    const pts = 50 * this.combo; this.addScore(pts, this.combo > 1 ? `KIL PAYI! x${this.combo} +${pts}` : `KIL PAYI! +${pts}`, 'altin');
    this.nitro = Math.min(1, this.nitro + 0.12); this.shock = Math.min(1, this.shock + 0.25); sfx.nearMiss?.();
  }
  get rampaOn() { return this.state === 'run' && this.track.active.some(e => e.kind === 'ramp' && e.z > this.dist && e.z - this.dist < 1.5 + this.speed * 0.2 && Math.abs(e.x - this.x) < 1.3); } // rampaya ramak kala
  get taklaya() { return this.y > 0.6 || this.rampaOn || this.onRamp || (this.y > 0.01 && this.vy > 2); } // zıplayıp yükselirken basılan da takladır (ağır çekimde de)
  doTrick(dir) {
    if (this.trick || this.state !== 'run' || this.time - (this.carpT ?? -9) < 0.8) return; // savrulurken takla puanı yok
    if (this.onRamp || this.y < 0.6) { if (this.onRamp || this.vy > 0 || this.rampaOn) this.bek = { dir, t: this.time }; return; }
    let hava = (this.vy + Math.sqrt(Math.max(0, this.vy * this.vy + 2 * G * this.y))) / G; // yere kalan süre
    if (hava < 0.42) { this.vy = Math.max(this.vy, 0.21 * G - this.y / 0.42); hava = 0.42; } // geç kalan taklaya küçük bir destek
    this.trick = { dir, t: 0, done: false, s: Math.min(0.6, hava * 0.92), big: this.kam.big || this.y > 2.2 }; sfx.jump();
  }
  useShock() {
    if (this.state !== 'run' || this.shock < 1) return;
    this.sokAtti = true; this.sokZ = this.time; $('pop').classList.remove('go'); this.sonraPop = this.havaPop = null; this.popBuyuk = false; this.shock = 0; { const I = this._ip; if (I?.simdi && I.simdi !== 'sok') { I.simdi = null; I.t = this.time; } $('ipucu').classList.remove('on'); } this.ringT = 0.7; this.ring.visible = true; this.shake = 0.26; this.flash('rgba(128,216,255,0.3)'); sfx.shock?.() || sfx.crash();
    let n = 0, rn = 0;
    for (const e of this.track.active) {
      if (!e.alive || !(e.kind === 'obst' || e.kind === 'traffic' || e.kind === 'crates')) continue;
      const dz = e.z - this.dist; if (dz > -8 && dz < 50) { this.knock(e, Math.sign(e.x - this.x) || 1); e.fly.vz = 8 + Math.random() * 6; e.fly.vy = 10 + Math.random() * 6; if (this.rivals.some(a => Math.abs(a.d - e.z) < 13 && Math.abs(a.x - e.x) < 4.6)) { e.fly.vx *= 0.3; e.fly.vy = 16 + Math.random() * 2; } n++; }
    }
    for (const a of this.rivals) { const dz = a.d - this.dist; if (dz > -10 && dz < 40) { a.slowT = (1.8) * (this.level.n >= 33 && this.dist < 750 && a.skill > 0.97 ? 0.4 : 1); a.spin = 1; a.hop = null; rn++; } }
    [...this.rivals].filter(a => a.d - this.dist > 2.5 && a.d - this.dist < 40).sort((p, q) => p.d - q.d).slice(0, 2).forEach((a, i) => { const s = Math.sign(a.x - this.x) || (this.x > 0 ? -1 : 1); a.spin = 0; a.hop = { t: 0, s, h: (2.4 - i * 0.4) * (a.d - this.dist > 10 ? 1.4 : 1), uz: a.d - this.dist }; if (Math.abs(a.x - this.x) < a.hw + this.gW + 0.3) a.tx = THREE.MathUtils.clamp(this.x + s * 3.4, -3.4, 3.4); }); // en yakın iki rakip havalanıp takla atar
    // yakındaki polis yanından havalanıp takla atarak önüne savrulur (kamera dönmeden görünür), sonra geride kalır
    let pn = 0, tarafP = 0; const yakin = [...this.police].sort((p, q) => Math.abs(this.dist - p.d) - Math.abs(this.dist - q.d));
    for (const p of yakin) { const g = this.dist - p.d; if (g > 60) continue; p.sersem = 1.9; p.pass = null; p.yokT = 0; p.passCd = 7 + Math.random() * 3; n += 0.001; if (g > 28 || g < -14) continue;
      const ay = this.gW + p.hw + 0.55; let s = tarafP ? -tarafP : Math.sign(p.x - this.x) || 1; if (g > 3.5 && Math.abs(this.x + s * ay) > 5.5) s = -s; tarafP = s;
      if (g > 3.5) { p.d = this.dist - 1.6 - pn * 1.4; p.x = THREE.MathUtils.clamp(this.x + s * ay, -5.7, 5.7); } p.fly = { vy: 11.5 + pn, vy0: pn, vx: s * 0.9, t: 0, s, a: 0 }; p.y = 0.05; pn++; }
    { let m = 1e9; this.sokYon = 0; const bak = (x, d) => { const u = Math.abs(d - this.dist - 4); if (u < m && Math.abs(x - this.x) > 0.8) { m = u; this.sokYon = Math.sign(x - this.x); } }; for (const p of this.police) if (p.fly) bak(p.x, p.d); for (const a of this.rivals) if (a.spin === 1 || a.hop) bak(a.x, a.d); for (const e of this.track.active) if (e.fly) bak(e.x, e.z); }
    this.kam.olay('sok', n + rn); n = Math.floor(n); const pu = 20 * n + 50 * pn + 30 * rn;
    $('banner').classList.add('cekil'); // o anın haberi ortada büyük çıkar
    if (pn) { this.addScore(pu); this.sonraPop = [this.time + 0.62, `POLİS SAVRULDU! +${pu}`, 'altin']; } // önce uçuş görünür, sonra yazı
    else { const uz = Math.min(99, ...this.rivals.filter(a => a.hop).map(a => a.hop.uz)), y = `ŞOK DALGASI! 💥 ${pu ? '+' + pu : ''}`; if (uz > 10 && uz < 90 && this.kam.film && !this.mp && this.y <= 0.8) this.addScore(pu, y, 'yan'); else { this.addScore(pu, y, 'buz'); this.yazYan(this.y <= 0.8 ? -(this.sokYon || 0) : 0); } } // uzaktaki uçarken yazı önünü kapatmaz
  }

  // ---------- rakipler ve polis ----------
  // gece: araçların önünde sarı far, arkasında kırmızı stop parıltısı (araç başına tek çizim)
  geceIsik(car, k = 0.8, ben = false) {
    const u = car.userData, kon = /^concept/.test(u.key || ''), y = u.height * (kon ? 0.735 : u.height > 2.75 ? 0.3 : u.height > 2.1 ? 0.54 : 0.47), ax = u.halfW * (kon ? 0.44 : 0.7), ox = u.halfW * 0.66, az = Math.min(yuzeyZ(car, ax, y) ?? u.halfL, u.halfL) + 0.05, oz = Math.max(yuzeyZ(car, ox, kon ? u.height * 0.5 : y, -1) ?? -u.halfL, -u.halfL) - 0.05, oy = kon ? u.height * 0.5 : y, g = new THREE.BufferGeometry(), P = [], C = [], T = [], I = [];
    const q = (x, y, z, w, h, d, r, gr, b) => { const n = P.length / 3; for (const [a, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + a * w * d, y + t * h, z); C.push(r, gr, b); T.push(a * 0.5 + 0.5, t * 0.5 + 0.5); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    for (const s of [-1, 1]) { q(s * ax, y, az, ben ? 0.3 : 0.5, ben ? 0.19 : 0.3, 1, 1 * k, 0.09 * k, 0.04 * k); q(s * ox, oy, oz, ben ? 0.24 : 0.5, ben ? 0.16 : 0.42, -1, 1 * k, 0.86 * k, 0.6 * k); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I);
    const yap = (b) => { const q = new THREE.MeshBasicMaterial({ map: glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 }); q.customProgramCacheKey = () => 'tk-aracisik' + (b ? 1 : 0);
      q.onBeforeCompile = (h) => { h.vertexShader = h.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vColor.rgb *= smoothstep( .18, .75, abs( dot( normalize( mat3( modelViewMatrix ) * vec3( 0., 0., 1. ) ), normalize( mvPosition.xyz ) ) ) )' + (b ? ';' : ' * mix( .42, 1., smoothstep( 5., 14., - mvPosition.z ) );')); }; return q; }; // yandan bakınca söner
    const m = new THREE.Mesh(g, ben ? yap(true) : (this.geceMat ||= yap())); m.renderOrder = 6; car.add(m);
    return m;
  }
  // rakip araç: Düşük kalitede tek parça, diğerlerinde tekerlekleri dönen model
  hafif() { return this.engine.quality.lite ? { lite: true, yakin: true } : { merge: true, noShadow: true, yakin: true }; }
  seritBos(x, a) { for (const b of [...this.rivals, this]) if (b !== a && Math.abs((b === this ? this.dist : b.d) - a.d) < a.hl + (b.hl || this.halfL) + 2.5 && Math.abs(b.x - x) < 2.1) return false; return true; }
  // kameranın dibine giren araç çizilmez (ekranı kapatmasın)
  // bitiş çekiminde kamera ile arabanın arasına giren rakip o çekim boyunca görünmez
  perde(x, d, o, a) {
    if (this.state !== 'finish' || !this.kam.bit) return false; if (a === this.foto?.a && this.kam.bit.t < 1.35) return false; /* foto finişte adı yazan rakip silinmez */ if (a.giz) return true; const c = this.camera.position, ax = this.x, az = this.dist, ux = c.x - ax, uz = -c.z - az, L2 = ux * ux + uz * uz || 1, k = THREE.MathUtils.clamp(((x - ax) * ux + (d - az) * uz) / L2, 0, 1);
    return (a.giz = d > az + this.halfL && Math.hypot(ax + ux * k - x, (az + uz * k - d) * 0.45) < (o.hw || o.halfW) + 1.1);
  }
  kapatir(x, d, o) { const c = this.camera.position;
    if (this.state === 'run' || this.kam.sinema) { const az = this.dist, ux = c.x - this.x, uz = -c.z - az, L2 = ux * ux + uz * uz || 1, gen = Math.max(o.hw || o.halfW, o.car?.userData.govW || 0), hl = (o.hl || o.halfL) * 0.75; for (const q of [d, d + hl, d - hl]) { const k = ((x - this.x) * ux + (q - az) * uz) / L2; if (k > 0.22 && k < 1.1 && Math.hypot(this.x + ux * k - x, (az + uz * k - q) * 0.45) < gen + (this.state === 'run' ? 0.35 : 0.9)) return true; } } // görüş çizgisine giren
    const ek = this.kam.film && (this.state === 'countdown' || this.state === 'wait') ? 1.5 : 0; return Math.abs(c.x - x) < (o.hw || o.halfW) + 0.75 + ek && Math.abs(-c.z - d) < (o.hl || o.halfL) + 2.1 + ek; }
  gizle() {
    const c = this.camera.position, son = this.state === 'finish' || this.state === 'crashed', yan = this.kam.bit ? this.kam.bit.s : this.kam.side;
    for (const e of this.track.active) {
      const o = e.obj; if (o && e.kind === 'ramp') { o.visible = !(this.kam.pf && -o.position.z < this.dist - 1); continue; } if (o && e.collectT > 0 && this.kam.pf) o.visible = false; /* önden bakışta toplanan yıldız arabayı örtmez */ if (!o || e.collectT > 0 || e.kind === 'finish' || e.kind === 'boost') continue; const p = o.position, dx = Math.abs(p.x - c.x), dz = Math.abs(p.z - c.z), yer = -p.z - this.dist;
      if (e.kind === 'obst' || e.kind === 'traffic' || e.kind === 'crates') o.visible = !(e.fly ? dx < (e.hw || 1) + 1.5 && dz < (e.hl || 1) + 2 && Math.abs(p.y + 0.8 - c.y) < 2.6 : dx < (e.hw || 1) + (this.kam.kp ? 0.12 : 0.75) && dz < (e.hl || 1) + (this.kam.kp ? 0.35 : 2.1)) && !(son && Math.abs(yer) < 7 && (p.x - this.x) * yan > 0.8) && !(this.state === 'run' && this.y > 0.6 && !e.fly && yer < -this.halfL - (e.hl || 1) * 0.6 && yer > -13 && Math.abs(p.x - this.x) < (e.hw || 1) + 1.6) && !(this.kam.pf && (yer < -3 || yer > this.halfL + 0.5) && yer > -46 && yer < this.kam.pf.D + 3 && Math.abs(p.x) < 6.5); // üstünden atlanan araç, inişte arabayı örtmez
      else o.visible = !(yer < 1 && p.distanceToSquared(c) < 18) && !(this.kam.pf && yer > -34 && yer < 28) && !(son && Math.abs(yer) < 14);
    }
  }
  // isim etiketi: uzaktayken okunur, yakında büyümez, hizaya gelince söner
  etiket(l, car, dz) {
    if (this.rivals.length && dz > this.etSinir) { l.visible = false; return; }
    this.adK = THREE.MathUtils.clamp((this.adK ?? 1) + (this.trick || this.y > 1.2 ? -0.05 : 0.02), 0, 1); let o = this.state === 'finish' || this.state === 'crashed' ? 0 : this.adK * THREE.MathUtils.clamp((dz - 3.2) / 1.1, 0, 1) * THREE.MathUtils.clamp((140 - dz) / 20, 0, 1); l.visible = o > 0.02 && !this.kam.sinema; if (!l.visible) return;
    const D = this.camera.position.distanceTo(car.position), tn = Math.tan(this.camera.fov * Math.PI / 360), h = Math.min(2.8, 25 * 2 * D * tn / Math.min(innerHeight, 900)); o *= THREE.MathUtils.clamp((h / (2 * D * tn) * innerHeight - 15) / 5, 0, 1); l.material.opacity = o; /* okunmayacak kadar küçülen ad hiç yazılmaz */ l.scale.set(h * 4, h, 1);
    // kenara taşacak ad içeri kayar
    const v = l.getWorldPosition(this._ev ||= new THREE.Vector3()).applyMatrix4(this.camera.matrixWorldInverse), en = Math.max(0.1, -v.z * tn * this.camera.aspect), yari = h * 2 * (l.material.map.userData.en || 0.6) + en * 0.035, k = THREE.MathUtils.clamp(v.x, -en + yari, en - yari) - v.x; l.center.x = 0.5 - k / (h * 4);
    const b = (this._ew ||= new THREE.Vector3()).set(this.x, this.y + this.car.userData.height * 0.55, -this.dist).applyMatrix4(this.camera.matrixWorldInverse); if (b.z < -1 && v.z < -1 && Math.abs((v.x + k) / v.z - b.x / b.z) < (this.gW + 0.1) / -b.z + yari * 0.8 / -v.z && Math.abs(v.y / v.z - b.y / b.z) < (this.car.userData.height * 0.6) / -b.z) l.visible = false; // ad kendi arabanın üstüne binmez
  }
  // rakibin nitro alevi: tampondan çıkan iki parlak mavi dil
  alevKur(car) {
    const g = new THREE.Group(), u = car.userData, M = this.alevM ||= [[0x3d8bff, 0.8], [0xffffff, 0.9]].map(([c, o]) => new THREE.MeshBasicMaterial({ color: c, vertexColors: true, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }));
    let y = 0.42, z = null; for (const q of [0.4, 0.5, 0.6, 0.75]) { z = yuzeyZ(car, 0.35, u.height > 2.1 ? q + 0.25 : q); if (z !== null) { y = u.height > 2.1 ? q + 0.25 : q; break; } } g.position.set(0, y, Math.min(z ?? u.halfL, u.halfL));
    this.alevG ||= [[0.17, 1.35], [0.08, 0.7]].map(([R, L]) => { const q = new THREE.ConeGeometry(R, L, 12, 4, true), p = q.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(Math.max(0, 0.5 - p.getY(i) / L) ** 1.6, i * 3, i * 3 + 3); q.setAttribute('color', new THREE.BufferAttribute(c, 3)); q.rotateX(Math.PI / 2); q.translate(0, 0, L * 0.4); return q; });
    for (const x of [-0.35, 0.35]) { for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(this.alevG[i], M[i]); m.position.x = x; g.add(m); } const s = new THREE.Sprite(this.alevS ||= new THREE.SpriteMaterial({ map: glowTex(), color: 0x7fb4ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(0.7); s.position.set(x, 0, 0.1); g.add(s); }
    return g;
  }
  makeRivals(list) {
    const names = ['Ali', 'Zeynep', 'Mert', 'Elif', 'Can', 'Defne', 'Emir', 'Ece'];
    list = list.slice(0, 4); const iri = (q) => q && /monster|fire/.test(q.model); if (iri(list[2])) { const j = [1, 0, 3].find(j => list[j] && !iri(list[j])); if (j !== undefined) [list[2], list[j]] = [list[j], list[2]]; } // dev araç oyuncunun tam önünde durmaz: sıra çekiminde arabayı, yarışta yolu kapatmaz
    list.forEach((r, i) => {
      const car = buildCar(r.model, r.color, this.hafif()); this.scene.add(car); if (this.world.T.night) this.geceIsik(car);
      const renk = noktaRenk(r.color), lane = [0, 2, 1, 0][i], d = (this.level.n >= 33 ? [6, 6, 20, 34] : [6, 6, 14, 22])[i], nm = r.name || names[(this.level.n + i) % names.length];
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeLabel(nm, renk === '#1b2029' ? '#aeb8c6' : renk), depthTest: false, transparent: true })); label.scale.set(2.6, 0.65, 1); label.position.y = car.userData.height + 1.1; label.renderOrder = 10; label.layers.set(1); car.add(label);
      const fl = this.alevKur(car); fl.visible = false; car.add(fl);
      this.rivals.push({ car, label, flame: fl, nitroT: 0, nitroCd: 6 + i * 3, name: nm, renk, d, x: ROAD.lanes[lane], tx: ROAD.lanes[lane], speed: 0, bas: i === 3, skill: 0.9 + i * 0.025 + (this.level.n / 40) * 0.06, slowT: 0, think: 0, hw: Math.min(car.userData.govW || car.userData.halfW, 1.45), hl: car.userData.halfL, spin: 0, ov: 1 });
    });
  }
  makePolice() {
    for (let i = 0; i < 2; i++) {
      const car = buildCar('police-car', 'orig', this.hafif()); if (this.world.T.night) this.geceIsik(car);
      const lb = new THREE.Group(); const red = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.25), new THREE.MeshBasicMaterial({ color: 0xff1a1a })), blue = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.25), new THREE.MeshBasicMaterial({ color: 0x2979ff }));
      red.position.x = -0.25; blue.position.x = 0.25; lb.add(red, blue); lb.position.y = car.userData.height - 0.05; car.add(lb);
      this.scene.add(car);
      const glowMat = (col) => new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const gr = new THREE.Sprite(glowMat(0xff2020)), gb = new THREE.Sprite(glowMat(0x3070ff)); gr.scale.setScalar(2.1); gb.scale.setScalar(2.1); gr.material.opacity = gb.material.opacity = 0.6; gr.position.set(-0.3, car.userData.height + 0.2, 0); gb.position.set(0.3, car.userData.height + 0.2, 0); car.add(gr, gb);
      this.police.push({ car, red, blue, gr, gb, d: -32 - i * 16, x: ROAD.lanes[i ? 2 : 0], tx: 0, speed: 0, hw: car.userData.halfW, hl: car.userData.halfL });
    }
    sfx.sirenStart?.();
  }
  laneBlocked(x, d0, d1, haric) {
    for (const e of this.track.active) {
      if (e === haric || !e.alive || !(e.kind === 'obst' || e.kind === 'traffic' || e.kind === 'crates')) continue;
      if (e.z > d0 && e.z < d1 && Math.abs(e.x - x) < (e.hw || 1.3) + 1.1) return true;
    }
    return false;
  }
  updateAI(dt, running) {
    const prog = Math.min(1, this.dist / this.level.length);
    const lv = Math.min(1, this.level.n / 36), kalan = this.level.length - this.dist, bitti = this.state === 'finish';
    const base = this.level.speed + prog * 5 + 1.5 + Math.max(0, (this.baseSpeed || 0) - this.level.speed - prog * 5 - 1.5) * 0.75; // hızlı arabaya rakip de hızlanır (yükseltme yine avantaj)
    { const o = this.rivals.map(a => a.d - this.dist).filter(q => q > 2.5).sort((p, q) => p - q); this.etSinir = (o[1] ?? o[0] ?? 0) + 0.01; }
    if (this.nitroT > 0) { if (this.time - (this.nitroSon ?? -9) > 0.5) for (const a of this.rivals) a.nF = Math.max(a.d - this.dist, -14); this.nitroSon = this.time; }
    for (const a of this.rivals) {
      const lead = a.d - this.dist, uzak = a.bas && running && kalan < 560 && lead < -20, koru = running && lead < 0 && this.time - (this.nitroSon ?? -9) < 2; // nitron yanarken ve bittikten 2 sn sonrasına kadar arkadaki öne geçemez
      let ts = base * a.skill * (lead > 60 && this.level.n <= 4 ? 0.7 : lead > 30 ? 0.86 : lead > 12 ? 0.95 : lead < -30 ? 1.1 + Math.min(0.3, (-lead - 30) / 150) : lead < -10 ? 1.05 : 1);
      if (this.level.n >= 33 && this.dist < 750 && !(a.slowT > 0) && (a.skill > 0.97) && lead > 0 && lead < 42) ts = base * a.skill * 1.17; // zor bölümlerde öndeki ikili ilk 750 m kaçar
      const firsat = this.ceza > 0 && running; // sen kaza yapınca yanındaki basıp gider
      if (a.bas && running && lead < (firsat ? 12 : 4) && this.runT > 4) { // baş rakip peşini bırakmaz, son düzlükte atağa kalkar
        if (kalan < 340 && lead < -3 && Math.abs(this.x - a.tx) < 2.2) { const l = ROAD.lanes.filter(q => Math.abs(q - this.x) > 2.2 && !this.laneBlocked(q, a.d - 2, a.d + 30)).sort((p, q) => Math.abs(p - a.x) - Math.abs(q - a.x)); if (l.length) a.tx = l[0]; } // son düzlükte arkanda takılı kalmaz, yan şeritten sokulur
        const yer = firsat ? 14 : kalan < 240 && kalan > 110 ? Math.max(-3.2, THREE.MathUtils.lerp(-7, 1.4, lv)) : kalan < 320 ? THREE.MathUtils.lerp(-7, 1.4, lv) : THREE.MathUtils.lerp(-13, -6, lv);
        ts = THREE.MathUtils.clamp(this.speed + (yer - lead) * (kalan < 340 ? 0.9 : 0.4), base * (firsat ? 1.05 : 0.8), Math.max(base * 1.22, Math.min(this.speed, base * 1.35) * 1.06, uzak ? this.speed * 1.27 + 2 : lead < -14 ? this.speed * 1.1 + 2 : 0));
        if (this.nitroT > this.nitroDur - 1.5 && lead < -3 && !uzak) ts = Math.min(ts, base * 1.04); // nitronun ödülü: önce fark açılır, sonra o da basar
        // lider yalnız kalmaz: baş rakip ara ara nitroyla atağa kalkar, yanına gelir, zor bölümlerde bir an öne geçer
        if (koru) { a.atak = null; a.atakCd = Math.max(a.atakCd ?? 4, 2.5); }
        a.atakCd = lead < 0 && this.invT <= 0 ? (a.atakCd ?? 4) - dt : (a.atakCd ?? 4);
        if (!a.atak && a.atakCd <= 0 && kalan > 480) a.atak = { t: 0, on: 0 };
        if (a.atak) { const A = a.atak; A.t += dt; if (lead > -1) A.on += dt; ts = Math.max(ts, Math.min(this.speed + (THREE.MathUtils.lerp(0, 5, lv) - lead) * 0.75, this.speed * 1.18 + 3)); if (A.on > 1.7 || A.t > 9 || kalan < 340) { a.atak = null; a.atakCd = 6 + Math.random() * 5; } }
      }
      // önündeki araca girmez: yol boşsa şerit değiştirir, değilse yavaşlar
      let on = null, bosluk = 99; for (const b of this.rivals) if (b !== a && b.d >= a.d && (b.d > a.d || b.skill > a.skill) && Math.abs(b.x - a.x) < a.hw + b.hw - 0.1) { const g = b.d - a.d - a.hl - b.hl; if (g < bosluk) { bosluk = g; on = b; } }
      if (lead < 0 && Math.abs(this.x - a.x) < a.hw + this.halfW + 0.2) { const g = -lead - a.hl - this.halfL - 6; if (g < bosluk) { bosluk = g; on = this; } } // oyuncunun kamerasına sokulmaz
      if (on && bosluk < 7) { if (!bitti) { const l = ROAD.lanes.filter(q => Math.abs(q - a.x) > 1 && Math.abs(q - a.x) < 4 && !this.laneBlocked(q, a.d - 2, a.d + 26) && this.seritBos(q, a)); if (l.length) a.tx = l[0]; } if (bosluk < 3) ts = Math.min(ts, on.speed * (bosluk < 0.6 ? 0.88 : 0.98)); if (bosluk < 0.2 && on !== this) a.d -= Math.min(0.2 - bosluk, 7 * dt); }
      if (a.slowT > 0) { a.slowT -= dt; ts *= 0.45; }
      // rakipler de nitro kullanır
      if (running) { a.nitroCd -= dt; if (a.nitroCd <= 0 && a.nitroT <= 0 && lead < 40 && !(this.nitroT > 0 && lead > -1)) { a.nitroT = 2; a.nitroCd = 9 + Math.random() * 8; } }
      if (a.nitroT > 0) { a.nitroT -= dt; if (!a.atak) ts *= 1.35; }
      if (running && this.nitroT > 0 && lead > -3 && lead < 34) ts = Math.min(ts, this.speed * (lead < 18 ? 0.93 : 0.97)); // senin nitron yanarken öndeki kaçamaz: dolu nitro öndekini geçirir
      if (running && lead < 0 && (koru || (a.bas && !firsat && !a.atak))) ts = Math.min(ts, this.speed + (koru ? THREE.MathUtils.clamp((Math.min(a.nF ?? -8, -5) - lead) * 0.6, -6, uzak ? 15 : 6) : uzak ? 16 : 7));
      a.flame.visible = a.nitroT > 0 || ((!!a.atak || (a.bas && kalan < 500)) && running && lead < 3 && lead > -34 && a.speed > this.speed + 0.8); if (a.flame.visible) a.flame.scale.z = 0.8 + Math.random() * 0.5;
      if (bitti) { // bitiş çekimi: önde bitirenler uzaklaşır, arkadakiler sırasıyla yaklaşıp durur; kimse oyuncunun içine ya da kameranın önüne girmez
        const boy = a.hl + this.halfL, en = a.hw + this.gW + 0.35;
        if (lead > 0) ts = Math.max(18, this.speed + 9); else ts = THREE.MathUtils.clamp(this.speed + (-boy - 7.5 - this.sonSira.indexOf(a) * 4.5 - lead) * 0.9, 0, 45);
        if (Math.abs(lead) < boy + 3 && Math.abs(a.tx - this.x) < en) a.tx = Math.abs(a.x - this.x) < en && lead < -boy * 0.8 ? a.x : THREE.MathUtils.clamp(this.x + (Math.sign(a.x - this.x) || 1) * en, -4.7, 4.7);
        if (lead <= 0 && lead > -boy - 1 && Math.abs(a.x - this.x) < en) a.d -= Math.min(lead + boy + 1, 9 * dt);
        a.nitroT = 0; a.speed += (ts - a.speed) * Math.min(1, dt * 3);
      } else if (a.d >= this.level.length) ts = 12;
      if (running) a.speed += (ts - a.speed) * Math.min(1, dt * (koru && a.speed > ts ? 7 : a.atak ? 3 : a.bas ? (uzak ? 4 : kalan < 340 ? 2.6 : 1.5) : 0.9)); else if (!bitti) a.speed = 0;
      if (this.state === 'finish' && a === this.foto?.a && (this.kam.bit?.t ?? 9) < 1.6 && this.kam.film) { this.foto.fark ??= THREE.MathUtils.clamp(a.d - this.dist, -5, 4.5); a.speed = Math.max(4, this.speed + (this.dist + this.foto.fark - a.d) * 5); } // foto finişte iki araba yan yana süzülür
      a.d += a.speed * dt; if (a.fin === undefined && a.d >= this.level.length) a.fin = this.time - (a.d - this.level.length) / Math.max(a.speed, 1); // çizgiyi kare içinde geçtiği an
      // engelden kaçınma
      if ((a.think -= dt) <= 0) {
        a.think = 0.2;
        if (this.laneBlocked(a.tx, a.d + 3, a.d + 32)) { const opts = ROAD.lanes.filter(l => !this.laneBlocked(l, a.d + 3, a.d + 32)).sort((p, q) => Math.abs(p - a.x) - Math.abs(q - a.x) + (this.seritBos(p, a) ? 0 : 5) - (this.seritBos(q, a) ? 0 : 5)); if (opts.length) a.tx = opts[0]; }
      }
      a.x += (a.tx - a.x) * (1 - Math.exp(-4 * dt));
      for (const b of this.rivals) if (b !== a && Math.abs(b.d - a.d) < a.hl + b.hl && Math.abs(b.x - a.x) < a.hw + b.hw + 0.1) { const s = Math.sign(a.x - b.x) || 1; if (Math.abs(a.x + s * 0.1) < 4.6) a.x += s * Math.min(3.5 * dt, 0.2); } // yan yana gelenler birbirini iter
      // engelle çarpışırsa onu savurur ve yavaşlar
      for (const e of this.track.active) {
        if (!e.alive || !(e.kind === 'obst' || e.kind === 'traffic' || e.kind === 'crates')) continue;
        if (Math.abs(e.z - a.d) < (e.hl || 0.6) + a.hl && Math.abs(e.x - a.x) < (e.hw || 1.3) + a.hw * 0.8) { this.knock(e, Math.sign(e.x - a.x) || 1); a.slowT = 1; }
      }
      // oyuncuyla temas: itişme (can kaybı yok)
      const dz = a.d - this.dist, dx = a.x - this.x;
      const yuk = a.car.userData.height, don = a.spin > 0 ? Math.abs(Math.sin((1 - a.spin) * Math.PI * 2)) * (a.hl - a.hw) : 0, temas = running && !(a.hop && a.hop.t < 0.8) && Math.abs(dz) < (a.hl + this.halfL) * 0.92 && Math.abs(dx) < a.hw + don + this.gW;
      if (temas && this.y > yuk * 0.5 && this.y < yuk + 0.25 && this.vy < 0) { this.vy = 7.5; a.slowT = Math.max(a.slowT, 0.8); a.degT = this.time; sfx.bump(); this.addScore(40, 'ÜSTÜNDEN SEKTİN! 🦘 +40'); } // havadan tavanına inince seker
      else if (temas && this.y < yuk * 0.8) {
        const s2 = Math.sign(dx) || 1, ic = a.hw + don + this.gW - Math.abs(dx), it = Math.min(ic, ic * 13 * dt + 2.5 * dt), sin = 6.55 - (a.car.userData.govW || a.hw), x0 = a.x; a.x = THREE.MathUtils.clamp(a.x + s2 * it * (this.nitroT > 0 ? 1 : 0.7), -Math.max(sin, Math.abs(x0) > sin ? Math.abs(x0) : 0), Math.max(sin, Math.abs(x0) > sin ? Math.abs(x0) : 0)); a.tx = THREE.MathUtils.clamp(a.tx + s2 * 1.5, -3.4, 3.4); const kal = it - Math.abs(a.x - x0); this.x -= s2 * kal; this.kaydir(this.tx - s2 * (kal + 3 * dt)); a.degT = this.time;
        if (don) a.slowT = Math.max(a.slowT, 0.4); else if (dz > 0) { this.speed = Math.max(Math.min(this.speed, a.speed * 0.92), this.speed * Math.pow(this.nitroT > 0 ? 0.994 : ic > 0.7 ? 0.95 : 0.985, dt * 60)); if (ic > 0.25 && this.time - (this.surtT ?? -9) > 1.6) { this.surtT = this.time; this.popText(this.nitroT > 0 ? 'İTTİN! 💪' : 'SÜRTTÜN!'); this.spray.burst(this.x + s2 * this.gW, 0.5, -this.dist - this.halfL * 0.6, this.speed * 0.6, 16, 0.8); } } /* fren oyun süresine bağlı: ağır çekimde ve 120 kare ekranda da aynı */ else a.slowT = Math.max(a.slowT, 0.4);
        if (!a.bumpT || this.time - a.bumpT > 0.6) { a.bumpT = this.time; sfx.bump(); this.shake = 0.2; }
      }
      // sollama (geçme) bonusu
      const ov = Math.sign(dz) || 1;
      if (running && a.ov !== ov) { const yine = this.time - (a.gecT ?? -99) < (ov > 0 ? 2.5 : 6); a.gecT = this.time; if (yine) this.yineT = this.time;
        if (ov < 0 && !yine) { { const o = this.sonGec, L = o && this.time - o.t < 1.1 ? [...o.L.filter(q => q !== a.name), a.name] : [a.name]; this.sonGec = { t: this.time, L, txt: L.length > 1 ? `${L.slice(0, -1).join(', ')} ve ${L.at(-1)} geçildi · +${30 * L.length}` : `${a.name} geçildi · +30` }; } if (this.time - (a.degT ?? -9) > 1 && this.invT <= 0 && this.y < 1 && Math.abs(dx) < a.hw + this.gW + 0.9) this.nearMiss(Math.sign(dx)); else { this.addScore(30); this.kam.olay('gecis', Math.sign(dx)); } } } // haber, sıra yazısının altında tek kez çıkar
      a.ov = ov;
      const c = a.car; spinWheels(c, a.d); c.visible = dz > -60 && dz < 320 && (this.kam.dizi || (a === this.foto?.a && this.state === 'finish' && (this.kam.bit?.t ?? 9) < 1.35) || !this.kapatir(a.x, a.d, a)) && !this.perde(a.x, a.d, a, a) && !(running && this.y > 0.9 && dz < -a.hl && dz > -12 && Math.abs(dx) < a.hw + 1.7); c.position.set(a.x, 0, -a.d); this.etiket(a.label, c, a.hop ? 999 : dz);
      if (a.isik) a.isik.visible = false; if (a.hop) { const H = a.hop; H.t += dt; const q = H.t / 0.95; if (H.uz > 10 && q < 1 && this.world.T.night) { if (!a.isik) { a.isik = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x58b8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); a.isik.scale.setScalar(8); this.scene.add(a.isik); } a.isik.visible = true; a.isik.material.opacity = 0.85 * Math.sin(Math.PI * Math.min(1, q)); a.isik.position.set(a.x, 4 * H.h * q * (1 - q) + 1, -a.d - 1.6); } /* gece: uçan rakibin arkasında şok ışığı */ if (q < 0.9 && H.uz > 10 && (H.kv = (H.kv || 0) + dt) > 0.05) { H.kv = 0; this.spray.burst(a.x, c.position.y + 0.5, -a.d, a.speed, 4, 0.7); } let y = 0, d = 0; if (q < 1) { y = 4 * H.h * q * (1 - q); d = q * q * (3 - 2 * q) * Math.PI * 2 * H.s; } else { if (!H.indi) { H.indi = true; sfx.bump(); this.spray.burst(a.x, 0.1, -a.d, a.speed * 0.5, 18, 1); } const b = (q - 1) / 0.28; if (b < 1) y = 1.1 * b * (1 - b); else a.hop = null; } c.position.y = y + Math.abs(Math.sin(d)) * a.hw + Math.max(0, -Math.cos(d)) * yuk; c.rotation.z = -d; if (!a.hop) { c.position.y = 0; c.rotation.z = 0; } }
      { const sin = 6.6 - (a.car.userData.govW || a.hw); if (Math.abs(a.x) > sin) a.x = Math.sign(a.x) * Math.max(sin, Math.abs(a.x) - 4 * dt); } if (a.spin > 0) { a.spin = Math.max(0, a.spin - dt); c.rotation.y = (1 - a.spin) * Math.PI * 2; } else c.rotation.y = -(a.tx - a.x) * 0.05;
    }
    if (this.police.length) this.updatePolis(dt, running, base);
  }
  // Polis: hata yapmazsan yakalayamaz ama hep ensendedir. Ara ara burnunu gösterir, yanına yanaşır, önüne geçip geri düşer. Yavaşlarsan yanına gelip yakalar.
  updatePolis(dt, running, base) {
    const { clamp } = THREE.MathUtils, ps = this.baseSpeed || base, v0 = this.speed, giris = this.kam.film && (this.state === 'countdown' || this.state === 'wait'), on = giris && (this.state === 'wait' || this.cd > 1.5);
    if (this.touching || this.autoGas) this.basti = true;
    const erken = !this.basti || this.runT < 5; // ilk saniyelerde ve parmak daha ekrana değmeden yakalamaz
    this.yavasT = running && !erken && this.invT <= 0 && v0 < ps * 0.72 ? (this.yavasT || 0) + dt : 0; const av = this.yavasT > 0.45;
    if (av && !this.avYazi) { this.avYazi = this.time; this.popText('GAZLA! 🚓', 'kizil', this.police.some(p => !p.fly && !(p.sersem > 0) && p.d < this.dist && (p.speed ?? 0) > this.speed + 0.5) ? 'Polis yaklaşıyor' : ''); } else if (!av && this.avYazi && this.time - this.avYazi > 3) this.avYazi = 0;
    if (running && (this.barN || 0) < 3 && this.time - (this.kardanT ?? -9) > 1 && this.time - (this.sokZ ?? -9) > 1.3) { const e = this.track.active.find(e => e.block && e.alive && !e.duy && e.z - this.dist > 30 && e.z - this.dist < 78); if (e && (this.y < 0.6 || e.z - this.dist < 42)) { for (const q of this.track.active) if (q.block && Math.abs(q.z - e.z) < 4) q.duy = true; this.barN = (this.barN || 0) + 1; this.popText('BARİKAT! 🚧', 'kizil', 'Aradan geç'); } }
    this.police.forEach((p, pi) => {
      if (giris) { const por = this.engine.aspect < 1; p.d = on ? -this.halfL - 4.4 - pi * 1.2 - (this.cd - 1.5) * 1.2 : -30 - pi * 14; p.x = (pi ? 1 : -1) * (on ? (por ? 3 : 4.3) : 3.4); } // açılış çekiminde iki yanda, hemen arkada
      const parlak = on ? 1.6 : 1; p.gr.scale.setScalar(2.1 * parlak); p.gb.scale.setScalar(2.1 * parlak); p.gr.material.opacity = p.gb.material.opacity = on ? 0.95 : 0.6;
      const gap = this.dist - p.d, ayri = Math.max(2.9, this.gW + p.hw + 0.35); if (!p.pass || p.pass.ph === 'yan') { p.yan ||= pi ? 1 : -1; if (Math.abs(this.x + p.yan * ayri) > 5.3) p.yan = -p.yan; }
      let ts = 0, hx = clamp(this.x + (p.yan || 1) * ayri, -5.2, 5.2);
      if (p.fly) { // şok yiyen polis: havalanır, takla atar, önüne düşer
        const f = p.fly; f.t += dt; f.vy -= 25 * dt; p.y = (p.y || 0) + f.vy * dt; p.x = clamp(p.x + f.vx * dt, -5.9, 5.9); p.speed = v0 + 9; ts = p.speed; hx = p.x; const T = 2 * (11.5 + (f.vy0 || 0)) / 25; f.a = Math.min(1, f.t / T) * Math.PI * 2 * f.s;
        if (p.y <= 0) { p.y = 0; p.fly = null; p.sersem = 1.9; this.spray.burst(p.x, 0.1, -p.d, v0 * 0.7, 26, 1); this.shake = Math.max(this.shake, 0.12); sfx.bump(); }
      }
      else if (running && p.sersem > 0) { p.sersem -= dt; ts = v0 * 0.3; hx = clamp(p.x + (Math.sign(p.x - this.x) || 1) * 6, -5.6, 5.6); } // şok dalgası yedi
      else if (running && p.pass) {
        const P = p.pass; P.t += dt;
        if (P.ph === 'yan') { ts = clamp(v0 + (gap + 0.4) * 1.3, v0 * 0.6, v0 + 13); if (Math.abs(gap) < 5 && !P.y) { P.y = 0.01; this.popText('POLİS YANINDA! 🚓', 'kizil'); } if (P.y) P.y += dt; if (P.y > 1.5 || P.t > 7) { P.ph = 'over'; P.t = 0; P.lane = p.x; } }
        else if (P.ph === 'over') { ts = v0 * 1.25 + 7; hx = P.lane; if (gap < -20 || P.t > 5) { P.ph = 'ahead'; P.t = 0; } }           // hızla öne geç
        else if (P.ph === 'ahead') { ts = v0; hx = P.lane; if (P.t > 1.8) { P.ph = 'back'; P.t = 0; } }                                  // önünde kal
        else if (P.ph === 'yakala') { ts = v0 + (gap - 0.3) * 3.2; hx = clamp(this.x + p.yan * Math.max(2.35, this.gW + p.hw + 0.25), -5.4, 5.4); if (P.t > 1.1) { P.ph = 'back'; P.t = 0; } } // yakalayan polis bir an yanında görünür
        else { ts = v0 * 0.55; hx = gap < 0 && Math.abs(P.lane - this.x) < 2.7 ? (this.x > 0 ? -3.6 : 3.6) : P.lane; if (gap > 22) { p.pass = null; p.passCd = 9 + Math.random() * 5; } } // yavaşlayıp geri düş
        if (P.lane === undefined) P.lane = p.x;
      }
      else if (running) {
        p.passCd = (p.passCd ?? 7 + pi * 9) - dt; p.yokCd = (p.yokCd ?? 6 + pi * 5) - dt; if (p.yokCd <= 0 && gap < 32) { p.yokT = 2.4; p.yokCd = 9 + Math.random() * 4; } if (p.yokT > 0) p.yokT -= dt;
        if (!av && p.passCd <= 0 && gap < 40 && !(this.kam.film && !this.kam.pfB && !this.mp && this.runT < 20) && !this.police.some(q => q.pass)) p.pass = { t: 0, ph: 'yan' };
        const poz = this.kam.film && !this.kam.pfB && !this.mp && this.runT > 6 && this.runT < 34 && p.pass == null; if (poz) hx = clamp(this.x + (pi ? 1 : -1) * 4.3, -5.6, 5.6); // önden bakış çekimi yaklaşırken iki omuza yerleşirler
        const hedef = av ? 0.5 : this.invT > 0 ? 11 : p.yokT > 0 && !erken ? 4.7 : poz ? 11.5 + pi * 2.5 : 15 + pi * 9 + Math.sin(this.time * 0.6 + pi * 2) * 3;
        ts = clamp(v0 + (gap - hedef) * (poz ? 1 : 0.6), ps * 0.2, Math.max(ps * (av ? 1.05 : gap > 55 && !erken ? 1.65 : 1.3), v0 * 0.9, poz && this.nitroT <= 0 ? v0 + 9 : 0)); if (erken && gap < 24) ts = Math.min(ts, v0);
      }
      if (running) { if (p.pass || p.sersem > 0) p.speed += (ts - p.speed) * Math.min(1, dt * 7); else p.speed += (ts - p.speed) * Math.min(1, dt * 2.4); }
      else if (this.state === 'crashed') { // son yakalanış: biri arkanda, biri önünde çaprazlar; kameranın önü açık kalır
        const s = this.kam.side, gen = this.gW + p.hw + 0.45, onde = -(this.halfL + p.hl + 0.7), dik = this.engine.aspect < 1;
        if (!this.sonDuz) { this.sonDuz = true; const [q0, ...qs] = this.police.filter(q => this.dist - q.d < -1).sort((a, b) => a.d - b.d); this.kesen = q0 || this.police[dik ? this.yakalayan ?? 0 : this.yakalayan === 0 ? 1 : 0] || p; for (const q of qs) q.uzak = true; } // önde zaten biri varsa önünü o keser; öteki arkada, o da öndeyse bir araba boyu ileride durur
        const one = p === this.kesen, arka = this.halfL + p.hl, yer = one ? onde - 1.3 : p.uzak ? onde - 3.8 - p.hl * 2 : arka + 1.9;
        if (p.sonYan === undefined) { const y = Math.sign(p.x - this.x) || -s; p.sonYan = Math.abs(p.x - this.x) > gen - 0.5 && Math.abs(this.x + y * gen) < 5.9 ? y : Math.abs(this.x - s * gen) < 5.9 ? -s : s; } const yan = this.x + p.sonYan * gen;
        p.speed = clamp((gap - yer) * 2.6, -12, one && Math.abs(p.x - this.x) < gen - 0.3 && gap > onde ? Math.max(0, (gap - this.halfL * 1.05 - p.hl) * 3) : 30); hx = one ? (gap > onde ? yan : clamp(this.x - s * 1.2, -4.6, 4.6)) : p.uzak ? clamp(this.x - s * 2.6, -4.6, 4.6) : gap < arka + 0.3 ? yan : clamp(this.x - s * 1.1, -4.9, 4.9); p.cap = THREE.MathUtils.lerp(p.cap || 0, one && gap < onde + 0.2 ? -s * 0.6 : 0, Math.min(1, dt * 6)); } // yandan geçer, tamamen öne çıkınca önünü keser
      else if (this.state === 'finish') { const kal = this.level.length - 3.5 - pi * 1.6 - p.hl - p.d; p.speed = Math.min(p.speed, kal > 0 ? Math.sqrt(44 * kal) : Math.max(0, p.speed - 40 * dt)); hx = p.x; } // kaçtın: polisler çizgide fren yapıp geride kalır else p.speed = 0;
      if (this.kam.pf && !p.fly) hx = clamp(this.x + (Math.sign(p.x - this.x) || 1) * 4.3, -5.6, 5.6); // önden bakışta arabanın arkasına saklanmaz, omuzlarda kalır
      p.d += p.speed * dt; if (!giris) p.x += (hx - p.x) * (1 - Math.exp(-(p.pass?.ph === 'yakala' ? 5 : this.state === 'crashed' ? 9 : 2.6) * dt));
      for (const e of this.track.active) if (e.alive && (e.kind === 'obst' || e.kind === 'traffic' || e.kind === 'crates') && Math.abs(e.z - p.d) < (e.hl || 0.6) + p.hl && Math.abs(e.x - p.x) < (e.hw || 1.3) + p.hw * 0.8) this.knock(e, Math.sign(e.x - p.x) || 1);
      if (this.state === 'crashed' && !p.fly) for (const e of this.track.active) if (e.kind === 'ramp' && Math.abs(e.x - p.x) < 1.6 + p.hw && p.d + p.hl > e.z - 0.2 && p.d < e.z + e.len * 0.5) { p.d = e.z - 0.2 - p.hl; p.speed = 0; } // kaza çekiminde polis rampanın içine girmez
      if (!giris && !p.fly && this.y < 1.2) { // gövdeler iç içe girmez: önce yana itilir, yol biterse arkada kalır
        const g = this.dist - p.d, ly = this.halfL + p.hl, lx = this.gW + p.hw + 0.06, dx = p.x - this.x;
        if (Math.abs(g) < ly && Math.abs(dx) < lx) { const sg = Math.sign(dx) || 1; if (g > ly - 0.7) p.d = this.dist - ly; else if (g < 0.7 - ly) p.d = this.dist + ly; else { p.x = clamp(p.x + sg * Math.min(lx - Math.abs(dx), 14 * dt), -6, 6); if (running) this.kaydir(this.tx - sg * 3 * dt); } }
      }
      if (running && !erken && av && this.invT <= 0 && !p.pass && !(p.sersem > 0) && gap < this.halfL + p.hl * 0.5 && gap > -this.halfL && Math.abs(p.x - this.x) < 3.5) {
        this.police.forEach((q, i) => { q.pass = q === p ? { t: 0, ph: 'yakala', lane: undefined } : null; q.passCd = 9 + i * 6; q.yokT = 0; }); this.yakalayan = pi; this.yavasT = 0; this.invT = 2.6; this.parla = true; this.crashes++; this.shake = 0.6; this.kam.olay('carpma', Math.sign(this.x - p.x)); this.flash('rgba(41,121,255,0.5)'); sfx.crash();
        this.hearts--; if (this.hearts > 0) this.popText('YAKALANDIN! 💔', 'kizil', `${this.hearts} can kaldı`); else this.popText('YAKALANDIN! 🚓', 'kizil');
        if (this.hearts <= 0) { this.caught = true; this.neden = !this.gas ? 'gaz' : this.shock >= 1 ? 'sok' : this.nitro >= 0.95 ? 'nitro' : 'kac'; this.state = 'crashed'; this.endT = 0; this.kam.olay('son'); engineStop(); sfx.sirenStop?.(); sfx.lose(); $('hud').classList.add('bitti'); if (this.kam.sinema) { this.popText(''); this.banner('YAKALANDIN! 🚓', 'kizil'); } }
      }
      const blink = Math.floor(this.time * (this.kam.film ? 6 : 2)) % 2 === 0; p.red.visible = p.gr.visible = blink; p.blue.visible = p.gb.visible = !blink;
      const g2 = this.dist - p.d; spinWheels(p.car, p.d); p.car.visible = g2 > -320 && g2 < 90 && !((this.state === 'run' || this.state === 'crashed' || (this.state === 'countdown' && this.kam.film)) && !p.fly && this.kapatir(p.x, p.d, p)); p.car.position.set(p.x, (p.y || 0) + (p.fly ? Math.abs(Math.sin(p.fly.a)) * p.hw + Math.max(0, -Math.cos(p.fly.a)) * p.car.userData.height : 0), -p.d); p.car.rotation.y = this.state === 'crashed' && !p.fly ? p.cap || 0 : p.sersem > 0 && !p.fly ? (1.9 - p.sersem) * 6.6 : 0; p.car.rotation.z = p.fly ? -p.fly.a : 0;
    });
    if (!giris) { const [a, b] = this.police; if (a && b && !a.fly && !b.fly) { const o = Math.abs(a.d - b.d), ly = a.hl + b.hl + 0.25, dx = Math.abs(a.x - b.x), lx = a.hw + b.hw + 0.15; if (o < ly && dx < lx) { const g = a.d < b.d ? a : b, i = g === a ? b : a, s = Math.sign(g.x - i.x) || 1; if (ly - o < lx - dx || this.state !== 'run') g.d -= Math.min(ly - o, 16 * dt); else g.x = clamp(g.x + s * Math.min(lx - dx, 9 * dt), -6, 6); g.car.position.set(g.x, g.y || 0, -g.d); } } }
    let near = 1e9; this.policeAhead = false; for (const p of this.police) { if (p.fly || p.sersem > 0) continue; const m = Math.abs(this.dist - p.d); if (m < near) { near = m; this.policeAhead = p.d > this.dist + 4; } } // ekrandaki mesafe hep en yakın polis
    this.polisSavruk = this.police.some(p => (p.fly || (p.sersem > 0 && this.dist - p.d < 5)) && Math.abs(this.dist - p.d) < Math.min(near, 40));
    if (near > 1e8) near = Math.min(...this.police.map(p => Math.abs(this.dist - p.d))); this.policeGap = near; { const o = this.policeGos ?? near, h = near - o; this.policeGos = this.polisSavruk ? near : o + clamp(h, -45 * dt, 45 * dt); } sfx.sirenSet?.(Math.max(0, 1 - near / 90));
  }

  updateCamera(dt) { this.kam.guncelle(dt, this.vx || 0); }
  updateWind(dt) {
    const show = this.kam.sinema ? 0 : this.nitroT > 0 ? 0.55 : Math.max(0, (this.speed - 30) / 30) * 0.3, gece = this.world.T.night && !this.engine.quality.fx;
    if (!this.kam.film || this.state === 'finish') this.wind.material.opacity = 0; else this.wind.material.opacity += (show * (gece ? 0.62 : 1) - this.wind.material.opacity) * Math.min(1, dt * 4);
    if (this.wind.material.opacity < 0.01) { this.wind.visible = false; return; }
    this.wind.visible = true;
    const a = this.windGeo.attributes.position.array, col = this.windGeo.attributes.color.array, base = -this.dist;
    for (let i = 0; i < this.windP.length; i++) {
      const p = this.windP[i];
      p.z += this.speed * dt * 1.2; if (p.z > 8) { p.x = (Math.random() < 0.5 ? -1 : 1) * (2.6 + Math.random() * 6); p.y = 0.5 + Math.random() * 5; p.z = -60; p.l = 1 + Math.random() * 3; }
      const L = p.l * (1 + this.speed / 20), o = i * 6, x = this.x + p.x;
      a[o] = x; a[o + 1] = p.y; a[o + 2] = base + p.z; a[o + 3] = x; a[o + 4] = p.y; a[o + 5] = base + p.z - L; const s = gece && i % 5 > 2 ? 0 : THREE.MathUtils.smoothstep(p.z, gece ? -36 : -48, -14); col.fill(s, o, o + 6); if (gece) col.fill(s * 0.15, o + 3, o + 6); // uzakta birleşip yolu beyazlatmasın
    }
    this.windGeo.attributes.position.needsUpdate = this.windGeo.attributes.color.needsUpdate = true;
  }

  // lastik izleri, savrulan kar/toz, hareket bulanıklığı için araç hızları
  updateFx(dt, vx) {
    const T = this.tracks, S = this.spray, z = -this.dist, ground = this.y < 0.05 && !this.onRamp, amt = this.nitroT > 0 ? 1.7 : 1, theme = this.level.theme;
    const skid = this.nitroT > 0 ? 0.85 : this.boostT > 0 ? 0.6 : Math.min(0.8, Math.max(0, Math.abs(vx) - 5) * 0.16) + (this.state === 'finish' ? 0.7 : 0);
    if (this.dist > 0.2) T.put(0, this.dist - this.halfL * 0.6, this.x, ground, theme === 'snow' ? 0 : skid);
    if (ground && this.speed > 4) S.wheels(this.x, z, this.halfL, this.speed, dt, amt + Math.min(1.2, Math.abs(vx) * 0.12), -vx * 0.12);
    if (this.airT > 0.12 && this.y <= 0) S.burst(this.x, 0, z, this.speed, 34, 1.1); this.airT = this.y > 0.05 ? (this.airT || 0) + dt : 0;
    this.rivals.forEach((a, i) => { if (Math.abs(a.d - this.dist) > 190) return; if (i < 4) T.put(i + 1, a.d - a.hl * 0.6, a.x, true, 0); const dz = a.d - this.dist; if (dz > -6 && dz < 60 && a.speed > 4) S.wheels(a.x, -a.d, a.hl, a.speed, dt, 0.5); });
    this.police.forEach((p, i) => { if (Math.abs(p.d - this.dist) < 190) { T.put(5 + i, p.d - p.hl * 0.6, p.x, true, 0); if (this.dist - p.d < 4 && p.speed > 4) S.wheels(p.x, -p.d, p.hl, p.speed, dt, 0.5); } });
    let ri = 1; for (const r of this.remotes.values()) { if (r.has && ri < 8) T.put(ri, r.rd - 1.2, r.rx, !(r.y > 0.05), 0); ri++; }
    S.update(dt, this.camera, this.engine.renderer.domElement.height, this.time);
    const lv = this.engine.post ? this.engine.post.level : -1; GU.uCar.value.set(this.x, this.dist + this.halfL, this.y, this.speed); GU.uBlur.value = lv > 0 ? 0 : this.speed / 95 * (this.nitroT > 0 ? 1.6 : 1); if (this.beams) this.beams.visible = this.car.visible;
    if (lv < 1) return;
    const B = this.fx.boxes; let n = 0; this.fx.shutter = this.nitroT > 0 ? 1.7 : 1;
    const box = (o, hw, h, hl, back) => { const p = o.position, u = o.userData, v = B[n] ||= { c: new THREE.Vector3(), h: new THREE.Vector3(), v: new THREE.Vector3() }; const q = u._pp ||= p.clone(); if (o.visible) { v.v.subVectors(p, q); if (v.v.lengthSq() > 100) v.v.set(0, 0, 0); v.c.set(p.x, p.y + h / 2 + 0.04, p.z + back / 2); v.h.set(hw, h / 2 + 0.02, hl + back / 2); n++; } q.copy(p); };
    const flip = this.trick ? 0.8 : 0; box(this.car, this.halfW + 0.3 + flip, (this.car.userData.height || 1.4) + 0.4 + flip, this.halfL + 0.3, this.nitroT > 0 ? 1.4 : 0.2);
    for (const a of [...this.rivals, ...this.police]) if (n < 8 && Math.abs(a.d - this.dist) < 80) box(a.car, a.hw + 0.25, (a.car.userData.height || 1.4) + 0.3, a.hl + 0.3, 0.2);
    for (const r of this.remotes.values()) if (n < 8 && r.has) box(r.car, r.car.userData.halfW + 0.25, (r.car.userData.height || 1.4) + 0.3, r.car.userData.halfL + 0.3, 0.2);
    for (const e of this.track.active) if (n < 8 && e.obj && e.kind === 'traffic' && (e.speed > 3 || e.fly) && e.z - this.dist < 60) box(e.obj, (e.hw || 1) + 0.25, (e.h || 1.4) + 0.4, (e.hl || 2) + 0.3, 0.2);
    B.length = n;
  }

  render(dt) {
    const post = this.engine.post; if (this.world.planar) this.world.reflect(this.camera, [this.spray.o, this.wind, this.blob, ...(this.spray.air ? [this.spray.air] : [])], !!post && post.level > 1);
    this.engine.render(this.scene, this.camera, dt, this.fx);
    if (this.mirrorRT && this.state !== 'countdown') this.drawMirror();
  }
  drawMirror() {
    const R = this.engine.renderer, cv = R.domElement, W = cv.clientWidth, H = cv.clientHeight;
    if ((this.mirrorN++ % 3) === 0) {
      const mc = this.mirrorCam; mc.position.set(this.x, 1.7 + this.y, -this.dist + 0.3); mc.lookAt(this.x * 0.6, 1.1, -this.dist + 45);
      const au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
      const ro = GU.uRefOn.value; GU.uRefOn.value = 0; R.setRenderTarget(this.mirrorRT); R.render(this.scene, mc); R.setRenderTarget(null); GU.uRefOn.value = ro;
      R.shadowMap.autoUpdate = au;
    }
    const fr = document.getElementById('mirror').getBoundingClientRect();
    if (!fr.width) return;
    const ac = R.autoClear; R.autoClear = false; R.setScissorTest(true);
    R.setViewport(fr.left + 4, H - fr.bottom + 4, fr.width - 8, fr.height - 8); R.setScissor(fr.left + 4, H - fr.bottom + 4, fr.width - 8, fr.height - 8);
    R.render(this.mirrorScene, this.mirrorOrtho);
    R.setScissorTest(false); R.setViewport(0, 0, W, H); R.autoClear = ac;
  }
  // Tüm model/malzeme türlerini yükleme ekranında bir kez çiz: gölgelendirici derlemesi yarış sırasında olmasın
  go(sec) {
    if (this.state !== 'wait') return;
    const el = $('countdown'); el.dataset.w = ''; el.classList.remove('waiting'); el.textContent = '';
    this.state = 'countdown'; this.cd = sec; this.lastBeep = 4; this.goAt = performance.now() + sec * 1000;
  }
  async warmup() {
    const R = this.engine.renderer;
    this.world.update(-this.dist, this.camera, 0); this.track.update(this.dist, 0, 0); this.track.writeStars(); this.updateCamera(0.016);
    const tmp = this.track.warmObjects();
    if (this.engine.post) R.setRenderTarget(this.engine.post.rt); // derleme, gerçekten çizilecek hedef için yapılsın
    const hid = [...this.remotes.values()].map(r => r.car).filter(c => !c.visible); for (const c of hid) { c.visible = true; c.position.set(0, 0, -this.dist - 12); }
    if (R.compileAsync) await R.compileAsync(this.scene, this.camera); else R.compile(this.scene, this.camera);
    R.setRenderTarget(null); this.render(0);
    this.track.releaseWarm(tmp);
    for (const c of hid) c.visible = false;
  }

  lastikTon(gece) { this.car.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (/_(tire|trim_charcoal|rubber_trim)|^Tire/.test(m.name || '')) { const b = m.userData.asil ||= m.color.clone(); m.color.copy(b); if (gece === null) { if (m.userData.ei !== undefined) { m.envMap = null; m.envMapIntensity = m.userData.ei; delete m.userData.ei; } continue; } lastikNotr(m); m.color.multiplyScalar(gece ? 0.42 : 0.56); if (!gece && this.scene.environment) { m.userData.ei ??= m.envMapIntensity; m.envMap = this.scene.environment; m.envMapRotation.copy(this.scene.environmentRotation); m.envMapIntensity = (this.scene.environmentIntensity ?? 1) * 0.4; } } else if (/_body_pbr|^Paint/.test(m.name || '')) { const kar = gece !== null && this.world.theme === 'snow' && this.scene.environment; if (kar) { m.userData.ei ??= m.envMapIntensity; m.envMap = this.scene.environment; m.envMapRotation.copy(this.scene.environmentRotation); m.envMapIntensity = (this.scene.environmentIntensity ?? 1) * 1.55; } else if (m.userData.ei !== undefined) { m.envMap = null; m.envMapIntensity = m.userData.ei; delete m.userData.ei; } } }); } // gecenin mavi ışığında lastik masmavi görünmesin
  dispose() { for (const q of this.isik) if (q.c) q.m.color.copy(q.c); this.lastikTon(null);
    this.engine.onSlow = null;
    this.engine.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.unbindInput(); engineStop(); sfx.sirenStop?.();
    for (const a of [...this.rivals, ...this.police, ...this.remotes.values(), { car: this.car }]) { this.scene.remove(a.car); carBirak(a.car); }
    this.track.dispose(); this.world.dispose(); this.spray.dispose(); this.tracks.dispose(); if (this.beams) { this.beams.userData.geo.dispose(); this.beams.userData.mat.dispose(); }
    document.body.classList.remove('sinema', 'giris', 'sakin', 'adgoster'); $('ipucu').classList.remove('on'); $('banner').classList.remove('go'); $('pop').classList.remove('go'); document.querySelectorAll('.konfeti').forEach(e => e.remove()); for (const q of this.isik) { q.m.emissive.copy(q.e); q.m.emissiveIntensity = q.i; } $('hud').classList.add('hidden'); $('touch').classList.add('hidden'); $('countdown').textContent = ''; $('countdown').classList.remove('waiting'); $('countdown').dataset.w = ''; $('police-glow').className = 'police-glow'; $('police-glow').style.opacity = 0;
    this.mirrorRT?.dispose();
  }
}
