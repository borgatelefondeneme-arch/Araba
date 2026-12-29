// 2.–6. diyarların oyun verisi: düşman türleri, patronlar, gece kalıpları, yapılar, yeni kartlar, yadigârlar
import { NO, W, TUR_NO } from './diyar.js';
import { BOLGE, BID } from './bolge.js';

// zehir: sn; kabuk: oktan alınan hasar oranı; sur: sura vuruş katsayısı; patlar: ölünce patlama yarıçapı; tirman: suru aşar; dalar: surun altından geçer; sifa: yanındakini iyileştirir; atil: krala sıçrar
export const YENI = {
  akrep: { ad: 'Çöl Akrebi', m: 'akrep', hp: 34, dmg: 8, sp: 3, range: 1.8, rate: .8, g: 2, sc: 1, zehir: 3, ne: 'Zehirler' },
  kazici: { ad: 'Kazıcı', m: 'i_er', hp: 38, dmg: 10, sp: 2.8, range: 1.5, rate: .9, g: 3, sc: 1.02, at: '1H_Melee_Attack_Chop', dalar: 1, renk: [1, .66, .34, .6], ne: 'Surun altından geçer' },
  yengec: { ad: 'Kabuklu Yengeç', m: 'yengec', hp: 52, dmg: 9, sp: 2.2, range: 1.9, rate: .7, g: 3, sc: 1.05, kabuk: .6, sur: 1.8, ne: 'Kabuğu oku keser, suru çabuk kırar' },
  sifaci: { ad: 'Dip Şifacısı', m: 'i_buyucu', hp: 46, dmg: 8, sp: 2, range: 9, rate: .3, g: 5, sc: 1.05, at: 'Spellcast_Shoot', shot: 'buz', sifa: 1, renk: [.4, 1.1, .7, .6], ne: 'Yanındakileri iyileştirir' },
  kozbocek: { ad: 'Köz Böceği', m: 'kozbocek', hp: 27, dmg: 7, sp: 3, range: 1.6, rate: .9, g: 2, sc: 1, patlar: 2.3, ne: 'Ölünce patlar' },
  topcu: { ad: 'Lav Topçusu', m: 'i_okcu', hp: 42, dmg: 15, sp: 1.9, range: 12.5, rate: .24, g: 5, sc: 1.1, at: '2H_Ranged_Shoot', shot: 'kor', renk: [1, .5, .25, .6], ne: 'Çok uzaktan vurur' },
  orumcek: { ad: 'Gölge Örümceği', m: 'orumcek', hp: 28, dmg: 8, sp: 3.7, range: 1.6, rate: 1, g: 2, sc: 1, tirman: 1, ne: 'Sura tırmanır' },
  golge: { ad: 'Gölge Suikastçı', m: 'golge', hp: 44, dmg: 11, sp: 4, range: 1.9, rate: 1.2, g: 5, sc: 1, at: 'Dualwield_Melee_Attack_Slice', atil: 1, rig: 'A', renk: [.34, .24, .66, .85], ne: 'Krala sıçrar' },
};
// yet: sırayla kullandığı hareketler (patron.js)
export const PATRON = {
  devakrep: { ad: 'Kızıl İğne', alt: 'Kuyuların bekçisi, dev akrep', m: 'akrep', hp: 1000, dmg: 25, sp: 2.1, range: 3.4, rate: .55, g: 90, sc: 3.2, zehir: 4, yet: ['atil', 'zehir', 'yavru'] },
  serap: { ad: 'Serap', alt: 'Gözün gördüğüne inanma', m: 'i_buyucu', hp: 1450, dmg: 21, sp: 1.7, range: 11, rate: .42, g: 140, sc: 2, at: 'Spellcast_Shoot', shot: 'kor', renk: [1, .75, .4, .6], yet: ['klon', 'yagmur', 'er'] },
  sultan: { ad: 'Susuz Sultan', alt: 'Yedi kuyunun efendisi', m: 'i_kral', hp: 5200, dmg: 37, sp: 1.8, range: 3.6, rate: .5, g: 0, sc: 2.6, at: '2H_Melee_Attack_Chop', renk: [1, .72, .3, .6], yet: ['yer', 'kum', 'er', 'don'] },
  devyengec: { ad: 'Kabuk Dede', alt: 'Gölün en yaşlı yengeci', m: 'yengec', hp: 1050, dmg: 27, sp: 1.6, range: 3.6, rate: .5, g: 95, sc: 3.3, sur: 1.6, yet: ['kabuk', 'don', 'yavru'] },
  sisgelin: { ad: 'Sis Gelini', alt: 'Adını arayan gelin', m: 'g_mira', hp: 1450, dmg: 21, sp: 1.8, range: 10.5, rate: .42, g: 145, sc: 1.95, at: 'Spellcast_Shoot', shot: 'buz', rig: 'A', renk: [.7, 1.1, 1, .6], yet: ['kayb', 'yagmur', 'er'] },
  batikkral: { ad: 'Dipteki Kral', alt: 'Kimseyi unutmayan hükümdar', m: 'i_kral', hp: 5300, dmg: 37, sp: 1.8, range: 3.6, rate: .5, g: 0, sc: 2.6, at: '2H_Melee_Attack_Chop', renk: [.25, 1, .85, .7], yet: ['dalga', 'yer', 'yavru', 'kabuk'] },
  kozana: { ad: 'Köz Ana', alt: 'Dağın karnında büyüdü', m: 'kozbocek', hp: 1000, dmg: 25, sp: 2, range: 3.4, rate: .55, g: 100, sc: 3.4, yet: ['lav', 'yavru', 'atil'] },
  curuf: { ad: 'Cüruf Komutan', alt: 'Zırhı kendi üstünde dövüldü', m: 'i_zirh', hp: 1650, dmg: 29, sp: 1.8, range: 3.1, rate: .5, g: 150, sc: 2.25, at: '2H_Melee_Attack_Chop', renk: [1, .4, .12, .65], yet: ['yer', 'lav', 'er', 'kabuk'] },
  orskral: { ad: 'Örs Kral', alt: 'Çekici bir an bile susmadı', m: 'g_boran', hp: 5400, dmg: 39, sp: 1.8, range: 3.8, rate: .5, g: 0, sc: 2.7, at: '2H_Melee_Attack_Chop', rig: 'A', renk: [1, .36, .12, .6], yet: ['yer', 'lav', 'er', 'don'] },
  agana: { ad: 'Ağ Ana', alt: 'Ormanın bütün iplerini o tutar', m: 'orumcek', hp: 1050, dmg: 24, sp: 2.5, range: 3.4, rate: .6, g: 105, sc: 3.3, tirman: 1, yet: ['ag', 'yavru', 'atil'] },
  adsiz: { ad: 'Adsız Gölge', alt: 'Yüzünü hiç göstermedi', m: 'golge', hp: 1550, dmg: 24, sp: 3.2, range: 3, rate: .9, g: 155, sc: 1.95, at: 'Dualwield_Melee_Attack_Slice', rig: 'A', renk: [.3, .18, .62, .85], yet: ['kayb', 'klon', 'atil'] },
  uykusuz: { ad: 'Uykusuz Kral', alt: 'Yirmi yıldır gözünü kırpmadı', m: 'i_kral', hp: 5500, dmg: 38, sp: 1.85, range: 3.6, rate: .5, g: 0, sc: 2.6, at: '2H_Melee_Attack_Chop', renk: [.7, .45, 1.2, .7], yet: ['kabus', 'yer', 'er', 'kayb'] },
  bekci: { ad: 'Eşik Bekçisi', alt: 'Kimsenin geçtiğini görmedi', m: 'i_zirh', hp: 1150, dmg: 28, sp: 1.8, range: 3.1, rate: .5, g: 110, sc: 2.3, at: '2H_Melee_Attack_Chop', renk: [1.1, .95, .6, .65], yet: ['yer', 'kabuk', 'don'] },
  mevsim: { ad: 'Dört Mevsim', alt: 'Bütün diyarların havası', m: 'i_buyucu', hp: 1700, dmg: 23, sp: 1.8, range: 11, rate: .45, g: 170, sc: 2.1, at: 'Spellcast_Shoot', shot: 'buz', renk: [.8, .7, 1.2, .6], yet: ['kum', 'yagmur', 'lav', 'kabus'] },
  golgearas: { ad: 'Aras’ın Gölgesi', alt: 'Tacı hiç bölüşmeyen kral', m: 'g_kral', hp: 5800, dmg: 38, sp: 2.4, range: 3.2, rate: .7, g: 0, sc: 1.9, at: '1H_Melee_Attack_Chop', rig: 'A', renk: [.24, .18, .5, .85], yet: ['atil', 'yildiz', 'klon', 'don', 'kayb'] },
};

// ---------- geceler ----------
const EDER = { er: 1, okcu: 1.3, zirh: 3.4, buyucu: 2.6, akrep: 1.7, kazici: 2.1, yengec: 2.6, sifaci: 2.8, kozbocek: 1.5, topcu: 3, orumcek: 1.6, golge: 3 };
export const etki = (n) => n <= 20 ? 3 + (n - 1) * 12.5 / 19 : 15.5 + (n - 20) * .8; // bu diyarın n. gecesi, ilk diyarın kaçıncı gecesine denk
// kalıplar: [saniye, yol sırası, tür, pay, aralık]; Y diyarın yaratığı, O özel askeri, ! seçkin
const KALIP = {
  a: ['Sürü', [0, 0, 'er', .3, .6], [8, 1, 'er', .3, .6], [18, 0, 'Y', .15, .8], [26, 1, 'er', .25, .5]],
  b: ['Ok yağmuru', [0, 0, 'er', .25, .7], [6, 0, 'okcu', .3, .7], [16, 1, 'okcu', .2, .7], [24, 0, 'er', .25, .5]],
  c: ['Yaratık akını', [0, 0, 'Y', .35, .7], [10, 1, 'Y', .35, .7], [22, 2, 'er', .3, .5]],
  d: ['Kıskaç', [0, 1, 'er', .3, .5], [0, 2, 'er', .3, .5], [14, 0, 'zirh', .25, 1.4], [24, 1, 'okcu', .15, .7]],
  e: ['Demir yürüyüş', [0, 0, 'zirh', .35, 1.3], [12, 0, 'buyucu', .15, 1.5], [18, 1, 'zirh', .25, 1.3], [28, 0, 'er', .25, .5]],
  f: ['Büyük avcı', [0, 0, 'er', .35, .7], [9, 1, 'Y', .35, .8], [30, 0, 'er', .3, .6]],
  g: ['Özel birlik', [0, 0, 'er', .35, .6], [8, 1, 'O', .3, 1.2], [20, 0, 'er', .35, .5]],
  h: ['Seçkinler', [0, 0, 'er!', .35, 2], [14, 1, 'Y!', .35, 2], [28, 2, 'zirh!', .3, 2.5]],
  i: ['Büyücü çemberi', [0, 0, 'er', .25, .5], [8, 1, 'buyucu', .3, 1.4], [18, 2, 'buyucu', .2, 1.4], [26, 0, 'er', .25, .5]],
  j: ['Üç kapı', [0, 0, 'er', .28, .5], [1, 1, 'Y', .3, .7], [2, 2, 'okcu', .2, .7], [24, 0, 'er', .22, .5]],
  k: ['Dalga dalga', [0, 0, 'er', .2, .35], [8, 1, 'er', .2, .35], [16, 2, 'er', .2, .35], [24, 0, 'Y', .2, .5], [32, 1, 'zirh', .2, 1]],
  l: ['Gölge avcıları', [0, 0, 'O', .3, 1.2], [10, 1, 'Y', .25, .7], [20, 2, 'O', .25, 1.2], [28, 0, 'er', .2, .5]],
  m: ['Kuşatma', [0, 0, 'zirh', .3, 1.2], [6, 0, 'okcu', .25, .6], [22, 0, 'O', .25, 1.2], [32, 1, 'er', .2, .5]],
  n: ['Yuva boşaldı', [0, 0, 'Y', .3, .45], [6, 1, 'Y', .3, .45], [14, 2, 'Y', .25, .45], [26, 0, 'Y!', .15, 2]],
  o: ['Büyük ordu', [0, 0, 'er', .25, .35], [8, 1, 'zirh', .25, 1.1], [16, 2, 'okcu', .2, .5], [24, 0, 'buyucu', .15, 1.2], [32, 1, 'O', .15, 1.2]],
  p: ['Sessiz avcılar', [0, 1, 'O', .3, 1], [12, 2, 'O', .3, 1], [24, 0, 'er!', .4, 1.8]],
  q: ['Ateş ve kalkan', [0, 0, 'zirh', .3, 1], [4, 0, 'O', .2, 1.4], [16, 1, 'buyucu', .25, 1.3], [26, 2, 'Y', .25, .5]],
  r: ['Boğulma', [0, 0, 'er', .5, .22], [14, 1, 'Y', .25, .4], [26, 2, 'er', .25, .25]],
  s: ['Son uyarı', [0, 1, 'zirh!', .2, 2], [4, 2, 'zirh!', .2, 2], [16, 0, 'O', .2, 1], [26, 0, 'er', .2, .3], [34, 1, 'Y', .2, .4]],
  t: ['Son gece', [0, 0, 'er', .3, .4], [8, 1, 'Y', .25, .6], [10, 2, 'O', .15, 1.4], [34, 1, 'er', .15, .5], [44, 0, 'zirh', .15, 1.2]],
};
const SOZ = W.geceler?.split(' '), sec = (v, n) => Array.isArray(v) ? v[(n * 3 + (n >> 1)) % v.length] : v, YOL = (n) => { const L = W.ayna ? ['N', 'W', 'E'] : ['N', 'E', 'W']; return L.slice(0, n < 3 ? 1 : n < 5 ? 2 : 3); };
export const kalipAdi = (n) => !SOZ ? '' : KALIP[kal(n)[0]][0];
const kal = (n) => SOZ[n - 1] || 'abcdeghijklmnopqrs'[(n * 7 + NO) % 18] + (n % 3);
export const kuralNe = (n) => { const K = W.kural; if (!K) return null; if (n > 20 ? n % 2 === 0 : K.gece.includes(n)) return K.sira ? K.sira[(n > 20 ? n / 2 : K.gece.indexOf(n)) % 4 | 0] : K.id; return null; };
export function diyarGece(n) {
  const e = etki(n), k = kal(n), L = YOL(n), r = +(k[1] || 0), ps = n > 20 ? n % 3 === 0 && Object.values(W.patron)[(n / 3 | 0) % 3] : W.patron[n], B = (19 + (e - 3) * 6.3) * (ps ? .72 : 1) * (1 + .1 * TUR_NO), Y = sec(W.dusman.Y, n), O = sec(W.dusman.O, n + 1), o = [];
  for (const [t, y, ty0, pay, ar] of KALIP[k[0]].slice(1)) { const s = ty0.endsWith('!'), q = ty0.replace('!', ''), ty = q === 'Y' ? Y : q === 'O' ? (n < 4 ? Y : O) : q, ad = Math.max(1, Math.round(B * pay / (EDER[ty] * (s ? 3.2 : 1)))); o.push([t, L[(y + r) % L.length], ty + (s ? '!' : ''), Math.min(ad, 40), Math.max(.25, ar)]); }
  if (ps) o.push([n >= 20 ? 20 : 15, 'N', ps, 1, 1]); return o;
}

// ---------- yapılar ----------
const GUNLER = { 5: 6, 7: 8, 8: 10, 9: 11, 10: 12, 11: 14, 12: 15, 13: 16, 14: 17, 15: 18, 16: 19 }, KAT = [[2, 3, 4], [2, 3, 4], [3, 4, 4], [3, 4, 5], [4, 4, 5], [4, 5, 5]], BEDEL = [[[45, 20, 20], [90, 70, 80], [170, 150, 180]], [[60, 30, 40], [110, 80, 100], [190, 150, 210]], [[80, 40, 60], [140, 90, 130], [220, 170, 240]], [[110, 80, 90], [190, 150, 190], [300, 250, 330]], [[140, 110, 130], [230, 200, 260], [360, 320, 420]], [[170, 130, 170], [270, 220, 310], [420, 360, 500]]];
export const ANIT_GUC = [1, .7, .42, .2]; // anıt seviyesine göre kuralın kalan etkisi
export function yapilar(B, DESC) {
  for (const id in B) for (const r of B[id].req) if (GUNLER[r[0]] && !B[id].bolge) r[0] = GUNLER[r[0]];
  B.surE.req[0][0] = 3; B.kuleE.req[0][0] = 3; B.surW.req[0][0] = 5; B.kuleW.req[0][0] = 5; B.surN.req[0] = [1, 1]; B.kule2.req[0] = [1, 1]; B.demirci.req[0] = [1, 1]; B.ev2.req[0] = [1, 1]; B.kisla.req[0] = [2, 2]; B.pazar.req[0] = [2, 2]; B.ocak.req[1] = [1, 1]; B.ocak.req[2] = [3, 2];
  if (W.ayna) { [B.surE.req, B.surW.req] = [B.surW.req, B.surE.req]; [B.kuleE.req, B.kuleW.req] = [B.kuleW.req, B.kuleE.req]; }
  BID.forEach((k, i) => { const b = B['b_' + k], g = BOLGE[k].gun; b.req = KAT[i].map((o, j) => [g + j * 3, o]); b.c = BEDEL[i]; });
  for (const id in W.bina) { const [ad, ne, uret, m] = W.bina[id]; B[id].ad = ad; DESC[id] = ne; if (uret) B[id].uret = uret; if (m) B[id].m = m; }
  B.anit = { ad: W.anit[0], x: -5.4, z: 16.2, r: 1.5, yan: 1, anit: 1, c: [[80, 60, 80], [180, 170, 220], [330, 300, 400]], req: [[6, 3], [11, 4], [16, 5]], ek: W.anit[2] }; DESC.anit = W.anit[1];
}

// ---------- yeni kartlar: açıldıkları diyardan sonra hep destede ----------
export const KARTLAR = {
  zehir: { d: 2, ad: 'Akrep Ucu', ac: 'Okların düşmanı 3 saniye zehirler', max: 3, ik: 'zehir' },
  serin: { d: 2, ad: 'Serin Gölge', ac: 'Yoldaşların becerileri %15 daha çabuk dolar', max: 3, ik: 'hiz' },
  don: { d: 3, ad: 'Islak Ok', ac: 'Beş oktan biri düşmanı yavaşlatır', max: 3, ik: 'damla' },
  gelgit: { d: 3, ad: 'Gelgit', ac: 'Ocak ve surlar gece boyunca kendini onarır', max: 3, ik: 'sur' },
  patlayan: { d: 4, ad: 'Patlayan Ok', ac: 'Attığın her 6 oktan biri patlar', max: 3, ik: 'patlama' },
  diken: { d: 4, ad: 'Kızgın Zırh', ac: 'Sana vuran düşman tutuşur', max: 2, ik: 'alev' },
  siyril: { d: 5, ad: 'Gölge Adımı', ac: 'Gelen her on darbeden birinden sıyrılırsın', max: 3, ik: 'cizme' },
  gozu: { d: 5, ad: 'Gece Gözü', ac: 'Okların %12 daha uzağa gider', max: 3, ik: 'goz' },
  yildiz: { d: 6, ad: 'Yıldız Yağmuru', ac: 'Savaşta her 10 saniyede bir yıldız düşer', max: 3, ik: 'yildiz' },
};
// ---------- yadigârlar: her göçte üçünden biri seçilir, sonsuza dek kalır ----------
export const YADIGAR = {
  kor: { ad: 'Kor Kavanozu', ac: 'Yeni diyarda Ulu Ocak 2. seviyeden başlar', ik: 'alev' },
  alet: { ad: 'Usta Alet Çantası', ac: 'Bütün inşaatlar %30 daha kısa sürer', ik: 'cekic' },
  kese: { ad: 'Gezgin Kesesi', ac: 'İki kat kaynakla başlarsın, vergiler %25 artar', ik: 'altin' },
  sancak: { ad: 'Eski Sancak', ac: 'Askerler ve yoldaşlar %15 güçlenir', ik: 'kilic' },
  yay: { ad: 'Ece’nin İlk Yayı', ac: 'Oklarının hasarı %15 artar', ik: 'ok' },
  kalkan: { ad: 'Taht Kalkanı', ac: 'Canın %25 artar', ik: 'kalkan' },
  cizme: { ad: 'Yel Çizmesi', ac: '%10 daha hızlı koşarsın', ik: 'cizme' },
  tohum: { ad: 'Ulu Tohum', ac: 'Her vuruşta 1 kaynak fazla toplarsın', ik: 'odun' },
  fener: { ad: 'Mira’nın Feneri', ac: 'Kuleler %20 daha güçlü vurur', ik: 'kule' },
  gunluk: { ad: 'Alaz’ın Günlüğü', ac: 'Her şafakta 4 armağan arasından seçersin', ik: 'kitap' },
  pusula: { ad: 'Kor Pusulası', ac: 'Bölgeler 1 gün erken açılır', ik: 'harita' },
  boru: { ad: 'Şafak Borusu', ac: 'Kor Patlaması %30 daha çabuk dolar', ik: 'patlama' },
};
