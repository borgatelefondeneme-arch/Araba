// KayKit (CC0) modellerini oyunun kullandığı tek ikili pakete dönüştürür.
//   node tools/pack-models.mjs <kaykit klasörü>
// Çıktı: assets/modeller-veri.json (köşe verisi) + modeller.json (dizin), assets/dunya.png, assets/karakter.png
// - Sabit modeller: tek doku atlası (dunya.png), nicemlenmiş köşe verisi
// - Karakterler: tüm parçaları tek ızgarada, tek doku atlası (karakter.png)
// - Animasyonlar: 30 kare/sn kemik matrisleri (yarım hassasiyet), GPU'da okunur
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import * as THREE from 'three';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const K = process.argv[2] || '/home/user/kaykit-game-assets';
const OUT = path.join(ROOT, 'assets');
const io = new NodeIO();

function walk(d, o = []) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name === '.git') continue; const p = path.join(d, e.name); e.isDirectory() ? walk(p, o) : o.push(p); } return o; }
const files = walk(K);
const find = (pack, name) => {
  const c = files.filter(f => f.includes(pack) && [name + '.glb', name + '.gltf', name + '.gltf.glb'].includes(path.basename(f)));
  if (!c.length) throw new Error('model yok: ' + pack + ' / ' + name);
  return c[0];
};

const chunks = []; let offset = 0;
function push(typed) {
  const b = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength), pad = (4 - (offset % 4)) % 4;
  if (pad) { chunks.push(Buffer.alloc(pad)); offset += pad; }
  const at = offset; chunks.push(b); offset += b.length; return at;
}

// ---- köşe toplama ----
class Geo {
  constructor() { this.p = []; this.n = []; this.uv = []; this.g = []; this.j = []; this.w = []; this.i = []; }
  add(prim, mat, uvfn, glow, skin) {
    const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), T = prim.getAttribute('TEXCOORD_0');
    const J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0'), I = prim.getIndices();
    const base = this.p.length / 3, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mat), e = [];
    for (let k = 0; k < P.getCount(); k++) {
      v.fromArray(P.getElement(k, e)).applyMatrix4(mat); this.p.push(v.x, v.y, v.z);
      v.fromArray(N.getElement(k, e)).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      const t = T ? T.getElement(k, e) : [0, 0]; const q = uvfn(t[0], t[1]); this.uv.push(q[0], q[1]);
      this.g.push(glow ? 1 : 0);
      if (skin) {
        if (skin.rigid !== undefined) { this.j.push(skin.rigid, 0, 0, 0); this.w.push(1, 0, 0, 0); }
        else {
          const jj = J.getElement(k, []), ww = W.getElement(k, []), m = {};
          for (let a = 0; a < 4; a++) if (ww[a] > 0) { const r = skin.remap[jj[a]]; if (r === undefined) continue; m[r] = (m[r] || 0) + ww[a]; }
          const s = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 4), tot = s.reduce((a, b) => a + b[1], 0) || 1;
          for (let a = 0; a < 4; a++) { this.j.push(s[a] ? +s[a][0] : 0); this.w.push(s[a] ? s[a][1] / tot : (a === 0 && !s.length ? 1 : 0)); }
        }
      }
    }
    if (I) for (let k = 0; k < I.getCount(); k++) this.i.push(base + I.getScalar(k)); else for (let k = 0; k < P.getCount(); k++) this.i.push(base + k);
  }
  write() {
    const n = this.p.length / 3, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let k = 0; k < n; k++) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], this.p[k * 3 + a]); mx[a] = Math.max(mx[a], this.p[k * 3 + a]); }
    const sc = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1, skinned = this.j.length > 0;
    const pos = new Uint16Array(n * 4), nor = new Int8Array(n * 4), uv = new Uint16Array(n * 2);
    for (let k = 0; k < n; k++) {
      for (let a = 0; a < 3; a++) { pos[k * 4 + a] = Math.round((this.p[k * 3 + a] - mn[a]) / sc * 65535); nor[k * 4 + a] = Math.round(this.n[k * 3 + a] * 127); }
      nor[k * 4 + 3] = this.g[k] ? 127 : 0;
      uv[k * 2] = Math.round(Math.min(1, Math.max(0, this.uv[k * 2])) * 65535); uv[k * 2 + 1] = Math.round(Math.min(1, Math.max(0, this.uv[k * 2 + 1])) * 65535);
    }
    const o = { n, ic: this.i.length, mn: mn.map(r5), mx: mx.map(r5), sc: r5(sc), pos: push(pos), nor: push(nor), uv: push(uv), idx: push(new Uint16Array(this.i)) };
    if (n > 65535) throw new Error('çok büyük');
    if (skinned) {
      const w = new Uint8Array(n * 4);
      for (let k = 0; k < n; k++) { let s = 0; for (let a = 3; a > 0; a--) { w[k * 4 + a] = Math.round(this.w[k * 4 + a] * 255); s += w[k * 4 + a]; } w[k * 4] = 255 - s; }
      o.ji = push(new Uint8Array(this.j)); o.jw = push(w);
    }
    return o;
  }
}
const r5 = (x) => +x.toFixed(5);

// ---- doku atlasları (python/PIL ile) ----
// dunya.png 1024x1024: [hex][dungeon] / [halloween][rogue]    karakter.png 2048x1024: 4x2 karo
const WORLD = { hex: [0, 0, .5, .5], dungeon: [.5, 0, .5, .5], hall: [0, .5, .5, .5], rogue: [.5, .5, .5, .5] };
const CH = {}; ['kral', 'asker', 'mage', 'barbarian', 'rogue', 'kuzgun', 'iskelet', 'iskeletB'].forEach((n, i) => CH[n] = [(i % 4) / 4, (i >> 2) / 2, .25, .5]);
const uvIn = (r) => (u, v) => { u = u - Math.floor(u === 1 ? 0 : u); v = v - Math.floor(v === 1 ? 0 : v); const e = .002; return [r[0] + (e + u * (1 - 2 * e)) * r[2], r[1] + (e + v * (1 - 2 * e)) * r[3]]; };
const tex = (pack, name) => files.find(f => f.includes(pack) && path.basename(f) === name);
fs.mkdirSync(OUT, { recursive: true });
execFileSync('python3', ['-I', path.join(ROOT, 'tools/atlas.py'), OUT, tex('Medieval', 'hexagons_medieval.png'), tex('Dungeon', 'dungeon_texture.png'), tex('Halloween', 'halloweenbits_texture.png'),
  tex('adventures', 'rogue_texture.png'), tex('adventures', 'knight_texture.png'), tex('adventures', 'mage_texture.png'), tex('adventures', 'barbarian_texture.png'), tex('Skeletons', 'skeleton_texture.png')], { stdio: 'inherit' });

// ---- sabit modeller ----
const world = (n) => { const m = new THREE.Matrix4().fromArray(n.getWorldMatrix()); return m; };
const H = 'Medieval', D = 'Dungeon', L = 'Halloween', A = 'adventures';
const STATIC = [
  ...['building_archeryrange_blue', 'building_barracks_blue', 'building_blacksmith_blue', 'building_castle_blue', 'building_church_blue', 'building_home_A_blue', 'building_home_B_blue', 'building_lumbermill_blue', 'building_market_blue', 'building_mine_blue', 'building_tavern_blue', 'building_tower_A_blue', 'building_tower_B_blue', 'building_tower_base_blue', 'building_tower_catapult_blue', 'building_well_blue', 'building_windmill_blue', 'building_bridge_A', 'building_destroyed', 'building_grain', 'building_stage_A', 'building_stage_B', 'building_stage_C', 'fence_wood_straight', 'fence_wood_straight_gate', 'fence_stone_straight', 'wall_straight', 'wall_straight_gate', 'projectile_catapult', 'cloud_big', 'hill_single_A', 'hill_single_C', 'hills_A_trees', 'hills_B_trees', 'mountain_A', 'mountain_B', 'mountain_C', 'mountain_A_grass_trees', 'mountain_C_grass_trees', 'rock_single_A', 'rock_single_C', 'rock_single_D', 'rock_single_E', 'tree_single_A', 'tree_single_A_cut', 'tree_single_B', 'tree_single_B_cut', 'waterlily_A', 'waterplant_A', 'waterplant_C', 'barrel', 'bucket_arrows', 'crate_A_big', 'crate_B_big', 'crate_long_A', 'crate_long_C', 'crate_open', 'flag_blue', 'flag_red', 'flag_green', 'flag_yellow', 'building_scaffolding', 'trees_A_cut', 'resource_lumber', 'resource_stone', 'sack', 'target', 'tent', 'weaponrack', 'wheelbarrow', 'pallet'].map(n => [H, n, 'hex']),
  ...['banner_patternA_red', 'banner_shield_red', 'chest', 'chest_gold', 'coin', 'coin_stack_medium', 'coin_stack_large', 'box_stacked', 'torch', 'barrel_large', 'table_medium', 'stool', 'keg', 'rubble_half', 'rubble_large', 'pillar', 'pillar_decorated', 'column', 'wall_gated', 'sword_shield_gold', 'box_small'].map(n => [D, n, 'dungeon']),
  ...['bone_A', 'bone_B', 'skull', 'ribcage', 'crypt', 'gravestone', 'grave_A', 'grave_B', 'gravemarker_A', 'fence', 'fence_broken', 'fence_gate', 'fence_pillar', 'post_lantern', 'post_skull', 'lantern_standing', 'lantern_hanging', 'tree_dead_large', 'tree_dead_medium', 'tree_dead_small', 'tree_pine_orange_large', 'tree_pine_orange_medium', 'tree_pine_yellow_large', 'shrine', 'shrine_candles', 'arch', 'arch_gate', 'pumpkin_orange', 'pumpkin_orange_small', 'bench', 'pillar'].map(n => [L, n, 'hall', n === 'pillar' ? 'pillar_grave' : n]),
  [A, 'arrow', 'rogue', 'arrow'], [A, 'arrow_bundle', 'rogue', 'arrow_bundle'],
];
const SPLIT = { building_windmill_blue: /fan|blade|top/i, building_tower_catapult_blue: /catapult/i, wall_straight_gate: /door|gate_/i, fence_wood_straight_gate: /door|gate_/i };
const manifest = { s: {}, c: {}, a: {} };
for (const [pack, name, t, as] of STATIC) {
  const doc = await io.read(find(pack, name)), uv = uvIn(WORLD[t]), g = new Geo(), extra = [];
  for (const n of doc.getRoot().listNodes()) {
    if (!n.getMesh()) continue;
    if (SPLIT[name] && n.getName() !== name) {
      // ayrı hareketli parça: yerel eksende saklanır
      const q = new Geo(); for (const pr of n.getMesh().listPrimitives()) q.add(pr, new THREE.Matrix4(), uv, false);
      const m = world(n), pos = new THREE.Vector3(), r = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(pos, r, s);
      extra.push({ name: n.getName(), at: pos.toArray().map(r5), q: r.toArray().map(r5), ...q.write() }); continue;
    }
    for (const pr of n.getMesh().listPrimitives()) g.add(pr, world(n), uv, false);
  }
  manifest.s[as || name] = { ...g.write(), ...(extra.length ? { parts: extra } : {}) };
}

// ---- karakterler ----
const BONES = ['root', 'hips', 'upperleg.l', 'lowerleg.l', 'foot.l', 'toes.l', 'upperleg.r', 'lowerleg.r', 'foot.r', 'toes.r', 'spine', 'chest', 'upperarm.l', 'lowerarm.l', 'wrist.l', 'hand.l', 'handslot.l', 'upperarm.r', 'lowerarm.r', 'wrist.r', 'hand.r', 'handslot.r', 'head'];
manifest.bones = BONES; manifest.upper = 10;
const docs = {};
const load = async (n) => docs[n] ||= await io.read(find(n.startsWith('Skeleton') ? 'Skeletons' : A, n));
function rig(doc) {
  const skin = doc.getRoot().listSkins()[0], joints = skin.listJoints(), ib = skin.getInverseBindMatrices(), inv = {}, remap = {};
  joints.forEach((j, i) => { const n = j.getName(), k = BONES.indexOf(n); if (k >= 0) { inv[n] = new THREE.Matrix4().fromArray(ib.getElement(i, [])); remap[i] = k; } });
  return { skin, joints, inv, remap };
}
const CHAR = {
  kral: { base: 'Knight', skip: /Helmet|Sword|Shield|Head/, tex: 'kral', extra: [['Mage', /Mage_Head/, 'mage', true], ['Rogue', /^2H_Crossbow/, 'rogue']], crown: 'gold' },
  asker: { base: 'Knight', skip: /Cape|Offhand|2H_|Badge|Rectangle|Spike/, tex: 'asker' },
  ece: { base: 'Rogue', skip: /Knife|Throwable|1H_/, tex: 'rogue' },
  boran: { base: 'Barbarian', skip: /1H_|Mug|Shield/, tex: 'barbarian' },
  mira: { base: 'Mage', skip: /Wand|Spellbook/, tex: 'mage' },
  kuzgun: { base: 'Rogue_Hooded', skip: /2H_|1H_|Throwable/, tex: 'kuzgun' },
  okcu: { base: 'Rogue_Hooded', skip: /Knife|Throwable|1H_|Cape/, tex: 'rogue' },
  koylu: { base: 'Barbarian', skip: /2H_|Mug|Shield|Offhand|Hat|Cape/, tex: 'barbarian' },
  koylu2: { base: 'Rogue', skip: /Knife|Throwable|1H_|2H_|Cape/, tex: 'rogue' },
  i_er: { base: 'Skeleton_Minion', skip: /$^/, tex: 'iskelet', weapon: ['Skeleton_Blade', 'handslot.r'] },
  i_okcu: { base: 'Skeleton_Rogue', skip: /$^/, tex: 'iskelet', weapon: ['Skeleton_Crossbow', 'handslot.r'] },
  i_zirh: { base: 'Skeleton_Warrior', skip: /$^/, tex: 'iskelet', weapon: ['Skeleton_Axe', 'handslot.r'], shield: ['Skeleton_Shield_Large_A', 'handslot.l'] },
  i_buyucu: { base: 'Skeleton_Mage', skip: /$^/, tex: 'iskelet', weapon: ['Skeleton_Staff', 'handslot.r'] },
  i_kral: { base: 'Skeleton_Warrior', skip: /$^/, tex: 'iskeletB', weapon: ['Skeleton_Axe', 'handslot.r'], crown: 'ice' },
};
const I4 = new THREE.Matrix4();
for (const [id, c] of Object.entries(CHAR)) {
  const doc = await load(c.base), R = rig(doc), g = new Geo();
  const addFrom = (d, rg, re, skip, t) => {
    for (const n of d.getRoot().listNodes()) {
      const m = n.getMesh(); if (!m) continue; const nm = n.getName();
      if (re && !re.test(nm)) continue; if (skip && skip.test(nm)) continue;
      for (const pr of m.listPrimitives()) {
        const glow = pr.getMaterial()?.getName() === 'Glow', uv = uvIn(CH[t]);
        if (n.getSkin()) g.add(pr, I4, uv, glow, { remap: rg.remap });
        else {
          // kemiğe takılı parça: bağlama pozuna taşınır, sonra o kemikle hareket eder
          const par = d.getRoot().listNodes().find(x => x.listChildren().includes(n)), bone = par.getName(), k = BONES.indexOf(bone);
          const local = new THREE.Matrix4().compose(new THREE.Vector3(...n.getTranslation()), new THREE.Quaternion(...n.getRotation()), new THREE.Vector3(...n.getScale()));
          g.add(pr, R.inv[bone].clone().invert().multiply(local), uv, glow, { rigid: k });
        }
      }
    }
  };
  addFrom(doc, R, null, c.skip, c.tex);
  for (const [b, re, t, king] of c.extra || []) {
    const d = await load(b), i0 = g.i.length, v0 = g.p.length / 3; addFrom(d, rig(d), re, null, t);
    if (king) { // kral: topuz çıkarılır, siyah saç kestaneye döner
      const n = g.p.length / 3, par = Array.from({ length: n }, (_, i) => i), f = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }, key = {};
      for (let i = v0; i < n; i++) { const k = [0, 1, 2].map(a => g.p[i * 3 + a].toFixed(4)).join(); if (key[k] !== undefined) par[f(i)] = f(key[k]); else key[k] = i; }
      for (let i = i0; i < g.i.length; i += 3) { par[f(g.i[i])] = f(g.i[i + 1]); par[f(g.i[i + 1])] = f(g.i[i + 2]); }
      const C = {}; for (let i = v0; i < n; i++) { const r = f(i), q = C[r] ||= { n: 0, z: 0, y: 0, u: [] }; q.n++; q.z += g.p[i * 3 + 2]; q.y += g.p[i * 3 + 1]; }
      const drop = new Set(Object.keys(C).filter(r => C[r].z / C[r].n < -.42).map(Number)); console.log('kafa parçaları', Object.values(C).map(q => [q.n, (q.y / q.n).toFixed(2), (q.z / q.n).toFixed(2)].join('/')).join(' '), 'atılan', drop.size);
      const keep = []; for (let i = i0; i < g.i.length; i += 3) { const t3 = [g.i[i], g.i[i + 1], g.i[i + 2]], cy = t3.reduce((a, q) => a + g.p[q * 3 + 1], 0) / 3, cz = t3.reduce((a, q) => a + g.p[q * 3 + 2], 0) / 3; if (!drop.has(f(t3[0])) && !(cz < -.42 && cy < 1.56)) keep.push(...t3); } g.i.length = i0; g.i.push(...keep);
      const mg = CH.mage, kr = CH.kral; for (let i = v0; i < n; i++) { const u = (g.uv[i * 2] - mg[0]) / mg[2], v = (g.uv[i * 2 + 1] - mg[1]) / mg[3]; if (v < .25 && u >= .125 && u < .375 && g.p[i * 3 + 1] > 1.02) { const y = v * 4; { const q = C[f(i)], eye = q.n === 49; if (eye) continue; g.uv[i * 2] = kr[0] + (6.35 / 8) * kr[2]; g.uv[i * 2 + 1] = kr[1] + (.55 + y * .4) / 4 * kr[3]; } } }
    }
  }
  for (const w of [c.weapon, c.shield]) if (w) {
    const d = await io.read(find('Skeletons', w[0])), uv = uvIn(CH[c.tex]);
    for (const n of d.getRoot().listNodes()) if (n.getMesh()) for (const pr of n.getMesh().listPrimitives()) g.add(pr, R.inv[w[1]].clone().invert().multiply(world(n)), uv, false, { rigid: BONES.indexOf(w[1]) });
  }
  if (c.crown) addCrown(g, R, c.crown, CH[c.crown === 'gold' ? 'kral' : 'iskeletB']);
  manifest.c[id] = { ...g.write(), rig: c.base.startsWith('Skeleton') ? 'I' : 'A' };
}
// prosedürel taç: halka + dişler + kor taşı
function addCrown(g, R, kind, t) {
  const uv = uvIn(t), B = R.inv['head'].clone().invert(), k = BONES.indexOf('head'), gold = kind === 'gold';
  const put = (geo, mat, cell, vy0, vy1, glow) => {
    geo = geo.index ? geo : geo; const P = geo.attributes.position, N = geo.attributes.normal, base = g.p.length / 3, v = new THREE.Vector3(), M = B.clone().multiply(mat), nm = new THREE.Matrix3().getNormalMatrix(M);
    let mn = 1e9, mx = -1e9; for (let i = 0; i < P.count; i++) { mn = Math.min(mn, P.getY(i)); mx = Math.max(mx, P.getY(i)); }
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i); v.fromBufferAttribute(P, i).applyMatrix4(M); g.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); g.n.push(v.x, v.y, v.z);
      const f = (y - mn) / (mx - mn || 1), q = uv((cell[0] + .4) / 8, (cell[1] + 1 - (vy0 + (vy1 - vy0) * f)) / 4); g.uv.push(q[0], q[1]); g.g.push(glow ? 1 : 0); g.j.push(k, 0, 0, 0); g.w.push(1, 0, 0, 0);
    }
    const I = geo.index; if (I) for (let i = 0; i < I.count; i++) g.i.push(base + I.getX(i)); else for (let i = 0; i < P.count; i++) g.i.push(base + i);
  };
  const cell = gold ? [4, 1] : [2, 0], y0 = gold ? .60 : 1.02, r = gold ? .43 : .46, h = gold ? .2 : .2;
  const tilt = new THREE.Matrix4().makeRotationX(gold ? -.1 : 0), at = (x, y, z, ry = 0, s = [1, 1, 1], rx = 0) => tilt.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(...s)));
  const ring = new THREE.LatheGeometry([[r, 0], [r + .05, 0], [r + .07, h], [r + .02, h], [r, 0]].map(a => new THREE.Vector2(...a)), 20).toNonIndexed(); ring.computeVertexNormals();
  put(ring, at(0, y0, 0), cell, .25, .9);
  const band = new THREE.TorusGeometry(r + .05, .03, 6, 20); band.rotateX(Math.PI / 2); put(band, at(0, y0 + .03, 0), cell, .6, 1);
  const N = gold ? 5 : 7;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, hh = gold ? .3 : (i % 2 ? .34 : .56), x = Math.sin(a) * (r + .045), z = Math.cos(a) * (r + .045);
    const sp = new THREE.ConeGeometry(gold ? .15 : .1, hh, 4).toNonIndexed(); sp.scale(1, 1, .34); sp.computeVertexNormals(); put(sp, at(x, y0 + h + hh / 2 - .03, z, a, [1, 1, 1], .1), cell, .3, 1);
    if (gold) put(new THREE.SphereGeometry(.045, 8, 6), at(Math.sin(a) * (r + .075), y0 + h + hh - .02, Math.cos(a) * (r + .075)), cell, .8, 1);
  }
  const gem = new THREE.OctahedronGeometry(.1).toNonIndexed(); gem.scale(1, 1.3, .6); gem.computeVertexNormals(); put(gem, at(0, y0 + h * .55, r + .08), cell, .9, 1, true);
}

// ---- animasyonlar ----
const FPS = 30;
const CLIPS = {
  A: ['Knight', { Idle: 1, Unarmed_Idle: 1, Running_A: 1, Running_B: 1, Walking_A: 1, '2H_Ranged_Aiming': 1, '2H_Ranged_Shoot': 0, '1H_Ranged_Shoot': 0, '2H_Melee_Attack_Chop': 0, '2H_Melee_Attack_Slice': 0, '2H_Melee_Attack_Spin': 0, '1H_Melee_Attack_Slice_Diagonal': 0, '1H_Melee_Attack_Chop': 0, Dualwield_Melee_Attack_Slice: 0, Spellcast_Shoot: 0, Spellcast_Raise: 0, Spellcast_Long: 0, Cheer: 1, Death_A: 0, Lie_StandUp: 0, Hit_A: 0, Interact: 0, PickUp: 0, Sit_Floor_Idle: 1, Block: 0, Blocking: 1, Use_Item: 0 }],
  I: ['Skeleton_Minion', { Idle_Combat: 1, Idle: 1, Walking_D_Skeletons: 1, Walking_A: 1, Running_A: 1, '1H_Melee_Attack_Chop': 0, '1H_Melee_Attack_Slice_Diagonal': 0, '2H_Melee_Attack_Chop': 0, '2H_Melee_Attack_Spin': 0, '2H_Ranged_Shoot': 0, '1H_Ranged_Shoot': 0, Spellcast_Shoot: 0, Spellcast_Summon: 0, Spellcast_Raise: 0, Death_C_Skeletons: 0, Death_A: 0, Hit_A: 0, Skeletons_Awaken_Floor: 0, Spawn_Ground_Skeletons: 0, Taunt_Longer: 0, Taunt: 0, Sit_Floor_Idle: 1, Sit_Floor_Down: 0 }],
};
for (const [rk, [src, clips]] of Object.entries(CLIPS)) {
  const doc = await load(src), R = rig(doc), nodes = doc.getRoot().listNodes(), objs = new Map();
  for (const n of nodes) { const o = new THREE.Object3D(); o.name = n.getName(); o.position.fromArray(n.getTranslation()); o.quaternion.fromArray(n.getRotation()); o.scale.fromArray(n.getScale()); objs.set(n, o); }
  for (const n of nodes) for (const ch of n.listChildren()) objs.get(n).add(objs.get(ch));
  const roots = nodes.filter(n => !objs.get(n).parent).map(n => objs.get(n)), rest = new Map([...objs.values()].map(o => [o, [o.position.clone(), o.quaternion.clone(), o.scale.clone()]]));
  const bone = {}; for (const [n, o] of objs) if (BONES.includes(n.getName())) bone[n.getName()] = o;
  const data = [], index = {}; let frame = 0;
  for (const [cn, loop] of Object.entries(clips)) {
    const an = doc.getRoot().listAnimations().find(a => a.getName() === cn); if (!an) throw new Error('klip yok ' + rk + ' ' + cn);
    let dur = 0; const tracks = an.listChannels().map(ch => {
      const s = ch.getSampler(), times = s.getInput().getArray(), vals = s.getOutput().getArray(), o = objs.get(ch.getTargetNode()), pth = ch.getTargetPath(); dur = Math.max(dur, times[times.length - 1]);
      const step = s.getInterpolation() === 'STEP', Q = pth === 'rotation' ? THREE.QuaternionLinearInterpolant : THREE.LinearInterpolant, size = pth === 'rotation' ? 4 : 3;
      return { o, pth, it: new (step ? THREE.DiscreteInterpolant : Q)(Float32Array.from(times), Float32Array.from(vals), size) };
    });
    const count = Math.max(1, Math.round(dur * FPS) + (loop ? 0 : 1));
    for (let f = 0; f < count; f++) {
      for (const [o, r] of rest) { o.position.copy(r[0]); o.quaternion.copy(r[1]); o.scale.copy(r[2]); }
      for (const t of tracks) { const v = t.it.evaluate(Math.min(dur, f / FPS)); t.pth === 'rotation' ? t.o.quaternion.fromArray(v) : t.pth === 'translation' ? t.o.position.fromArray(v) : t.o.scale.fromArray(v); }
      roots.forEach(r => r.updateMatrixWorld(true));
      for (const b of BONES) { const m = bone[b].matrixWorld.clone().multiply(R.inv[b]).elements; data.push(m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14]); }
    }
    index[cn] = [frame, count, loop]; frame += count;
  }
  const half = new Uint16Array(data.length); for (let i = 0; i < data.length; i++) half[i] = THREE.DataUtils.toHalfFloat(data[i]);
  manifest.a[rk] = { frames: frame, at: push(half), len: half.length, clips: index };
  console.log(rk, 'kare', frame, Object.entries(index).map(([k, v]) => k + ':' + v[1]).join(' '));
}
// kemik bağlama uyumu denetimi
for (const n of ['Mage', 'Barbarian', 'Rogue', 'Rogue_Hooded', 'Skeleton_Warrior', 'Skeleton_Mage', 'Skeleton_Rogue']) {
  const a = rig(await load(n)), b = rig(await load(n.startsWith('Skel') ? 'Skeleton_Minion' : 'Knight')); let d = 0;
  for (const k of BONES) for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(a.inv[k].elements[i] - b.inv[k].elements[i])); console.log('bağlama farkı', n, d.toFixed(4));
}
fs.writeFileSync(path.join(OUT, 'modeller-veri.json'), JSON.stringify({ b64: Buffer.concat(chunks).toString('base64') })); // metin olarak: her barındırıcı sunar ve sıkıştırır
fs.writeFileSync(path.join(OUT, 'modeller.json'), JSON.stringify(manifest));
console.log('modeller', (offset / 1e6).toFixed(2), 'MB', Object.keys(manifest.s).length, 'sabit', Object.keys(manifest.c).length, 'karakter');
