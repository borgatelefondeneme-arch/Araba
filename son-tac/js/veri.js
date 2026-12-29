// Oyun verisi: binalar, düşmanlar, geceler, kartlar, geliştirmeler
import { BOLGE } from './bolge.js';
import { NO, W, GOR, TUR_NO } from './diyar.js';
import { YENI, PATRON, KARTLAR, etki, diyarGece, yapilar } from './diyarveri.js';
export { YADIGAR, ANIT_GUC, kuralNe, kalipAdi } from './diyarveri.js';
export const RES = { w: 'odun', s: 'tas', g: 'altin' }, RESN = { w: 'Odun', s: 'Taş', g: 'Altın' };
export const WARM = [0, 10.5, 17.5, 26, 35, 48], HEARTH_HP = [0, 260, 420, 640, 900, 1300];

// c: seviye başına [odun, taş, altın]; req: [gün, ocak seviyesi]; tax: her sabah altın; uret: dakikada kendiliğinden gelen
export const BUILD = {
  ocak: { ad: 'Ulu Ocak', x: 0, z: 0, r: 2.1, pad: [0, 4.1], c: [[0, 0, 0], [30, 0, 15], [80, 40, 70], [160, 120, 170], [280, 210, 330]], req: [[1, 0], [2, 1], [4, 2], [7, 3], [11, 4]], ne: ['', 'Bahar halkası büyür, yeni yapılar açılır', 'Halka ormana ulaşır, ocak güçlenir', 'Halka vadiye yayılır', 'Ateş bütün vadiyi ısıtır'] },
  kule1: { ad: 'Okçu Kulesi', x: -5, z: -10.3, r: 1.5, tower: 1, c: [[10, 0, 0], [35, 20, 30], [90, 70, 100], [170, 140, 200], [280, 240, 340]], req: [[1, 1], [3, 2], [7, 3], [10, 4], [13, 5]] },
  kule2: { ad: 'Okçu Kulesi', x: 5, z: -10.3, r: 1.5, tower: 1, c: [[20, 0, 10], [35, 20, 30], [90, 70, 100], [170, 140, 200], [280, 240, 340]], req: [[2, 1], [3, 2], [7, 3], [10, 4], [13, 5]] },
  surN: { ad: 'Kuzey Suru', x: 0, z: -11.2, wall: 'N', pad: [0, -11.2], c: [[25, 0, 0], [45, 50, 25], [100, 130, 90], [180, 240, 170], [280, 380, 280]], req: [[2, 1], [4, 2], [8, 3], [10, 4], [13, 5]] },
  ev1: { ad: 'Köy Evi', x: -6.6, z: 5.2, r: 1.7, tax: [10, 18, 28, 40, 54], uret: [{ g: 2 }, { g: 4 }, { g: 7 }, { g: 11 }, { g: 16 }], c: [[15, 0, 8], [40, 15, 35], [90, 60, 95], [160, 120, 180], [260, 200, 300]], req: [[1, 1], [4, 2], [8, 3], [10, 4], [13, 5]] },
  ev2: { ad: 'Köy Evi', x: 6.6, z: 5.2, r: 1.7, tax: [10, 18, 28, 40, 54], uret: [{ g: 2 }, { g: 4 }, { g: 7 }, { g: 11 }, { g: 16 }], c: [[25, 0, 15], [40, 15, 35], [90, 60, 95], [160, 120, 180], [260, 200, 300]], req: [[2, 1], [5, 2], [8, 3], [10, 4], [13, 5]] },
  pazar: { ad: 'Pazar', x: 4.4, z: 11.4, r: 1.8, c: [[20, 5, 10], [60, 50, 70], [130, 110, 170]], req: [[2, 1], [5, 2], [9, 3]] },
  demirci: { ad: 'Demirci', x: 7.4, z: -5.4, r: 1.9, c: [[25, 0, 20]], req: [[2, 1]] },
  kisla: { ad: 'Kışla', x: -7.4, z: -5.6, r: 2.1, c: [[35, 10, 30], [60, 45, 80], [120, 100, 170], [200, 170, 280], [320, 280, 440]], req: [[3, 2], [5, 2], [8, 3], [10, 4], [13, 5]] },
  oduncu: { ad: 'Marangoz', x: -11, z: 5.6, r: 1.9, uret: [{ w: 9 }, { w: 15 }, { w: 23 }, { w: 33 }, { w: 46 }], c: [[25, 0, 20], [50, 30, 60], [100, 80, 130], [170, 140, 220], [270, 230, 340]], req: [[2, 2], [5, 2], [8, 3], [10, 4], [13, 5]] },
  maden: { ad: 'Taş Madeni', x: 11, z: 5.6, r: 2.1, uret: [{ s: 7 }, { s: 12 }, { s: 19 }, { s: 28 }, { s: 40 }], c: [[30, 10, 25], [60, 40, 65], [110, 90, 140], [180, 150, 230], [290, 240, 360]], req: [[3, 2], [6, 3], [9, 3], [11, 4], [13, 5]] },
  surE: { ad: 'Doğu Suru', x: 11.2, z: -4, wall: 'E', pad: [10.9, -3.4], c: [[25, 0, 10], [45, 50, 25], [100, 130, 90], [180, 240, 170], [280, 380, 280]], req: [[4, 2], [5, 2], [9, 3], [11, 4], [13, 5]] },
  kuleE: { ad: 'Doğu Kulesi', x: 11.4, z: .6, r: 1.5, tower: 1, c: [[30, 10, 20], [45, 35, 50], [100, 80, 110], [170, 140, 200], [280, 240, 340]], req: [[4, 2], [6, 3], [9, 3], [11, 4], [13, 5]] },
  surW: { ad: 'Batı Suru', x: -11.2, z: -4, wall: 'W', pad: [-10.9, -3.4], c: [[25, 10, 10], [50, 55, 30], [100, 130, 90], [180, 240, 170], [280, 380, 280]], req: [[6, 2], [7, 3], [10, 3], [11, 4], [13, 5]] },
  kuleW: { ad: 'Batı Kulesi', x: -11.4, z: .6, r: 1.5, tower: 1, c: [[35, 15, 25], [50, 40, 55], [100, 80, 110], [170, 140, 200], [280, 240, 340]], req: [[6, 2], [7, 3], [10, 3], [11, 4], [13, 5]] },
  asevi: { ad: 'Aşevi', x: -4.3, z: 11.4, r: 1.7, c: [[40, 20, 40], [80, 60, 100], [150, 120, 190]], req: [[5, 2], [9, 3], [11, 4]] },
  mancinik: { ad: 'Mancınık', x: -10, z: -10.2, r: 1.5, cata: 1, c: [[60, 60, 80], [120, 140, 180], [200, 240, 300]], req: [[7, 3], [11, 4], [13, 5]] },
  degirmen: { ad: 'Değirmen', x: -9.8, z: 11.2, r: 1.8, tax: [20, 38, 60], uret: [{ g: 4 }, { g: 8 }, { g: 13 }], c: [[50, 30, 40], [110, 80, 130], [190, 150, 240]], req: [[6, 3], [10, 4], [12, 5]] },
  ev3: { ad: 'Konak', x: 9.8, z: 11.2, r: 1.8, tax: [22, 42, 66], uret: [{ g: 5 }, { g: 9 }, { g: 15 }], c: [[60, 40, 50], [120, 90, 140], [200, 160, 260]], req: [[7, 3], [10, 4], [12, 5]] },
  kale: { ad: 'Krallık Kalesi', x: 10.2, z: -10, r: 2.8, c: [[180, 200, 260], [300, 340, 450], [460, 520, 700]], req: [[11, 4], [13, 5], [15, 5]] },
  // bölgelerdeki tesisler: kurulunca çevresi bahara döner, bekçiler bir daha gelmez
  b_altin: { ad: 'Altın Madeni', bolge: 'altin', r: 2.1, uret: [{ g: 9 }, { g: 16 }, { g: 25 }], c: [[45, 20, 20], [90, 70, 80], [170, 150, 180]], req: [[4, 2], [7, 3], [11, 4]] },
  b_koru: { ad: 'Kereste Kampı', bolge: 'koru', r: 1.9, uret: [{ w: 20 }, { w: 34 }, { w: 52 }], c: [[60, 30, 40], [110, 80, 100], [190, 150, 210]], req: [[6, 2], [9, 3], [12, 4]] },
  b_tas: { ad: 'Derin Taş Madeni', bolge: 'tas', r: 2.1, uret: [{ s: 17 }, { s: 29 }, { s: 45 }], c: [[80, 40, 60], [140, 90, 130], [220, 170, 240]], req: [[8, 3], [11, 4], [13, 4]] },
  b_eski: { ad: 'Kral Madeni', bolge: 'eski', r: 2.1, uret: [{ g: 10, s: 8 }, { g: 17, s: 14 }, { g: 27, s: 22 }], c: [[110, 80, 90], [190, 150, 190], [300, 250, 330]], req: [[10, 3], [12, 4], [14, 5]] },
  b_buz: { ad: 'Kristal Madeni', bolge: 'buz', r: 2.1, uret: [{ g: 12, s: 12 }, { g: 20, s: 20 }, { g: 32, s: 32 }], c: [[140, 110, 130], [230, 200, 260], [360, 320, 420]], req: [[12, 4], [13, 4], [15, 5]] },
  b_guney: { ad: 'Bağ Evi', bolge: 'guney', r: 1.8, uret: [{ g: 18, w: 14 }, { g: 30, w: 24 }, { g: 46, w: 38 }], c: [[170, 130, 170], [270, 220, 310], [420, 360, 500]], req: [[14, 4], [15, 5], [16, 5]] },
};
export const DESC = {
  ocak: 'Krallığın kalbi. Sönerse gece kaybedilir. Büyüdükçe karı eritir ve yeni yapılar açar.', kule1: 'Yaklaşan düşmana ok atar.', kule2: 'Yaklaşan düşmana ok atar.', kuleE: 'Doğudan gelenlere ok atar.', kuleW: 'Batıdan gelenlere ok atar.', surN: 'Düşmanı kuzey kapısında tutar.', surE: 'Düşmanı doğu kapısında tutar.', surW: 'Düşmanı batı kapısında tutar.', ev1: 'Altın kazandırır, her sabah bir kese bırakır.', ev2: 'Altın kazandırır, her sabah bir kese bırakır.', ev3: 'Zengin aileler bol vergi verir.', degirmen: 'Unu satılır, altın getirir.', pazar: 'Altınla odun ve taş alırsın, fazlasını satarsın.',
  demirci: 'Silahını, zırhını ve kulelerini güçlendirir.', kisla: 'Kendiliğinden asker yetiştirir. Onları birliklere ayırıp yerleştirirsin.', oduncu: 'Sen çalışmasan da odun getirir.', maden: 'Sen çalışmasan da taş getirir.', asevi: 'Kral, kahramanlar ve askerler savaşta da iyileşir.', mancinik: 'Uzaktaki kalabalığa ağır taş fırlatır.', kale: 'Kral ve ordu çok güçlenir.',
  b_altin: 'Vadinin altınını senin için çıkarır.', b_koru: 'Ulu ağaçları keser, odun yollar.', b_tas: 'Boğazdan kesme taş yollar.', b_eski: 'Eski kralların madeni: altın ve taş.', b_buz: 'Kristal çıkarır: taş ve altın.', b_guney: 'Bağdan altın, budanan dallardan odun gelir.',
};
if (NO > 1) yapilar(BUILD, DESC);
for (const id in BUILD) { const b = BUILD[id], B = BOLGE[b.bolge]; if (B) { b.x = B.x + 2; b.z = B.z - 7; } } // yeri: bölgenin kuzeyi
export const TOWER = [null, { dmg: 9, rate: 1.1, range: 12.5, n: 1, h: 4.1 }, { dmg: 15, rate: 1.35, range: 13.5, n: 1, h: 5.6 }, { dmg: 22, rate: 1.5, range: 15, n: 2, h: 6.4 }, { dmg: 31, rate: 1.6, range: 16, n: 2, h: 6.9 }, { dmg: 40, rate: 1.7, range: 17, n: 3, h: 7.3 }];
export const CATA = [null, { dmg: 45, rate: .27, range: 27, sp: 3 }, { dmg: 85, rate: .34, range: 30, sp: 3.6 }, { dmg: 140, rate: .4, range: 33, sp: 4 }];
export const WALL_HP = [0, 200, 480, 950, 1600, 2500], KALE = [1, 1.35, 1.55, 1.8];

// ---------- ordu ----------
export const ORDU = { kap: [0, 5, 9, 13, 17, 22], sure: [0, 26, 22, 18, 15, 12], birlik: [0, 2, 3, 4, 4, 4], egitAltin: [0, 12, 15, 19, 24, 30] };
export const ASKER = { k: { ad: 'Kılıçlı', m: 'asker', hp: 74, dmg: 9, rate: .95, range: 1.7, sp: 5.4, at: '1H_Melee_Attack_Slice_Diagonal', sc: .92 }, o: { ad: 'Okçu', m: 'okcu', hp: 44, dmg: 8.5, rate: .75, range: 8.6, sp: 5.4, at: '2H_Ranged_Shoot', shot: 'ok', sc: .92 } };
export const BIRLIK = [{ ad: 'Mavi birlik', renk: '#4f9be8', bay: 'flag_blue' }, { ad: 'Mor birlik', renk: '#cf5fc4', bay: 'flag_red', mor: 1 }, { ad: 'Sarı birlik', renk: '#f0b93a', bay: 'flag_yellow' }, { ad: 'Yeşil birlik', renk: '#5cb85a', bay: 'flag_green' }];
export const KOMUTAN = { ece: 'Okçular %50 daha sert vurur', boran: 'Birliğin canı %50 artar', mira: 'Birlik düşmanı tutuşturur', kuzgun: 'Birlik %40 daha hızlı vurur' };

// ---------- pazar: 1 altının karşılığı / 1 birimin altın değeri ----------
export const PAZAR = { al: [null, { w: 1.2, s: .9 }, { w: 1.5, s: 1.15 }, { w: 1.9, s: 1.45 }], sat: [null, { w: .32, s: .45 }, { w: .42, s: .55 }, { w: .52, s: .68 }] };

// ---------- inşaat süresi (saniye, seviyeye göre); kral yanında durursa yarıya iner ----------
const SURE = [0, 10, 24, 45, 70, 100], SUREO = { kule1: [0, 8], ev1: [0, 8], ocak: [0, 0, 18, 40, 70, 110], kale: [0, 60, 90, 130] };
export const insaSn = (id, lv) => SUREO[id]?.[lv] ?? Math.round(SURE[lv] * (BUILD[id].wall ? 1.2 : BUILD[id].bolge ? 1.5 : 1));

// ---------- gündüz: bölgeleri gezmeye yetecek kadar uzun, acelesi olan 2× kullanır ----------
export const GUN_BOY = (d) => NO > 1 ? Math.min(330, 215 + d * 9) : d < 2 ? 40 : d === 2 ? 210 : Math.min(330, 230 + d * 9);

export const ENEMY = {
  er: { ad: 'İskelet Er', m: 'i_er', hp: 21, dmg: 6, sp: 2.5, range: 1.5, rate: .8, g: 1, sc: .95, at: '1H_Melee_Attack_Chop' },
  okcu: { ad: 'İskelet Okçu', m: 'i_okcu', hp: 18, dmg: 6, sp: 2.4, range: 8.5, rate: .5, g: 2, sc: .95, at: '2H_Ranged_Shoot', shot: 'ok' },
  zirh: { ad: 'Zırhlı İskelet', m: 'i_zirh', hp: 78, dmg: 13, sp: 1.8, range: 1.8, rate: .6, g: 4, sc: 1.12, at: '1H_Melee_Attack_Slice_Diagonal' },
  buyucu: { ad: 'Buz Büyücüsü', m: 'i_buyucu', hp: 42, dmg: 13, sp: 2, range: 9.5, rate: .33, g: 5, sc: 1.05, at: 'Spellcast_Shoot', shot: 'buz' },
  yuzbasi: { ad: 'Kemik Yüzbaşı', m: 'i_zirh', hp: 850, dmg: 26, sp: 1.7, range: 3, rate: .5, g: 60, sc: 2.1, at: '2H_Melee_Attack_Chop', boss: 1 },
  cadi: { ad: 'Buz Cadısı', m: 'cadi', hp: 1300, dmg: 22, sp: 1.6, range: 11, rate: .4, g: 110, sc: 2, at: 'Spellcast_Shoot', shot: 'buz', boss: 1 },
  kemikkral: { ad: 'Kemik Kral', m: 'i_kral', hp: 5000, dmg: 38, sp: 1.8, range: 3.6, rate: .5, g: 0, sc: 2.6, at: '2H_Melee_Attack_Chop', boss: 1 },
};
export const HERO = {
  ece: { ad: 'Ece', unvan: 'Korucu', m: 'ece', hp: 90, dmg: 8, rate: 1.1, range: 10, sp: 6.6, at: '2H_Ranged_Shoot', shot: 'ok', yet: 'Ok Yağmuru', cd: 18 },
  boran: { ad: 'Boran', unvan: 'Ayı Postlu', m: 'boran', hp: 260, dmg: 24, rate: .8, range: 2.3, sp: 6.4, at: '2H_Melee_Attack_Slice', yet: 'Yer Sarsıntısı', cd: 20, sc: 1.1 },
  mira: { ad: 'Mira', unvan: 'Kor Büyücüsü', m: 'mira', hp: 85, dmg: 20, rate: .62, range: 9.5, sp: 6.4, at: 'Spellcast_Shoot', shot: 'kor', yet: 'Kor Yağmuru', cd: 24 },
  kuzgun: { ad: 'Kuzgun', unvan: 'Gölge', m: 'kuzgun', hp: 130, dmg: 17, rate: 1.9, range: 1.9, sp: 7.6, at: 'Dualwield_Melee_Attack_Slice', yet: 'Gölge Dansı', cd: 16 },
};
if (NO > 1) { for (const k in YENI) if ([W.dusman.Y, W.dusman.O].flat().includes(k)) ENEMY[k] = YENI[k]; for (const g in W.patron) { const k = W.patron[g]; ENEMY[k] = { ...PATRON[k], boss: 1, gun: +g }; } for (const k in W.adlar) ENEMY[k].ad = W.adlar[k]; if (GOR.shot) ENEMY.buyucu.shot = GOR.shot; }
export const SONP = NO > 1 ? W.patron[W.son] : 'kemikkral'; // yenilince diz çöken son patron
// Geceler: [saniye, yön, tür, adet, aralık]
export const NIGHTS = [null,
  [[0, 'N', 'er', 3, 1.4], [9, 'N', 'er', 5, 1.1]],
  [[0, 'N', 'er', 5, 1], [11, 'N', 'er', 8, .9]],
  [[0, 'N', 'er', 7, .9], [10, 'N', 'okcu', 3, 1.2], [18, 'N', 'er', 9, .7]],
  [[0, 'N', 'er', 8, .9], [7, 'E', 'er', 7, 1], [19, 'N', 'okcu', 4, 1], [22, 'E', 'er', 8, .8]],
  [[0, 'N', 'er', 8, .8], [8, 'E', 'okcu', 4, 1], [16, 'N', 'yuzbasi', 1, 1], [20, 'N', 'er', 9, 1.2]],
  [[0, 'W', 'er', 9, .8], [6, 'N', 'er', 8, .8], [16, 'W', 'okcu', 5, .9], [22, 'N', 'zirh', 2, 2.5], [24, 'E', 'er', 8, .7]],
  [[0, 'N', 'er', 10, .7], [9, 'E', 'zirh', 2, 2], [14, 'W', 'er', 9, .7], [23, 'N', 'okcu', 5, .8], [27, 'N', 'zirh', 2, 2]],
  [[0, 'E', 'er', 11, .6], [2, 'W', 'er', 11, .6], [14, 'N', 'buyucu', 2, 2.5], [20, 'N', 'zirh', 4, 1.6], [26, 'E', 'okcu', 6, .7]],
  [[0, 'N', 'er', 20, .35], [12, 'N', 'zirh', 4, 1.3], [16, 'E', 'buyucu', 2, 2], [22, 'W', 'okcu', 8, .6], [28, 'N', 'er', 16, .4]],
  [[0, 'N', 'er', 11, .6], [8, 'W', 'zirh', 3, 1.4], [16, 'N', 'cadi', 1, 1], [21, 'E', 'er', 11, .7], [33, 'N', 'okcu', 5, .8]],
  [[0, 'E', 'zirh', 4, 1.3], [4, 'W', 'er', 14, .55], [15, 'N', 'buyucu', 3, 1.6], [23, 'N', 'er', 17, .45], [32, 'E', 'okcu', 6, .7]],
  [[0, 'N', 'zirh', 7, .9], [6, 'E', 'er', 18, .4], [12, 'W', 'er', 18, .4], [22, 'N', 'buyucu', 4, 1.2], [28, 'W', 'okcu', 9, .5]],
  [[0, 'N', 'er', 28, .28], [10, 'E', 'buyucu', 3, 1.4], [10, 'W', 'buyucu', 3, 1.4], [20, 'N', 'zirh', 8, .8], [30, 'E', 'er', 18, .35]],
  [[0, 'N', 'yuzbasi', 1, 1], [3, 'E', 'er', 20, .4], [8, 'W', 'er', 20, .4], [20, 'E', 'yuzbasi', 1, 1], [24, 'N', 'buyucu', 5, 1], [32, 'W', 'zirh', 8, .7]],
  [[0, 'N', 'er', 20, .35], [6, 'E', 'zirh', 5, .9], [8, 'W', 'zirh', 5, .9], [18, 'N', 'kemikkral', 1, 1], [26, 'E', 'er', 16, .5], [30, 'W', 'er', 16, .5], [42, 'N', 'buyucu', 4, 1.4]],
];
// Zorluk eğrisi: ilk iki gece öğretici, sonra kalabalık ve dayanıklılık birlikte artar
const sert = (n) => Math.max(0, Math.min(1, (n - 3) / 7)); // birlikler, üretim ve yeni bölgeler geldikçe düşman da güçlenir
const uzun = (n) => Math.max(0, Math.min(1, (n - 2) / 8)); // uzun günlerin getirdiği fazladan kaynağı karşılar
const OR = { 4: 1.3, 5: 1.25, 6: 1.4, 7: 1.4, 8: 1.3, 9: 1.08 }, orta = (n) => { const a = Math.floor(n), k = n - a, p = OR[a] || 1; return k ? p + ((OR[a + 1] || 1) - p) * k : p; }; // ilk haftanın sonunda kral kapıda beklemekle yetinmesin
const usta = (n) => orta(n) * (1 + .035 * Math.max(0, Math.min(n, 14) - 6)) * (n > 15 ? 1.1 + .06 * Math.min(n - 16, 10) : 1); // yalnız yapılara güvenen köy geç gecelerde zorlanır, kralın savaşması fark yaratır
const ZOR1 = { hp: (n) => (1 + .24 * (n - 1) + .026 * (n - 1) ** 2) * (1 + sert(n)) * (1 + .15 * uzun(n)) * usta(n), dmg: (n) => (1 + .14 * (n - 1) + .006 * (n - 1) ** 2) * (1 + .5 * sert(n)) * (1 + .12 * uzun(n)), adet: (n) => n < 3 ? 1 : 1.14 + .035 * Math.min(n, 15), hiz: (n) => 1 + .012 * Math.min(n, 20), altin: (n) => 1 + .012 * n, boss: 1.9 };
// yeni diyarlarda aynı eğri, diyarın gecesine göre okunur; yadigârlar biriktikçe düşman da biraz sertleşir
const DK = [, 1, 1.08, 1.1, 1.14, 1.21, 1.3, 1.52, 1.49, 1.68, 1.76, 1.86, 1.86][NO] * (1 + .3 * TUR_NO), E = (n) => NO > 1 ? etki(n) : n;
export const ZOR = { hp: (n) => ZOR1.hp(E(n)) * DK, dmg: (n) => ZOR1.dmg(E(n)) * (1 + (DK - 1) * .6), adet: (n) => ZOR1.adet(E(n)), hiz: (n) => ZOR1.hiz(E(n)), altin: ZOR1.altin, boss: ZOR1.boss * DK };
export function gece(n) {
  const w = (NO > 1 ? diyarGece(n) : n <= LAST ? NIGHTS[n] : endless(n)).map(a => [...a]), k = ZOR.adet(n); let son = 0; for (const a of w) { if (ENEMY[a[2].replace('!', '')].boss) continue; a[3] = Math.round(a[3] * k); a[4] /= Math.sqrt(k); son = Math.max(son, a[0] + a[3] * a[4]); }
  if (n > 2) { const L = [...new Set(w.map(a => a[1]))]; L.forEach((l, i) => w.push([son + 5 + i * 2, l, n % 3 === 0 ? 'okcu' : 'er', Math.round((n % 3 === 0 ? 3 : 6) + n * .5), .5])); if (n > 6) w.push([son + 10, L[n % L.length], n % 2 ? 'zirh' : 'buyucu', 2 + (n / 5 | 0), 1.1]); } // son dalga
  return w;
}
export const SONSUZ = NO > 1 ? Object.fromEntries(Object.values(W.patron).map(k => [k, { ad: `${ENEMY[k].ad} (yankı)`, alt: 'Geriye kalan yankısı', sc: ENEMY[k].sc * .84, renk: [.5, .5, .6, .5] }])) : { kemikkral: { ad: 'Kemik Başbuğ', alt: 'Başsız kalan sürünün başı', sc: 2.15, renk: [.42, .13, .07, .5] }, cadi: { ad: 'Buz Hortlağı', alt: 'Unutulmuş bir çırak', sc: 1.65, renk: [.5, .85, 1, .5] } }; // vedalaştıklarımız geri gelmez, yerlerini başkaları alır
export const belirt = (ad) => { const o = { Demirci: 'yi', Kışla: 'yı' }[ad]; if (/[ıiuü]k$/.test(ad) || /[oa]nak$/.test(ad)) { const h = [...ad].reverse().find(c => 'aıoueiöü'.includes(c)); return `${ad.slice(0, -1)}ğ${{ a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' }[h]}`; } if (o) return `${ad}’${o}`; const u = [...ad.toLocaleLowerCase('tr')].filter(c => 'aeıioöuü'.includes(c)).pop(), e = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[u]; return `${ad}’${'aeıioöuü'.includes(ad.at(-1)) ? 'n' : ''}${e}`; }; // Okçu Kulesi’ni
export const LAST = W.son, YON = { N: 'Kuzey', E: 'Doğu', W: 'Batı' };
export function endless(n) { // Sonsuz Nöbet
  const k = n - LAST, L = ['N', 'E', 'W'], o = []; let t = 0; for (let i = 0; i < 5 + Math.min(4, k / 3 | 0); i++) { const ty = ['er', 'okcu', 'zirh', 'buyucu'][(i * 7 + n) % 4], base = { er: 16, okcu: 8, zirh: 6, buyucu: 4 }[ty]; o.push([t, L[(i + n) % 3], ty, Math.min(32, Math.round(base * (1.32 + k * .044))), { er: .35, okcu: .6, zirh: .9, buyucu: 1.2 }[ty]]); t += 6.5; }
  if (n % 3 === 0) o.push([14, L[n % 3], n % 2 ? 'yuzbasi' : 'cadi', 1, 1]); if (n % 10 === 0) o.push([20, 'N', 'kemikkral', 1, 1]); return o;
}
export const BOLUM = (d) => W.bolum.filter(b => d >= b[0]).pop()[1];

export const CARDS = {
  keskin: { ad: 'Keskin Uç', ac: 'Oklarının hasarı %25 artar', max: 6, ik: 'ok' },
  seri: { ad: 'Seri Atış', ac: '%18 daha hızlı ok atarsın', max: 5, ik: 'hiz' },
  cift: { ad: 'Çatal Ok', ac: 'Her atışta bir ok daha', max: 3, ik: 'cokok' },
  sekme: { ad: 'Seken Ok', ac: 'Oklar bir düşmana daha seker', max: 3, ik: 'sek' },
  alev: { ad: 'Kor Uçlar', ac: 'Oklar düşmanı tutuşturur', max: 3, ik: 'alev' },
  can: { ad: 'Demir Yürek', ac: 'Canın %30 artar, saniyede 1,5 can daha iyileşirsin', max: 5, ik: 'kalp' },
  adim: { ad: 'Rüzgâr Adımı', ac: '%12 daha hızlı koşarsın', max: 3, ik: 'cizme' },
  kan: { ad: 'Zafer Nefesi', ac: 'Her öldürüşte 2 can kazanırsın', max: 3, ik: 'nefes' },
  kule: { ad: 'Usta Nişancılar', ac: 'Kuleler %30 daha güçlü vurur', max: 4, ik: 'kule' },
  ordu: { ad: 'Çelik Disiplin', ac: 'Asker ve kahramanlar %25 güçlenir', max: 5, ik: 'kilic' },
  sur: { ad: 'Taş Ustası', ac: 'Surlar ve ocak %30 daha dayanıklı', max: 3, ik: 'sur' },
  kritik: { ad: 'Kral Gözü', ac: 'Kritik vuruş şansı %12 artar (2 kat hasar)', max: 4, ik: 'goz' },
  bereket: { ad: 'Bereket', ac: 'Her vuruşta 1 kaynak fazla toplarsın', max: 3, ik: 'odun' },
  hazine: { ad: 'Hazine Burnu', ac: 'Düşmanlardan %40 fazla altın', max: 3, ik: 'altin' },
  patlama: { ad: 'Taşan Kor', ac: 'Düşen iskeletler Kor Patlaması’nı %30 daha çok doldurur', max: 3, ik: 'patlama', need: 'skill' },
};
for (const k in KARTLAR) if (KARTLAR[k].d <= NO) CARDS[k] = KARTLAR[k];
export const FORGE = {
  dmg: { ad: 'Arbalet', ne: 'Hasar', c: 20, k: 1.42, max: 15, ik: 'ok' }, hp: { ad: 'Zırh', ne: 'Can', c: 18, k: 1.4, max: 12, ik: 'kalkan' }, rate: { ad: 'Kurma Kolu', ne: 'Saniyede atış', c: 25, k: 1.5, max: 8, ik: 'hiz' },
  hero: { ad: 'Yoldaşlar', ne: 'Güç', c: 30, k: 1.45, max: 12, ik: 'kilic' }, tower: { ad: 'Kule Okları', ne: 'Kule hasarı', c: 30, k: 1.45, max: 12, ik: 'kule' }, axe: { ad: 'Balta ve Kazma', ne: 'Toplama hızı', c: 20, k: 1.6, max: 5, ik: 'balta' },
};
