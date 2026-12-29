import { ote } from './ote.js';
// Diyarlar: on iki dünyanın görünüşü, haritası, düşmanı ve kuralı. Hangi diyarda olunduğu kayıttan okunur;
// diyar değişince sayfa yeniden açılır, bütün dünya yeni tanıma göre kurulur.
// GEC: diyar değişirken bir önceki sayfadan gelen not ('1' yeni diyara varış, 'yeni' ilk diyarda yeni oyun); depolama kapalıysa kayıt da pencere adıyla taşınır
const AD = (() => { const s = window.name || ''; if (!s.startsWith('sontac|')) return null; window.name = ''; const i = s.indexOf('|', 7); try { return { im: s.slice(7, i), S: JSON.parse(s.slice(i + 1) || 'null') }; } catch { return null; } })();
export const GEC = (() => { try { const k = sessionStorage.getItem('sontac_gec'); sessionStorage.removeItem('sontac_gec'); return k || AD?.im || ''; } catch { return AD?.im || ''; } })();
// js/basla.js hesaptaki kaydı bulduysa SONTAC_KAYIT olarak bırakır
const oku = () => { if (AD?.S) return AD.S; if (globalThis.SONTAC_KAYIT) return globalThis.SONTAC_KAYIT; try { return JSON.parse(localStorage.getItem('sontac_v1')); } catch { return null; } };
export const SONNO = 12, KAYITLI = oku(), NO = Math.max(1, Math.min(SONNO, KAYITLI?.v === 1 && KAYITLI.dunya || 1)), TUR_NO = KAYITLI?.tur || 0;

/* gor: zemin [çim koyu, açık, benek], yol, maden toprağı, ortu [koyu, açık, yolda] (ateşin ulaşmadığı yer), ortuTip, nesne: örtünün nesnelerdeki rengi,
   su [koyu, açık], donuk: ateşten uzakta suyun hâli, boya: dunya.png hücreleri (0,3 çatı; 1,2 yaprak; 0,2 ve 2,1 otlak; 2,2 kaya; 2,0 taş duvar),
   kemik/kumas: iskeletler, glow: göz ve kor ışığı, hava: uçuşan taneler */
const G1 = {
  zemin: ['#6a9a3c', '#93b950', '#4c8238'], yol: ['#b98a56', '#d3a873'], maden: ['#8b8078', '#b3a898'], kenar: '#5d4a33', ortu: ['#d3e0f2', '#f4f8ff', '#b9cbe4'], ortuTip: 'kar', nesne: [.80, .88, .97], su: ['#1f7fb0', '#49b9cf'], donuk: ['#a9d3ea', '#dff2fb'],
  cim: ['#5c8f38', '#b5d565'], cicek: ['#ffffff', '#ff7a9c', '#ffd34d', '#b48cff', '#ff9a4d'], duvar: ['#c9ecfb', '#3f8fc0'], bulut: ['#eaf3fb', '#7f93a8'], boya: {}, glow: [.25, 2.6, 2.4], hava: 'kar', agac: ['tree_single_A', 'tree_single_B'], kiyi: ['tree_single_A', 'tree_single_B'], env: {}, engel: 'Buz', cozul: 'çözülecek', toz: [.95, .97, 1], parca: [.75, .95, 1.1], harita: ['#c9d8ec', '#e9f1fb', '#7fa86b'],
};
const ek = (g, o) => ({ ...g, ...o, env: o.env || {} });

export const DIYAR = [null,
  { no: 1, ad: 'Kor Diyarı', alt: 'Bitmeyen kışın vadisi', son: 15, gor: G1, bolum: [[1, 'Son Kor'], [6, 'Buzun Fısıltısı'], [11, 'Kemik Kral'], [16, 'Sonsuz Nöbet']] },

  // ---------------------------------------------------------------- 2: çöl
  {
    no: 2, rehber: [['zumrut', .74, 'boran']], ad: 'Kavruk Çöl', alt: 'Suyun saklandığı diyar', son: 20, ozet: 'Kum fırtınaları, akrepler ve bir damla suyu bile paylaşmayan Susuz Sultan.', bolum: [[1, 'Kuru Kuyular'], [6, 'Kızıl İğne'], [13, 'Serap'], [18, 'Susuz Sultan'], [21, 'Sonsuz Nöbet']],
    gor: ek(G1, {
      zemin: ['#7ba23e', '#a9c257', '#5e8f3c'], yol: ['#c08a4c', '#dcae6e'], maden: ['#b07a4c', '#d6a56c'], kenar: '#8a5f34', ortu: ['#dcb475', '#f1d59c', '#c99a5c'], ortuTip: 'kum', nesne: [.86, .66, .40], su: ['#1c8f9e', '#63d2c4'], donuk: ['#9a7c4e', '#c2a064'],
      cim: ['#6f9a38', '#cfdc6e'], cicek: ['#ffffff', '#ff5f7a', '#ffb02e', '#ff8ad1', '#fff07a'], duvar: ['#d79a58', '#7a3f12'], bulut: ['#f0d6a4', '#a87a44'], boya: { '0,3': '#1fa3a0', '1,2': '#5f9e3a', '0,2': '#c8a052', '2,1': '#d9b468', '2,2': '#c98a55', '2,0': '#d8b98c' }, kemik: '#e8cf9a', kumas: '#8a3b22', glow: [2.8, 1.0, .15], hava: 'kum', kurut: [.82, .62, .36, .55], kristal: ['#9ff0dc', '#1f9e88'], bocek: [2, 1.5, .5],
      agac: ['*palmiye', '*palmiye', '*kaktus'], kiyi: ['*palmiye', '*kaktus', '*kaktus'], engel: 'Kum duvarı', cozul: 'yıkılacak', toz: [.92, .76, .5], parca: [1, .74, .42], harita: ['#e2bd80', '#f2d9a6', '#8fae4e'],
      env: { gunduz: { sun: '#ffe9b0', si: 3, hs: '#ffeccc', hg: '#c79a62', fog: '#f0d09a' }, ikindi: { sun: '#ffb866', fog: '#eab078', hs: '#ffd8b0' }, aksam: { sun: '#ff7a3a', fog: '#cf6f4c', hs: '#d98aa0' }, gece: { sun: '#8fa6e8', hs: '#5a6cb0', hg: '#33284a', fog: '#231f42' }, safak: { fog: '#f6c2a0' }, ayaz: { sun: '#e8b070', hs: '#c89a70', hg: '#6a4a34', fog: '#b98a5c' } },
    }),
    tur: { agac: { ad: 'Palmiye' }, kuru: { ad: 'Kaktüs', m: '*kaktus', boy: [2.8, 3.8], h: 3 }, cam: { ad: 'Yaşlı hurma', m: '*palmiye', boy: [5.4, 6.6] }, ulu: { ad: 'Ulu hurma', m: '*palmiye', boy: [7.2, 8.2] }, kristal: { ad: 'Güneş camı' } },
    sus: { koru: 'hurma', altin: 'altin', tas: 'kanyon', eski: 'saray', buz: 'camvadi', guney: 'vaha' }, yerler: { boran: 'kuyu', mira: 'kervan', kuzgun: 'saraykapi' },
    yer: { koru: [-9, 66, 14], altin: [66, -10, 15], tas: [-67, -3, 15], eski: [4, -68, 14], buz: [47, -48, 14], guney: [-48, -47, 14] },
    bolge: {
      koru: { ad: 'Hurmalık', gun: 3, renk: '#7f9a3e', kaynak: 'Hurma ağaçları, bol odun', ac: ['boran', 'Güneydeki kum çekildi! Hurma var orada, hurma! Boran hurmayı görmeden iki gün yaşamaz!'] },
      altin: { ad: 'Parlayan Kumul', gun: 5, renk: '#e0b040', kaynak: 'Kumun altında altın', ac: ['ece', 'Doğudaki kumul parlıyor. Güneşten değil, altından.'] },
      tas: { ad: 'Kızıl Kanyon', gun: 8, renk: '#b5532e', kaynak: 'Kızıl kayalar, bol taş', ac: ['boran', 'Batıda bir kanyon açıldı. Kayaları pişmiş tuğla gibi, hazır gelmiş!'] },
      eski: { ad: 'Gömülü Saray', gun: 10, renk: '#a8793c', kaynak: 'Altın ve taş', ac: ['mira', 'Kuzeyde kumdan kuleler çıktı. Sultanın ilk sarayı bu. İçinde tek bir çeşme yok.'] },
      buz: { ad: 'Cam Vadi', gun: 13, renk: '#7cc4c0', kaynak: 'Güneş camı: taş ve altın', ac: ['mira', 'Yıldırım kumu cama çevirmiş. Basarken dikkat edin, vadi şarkı söylüyor.'] },
      guney: { ad: 'Kayıp Vaha', gun: 15, renk: '#4f9a5a', kaynak: 'Bol altın, kristal ve odun', ac: ['kuzgun', 'Haritada olmayan bir vaha. Kuşlar biliyordu. Kuşlar hep bilir.'] },
    },
    bina: { b_koru: ['Hurma Bahçesi', 'Hurmayı toplar, budanan daldan odun yollar.', [{ w: 18, g: 3 }, { w: 30, g: 6 }, { w: 46, g: 10 }], 'building_lumbermill_blue'], b_altin: ['Kum Eleği', 'Kumulu eler, altınını ayırır.'], b_tas: ['Kanyon Ocağı', 'Kızıl kayadan kesme taş yollar.'], b_eski: ['Saray Kazısı', 'Gömülü saraydan altın ve taş çıkarır.'], b_buz: ['Cam Atölyesi', 'Güneş camı işler: taş ve altın.'], b_guney: ['Vaha Hanı', 'Kervanlar konaklar, altın ve odun bırakır.', null, 'building_tavern_blue'], mancinik: ['Güneş Aynası', 'Topladığı ışığı uzaktaki kalabalığın üstüne yıkar, düşmanı tutuşturur.'] },
    top: 'alev', anit: ['Rüzgâr Kulesi', 'Kum fırtınasını yarar. Fırtınalı gecelerde kulelerinin menzili daha az kısalır, askerlerin de güçlenir.', 'Fırtınaya direnç'],
    kural: { id: 'firtina', ad: 'Kum fırtınası', kisa: 'Kuleler kısa görür', ac: 'Bu gece kum fırtınası var. Kulelerimiz uzağı göremeyecek, kapıya sen göz kulak ol.', gece: [4, 7, 9, 12, 15, 17, 19] },
    dusman: { Y: 'akrep', O: 'kazici' }, adlar: { er: 'Kum İskeleti', okcu: 'Kum Okçusu', zirh: 'Tunç Muhafız', buyucu: 'Kum Büyücüsü' }, patron: { 6: 'devakrep', 13: 'serap', 20: 'sultan' },
    geceler: 'a b1 c d g2 f h i1 j2 l e k1 m n q1 o r2 p s t',
  },

  // ---------------------------------------------------------------- 3: göl
  {
    no: 3, rehber: [['marti', .92, 'boran']], ad: 'Batık Göl', alt: 'Adların unutulduğu diyar', son: 20, ayna: 1, ozet: 'Geceleri yükselen sular, yengeçler ve kimseyi unutmasın diye kentini suya gömen Dipteki Kral.', bolum: [[1, 'Suskun Kıyı'], [6, 'Kabuk Dede'], [13, 'Sis Gelini'], [18, 'Dipteki Kral'], [21, 'Sonsuz Nöbet']],
    gor: ek(G1, {
      zemin: ['#4f9a58', '#7dbb6a', '#35804f'], yol: ['#8f8a5c', '#b5ad7c'], maden: ['#6d7c78', '#93a69c'], kenar: '#2f4a40', ortu: ['#2f7f8a', '#7fc9c4', '#5a8f88'], ortuTip: 'su', nesne: [.30, .52, .50], su: ['#125a78', '#3aa5ad'], donuk: ['#123f58', '#2a7f8c'],
      cim: ['#3f8a52', '#a5d98a'], cicek: ['#ffffff', '#9fe8ff', '#ffc0dc', '#c8a2ff', '#fff3a0'], duvar: ['#4fb8a8', '#0f5a58'], bulut: ['#d5ece8', '#5f8a8a'], boya: { '0,3': '#2f8f74', '1,2': '#3d8f6c', '0,2': '#4f9a70', '2,1': '#5aa67a', '2,2': '#6f8a8c', '2,0': '#a9bdb6' }, kemik: '#b9dccb', kumas: '#1f5560', glow: [.4, 2.6, 1.3], hava: 'yagmur', kurut: [.42, .62, .58, .5], kristal: ['#7fe8ff', '#1478c8'], bocek: [.8, 2.2, 1.4],
      agac: ['*sogut', 'tree_single_B', '*sogut'], kiyi: ['*sogut', '*sogut', 'tree_single_B'], engel: 'Yosun duvarı', cozul: 'açılacak', toz: [.7, .9, .9], parca: [.5, 1.1, .95], harita: ['#3f8f96', '#7cc4bf', '#5fa564'],
      env: { gunduz: { sun: '#e8f2dc', si: 2.35, hs: '#cfe9ea', hg: '#7f9a88', fog: '#a5cdcc' }, ikindi: { sun: '#f0dca8', hs: '#c8dcd8', fog: '#a8c0b4' }, aksam: { sun: '#e8a078', hs: '#8fa8b8', fog: '#7a9a9c' }, gece: { sun: '#7fd0d8', hs: '#3f8088', hg: '#12302e', fog: '#0e2f36' }, safak: { sun: '#ffd0b0', fog: '#bcd4cc' }, ayaz: { sun: '#9fc4c4', hs: '#7fa8a8', hg: '#3f5c58', fog: '#6f9a9c' } },
    }),
    tur: { agac: { ad: 'Söğüt' }, cam: { ad: 'Yaşlı söğüt', m: '*sogut', boy: [5, 6] }, ulu: { ad: 'Ulu söğüt', m: '*sogut', boy: [7, 8] }, kristal: { ad: 'Mavi kristal' } },
    sus: { koru: 'saz', tas: 'kayik', altin: 'inci', buz: 'buz', eski: 'carsi', guney: 'nilufer' }, yerler: { boran: 'iskele', mira: 'adlar', kuzgun: 'batik' },
    yer: { koru: [-66, -4, 15], tas: [66, -9, 14], altin: [-48, -47, 15], buz: [-4, -67, 14], eski: [10, 66, 14], guney: [46, -49, 14] },
    bolge: {
      koru: { ad: 'Sazlık Ada', gun: 3, renk: '#4f8f52', kaynak: 'Söğütler, bol odun', ac: ['ece', 'Sular çekildi, sazların arasından bir ada çıktı. Ağaçları sağlam görünüyor.'] },
      tas: { ad: 'Kayık Mezarlığı', gun: 5, renk: '#7a8a86', kaynak: 'Balast taşları', ac: ['boran', 'Eski kayıklar batmasın diye taşla doldurulur. Burada yüz kayık var. Hesabı sen yap!'] },
      altin: { ad: 'İnci Koyu', gun: 8, renk: '#d8c878', kaynak: 'İnci ve altın', ac: ['mira', 'Koyun dibi parlıyor. Batan kervanların altını oraya sürüklenmiş.'] },
      buz: { ad: 'Mavi Mağara', gun: 10, renk: '#4fa8c8', kaynak: 'Kristal: hem taş hem altın', ac: ['mira', 'Mağaranın duvarları mavi yanıyor. Suyun içindeki eski büyü bu.'] },
      eski: { ad: 'Batık Çarşı', gun: 13, renk: '#8f8a5c', kaynak: 'Altın ve taş', ac: ['kuzgun', 'Tezgâhlar duruyor. Terazinin bir kefesi hâlâ dolu. Kaçmaya vakit bulamamışlar.'] },
      guney: { ad: 'Nilüfer Adası', gun: 15, renk: '#7aa860', kaynak: 'Bol altın, kristal ve odun', ac: ['ece', 'Çiçeklerin üstünde yürüyebilirsin. Denedim. Bir kez düştüm, Boran görmedi.'] },
    },
    bina: { b_koru: ['Saz Kampı', 'Söğüt ve saz keser, odun yollar.'], b_tas: ['Batık Taş Ocağı', 'Kayıkların taşını toplar.'], b_altin: ['İnci Avcıları', 'Koyun dibinden inci ve altın çıkarır.', null, 'building_market_blue'], b_buz: ['Mağara Madeni', 'Mavi kristal çıkarır: taş ve altın.'], b_eski: ['Çarşı Kazısı', 'Batık çarşıdan altın ve taş kurtarır.'], b_guney: ['Nilüfer Evi', 'Çiçek satar, dal budar: altın ve odun.'], mancinik: ['Zıpkın Kulesi', 'Kalabalığa ıslak ağ ve ağır zıpkın yağdırır, düşmanı yavaşlatır.'] },
    top: 'yavas', anit: ['Su Bendi', 'Geceleri kabaran suyu tutar. Ocağın çevresi daha az su altında kalır, askerlerin de güçlenir.', 'Suya direnç'],
    kural: { id: 'kabarma', ad: 'Kabaran su', kisa: 'Ocağın halkası küçülür', ac: 'Bu gece göl kabarıyor. Ocağın çevresinden uzaklaşma, suda ağır yürürsün.', gece: [3, 6, 8, 11, 14, 16, 19] },
    dusman: { Y: 'yengec', O: 'sifaci' }, adlar: { er: 'Boğulmuş Er', okcu: 'Boğulmuş Okçu', zirh: 'Paslı Muhafız', buyucu: 'Dip Büyücüsü' }, patron: { 6: 'devyengec', 13: 'sisgelin', 20: 'batikkral' },
    geceler: 'b a1 c1 g d2 f1 i j1 h2 e l1 k m2 q p1 n r o2 s t1',
  },

  // ---------------------------------------------------------------- 4: yanardağ
  {
    no: 4, rehber: [['demir', .98, 'boran']], ad: 'Köz Dağı', alt: 'Çekicin susmadığı diyar', son: 20, ozet: 'Gökten yağan lav topları, patlayan köz böcekleri ve elinden çekici bırakamayan Örs Kral.', bolum: [[1, 'Kül Sabahı'], [6, 'Köz Ana'], [13, 'Cüruf Komutan'], [18, 'Örs Kral'], [21, 'Sonsuz Nöbet']],
    gor: ek(G1, {
      zemin: ['#5f8a34', '#8fae48', '#46702e'], yol: ['#6e5a50', '#8f7a6a'], maden: ['#5a4a48', '#7c6660'], kenar: '#2a1c1a', ortu: ['#3a3238', '#5a4e54', '#4a4046'], ortuTip: 'kul', nesne: [.20, .17, .19], su: ['#c8300a', '#ff9a1e'], donuk: ['#8a1c08', '#f0660f'], lav: 1,
      cim: ['#4f7f2c', '#b8cf58'], cicek: ['#ffd23a', '#ff6a2a', '#ff3d2e', '#ffe9a0', '#ff9a4d'], duvar: ['#4a3a40', '#c23a08'], bulut: ['#7d7078', '#3a2c30'], boya: { '0,3': '#b8321c', '1,2': '#c8622a', '0,2': '#5c5450', '2,1': '#6a5c54', '2,2': '#4c4248', '2,0': '#8a7c80', '6,0': '#6b4632' }, kemik: '#c9b0a0', kumas: '#3a1d1c', glow: [3, .75, .08], hava: 'kul', kurut: [.24, .17, .17, .72], kristal: ['#ffb070', '#e03408'], bocek: [2.4, 1.3, .3],
      agac: ['tree_single_A', '*yanik', 'tree_single_B'], kiyi: ['*yanik', '*yanik', 'tree_single_A'], engel: 'Lav duvarı', cozul: 'soğuyacak', toz: [.42, .36, .38], parca: [1.6, .55, .15], harita: ['#4c4248', '#6e6068', '#7f9a42'],
      env: { gunduz: { sun: '#ffd6a0', si: 2.5, hs: '#e8c8b8', hg: '#8a5a48', fog: '#c09a88' }, ikindi: { sun: '#ff9c58', hs: '#d8a898', fog: '#b07c68' }, aksam: { sun: '#ff5f28', hs: '#a06070', fog: '#8a4438' }, gece: { sun: '#e0906a', si: .85, hs: '#6a4a68', hg: '#4a1c10', fog: '#26121a' }, safak: { sun: '#ff9a68', fog: '#cf8e78' }, ayaz: { sun: '#c88a70', hs: '#8a6a70', hg: '#3f2a2a', fog: '#6e5458' } },
    }),
    tur: { agac: { ad: 'Ağaç' }, cam: { ad: 'Kızıl ağaç', m: '*yanik', boy: [5, 6] }, ulu: { ad: 'Ulu kızıl ağaç', m: '*yanik', boy: [7, 8] }, kristal: { ad: 'Alev taşı' } },
    sus: { tas: 'bazalt', koru: 'kizil', altin: 'altin', eski: 'dokum', buz: 'yarik', guney: 'kaplica' }, yerler: { boran: 'ors', mira: 'kapi', kuzgun: 'orsler' },
    yer: { tas: [-3, -67, 14], koru: [66, -6, 15], altin: [-66, -8, 15], eski: [48, -46, 14], buz: [-6, 66, 14], guney: [-47, -48, 14] },
    bolge: {
      tas: { ad: 'Bazalt Merdiven', gun: 3, renk: '#5c5660', kaynak: 'Altıgen kayalar, bol taş', ac: ['boran', 'Kuzeyde devler için yapılmış bir merdiven var. Basamağı benim boyumda!'] },
      koru: { ad: 'Kızıl Orman', gun: 5, renk: '#a8502a', kaynak: 'Külde büyüyen ağaçlar', ac: ['ece', 'Doğudaki orman yanmıyor. Yaprağı zaten ateş renginde.'] },
      altin: { ad: 'Erimiş Dere', gun: 8, renk: '#e09a30', kaynak: 'Soğumuş altın', ac: ['mira', 'Dağ altını eritip dere yapmış. Soğuyan yerden kırıp alabiliriz.'] },
      eski: { ad: 'Eski Dökümhane', gun: 10, renk: '#8a5a3c', kaynak: 'Altın ve taş', ac: ['kuzgun', 'Örslerin başında kimse yok. Ama her birinin yanında iki çekiç asılı. İki.'] },
      buz: { ad: 'Alev Taşı Yarığı', gun: 13, renk: '#d0503a', kaynak: 'Alev taşı: hem taş hem altın', ac: ['mira', 'Güneydeki yarıkta taşlar kendi kendine yanıyor. Elimi ısıttılar.'] },
      guney: { ad: 'Sıcak Pınarlar', gun: 15, renk: '#6a9a6a', kaynak: 'Bol altın, kristal ve odun', ac: ['boran', 'Sıcak su! Kaynayan, bedava, sıcak su! Ben buradan çıkmam, işi siz bitirin.'] },
    },
    bina: { b_tas: ['Bazalt Ocağı', 'Altıgen taşları söküp yollar.'], b_koru: ['Kömürcüler', 'Kızıl ağaçları keser, odun yollar.'], b_altin: ['Altın Kalıbı', 'Soğuyan altını kırıp getirir.', null, 'building_blacksmith_blue'], b_eski: ['Dökümhane', 'Eski ocakları yakar: altın ve taş.', null, 'building_blacksmith_blue'], b_buz: ['Alev Taşı Madeni', 'Yanan taşları çıkarır: taş ve altın.'], b_guney: ['Kaplıca', 'Yolcular para bırakır, bahçesi odun verir.', null, 'building_tavern_blue'], mancinik: ['Buhar Topu', 'Kaynar suyla kalabalığı savurur ve sersemletir.'] },
    top: 'sersem', anit: ['Taş Kubbe', 'Gökten düşen lav toplarını seyreltir, askerlerin de güçlenir.', 'Lav topuna direnç'],
    kural: { id: 'lavtopu', ad: 'Lav yağmuru', kisa: 'Kızıl halkadan kaç', ac: 'Dağ bu gece kusuyor. Yerde kızıl halka görürsen kaç. Düşmanı içine çekersen o yansın.', gece: [3, 5, 8, 11, 14, 17, 19] },
    dusman: { Y: 'kozbocek', O: 'topcu' }, adlar: { er: 'Kömür İskelet', okcu: 'Kömür Okçu', zirh: 'Döküm Muhafız', buyucu: 'Kül Büyücüsü' }, patron: { 6: 'kozana', 13: 'curuf', 20: 'orskral' },
    geceler: 'a c d1 b2 i2 f g1 h j e2 q k2 m p r1 l2 n1 o s1 t2',
  },

  // ---------------------------------------------------------------- 5: orman
  {
    no: 5, rehber: [['findik', .66, 'boran']], ad: 'Gölge Ormanı', alt: 'Kimsenin uyuyamadığı diyar', son: 20, ayna: 1, ozet: 'Bir kez daha kalkan ölüler, sura tırmanan örümcekler ve yirmi yıldır uyumayan Uykusuz Kral.', bolum: [[1, 'Uykusuzlar'], [6, 'Ağ Ana'], [13, 'Adsız Gölge'], [18, 'Uykusuz Kral'], [21, 'Sonsuz Nöbet']],
    gor: ek(G1, {
      zemin: ['#3f8a5a', '#6fb06a', '#2f6e50'], yol: ['#6c5a6e', '#8d7a8c'], maden: ['#5a5068', '#7f728c'], kenar: '#241a34', ortu: ['#3a2c56', '#5a4680', '#4c3e64'], ortuTip: 'yosun', nesne: [.26, .20, .40], su: ['#2a2f7a', '#6a6ad8'], donuk: ['#1f1c52', '#5a4aa8'],
      cim: ['#2f7f58', '#8fe0a8'], cicek: ['#bdf5ff', '#d59cff', '#ff9ce0', '#9dffd0', '#fff6b8'], duvar: ['#6a4a9c', '#5a1fb0'], bulut: ['#8d7fb0', '#3a2a5c'], boya: { '0,3': '#7a4ab8', '1,2': '#3a6a7c', '0,2': '#4a4470', '2,1': '#544c80', '2,2': '#5c5278', '2,0': '#9a92b0', '6,0': '#5a4050' }, kemik: '#cfc6e8', kumas: '#2c1f48', glow: [1.7, .6, 3], hava: 'spor', kurut: [.34, .28, .52, .6], kristal: ['#d8e4ff', '#5a6ae8'], bocek: [.7, 2.1, 2],
      agac: ['tree_single_B', '*mantar', 'tree_single_A'], kiyi: ['tree_single_B', '*mantar', 'tree_single_B', 'tree_single_A'], engel: 'Diken duvarı', cozul: 'açılacak', toz: [.62, .52, .82], parca: [.9, .55, 1.6], harita: ['#43345f', '#63508a', '#4f8f62'],
      env: { gunduz: { sun: '#d8d0ff', si: 1.9, hs: '#b8b0e8', hg: '#4f5c70', hi: 1.1, fog: '#8278b0', n: .12, w: .35 }, ikindi: { sun: '#f0b8d8', si: 1.7, hs: '#a898d8', fog: '#7a68a0', n: .2, w: .5 }, aksam: { sun: '#d080c8', si: 1.5, hs: '#8068b0', hg: '#3a2c50', fog: '#5c4482' }, gece: { sun: '#a090ff', si: .9, hs: '#5a48a8', hg: '#1c1838', fog: '#150f30' }, safak: { sun: '#ffc0e0', hs: '#d8c0f0', fog: '#a890c8' }, ayaz: { sun: '#9a90d0', hs: '#6a60a0', hg: '#2c2848', fog: '#4c4078' } },
    }),
    tur: { cam: { ad: 'Işıldayan mantar', m: '*mantar', boy: [4.6, 5.6] }, ulu: { ad: 'Dev mantar', m: '*mantar', boy: [7.6, 9] }, kristal: { ad: 'Ay taşı' } },
    sus: { koru: 'devmantar', altin: 'ates', tas: 'dikili', eski: 'masal', buz: 'aygol', guney: 'uyku' }, yerler: { boran: 'masal', mira: 'heykel', kuzgun: 'besik' },
    yer: { koru: [47, -47, 14], altin: [-66, -7, 15], tas: [-8, 66, 14], eski: [3, -67, 14], buz: [66, -5, 15], guney: [-48, -46, 14] },
    bolge: {
      koru: { ad: 'Dev Mantarlar', gun: 3, renk: '#5a4a90', kaynak: 'Mantar gövdesi, bol odun', ac: ['boran', 'Ağaç sandım, mantarmış. Kestim, odun gibi yandı. Yemeyi denemedim. Daha.'] },
      altin: { ad: 'Ateşböceği Çukuru', gun: 5, renk: '#c8b040', kaynak: 'Işıldayan altın', ac: ['ece', 'Ateşböcekleri bir çukurun üstünde dönüyor. Altındaki altını kendileri gibi sanmışlar.'] },
      tas: { ad: 'Suskun Taşlar', gun: 8, renk: '#7a7488', kaynak: 'Dikili taşlar', ac: ['kuzgun', 'Bu taşların dibinde uyurduk çocukken. Uyumaya çalışırdık.'] },
      eski: { ad: 'Masalcının Evi', gun: 10, renk: '#8a6a4a', kaynak: 'Altın ve taş', ac: ['mira', 'Duvarlar masal dolu. Hepsi yarım. Hiçbirinin sonunu yazmamış.'] },
      buz: { ad: 'Ay Gölü', gun: 13, renk: '#7a9ad8', kaynak: 'Ay taşı: hem taş hem altın', ac: ['mira', 'Ay bu göle düşüp kırılmış gibi. Parçaları hâlâ ılık.'] },
      guney: { ad: 'Uyku Bahçesi', gun: 15, renk: '#a07ac0', kaynak: 'Bol altın, kristal ve odun', ac: ['ece', 'Şu çiçekleri koklama Boran. Boran? Boran! Kaldırın şunu.'] },
    },
    bina: { b_koru: ['Mantarcılar', 'Dev mantarları keser, odun yollar.'], b_altin: ['Işık Toplayıcı', 'Ateşböceklerinin gösterdiği altını çıkarır.'], b_tas: ['Dikili Taş Ocağı', 'Devrilen taşları işler.'], b_eski: ['Masal Evi', 'Yarım masalların arasından altın ve taş çıkar.', null, 'building_church_blue'], b_buz: ['Ay Taşı Madeni', 'Göldeki ay taşını çıkarır: taş ve altın.'], b_guney: ['Uyku Çiçekçisi', 'Kuru çiçek satar: altın ve odun.'], mancinik: ['Işık Topu', 'Kalabalığın ortasında ışık patlatır. Işıkla düşen bir daha kalkamaz.'] },
    top: 'isik', anit: ['Ay Feneri', 'Işığı ölüleri yatırır. Düşen iskeletler daha seyrek kalkar, askerlerin de güçlenir.', 'Dirilişe direnç'],
    kural: { id: 'dirilis', ad: 'Uykusuz ölüler', kisa: 'Düşen yeniden kalkar', ac: 'Bu gece yere düşen bir daha kalkabilir. Ateşle düşen kalkmaz, koru bol kullan.', gece: [2, 4, 7, 10, 12, 15, 18, 19] },
    dusman: { Y: 'orumcek', O: 'golge' }, adlar: { er: 'Uyurgezer', okcu: 'Gece Okçusu', zirh: 'Kara Muhafız', buyucu: 'Kâbus Büyücüsü' }, patron: { 6: 'agana', 13: 'adsiz', 20: 'uykusuz' },
    geceler: 'a1 d c2 b g f2 l i e1 h1 j k q2 m1 n2 p r o1 s2 t',
  },

  // ---------------------------------------------------------------- 6: eşik
  {
    no: 6, rehber: [['marti', .92, 'boran'], ['demir', .98, 'mira'], ['zumrut', .74, 'mira'], ['findik', .66, 'mira']], ad: 'Eşik', alt: 'Bütün yolların bittiği yer', son: 20, ozet: 'Gezdiğin bütün diyarların kuralı ve düşmanı burada. Sonunda ise kendi gölgen bekliyor.', bolum: [[1, 'Yıldızların Altı'], [6, 'İlk Yankı'], [13, 'Dört Mevsim'], [18, 'Gölge Taç'], [21, 'Sonsuz Nöbet']],
    gor: ek(G1, {
      zemin: ['#5a9a6a', '#9acb7a', '#3f8064'], yol: ['#b0a4c8', '#d6cbe6'], maden: ['#7a70a0', '#a89cc8'], kenar: '#2a2450', ortu: ['#1f1f4c', '#38387c', '#4a4688'], ortuTip: 'yildiz', nesne: [.34, .34, .66], su: ['#2a3aa0', '#c8b0ff'], donuk: ['#1c2470', '#a08cf0'], lav: .5,
      cim: ['#4f9a70', '#d8f0a0'], cicek: ['#ffffff', '#ffe08a', '#9fd8ff', '#ffb0e0', '#c8a8ff'], duvar: ['#c8b8ff', '#5a48d0'], bulut: ['#dcd4ff', '#6a5ca8'], boya: { '0,3': '#d8a83a', '1,2': '#6ab8a0', '0,2': '#4a4a90', '2,1': '#5858a0', '2,2': '#5a5890', '2,0': '#c8c4e4' }, kemik: '#f2ecff', kumas: '#3a3470', glow: [2.6, 1.9, .7], hava: 'yildiz', kurut: [.42, .44, .82, .55], kristal: ['#fff0c0', '#c89a30'], bocek: [2, 1.8, 1.2],
      agac: ['tree_single_A', '*yildizagac', 'tree_single_B'], kiyi: ['*yildizagac', 'tree_single_B', '*yildizagac'], engel: 'Yıldız perdesi', cozul: 'açılacak', toz: [.75, .72, 1], parca: [1.4, 1.2, 2], harita: ['#2c2c62', '#4c4c92', '#6aa57a'],
      env: { gunduz: { sun: '#fff0d8', si: 2.3, hs: '#c8c4ff', hg: '#6a5c90', hi: 1.15, fog: '#7470b8', w: .25 }, ikindi: { sun: '#ffd0a8', hs: '#c8b0f0', fog: '#7a64a8' }, aksam: { sun: '#ff9ab0', hs: '#9a7ad0', fog: '#5c4490' }, gece: { sun: '#c0b8ff', si: 1, hs: '#6a60c8', hg: '#1f1a48', fog: '#120f34' }, safak: { sun: '#ffd8e8', hs: '#e0d0ff', fog: '#a898d8' }, ayaz: { sun: '#a8a0e8', hs: '#7068b8', hg: '#2a2458', fog: '#403a80' } },
    }),
    tur: { cam: { ad: 'Yıldız ağacı', m: '*yildizagac', boy: [5, 6] }, ulu: { ad: 'Ulu yıldız ağacı', m: '*yildizagac', boy: [7, 8] }, kristal: { ad: 'Yıldız taşı' } },
    sus: { altin: 'yildizalan', koru: 'koru', tas: 'kanyon', eski: 'carsi', buz: 'yarik', guney: 'devmantar' }, yerler: { boran: 'kapi', mira: 'heykel', kuzgun: 'sonkapi' },
    yer: { altin: [3, -67, 14], koru: [-66, -6, 15], tas: [66, -8, 15], eski: [47, -48, 14], buz: [-48, -47, 14], guney: [8, 66, 14] },
    bolge: {
      altin: { ad: 'Yıldız Tozu', gun: 3, renk: '#d8b850', kaynak: 'Yere inmiş yıldızlar', ac: ['mira', 'Kuzeye yıldız yağmış. Yerde altın gibi yatıyorlar.'] },
      koru: { ad: 'Kışın Hatırası', gun: 5, renk: '#a8c8e8', kaynak: 'Karlı ağaçlar, bol odun', ac: ['ece', 'Kar! Aras, bak, bu bizim vadimiz. Eşik onu hatırlıyor.'] },
      tas: { ad: 'Çölün Hatırası', gun: 8, renk: '#d8a060', kaynak: 'Kızıl kayalar', ac: ['boran', 'Kanyonun kokusunu nerede olsa tanırım. Hurma da var mı acaba?'] },
      eski: { ad: 'Gölün Hatırası', gun: 10, renk: '#4f9a98', kaynak: 'Altın ve taş', ac: ['kuzgun', 'Batık çarşı burada kuru. Tezgâhlar kurulmuş, müşteri bekliyor.'] },
      buz: { ad: 'Dağın Hatırası', gun: 13, renk: '#c05a38', kaynak: 'Alev taşı: hem taş hem altın', ac: ['mira', 'Köz Dağı’nın sıcağı bu. Ama öfkesi yok, yalnız sıcağı kalmış.'] },
      guney: { ad: 'Ormanın Hatırası', gun: 15, renk: '#7a5ab0', kaynak: 'Bol altın, kristal ve odun', ac: ['ece', 'Bütün diyarlar buradaymış. Demek hiçbir yer gerçekten geride kalmıyor.'] },
    },
    bina: { b_altin: ['Yıldız Toplayıcı', 'Düşen yıldızları toplar, altına çevirir.'], b_koru: ['Kış Kampı', 'Karlı ağaçları keser, odun yollar.'], b_tas: ['Çöl Ocağı', 'Kızıl kayadan taş yollar.'], b_eski: ['Kuru Çarşı', 'Eski tezgâhlar yeniden satış yapar: altın ve taş.', null, 'building_market_blue'], b_buz: ['Sönmeyen Ocak', 'Alev taşı işler: taş ve altın.', null, 'building_blacksmith_blue'], b_guney: ['Son Han', 'Beş diyarın yolcusu burada konaklar: altın ve odun.', null, 'building_tavern_blue'], mancinik: ['Yıldız Mancınığı', 'Gökten yıldız indirir. Kalabalığı hem yakar hem sersemletir.'] },
    top: 'yildiz', anit: ['Eşik Kapısı', 'Bütün diyarların yükünü hafifletir. Hangi kural gelirse gelsin etkisi azalır, askerlerin de güçlenir.', 'Her kurala direnç'],
    kural: { id: 'hepsi', ad: 'Eşik', gece: [2, 4, 5, 7, 8, 10, 11, 12, 14, 15, 16, 17, 18, 19], sira: ['firtina', 'kabarma', 'lavtopu', 'dirilis'] },
    dusman: { Y: ['akrep', 'yengec', 'kozbocek', 'orumcek'], O: ['kazici', 'sifaci', 'topcu', 'golge'] }, adlar: { er: 'Yankı Er', okcu: 'Yankı Okçu', zirh: 'Yankı Muhafız', buyucu: 'Yankı Büyücü' }, patron: { 6: 'bekci', 13: 'mevsim', 20: 'golgearas' },
    geceler: 'c b2 g i d1 f k1 l2 e h j2 p1 m q o1 r n s r2 t1',
  },
  ...ote(G1, ek),
];
export const W = DIYAR[NO], GOR = W.gor;
// Yeni diyara taşınanlar: yoldaşlar, ustalıkları, yadigârlar. Köy sıfırdan kurulur
export function diyarBasi(S, no, tur = S?.tur || 0) {
  const f = {}; for (const k in S?.flags || {}) if (/^(o_|y_|p_)/.test(k) || ['skill', 'takas', 'dus'].includes(k)) f[k] = S.flags[k]; Object.assign(f, { ilk: 1, guney: 1, skill: 1, o_sira: 1, o_insa: 1, g_tas: 1, g_demirci: 1 }); for (const h of ['ece', 'boran', 'mira', 'kuzgun']) f['y_' + h] = 1; delete f.o_altin;
  const yad = S?.yad || {}, kat = yad.kese ? 2 : 1; return { v: 1, dunya: no, tur, varis: 1, day: 1, res: { w: 60 * kat, s: 35 * kat, g: 60 * kat }, b: {}, pay: {}, up: {}, cards: {}, heroes: { ece: 1, boran: 1, mira: 1, kuzgun: 1 }, flags: f, kills: S?.kills || 0, wall: {}, hearth: 1, charge: 0, saat: 0, insa: [], yad: { ...yad }, usta: { ...(S?.usta || {}) }, usta0: { ...(S?.usta || {}) }, gecmis: [...(S?.gecmis || [])] };
}
// Kaydını yitiren ya da ileriden başlamak isteyen için hazır kervan: o diyara gelmiş bir oyuncunun ortalama eşyasıyla
export function diyarHazir(no) {
  if (no < 2) return null; const usta = {}, H = ['boran', 'mira', 'kuzgun', 'ece'], yad = {}; for (let i = 0; i < (no - 2) * 3; i++) usta[H[i % 4]] = (usta[H[i % 4]] || 0) + 1; for (const k of ['sancak', 'kor', 'tohum', 'kalkan', 'alet', 'fener', 'yay', 'boru', 'kese', 'cizme', 'ip', 'pusula'].slice(0, no - 1)) yad[k] = 1;
  return diyarBasi({ v: 1, flags: {}, usta, yad, gecmis: Array.from({ length: no - 1 }, (_, i) => ({ no: i + 1, gun: 0, tur: 0, atla: 1 })) }, no, 0);
}
