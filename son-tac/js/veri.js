// Oyun verisi: binalar, düşmanlar, geceler, kartlar, geliştirmeler
export const RES = { w: 'odun', s: 'tas', g: 'altin' }, RESN = { w: 'Odun', s: 'Taş', g: 'Altın' };
export const WARM = [0, 10.5, 17.5, 26, 35, 48], HEARTH_HP = [0, 260, 420, 640, 900, 1300];

// levels: [odun, taş, altın]; req: [gün, ocak seviyesi] (seviye başına)
export const BUILD = {
  ocak: { ad: 'Ulu Ocak', x: 0, z: 0, r: 2.1, pad: [0, 4.1], c: [[0, 0, 0], [30, 0, 15], [70, 35, 60], [130, 90, 140], [220, 160, 260]], req: [[1, 0], [2, 1], [4, 2], [7, 3], [11, 4]], ne: ['', 'Bahar halkası büyür, yeni yapılar açılır', 'Halka ormana ulaşır, ocak güçlenir', 'Halka vadiye yayılır', 'Ateş bütün vadiyi ısıtır'] },
  kule1: { ad: 'Okçu Kulesi', x: -5, z: -10.3, r: 1.5, tower: 1, c: [[10, 0, 0], [35, 20, 30], [80, 60, 90]], req: [[1, 1], [3, 2], [7, 3]] },
  kule2: { ad: 'Okçu Kulesi', x: 5, z: -10.3, r: 1.5, tower: 1, c: [[20, 0, 10], [35, 20, 30], [80, 60, 90]], req: [[2, 1], [3, 2], [7, 3]] },
  surN: { ad: 'Kuzey Suru', x: 0, z: -11.2, wall: 'N', pad: [0, -11.2], c: [[25, 0, 0], [40, 45, 20], [90, 110, 80]], req: [[2, 1], [4, 2], [8, 3]] },
  ev1: { ad: 'Köy Evi', x: -6.6, z: 5.2, r: 1.7, tax: [12, 24, 40], c: [[15, 0, 8], [40, 15, 30], [80, 50, 80]], req: [[1, 1], [4, 2], [8, 3]] },
  ev2: { ad: 'Köy Evi', x: 6.6, z: 5.2, r: 1.7, tax: [12, 24, 40], c: [[25, 0, 15], [40, 15, 30], [80, 50, 80]], req: [[2, 1], [5, 2], [8, 3]] },
  demirci: { ad: 'Demirci', x: 7.4, z: -5.4, r: 1.9, c: [[25, 0, 20]], req: [[2, 1]] },
  kisla: { ad: 'Kışla', x: -7.4, z: -5.6, r: 2.1, c: [[35, 10, 30], [60, 40, 70], [110, 90, 150]], req: [[3, 2], [5, 2], [9, 3]] },
  oduncu: { ad: 'Oduncu', x: -11, z: 5.6, r: 1.9, yield: ['w', 20, 40, 70], c: [[25, 0, 25], [50, 30, 60], [90, 70, 120]], req: [[3, 2], [6, 3], [9, 3]] },
  maden: { ad: 'Taş Ocağı', x: 11, z: 5.6, r: 2.1, yield: ['s', 15, 30, 55], c: [[30, 10, 25], [60, 40, 60], [100, 80, 120]], req: [[4, 2], [6, 3], [9, 3]] },
  surE: { ad: 'Doğu Suru', x: 11.2, z: -4, wall: 'E', pad: [10.9, -3.4], c: [[25, 0, 10], [40, 45, 20], [90, 110, 80]], req: [[4, 2], [5, 2], [9, 3]] },
  kuleE: { ad: 'Doğu Kulesi', x: 11.4, z: .6, r: 1.5, tower: 1, c: [[30, 10, 20], [40, 30, 40], [90, 70, 100]], req: [[4, 2], [6, 3], [9, 3]] },
  surW: { ad: 'Batı Suru', x: -11.2, z: -4, wall: 'W', pad: [-10.9, -3.4], c: [[25, 10, 10], [45, 50, 25], [90, 110, 80]], req: [[6, 2], [7, 3], [10, 3]] },
  kuleW: { ad: 'Batı Kulesi', x: -11.4, z: .6, r: 1.5, tower: 1, c: [[35, 15, 25], [45, 35, 45], [90, 70, 100]], req: [[6, 2], [7, 3], [10, 3]] },
  asevi: { ad: 'Aşevi', x: -4.3, z: 11.4, r: 1.7, c: [[40, 20, 40], [80, 60, 100]], req: [[5, 2], [9, 3]] },
  mancinik: { ad: 'Mancınık', x: -10, z: -10.2, r: 1.5, cata: 1, c: [[60, 60, 80], [110, 120, 160]], req: [[7, 3], [11, 4]] },
  degirmen: { ad: 'Değirmen', x: -9.8, z: 11.2, r: 1.8, tax: [22, 45], c: [[50, 30, 40], [100, 70, 110]], req: [[6, 3], [10, 4]] },
  ev3: { ad: 'Konak', x: 9.8, z: 11.2, r: 1.8, tax: [25, 50], c: [[60, 40, 50], [110, 80, 120]], req: [[7, 3], [10, 4]] },
  kale: { ad: 'Krallık Kalesi', x: 10.2, z: -10, r: 2.8, c: [[180, 200, 260]], req: [[11, 4]] },
};
export const DESC = {
  kule1: 'Yaklaşan düşmana ok atar', kule2: 'Yaklaşan düşmana ok atar', kuleE: 'Doğuyu korur', kuleW: 'Batıyı korur', surN: 'Düşmanı kapıda tutar', surE: 'Doğu kapısını korur', surW: 'Batı kapısını korur', ev1: 'Her sabah vergi verir', ev2: 'Her sabah vergi verir', ev3: 'Her sabah bol vergi', degirmen: 'Her sabah vergi verir',
  demirci: 'Silahını ve zırhını geliştir', kisla: 'Senin için savaşan askerler', oduncu: 'Her sabah odun getirir', maden: 'Her sabah taş getirir', asevi: 'Herkes yavaşça iyileşir', mancinik: 'Uzağa ağır taş fırlatır', kale: 'Kral ve ordu çok güçlenir',
};
export const TOWER = [null, { dmg: 9, rate: 1.1, range: 12.5, n: 1, h: 4.1 }, { dmg: 15, rate: 1.35, range: 13.5, n: 1, h: 5.6 }, { dmg: 22, rate: 1.5, range: 15, n: 2, h: 6.4 }];
export const CATA = [null, { dmg: 45, rate: .27, range: 27, sp: 3 }, { dmg: 85, rate: .34, range: 30, sp: 3.6 }];
export const WALL_HP = [0, 200, 480, 950], SOLDIERS = [0, 3, 5, 8];

export const ENEMY = {
  er: { ad: 'İskelet Er', m: 'i_er', hp: 21, dmg: 6, sp: 2.5, range: 1.5, rate: .8, g: 1, sc: .95, at: '1H_Melee_Attack_Chop' },
  okcu: { ad: 'İskelet Okçu', m: 'i_okcu', hp: 18, dmg: 6, sp: 2.4, range: 8.5, rate: .5, g: 2, sc: .95, at: '2H_Ranged_Shoot', shot: 'ok' },
  zirh: { ad: 'Zırhlı İskelet', m: 'i_zirh', hp: 78, dmg: 13, sp: 1.8, range: 1.8, rate: .6, g: 4, sc: 1.12, at: '1H_Melee_Attack_Slice_Diagonal' },
  buyucu: { ad: 'Buz Büyücüsü', m: 'i_buyucu', hp: 42, dmg: 13, sp: 2, range: 9.5, rate: .33, g: 5, sc: 1.05, at: 'Spellcast_Shoot', shot: 'buz' },
  yuzbasi: { ad: 'Kemik Yüzbaşı', m: 'i_zirh', hp: 850, dmg: 26, sp: 1.7, range: 3, rate: .5, g: 60, sc: 2.1, at: '2H_Melee_Attack_Chop', boss: 1 },
  cadi: { ad: 'Buz Cadısı', m: 'i_buyucu', hp: 1450, dmg: 22, sp: 1.6, range: 11, rate: .4, g: 110, sc: 2, at: 'Spellcast_Shoot', shot: 'buz', boss: 1 },
  kemikkral: { ad: 'Kemik Kral', m: 'i_kral', hp: 5000, dmg: 38, sp: 1.8, range: 3.6, rate: .5, g: 0, sc: 2.6, at: '2H_Melee_Attack_Chop', boss: 1 },
};
export const HERO = {
  ece: { ad: 'Ece', unvan: 'Korucu', m: 'ece', hp: 90, dmg: 8, rate: 1.1, range: 10, sp: 6.6, at: '2H_Ranged_Shoot', shot: 'ok', yet: 'Ok Yağmuru', cd: 18 },
  boran: { ad: 'Boran', unvan: 'Ayı Postlu', m: 'boran', hp: 260, dmg: 24, rate: .8, range: 2.3, sp: 6.4, at: '2H_Melee_Attack_Slice', yet: 'Yer Sarsıntısı', cd: 20, sc: 1.1 },
  mira: { ad: 'Mira', unvan: 'Kor Büyücüsü', m: 'mira', hp: 85, dmg: 20, rate: .62, range: 9.5, sp: 6.4, at: 'Spellcast_Shoot', shot: 'kor', yet: 'Kor Yağmuru', cd: 24 },
  kuzgun: { ad: 'Kuzgun', unvan: 'Gölge', m: 'kuzgun', hp: 130, dmg: 17, rate: 1.9, range: 1.9, sp: 7.6, at: 'Dualwield_Melee_Attack_Slice', yet: 'Gölge Dansı', cd: 16 },
};
// Geceler: [saniye, yön, tür, adet, aralık]
export const NIGHTS = [null,
  [[0, 'N', 'er', 3, 1.4], [9, 'N', 'er', 5, 1.1]],
  [[0, 'N', 'er', 5, 1], [11, 'N', 'er', 8, .9]],
  [[0, 'N', 'er', 7, .9], [10, 'N', 'okcu', 3, 1.2], [18, 'N', 'er', 9, .7]],
  [[0, 'N', 'er', 8, .9], [7, 'E', 'er', 7, 1], [19, 'N', 'okcu', 4, 1], [22, 'E', 'er', 8, .8]],
  [[0, 'N', 'er', 8, .8], [8, 'E', 'okcu', 4, 1], [16, 'N', 'yuzbasi', 1, 1], [20, 'N', 'er', 9, 1.2]],
  [[0, 'W', 'er', 9, .8], [6, 'N', 'er', 8, .8], [16, 'W', 'okcu', 5, .9], [22, 'N', 'zirh', 2, 2.5], [24, 'E', 'er', 8, .7]],
  [[0, 'N', 'er', 12, .6], [9, 'E', 'zirh', 2, 2], [14, 'W', 'er', 10, .6], [23, 'N', 'okcu', 6, .7], [27, 'N', 'zirh', 3, 2]],
  [[0, 'E', 'er', 12, .6], [2, 'W', 'er', 12, .6], [14, 'N', 'buyucu', 2, 2.5], [20, 'N', 'zirh', 4, 1.6], [26, 'E', 'okcu', 6, .7]],
  [[0, 'N', 'er', 20, .35], [12, 'N', 'zirh', 4, 1.3], [16, 'E', 'buyucu', 2, 2], [22, 'W', 'okcu', 8, .6], [28, 'N', 'er', 16, .4]],
  [[0, 'N', 'er', 12, .5], [8, 'W', 'zirh', 4, 1.2], [15, 'N', 'cadi', 1, 1], [18, 'E', 'er', 14, .6], [30, 'N', 'okcu', 6, .7]],
  [[0, 'E', 'zirh', 5, 1.1], [4, 'W', 'er', 16, .45], [14, 'N', 'buyucu', 4, 1.4], [22, 'N', 'er', 20, .35], [30, 'E', 'okcu', 8, .6]],
  [[0, 'N', 'zirh', 7, .9], [6, 'E', 'er', 18, .4], [12, 'W', 'er', 18, .4], [22, 'N', 'buyucu', 4, 1.2], [28, 'W', 'okcu', 9, .5]],
  [[0, 'N', 'er', 28, .28], [10, 'E', 'buyucu', 3, 1.4], [10, 'W', 'buyucu', 3, 1.4], [20, 'N', 'zirh', 8, .8], [30, 'E', 'er', 18, .35]],
  [[0, 'N', 'yuzbasi', 1, 1], [3, 'E', 'er', 20, .4], [8, 'W', 'er', 20, .4], [20, 'E', 'yuzbasi', 1, 1], [24, 'N', 'buyucu', 5, 1], [32, 'W', 'zirh', 8, .7]],
  [[0, 'N', 'er', 20, .35], [6, 'E', 'zirh', 5, .9], [8, 'W', 'zirh', 5, .9], [18, 'N', 'kemikkral', 1, 1], [26, 'E', 'er', 16, .5], [30, 'W', 'er', 16, .5], [42, 'N', 'buyucu', 4, 1.4]],
];
// Zorluk eğrisi: ilk iki gece öğretici, sonra kalabalık ve dayanıklılık birlikte artar
export const ZOR = { hp: (n) => 1 + .24 * (n - 1) + .026 * (n - 1) ** 2, dmg: (n) => 1 + .14 * (n - 1) + .006 * (n - 1) ** 2, adet: (n) => n < 3 ? 1 : 1.14 + .035 * Math.min(n, 15), hiz: (n) => 1 + .012 * Math.min(n, 20), altin: (n) => 1 + .012 * n, boss: 1.9 };
export function gece(n) {
  const w = (n <= LAST ? NIGHTS[n] : endless(n)).map(a => [...a]), k = ZOR.adet(n); let son = 0; for (const a of w) { if (ENEMY[a[2]].boss) continue; a[3] = Math.round(a[3] * k); a[4] /= Math.sqrt(k); son = Math.max(son, a[0] + a[3] * a[4]); }
  if (n > 2) { const L = [...new Set(w.map(a => a[1]))]; L.forEach((l, i) => w.push([son + 5 + i * 2, l, n % 3 === 0 ? 'okcu' : 'er', Math.round((n % 3 === 0 ? 3 : 6) + n * .5), .5])); if (n > 6) w.push([son + 10, L[n % L.length], n % 2 ? 'zirh' : 'buyucu', 2 + (n / 5 | 0), 1.1]); } // son dalga
  return w;
}
export const LAST = 15, YON = { N: 'Kuzey', E: 'Doğu', W: 'Batı' };
export function endless(n) { // Sonsuz Kış
  const k = n - LAST, L = ['N', 'E', 'W'], o = []; let t = 0; for (let i = 0; i < 5 + Math.min(4, k / 3 | 0); i++) { const ty = ['er', 'okcu', 'zirh', 'buyucu'][(i * 7 + n) % 4], base = { er: 16, okcu: 8, zirh: 6, buyucu: 4 }[ty]; o.push([t, L[(i + n) % 3], ty, Math.min(30, Math.round(base * (1 + k * .06))), { er: .35, okcu: .6, zirh: .9, buyucu: 1.2 }[ty]]); t += 6.5; }
  if (n % 3 === 0) o.push([14, L[n % 3], n % 2 ? 'yuzbasi' : 'cadi', 1, 1]); if (n % 10 === 0) o.push([20, 'N', 'kemikkral', 1, 1]); return o;
}
export const BOLUM = (d) => d > LAST ? 'Sonsuz Kış' : d > 10 ? 'Kemik Kral' : d > 5 ? 'Buzun Fısıltısı' : 'Son Kor';

export const CARDS = {
  keskin: { ad: 'Keskin Uç', ac: 'Oklarının hasarı %25 artar', max: 6, ik: 'ok' },
  seri: { ad: 'Seri Atış', ac: '%18 daha hızlı ok atarsın', max: 5, ik: 'hiz' },
  cift: { ad: 'Çatal Ok', ac: 'Her atışta bir ok daha', max: 3, ik: 'cokok' },
  sekme: { ad: 'Seken Ok', ac: 'Oklar bir düşmana daha seker', max: 3, ik: 'sek' },
  alev: { ad: 'Kor Uçlar', ac: 'Oklar düşmanı tutuşturur', max: 3, ik: 'alev' },
  can: { ad: 'Demir Yürek', ac: 'Canın %30 artar ve yenilenir', max: 5, ik: 'kalp' },
  adim: { ad: 'Rüzgâr Adımı', ac: '%12 daha hızlı koşarsın', max: 3, ik: 'cizme' },
  kan: { ad: 'Zafer Nefesi', ac: 'Her öldürüşte 2 can kazanırsın', max: 3, ik: 'nefes' },
  kule: { ad: 'Usta Nişancılar', ac: 'Kuleler %30 daha güçlü vurur', max: 4, ik: 'kule' },
  ordu: { ad: 'Çelik Disiplin', ac: 'Asker ve kahramanlar %25 güçlenir', max: 5, ik: 'kilic' },
  sur: { ad: 'Taş Ustası', ac: 'Surlar ve ocak %30 dayanıklı', max: 3, ik: 'sur' },
  kritik: { ad: 'Kral Gözü', ac: 'Kritik vuruş şansı %12 artar', max: 4, ik: 'goz' },
  bereket: { ad: 'Bereket', ac: 'Ağaç ve taştan 1 fazla kaynak', max: 3, ik: 'odun' },
  hazine: { ad: 'Hazine Burnu', ac: 'Düşmanlardan %40 fazla altın', max: 3, ik: 'altin' },
  patlama: { ad: 'Taşan Kor', ac: 'Kor Patlaması daha çabuk dolar', max: 3, ik: 'patlama', need: 'skill' },
};
export const FORGE = {
  dmg: { ad: 'Arbalet', ac: 'Hasar +3', c: 20, k: 1.42, max: 15, ik: 'ok' }, hp: { ad: 'Zırh', ac: 'Can +25', c: 18, k: 1.4, max: 12, ik: 'kalkan' }, rate: { ad: 'Kurma Kolu', ac: 'Atış hızı +%7', c: 25, k: 1.5, max: 8, ik: 'hiz' },
  hero: { ad: 'Yoldaşlar', ac: 'Kahraman gücü +%15', c: 30, k: 1.45, max: 12, ik: 'kilic' }, tower: { ad: 'Kule Okları', ac: 'Kule hasarı +%15', c: 30, k: 1.45, max: 12, ik: 'kule' }, axe: { ad: 'Balta ve Kazma', ac: '%20 daha hızlı topla', c: 20, k: 1.6, max: 5, ik: 'balta' },
};
