// Zehir Bahçesi: hiçbir şeyin bitmesine izin vermeyen kraliçe
export default {
  kisi: { nane: ['Nane Nine', 'Otacı'], dikenhanim: ['Diken Hanım', ''], solmaz: ['Solmaz Kraliçe', ''], bahar: ['Bahar', 'Bahçenin Kraliçesi', 'solmaz'] }, soguk: ['dikenhanim', 'solmaz', 'bahar'],
  giris: [
    ['d10', 'İp mağaradan çıktı, çiçeklerin arasına girdi. O kadar çok koku vardı ki hiçbiri güzel değildi.'],
    ['d10', 'Yerde tek bir kuru yaprak yoktu. Bütün çiçekler açıktı. Hepsi çok yorgun görünüyordu.'],
  ],
  varis: {
    once: [['ece', 'Ne kadar güzel… Neden midem bulanıyor?'], ['mira', 'Meyveler düşmemiş, çiçekler solmamış. Hepsi dalında çürümüş.'], ['boran', 'Şu elma bana bakıyor.'], ['aras', 'Hiçbir şeye dokunmayın. Önce ateş.']],
    sonra: [['kuzgun', 'Kapıda yazı var: “Güzel olanı sakla.” Altında yolcunun işareti.'], ['ece', 'Bu adam da hep yarısını söylüyor.'], ['mira', 'Belki dönünce tamamlayacaktı.'], ['aras', 'Belki. İp burada gevşek, biri uzun süre çekmemiş.']],
  },
  sabah: {
    2: [['mira', 'Dün gece rüzgârda ekşi bir koku vardı. Zehirli bulutlar yolda.'], ['ece', 'Bulutla nasıl dövüşülür?'], ['kuzgun', 'Bilen biri var. Kuzeydoğudaki limonlukta bir nine kurbağalarla kavga ediyor. Kazanıyor.']],
    3: [['nane', 'Ağzını aç.'], ['boran', 'Neden?'], ['nane', 'Aç dedim.'], ['boran', '… Acı!'], ['nane', 'Zehre iyi gelir. Gevezeliğe de.']],
    4: [['nane', 'Kurbağa suru atlar geçer. Surun arkasında bekle, indiği yerde vur.'], ['ece', 'Siz nasıl dövüştünüz onlarla?'], ['nane', 'Terlikle.']],
    6: [['nane', 'Batak Ana bu gece gelir. Bin yavrusu var, birini bile bırakmadı büyüsün.'], ['aras', 'Bırakmadı mı?'], ['nane', 'Burada kimse bırakmaz, oğlum. Hastalık bu.']],
    7: [['mira', 'Doğudaki heykelde bir kız çocuğu var. Eteği çiçek dolu.'], ['nane', 'Gül o. Kraliçenin kızı. Gidin bakın, ben gelmem.'], ['ece', 'Neden?'], ['nane', 'Dizim ağrıyor. Heykelin değil, benim.']],
    9: [['boran', 'Nane Nine, seranın gizli kapısını nereden biliyorsun?'], ['nane', 'Çok yaşadım.'], ['boran', 'Kaç yıl?'], ['nane', 'Ağzını aç.']],
    11: [['kuzgun', 'Diken Hanım budama makasıyla dolaşıyor. Ama hiçbir şeyi kesmiyor.'], ['nane', 'Kesmesi yasak. Kırk yıldır makası bileyip bekler, zavallı.']],
    12: [['mira', 'Köprünün ötesinde devasa saksılar var. Yolcunun sözü orada olmalı.'], ['nane', 'Orada. Saksının dibinde. Toprağın altında. Kimse elini kirletmediği için kimse okumadı.']],
    13: [['nane', 'Diken Hanım bu gece gelir. Dikenlerinin arasında bir yol bırakır, çünkü iyi bahçıvandır.'], ['aras', 'Onu tanıyorsun.'], ['nane', 'Bana gül dikmeyi o öğretti.']],
    14: [['ece', 'Diken Hanım bugün ilk kez bir dal kesti. Kuru bir dal.'], ['nane', 'Kestiği yerden filiz çıktı, gördünüz mü?'], ['boran', 'Gördüm! Ağlıyordun o sırada.'], ['nane', 'Soğan doğruyordum.'], ['boran', 'Bahçede mi?']],
    16: [['mira', 'Her saksıda “Gül” yazıyor. Senin ilaç şişelerindeki yazıyla aynı yazı, Nine.'], ['nane', '…'], ['mira', 'Söylemek istemezsen sormam.'], ['nane', 'Sorma. Yarın sor.']],
    17: [['nane', 'On altımda çıktım bu kapıdan. Dünyayı görecektim. Bir yıl sonra döndüm.'], ['ece', 'Nasıl karşıladı seni?'], ['nane', 'Bahçe hiç değişmesin diye büyü yapmış. Onu öyle bulayım istemiş. O değişmedi. Ben değiştim.']],
    18: [['nane', 'Kapıyı çaldım. “Kızım on altı yaşında” dedi. “Sen on yedisin.” Kapattı.'], ['aras', 'Kırk yıl önce.'], ['nane', 'Her yıl çaldım. Her yıl biraz daha az benzedim.'], ['boran', '… Bu sefer hep birlikte çalarız.']],
    19: [['ece', 'Saçına çiçek takayım mı, Nine?'], ['nane', 'Solar.'], ['ece', 'Solsun. Yarın yenisini takarım.'], ['nane', '… Tak bakalım.']],
    20: [['nane', 'Annem hâlâ otuz yaşında. Ben elli yedi. Komik, değil mi?'], ['boran', 'Gülmüyorum.'], ['nane', 'İyi. Ağzını aç, bu tatlı.']],
    21: [['nane', 'İlk yapraklar düştü! Süpürün! Hayır, durun, süpürmeyin. Bir bakayım.'], ['kuzgun', 'Bahçe soluyor. Çok güzel soluyor.'], ['aras', 'Kökleri uyanan iskeletler de var hâlâ. Nöbete devam.']],
  },
  sohbet: [
    [['nane', 'Annem bugün saçına ilk beyazı buldu.'], ['mira', 'Üzüldü mü?'], ['nane', '“Sana benziyorum” dedi. Bütün gün gösterdi herkese.']],
    [['boran', 'Nine, dizim ağrıyor.'], ['nane', 'Nane limon.'], ['boran', 'Başım da.'], ['nane', 'Nane limon.'], ['boran', 'Canım sıkılıyor.'], ['nane', '… Gel otur yanıma.']],
    [['ece', 'Bir çiçek soldu, yerine üç tane çıktı.'], ['kuzgun', 'Hesap iyi.'], ['ece', 'Zümrüt duysa bahçeyi satın alır.']],
  ],
  gorev: [
    { yer: 'boran', gun: 2, m: 'nane', sc: .84, kim: 'nane', bekci: ['kurbaga', 'er', 'kurbaga', 'okcu', 'er'], ik: 'kilic', yazi: 'Limonluktaki nineye yardım et', konus: [['nane', 'Geç kaldınız. Üçünü ben hallettim.'], ['aras', 'Terlikle mi?'], ['nane', 'Sol terlikle. Sağ terliği yuttular.'], ['nane', 'Ben Nane. Otacıyım. Rengin solmuş senin, oğlum. Aç ağzını.']], katil: ['Her derde bir otu, her soruya bir cevabı var.', 'Bahçenin bütün kapılarını bilir'] },
    { yer: 'mira', gun: 7, bekci: ['kurbaga', 'zirh', 'er', 'bahcivan', 'er', 'okcu', 'kurbaga'], ik: 'goz', yazi: 'Kız heykelini incele', konus: [['mira', 'Kaidede yazıyor: “Kızım Gül. On altı yaşında. Dönecek.”'], ['ece', 'Heykelin yüzü çok aşınmış. Biri yıllarca okşamış.'], ['kuzgun', 'Ayağının dibinde nane var. Taze. Her gün biri bırakıyor.'], ['aras', '…']] },
    { yer: 'kuzgun', gun: 12, bekci: ['zirh', 'bahcivan', 'er', 'buyucu', 'kurbaga', 'zirh', 'er', 'kurbaga', 'er'], ik: 'kitap', yazi: 'Saksının dibini kaz', konus: [['boran', 'Kazıyorum! Bir taş var. Yazılı!'], ['mira', '“Güzel olanı sakla.” Bunu biliyoruz. Çevir.'], ['mira', '“Tohumunda sakla. Solmayan çiçek tohum vermez. Bırak solsun, sana geri gelir.”'], ['nane', 'Bunu kırk yıl önce okudum. Anneme götürdüm. Kapıyı açmadı.']] },
  ],
  patron: { batakana: [['nane', 'Zıpladığı yerden kaçın! Yeşil lekelere de basmayın, yıkaması zor!']], dikenhanim: [['dikenhanim', 'Kesmek yasak. Solmak yasak. Gitmek yasak.'], ['nane', 'Elindeki makas neye yarıyor o hâlde, ustam?']], solmaz: [['solmaz', 'Yapraklarıma basıyorsun, yabancı. Kızım bunları görmeden düşmemeli.'], ['nane', 'Gördüm, anne. Kırk kere gördüm.'], ['solmaz', 'Bu yaşlı kadın kim?']] },
  veda: { batakana: { L: [['nane', 'Bakın, yavruları suya bıraktı. Yüzüyorlar!'], ['boran', 'Bin tanesi birden. Bu akşam kurbağa sesinden uyuyamayacağız.'], ['nane', 'Ninnidir o.']] }, dikenhanim: { h: 'boran', L: [['dikenhanim', 'Gül. Yürüyüşünden tanıdım. Sol ayağını hep içe basardın.'], ['nane', 'Ustam. Neden söylemedin?'], ['dikenhanim', 'Konuşmak da yasaktı. Makası al. Kesmeyi bilen sensin artık.']] } },
  final: {
    soz: 'Bırak solsun.', yoruldu: 'Kraliçe yoruldu! Yanına git, Nane Nine de geliyor.', ik: 'damla', gorev: 'Solmaz Kraliçe’nin yanına git', renk: [2.6, .8, 1.8], kim: 'nane',
    once: [['solmaz', 'Kızım gelince her şey bıraktığı gibi olmalı.'], ['nane', 'Ben bıraktığın gibi değilim. O yüzden mi açmadın kapıyı?'], ['solmaz', 'Kızımın saçı siyahtı.'], ['nane', 'Kızının sol dizinde bir yara izi vardı. Şu salıncaktan düşmüştü. Bak.']],
    sonra: [['bahar', 'Bu iz… Ben üflemiştim. Geçsin diye.'], ['nane', 'Geçti, anne. Kırk yıldır geçti.'], ['bahar', 'Kapıyı çalan hep sen miydin?'], ['nane', 'Her yıl. Elimde nane.'], ['bahar', 'Kızım kocaman olmuş. Benden bile büyük olmuş. Ne güzel olmuş… Ben bunları görmeyi kaçırdım.'], ['nane', 'Kalanı kaçırma o zaman. Hadi, ağzını aç. Nane limon.']],
  },
  son: [
    ['d10s', 'O sabah bahçeye sonbahar geldi. Kırk yıl gecikmişti, özür diler gibi yavaş yavaş geldi.'],
    ['d10s', 'Nane Nine ipe dördüncü düğümü attı. Annesi yanındaydı. Kimin kimin annesi olduğunu soran olmadı.'],
  ],
  ipucu: { 1: ['kuzgun', 'Bu gece hava temiz. Yarın başka.'], 2: ['mira', 'Yeşil bulut geliyor! Kor Patlaması’yla ya da mancınıkla dağıt, içinde durma!'], 3: ['nane', 'Bahçıvan düşünce yerine zehir döker. Üstüne basma!'], 6: ['nane', 'Sıçrayacağı yere halka düşer. Çekil oradan!'], 13: ['nane', 'Dikenler sana doğru yürür. Aralarında boşluk var, oradan geç!'], 20: ['nane', 'Yere bakın, bana bakmayın! Diken çıkan yer morarır!'] },
  kuruldu: { mancinik: ['nane', 'Zehir Tulumu. Tarifi benden. Kapağını açık bırakmayın.'], anit: ['nane', 'Tütsü Ocağı. Kekik, adaçayı, biraz da inat.'], b_koru: ['ece', 'Budama Atölyesi. Ağaçlar nefes aldı, duydum.'], b_altin: ['boran', 'Hapşuu! Altın! Hapşuu! Altın! Bu işi sevdim.'], b_tas: ['kuzgun', 'Yosunu kazıyınca taşın yüzü çıktı. Fena değilmiş.'], b_eski: ['nane', 'Seram! Camları tek tek sildim. Kırk yıllık parmak izimi buldum.'], b_buz: ['mira', 'Özsu damlıyor. Bir damla bir gece yetiyor.'], b_guney: ['nane', 'Solan çiçeği de satıyoruz. En çok onlar gidiyor.'] },
  armagan: { 14: { o: { w: 80, s: 80, g: 110 }, soz: ['nane', 'Köylüler yollamış: 80 odun, 80 taş, 110 altın. Yanına nane koydum. İtiraz istemem.'] } },
};
