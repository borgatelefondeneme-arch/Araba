/* Kanca yazar odası: fikri diziye, diziyi bölüme çeviren dil modeli zinciri.
   Yapımcı -> Senarist -> İzleyici jürisi -> Senaryo doktoru. Her çağrı izleyicinin kendi Claude hesabıyla çalışır. */
{
  const kok = typeof window !== 'undefined' ? window : globalThis; kok.K = kok.K || {};
  const OYUNCU = {
    k_zumrut: ['Zümrüt', '29 yaşında kadın, uzun dalgalı kestane saç, zümrüt yeşili bluz; güçlü ve kırılgan başrol'],
    k_kot: ['Kot', '25 yaşında kadın, kısa siyah küt saç, çil, kot ceket; mahalle kızı, hazırcevap'],
    k_sari: ['Sarı', '34 yaşında kadın, bal sarısı saç, beyaz ceket, kırmızı ruj; soğukkanlı iş kadını'],
    k_gozluk: ['Gözlük', '37 yaşında kadın, gözlük, at kuyruğu, gri ceket; doktor, avukat, polis, memur'],
    k_gul: ['Gül', '30 yaşında kadın, gül kurusu başörtüsü, bej trençkot; öğretmen, gazeteci, girişimci'],
    k_bordo: ['Bordo', '52 yaşında kadın, inci kolye, bordo ceket, saçında ak tutam; varlıklı aile büyüğü, anne, patroniçe'],
    k_nine: ['Nine', '70 yaşında kadın, oyalı beyaz yazma, mor hırka; anneanne, komşu teyze, köylü'],
    e_siyah: ['Siyah', '33 yaşında erkek, kısa sakal, siyah takım; karizmatik, içine kapanık'],
    e_haki: ['Haki', '28 yaşında erkek, kıvırcık saç, haki ceket, kaşında iz; içten, emekçi'],
    e_kobalt: ['Kobalt', '27 yaşında erkek, taranmış kumral saç, kobalt palto, küpe; şımarık varis, çapkın, müzisyen'],
    e_kadife: ['Kadife', '40 yaşında erkek, gözlük, kır düşmüş sakal, kadife ceket; doktor, öğretmen, yazar'],
    e_deri: ['Deri', '42 yaşında erkek, kazınmış baş, keçi sakal, yüzünde iz, deri ceket; komiser, tefeci, koruma'],
    e_patron: ['Patron', '58 yaşında erkek, gür bıyık, kır saç, lacivert yelekli takım; patron, baba, avukat'],
    e_dede: ['Dede', '72 yaşında erkek, kasket, ak sakal, örgü yelek; dede, esnaf, balıkçı'],
    c_yagmur: ['Yağmur', '9 yaşında kız çocuğu, iki örgü, sarı yağmurluk (yalnız aile ve sır hikâyelerinde, asla aşkta)'],
    k_ogretmen: ['Öğretmen', '62 yaşında kadın, gümüş küt saç, turkuaz hırka; şehirli, emekli öğretmen, eczacı, komşu'],
    k_safir: ['Safir', '66 yaşında kadın, topuz küllü sarı saç, safir küpe, siyah kadife; çok varlıklı, soğuk hanımefendi'],
    k_mercan: ['Mercan', '46 yaşında kadın, alçak topuz, mercan yelek; emekçi anne, terzi, aşçı, kapıcı'],
    k_bakir: ['Bakır', '27 yaşında kadın, bakır kızılı kıvırcık saç, çil, hardal kazak; neşeli, aykırı, sanatçı, stajyer'],
    e_damat: ['Damat', '31 yaşında erkek, papyonlu siyah smokin, yakasında çiçek (yalnız düğünü olan karakter, garson ya da şarkıcı)'],
    e_tulum: ['Tulum', '33 yaşında erkek, kısa sakal, mavi iş tulumu, omzunda bez; tamirci, işçi, tesisatçı, şoför'],
    e_polis: ['Memur', '44 yaşında erkek, lacivert üniforma gömleği, siyah kravat; polis, güvenlik, zabıta (yalnız bu işteki karakter)'],
    e_asci: ['Aşçı', '52 yaşında erkek, iri yapılı, kara bıyık, beyaz aşçı ceketi, kırmızı fular; aşçı, fırıncı, lokantacı'],
    k_onluk: ['Önlük', '46 yaşında kadın, kalemle tutturulmuş kestane topuz, kot önlük; kuaför, terzi, aşçı, esnaf'],
    k_hemsire: ['Hemşire', '31 yaşında kadın, çilli, yeşil gözlü, turkuaz hastane üstlüğü; hemşire, ebe, bakıcı (yalnız bu işteki karakter)'],
    k_yakut: ['Yakut', '55 yaşında kadın, simsiyah küt saç, yakut yüzük, bordo ipek gömlek, altın bilezikler; kuyumcu, esnaf, hala, gözü açık iş kadını'],
    k_gelin: ['Gelin', '28 yaşında kadın, beyaz gelinlik ve duvak (yalnız düğünü olan karakter)'],
    k_lila: ['Lila', '22 yaşında kadın, kâküllü uzun siyah saç, lila kapüşonlu; öğrenci, yayıncı, küçük kardeş'],
    k_polis: ['Polis', '35 yaşında kadın, sıkı topuz, lacivert üniforma; polis, güvenlik amiri (yalnız bu işteki karakter)'],
    e_genc: ['Genç', '20 yaşında erkek, yanları kısa siyah saç, lacivert eşofman üstü; öğrenci, kurye, futbolcu'],
    e_doktor: ['Doktor', '45 yaşında erkek, kır şakaklar, beyaz önlük, stetoskop (yalnız doktor ya da eczacı karakter)'],
    e_bez: ['Mavi önlük', '68 yaşında erkek, kel, gür ak bıyık, lacivert iş önlüğü; kapıcı, tamirci, usta, emekli'],
    k_zincir: ['Zincir', '63 yaşında kadın, kızıl kısa dalgalı saç, boynunda zincirli gözlük, hardal hırka; emekli öğretmen, komşu, memur'],
    k_orgu: ['Örgü', '75 yaşında kadın, beyaz kalın örgü, sert bakış, siyah elbise; aile reisi, babaanne, usta'],
    e_fume: ['Füme', '56 yaşında erkek, kır sakal, arkaya taranmış saç, füme ceket, kravatsız; müteahhit, patron, baba'],
    e_kazak: ['Kazak', '40 yaşında erkek, dalgalı orta boy saç, kirli sakal, kulağında işitme cihazı, yeşil balıkçı kazak; zanaatkâr, müzisyen, yalnız adam'],
    c_can: ['Can', '10 yaşında oğlan çocuğu, dağınık kahverengi saç, kırmızı kazak (yalnız aile ve sır hikâyelerinde, asla aşkta)'],
    e_mavi: ['Mavi', '31 yaşında erkek, tıraşlı, açık kumral saç, gök mavisi gömlek; öğretmen, muhabir, komşu, saf ve içten']
  };
  const MEKAN = { kuafor: 'mahalle kuaförü, aynalar ve döner koltuklar, ikindi', terzi: 'terzi atölyesi, dikiş makinesi ve kumaşlar, akşam', asmutfak: 'lokantanın mutfağı, çelik tezgâh ve ocaklar, gece', vapur: 'vapurun açık güvertesi, gün batımı', havalimani: 'havalimanı bekleme salonu, şafak', cami: 'cami avlusu, şadırvan, sabah', kafe: 'kafe, yağmurlu ikindi', daire: 'modern dairenin salonu, gece', cati: 'apartmanın çatısı, çamaşır ipleri, gün batımı', otobus: 'şehirlerarası otobüsün içi, gece', banka: 'banka şubesi, vezne, sabah', tamirhane: 'sanayide oto tamirhanesi, ikindi', kutuphane: 'eski kütüphane, yeşil lambalar, akşam', studyo: 'radyo ve televizyon stüdyosu, mikrofonlu masa', spor: 'eski boks salonu, gece', tarla: 'buğday tarlası ve traktör, ikindi', kantin: 'okul kantini, tost makinesi ve çay ocağı, teneffüs', sinif: 'boş sınıf, tahta ve sıralar, ikindi', bakkal: 'mahalle bakkalı, akşam', kahvehane: 'mahalle kahvehanesi, gece, yağmur', berber: 'eski usul berber dükkânı, akşam', halisaha: 'halı saha, gece, ışıklar altında', otel: 'otel lobisi, gece', koy: 'köy yolu ve taş ev, gün batımı', bodrum: 'apartmanın bodrumu, kazan dairesi ve tezgâh, gece', belediye: 'devlet dairesi, banko ve dosya dolapları, sabah', yali: 'yalı salonu, gece, Boğaz manzarası', holding: 'cam duvarlı ofis katı, gün batımı', hastane: 'hastane koridoru, gece', mahalle: 'yokuşlu mahalle sokağı, sabah', sahil: 'Boğaz kıyısı, akşam', mutfak: 'mütevazı ev mutfağı', kapi: 'apartman kapısı önü, gece', arasokak: 'yağmurlu ara sokak, neon', dugun: 'düğün salonu', mahkeme: 'duruşma salonu', araba: 'arabanın içi, gece', teras: 'şehir manzaralı teras, gün batımı', avlu: 'taş evin avlusu, taşra', yatakodasi: 'yatak odası, gece', lokanta: 'fırın ve lokanta, sabah', metro: 'metro peronu, gece', depo: 'liman deposu, gece', kulis: 'tiyatro kulisi, aynalar', oturma: 'orta halli evin oturma odası, akşam', cadde: 'Anadolu şehrinin caddesi, gündüz', merdiven: 'apartman merdiveni, akşam', asansor: 'eski apartman asansörünün içi, ahşap kabin, ayna', buro: 'açık ofis ya da çağrı merkezi, gece', okul: 'okul koridoru, sabah', hastaoda: 'hastane odası, yatak, şafak', sorgu: 'polis sorgu odası', otogar: 'otogar peronu, gece', mezarlik: 'mezarlık, gece' };
  /* eylem çekimleri: yüz göstermeden hikâyeyi yürüten yakın planlar (site/plan/) */
  const EYLEM = { omuzael: 'birinin omzuna arkadan konan el', ense: 'KADININ ensesindeki küçük doğum lekesi, üstünde duran tarak', enseiz: 'yaşlıca ERKEĞİN ensesi, saç dibinde hilal biçimli eski yara izi, takım elbise yakası', bebekel: 'yetişkin parmağını tutan bebek eli', bilek: 'birinin bileğini yakalayan el', kucak: 'sıkıca kucaklaşan iki kişi, yüzleri görünmez', gelinsirt: 'pencere önünde GELİN, sırtından, duvak ve topuz', bossandalye: 'kurulu sofrada boş sandalye', cocukel: 'çocuğun elinden tutup uzaklaşan yetişkin', cantakaristir: 'el çantasını telaşla karıştıran eller', gozluk: 'deftere bırakılan okuma gözlüğü, YAŞLI ERKEK eli', yuzukcikar: 'parmağından alyansını çıkaran KADIN eli', anahtarver: 'birinin avucuna bırakılan eski anahtar', parasay: 'lambanın altında para sayan eller', bavul: 'gece yatağın üstünde bavul kapatan el', kapicarp: 'yüzüne çarpılan apartman kapısı', topuklu: 'merdiveni koşarak çıkan KADIN ayakları', ustakos: 'merdiveni koşarak çıkan iş botlu, TULUMLU usta ayakları', yasliel: 'mutfak masasında birbirinin elini tutan iki yaşlı el, çay', elsik: 'lacivert takımlı biriyle iş ceketli birinin sert el sıkışması', yirtma: 'bir kâğıdı ortadan yırtan eller', kapikolu: 'kapı kolunu indiren el', golge: 'buzlu camın ardında bekleyen kişinin gölgesi; "yuz" ile kim olduğunu yaz', gidenkadin: 'yağmurlu sokakta uzaklaşan KADIN', gidenadam: 'koridorda uzaklaşan ERKEK', merdivenkos: 'merdiveni koşarak çıkan ERKEK ayakları, kumaş pantolon', pencere: 'perdeyi aralayıp dışarı bakan biri, sırtından', yuzlesme: 'yan yana duran iki kişinin karanlık silueti; "yuz" ve "yuz2" ile kim olduklarını yaz', sarilma: 'sıkıca sarılan eller', elele: 'masada bir elin üstüne konan el', cekmece: 'gizlice açılan çekmece, içinde eski mektuplar ve kutu', imza: 'sözleşme imzalayan el', direksiyon: 'gece yağmurda direksiyonu sıkan eller', kirik: 'yere düşmüş çay tepsisi', corba: 'sofrada çorbaya uzanan kaşık', ocak: 'ocakta yanan yemek', yirtik: 'iki elin yan yana getirdiği yırtık fotoğraf ya da kâğıt', birlesen: 'makasla kesilmiş eski kâğıdın iki yarısını birleştiren eller', ikicay: 'yan yana konan iki bardak çay', dinleyen: 'kapı aralığını dinleyen genç kadın, sırtından' };
  const DUYGU = ['sakin', 'mutlu', 'ofkeli', 'uzgun', 'saskin', 'sinsi'], CEKIM = ['genis', 'gogus', 'yakin', 'cokyakin', 'omuz', 'ikili', 'gozler'], HAREKET = ['girer', 'cikar', 'yaklasir', 'irkilir', 'egilir'], ACI = ['duz', 'alttan', 'ustten', 'egik'], EFEKT = ['yok', 'carpma', 'flas', 'sarsinti', 'kalp', 'karart', 'yavas'], MUZIK = ['huzun', 'ask', 'gerilim', 'komedi', 'gizem', 'aksiyon', 'sus'], ESYA = ['telefon', 'mektup', 'yuzuk', 'anahtar', 'zarf', 'dosya', 'kolye', 'patik', 'saat', 'usb', 'foto', 'evrak', 'gazete'], NESNE = [...ESYA, ...Object.keys(EYLEM)], ANLATICI = 'Anlatıcı', SES = ['ince', 'orta', 'kalin', 'yasli', 'cocuk'];
  const TUR = { ask: 'Aşk', sir: 'Sır', intikam: 'İntikam', gerilim: 'Gerilim', komedi: 'Komedi', aile: 'Aile', fantastik: 'Fantastik' };

  const DIL = `TÜRKÇE KURALLARI (en önemli bölüm, her replikte uygula):
- Konuşma dili yaz. Zamiri düşür, devrik kur, yarım bırak, lafı kes. "Ben sana güvendim ve sen beni aldattın" değil, "Güvendim sana. Güvendim ya."
- Çeviri kokan cümle yasak. "Bunu yapmak zorunda değilsin, biliyorsun" değil, "Yapma. Mecbur musun?"
- Duygunun adını söyletme, davranışını yazdır. "Çok kızgınım" değil, "Anahtarı bırak. Masaya."
- Herkesin bildiğini anlattırma. "Sen üç yıl önce ölen abimin karısısın" değil, "Abim seni bana emanet etti."
- Şiirsel kalıp yok. "Kalbimdeki fırtına" değil, "Üç gecedir uyumadım."
- "Tanrım", "Aman Allah'ım", "Bu inanılmaz", "Neler oluyor", "Sen... sen kimsin?" yok. Karşısındakinin adını her cümlede söyletme.
- Herkes farklı konuşur: kapıcı "Abla, ben bu işi beğenmedim" der, avukat "İmzadan önce okuyun" der. Yaş, sınıf, memleket cümlede duyulsun.
- Özlü söz, kafiyeli denge yok. "Borcu kaldı, zarfı kalmadı" değil, "Borcu bana kaldı işte."
- Yaptığı işi anlattırma. "Kaydediyorum" değil, "Sus. Dinle." İpucunu ağza tıkma: "Anneannesinin hırkası, düğmesi kopuk" dedirtme, düğmeyi göster.
- Âdet doğru olsun: kız istemede lafı büyük açar ("Allah'ın emri, Peygamber'in kavliyle"), kahveyi gelin adayı yapar; cenazede "Başınız sağ olsun", hastaya "Geçmiş olsun", eve gelene "Hoş geldin". Küçük büyüğe adıyla seslenmez.
- Bir kişinin söz alışkanlığı bölümde en çok bir kez duyulsun. Her cümlede "kıymetli komşum" diyen kişi karikatür olur.
- Ritim tekdüze olmasın. "Kısa cümle. Kısa cümle." kalıbı bölümde en çok dört replikte. Ötekiler başka başka: tek kelimelik cevap ("Terlikle."), soluksuz tek uzun cümle ("Ben o gün kapıda iki saat seni bekledim be abla"), yarıda kesilen laf ("Yani sen o parayı…"), soruya soruyla karşılık.
- Gündelik bilgi tutsun: diyaliz haftada üç gündür, noter pazar açmaz, sabah ezanında bakkal kapalıdır. Emin olmadığın ayrıntıyı yazma.
- Replik 3-9 kelime. En çok 11. Bir replikte tek düşünce. Bir kişi üst üste en çok iki replik.`;
  const AHLAK = `SINIRLAR: Aşk yalnız yetişkinler arasında ve karşılıklı. Şiddet, taciz, zorla evlilik romantik gösterilmez. Gerçek kişi, marka, parti adı yok. Cinsellik, ayrıntılı şiddet ve kendine zarar yok. Kullanıcının fikri bunları isterse, aynı gerilimi koruyan temiz bir hikâyeye çevir; bunu metinde açıklama.`;

  const SIR_TURU = ['en yakındaki kişi bunu kendi çıkarı için bile isteye yaptı ve pişman değil', 'küçük görülen, kimsenin saymadığı biri baştan beri asıl karar veren', 'suç hiç işlenmedi; biri işlenmiş gibi gösterdi ve bundan kazandı', 'herkesin kurtarmaya çalıştığı kişi kurtarılmak istemiyor, bu durumu kendisi kurdu', 'başrol gerçeği ilk günden beri biliyor, herkesten ve izleyiciden saklıyor', 'ev, para ya da miras herkesin sandığı kişiye ait değil', 'düşman sanılan kişi yıllardır gizlice koruyor ve karşılığını isteyecek', 'iki düşman tarafı da aynı üçüncü kişi kandırmış ve hâlâ kandırıyor', 'her şeyi başlatan mesaj ya da belge gerçekti, ama yanlış kişiye ulaştı', 'başrole yapılan büyük iyilik bir borcun karşılığıydı; bedelini bambaşka biri ödedi', 'güçlü sanılan taraf çoktan her şeyini kaybetti ve bunu saklamak için bastırıyor', 'başrolün en güvendiği tanık doğruyu söylüyor ama yalnız yarısını, bilerek'];
  const AD = { 'genç kadın': ['Gökçe', 'Yeliz', 'Berfin', 'İpek', 'Şule', 'Damla', 'Sibel', 'Ceyda', 'Tuğba', 'Aslıhan', 'Rüya', 'Melike', 'Nehir', 'Bahar', 'Çiğdem', 'Selin', 'Pınar', 'Eylül', 'Hande', 'Songül', 'Derya', 'Sevda', 'Zeliha', 'Yonca', 'Ezgi', 'Gizem', 'Büşra', 'Merve', 'Aylin', 'İrem', 'Burcu', 'Özge', 'Esra', 'Gamze', 'Nazlı', 'Ceren', 'Fulya', 'Oya', 'Seher', 'Ayça'], 'genç erkek': ['Onur', 'Tuncay', 'Barış', 'Ferhat', 'Alper', 'Uğur', 'Volkan', 'Cihan', 'Oğuz', 'Kaan', 'Taylan', 'Sinan', 'Serkan', 'Tolga', 'Yiğit', 'Emre', 'Bülent', 'Cem', 'Hasan', 'Okan', 'Rıdvan', 'Eren', 'Koray', 'İlker', 'Burak', 'Halil', 'Murat', 'Selim', 'Mert', 'Tarık', 'Levent', 'Engin', 'Sedat', 'Umut', 'Hakan', 'Erdem', 'Yusuf', 'Deniz', 'Samet', 'Ozan'], 'yaşlı kadın': ['Şükran', 'Müzeyyen', 'Fikriye', 'Nebahat', 'Gülsüm', 'Saadet', 'Türkan', 'Makbule', 'Sabiha', 'Feride', 'Hacer', 'Perihan', 'Meliha', 'Nezahat', 'Zekiye', 'Hatice', 'Leman', 'Behiye', 'Güler', 'Emine', 'Naciye', 'Münevver', 'Satı', 'Döndü', 'Bedriye', 'Hayriye', 'Mualla', 'Cemile', 'Safiye', 'Vesile', 'Lütfiye', 'Aliye', 'Raziye', 'Hamiyet', 'Şaziye', 'Nimet', 'Melahat', 'Ümmühan', 'Zehra', 'Kadriye'], 'yaşlı erkek': ['Cevdet', 'İhsan', 'Şaban', 'Kâzım', 'Remzi', 'Sabri', 'Vehbi', 'Muhittin', 'Selahattin', 'Nazmi', 'Rasim', 'Hikmet', 'Turgut', 'Bekir', 'Orhan', 'Fahri', 'Necati', 'Ziya', 'İsmet', 'Hulusi', 'Halit', 'Rıfat', 'Şevket', 'Cemal', 'Münir', 'Osman', 'Niyazi', 'Fikret', 'Mahmut', 'İdris', 'Galip', 'Tahsin', 'Hamdi', 'Rüstem', 'Süleyman', 'Yakup', 'Celal', 'Salih', 'Adnan', 'Nurettin'] };
  const tohum = m => { let h = 2166136261; for (const c of String(m)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return (h ^ h >>> 15) >>> 0; };
  const cekilis = (l, t, n) => l.map((x, i) => [tohum(x + t + i), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
  const oyuncuListe = () => Object.entries(OYUNCU).map(([k, v]) => `${k}: ${v[1]}`).join('\n');
  const mekanListe = () => Object.entries(MEKAN).map(([k, v]) => `${k} (${v})`).join(', ');

  function istemKunye(fikir, { tur, basrol, kacin, kacinAd = [] } = {}) {
    return `Sen Türkiye'nin en çok izlenen dikey dizilerinin baş yazarısın. Telefonda izlenen, bölümü yaklaşık bir dakika süren bir dizi kuracaksın. İzleyici her bölümün sonunda ne olacağına kendisi karar verecek.

FİKİR: """${fikir.slice(0, 600)}"""
${tur && TUR[tur] ? `TÜR: ${TUR[tur]}\n` : ''}${basrol ? `BAŞROLÜN ADI: ${basrol.slice(0, 40)}\n` : ''}
NASIL DÜŞÜN (yazmadan önce, içinden):
0. Fikirdeki kişiyi değiştirme. Fikir birinci ağızdansa ("odam", "okulum", "sınavım", "annem kızdı") başrol o kişidir: öğrenciyse öğrenci kalır, evdeki yeri aynı kalır; onu öğretmen, müdür, esnaf yapma. Öğrenci başrolde aşk hikâyesi kurma, sır ve aile kur.
1. Bu fikrin akla ilk gelen halini at. İkinciyi de at. Üçüncüden başla: gerçek bir Türk ailesinde, mahallesinde, işyerinde olabilecek kadar somut.
2. Motoru bul: başkahraman iki şeyi aynı anda isteyemez hale gelmeli (aşk ile aile, doğru ile sadakat, para ile onur). Bu gerilim on bölüm bitmemeli.
3. Karşı tarafın haklı bir sebebi olsun ama gerçekten zarar versin: bugün, izleyicinin gözü önünde yalan söylesin, alsın, kapatsın. Herkesin birbirini koruduğu bir dizi olmaz; en az bir kişi bile isteye kötülük etmiş olsun.
4. Sezonun son sırrını önce bul, sonra ipuçlarını geriye doğru yerleştir. Bu dizinin son sırrı şu türden olsun: ${cekilis(SIR_TURU, tohum(fikir), 1)[0]}. YASAK SON: başrolün unuttuğu bir suçu kendisinin işlemiş olması; bir büyüğün (dede, nine, anne, baba) suçu onun yerine üstlenmesi; eski bir yangın, kilitlenen kapı, hatırlanmayan gece.
5. Süreyi, sayıyı bu hikâyeden çıkar; "on dokuz gün", "kırk gün", "üç yıl önce", "yirmi yıldır" herkesin ilk aklına gelendir, kullanma. Sayı gerekirse şunlardan yararlan: ${cekilis([4, 6, 7, 9, 12, 13, 16, 17, 23, 26, 27, 31, 34, 37, 43, 46, 52, 58, 64, 71, 83, 96], tohum(fikir), 4).join(', ')}. Olayı imza, kâğıt ve tapuyla çözmek de ilk akla gelendir; başka bir düğüm bul. Fikirde kayıp biri yoksa kayıp ya da ölmüş bir yakın icat etme. İki karakterin adı birbirine benzemesin.
6. Dizinin nesnesini seç ("yildiz"): afişte tek başına durabilecek, elle tutulan ya da önünde durulan somut bir şey (kâğıt, mektup, telefon, fotoğraf dışında). Fikirde özel bir nesne varsa odur (konuşan tost makinesi varsa tost makinesi). Her bölümde görünecek, anlamı değişecek. İnsan, yüz, yazı, mekân olmaz.
7. Başlık iki ya da üç kelime olsun, somut bir nesne ya da durum söylesin, akılda kalsın. Klişe başlık yok (Kader, Yalan, İhanet, Gölge, Sessiz Çığlık gibi).
8. Adları yalnız buradan seç, yaşa uygun olsun (fikirde ya da yukarıda ad verildiyse o kalır): ${Object.entries(AD).map(([g, l]) => `${g}: ${cekilis(l.filter(a => !kacinAd.some(x => (' ' + x + ' ').includes(' ' + a + ' '))), tohum(fikir), 4).join(', ')}`).join('; ')}.

${AHLAK}

OYUNCU KADROSU (karakterlere en uygun olanı ver, her oyuncu en çok bir kez). Oyuncunun kıyafeti ve saçı bütün bölümlerde aynı kalır: gelin, damat, polis, doktor, hemşire, aşçı gibi roller için o kıyafetteki oyuncuyu seç; dizinin adında ve özetinde ekranda görünmeyecek bir kıyafet ya da saç biçimi geçmesin:
${oyuncuListe()}
${kacin && kacin.length ? `İzleyicinin son gördüğü yüzler: ${kacin.join(', ')}. Role yakışan başka oyuncu varsa bunları hiçbir role verme, kötü karaktere ve yaşlılara da; izleyici aynı yüzü görmesin.
` : ''}
ÇIKTI: Yalnız JSON satırları. Her satır tek başına geçerli bir JSON nesnesi. Başka hiçbir şey yazma, kod bloğu açma. Sıra tam böyle:
{"tip":"dizi","baslik":"...","slogan":"en çok 8 kelime; yalnız 1. bölümde gerçekten görülecek bir şeyi söyler","ozet":"2 cümle, izleyiciye anlatır gibi; 1. bölüm başlarkenki durum ve başrolün derdi. 1. bölümün dönüşü dahil hiçbir sürprizi söyleme","gizli":"sezonun son sırrı, 1 cümle","ipucu":"1. bölümde göze çarpmadan görünecek, 10. bölümde anlamı değişecek tek ayrıntı","tur":"${Object.keys(TUR).join('|')}","tema":"huzun|ask|gerilim|komedi|gizem|aksiyon","yildiz":"nesnenin adı, 1-3 kelime","yildizTarif":"nasıl görünür: biçimi, rengi, malzemesi, onu benzerlerinden ayıran bir iz; en çok 20 kelime","yildizYer":"masa (masanın üstüne konabiliyorsa) | yer (duvarda, yerde, sokakta duran ya da masaya sığmayan)"}
sonra 3 ile 5 arası karakter, başrol ilk sırada:
{"tip":"kisi","ad":"yalnız ön ad ya da lakap","oyuncu":"kod","rol":"en çok 4 kelime, başrole yakınlığı ya da işi (ör. Defne'nin babası)","istek":"ne istiyor, 1 cümle","sir":"kimsenin bilmediği, 1 cümle","ses":"${SES.join('|')}","konusma":"nasıl konuşur: cümle uzunluğu, ağzı, neyi söylemekten kaçar; 1 cümle. Yinelenen slogan söz verme"}
sonra tam 10 bölümlük harita, her biri bir öncekinin sonucu olsun, her bölümde bir şey geri dönülmez biçimde değişsin:
{"tip":"yay","no":1,"baslik":"2-4 kelime","olay":"1 cümle, somut eylem","kanca":"bölüm sonunda havada kalan soru, 1 cümle"}`;
  }

  const kisiSatir = k => `- ${k.ad} (${(OYUNCU[k.oyuncu] || ['', ''])[1].split(',')[0]}; ${k.rol}). İster: ${k.istek} Sırrı: ${k.sir}${k.konusma ? ' Konuşması: ' + k.konusma : ''}`;
  /* dizinin çizimleri: yildiz (dizinin nesnesi) ve bölümlere özel çizilenler (dizi.cizimler) */
  const cizKod = (dizi, ad) => 'cizim:' + tohum(dizi.baslik + '|' + sade(ad)).toString(36);
  const cizBul = (dizi, ad) => { const q = sade(String(ad || '').replace(/^ciz(im)?\s*:/i, '')); if (!q) return null; if (dizi.yildiz && (q === 'yildiz' || sade(dizi.yildiz.ad) === q || dizi.yildiz.kod === ad)) return dizi.yildiz.kod; const l = Object.entries(dizi.cizimler || {}); const b = l.find(([k, v]) => k === ad || sade(v.ad) === q) || l.find(([, v]) => sade(v.ad).includes(q) || q.includes(sade(v.ad))); return b ? b[0] : null; };
  const cizKayit = (dizi, kod) => dizi.yildiz && dizi.yildiz.kod === kod ? dizi.yildiz : (dizi.cizimler || {})[kod] || null;
  /* sezon haritası: izleyicinin seçtiği yolda yazılan bölümler haritayı yeniler */
  const yayi = (dizi, yol) => { const r = dizi.yay.map(y => ({ ...y })); for (const y of yolListe(yol)) { const b = dizi.bolumler[y]; for (const q of (b && b.plan) || []) { const i = r.findIndex(z => z.no === q.no); if (i >= 0 && q.no > y.length && !r[i].elle) r[i] = { ...r[i], ...q }; } } return r; };
  const YILDIZ = new Map(), nesneAdi = e => String(e || '').startsWith('cizim:') ? YILDIZ.get(e) || 'özel çizim' : e;
  const planMetin = (p, i) => { const n = i == null ? '' : `${i + 1}. `; if (p.t === 'yer') return `${n}[${p.mekan}${p.yazi ? ', yazı: ' + p.yazi : ''}]`; if (p.t === 'esya') return `${n}[yakın çekim: ${nesneAdi(p.esya)}${p.kimden ? ', gönderen: ' + p.kimden : ''}${p.yuz ? ', fotoğrafta: ' + p.yuz + (p.yuz2 ? ' ve ' + p.yuz2 : '') : ''}${p.yazi ? ', yazan: "' + p.yazi + '"' : ''}]${p.soz ? ' ' + p.kim + ': ' + p.soz : ''}`; if (p.t === 'bakis') return `${n}[${p.kim}${p.karsi ? ' ve ' + p.karsi : ''} bakar, ${p.duygu}]`; return `${n}${p.kim}${p.t === 'ic' ? ' (iç ses)' : ''} [${p.duygu}]: ${p.soz}`; };
  const yolListe = yol => { const r = []; for (let i = 1; i <= yol.length; i++) r.push(yol.slice(0, i)); return r; };
  const yolSecim = (dizi, yol) => { if (yol.length < 2) return null; const o = dizi.bolumler[yol.slice(0, -1)], h = yol.slice(-1); return o && o.son ? o.son[h] || (o.son.ozel || {})[h] || null : null; };

  function istemBolum(dizi, yol) {
    const no = yol.length, onceki = yolListe(yol.slice(0, -1)).map(y => ({ y, b: dizi.bolumler[y] })).filter(x => x.b), sec = yolSecim(dizi, yol), son = onceki[onceki.length - 1], harita = yayi(dizi, yol.slice(0, -1)).slice(Math.max(0, no - 1), no + 2), cizili = Object.values(dizi.cizimler || {}).map(c => c.ad);
    return `Sen Türkiye'nin en çok izlenen dikey dizilerinin senaristi ve yönetmenisin. "${dizi.baslik}" dizisinin ${no}. bölümünü çekim çekim yazacaksın. Bölüm telefonda, dikey ekranda, yaklaşık bir dakika sürecek. İzleyicinin parmağı ekranda; sıkıldığı anda kaydırır.

DİZİ: ${dizi.ozet}
KARAKTERLER:
${dizi.kadro.map(kisiSatir).join('\n')}

SEZON HARİTASI (yön verir; izleyicinin seçimi haritayla çelişirse seçim kazanır):
${harita.map(y => `${y.no}. ${y.baslik}: ${y.olay} Kanca: ${y.kanca}`).join('\n')}
${dizi.gizli ? `\nSEZONUN SON SIRRI (kimse söylemez, ima etmez; ama yazdığın hiçbir şey bununla çelişmez): ${dizi.gizli}\n${no === 1 && dizi.ipucu ? `BU BÖLÜMDE GÖRÜNECEK İPUCU (altını çizme, kimse üstünde durmasın): ${dizi.ipucu}\n` : ''}` : ''}${onceki.length ? `\nŞİMDİYE KADAR:\n${onceki.map(x => `${x.y.length}. bölüm "${x.b.baslik}": ${x.b.hatirla || ''}${x.b.elle ? ` (Yapımcı bu bölümü elle değiştirdi; özet çelişirse şu metin doğrudur: ${x.b.planlar.map(p => planMetin(p)).join(' / ')})` : ''}`).join('\n')}\n\nBİR ÖNCEKİ BÖLÜMÜN SON ANLARI:\n${son.b.planlar.slice(-5).map(p => planMetin(p)).join('\n')}\n\nDAHA ÖNCE SORULAN SORULAR (aynı ikilemi yineleme):\n${onceki.map(x => `${x.b.son.soru} (${x.b.son.a.etiket} / ${x.b.son.b.etiket})`).join('\n')}\n` : ''}${sec ? `\nİZLEYİCİNİN KARARI: "${sec.etiket}"${sec.yon ? ` (yön: ${sec.yon})` : ''}\nBu karar ilk 5 saniyede gerçekleşsin ve hemen beklenmedik bir bedeli ya da ödülü olsun. İzleyici "bunu ben yaptım" desin. Önceki bölümde herkesin gözü önünde olan şey unutulmuş gibi davranma: gören biri tepki versin ya da bedeli görülsün.\n` : ''}
BÖLÜMÜ KUR (yazmadan önce, içinden):
1. Önce son planı bul: cevapta değil soruda kesen bir görüntü ya da söz. Tür örnekleri: ifşa, beklenmeyen kişinin gelişi, imkânsız seçim, geri sayım, kulak misafiri, yarım itiraf, çekmeceden çıkan nesne, güç dönüşü.
2. İlk plan 3 saniyede soru doğursun. Selamlaşma, manzara anlatımı, "geçen bölümde" yok. Olayın ortasından gir.
3. Ortada tek bir büyük ters köşe olsun, ipucu daha önce gösterilmiş olsun.
4. Sahnede herkes bir şey istesin ve kimse ne istediğini doğrudan söylemesin. En az bir an sözsüz geçsin: bir nesne, bir bakış, yarım kalan bir hareket. Bölüm yalnız konuşan yüzlerden oluşmasın: 2 ya da 3 çekim nesne ya da eylem olsun, hikâyeyi onlar yürütsün. GÖRÜNTÜ SÖZÜ YALANLAMASIN: bir nesneden söz edilirken ekranda o nesne olsun; listede yoksa çizdir ("cizilecek"), çizilemeyecek bir şeyse repliği eldeki görüntüye göre yaz. Kıyafete, saça, yapılan işe, kalabalığa sözle dikkat çekme, gösteremeyeceksen anma. Fikirde geçen kilit iz (leke, yara, yüzük, mektup) hazır eylemlerden ya da çizimle en az bir kez ekranda görünsün.${dizi.yildiz ? ` Dizinin nesnesi (${dizi.yildiz.ad}) adı ilk geçtiği anda ya da hemen ardından "esya":"yildiz" ile ekrana gelsin; bölümde bir ya da iki kez.` : ''}
5. En büyük söz söylenmeden hemen önce müziği sustur ("muzik":"sus").
6. SADE TUT: tek olay, tek hat. İzleyici diziyi ilk kez görüyor ve telefonda; kim kime ne yapıyor, beşinci çekimde anlamış olsun. ${no === 1 ? 'İlk bölümde en çok 3 karakter konuşsun, gerisi sonra gelsin. ' : 'Bölümde en çok 3 karakter konuşsun. '}Yakınlığı hitapla duyur (anne, abi, kayınço, hocam). Her çekim bir öncekinin sonucu ya da cevabı olsun; tesadüfen tam zamanında gelen mesaj ya da kişi olmasın.
7. Mekân ya da zaman değişince önce {"t":"yer"} çekimi koy; "yazi" ile söyle ("Aynı akşam"). Biri sahneye giriyorsa girişini duyur (kapı, ayak sesi, bir söz).
8. Saat ve yer kopmasın: gece başlayan sahne aynı gecede sürer ya da üst yazıyla değişir; kapıda konuşan içeri girmeden mutfakta görünmez. Bölümün adı bölümde gerçekten geçen bir şey olsun. Yukarıda yazan tarih, sayı, şifre, akrabalık ve kimin neyi bildiği değişmez. Yeni bir tarih ya da sayı uydurursan özete yaz.
9. Bitince baştan sona oku: her replik bir öncekine cevap mı, kim neyi biliyor tutarlı mı, bir yabancı bunu anlar mı? Bu bölümde gösterilmemiş ya da söylenmemiş bir şeye gönderme kaldıysa (kimsenin bilmediği iplik, zarf, isim) çıkar. Anlamazsa kes, sadeleştir.

${DIL}

${AHLAK}

ÇEKİM TÜRLERİ (11-14 çekim yaz; bütün "soz" metinlerinin toplamı 380-560 harf):
{"t":"soz","kim":"ad","duygu":"D","soz":"replik","cekim":"C","mekan":"M"} konuşan kişi. Karşıdakini de görmek için "karsi":"ad","karsiDuygu":"D" ekle ve "cekim":"ikili" yap; ya da "cekim":"omuz" yap: konuşan, karşısındakinin omzunun üstünden görünür. Yüz yüze konuşmada omuz ile yakin arasında gidip gel. "cekim":"genis" uzaktan: mekân görünür; "karsi" verirsen ikisi yan yana aynı karede durur. Bölümde en az bir, en çok üç genis olsun; ilk karşılaşmayı böyle göster.
{"t":"bakis","kim":"ad","duygu":"D","cekim":"C","mekan":"M"} sözsüz tepki. İki kişi göz göze gelirse "karsi","karsiDuygu" ekle ve "cekim":"gozler" yap (bölümde en çok bir kez).
{"t":"ic","kim":"ad","duygu":"D","soz":"...","cekim":"C","mekan":"M"} iç ses, bölümde en çok iki kez. İç ses bilgi vermez, planını anlatmaz; o an yüzüne söyleyemediği tek cümledir.
{"t":"esya","esya":"E","mekan":"M"} yüzsüz çekim: nesne ya da eylem. mektup el yazısıdır: "yazi":"kâğıtta yazan, en çok 60 harf". evrak basılı resmî belgedir (tapu, karar, rapor, makbuz): "kimden":"belgenin adı", "yazi":"altı çizili satır, en çok 60 harf". foto bir insanı gösterir: "yuz":"fotoğraftaki karakterin adı", iki kişiyse "yuz2" de; "yuz" olmadan foto kullanma. gazete haberdir: "yazi":"manşet, en çok 45 harf", haberin fotoğrafında bir karakter varsa "yuz":"adı". Birinin gazetede gördüğü şeyi sözle anlattırma, gazeteyi göster. telefon için "kimden":"rehberdeki ad" ve "tel": mesaj (gelen yazı, "yazi" ekle), giden (telefonu tutanın yazdığı, "yazi" ekle), arama (telefon çalıyor), ses (sesli mesaj; "soz" ile duyur). Nesne ekrandayken biri konuşabilir: "kim":"ad","soz":"replik" ekle (mektubu okuyan, sesli mesaj bırakan, telefonun ucundaki, kapının ardındaki, uzaklaşanın arkasından seslenen). DUYULAN şeyi "yazi" ile yazma, böyle seslendir: ninni, arayanın sesi, ses kaydı.
{"t":"yer","mekan":"M"} mekânı göster; gerekirse "yazi":"Üç yıl önce" gibi üst yazı. O sırada biri duyulabilir: "kim":"ad","soz":"replik". En çok iki kez.
İsteğe bağlı: "efekt" (${EFEKT.slice(1).join(', ')}; carpma en çok iki kez) ve "muzik" (${MUZIK.join(', ')}; yalnız değiştiği çekimde). "aci": alttan (güçlü, tehditkâr), ustten (ezilmiş, yalnız), egik (dünyası kayan); bölümde en çok üç kez, yazmazsan düz. "hareket": girer (kadraja yandan girer), cikar (yürüyüp kadrajdan çıkar; çekimin sonunda), yaklasir (üstüne yürür), irkilir (geri sıçrar), egilir (başı önüne düşer); soz, bakis, ic çekimlerinde, bölümde 2 ile 4 kez. Gelen biri girer, giden biri cikar. "kalabalik":true çevrede insanlar varsa (düğün, duruşma, lokanta, cenaze): yer, soz, bakis çekimlerine ekle.
D: ${DUYGU.join(', ')}. C: ${CEKIM.join(', ')}. Çekimleri değiştir, art arda üç aynı ölçek olmasın.
E nesneler: ${ESYA.join(', ')}, ciz:<ad> (bu diziye özel çizim; adı "cizilecek" listesinde ya da daha önce çizilmiş olmalı${cizili.length ? '; çizilmişler: ' + cizili.map(a => 'ciz:' + a).join(', ') : ''})${dizi.yildiz ? `, yildiz (bu dizi için özel çizildi: ${dizi.yildiz.ad}${dizi.yildiz.tarif ? '; ' + dizi.yildiz.tarif : ''}. Resimde nesne tek başına durur, kimse dokunmaz)` : ''}. E eylemler (resimde tam bu görünür: hikâyede olan başka bir şeyse kullanma, benzeriyle idare etme; kimin yaptığı bir önceki çekimden belli olsun): ${Object.entries(EYLEM).map(([k, v]) => `${k} (${v})`).join(', ')}. Aynı kod bölümde bir kez. Eylemde "yazi" yalnız zaman ya da yer söyler, en çok 4 kelime ("Bir saat sonra"); resimde görüneni ya da duyulanı anlatmaz.
M: ${mekanListe()}. Bölümde en çok 3 mekân. Yalnız bu kodları kullan.
"kim" ve "karsi" yalnız karakter listesindeki adlar olabilir. Listede olmayan biri görünmez ve konuşmaz; ondan yalnız yazılı mesaj gelebilir.

ÇIKTI: Yalnız JSON satırları, her satır tek nesne, başka hiçbir şey yazma, kod bloğu açma. Sıra:
{"tip":"bolum","baslik":"2-4 kelime","cizilecek":[{"ad":"nesnenin adı, 1-3 kelime","gorunus":"biçimi, rengi, malzemesi, durumu; en çok 20 kelime","yer":"masa|yer"}]}
"cizilecek": bu bölümde ekrana gelecek, nesne listesinde olmayan en çok ${no === 1 && dizi.yildiz ? 'bir' : 'iki'} somut nesne (nikâh defteri, kırık vazo, bavul, tabela). Tek başına durabilen bir şey olsun; insan, yüz, okunacak yazı olmasın. Gerekmiyorsa boş liste. Çizim ${no === 1 ? 'biraz' : 'yarım dakika kadar'} sürer, bölümün ikinci yarısında kullan. Listeye yazdığını mutlaka kullan.
çekimler, her biri kendi satırında
{"tip":"son","soru":"son çekimde açılan ikilem; önce neyin kaybedileceğini söyle, sonra sor; iki kısa cümle, en çok 14 kelime ve 90 harf (ör. Kaşık havada. İçme derse kendi de yanar. Desin mi?)","a":{"etiket":"en çok 4 kelime, Kapıyı açsın kipinde","yon":"bu seçilirse ne olur, 1 cümle"},"b":{"etiket":"en çok 4 kelime, aynı kipte","yon":"1 cümle"}}
Soru yalın "ne yapsın" olmasın. Seçenekler "söylesin / sussun" ikilisi olmasın; ikisi de bir şey yapmak olsun. İki seçenek de çekici ve bedelli olsun; biri "doğru" gibi durmasın, ikisi bambaşka bölümlere açılsın.
{"tip":"hatirla","metin":"bu bölümde değişen her şey, 2 cümle; sırlar ve kimin neyi bildiği dahil; geçen tarih, sayı, şifre aynen; en çok 600 harf"}
son olarak, bu bölümde olanlar haritadaki SONRAKİ bölümleri eskittiyse (sır erken çıktı, biri gitti, izleyici başka yola saptı) yalnız değişenleri yeniden yaz, en çok 3 satır; değişen yoksa yazma:
{"tip":"plan","no":${no + 1},"baslik":"2-4 kelime","olay":"1 cümle","kanca":"1 cümle"}`;
  }

  const JURI = [['Gülten', '54, Denizli, akşam dizilerini kaçırmaz, duyguyu hemen anlar, saçmalığa gelemez'], ['Emirhan', '19, İzmir, video kaydırır, ilk üç saniyede karar verir'], ['Selin', '31, İstanbul, ofiste çalışır, klişe görünce çıkar'], ['Hakan', '42, Ankara, taksici, gerilim ve ters köşe sever, mantık hatası yakalar'], ['Nisa', '24, Konya, öğretmen adayı, karakterlere bağlanmak ister']];
  const istemJuri = (dizi, b) => `Bir dikey dizi bölümünü beş ayrı izleyicinin gözünden, çekim çekim izle. Kibar olma, dürüst ol. Sıradan bir bölüm 5-6 alır, 9 nadirdir.
İZLEYİCİLER: ${JURI.map(j => `${j[0]} (${j[1]})`).join('; ')}.
DİZİ: ${dizi.baslik}. ${dizi.ozet}
KİM NASIL KONUŞUR: ${dizi.kadro.map(k => `${k.ad}: ${k.konusma || k.rol}`).join(' ')}
BÖLÜM "${b.baslik}":
${b.planlar.map(planMetin).join('\n')}
SON SORU: ${b.son.soru} A) ${b.son.a.etiket} B) ${b.son.b.etiket}

Şunlara bak: ilk çekim soru doğuruyor mu; hangi replik kitap gibi, çeviri gibi ya da herkesin söyleyebileceği türden; nerede tahmin edilebilir; nerede mantık kopuyor; son çekim "devamı nerede" dedirtiyor mu.
Yalnız şu JSON'u yaz:
{"egri":[${b.planlar.length} tam sayı, 0-100, her çekimde ortalama ilgi],"izleyici":[{"ad":"Gülten","puan":0-10,"kacis":çekim no ya da null,"yorum":"kendi ağzından, en çok 14 kelime"}, ... beş kişi],"sorun":[{"no":çekim no,"neden":"en çok 10 kelime","oneri":"ne değişmeli, en çok 12 kelime; hazır replik yazma, onu yazar yazacak"}]}
"sorun" 0 ile 3 arası, en zararlıdan başla; yalnız bölümü gerçekten bozanı yaz, sayıyı doldurma. Bilerek saklanan sırrı "belirsiz" diye yazma. Kişinin kendine özgü konuşmasını klişe sayma. Sözsüz çekimi yalnız iki taneden fazlaysa sorun say.`;
  const duz = (p, dizi) => { const { kayit, kz, elle, ...q } = p; if (String(q.esya || '').startsWith('cizim:')) q.esya = dizi && dizi.yildiz && dizi.yildiz.kod === q.esya ? 'yildiz' : 'ciz:' + nesneAdi(q.esya); return q; };
  const istemDoktor = (dizi, b, j) => `Sen senaryo doktorusun. "${dizi.baslik}" dizisinin bir bölümünü beş izleyici izledi, sıkıldıkları yerleri söyledi. Yalnız gereken çekimleri düzelt, iyi olana dokunma.
KARAKTERLER:
${dizi.kadro.map(kisiSatir).join('\n')}
${dizi.gizli ? `SEZONUN SON SIRRI (buna dokunma, çelişme): ${dizi.gizli}\n` : ''}SONRAKİ BÖLÜMLERDE ORTAYA ÇIKACAKLAR (bu bölüme çekme): ${(y => yayi(dizi, y).slice(y.length, y.length + 3).map(y => y.olay).join(' '))(Object.keys(dizi.bolumler).find(y => dizi.bolumler[y] === b) || '1')}
BU BÖLÜMÜN ÖZETİ (sonraki yazar yalnız buna bakacak): ${b.hatirla}
BÖLÜM "${b.baslik}" (her satır bir çekim, JSON):
${b.planlar.map((p, i) => `${i + 1}${p.elle ? ' (YAPIMCI YAZDI, DOKUNMA)' : ''}${j.egri && Number.isFinite(j.egri[i]) ? ` (ilgi ${j.egri[i]})` : ''}: ${JSON.stringify(duz(p, dizi))}`).join('\n')}
SON: ${JSON.stringify(b.son)}
İZLEYİCİ NOTLARI:
${j.sorun.map(s => `- ${s.no}. çekim: ${s.neden} Öneri: ${s.oneri}`).join('\n')}
${j.izleyici.map(z => `- ${z.ad} (${z.puan}/10): ${z.yorum}`).join('\n')}

${DIL}

${AHLAK}
Kurallar: En çok 4 çekime dokun; hiçbir şey gerekmiyorsa hiçbir şey yazma. İlgisi en düşük çekimden başla ve sırayla yukarı çık; ilgisi 60'ın altında dokunulmamış çekim dururken 60'ın üstündekine dokunma, 80'in üstünde olana yalnız mantık hatası varsa dokun. Yeni replik, yanındaki satırlar silinse bile tek okumada anlaşılsın: özneyi ya da nesneyi söylemeden "koptu", "elimde kaldı", "olmaz artık" deme. Bölümün son repliği en güçlü cümle olarak kalsın. Yeni replik yalnız bu bölümde önceden görülmüş ya da söylenmiş şeylere dayansın; sonraki bölümlerden nesne, isim, sır çekme. Son soruyu yalnız notlar ondan şikâyet ediyorsa değiştir. Kâğıtta yazan metin en çok 60 harf ve tam cümle olsun. İzleyici notu şikâyettir, çözüm değil: önerdikleri repliği kopyalama. "bakis" çekimini silme, konuşmaya çevirme. Bir kişinin ağzına özgü repliği düz cümleyle değiştirme; aynı ağızla keskinleştir. Kimseye özette bilmediği yazan şeyi söyletme. Çekim biçimi, kodlar ve karakter adları aynen kalır. Toplam konuşma uzamasın. İzleyicinin anlamadığı yeri açıklama ekleyerek değil, sadeleştirerek düzelt. Bir değişiklik ötekilerle çelişmesin; gerekiyorsa komşu repliği de düzelt.
ÇIKTI: Yalnız JSON satırları, başka hiçbir şey yazma:
{"no":4,"plan":{...çekimin tamamı...}} değiştirmek için
{"no":4,"sil":true} çıkarmak için
{"no":4,"sonra":{...yeni çekim...}} 4'ten sonra eklemek için
{"son":{...}} yalnız son soru değişecekse
{"hatirla":"..."} özetteki bir bilgi değiştiyse özetin yeni hali`;
  const istemSatir = (dizi, b, i, istek) => `"${dizi.baslik}" dizisinin bir bölümünde tek bir çekimi yeniden yazacaksın.
KARAKTERLER:
${dizi.kadro.map(kisiSatir).join('\n')}
BÖLÜM:
${b.planlar.map(planMetin).join('\n')}
DEĞİŞECEK ÇEKİM (${i + 1}. sıra): ${JSON.stringify(duz(b.planlar[i], dizi))}
İSTEK: """${(istek || 'Daha gerçek, daha keskin, daha az beklenen bir hale getir.').slice(0, 300)}"""
${DIL}
${AHLAK}
Kodlar: duygu ${DUYGU.join(', ')}; cekim ${CEKIM.join(', ')}; efekt ${EFEKT.join(', ')}; hareket ${HAREKET.join(', ')}; esya ${NESNE.join(', ')}${dizi.yildiz ? `, yildiz (${dizi.yildiz.ad})` : ''}.
Üç farklı seçenek yaz; üçü gerçekten farklı olsun. Yalnız JSON satırları, her satırda çekimin tamamı, aynı alanlarla:
{"plan":{...}}`;

  /* dizinin nesnesi: model onu vektör olarak çizer, sahne motoru yakın çekimde gösterir */
  const istemCizim = (dizi, n = dizi.yildiz) => `Bir animasyon dizisinin sanat yönetmenisin. Dizide görünecek bir nesneyi tek bir SVG olarak çizeceksin. Bu çizim dikey ekranda, yakın çekimde, tek başına ve büyük görünecek; izleyici bir bakışta ne olduğunu anlamalı.

DİZİ: ${dizi.baslik}. ${dizi.ozet}
NESNE: ${n.ad}${n.tarif ? `. Görünüşü: ${n.tarif}` : ''}

ÜSLUP: bu nesne, boyama gibi gölgelenmiş yarı gerçekçi webtoon yüzlerinin yanında görünecek; aynı elden çıkmış dursun, çıkartma ya da simge gibi durmasın. Dış çizgi ince ve koyu (#1d0b13, dışta 5-7, içte 2-3 kalınlık), kalın kontur yok. Renkler doğal ve hafif kısık: nesnenin gerçek malzemesinin rengi (soluk plastik, paslı metal, eskimiş kumaş). Hacmi çizgi değil ışık kursun: her yüzeyde linearGradient ya da radialGradient ile en az dört ton, kenara doğru koyulaşan yumuşak gölge, yüzeyde ince yıpranma izleri (yarı saydam şekillerle). Işık sol üstten sıcak (krem-kehribar), sağ kenarda çok ince soğuk ışık. En parlak yerde bir iki küçük yansıma.
BİÇİM: ${n.yer === 'yer' ? 'göz hizasından hafif yukarıdan, dörtte üç açıdan.' : 'nesne ahşap bir masanın üstünde duruyor ya da yatıyor (masayı, gölgesini çizme); yukarıdan, dörtte üç açıdan bakıyoruz.'} Oranlar gerçek nesneye uysun; gerçekte olmayan parça ekleme (yerde sürünen aletin ayağı olmaz). Önce ana kütleyi kur, sonra parçaları (kapak, kol, düğme, kablo, dikiş, menteşe) doğru yerlerine oturt; parçalar havada durmasın. Nesneyi benzerlerinden ayıran izi (çizik, leke, çatlak, yama) mutlaka koy. Nesne çalışıyorsa bunu belli et (buhar, ışık, köz). Vurgu işareti, yıldız, hareket çizgisi koyma.
KURALLAR: viewBox="0 0 800 800". Nesne ortada, tuvalin %80'ini doldursun, kenara değmesin. Zemin saydam; arka plan, zemin gölgesi, çerçeve yok. Yazı, harf, rakam, insan, el, yüz, marka yok. Yalnız şu etiketler: svg, defs, linearGradient, radialGradient, stop, clipPath, g, path, rect, circle, ellipse, line, polyline, polygon. style, script, filter, image, use, text yok. 35-90 şekil, en çok 9000 harf, sayılar tam sayı.

ÇIKTI: Yalnız <svg ...>...</svg>. Açıklama, kod bloğu, başka söz yok.`;
  const SVG_ETIKET = new Set(['svg', 'defs', 'lineargradient', 'radialgradient', 'stop', 'clippath', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon']);
  const SVG_OZ = /^(id|d|x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|fx|fy|width|height|points|offset|transform|viewbox|fill|stroke|opacity|clip-path|clip-rule|fill-rule|fill-opacity|stroke-(width|linecap|linejoin|opacity|dasharray|miterlimit)|stop-(color|opacity)|gradientunits|gradienttransform|clippathunits|spreadmethod)$/i;
  /* çizimden yalnız şekil ve renk kalır: betik, dış adres, yazı, stil düşer. Bozuksa null */
  function svgTemiz(m) {
    const a = String(m || '').match(/<svg[\s\S]*<\/svg>/i); if (!a || a[0].length > 40000 || typeof DOMParser === 'undefined') return null; let kaynak = a[0]; if (!/xmlns=/.test(kaynak)) kaynak = kaynak.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    const b = new DOMParser().parseFromString(kaynak, 'image/svg+xml'), kokE = b.documentElement; if (b.querySelector('parsererror') || !kokE || kokE.nodeName.toLowerCase() !== 'svg') return null; let sekil = 0;
    const gez = e => { for (const c of [...e.childNodes]) { if (c.nodeType !== 1 || !SVG_ETIKET.has(c.nodeName.toLowerCase())) { c.remove(); continue; } gez(c); if (/^(path|rect|circle|ellipse|line|polyline|polygon)$/i.test(c.nodeName)) sekil++; } for (const o of [...e.attributes]) { const v = o.value; if (o.name === 'xmlns') continue; if (!SVG_OZ.test(o.name) || /url\(\s*['"]?(?!#)|javascript:|&#/i.test(v)) e.removeAttribute(o.name); } };
    gez(kokE); if (sekil < 6) return null; kokE.setAttribute('viewBox', '0 0 800 800'); kokE.setAttribute('width', '1000'); kokE.setAttribute('height', '1000'); return new XMLSerializer().serializeToString(kokE);
  }
  async function cizim(dizi, { sinyal, nesne } = {}) { const n = nesne || dizi.yildiz; if (!n) return null; const f = await sampleAl(); if (!f) return null; const o = { modelTier: 'complex', cache: false }; if (sinyal) o.signal = sinyal; const r = await f(istemCizim(dizi, n), o); return svgTemiz(r && r.text); }

  /* --- temizlik: modelin çıktısını sözleşmeye oturtur --- */
  const kisalt = (s, n) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
  const sade = s => String(s || '').toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z_]/g, '');
  const sec = (l, v, y) => { const q = sade(v); return l.find(x => x === q) || l.find(x => q && (x.startsWith(q) || q.startsWith(x))) || y; };
  const DUYGU_ES = { kizgin: 'ofkeli', sinirli: 'ofkeli', korku: 'saskin', korkmus: 'saskin', gergin: 'ofkeli', endiseli: 'uzgun', soguk: 'sakin', kararli: 'sakin', alayci: 'sinsi', umutlu: 'mutlu' };
  const duyguT = d => DUYGU.includes(d) ? d : DUYGU_ES[sade(d)] || sec(DUYGU, d, 'sakin');
  const sozcuk = s => String(s || '').split(/[\s.,'’()]+/).map(sade).filter(Boolean);
  const kisiBul = (dizi, ad) => { if (!ad || typeof ad !== 'string') return null; const t = dizi.kadro.find(k => k.ad === ad) || dizi.kadro.find(k => sade(k.ad) === sade(ad)); if (t) return t; const q = sozcuk(ad); if (!q.length) return null; const icer = (a, b) => b.every(x => a.includes(x)); return dizi.kadro.map(k => [k, sozcuk(k.ad)]).filter(([, w]) => w.length && (icer(q, w) || icer(w, q))).sort((a, b) => b[1].length - a[1].length || b[1].join('').length - a[1].join('').length).map(x => x[0])[0] || null; };
  /* kâğıtta yazan metin cümle ortasında kesilmez: sığan son cümlede biter */
  const yaziKes = (v, n) => { const m = yaziT(v, 400); if (m.length <= n) return m; const c = m.slice(0, n + 1), i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? ')); return i > 14 ? m.slice(0, i + 1) : kisalt(m, n); };
  const yaziT = (v, n) => typeof v === 'string' || typeof v === 'number' ? kisalt(v, n) : '';
  function planTemiz(p, dizi, onceki) {
    if (!p || typeof p !== 'object') return null; let t = String(p.t || p.tip || ''); if (!['yer', 'soz', 'bakis', 'esya', 'ic'].includes(t)) t = p.esya ? 'esya' : p.soz ? 'soz' : p.kim ? 'bakis' : p.mekan ? 'yer' : ''; if (!t) return null;
    if (t === 'esya' && (sade(p.esya) === 'yildiz' || /^ciz(im)?\s*:/i.test(p.esya))) { const ck = cizBul(dizi, p.esya); if (!ck) { if (!p.soz) return null; p = { ...p, t: 'soz', esya: undefined }; t = 'soz'; } else p = { ...p, esya: ck }; }
    const r = { t }, k = kisiBul(dizi, p.kim), k2 = kisiBul(dizi, p.karsi), kod = String(p.mekan || ''); r.mekan = kod.startsWith('ozel:') ? kod : sec(Object.keys(MEKAN), p.mekan, onceki ? onceki.mekan : 'mutfak');
    const duyulan = () => { const m = yaziT(p.soz, 120); if (m && (k || p.kim === ANLATICI)) { r.kim = k ? k.ad : ANLATICI; r.soz = m; if (p.duygu) r.duygu = duyguT(p.duygu); } };
    const dolu = p.kalabalik === true || p.kalabalik === 'true', y1 = kisiBul(dizi, p.yuz), y2 = kisiBul(dizi, p.yuz2);
    if (t === 'yer') { const y = yaziT(p.yazi, 40); if (y) r.yazi = y; if (dolu) r.kalabalik = true; duyulan(); }
    else if (t === 'esya') { r.esya = NESNE.includes(p.esya) || cizKayit(dizi, p.esya) ? p.esya : sec(NESNE, p.esya, 'zarf'); const y = EYLEM[r.esya] ? yaziT(p.yazi, 40) : yaziKes(p.yazi, r.esya === 'gazete' ? 60 : 90), kd = yaziT(p.kimden, r.esya === 'evrak' ? 30 : 24); if (r.esya === 'foto' || r.esya === 'gazete' || r.esya === 'golge' || r.esya === 'yuzlesme') { const g = y1 || (r.esya === 'golge' && k) || null; if (g) { r.yuz = g.ad; if (y2 && y2 !== g && r.esya !== 'golge' && r.esya !== 'gazete') r.yuz2 = y2.ad; } } if (p.kagit === 'kareli' && r.esya === 'mektup') r.kagit = 'kareli'; if (p.kalem === 'kirmizi' && r.esya === 'mektup') r.kalem = 'kirmizi'; if (y) r.yazi = y; if (kd) r.kimden = kd; duyulan(); if (r.esya === 'telefon') { const tel = sade(p.tel); if (['giden', 'arama', 'aranan', 'ses'].includes(tel)) r.tel = tel; if (!r.yazi) r.yazi = r.tel === 'arama' ? 'arıyor…' : r.tel === 'aranan' ? 'aranıyor…' : r.tel === 'ses' ? 'Sesli mesaj' : '…'; } }
    else { if (!k) return null; r.kim = k.ad; r.duygu = duyguT(p.duygu); r.cekim = sec(CEKIM, p.cekim, 'yakin'); if (t !== 'bakis') { r.soz = yaziT(p.soz, 140); if (!r.soz) return null; } if (k2 && k2 !== k) { r.karsi = k2.ad; r.karsiDuygu = duyguT(p.karsiDuygu); } if (!r.karsi && (r.cekim === 'ikili' || r.cekim === 'gozler')) r.cekim = r.cekim === 'gozler' ? 'cokyakin' : 'yakin'; if (!r.karsi && r.cekim === 'omuz') r.cekim = 'gogus'; if (r.cekim === 'gozler' && t !== 'bakis') r.cekim = 'ikili'; const ac = p.aci && sec(ACI, p.aci, ''); if (ac && ac !== 'duz') r.aci = ac; const hr = p.hareket && HAREKET.find(x => x === sade(p.hareket)); if (hr && r.cekim !== 'ikili' && r.cekim !== 'gozler') r.hareket = hr; if (dolu && !['cokyakin', 'ikili', 'gozler'].includes(r.cekim)) r.kalabalik = true; }
    const ef = p.efekt && sec(EFEKT, p.efekt, 'yok'); if (ef && ef !== 'yok') r.efekt = ef; const m = p.muzik && sec(MUZIK, p.muzik, ''); if (m) r.muzik = m; return r;
  }
  /* aynı eylem resmi bölümde iki kez görünmez: sözü varsa konuşan yüze döner, yoksa düşer */
  const tekrarsiz = (p, liste) => !p || p.t !== 'esya' || !EYLEM[p.esya] || !liste.some(q => q.esya === p.esya) ? p : p.soz && p.kim !== ANLATICI ? { t: 'soz', kim: p.kim, duygu: p.duygu || 'sakin', soz: p.soz, cekim: 'yakin', mekan: p.mekan, ...(p.efekt && { efekt: p.efekt }), ...(p.muzik && { muzik: p.muzik }) } : null;
  const secenekT = (s, y) => { if (typeof s === 'string') s = { etiket: s }; return { etiket: yaziT(s && s.etiket, 42) || y, yon: yaziT(s && s.yon, 220) }; };
  /* uzun soru ortasından kesilmez: sığana kadar baştaki cümleler düşer, asıl soru kalır */
  const soruT = v => { let c = (yaziT(v, 400).match(/[^.!?…]+[.!?…]*\s*/g) || []); while (c.length > 1 && c.join('').trim().length > 110) c = c.slice(1); return kisalt(c.join(''), 110); };
  const sonTemiz = s => ({ soru: soruT(s && s.soru) || 'Sence ne yapmalı?', a: secenekT(s && s.a, 'Gerçeği söyle'), b: secenekT(s && s.b, 'Sus ve bekle') });
  /* bilinmeyen ya da ikinci kez verilen oyuncuya, aynı cinsiyetten boşta olan biri atanır */
  const oyuncuAta = (kod, kul) => { const h = Object.keys(OYUNCU); let o = h.includes(kod) ? kod : sec(h, kod, null); if (!o || kul.has(o)) o = h.find(q => !kul.has(q) && q[0] !== 'c' && (!kod || q[0] === String(kod)[0])) || h.find(q => !kul.has(q) && q[0] !== 'c'); if (o) kul.add(o); return o; };
  function kunyeTemiz(d) {
const k = []; for (const x of d.kadro) { if (!x.oyuncu || !x.ad || k.length >= 6) continue; k.push({ ad: kisalt(x.ad, 22), oyuncu: x.oyuncu, rol: yaziT(x.rol, 60) || (k.length ? 'Yakını' : 'Başrol'), istek: yaziT(x.istek, 200), sir: yaziT(x.sir, 220), ses: sec(SES, x.ses, 'orta'), konusma: yaziT(x.konusma, 200) }); }
    const yAd = yaziT(d.yildiz, 32), yildiz = yAd ? { ad: yAd, kod: 'cizim:' + tohum(d.baslik + yAd + d.ozet).toString(36), tarif: yaziT(d.yildizTarif, 180), ...(d.yildizYer === 'yer' && { yer: 'yer' }) } : null; if (yildiz) YILDIZ.set(yildiz.kod, yAd);
    return { ...(yildiz && { yildiz }), id: d.id || 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), baslik: kisalt(d.baslik || 'Adsız dizi', 40), slogan: kisalt(d.slogan, 90), ozet: kisalt(d.ozet, 400), tur: sec(Object.keys(TUR), d.tur, 'sir'), tema: sec(MUZIK.slice(0, 6), d.tema, 'gizem'), gizli: kisalt(d.gizli, 260), ipucu: kisalt(d.ipucu, 200), kadro: k, yay: d.yay.slice(0, 12).map((y, i) => ({ no: i + 1, baslik: kisalt(y.baslik, 40), olay: kisalt(y.olay, 420), kanca: kisalt(y.kanca, 260) })), bolumler: {} };
  }

  /* --- model çağrısı --- */
  let ornek; const sampleAl = async () => { if (ornek !== undefined) return ornek; try { ornek = kok.claude && kok.claude.use ? await kok.claude.use('sample') : null; } catch { ornek = null; } return ornek; };
  /* Satır satır JSON akışı: her tamamlanan satır için satir(nesne) çağrılır */
  async function akis(istem, { seviye = 'default', caba, sinyal, satir, dusun }) {
    const f = await sampleAl(); if (!f) throw { code: 'yok' }; let kalan = '', ilk = true;
    const ye = l => { l = l.trim().replace(/^```\w*|```$/g, '').replace(/,\s*$/, '').trim(); if (!l || l[0] !== '{') return; let v; try { v = JSON.parse(l); } catch { try { v = JSON.parse(l.replace(/[\u201c\u201d]/g, '"').replace(/,\s*}/g, '}')); } catch { return; } } satir(v); };
    const o = { modelTier: seviye, cache: false, onText: ({ delta }) => { if (ilk) { ilk = false; dusun && dusun(false); } kalan += delta; const l = kalan.split('\n'); kalan = l.pop(); l.forEach(ye); } }; if (caba) o.effort = caba; if (sinyal) o.signal = sinyal; dusun && dusun(true); const r = await f(istem, o); if (ilk && r && r.text) r.text.split('\n').forEach(ye); else if (kalan.trim()) ye(kalan); return r;
  }

  async function kunye(fikir, { tur, basrol, kacin, kacinAd, sinyal, caba, olay = () => { } } = {}) {
    const d = { kadro: [], yay: [] }, kul = new Set(); await akis(istemKunye(fikir, { tur, basrol, kacin, kacinAd }), { seviye: 'complex', caba, sinyal, dusun: b => olay('dusun', b), satir: v => { if (v.tip === 'dizi' || (v.baslik && v.ozet)) { Object.assign(d, v); olay('dizi', v); } else if (v.tip === 'kisi' || v.oyuncu) { if (typeof v.ad !== 'string' || !v.ad.trim() || d.kadro.length >= 6) return; v.oyuncu = oyuncuAta(v.oyuncu, kul); d.kadro.push(v); olay('kisi', { ad: kisalt(v.ad, 22), rol: yaziT(v.rol, 60), oyuncu: v.oyuncu }); } else if (v.tip === 'yay' || v.kanca) { d.yay.push(v); olay('yay', v); if (d.yay.length === 3 && d.kadro.length > 1) olay('yeter', { ...kunyeTemiz(d), fikir }); } } });
    if (!d.baslik || d.kadro.length < 2 || !d.yay.length) throw { code: 'eksik' }; const r = kunyeTemiz(d); r.fikir = fikir; return r;
  }
  async function bolum(dizi, yol, { sinyal, olay = () => { }, caba = 'medium' } = {}) {
    const b = { baslik: '', planlar: [], son: null, hatirla: '' }; const y = await akis(istemBolum(dizi, yol), { seviye: 'complex', caba, sinyal, dusun: x => olay('dusun', x), satir: v => { if (v.tip === 'bolum') { b.baslik = kisalt(v.baslik, 40); olay('baslik', b.baslik); for (const c of (Array.isArray(v.cizilecek) ? v.cizilecek : []).slice(0, 2)) { const ad = yaziT(c && (c.ad || c), 32); if (!ad || cizBul(dizi, ad)) continue; const kod = cizKod(dizi, ad); (dizi.cizimler = dizi.cizimler || {})[kod] = { ad, tarif: yaziT(c.gorunus, 180), ...(c.yer === 'yer' && { yer: 'yer' }) }; YILDIZ.set(kod, ad); olay('ciz', kod); } } else if (v.tip === 'plan') { const no = Math.round(+v.no); if (no > yol.length && no <= dizi.yay.length && v.olay && (b.plan || []).length < 3) (b.plan = b.plan || []).push({ no, baslik: kisalt(v.baslik, 40), olay: kisalt(v.olay, 420), kanca: kisalt(v.kanca, 260) }); } else if (v.tip === 'son' || (v.soru && v.a)) { b.son = sonTemiz(v); olay('son', b.son); } else if (v.tip === 'hatirla') b.hatirla = kisalt(v.metin || v.hatirla, 800); else { const p = tekrarsiz(planTemiz(v, dizi, b.planlar[b.planlar.length - 1]), b.planlar); if (p && b.planlar.length < 18) { b.planlar.push(p); olay('plan', p, b.planlar.length - 1); } } } });
    if (b.planlar.length < 5 || (y && y.truncated && !b.son)) throw { code: 'eksik' }; b.baslik = b.baslik || `${yol.length}. bölüm`; b.son = b.son || sonTemiz(null); b.hatirla = b.hatirla || b.planlar.filter(p => p.soz).slice(-4).map(p => `${p.kim}: ${p.soz}`).join(' '); return b;
  }
  async function juri(dizi, b, { sinyal } = {}) {
    const f = await sampleAl(); if (!f) throw { code: 'yok' }; const o = { modelTier: 'default', effort: 'low', cache: false }; if (sinyal) o.signal = sinyal; const v = await f.json(istemJuri(dizi, b), o); const n = b.planlar.length, sy = (x, a, u, y) => Number.isFinite(+x) && x !== null ? Math.max(a, Math.min(u, Math.round(+x))) : y; const e = Array.isArray(v.egri) ? v.egri : [];
    const j = { egri: b.planlar.map((_, i) => sy(e[i], 0, 100, sy(e[i - 1], 0, 100, 60))), izleyici: (Array.isArray(v.izleyici) ? v.izleyici : []).slice(0, 5).map(z => ({ ad: kisalt(z.ad, 20), puan: sy(z.puan, 0, 10, 6), kacis: z.kacis ? sy(z.kacis, 1, n, null) : null, yorum: kisalt(z.yorum, 140) })), sorun: (Array.isArray(v.sorun) ? v.sorun : []).slice(0, 5).map(s => ({ no: sy(s.no, 1, n, 1), neden: kisalt(s.neden, 120), oneri: kisalt(s.oneri, 160) })) }; j.puan = j.izleyici.length ? Math.round(j.izleyici.reduce((a, z) => a + z.puan, 0) / j.izleyici.length * 10) / 10 : null; return j;
  }
  async function doktor(dizi, b, j, { sinyal, olay = () => { } } = {}) {
    const deg = new Map(), sil = new Set(), ek = new Map(); let son = null, hat = null; await akis(istemDoktor(dizi, b, j), { seviye: 'complex', caba: 'medium', sinyal, dusun: x => olay('dusun', x), satir: v => { const i = +v.no - 1; if (v.son) { son = sonTemiz({ ...b.son, ...v.son }); return; } if (v.hatirla) { hat = kisalt(v.hatirla, 800); return; } if (!(i >= 0 && i < b.planlar.length) || (b.planlar[i].elle && !v.sonra)) return; if (v.sil) { sil.add(i); olay('sil', i); } else if (v.plan) { const p = tekrarsiz(planTemiz(v.plan, dizi, b.planlar[i]), b.planlar.filter((_, j) => j !== i)); if (p) { deg.set(i, p); olay('degis', p, i); } } else if (v.sonra) { const p = tekrarsiz(planTemiz(v.sonra, dizi, b.planlar[i]), b.planlar); if (p) { ek.set(i, [...(ek.get(i) || []), p]); olay('ekle', p, i); } } } });
    const pl = []; b.planlar.forEach((p, i) => { if (!sil.has(i)) pl.push(deg.get(i) || p); if (ek.has(i)) pl.push(...ek.get(i)); }); if (pl.length < 6) return b; const izler = pl.slice(0, 18).map((p, i) => { const o = b.planlar.indexOf(p); if (o >= 0) return null; const e = [...deg].find(x => x[1] === p); return { i, eski: e ? b.planlar[e[0]] : null }; }).filter(Boolean); return { ...b, _izler: izler, planlar: pl.slice(0, 18), son: son || b.son, hatirla: hat || b.hatirla, _soru: !!son && son.soru !== b.son.soru, duzeltme: deg.size + sil.size + ek.size };
  }
  async function satir(dizi, b, i, istek, { sinyal } = {}) { const r = []; await akis(istemSatir(dizi, b, i, istek), { seviye: 'complex', caba: 'low', sinyal, satir: v => { const p = planTemiz(v.plan || v, dizi, b.planlar[i]); if (p && r.length < 3) r.push(p); } }); if (!r.length) throw { code: 'eksik' }; return r; }

  const FIKIR = ['Defne ölen annesinin telefonuna her gece kayıt atar. Bir gece cevap gelir.', 'Kapıcının kızı, on bir yıldır boş duran dairenin aidatını babasının ödediğini bulur.', 'Yalıdaki bakıcı, holdingin bir gecede kendi adına geçtiğini öğrenir.', 'Düğün kameramanı, kurguda üç yıl önce ölen abisini görür.', 'Kadın taksicinin her perşembeki yolcusu, eski davasının tek tanığıdır.', 'Boşandığını herkesten gizleyen çift aynı terfiye oynar.', 'Metro görevlisine, içinde kendi çocukluk fotoğrafı olan bir çanta gelir.', 'Ünlü oyuncu kaybolur, dublörü otuz gün onun hayatını oynar.', 'Karşı balkondan gelen ışık mesajı şunu söyler: Evindekine güvenme.', 'Fırıncı her sabah bir kararını geri alabilir. Her seferinde biri onu unutur.', 'Küs iki kuzen, miras için mahalle kulübünü bir sezonda kurtarmak zorundadır.', 'Gece nöbetindeki hemşire, kimliksiz hastanın cebinde kendi adını bulur.', 'Kız istemeye gelenler aslında Zehra\'nın şirketinin peşindedir. Zehra bunu biliyordur.', 'Apartmanın WhatsApp grubuna her gece on ikide, ertesi gün olacak bir şey yazılır.', 'Emekli öğretmen, eski öğrencisinin hazırladığı mükemmel soygunun planında kendi ders notlarını tanır.', 'İkinci el dükkânından alınan palto cebinden bir nikâh davetiyesi çıkar: damat, kızın babasıdır.', 'Anneannesinin yemek defterindeki tarifler aslında birer adrestir.', 'Sınav gözetmeni, kopya çeken öğrencinin kâğıdında kendi imzasını görür.', 'Boğaz vapurunda her sabah aynı koltuğa bırakılan çay, bir gün iki bardak olur.', 'Mahallenin en tatlı dedesi vefat eder. Cenazesine üç ayrı aile gelir.', 'Yeni gelin, kayınvalidesinin gizlice üniversite okuduğunu fark eder.', 'Kayıp ilanındaki kedi, üç farklı evde üç farklı isimle yaşıyordur. Evlerden biri boştur.'];
  kok.K.oda = { OYUNCU, MEKAN, EYLEM, ANLATICI, DUYGU, CEKIM, EFEKT, MUZIK, ESYA, TUR, SES, FIKIR, JURI, hazir: async () => !!(await sampleAl()), kunye, bolum, juri, doktor, satir, cizim, svgTemiz, nesneAdi, yildizBagla: d => { if (d && d.yildiz) YILDIZ.set(d.yildiz.kod, d.yildiz.ad); for (const [k, v] of Object.entries((d && d.cizimler) || {})) YILDIZ.set(k, v.ad); }, cizKayit, yayi, ACI, HAREKET, planTemiz, sonTemiz, planMetin, yolSecim, yolListe, kisiBul, _istem: { istemKunye, istemBolum, istemJuri, istemDoktor, istemSatir, istemCizim } };
  if (typeof module !== 'undefined') module.exports = kok.K.oda;
}
