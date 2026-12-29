// Gölge Ormanı: kâbustan korumak için uykuyu saklayan kral
export default {
  kisi: { findik: ['Fındık', 'Orman Çocuğu'], adsiz: ['Adsız Gölge', ''], uykusuz: ['Uykusuz Kral', ''], cinar: ['Çınar', 'Ormanın Kralı', 'uykusuz'] }, soguk: ['adsiz', 'uykusuz', 'cinar'],
  giris: [
    ['d5', 'Dağın ardında güneş batmayı unutmuş, doğmayı da. Orman hep aynı mor saatin içindeydi.'],
    ['d5', 'Kuzgun ormanın kıyısında durdu. “Ben burada doğdum” dedi. “Burada kimse uyumaz.”'],
  ],
  varis: {
    once: [['ece', 'Ağaçların arasından gözler bakıyor. Yüzlerce göz.'], ['kuzgun', 'Bakıyorlar çünkü kapatamıyorlar.'], ['boran', 'Ben kapatırım. Başımı koyduğum yerde kapatırım.'], ['kuzgun', 'Bu gece dene bakalım.']],
    sonra: [['kuzgun', 'Ocak yandı. Çocukken bunu hep taş yığını sanırdım.'], ['boran', 'Gözlerimi kapattım. Açıldılar. Kapattım. Açıldılar. Kuzgun, bu ne?'], ['kuzgun', 'Hoş geldin, Boran.'], ['aras', 'Uykuyu kim aldıysa ondan isteyeceğiz. Önce geceyi atlatalım.']],
  },
  sabah: {
    2: [['kuzgun', 'Bu gece düşenlere dikkat edin. Burada ölüler de uyuyamaz.'], ['mira', 'Yeniden mi kalkıyorlar?'], ['kuzgun', 'Ateşle düşen kalkmıyor. Bir de… Kuzeybatıdaki evden bir çocuk sesi geliyor. Biri masal anlatıyor, kendi kendine.']],
    3: [['findik', 'Neden sakalın var? Neden ayı giyiyorsun? Ayı üşümüyor mu şimdi?'], ['boran', 'Bu çocuk hiç susmuyor mu?'], ['kuzgun', 'Doğduğundan beri uyumadı. Çok vakti olmuş.']],
    4: [['findik', 'Örümcekler surdan geçer. Biliyor muydunuz? Ben biliyordum.'], ['ece', 'Neden dün söylemedin?'], ['findik', 'Sormadınız.']],
    6: [['findik', 'Dallar titriyor. Ağ Ana ipleri geriyor. Ona dokunan ip olur.'], ['ece', 'Yapışırsan ne yapacaksın, Aras?'], ['aras', 'Bağıracağım.'], ['ece', 'Güzel plan.']],
    7: [['kuzgun', 'Doğuda bir heykel var. Oturan bir adam, çevresinde çocuklar. Yüzü kırık.'], ['findik', 'Masalcı o! Ben hiç görmedim. Kuzgun amca, sen gördün mü?'], ['kuzgun', '… Gidelim.']],
    9: [['boran', 'Dokuz gecedir uyumadım. Dün bir ağaca kaşık verdim.'], ['mira', 'Ağaç ne yaptı?'], ['boran', 'Aldı. En çok o korkuttu beni.']],
    11: [['kuzgun', 'Bizi izleyen biri var. Adımları benim adımlarım gibi.'], ['aras', 'Tanıyor musun?'], ['kuzgun', 'Bana yürümeyi o öğretti. Gölgede yürümeyi. Adını sorduğumda “yok” derdi.']],
    12: [['findik', 'Köprünün ötesinde bir beşik var. İçi boş. Ama sallanıyor.'], ['boran', 'Ben gitmem.'], ['findik', 'Neden?'], ['boran', 'İçi boş ama sallanıyor dedin!']],
    13: [['kuzgun', 'Bu gece gelecek. Onu bana bırakın.'], ['aras', 'Hiçbirimiz tek başına dövüşmüyoruz, Kuzgun.'], ['kuzgun', 'Bunu bana siz öğrettiniz. Peki. Birlikte.']],
    14: [['findik', 'Dün ocağın yanında gözlerim kapandı! Bir tane şey gördüm. Uçuyordum.'], ['mira', 'Rüya görmüşsün, Fındık.'], ['findik', 'Rüya. Rüya. Bir daha göreyim mi?'], ['kuzgun', 'Gör. Ben beklerim başında.']],
    16: [['mira', 'Masalcının evinde yüz masal buldum. Hepsi aynı yerde kesiliyor.'], ['findik', 'Nerede?'], ['mira', '“Ve sonra kral gözlerini…” Gerisi yok.']],
    17: [['kuzgun', 'Kralın bir oğlu vardı. Kötü bir düş görüp ağlayarak uyanırdı.'], ['ece', 'Sonra?'], ['kuzgun', 'Kral bütün uykuyu ormandan topladı. Kimse bir daha kötü düş görmesin diye. İyisini de almış oldu.']],
    18: [['aras', 'Kralın oğluna ne oldu, Kuzgun?'], ['kuzgun', 'Uyuyamayınca ormandan kaçtı. Mezarların yanında, sessiz bir yerde yaşadı. Yüzünü örttü.'], ['aras', '…'], ['kuzgun', 'Evet, Aras.']],
    19: [['findik', 'Yarın kral amcaya masal mı anlatacağız?'], ['kuzgun', 'Yarım kalanı bitireceğiz.'], ['findik', 'Sonunu biliyor musun?'], ['kuzgun', 'Yıllardır düşünüyorum. Galiba biliyorum.']],
    20: [['kuzgun', 'Bu gece maskemi çıkaracağım. Beni tanısın.'], ['boran', 'Yakışıklı mısın bari?'], ['kuzgun', 'Senden iyi.'], ['boran', 'Çıta alçaktı, tamam.']],
    21: [['findik', 'On saat uyudum! On! Bir balinayla konuştum. Balina ne?'], ['boran', 'Şşş. Beş dakika daha…'], ['ece', 'Bırakın uyusun. Orman uykusunu alıyor, yirmi yıllık borç var.']],
  },
  sohbet: [
    [['findik', 'Bana masal anlatsana, Kuzgun amca.'], ['kuzgun', 'Bir varmış, bir yokmuş…'], ['findik', '…'], ['kuzgun', 'Uyudu. Hep aynı yerde uyuyor.']],
    [['boran', 'Rüyamda çorba içiyordum.'], ['ece', 'Uyanınca?'], ['boran', 'Çorba içtim. Hayat güzel.']],
    [['kuzgun', 'Mantarların ışığı akşamları kısılıyor artık.'], ['mira', 'Orman da gözlerini kapatmayı öğrendi.']],
  ],
  gorev: [
    { yer: 'boran', gun: 2, m: 'koylu', sc: .66, kim: 'findik', bekci: ['orumcek', 'er', 'orumcek', 'okcu', 'orumcek'], ik: 'kilic', yazi: 'Masal anlatan çocuğu bul', konus: [['findik', '…ve ejderha dedi ki: “Çok geç oldu.” Aa, misafir!'], ['ece', 'Örümceklere masal mı anlatıyordun?'], ['findik', 'Dinleyince ısırmıyorlar. Bitince ısırıyorlar. O yüzden bitirmedim.'], ['findik', 'Ben Fındık. Hiç uyumadım. Siz uyudunuz mu? Nasıl bir şey?']], katil: ['Durmadan soru sorar. Ormandaki her dalı tanır.', 'Karanlıkta en iyi o görür'] },
    { yer: 'mira', gun: 7, bekci: ['orumcek', 'zirh', 'er', 'golge', 'er', 'okcu', 'orumcek'], ik: 'goz', yazi: 'Masalcının heykeline git', konus: [['mira', 'Kaidede bir söz var: “Masalın sonunu söylemeyin. Biterse uyurlar.”'], ['ece', 'Uyumaktan mı korkmuş?'], ['kuzgun', 'Kötü düşten korkmuş. Kendi düşünden değil. Oğlununkinden.'], ['findik', 'Sen nereden biliyorsun, Kuzgun amca?'], ['kuzgun', 'Yürüyelim.']] },
    { yer: 'kuzgun', gun: 12, bekci: ['zirh', 'golge', 'er', 'buyucu', 'orumcek', 'zirh', 'er', 'orumcek', 'er'], ik: 'kitap', yazi: 'Boş beşiğin yanına git', konus: [['findik', 'Sallayan rüzgârmış. Boran amca, gelebilirsin!'], ['mira', 'Beşiğin başlığında bir karga oyması var.'], ['kuzgun', 'Kuzgun. Karga değil, kuzgun.'], ['aras', '…'], ['kuzgun', 'Bir şey sormayın. Daha değil.']] },
  ],
  patron: { adsiz: [['adsiz', 'Geri döndün, çırak. Yüzün hâlâ örtülü. Güzel.'], ['kuzgun', 'Senden öğrendim. Ama artık saklanmak için takmıyorum.']], uykusuz: [['uykusuz', 'Şşş. Gözlerini kapatma. Kapatırsan gelirler.'], ['kuzgun', 'Kimse gelmiyor. Yirmi yıldır kimse gelmedi.']], agana: [['findik', 'Ağ atınca koş! Duran yapışır, koşan yırtar!']] },
  veda: { agana: { L: [['findik', 'Ağlar açıldı. Yıldızlar varmış orada! Neden söylemediniz?'], ['boran', 'Sormadın.'], ['findik', 'Hah! Benim lafım!']] }, adsiz: { h: 'kuzgun', L: [['adsiz', 'Ad taşımazsan kaybedecek bir şeyin olmaz derdim.'], ['kuzgun', 'Yanılmışsın. Bana bir ad verdiler, şimdi dönecek bir yerim var.'], ['adsiz', 'Bana da bir tane verir misin?'], ['kuzgun', 'Usta. Sana hep öyle derdim zaten.']] } },
  final: {
    soz: 'Masalı bitir.', yoruldu: 'Uykusuz Kral yoruldu! Yanına git, Kuzgun da geliyor.', ik: 'ay', gorev: 'Uykusuz Kral’ın yanına git', renk: [1.6, .9, 3], yoldas: 'kuzgun',
    once: [['uykusuz', 'Gözümü kapatırsam oğlum yine ağlayarak uyanır.'], ['kuzgun', 'Ağladım. Bir keresinde. Sen yanımdaydın, geçti.'], ['uykusuz', 'Bu ses… Yüzünü örtmüşsün.'], ['kuzgun', 'Artık örtmüyorum, baba.']],
    sonra: [['cinar', 'Kocaman olmuşsun. Yorgun görünüyorsun.'], ['kuzgun', 'Sen de. Sana masalın sonunu getirdim.'], ['cinar', 'Sonunu söyleme. Sonunu söylersen…'], ['kuzgun', '“Ve sonra kral gözlerini kapattı. Kötü bir düş gördü, uyandı. Baktı ki oğlu yanında. Yine uyudu.”'], ['cinar', 'Bu kadar mı?'], ['kuzgun', 'Bu kadar.'], ['cinar', 'Güzelmiş. Eşik’e gidin, çocuklar. İlk Ata orada bir kapı bıraktı. Ben… bir uyuyup…']],
  },
  son: [
    ['d5s', 'O sabah orman esnedi. Sonra yirmi yıldır ilk kez karanlık çöktü ve kimse korkmadı.'],
    ['d5s', 'Kuzgun kralın başında bekledi. Maskesi dizinin üstündeydi.'],
  ],
  ipucu: { 1: ['kuzgun', 'Örümcekler sura tırmanır. Surun arkasında bekle.'], 2: ['mira', 'Düşenlere bak! Kalkacak olanın üstünde mor bir ışık var. Bir kez daha vur.'], 5: ['findik', 'Gölgeler krala sıçrıyor! Zıplayanı görünce kenara kaç!'], 6: ['findik', 'Ağa takılırsan koşmayı bırakma!'], 13: ['kuzgun', 'Kaybolunca arkana bak. Hep arkadan gelir.'], 20: ['kuzgun', 'Yorulunca yanına git. Ben de yanında olacağım.'] },
  kuruldu: { mancinik: ['mira', 'Işık Topu. Işıkla düşen bir daha kalkmıyor. Onlara da iyi geliyor.'], anit: ['findik', 'Ay Feneri! Ölüler ona bakınca esniyor. Gördüm!'], b_koru: ['boran', 'Mantarcılar kuruldu. Bir ısırık aldım. Fil gördüm. Bir daha almam.'], b_altin: ['ece', 'Ateşböcekleri altını gösteriyor, biz kazıyoruz. Güzel ortaklık.'], b_tas: ['kuzgun', 'Bu taşların dibinde uyumaya çalışırdım. Artık duvar olsunlar.'], b_eski: ['findik', 'Masal Evi! Ben anlatırım, siz kazın.'], b_buz: ['mira', 'Ay taşı ılık. Sanki biri az önce elinden bırakmış.'], b_guney: ['ece', 'Çiçekçi açıldı. Boran kapıda uyuyakaldı. Bırakın kalsın.'] },
  armagan: { 14: { o: { w: 60, s: 60, g: 90 }, soz: ['findik', 'Köylüler gönderdi: 60 odun, 60 taş, 90 altın. Bir de çakıl. Çakıl benden.'] } },
};
