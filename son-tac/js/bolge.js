// Harita: ana vadi, zamanla açılan bölgeler, kaynak türleri ve yol bulma
import { NO, W, KAYITLI } from './diyar.js';
const hyp = Math.hypot;
export const HALF = 14, VADI_R = 44.6, RIVER_Z = 21.5, KOR_W = 4.6;
export const GATES = { N: { x: 0, z: -HALF, dx: 0, dz: -1 }, E: { x: HALF, z: -4, dx: 1, dz: 0 }, W: { x: -HALF, z: -4, dx: -1, dz: 0 } };
// nehrin kıvrımı diyara göre değişir, köprünün yeri hep aynıdır
const NEH = [, [.11, 1.6, 0, .05, 1.8, 1], [.085, 1.9, 2.2, .043, 1.5, -.6], [.13, 1.3, 1.1, .06, 1.9, 2.4], [.1, 1.8, 3.4, .037, 1.7, .4], [.12, 1.5, -1.2, .055, 1.6, 1.9], [.075, 2, .7, .05, 1.4, 3.1], [.1, 1.7, 2.8, .045, 1.8, -1.1], [.09, 2, -.8, .04, 1.4, 2.2], [.125, 1.4, 1.7, .058, 1.7, .9], [.095, 1.8, -2.3, .048, 1.7, 1.4], [.14, 1.2, .5, .042, 1.9, -.4], [.08, 1.9, 1.9, .052, 1.5, 2.7]][NO], NK = 22.16 - RIVER_Z - NEH[1] * Math.sin(NEH[2]) - NEH[4] * Math.sin(NEH[5]);
export const riverZ = (x) => RIVER_Z + Math.sin(x * NEH[0] + NEH[2]) * NEH[1] + Math.sin(x * NEH[3] + NEH[5]) * NEH[4] + NK;
export const inRiver = (x, z) => Math.abs(z - riverZ(x)) < 2.9 && Math.abs(x) > 1.55;

// Her bölge bir disk ve onu vadiye bağlayan düz bir geçittir. gun: açıldığı gün
const ILK = {
  altin: { ad: 'Altın Vadi', gun: 4, x: 66, z: -7, r: 15, g: [40, -5.2], renk: '#d8a63c', kaynak: 'Altın damarları', ac: ['ece', 'Doğudaki buz çöktü! Arkasında kayaların arası altın dolu.'] },
  koru: { ad: 'Sisli Orman', gun: 6, x: -66, z: -6, r: 15, g: [-40, -4.8], renk: '#4f8a4a', kaynak: 'Ulu ağaçlar, bol odun', ac: ['boran', 'Batıdaki sis dağıldı. Öyle ağaçlar var ki birine üç kişi sarılır!'] },
  tas: { ad: 'Taş Boğazı', gun: 8, x: 0, z: -67, r: 14, g: [0, -40], renk: '#8c8a92', kaynak: 'Dev kayalar, bol taş', ac: ['boran', 'Kuzey geçidi açıldı! Kaya istiyordun, al sana kaya.'] },
  eski: { ad: 'Eski Maden', gun: 10, x: 47, z: -48, r: 14, g: [29, -31], renk: '#b07a3a', kaynak: 'Altın ve taş', ac: ['mira', 'Kuzeydoğuda eski kralların madeni var. Buz artık onu tutamıyor.'] },
  buz: { ad: 'Kristal Yayla', gun: 12, x: -47, z: -48, r: 14, g: [-30.5, -29], renk: '#6fb7d8', kaynak: 'Kristal: hem taş hem altın', ac: ['mira', 'Kristallerin şarkısını duyuyorum. Kuzeybatı yolu açıldı.'] },
  guney: { ad: 'Kızıl Bağlar', gun: 14, x: 6, z: 66, r: 14, g: [9.5, 40.5], renk: '#d0702c', kaynak: 'Bol altın, kristal ve odun', ac: ['kuzgun', 'Mezarlığın arkasında bir bağ var. Yolunu buz kapamış. Yaprakları karın altında bile kızıl.'] },
};
export const BOLGE = NO === 1 ? ILK : Object.fromEntries(Object.entries(W.yer).map(([k, [x, z, r]]) => { const l = hyp(x, z), g = [x / l * 41, z / l * 41]; return [k, { ...W.bolge[k], gun: W.bolge[k].gun - (KAYITLI?.yad?.pusula ? 1 : 0), x, z, r, g }]; }).sort((a, b) => a[1].gun - b[1].gun));
export const BID = Object.keys(BOLGE);
const seg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return hyp(x - ax - dx * t, z - az - dz * t); };
export const gecit = (b, x, z) => seg(x, z, b.g[0], b.g[1], b.x, b.z);
// Yürünebilir alanın dışına uzaklık (içeride eksi). Dağlar ve orman buna göre dizilir.
export function disari(x, z) { let d = hyp(x, z) - 46; for (const k of BID) { const b = BOLGE[k]; d = Math.min(d, hyp(x - b.x, z - b.z) - b.r - .6, gecit(b, x, z) - KOR_W); } return d; }
export function bolgede(x, z, pay = 0) { if (hyp(x, z) < VADI_R - 1.5) return null; for (const k of BID) { const b = BOLGE[k]; if (hyp(x - b.x, z - b.z) < b.r + pay || (gecit(b, x, z) < KOR_W + pay && hyp(x, z) > VADI_R - 1.5)) return k; } return null; }

// Birimi vadi ve açık bölgelerin içinde tutar. Kapalı bir bölgeye dayandıysa adını döndürür
export function sikistir(u, acik) {
  const V = VADI_R + .4, r = hyp(u.x, u.z); if (r <= V) return null; let m = r - V, x = u.x * V / r, z = u.z * V / r, kapali = null;
  for (const k of BID) {
    const b = BOLGE[k], A = b.r - .3, W = KOR_W - .4, d1 = hyp(u.x - b.x, u.z - b.z) - A, d2 = gecit(b, u.x, u.z) - W; if (!acik(k)) { if (Math.min(d1, d2) < 0) kapali = k; continue; } if (d1 <= 0 || d2 <= 0) return null;
    if (d1 < m) { m = d1; const q = A / (d1 + A); x = b.x + (u.x - b.x) * q; z = b.z + (u.z - b.z) * q; } if (d2 < m) { m = d2; const dx = b.x - b.g[0], dz = b.z - b.g[1], t = Math.max(0, Math.min(1, ((u.x - b.g[0]) * dx + (u.z - b.g[1]) * dz) / (dx * dx + dz * dz))), cx = b.g[0] + dx * t, cz = b.g[1] + dz * t, q = W / (d2 + W); x = cx + (u.x - cx) * q; z = cz + (u.z - cz) * q; }
  } u.x = x; u.z = z; return kapali || 'kenar';
}

const noise2 = (x, z) => Math.sin(x * .31 + 1.7) * Math.cos(z * .27) + Math.sin(x * .13 - z * .17) * .8;
export function groundY(x, z) {
  if (x * x + z * z < 1700 && Math.abs(z - RIVER_Z) > 8) return 0; const o = disari(x, z); let y = o > 0 ? Math.min(1, o / 16) ** 1.4 * (5 + noise2(x, z) * 2.2) : 0;
  const d = Math.abs(z - riverZ(x)); if (d < 3.4) y -= 1.35 * Math.min(1, (3.4 - d) / 1.3); return y;
}

const AY = W.ayna ? -1 : 1, YV = ({ x, z }) => z < -30 && Math.abs(x) < 22 ? 'N' : z > 50 ? 'S' : Math.abs(z) < 25 ? 'E' : 'C'; // bölge hangi yolun ucunda
const yolKur = () => { const D = (x0, L) => { const b = BID.map(k => BOLGE[k]).find(b => (x0 === 'N' || x0 === 'S') ? YV(b) === x0 : YV(b) === L && Math.sign(b.x) === x0); return b ? [b.g, [b.x, b.z]] : []; }, a = (L) => L.map(([x, z]) => [x * AY, z]); return [[...a([[0, 0], [0, -14], [1.5, -24], [-1, -34]]), ...D('N')], [...a([[0, 0], [7, -1.5], [14, -4], [24, -3], [34, -6]]), ...D(AY, 'E')], [...a([[0, 0], [-7, -1.5], [-14, -4], [-24, -6], [-34, -4]]), ...D(-AY, 'E')], a([[0, 0], [0, 14], [0, 24], [1, 30], [2, 36]]), [...a([[8, -26], [14, -28], [21, -27]]), ...D(AY, 'C')], a([[1.5, -24], [8, -26]]), [...a([[-24, -6], [-26, -15], [-27, -22]]), ...D(-AY, 'C')], [[2 * AY, 36], ...D('S')]]; };
export const roads = NO > 1 ? yolKur() : [[[0, 0], [0, -14], [1.5, -24], [-1, -34], [0, -50], [0, -67]], [[0, 0], [7, -1.5], [14, -4], [24, -3], [34, -6], [50, -5.6], [66, -7]], [[0, 0], [-7, -1.5], [-14, -4], [-24, -6], [-34, -4], [-50, -5.2], [-66, -6]], [[0, 0], [0, 14], [0, 24], [1, 30], [2, 36]], [[8, -26], [14, -28], [21, -27], [29, -31], [47, -48]], [[1.5, -24], [8, -26]], [[-24, -6], [-26, -15], [-27, -22], [-30.5, -29], [-47, -48]], [[2, 36], [9.5, 40.5], [6, 66]]];
export const POI = { boran: [21 * AY, -27], mira: [-27 * AY, -23], kuzgun: [2 * AY, 35] };
// Vadideki tepeler: [x, z, çarpışma, model, boy]
const TP = { mA: 'mountain_A', mB: 'mountain_B', mC: 'mountain_C', hA: 'hills_A_trees', hB: 'hills_B_trees' };
export const TEPE = [,
  [[24.6, 6.2, 2.3, 'mC', 2.5], [24.6, 14.4, 2.4, 'mA', 2.6], [-25.6, 13, 2.4, 'mB', 2.6], [-25.4, 3.6, 2.1, 'mC', 2.2], [33, 9, 3, 'hA', 4], [-33, 6, 3, 'hB', 4], [12, -33, 3, 'hA', 4], [-12, -31, 3.2, 'hB', 4.4], [33, -20, 3.2, 'hA', 4.4], [-36, -14, 3, 'hB', 4]],
  [[27, 8.4, 3, 'hA', 4], [20.6, 13.6, 2, 'mC', 2.2], [-22.4, 5.4, 2.2, 'mA', 2.4], [-32.6, 10.6, 3.2, 'hB', 4.4], [35.4, 3.6, 2.2, 'mB', 2.4], [-14.6, -34, 3, 'hA', 4], [13.6, -36, 2.6, 'mC', 2.8], [31.6, -14.4, 2.4, 'mA', 2.6], [35, -22.6, 3, 'hB', 4], [-35, -15.6, 2.4, 'mB', 2.6]],
  [[-26, 9.6, 3.2, 'hB', 4.4], [-35, 5, 2.4, 'mA', 2.6], [23, 4.4, 2, 'mC', 2.2], [30.6, 9, 3, 'hA', 4], [20.8, 12.2, 1.8, 'mB', 2], [-11.4, -34.6, 3, 'hA', 4], [12.6, -29.6, 2.6, 'mA', 2.8], [-33.4, -15.6, 3.2, 'hB', 4.4], [36, -12.6, 2.4, 'mC', 2.6]],
  [[22.8, 9.4, 2.4, 'mB', 2.6], [31.4, 5.6, 2.4, 'mA', 2.6], [30, 14, 2.2, 'mC', 2.4], [-23.6, 10.8, 2.6, 'mA', 2.8], [-33.6, 4.8, 2.6, 'mB', 2.8], [-29.4, 14.6, 2, 'mC', 2.2], [11.6, -34.6, 2.8, 'mB', 3], [-10.6, -28, 2.4, 'mC', 2.6], [-15, -36.4, 2.6, 'mA', 2.8], [33.6, -16, 2.8, 'mB', 3], [-36, -13, 2.4, 'mA', 2.6]],
  [[-23.4, 6.4, 3, 'hA', 4], [-31.6, 13, 3.2, 'hB', 4.4], [-35.6, 3.4, 2.2, 'hA', 3.2], [24.4, 11.6, 3.2, 'hB', 4.4], [33.6, 5.4, 3, 'hA', 4], [14, -34.8, 3, 'hB', 4], [-11.4, -31, 2.8, 'hA', 3.8], [-34.6, -17, 3.2, 'hA', 4.4], [35.6, -14.6, 3, 'hB', 4]],
  [[25.6, 8, 2.6, 'mC', 2.8], [34.4, 10.6, 3, 'hA', 4], [-26.4, 8.8, 2.6, 'mA', 2.8], [-34.8, 8, 3, 'hB', 4], [10.8, -31.6, 2.6, 'mB', 2.8], [-13.4, -33.4, 3, 'hB', 4], [34, -18.4, 3, 'hA', 4], [-35.4, -14.6, 2.6, 'mC', 2.8]],
  [[25.7, 13.8, 2.7, 'mA', 2.9], [-24.4, 11.8, 2.5, 'mA', 2.7], [-30.4, -13.7, 2.6, 'mC', 2.8], [-36, 3.7, 2.7, 'mC', 2.9], [33.4, 11, 3.1, 'hA', 4.3], [17.1, -31.6, 2.6, 'mC', 2.8], [-8.2, -37.5, 2.6, 'mC', 2.8], [21.1, 6.8, 2.3, 'mA', 2.5], [-22.9, -10, 2.2, 'mC', 2.4]],
  [[-34.8, 14.7, 2.9, 'hA', 4], [-26.2, 1.9, 2.8, 'hA', 3.9], [22.4, -12.4, 3.1, 'hA', 4.3], [-36.6, 5.2, 3, 'hA', 4.2], [21.5, 4.2, 3.1, 'hA', 4.3], [34.4, -17, 2.9, 'hA', 4], [25.8, 15.8, 3.1, 'hB', 4.2], [-11.7, -31.6, 3.1, 'hA', 4.3], [-34, -11.5, 3.1, 'hA', 4.3]],
  [[-29.8, -20.5, 2.1, 'mC', 2.2], [-22.2, -15.9, 2.4, 'mA', 2.5], [-25.3, 5.5, 2.1, 'mB', 2.3], [34, 9.2, 2.3, 'mC', 2.5], [-5.4, -37.2, 2.5, 'mC', 2.7], [25.7, 2.9, 2.2, 'mB', 2.3], [17.2, -28.8, 2.2, 'mB', 2.4], [24.1, 11.5, 2.5, 'mC', 2.7], [33.7, -10.9, 2.6, 'mB', 2.8]],
  [[26, 9.4, 3, 'hA', 4.1], [-24.5, 3.3, 2.9, 'hA', 4], [36.7, 2.4, 3.2, 'hA', 4.4], [-8.1, -37.4, 2.8, 'hB', 3.9], [-16.9, -28.3, 2.8, 'hA', 3.9], [-33.8, -12.1, 3.1, 'hB', 4.3], [34.4, 14.8, 3.2, 'hA', 4.4], [24.3, -16.6, 2.8, 'hB', 3.9], [13, -36.1, 2.9, 'hB', 4]],
  [[12.7, -27.9, 2.3, 'mC', 2.5], [-30.9, 10.3, 3.2, 'hA', 4.4], [-23.5, 12.6, 2.1, 'mB', 2.3], [33.1, 10.6, 2.1, 'mB', 2.2], [-20, -17.2, 2.5, 'mC', 2.7], [-28.2, -18.4, 2.8, 'hA', 3.9], [25.9, 2, 3, 'hA', 4.2], [35.2, -16.2, 2.6, 'mC', 2.8], [-22.1, 5.1, 2.9, 'hA', 3.9]],
  [[-12.7, -30.4, 3, 'hB', 4.2], [32.8, 3.1, 2.9, 'hB', 4], [-23.6, 13.3, 2.1, 'mA', 2.2], [24.6, -18.7, 2.2, 'mC', 2.4], [-33, -15, 2, 'mC', 2.2], [23.9, 7.1, 2.3, 'mA', 2.5], [33.2, -19.4, 2.4, 'mA', 2.6], [29.7, -12.8, 2.1, 'mC', 2.3], [-26, 3.9, 3, 'hB', 4.1]]][NO].map(t => [t[0], t[1], t[2], TP[t[3]], t[4]]);
export function roadDist(x, z) { let m = 99; for (const r of roads) for (let i = 1; i < r.length; i++) m = Math.min(m, seg(x, z, ...r[i - 1], ...r[i])); return m; }

// Kaynak türleri. ver: her vuruşta, son: tükenince; don: başka yerde yeniden çıkma süresi (sn)
export const TUR = {
  agac: { ad: 'Ağaç', k: 'w', hp: 4, ver: { w: 1 }, son: { w: 2 }, r: .42, don: 50, h: 4.2, boy: [3.3, 5] },
  kuru: { ad: 'Kuru ağaç', k: 'w', hp: 2, ver: { w: 2 }, son: { w: 1 }, r: .4, don: 60, h: 4.4, m: 'tree_dead_medium', boy: [.95, 1.2] },
  cam: { ad: 'Kızıl çam', k: 'w', hp: 4, ver: { w: 2 }, son: { w: 4 }, r: .5, don: 60, h: 5.4, m: 'tree_pine_orange_medium', boy: [.85, 1.1] },
  kutuk: { ad: 'Kütük yığını', k: 'w', hp: 3, ver: { w: 3 }, son: { w: 3 }, r: 1, don: 85, h: 2, m: 'resource_lumber', boy: [4.2, 5] },
  ulu: { ad: 'Ulu ağaç', k: 'w', hp: 11, ver: { w: 2 }, son: { w: 10 }, r: .95, don: 130, h: 8, m: 'tree_single_B', boy: [7.6, 8.8] },
  kaya: { ad: 'Kaya', k: 's', hp: 4, ver: { s: 1 }, son: { s: 1 }, r: 1.1, don: 60, h: 3, m: 'rock_single_E', boy: [6.2, 8.4] },
  yigin: { ad: 'Kesme taş', k: 's', hp: 3, ver: { s: 2 }, son: { s: 3 }, r: .8, don: 90, h: 2.2, m: 'resource_stone', boy: [4.2, 5] },
  dev: { ad: 'Dev kaya', k: 's', hp: 11, ver: { s: 2 }, son: { s: 8 }, r: 2, don: 140, h: 4.2, m: 'rock_single_E', boy: [12, 14] },
  damar: { ad: 'Altın damarı', k: 'g', hp: 5, ver: { g: 1 }, son: { g: 3 }, r: 1.05, don: 95, h: 3, m: '*damar', boy: [6.2, 7.6] },
  kristal: { ad: 'Kristal', k: 'g', hp: 5, ver: { g: 1, s: 1 }, son: { g: 2, s: 2 }, r: .9, don: 95, h: 3.4, m: '*kristal', boy: [1, 1.35] },
  gok: { ad: 'Gök taşı', k: 'g', hp: 9, ver: { s: 2, g: 1 }, son: { s: 6, g: 9 }, r: 1.5, don: 0, h: 3.6, m: '*gok', boy: [9, 9] },
  araba: { ad: 'Terk edilmiş araba', k: 'g', ganimet: 1, r: 0, don: 150, h: 2.4, m: 'wheelbarrow', boy: [6.4, 6.4] },
};
if (W.tur) for (const k in W.tur) Object.assign(TUR[k], W.tur[k]);
// Hangi bölgede kaç tane var
export const DAGIT = {
  vadi: { agac: 96, kuru: 9, kutuk: 6, ulu: 3, kaya: 12, yigin: 5, dev: 2, damar: 2, araba: 2 },
  altin: { damar: 8, kaya: 4, agac: 9, kuru: 4, araba: 1 },
  koru: { agac: 30, ulu: 5, kutuk: 6, kuru: 4, araba: 1 },
  tas: { kaya: 9, dev: 4, yigin: 5, kuru: 6, damar: 1 },
  eski: { damar: 5, kaya: 5, yigin: 3, dev: 1, kuru: 5, araba: 1 },
  buz: { kristal: 8, kaya: 4, agac: 10, yigin: 2 },
  guney: { cam: 20, damar: 4, kristal: 3, ulu: 1, dev: 1, kutuk: 3, araba: 2 },
};

// Kapı, köprü ve geçitlerden dolanan yolun ilk durağı. sur(k): o sur ayakta mı
export function rota(k, x, z, sur) {
  const a = bolgede(k.x, k.z), b = bolgede(x, z), R = (p, tx, tz) => { // vadi içi: önce nehir, sonra surlar
    const kz = riverZ(k.x), tzr = riverZ(tx), s0 = Math.sign(k.z - kz), s1 = Math.sign(tz - tzr); if (s0 !== s1) { const y = riverZ(0) + s0 * 3.7; if (Math.abs(k.x) > 1.1 || Math.abs(k.z - riverZ(0)) > 4.4) { tx = 0; tz = y; } else return [0, riverZ(0) + s1 * 4.4]; }
    for (const w of 'NEW') { if (!sur(w)) continue; const G = GATES[w], hor = w === 'N', a0 = hor ? k.z - G.z : k.x - G.x, a1 = hor ? tz - G.z : tx - G.x; if (a0 * a1 >= 0) continue; const t = a0 / (a0 - a1), c = hor ? k.x + (tx - k.x) * t : k.z + (tz - k.z) * t, g = hor ? G.x : G.z; if ((hor ? Math.abs(c) : -c) > HALF + .6 || Math.abs(c - g) < 1) continue; const s = Math.sign(a1) * (Math.abs((hor ? k.x : k.z) - g) < 1 ? 2.4 : -1.1); return hor ? [G.x, G.z + s] : [G.x + s, G.z]; }
    return [tx, tz];
  };
  if (a === b) return a ? [x, z] : R(k, x, z);
  if (a) { const g = BOLGE[a].g; return hyp(k.x - g[0], k.z - g[1]) < 2 ? R(k, x, z) : g; } const g = BOLGE[b].g; return hyp(k.x - g[0], k.z - g[1]) < 3 ? [BOLGE[b].x, BOLGE[b].z] : R(k, ...g);
}
