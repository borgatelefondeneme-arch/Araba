// Köz Dağı: çekici elinden bırakamayan kral
export default {
  kisi: { demir: ['Demir Usta', 'Demirci'], curuf: ['Cüruf Komutan', ''], orskral: ['Örs Kral', ''], tunc: ['Tunç', 'Dağın Ustası', 'orskral'] }, soguk: ['curuf', 'orskral', 'tunc'],
  giris: [
    ['d4', 'Gölün ötesinde bir dağ gece gündüz gümbürdüyordu. Gök gürültüsü sandılar. Çekiç sesiydi.'],
    ['d4', 'Örs Kral otuz yıldır durmadan dövüyordu. Ne dövdüğünü artık kendisi de bilmiyordu.'],
  ],
  varis: {
    once: [['boran', 'Yer sıcak. Çizmemin altı pişiyor. Yumurtası olan var mı?'], ['ece', 'Kar yağıyor sandım. Külmüş.'], ['aras', 'Bu kadar ateşin ortasında soğuk bir ocak var. Bakın, içi bomboş.'], ['mira', 'Ateş çok, ama hiçbiri kimseyi ısıtmıyor.']],
    sonra: [['mira', 'Kül çekildi. Kor bu ateşe benzemiyor, değil mi? Bu yakmıyor.'], ['kuzgun', 'Çekiç sesi bir an durdu. Sonra yeniden başladı.'], ['aras', 'Bizi duydu demek. Hazırlanalım.']],
  },
  sabah: {
    2: [['kuzgun', 'Kuzeydoğudaki örste biri çalışıyor. Etrafı sarılı, aldırmıyor.'], ['ece', 'Nasıl aldırmıyor?'], ['kuzgun', 'Bir eliyle dövüyor, öbürüyle vuruyor.']],
    3: [['demir', 'Dinleyin. Çekiç üç kez hızlı vurdu mu dağ kusar. Bu gece kusacak.'], ['boran', 'Dağ mı kusar?'], ['demir', 'Yerde kızıl halka görürsen kaç. Göremezsen zaten geç kaldın.']],
    4: [['demir', 'Surun eğri.'], ['boran', 'Ben ördüm onu!'], ['demir', 'Belli. Ama sağlam. Eğri ama sağlam. Sen de öylesin, ayı.']],
    6: [['demir', 'Köz böcekleri yumurtadan çıkmaz. Hepsini Köz Ana doğurur, dağın karnında.'], ['ece', 'Dur tahmin edeyim. Bu gece geliyor.'], ['demir', 'Arkasında ateş bırakır. İzine basmayın.']],
    7: [['mira', 'Doğudaki mühürlü kapının üstünde bir el izi var. Küçücük.'], ['demir', '…'], ['aras', 'Usta?'], ['demir', 'Gidip bakın. Ben gelmem. Ya da gelirim. Uzakta dururum.']],
    9: [['ece', 'Demir Usta hiç oturmuyor, fark ettiniz mi?'], ['boran', 'Çorba verdim, ayakta içti. İçerken kepçemi onardı.'], ['demir', 'Kepçe eğriydi.']],
    11: [['demir', 'Babamın bir komutanı vardı. Zırhını üstünden çıkarmadan dövdürürdü. Daha kalın, daha kalın.'], ['mira', 'İçinde hâlâ biri var mı?'], ['demir', 'Zırh çok. İçerisini bilmem.']],
    12: [['kuzgun', 'Güneyde yüzlerce örs var. Yanlarında ikişer çekiç asılı.'], ['demir', 'Demir tek başına dövülmez. Biri tutar, biri vurur. Kural budur. Kuraldı.'], ['aras', 'Örslerin başına gidelim. Bize bir şey söyleyecekler.']],
    13: [['demir', 'Cüruf Komutan bu gece iner. Zırhı oku geri atar, ama ağırdır.'], ['boran', 'Ağır olanı severim. Düşünce kalkamaz.']],
    14: [['demir', 'Al kral. Kılıcını biledim.'], ['aras', 'Bende arbalet var, usta.'], ['demir', 'Biliyorum. Sana yaptım işte, uzatma.']],
    16: [['mira', 'Kalenin deposuna baktım, Aras. Binlerce kılıç. Hiç kullanılmamış.'], ['ece', 'Kime karşı?'], ['mira', 'Bir düşman gelirse diye. Otuz yıldır gelmemiş.']],
    17: [['kuzgun', 'Kılıçların altında başka bir şey vardı. Bir beşik. Demirden. Yarım.'], ['demir', '…'], ['demir', 'Ona ben on yaşındayken başlamıştı. Kardeşim için. Sonra “önce kılıçlar” dedi.']],
    18: [['demir', 'Giderken kapıyı çarptım. Başını kaldırmadı. Çekiç sesi hiç aksamadı.'], ['aras', 'Belki duymadı.'], ['demir', 'Belki. En kötüsü de o.']],
    19: [['boran', 'Usta, otur şuraya. Emirdir.'], ['demir', 'Sen bana emir veremezsin.'], ['boran', 'Çorba verir. Otur.'], ['demir', '… Sıcakmış. Otururken daha sıcakmış.']],
    20: [['demir', 'Bu gece ikinci çekici ben alacağım. Karşısına geçeceğim.'], ['aras', 'Vurmak için mi?'], ['demir', 'Tutmak için. Demir tek başına dövülmez.']],
    21: [['demir', 'Beşik bitti. Biraz eğri.'], ['boran', 'Ama sağlam.'], ['demir', 'Ama sağlam.']],
  },
  sohbet: [
    [['demir', 'Bugün iş yok. Ne yapılır iş yokken?'], ['ece', 'Hiç.'], ['demir', 'Hiç nasıl yapılır? Aleti ne?']],
    [['boran', 'Kaplıcadan çıkmadım, buruştum.'], ['kuzgun', 'Fark edilmiyor.']],
    [['mira', 'Dağ bugün üç kez vurdu. Tak, tak, tak.'], ['demir', 'Tunç Usta çocuklara nal dövmeyi gösteriyor. Kısa ders. Söz verdi.']],
  ],
  gorev: [
    { yer: 'boran', gun: 2, m: 'koylu', sc: .98, kim: 'demir', bekci: ['kozbocek', 'er', 'kozbocek', 'okcu', 'er'], ik: 'kilic', yazi: 'Örsün başındaki ustaya yetiş', konus: [['demir', 'Bekleyin. Demir soğumasın.'], ['ece', 'Hayatını kurtardık!'], ['demir', 'Gördüm. Sağ olun. Bir vuruş daha… Tamam.'], ['demir', 'Adım Demir. Yayının kirişi gevşek, onun baltası kör, senin tacın yamuk. Sizinle gelsem iyi olacak.']], katil: ['Eğri gördü mü duramaz. İkinci çekiç hep belindedir.', 'Dağın ne zaman kusacağını duyar'] },
    { yer: 'mira', gun: 7, bekci: ['kozbocek', 'zirh', 'er', 'topcu', 'er', 'kozbocek', 'kozbocek'], ik: 'goz', yazi: 'Mühürlü kapıya bak', konus: [['mira', 'El izi demire basılmış. Yanında kazınmış bir söz: “Demir, altı yaşında, ilk nal.”'], ['aras', 'Usta… Örs Kral senin baban.'], ['demir', 'Babamdı. Sonra yalnızca Örs Kral oldu.'], ['demir', 'Kapıyı ben mühürledim. Arkasından ses gelsin istemedim. Yine de geliyor.']] },
    { yer: 'kuzgun', gun: 12, bekci: ['zirh', 'topcu', 'er', 'buyucu', 'kozbocek', 'zirh', 'er', 'kozbocek', 'er'], ik: 'cekic', yazi: 'Örsler alanını gez', konus: [['ece', 'Her örste iki çekiç. Biri parlak, biri paslı.'], ['demir', 'Paslı olanlar tutanların. Babam önce onları gönderdi. “Yavaşlatıyorsunuz” dedi.'], ['aras', 'Sonra yalnız kaldı.'], ['demir', 'Yalnız kalınca durmadı. Durursa sessizliği duyacaktı.']] },
  ],
  patron: { curuf: [['curuf', 'Bir kat daha. Bir kat daha. Sonra kimse bana dokunamaz.'], ['aras', 'Zaten kimse dokunmuyor, komutan. Dert o.']], orskral: [['orskral', 'Çekilin. İş var. İş bitmedi.'], ['demir', 'Başını kaldır, baba. Bir kerecik.']], kozana: [['demir', 'Geldi. İzine basma, yavrularını da yanına yaklaştırma!']] },
  veda: { kozana: { L: [['demir', 'Dağın karnı sustu. Biraz.'], ['mira', 'Kendi yuvasını savunuyordu. Çekiç sesi onu da uykusundan etmiş.']] }, curuf: { h: 'boran', L: [['curuf', 'Hafifledim. Kaç yıl oldu, kolumu kaldırmayalı…'], ['boran', 'Seni o zırha kim soktu, asker?'], ['curuf', 'Kimse. Korkum. Söyleyin krala, düşman gelmeyecek. Biz hazır olalım derken köy gitti.']] } },
  final: {
    soz: 'Çekici elinden al.', yoruldu: 'Örs Kral yoruldu! Yanına git, çekicinin sapını tut.', ik: 'cekic', gorev: 'Örs Kral’ın çekicini tut', renk: [3, 1.1, .2], kim: 'demir',
    once: [['orskral', 'Bırak. Durursam bitmez.'], ['aras', 'Otuz yıldır durmadın. Bitti mi?'], ['orskral', 'Az kaldı. Hep az kaldı.'], ['aras', 'Kime yapıyordun bunları?'], ['orskral', 'Onlara… Bir evim vardı. Onlar için… Adları neydi?']],
    sonra: [['demir', 'Demir, altı yaşında, ilk nal. Hatırladın mı?'], ['tunc', 'Demir. Büyümüşsün. Ne zaman büyüdün?'], ['demir', 'Sen başını eğmişken.'], ['tunc', 'Sizi korumak için dövdüm. Dövdüm, dövdüm. Koruyacak kimse kalmamış.'], ['demir', 'Ver şu çekici. Öbür ucundan ben tutarım. Beşik yarım kalmış.'], ['tunc', 'Aras, ormana da uğra. Kralı Çınar da benim gibi. Ama o, gözünü kapatamıyor.']],
  },
  son: [
    ['d4s', 'Çekiç sustu. Dağdaki herkes otuz yıl sonra ilk kez kuş sesi duydu.'],
    ['d4s', 'Akşam baba kız örsün başına oturdu. Dövmediler. Yalnızca oturdular.'],
  ],
  ipucu: { 1: ['ece', 'Köz böcekleri ölünce patlıyor! Uzaktan vur, yanında patlatma.'], 3: ['demir', 'Kızıl halkalara dikkat! Düşmanı içine çekersen o yanar.'], 6: ['demir', 'Arkasında lav bırakıyor. İzine basma.'], 8: ['kuzgun', 'Topçular çok uzaktan vuruyor. Kapıda bekleme, üstlerine git.'], 13: ['boran', 'Zırhı kapalıyken vurma, yorulursun. Balyozdan sonra açılıyor.'], 20: ['demir', 'Yorulunca bana bırakma, yanına sen git! Önce seni görsün.'] },
  kuruldu: { mancinik: ['demir', 'Buhar Topu. Kaynar su atar. Demirden ucuz, demirden hızlı.'], anit: ['demir', 'Taş Kubbe tamam. Düz oldu. Ben yaptım çünkü.'], b_tas: ['boran', 'Bazalt ocağı! Taşlar altıgen çıkıyor, arı yapmış gibi.'], b_koru: ['ece', 'Kömürcüler yerleşti. Yüzleri kapkara, dişleri bembeyaz, hep gülüyorlar.'], b_altin: ['mira', 'Soğuyan altını kırıyorlar. Dağ cömertmiş aslında.'], b_eski: ['demir', 'Dökümhane yandı. Her örsün başında iki kişi var. İki.'], b_buz: ['mira', 'Alev taşı yakmadan ısıtıyor. Kor’un uzak akrabası.'], b_guney: ['boran', 'Kaplıca açıldı. Beni arayan orada bulur. Aramayın.'] },
  armagan: { 14: { o: { w: 60, s: 60, g: 90 }, soz: ['demir', 'Dökümcüler gönderdi: 60 odun, 60 taş, 90 altın. Saydım, tam.'] } },
};
