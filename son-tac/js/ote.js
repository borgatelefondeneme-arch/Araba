// Öte Diyarlar (7–12): Eşik’in açık kapısından geçilen altı dünya. Biçim js/diyar.js’tekiyle aynıdır
export const ote = (G1, ek) => [
  // ---------------------------------------------------------------- 7: yel adaları
  {
    no: 7, rehber: [['poyraz', .68, 'boran']], ad: 'Yel Adaları', alt: 'Kimsenin yere basmadığı diyar', son: 20, ayna: 1, ozet: 'Bulutların üstünde asılı adalar, surun üstünden uçan yel kuşları ve kardeşi gitti diye göğü kapatan Yelhan.', bolum: [[1, 'İpin Ucu'], [6, 'Boz Kanat'], [13, 'Gemisiz Kaptan'], [18, 'Yelhan'], [21, 'Sonsuz Nöbet']],
    gor: ek(G1, {
      zemin: ['#7fc9b4', '#d3eec2', '#58a9b0'], yol: ['#dcc9a8', '#f6ead0'], maden: ['#93a0ac', '#bcc8d2'], kenar: '#6a7f9a', ortu: ['#a9c9ec', '#ffffff', '#d2e2f4'], ortuTip: 'bulut', nesne: [.84, .92, 1], su: ['#4fb0e0', '#c8f2ff'], donuk: ['#8fc4ec', '#e8f8ff'],
      cim: ['#5fb39a', '#eafcc8'], cicek: ['#ffffff', '#ffd34d', '#ff8a6a', '#9fe0ff', '#ffb8dc'], duvar: ['#f4faff', '#7fb8e8'], bulut: ['#ffffff', '#a8c8e8'], boya: { '0,3': '#f0703c', '1,2': '#ee8ba6', '0,2': '#ffc6d0', '2,1': '#f7a8ba', '2,2': '#a0aebc', '2,0': '#dfe8f0' }, kemik: '#eef4fa', kumas: '#2f5f9a', glow: [.5, 1.9, 3], hava: 'yel', kurut: [.82, .9, .98, .35], kristal: ['#eafcff', '#5fb0ec'], bocek: [1.6, 2, 2.2],
      agac: ['*egikcam', 'tree_single_A', '*egikcam'], kiyi: ['*egikcam', '*egikcam', 'tree_single_B'], engel: 'Bulut duvarı', cozul: 'dağılacak', toz: [.96, .98, 1], parca: [.95, 1.05, 1.2], harita: ['#b4d2f0', '#e9f4ff', '#93d2b8'],
      env: { gunduz: { sun: '#fff6dc', si: 2.75, hs: '#cfe8ff', hg: '#a8c090', fog: '#bfe0fa' }, ikindi: { sun: '#ffdca0', hs: '#cfdcf4', fog: '#d8cfe4' }, aksam: { sun: '#ff9a6a', hs: '#a8a0d8', fog: '#c08fb0' }, gece: { sun: '#a8c8ff', si: 1, hs: '#5a78c8', hg: '#26365c', fog: '#1c2f5a' }, safak: { sun: '#ffd0c0', fog: '#e8d8ec' }, ayaz: { sun: '#b8d4f0', hs: '#a0bce0', hg: '#6a80a0', fog: '#a8c8e8' } },
    }),
    tur: { agac: { ad: 'Eğik çam' }, cam: { ad: 'Yaşlı eğik çam', m: '*egikcam', boy: [5.4, 6.4] }, ulu: { ad: 'Ulu eğik çam', m: '*egikcam', boy: [7.4, 8.6] }, kristal: { ad: 'Yel taşı' } },
    sus: { koru: 'egikorman', altin: 'altin', tas: 'tas', eski: 'yelkoy', buz: 'buz', guney: 'ucurtma' }, yerler: { boran: 'ipdiregi', mira: 'kapi', kuzgun: 'firtinakule' },
    yer: { koru: [3, -67, 14], altin: [47, -48, 14], tas: [-66, -6, 15], eski: [66, -8, 15], buz: [-48, -47, 14], guney: [8, 66, 14] },
    bolge: {
      koru: { ad: 'Eğik Orman', gun: 3, renk: '#4f9a6c', kaynak: 'Rüzgâra yatmış çamlar, bol odun', ac: ['ece', 'Kuzeyde bir orman var. Bütün ağaçlar aynı yöne yatmış, bir şeye bakıyor gibi.'] },
      altin: { ad: 'Kuş Yuvaları', gun: 5, renk: '#e0b848', kaynak: 'Kuşların biriktirdiği altın', ac: ['kuzgun', 'Yel kuşları parlayan ne bulsa yuvaya taşımış. Kuşlar da insan gibi.'] },
      tas: { ad: 'Kopuk Kayalar', gun: 8, renk: '#8a98a8', kaynak: 'Havada duran taşlar', ac: ['boran', 'Kaya havada duruyor. Vuruyorum, düşmüyor. Vuruyorum, taş veriyor. Sevdim bunu.'] },
      eski: { ad: 'Dönmeyen Değirmenler', gun: 10, renk: '#c88a5a', kaynak: 'Altın ve taş', ac: ['mira', 'Beş değirmen, beşi de kilitli. Yelhan rüzgârı dışarıda bırakınca un da bitmiş.'] },
      buz: { ad: 'Donmuş Bulut', gun: 13, renk: '#9fc8ec', kaynak: 'Yel taşı: hem taş hem altın', ac: ['mira', 'Bir bulut burada durup taş olmuş. İçinde hâlâ bir ıslık var.'] },
      guney: { ad: 'Uçurtma Tepesi', gun: 15, renk: '#e87a5a', kaynak: 'Bol altın, kristal ve odun', ac: ['ece', 'Yüzlerce uçurtma! Hepsinin ipi yere bağlı. Biri dönüp alsın diye beklemişler.'] },
    },
    bina: { b_koru: ['Çam Kesimhanesi', 'Eğik çamları keser, odun yollar.'], b_altin: ['Yuva Toplayıcı', 'Boş yuvalardaki altını indirir.'], b_tas: ['Asma Ocak', 'Havada duran kayadan taş yollar.'], b_eski: ['Yel Değirmeni', 'Rüzgâr döndükçe altın ve taş kazandırır.', null, 'building_windmill_blue'], b_buz: ['Islık Atölyesi', 'Yel taşı işler: taş ve altın.'], b_guney: ['Uçurtmacı', 'Uçurtma satar: altın ve odun.', null, 'building_market_blue'], mancinik: ['Rüzgâr Körüğü', 'Kalabalığın ortasına bora salar. Düşmanları savurup surdan uzağa atar.'] },
    top: 'savur', anit: ['Yel Direği', 'Boranın hızını keser. Rüzgârlı gecelerde daha az savrulursun, askerlerin de güçlenir.', 'Boraya direnç'],
    kural: { id: 'ruzgar', ad: 'Bora', kisa: 'Rüzgâr herkesi savurur', ac: 'Bu gece bora var. Yerde beyaz çizgiler belirince rüzgâr o yöne esecek, sırtını sura ver.', gece: [2, 4, 7, 9, 12, 15, 17, 19] },
    dusman: { Y: 'yelkus', O: 'mizrakci' }, adlar: { er: 'Bulut İskeleti', okcu: 'Bulut Okçusu', zirh: 'Gök Muhafızı', buyucu: 'Bora Büyücüsü' }, patron: { 6: 'bozkanat', 13: 'kaptan', 20: 'yelhan' },
    geceler: 'a2 c b1 d g j1 e2 i f1 h k2 l n m1 p2 q r1 o s2 t1',
  },

  // ---------------------------------------------------------------- 8: bozkır
  {
    no: 8, rehber: [['ayca', .8, 'boran']], ad: 'Altın Bozkır', alt: 'Kimsenin geriye bakmadığı diyar', son: 20, ozet: 'Ufka kadar başak, geceyi yaran sürüler ve arkasına hiç bakmayan Atsız Han.', bolum: [[1, 'Toz Bulutu'], [6, 'Kraliçe Arı'], [13, 'Toynak Bey'], [18, 'Atsız Han'], [21, 'Sonsuz Nöbet']],
    gor: ek(G1, {
      zemin: ['#dfa045', '#f8d78c', '#bd7a34'], yol: ['#9a6238', '#c08a58'], maden: ['#8c7a62', '#b8a484'], kenar: '#5f4524', ortu: ['#c08c34', '#f0c860', '#b08440'], ortuTip: 'bozkir', nesne: [.86, .66, .30], su: ['#2a7f9a', '#7fd0c8'], donuk: ['#3f7f8a', '#a0c8a8'],
      cim: ['#c08a2c', '#ffeaa0'], cicek: ['#e8402c', '#3f6ae0', '#ffffff', '#ff9a3c', '#c84a9c'], duvar: ['#d8a84a', '#7a4a10'], bulut: ['#f4e0b0', '#a87c3c'], boya: { '0,3': '#b5382a', '1,2': '#6f9440', '0,2': '#8fb04c', '2,1': '#9cb850', '2,2': '#a08a68', '2,0': '#dcc8a0' }, kemik: '#f2e2bc', kumas: '#7a2a24', glow: [3, 1.2, .3], hava: 'polen', kurut: [.88, .7, .34, .5], kristal: ['#ffe89a', '#d87a14'], bocek: [2.2, 1.8, .5],
      agac: ['*kavak', 'tree_single_B', '*kavak'], kiyi: ['*kavak', '*basak', '*kavak'], engel: 'Diken çalısı', cozul: 'açılacak', toz: [.92, .8, .55], parca: [1.2, .9, .4], harita: ['#cfa048', '#ecca70', '#e0b050'],
      env: { gunduz: { sun: '#ffe8b0', si: 2.75, hs: '#cfe0f0', hg: '#c0a060', fog: '#e8d8a8' }, ikindi: { sun: '#ffc870', hs: '#e8d0b0', fog: '#e8bc78' }, aksam: { sun: '#ff7a3c', hs: '#b088a8', fog: '#c87858' }, gece: { sun: '#a8b8f0', si: 1, hs: '#5868a8', hg: '#3a3424', fog: '#26263c' }, safak: { sun: '#ffc8a0', fog: '#f0cca8' }, ayaz: { sun: '#d8c090', hs: '#b0a890', hg: '#706040', fog: '#b8a070' } },
    }),
    tur: { agac: { ad: 'Kavak' }, cam: { ad: 'Yaşlı kavak', m: '*kavak', boy: [6, 7] }, ulu: { ad: 'Ulu kavak', m: '*kavak', boy: [8, 9.4] }, kristal: { ad: 'Kehribar' } },
    sus: { koru: 'kavaklik', altin: 'altin', tas: 'dikili', eski: 'oba', buz: 'buz', guney: 'basaklik' }, yerler: { boran: 'cadir', mira: 'kuyu', kuzgun: 'otag' },
    yer: { koru: [66, -6, 15], altin: [-48, -47, 15], tas: [4, -67, 14], eski: [-66, -8, 15], buz: [8, 66, 14], guney: [47, -48, 14] },
    bolge: {
      koru: { ad: 'Kavaklık', gun: 3, renk: '#9aa83c', kaynak: 'Uzun kavaklar, bol odun', ac: ['boran', 'Doğuda kavaklar var. Rüzgâr esince alkışlıyorlar. Kesmeye elim varmadı, sonra vardı.'] },
      altin: { ad: 'Kurgan', gun: 5, renk: '#e0b040', kaynak: 'Toprağın altında altın', ac: ['mira', 'Bu tepe bir mezar. İçinde altından bir at var, binicisi yok.'] },
      tas: { ad: 'Taş Nineler', gun: 8, renk: '#a08c70', kaynak: 'Dikili taşlar', ac: ['kuzgun', 'Her taşın yüzü var, hepsi geldiğimiz yola bakıyor. Bekliyorlar.'] },
      eski: { ad: 'Boş Oba', gun: 10, renk: '#b0603c', kaynak: 'Altın ve taş', ac: ['ece', 'Çadırlar kurulu, ocaklar sönük. Kalkıp gitmişler ama hiçbirini toplamamışlar.'] },
      buz: { ad: 'Kehribar Dere', gun: 13, renk: '#e89a30', kaynak: 'Kehribar: hem taş hem altın', ac: ['mira', 'Kehribarın içinde bir arı uyuyor. Bin yıl önceki yaz hâlâ burada.'] },
      guney: { ad: 'Başak Denizi', gun: 15, renk: '#f0c850', kaynak: 'Bol altın, kristal ve odun', ac: ['boran', 'Ekmek! Yani şimdilik başak. Ama ben oradaki ekmeği görüyorum!'] },
    },
    bina: { b_koru: ['Kavak Hızarı', 'Kavakları biçer, odun yollar.'], b_altin: ['Kurgan Kazısı', 'Tepenin altındaki altını çıkarır.'], b_tas: ['Yontu Ocağı', 'Düşen taşları yontar.'], b_eski: ['Oba Pazarı', 'Çadırlar yeniden doldu: altın ve taş.', null, 'building_market_blue'], b_buz: ['Kehribar Atölyesi', 'Kehribar işler: taş ve altın.'], b_guney: ['Başak Değirmeni', 'Un satar: altın ve odun.', null, 'building_windmill_blue'], mancinik: ['Kement Atar', 'Kalabalığın üstüne ağır kementler atar. Düşenler bir araya çekilir ve yavaşlar.'] },
    top: 'kement', anit: ['Tuğ Direği', 'Sürüleri yolundan çevirir. Sürü daha seyrek geçer ve daha az ezer, askerlerin de güçlenir.', 'Sürüye direnç'],
    kural: { id: 'suru', ad: 'Koşan sürü', kisa: 'Sürü önüne geleni ezer', ac: 'Bu gece sürü geçecek. Yerde toz çizgisi görünce kenara çekil. Düşmanı da ezer, aklında olsun.', gece: [3, 4, 7, 10, 12, 15, 17, 19] },
    dusman: { Y: 'boga', O: 'ari' }, adlar: { er: 'Bozkır İskeleti', okcu: 'Atlı Okçu', zirh: 'Demir Süvari', buyucu: 'Kam Büyücü' }, patron: { 6: 'kralicari', 13: 'toynak', 20: 'atsizhan' },
    geceler: 'c1 a b2 g1 d2 h f2 k e j2 l1 i1 q n2 m p1 o2 r s t',
  },

  // ---------------------------------------------------------------- 9: billur mağara
  {
    no: 9, rehber: [['kazim', .95, 'boran']], konuk: [['billur', .74, 14]], ad: 'Billur Mağara', alt: 'Kimsenin birbirini duymadığı diyar', son: 20, ayna: 1, ozet: 'Okunu geri seken kertenkeleler, kulelerin göremediği bir karanlık ve yalnız kendi sesini duyan Yankı Kral.', bolum: [[1, 'Göçük'], [6, 'Karakanat'], [13, 'Ayna Şövalyesi'], [18, 'Yankı Kral'], [21, 'Sonsuz Nöbet']],
    gor: ek(G1, {
      zemin: ['#3c7a72', '#5fb090', '#2c5c62'], yol: ['#6c6880', '#928ca8'], maden: ['#565c78', '#808aa8'], kenar: '#141830', ortu: ['#20284a', '#3c4876', '#38406a'], ortuTip: 'billur', nesne: [.24, .30, .50], su: ['#0f5a7a', '#4fe0e0'], donuk: ['#123a5c', '#3fa8c0'],
      cim: ['#2f7f74', '#7fe8c0'], cicek: ['#9ffcff', '#ff9cf0', '#c8a8ff', '#ffffff', '#8fffc8'], duvar: ['#7fd8f0', '#1a5a9a'], bulut: ['#6f86b8', '#26345c'], boya: { '0,3': '#c86a3a', '1,2': '#2f9a94', '0,2': '#3c5a78', '2,1': '#466688', '2,2': '#525e88', '2,0': '#98a4c4', '6,0': '#4a5a80' }, kemik: '#c4e4f0', kumas: '#23305c', glow: [.3, 2.4, 2.9], hava: 'isilti', kurut: [.24, .34, .56, .6], kristal: ['#c8fcff', '#e04ac0'], bocek: [.5, 2.2, 2.4],
      agac: ['*mantar', 'tree_single_B', '*mantar'], kiyi: ['*dikit', '*billur', '*dikit', '*mantar'], engel: 'Göçük', cozul: 'açılacak', toz: [.55, .62, .82], parca: [.6, 1.2, 1.5], harita: ['#28325a', '#46548a', '#4a9a88'],
      env: { gunduz: { sun: '#d0f0ff', si: 1.8, hs: '#8fc0e8', hg: '#4a5078', hi: 1.15, fog: '#3f5c8c', n: .18, w: .4 }, ikindi: { sun: '#e8c8f0', si: 1.6, hs: '#8fa0d8', fog: '#4a5088', n: .28, w: .5 }, aksam: { sun: '#c890e8', si: 1.4, hs: '#6a70b8', hg: '#2c2c50', fog: '#383c74' }, gece: { sun: '#80c8f0', si: .85, hs: '#3a58a0', hg: '#141c38', fog: '#0b1530' }, safak: { sun: '#e0f0ff', hs: '#a8c8f0', fog: '#6a88b8' }, ayaz: { sun: '#80a8d0', hs: '#56709c', hg: '#242c48', fog: '#2c3c64' } },
    }),
    tur: { agac: { ad: 'Mağara mantarı' }, cam: { ad: 'Yaşlı mantar', m: '*mantar', boy: [4.6, 5.6] }, ulu: { ad: 'Dev mağara mantarı', m: '*mantar', boy: [7.4, 8.8] }, kristal: { ad: 'Billur' } },
    sus: { koru: 'devmantar', altin: 'madenci', tas: 'dikitler', eski: 'eskimaden', buz: 'billurlar', guney: 'billurbahce' }, yerler: { boran: 'gocuk', mira: 'aynalar', kuzgun: 'billursaray' },
    yer: { koru: [8, 66, 14], altin: [-66, -7, 15], tas: [47, -48, 14], eski: [-48, -47, 14], buz: [3, -67, 14], guney: [66, -6, 15] },
    bolge: {
      koru: { ad: 'Mantar Dehlizi', gun: 3, renk: '#3f8f88', kaynak: 'Dev mantarlar, bol odun', ac: ['boran', 'Yine mantar! Bu sefer tadına baktım. Üç dakika mavi gördüm, sonra geçti.'] },
      altin: { ad: 'Madenci Kampı', gun: 5, renk: '#d8a840', kaynak: 'Damar damar altın', ac: ['ece', 'Masada iki tabak var, biri hiç dokunulmamış. Madenciler acele çıkmış.'] },
      tas: { ad: 'Dikit Salonu', gun: 8, renk: '#6a78a0', kaynak: 'Bin yıllık dikitler', ac: ['mira', 'Bir dikit yüz yılda bir parmak uzar. Biz on tanesini bir günde kırdık. Özür dilerim, mağara.'] },
      eski: { ad: 'Eski Maden', gun: 10, renk: '#8a7868', kaynak: 'Altın ve taş', ac: ['kuzgun', 'Duvarda çentikler var. Biri günleri saymış. Üç yüzüncü çentikten sonra durmuş.'] },
      buz: { ad: 'Billur Yatağı', gun: 13, renk: '#7fd8f0', kaynak: 'Billur: hem taş hem altın', ac: ['mira', 'Fısıldasan bile geri söylüyor. Burada sır tutulmaz.'] },
      guney: { ad: 'Yankı Bahçesi', gun: 15, renk: '#c070d8', kaynak: 'Bol altın, kristal ve odun', ac: ['ece', 'Bir kız çocuğu adını billurlara kazımış. Yüz kere. “Beni duyan var mı?”'] },
    },
    bina: { b_koru: ['Mantar Kesimhanesi', 'Dev mantarları keser, odun yollar.'], b_altin: ['Altın Damarı', 'Kampın altındaki damarı kazar.'], b_tas: ['Dikit Ocağı', 'Kırılan dikitlerden taş yollar.'], b_eski: ['Yeni Galeri', 'Eski madenden altın ve taş çıkarır.'], b_buz: ['Billur Kesimhanesi', 'Billur keser: taş ve altın.'], b_guney: ['Fısıltı Hanı', 'Yankı dinlemeye gelen altın ve odun bırakır.', null, 'building_tavern_blue'], mancinik: ['Billur Atar', 'Düşen billur zırhları çatlatır. Çatlayan düşman dört saniye %35 fazla hasar alır.'] },
    top: 'billur', anit: ['Işık Aynası', 'Karanlığı kırar. Karanlık gecelerde kuleler daha uzağı görür, askerlerin de güçlenir.', 'Karanlığa direnç'],
    kural: { id: 'karanlik', ad: 'Kör karanlık', kisa: 'Kuleler kısa görür, fener yak', ac: 'Bu gece göz gözü görmeyecek. Kapıların içindeki fenerlerin yanına git, sen yaktıkça kuleler görür.', gece: [2, 4, 7, 9, 11, 14, 17, 19] },
    dusman: { Y: 'kertenkele', O: 'yarasa' }, adlar: { er: 'Maden İskeleti', okcu: 'Kör Okçu', zirh: 'Billur Muhafız', buyucu: 'Yankı Büyücüsü' }, patron: { 6: 'karakanat', 13: 'aynaer', 20: 'yankikral' },
    geceler: 'b a1 d1 c2 g2 i e f k1 h1 l j m2 q1 n p o1 s r2 t2',
  },

  // ---------------------------------------------------------------- 10: zehir bahçesi
  {
    no: 10, rehber: [['nane', .84, 'boran']], ad: 'Zehir Bahçesi', alt: 'Hiçbir çiçeğin solmadığı diyar', son: 20, ozet: 'Suru aşan kurbağalar, köye süzülen zehirli bulutlar ve hiçbir şeyin bitmesine izin vermeyen Solmaz Kraliçe.', bolum: [[1, 'Ağır Koku'], [6, 'Batak Ana'], [13, 'Diken Hanım'], [18, 'Solmaz Kraliçe'], [21, 'Sonsuz Nöbet']],
    gor: ek(G1, {
      zemin: ['#5c9438', '#9cc048', '#3c7034'], yol: ['#7a6448', '#9c8460'], maden: ['#6a7058', '#929a78'], kenar: '#241c20', ortu: ['#3a4a1c', '#76802c', '#5a5430'], ortuTip: 'bataklik', nesne: [.36, .42, .16], su: ['#4a1f66', '#b070d0'], donuk: ['#35184c', '#8a4ab0'],
      cim: ['#4a8a34', '#c8e860'], cicek: ['#ff4a9c', '#c84aff', '#ff7a3c', '#ffe04a', '#ff9cd8'], duvar: ['#7a9a34', '#4a2a10'], bulut: ['#a8b868', '#3f4a1c'], boya: { '0,3': '#c43c7c', '1,2': '#5c9a2c', '0,2': '#5a6a2c', '2,1': '#667834', '2,2': '#6c7458', '2,0': '#b8b890' }, kemik: '#dfe8b8', kumas: '#4c1f4c', glow: [2.6, .5, 1.9], hava: 'yaprak', kurut: [.42, .44, .18, .55], kristal: ['#ffc8f0', '#c02a8c'], bocek: [1.4, 2.4, .5],
      agac: ['tree_single_B', '*lale', 'tree_single_A'], kiyi: ['*etobur', '*lale', 'tree_single_B', '*etobur'], engel: 'Sarmaşık duvarı', cozul: 'açılacak', toz: [.62, .66, .36], parca: [.7, 1.1, .3], harita: ['#4c5a26', '#7c883a', '#6aa844'],
      env: { gunduz: { sun: '#f4f0b0', si: 2.3, hs: '#c8d8b0', hg: '#7a7a48', fog: '#a4b070' }, ikindi: { sun: '#f8c890', hs: '#c8c0a8', fog: '#a89868' }, aksam: { sun: '#f07a90', hs: '#94709c', fog: '#7c5478' }, gece: { sun: '#b8a0f0', si: .95, hs: '#5c4c90', hg: '#1f2a18', fog: '#1a1430' }, safak: { sun: '#ffc8d0', fog: '#d0bca8' }, ayaz: { sun: '#a8a878', hs: '#80806c', hg: '#3c4028', fog: '#6c7048' } },
    }),
    tur: { agac: { ad: 'Bahçe ağacı' }, cam: { ad: 'Dev lale', m: '*lale', boy: [4.8, 5.8] }, ulu: { ad: 'Ulu lale', m: '*lale', boy: [7, 8.4] }, kristal: { ad: 'Öz damlası' } },
    sus: { koru: 'sarmasik', altin: 'altin', tas: 'tas', eski: 'sera', buz: 'lalelik', guney: 'lalebahce' }, yerler: { boran: 'limonluk', mira: 'heykel', kuzgun: 'saksilar' },
    yer: { koru: [-66, -5, 15], altin: [3, -67, 14], tas: [-48, -47, 14], eski: [66, -8, 15], buz: [47, -48, 14], guney: [8, 66, 14] },
    bolge: {
      koru: { ad: 'Sarmaşık Ormanı', gun: 3, renk: '#4c7a2c', kaynak: 'Boğulmuş ağaçlar, bol odun', ac: ['ece', 'Sarmaşıklar ağaçları boğmuş. Kesersek ağaca da iyilik ederiz.'] },
      altin: { ad: 'Polen Çukuru', gun: 5, renk: '#e8c030', kaynak: 'Altın rengi polen ve altın', ac: ['boran', 'Hapşırdım, yerden altın kalktı. Bir daha hapşırayım mı?'] },
      tas: { ad: 'Yosunlu Kayalar', gun: 8, renk: '#7a8468', kaynak: 'Yosun altında taş', ac: ['kuzgun', 'Kayalar sıcak. Altlarında kök var, kökler kıpırdıyor. Çabuk olalım.'] },
      eski: { ad: 'Kırık Sera', gun: 10, renk: '#8aa8a0', kaynak: 'Altın ve taş', ac: ['mira', 'Her saksıda aynı isim yazılı: Gül. Yüz saksı, tek isim.'] },
      buz: { ad: 'Lale Vadisi', gun: 13, renk: '#e05aa0', kaynak: 'Öz damlası: hem taş hem altın', ac: ['mira', 'Laleler burada hiç kapanmıyor. Gece bile. Yorulmuş görünüyorlar.'] },
      guney: { ad: 'Solmayan Bahçe', gun: 15, renk: '#c84ac0', kaynak: 'Bol altın, kristal ve odun', ac: ['ece', 'Çok güzel. Ama yerde tek bir kuru yaprak yok. Bu beni ürkütüyor.'] },
    },
    bina: { b_koru: ['Budama Atölyesi', 'Sarmaşığı budar, odun yollar.'], b_altin: ['Polen Eleği', 'Poleni eler, altınını ayırır.'], b_tas: ['Yosun Ocağı', 'Kayaları temizler, taş yollar.'], b_eski: ['Nane’nin Serası', 'Şifalı ot satar: altın ve taş.', null, 'building_home_A_blue'], b_buz: ['Özsu Damıtma', 'Öz damlası işler: taş ve altın.'], b_guney: ['Çiçek Pazarı', 'Solan çiçekleri de satar: altın ve odun.', null, 'building_market_blue'], mancinik: ['Zehir Tulumu', 'Kalabalığın üstüne zehir patlatır. Zehirlenen düşman beş saniye erir.'] },
    top: 'zehir', anit: ['Tütsü Ocağı', 'Dumanı zehirli bulutları seyreltir. Bulutlar daha yavaş ve daha az gelir, askerlerin de güçlenir.', 'Zehre direnç'],
    kural: { id: 'zehirsis', ad: 'Zehirli bulutlar', kisa: 'Bulutları ateşle dağıt', ac: 'Bu gece bulutlar köye süzülecek. İçinde kalan zehirlenir. Kor Patlaması ya da mancınık onları dağıtır.', gece: [2, 5, 7, 9, 11, 14, 16, 19] },
    dusman: { Y: 'kurbaga', O: 'bahcivan' }, adlar: { er: 'Köklü İskelet', okcu: 'Diken Okçusu', zirh: 'Kabuk Muhafız', buyucu: 'Zehir Büyücüsü' }, patron: { 6: 'batakana', 13: 'dikenhanim', 20: 'solmaz' },
    geceler: 'a c2 g b2 d1 f1 k i2 l1 e1 j h2 n1 m p q2 r o s1 t',
  },

  // ---------------------------------------------------------------- 11: çarklı şehir
  {
    no: 11, rehber: [['tiktik', .66, 'boran']], konuk: [['ogul', .68, 99]], ad: 'Çarklı Şehir', alt: 'Saatin hep aynı anı gösterdiği diyar', son: 20, ayna: 1, ozet: 'Kurmalı böcekler, vurdukça açılan zırhlar ve biri dönsün diye zamanı durduran Saatçi Kral.', bolum: [[1, 'Yediyi Üç Geçe'], [6, 'Zemberek'], [13, 'Yelkovan ile Akrep'], [18, 'Saatçi Kral'], [21, 'Sonsuz Nöbet']],
    gor: ek(G1, {
      zemin: ['#7a9448', '#aab85c', '#5a7c48'], yol: ['#8c7c74', '#b0a098'], maden: ['#7c6c60', '#a8988c'], kenar: '#2c1f18', ortu: ['#7a5a40', '#b48a58', '#8a7060'], ortuTip: 'cark', nesne: [.62, .47, .32], su: ['#1f5450', '#6ab0a0'], donuk: ['#2c4a48', '#6a9088'],
      cim: ['#6a8a40', '#d0d878'], cicek: ['#ffb84a', '#ffffff', '#ff7a5a', '#7ad8c8', '#ffe08a'], duvar: ['#c08a4a', '#5a2f0c'], bulut: ['#e0d4c4', '#8a7460'], boya: { '0,3': '#2f8a7c', '1,2': '#8a9a3c', '0,2': '#9a7a50', '2,1': '#a88658', '2,2': '#8c7c70', '2,0': '#c8b49c' }, kemik: '#e8cf9c', kumas: '#3a2c28', glow: [3, 1.5, .35], hava: 'buhar', kurut: [.66, .5, .34, .55], kristal: ['#ffd8a0', '#c8501c'], bocek: [2.4, 1.6, .5],
      agac: ['*carkagac', 'tree_single_A', '*carkagac'], kiyi: ['*carkagac', '*baca', 'tree_single_A'], engel: 'Hurda duvarı', cozul: 'açılacak', toz: [.78, .7, .6], parca: [1.3, .9, .5], harita: ['#8a6a4c', '#b48e62', '#92a858'],
      env: { gunduz: { sun: '#ffe4bc', si: 2.35, hs: '#d8d4cc', hg: '#94785c', fog: '#c8b498' }, ikindi: { sun: '#ffc080', hs: '#d8c0b0', fog: '#c89c78' }, aksam: { sun: '#ff8048', hs: '#a07c90', fog: '#9a6054' }, gece: { sun: '#f0b890', si: .95, hs: '#6a5c80', hg: '#2c2220', fog: '#221a24' }, safak: { sun: '#ffd0a8', fog: '#dcc4ac' }, ayaz: { sun: '#c0a890', hs: '#988880', hg: '#4c4038', fog: '#8c7868' } },
    }),
    tur: { agac: { ad: 'Çark ağacı' }, cam: { ad: 'Yaşlı çark ağacı', m: '*carkagac', boy: [5, 6] }, ulu: { ad: 'Ulu çark ağacı', m: '*carkagac', boy: [7, 8.2] }, kristal: { ad: 'Kor camı' } },
    sus: { koru: 'hurdalik', altin: 'altin', tas: 'tas', eski: 'saatci', buz: 'bacalar', guney: 'oyuncak' }, yerler: { boran: 'tamirhane', mira: 'ors', kuzgun: 'saatkule' },
    yer: { koru: [47, -47, 14], altin: [66, -7, 15], tas: [-8, 66, 14], eski: [-48, -47, 14], buz: [-66, -6, 15], guney: [4, -67, 14] },
    bolge: {
      koru: { ad: 'Dişli Korusu', gun: 3, renk: '#a0803c', kaynak: 'Dalı çarklı ağaçlar, bol odun', ac: ['boran', 'Ağacı kestim, içinden yay fırladı. Alnıma. Ama odunu iyi.'] },
      altin: { ad: 'Jeton Çukuru', gun: 5, renk: '#e8b040', kaynak: 'Eski jetonlar, altın', ac: ['ece', 'Bir çukur dolusu jeton. Lunaparktan kalma. Üstlerinde “bir tur daha” yazıyor.'] },
      tas: { ad: 'Taş Dişliler', gun: 8, renk: '#94847a', kaynak: 'Kırık dişliler, bol taş', ac: ['mira', 'Bu dişliler bir zamanlar bütün şehri döndürürmüş. Şimdi yalnız duruyorlar.'] },
      eski: { ad: 'Saatçi Sokağı', gun: 10, renk: '#a86a4c', kaynak: 'Altın ve taş', ac: ['kuzgun', 'Yüz dükkân, yüz vitrin. Bütün saatler yediyi üç geçiyor.'] },
      buz: { ad: 'Buhar Vadisi', gun: 13, renk: '#d8905c', kaynak: 'Kor camı: hem taş hem altın', ac: ['mira', 'Kazanların dibinde cam birikmiş. İçinde ateş saklı, hâlâ sıcak.'] },
      guney: { ad: 'Oyuncak Pazarı', gun: 15, renk: '#e87a4c', kaynak: 'Bol altın, kristal ve odun', ac: ['ece', 'Kurulmayı bekleyen yüzlerce oyuncak. Birini kurdum, bana el salladı.'] },
    },
    bina: { b_koru: ['Hızar Fabrikası', 'Çark ağacı biçer, odun yollar.'], b_altin: ['Darphane', 'Jetonları eritir, altın yapar.'], b_tas: ['Dişli Ocağı', 'Kırık dişlilerden taş yollar.'], b_eski: ['Saat Dükkânı', 'Saatler yine satılıyor: altın ve taş.', null, 'building_church_blue'], b_buz: ['Kazan Dairesi', 'Kor camı işler: taş ve altın.', null, 'building_blacksmith_blue'], b_guney: ['Oyuncakçı', 'Oyuncak satar: altın ve odun.', null, 'building_market_blue'], mancinik: ['Durduran Çan', 'Çanın sesi çarkları kilitler. Ortasında kalan düşman iki saniye donup kalır.'] },
    top: 'dur', anit: ['Sarkaç', 'Zamanı dizginler. Düşman daha az hızlanır, askerlerin de güçlenir.', 'Zamana direnç'],
    kural: { id: 'zaman', ad: 'Bozuk zaman', kisa: 'Düşman bir hızlı, bir ağır', ac: 'Bu gece zaman tutuk. Çan bir vurunca düşman koşar, bir daha vurunca ağırlaşır. Ağırken vur.', gece: [2, 4, 7, 9, 12, 14, 17, 19] },
    dusman: { Y: 'carkbocek', O: 'otomat' }, adlar: { er: 'Teneke İskelet', okcu: 'Yaylı Okçu', zirh: 'Kazan Muhafız', buyucu: 'Kıvılcım Ustası' }, patron: { 6: 'zemberek', 13: 'yelkovan', 20: 'saatkral' },
    geceler: 'd a2 c1 g1 b k h f2 i e2 l2 m1 j1 p1 n o q r1 s t1',
  },

  // ---------------------------------------------------------------- 12: boş taht
  {
    no: 12, rehber: [['poyraz', .68, 'boran'], ['kazim', .95, 'mira'], ['ayca', .8, 'mira'], ['nane', .84, 'mira'], ['tiktik', .66, 'mira']], ad: 'Boş Taht', alt: 'Bütün iplerin bağlandığı yer', son: 20, ozet: 'Öte diyarların bütün kuralları tek gecede. Tahtın arkasında ise gidip bir daha dönmeyen İlk Ata.', bolum: [[1, 'Kara Mermer'], [6, 'Suskun Muhafız'], [13, 'Boş Zırh'], [18, 'İlk Ata'], [21, 'Sonsuz Nöbet']],
    gor: ek(G1, {
      zemin: ['#3f8058', '#78b868', '#2c6450'], yol: ['#a08c5c', '#cdb67c'], maden: ['#5c5668', '#8c869c'], kenar: '#0c0a12', ortu: ['#1c1a26', '#38343f', '#4c4434'], ortuTip: 'taht', nesne: [.22, .20, .26], su: ['#8a5f14', '#ffe08a'], donuk: ['#5a3f10', '#c89a3c'], lav: .5,
      cim: ['#3a7a50', '#d8d878'], cicek: ['#ffe08a', '#ffffff', '#ffb84a', '#e8c8ff', '#ff9c7a'], duvar: ['#3a3444', '#a87a1c'], bulut: ['#8c8090', '#3a2f3c'], boya: { '0,3': '#a82f3c', '1,2': '#c8a03c', '0,2': '#3c3a44', '2,1': '#46424e', '2,2': '#4c4856', '2,0': '#a89c94' }, kemik: '#f8ecc8', kumas: '#241c2c', glow: [3, 2.2, .8], hava: 'altintoz', kurut: [.30, .26, .30, .6], kristal: ['#fff4c0', '#e0a020'], bocek: [2.6, 2, .8],
      agac: ['*altinagac', 'tree_single_B', '*altinagac'], kiyi: ['*altinagac', 'tree_single_B', '*altinagac'], engel: 'Mermer kapı', cozul: 'açılacak', toz: [.62, .58, .6], parca: [1.6, 1.2, .5], harita: ['#2c2832', '#4c4650', '#68a064'],
      env: { gunduz: { sun: '#ffe8b8', si: 2.3, hs: '#c8c0d8', hg: '#6c5c4c', hi: 1.1, fog: '#7c7488', w: .2 }, ikindi: { sun: '#ffc878', hs: '#c0a8b8', fog: '#8c7070' }, aksam: { sun: '#ff8c58', hs: '#8c6890', fog: '#643f54' }, gece: { sun: '#f0d8a8', si: 1, hs: '#5c5480', hg: '#201a20', fog: '#120e1a' }, safak: { sun: '#ffe0b0', hs: '#e8d8d8', fog: '#c0a898' }, ayaz: { sun: '#e0cfc4', si: 2, hs: '#9a90b0', hg: '#4a4456', hi: 1.3, fog: '#3a3444' } },
    }),
    tur: { agac: { ad: 'Altın ağaç' }, cam: { ad: 'Yaşlı altın ağaç', m: '*altinagac', boy: [5.2, 6.2] }, ulu: { ad: 'Ulu altın ağaç', m: '*altinagac', boy: [7.2, 8.6] }, kristal: { ad: 'Taç taşı' } },
    sus: { koru: 'koru', altin: 'altin', tas: 'dikili', eski: 'saray', buz: 'yildizalan', guney: 'tahtbahce' }, yerler: { boran: 'kapi', mira: 'heykel', kuzgun: 'tahtsalonu' },
    yer: { koru: [-48, -47, 14], altin: [-66, -6, 15], tas: [3, -67, 14], eski: [8, 66, 14], buz: [66, -7, 15], guney: [47, -48, 14] },
    bolge: {
      koru: { ad: 'İlk Orman', gun: 3, renk: '#4c8a54', kaynak: 'Ata’nın diktiği ağaçlar, bol odun', ac: ['ece', 'Her ağacın gövdesinde bir isim var. Altısı aynı elden çıkmış, yedincisi yarım.'] },
      altin: { ad: 'Kral Hazinesi', gun: 5, renk: '#e8b840', kaynak: 'Kimsenin saymadığı altın', ac: ['boran', 'Altın dağ gibi, başında bekleyen yok. Demek işe yaramıyormuş.'] },
      tas: { ad: 'İlk Taşlar', gun: 8, renk: '#6c6878', kaynak: 'Kara mermer', ac: ['mira', 'Dünyanın ilk ocağı burada yanmış. Taşlar isten değil, zamandan kara.'] },
      eski: { ad: 'Eski Saray', gun: 10, renk: '#a88c5c', kaynak: 'Altın ve taş', ac: ['kuzgun', 'Sofra yedi kişilik kurulmuş. Tabaklar tozlu ama hiçbiri kaldırılmamış.'] },
      buz: { ad: 'Yıldız Kuyusu', gun: 13, renk: '#e8d488', kaynak: 'Taç taşı: hem taş hem altın', ac: ['mira', 'Beş taş buradan çıkmış. Tacındaki beş taş, Aras. Buradan.'] },
      guney: { ad: 'İlk Bahçe', gun: 15, renk: '#d8a83c', kaynak: 'Bol altın, kristal ve odun', ac: ['ece', 'Salıncak var burada. İpi yenilenmiş. Yakın zamanda.'] },
    },
    bina: { b_koru: ['Ata Ormanı', 'Yaşlı dalları budar, odun yollar.'], b_altin: ['Hazine Dairesi', 'Boşuna duran altını köye taşır.'], b_tas: ['Mermer Ocağı', 'Kara mermer keser, taş yollar.'], b_eski: ['Yedi Kişilik Sofra', 'Yolcular konaklar: altın ve taş.', null, 'building_tavern_blue'], b_buz: ['Yıldız Atölyesi', 'Taç taşı işler: taş ve altın.'], b_guney: ['Bahçe Evi', 'Meyve satar: altın ve odun.', null, 'building_home_A_blue'], mancinik: ['Altı Diyarın Topu', 'Her atışta başka bir diyarın gücü: savurur, çeker, çatlatır, zehirler, durdurur.'] },
    top: 'hepsi', anit: ['Altın Halka', 'Altından geçen herkes bir an kraldır. Bütün kuralların etkisi azalır, askerlerin de güçlenir.', 'Her kurala direnç'],
    kural: { id: 'hepsi', ad: 'Boş Taht', gece: [2, 4, 5, 7, 8, 10, 11, 12, 14, 15, 16, 17, 18, 19], sira: ['ruzgar', 'suru', 'karanlik', 'zehirsis', 'zaman'] },
    dusman: { Y: ['yelkus', 'boga', 'kertenkele', 'kurbaga', 'carkbocek'], O: ['mizrakci', 'ari', 'yarasa', 'bahcivan', 'otomat'] }, adlar: { er: 'Altın İskelet', okcu: 'Taht Okçusu', zirh: 'Taht Muhafızı', buyucu: 'Taht Büyücüsü' }, patron: { 6: 'muhafiz', 13: 'boszirh', 20: 'ilkata' },
    geceler: 'c1 d2 g b1 j f2 l i1 h k e1 p2 q1 n m2 r s1 o2 n2 t2',
  },
];
