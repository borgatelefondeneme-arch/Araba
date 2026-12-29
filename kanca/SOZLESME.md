# Kanca: ortak sözleşme

Kanca, telefonda açılan Türkçe bir dikey dizi stüdyosu. Kullanıcı bir cümle yazar, dil modeli diziyi yazar, sahne motoru bölümü çizimli ve sesli oynatır, izleyici bölüm sonunda ne olacağına karar verir.

Yayın tek sayfadır (claude.ai artifact). Ağ kapalıdır: her dosya `site/` içinden göreli yolla yüklenir. Paketleyici yok, düz `<script>` dosyaları, her biri `window.K` altına bir modül koyar.

## Veri biçimi

```js
Dizi = {
  id, baslik, slogan, ozet, tur,            // tur: ask|sir|intikam|gerilim|komedi|aile|fantastik
  tema: 'huzun'|'ask'|'gerilim'|'komedi'|'gizem'|'aksiyon',   // ana müzik
  kadro: [{ ad, oyuncu, rol, istek, sir, ses }],   // oyuncu: aşağıdaki listeden; ses: ince|orta|kalin|yasli|cocuk
  yay: [{ no, baslik, olay, kanca }],       // sezon haritası (8-12 bölüm)
  bolumler: { '1': Bolum, '1a': Bolum, '1b': Bolum }   // anahtar: seçim yolu
}
Bolum = {
  baslik, planlar: [Plan], 
  son: { soru, a: { etiket, yon }, b: { etiket, yon } },   // izleyicinin seçimi
  hatirla: 'sonraki bölüm için 2 cümlelik özet'
}
```

### Plan (çekim) türleri. Bir bölüm 10-14 plan, 50-60 saniye

```js
{ t:'yer',   mekan, yazi? }                                   // mekânı göster, isteğe bağlı üst yazı ("Üç yıl önce")
{ t:'soz',   kim, duygu, soz, cekim, karsi?, karsiDuygu?, mekan, efekt?, muzik? }
{ t:'bakis', kim, duygu, karsi?, karsiDuygu?, mekan, cekim, efekt?, muzik? }  // sözsüz an, tepki, bakışma
{ t:'esya',  esya, mekan?, yazi?, kimden?, tel?, soz?, kim?, efekt?, muzik? }        // nesne yakın çekimi; telefon ve mektupta yazi görünür
{ t:'ic',    kim, duygu, soz, mekan, cekim }                    // iç ses / dış ses, ağız oynamaz
```

- `duygu`: sakin | mutlu | ofkeli | uzgun | saskin | sinsi
- `cekim`: genis (uzaktan, mekân görünür; `karsi` verilirse ikisi aynı karede) | gogus | yakin | cokyakin | omuz (konuşan, `karsi`nin omzunun üstünden; `karsi` verilen gogus konuşması da böyle çizilir) | ikili (ekran çapraz bölünür, iki yüz) | gozler (iki çift göz, bakışma)
- `nesne` + `nesneYer` (soz, bakis, ic; yalnız `cekim` yakin ya da gogus): kişi ve nesne aynı karede. `on` önündeki masada, `arka` kişi nesnenin içinde ya da önünde, `yan` hemen yanında. Kullanılabilenler: `K.oda.ONDE`, `yildiz` ve bölüme çizilen `cizim:<no>`.
- Yeni kişi: 2. bölümden sonra yazar `{"tip":"kisi",…}` satırıyla bir kişi ekleyebilir; `dizi.kadro` içine `geldi: <yol>` ile girer ve yalnız o yolun devamında görünür.
- `aci` (isteğe bağlı): duz | alttan (güçlü, tehditkâr) | ustten (ezilmiş, yalnız) | egik (dünyası kayan). Verilmezse duygudan çıkar.
- `hareket` (isteğe bağlı): girer | cikar | yaklasir | irkilir | egilir. `kalabalik: true`: çevrede insanlar.
- `esya` alanında `cizim:<no>`: diziye özel çizim. Dizinin nesnesi `dizi.yildiz = {ad, kod, tarif, svg}`, bölümlere çizilenler `dizi.cizimler[kod] = {ad, tarif, svg}`; model çizer, `K.oda.svgTemiz` ayıklar.
- `foto`, `golge`, `yuzlesme`: `yuz` (ve `yuz2`) kimin göründüğünü söyler. `evrak`: `kimden` belgenin adı, `yazi` altı çizili satır.
- `bolum.plan`: bölümün yenilediği sezon haritası satırları `[{no, baslik, olay, kanca}]`; `K.oda.yayi(dizi, yol)` geçerli haritayı verir.
- `efekt`: yok | carpma (ani zum + vuruş) | flas | sarsinti | kalp (kalp atışı) | karart | yavas
- `muzik`: huzun | ask | gerilim | komedi | gizem | aksiyon | sus (sessizlik). Yalnız değiştiği planda yazılır.
- `esya`: telefon | mektup | yuzuk | anahtar | zarf | dosya | kolye | patik | saat | usb | foto | evrak | gazete (`yazi` manşet, `yuz` haber fotoğrafı)

### Oyuncular (`oyuncu`)

| kod | kim |
|---|---|
| k_zumrut | 29 yaşında kadın, uzun dalgalı kestane saç, zümrüt yeşili bluz; güçlü ve kırılgan başrol |
| k_kot | 25 yaşında kadın, kısa siyah küt saç, çil, kot ceket; mahalle kızı, hazırcevap |
| k_sari | 34 yaşında kadın, bal sarısı saç, beyaz ceket, kırmızı ruj; soğukkanlı iş kadını |
| k_gozluk | 37 yaşında kadın, gözlük, at kuyruğu, gri ceket; doktor, avukat, polis, memur |
| k_gul | 30 yaşında kadın, gül kurusu başörtüsü, bej trençkot; öğretmen, gazeteci, girişimci |
| k_bordo | 52 yaşında kadın, inci kolye, bordo ceket, saçında ak tutam; varlıklı aile büyüğü, anne, patroniçe |
| k_nine | 70 yaşında kadın, oyalı beyaz yazma, mor hırka; anneanne, komşu teyze, köylü |
| e_siyah | 33 yaşında erkek, kısa sakal, siyah takım; karizmatik, içine kapanık |
| e_haki | 28 yaşında erkek, kıvırcık saç, haki ceket, kaşında iz; içten, emekçi |
| e_kobalt | 27 yaşında erkek, taranmış kumral saç, kobalt palto, küpe; şımarık varis, çapkın, müzisyen |
| e_kadife | 40 yaşında erkek, gözlük, kır düşmüş sakal, kadife ceket; doktor, öğretmen, yazar |
| e_deri | 42 yaşında erkek, kazınmış baş, keçi sakal, yüzünde iz, deri ceket; komiser, tefeci, koruma |
| e_patron | 58 yaşında erkek, gür bıyık, kır saç, lacivert yelekli takım; patron, baba, avukat |
| e_dede | 72 yaşında erkek, kasket, ak sakal, örgü yelek; dede, esnaf, balıkçı |
| c_yagmur | 9 yaşında kız çocuğu, iki örgü, sarı yağmurluk (yalnız aile ve sır hikâyelerinde, asla aşkta) |
| k_ogretmen | 62 yaşında kadın, gümüş küt saç, turkuaz hırka; şehirli, emekli öğretmen, eczacı, komşu |
| k_safir | 66 yaşında kadın, topuz küllü sarı saç, safir küpe, siyah kadife; çok varlıklı, soğuk hanımefendi |
| k_mercan | 46 yaşında kadın, alçak topuz, mercan yelek; emekçi anne, terzi, aşçı, kapıcı |
| k_bakir | 27 yaşında kadın, bakır kızılı kıvırcık saç, çil, hardal kazak; neşeli, aykırı, sanatçı, stajyer |
| e_damat | 31 yaşında erkek, papyonlu siyah smokin, yakasında çiçek (yalnız düğünü olan karakter, garson ya da şarkıcı) |
| e_tulum | 33 yaşında erkek, kısa sakal, mavi iş tulumu, omzunda bez; tamirci, işçi, tesisatçı, şoför |
| e_polis | 44 yaşında erkek, lacivert üniforma gömleği, siyah kravat; polis, güvenlik, zabıta (yalnız bu işteki karakter) |
| e_asci | 52 yaşında erkek, iri yapılı, kara bıyık, beyaz aşçı ceketi, kırmızı fular; aşçı, fırıncı, lokantacı |
| k_onluk | 46 yaşında kadın, kalemle tutturulmuş kestane topuz, kot önlük; kuaför, terzi, aşçı, esnaf |
| k_hemsire | 31 yaşında kadın, çilli, yeşil gözlü, turkuaz hastane üstlüğü; hemşire, ebe, bakıcı (yalnız bu işteki karakter) |
| k_yakut | 55 yaşında kadın, simsiyah küt saç, yakut yüzük, bordo ipek gömlek, altın bilezikler; kuyumcu, esnaf, hala, gözü açık iş kadını |
| k_gelin | 28 yaşında kadın, beyaz gelinlik ve duvak (yalnız düğünü olan karakter) |
| k_lila | 22 yaşında kadın, kâküllü uzun siyah saç, lila kapüşonlu; öğrenci, yayıncı, küçük kardeş |
| k_polis | 35 yaşında kadın, sıkı topuz, lacivert üniforma; polis, güvenlik amiri (yalnız bu işteki karakter) |
| e_genc | 20 yaşında erkek, yanları kısa siyah saç, lacivert eşofman üstü; öğrenci, kurye, futbolcu |
| e_kivircik | 18 yaşında erkek, kıvırcık siyah saç, yuvarlak gözlük, gri kapüşonlu, sırt çantası; öğrenci |
| k_lise | 18 yaşında kadın, koyu kumral at kuyruğu, lacivert süveter, sırt çantası; öğrenci |
| e_kolej | 19 yaşında erkek, asker tıraşı, bordo kolej ceketi; öğrenci, sporcu |
| e_doktor | 45 yaşında erkek, kır şakaklar, beyaz önlük, stetoskop (yalnız doktor ya da eczacı karakter) |
| e_bez | 68 yaşında erkek, kel, gür ak bıyık, lacivert iş önlüğü; kapıcı, tamirci, usta, emekli |
| k_zincir | 63 yaşında kadın, kızıl kısa dalgalı saç, boynunda zincirli gözlük, hardal hırka; emekli öğretmen, komşu, memur |
| k_orgu | 75 yaşında kadın, beyaz kalın örgü, sert bakış, siyah elbise; aile reisi, babaanne, usta |
| e_fume | 56 yaşında erkek, kır sakal, arkaya taranmış saç, füme ceket, kravatsız; müteahhit, patron, baba |
| e_kazak | 40 yaşında erkek, dalgalı orta boy saç, kirli sakal, kulağında işitme cihazı, yeşil balıkçı kazak; zanaatkâr, müzisyen, yalnız adam |
| c_can | 10 yaşında oğlan çocuğu, dağınık kahverengi saç, kırmızı kazak (yalnız aile ve sır hikâyelerinde, asla aşkta) |
| e_mavi | 31 yaşında erkek, tıraşlı, açık kumral saç, gök mavisi gömlek; öğretmen, muhabir, komşu, saf ve içten |

### Mekânlar (`mekan`)

dolmus (dolmuşun, minibüsün içi, gün batımı) | esnaf (esnaf lokantası, tencere yemekleri ve küçük masalar, öğle) | kuafor (mahalle kuaförü, aynalar ve döner koltuklar, ikindi) | terzi (terzi atölyesi, dikiş makinesi ve kumaşlar, akşam) | asmutfak (lokantanın mutfağı, çelik tezgâh ve ocaklar, gece) | vapur (vapurun açık güvertesi, gün batımı) | havalimani (havalimanı bekleme salonu, şafak) | cami (cami avlusu, şadırvan, sabah) | kafe (kafe, yağmurlu ikindi) | daire (modern dairenin salonu, gece) | cati (apartmanın çatısı, çamaşır ipleri, gün batımı) | otobus (şehirlerarası otobüsün içi, gece) | banka (banka şubesi, vezne, sabah) | tamirhane (sanayide oto tamirhanesi, ikindi) | kutuphane (eski kütüphane, yeşil lambalar, akşam) | studyo (radyo ve televizyon stüdyosu, mikrofonlu masa) | spor (eski boks salonu, gece) | tarla (buğday tarlası ve traktör, ikindi) | kantin (okul kantini, tost makinesi ve çay ocağı, teneffüs) | sinif (boş sınıf, tahta ve sıralar, ikindi) | bakkal (mahalle bakkalı, akşam) | kahvehane (mahalle kahvehanesi, gece, yağmur) | berber (eski usul berber dükkânı, akşam) | halisaha (halı saha, gece, ışıklar altında) | otel (otel lobisi, gece) | koy (köy yolu ve taş ev, gün batımı) | bodrum (apartmanın bodrumu, kazan dairesi ve tezgâh, gece) | belediye (devlet dairesi, banko ve dosya dolapları, sabah) | asansor (eski apartman asansörünün içi) | yali (yalı salonu, gece, Boğaz manzarası) | holding (cam duvarlı ofis katı, gün batımı) | hastane (hastane koridoru, gece) | mahalle (yokuşlu mahalle sokağı, sabah) | sahil (Boğaz kıyısı, akşam) | mutfak (mütevazı ev mutfağı) | kapi (apartman kapısı önü, gece) | arasokak (yağmurlu ara sokak, neon) | dugun (düğün salonu) | mahkeme (duruşma salonu) | araba (arabanın içi, gece) | teras (şehir manzaralı teras, gün batımı) | avlu (taş evin avlusu, taşra) | yatakodasi (yatak odası, gece) | lokanta (fırın, taş ocaklı pideci, sabah) | metro (metro peronu, gece) | depo (liman deposu, gece) | kulis (tiyatro kulisi, aynalar) | oturma (orta halli evin oturma odası, akşam) | cadde (Anadolu şehrinin caddesi, gündüz) | merdiven (apartman merdiveni, akşam) | buro (açık ofis ya da çağrı merkezi, gece) | okul (okul koridoru, sabah) | hastaoda (hastane odası, yatak, şafak) | sorgu (polis sorgu odası) | otogar (otogar peronu, gece) | mezarlik (mezarlık, gece)

Üst yazıda "gece" geçince gündüz çizilmiş mekânlar, başka bir zaman söylenene kadar ay ışığında görünür (`oynatici.js` içindeki `geceMi`).

Kullanıcının kendi fotoğrafı: `ozel:<dizi>:<no>` (yalnız o cihazda durur).

### Eylem çekimleri (`t:'esya'`, `esya` alanına yazılır; tam kare, yüz görünmez)

omuzael (birinin omzuna arkadan konan el) | ense (KADININ ensesindeki küçük doğum lekesi, üstünde duran tarak) | enseiz (yaşlıca ERKEĞİN ensesi, saç dibinde hilal biçimli eski yara izi, takım elbise yakası) | bebekel (yetişkin parmağını tutan bebek eli) | bilek (birinin bileğini yakalayan el) | kucak (sıkıca kucaklaşan iki kişi, yüzleri görünmez) | gelinsirt (pencere önünde GELİN, sırtından, duvak ve topuz) | bossandalye (kurulu sofrada boş sandalye) | cocukel (çocuğun elinden tutup uzaklaşan yetişkin) | cantakaristir (el çantasını telaşla karıştıran eller) | gozluk (deftere bırakılan okuma gözlüğü, YAŞLI ERKEK eli) | yuzukcikar (parmağından alyansını çıkaran KADIN eli) | anahtarver (birinin avucuna bırakılan eski anahtar) | parasay (lambanın altında para sayan eller) | bavul (gece yatağın üstünde bavul kapatan el) | kapicarp (yüzüne çarpılan apartman kapısı) | topuklu (merdiveni koşarak çıkan KADIN ayakları) | ustakos (merdiveni koşarak çıkan iş botlu, TULUMLU usta ayakları) | yasliel (mutfak masasında birbirinin elini tutan iki yaşlı el, çay) | elsik (lacivert takımlı biriyle iş ceketli birinin sert el sıkışması) | yirtma (bir kâğıdı ortadan yırtan eller) | kapikolu (kapı kolunu indiren el) | golge (buzlu camın ardında bekleyen gölge) | gidenkadin (yağmurlu sokakta uzaklaşan KADIN) | gidenadam (koridorda uzaklaşan ERKEK) | merdivenkos (merdiveni koşarak çıkan ayaklar) | pencere (perdeyi aralayıp dışarı bakan biri, sırtından) | yuzlesme (gün batımında karşı karşıya duran kadın ve erkek) | sarilma (sıkıca sarılan eller) | elele (masada bir elin üstüne konan el) | cekmece (gizlice açılan çekmece, içinde eski mektuplar ve kutu) | imza (sözleşme imzalayan el) | direksiyon (gece yağmurda direksiyonu sıkan eller) | kirik (yere düşmüş çay tepsisi) | corba (sofrada çorbaya uzanan kaşık) | ocak (ocakta yanan yemek) | yirtik (iki elin yan yana getirdiği yırtık fotoğraf ya da kâğıt) | birlesen (makasla kesilmiş eski kâğıdın iki yarısını birleştiren eller) | ikicay (yan yana konan iki bardak çay) | dinleyen (kapı aralığını dinleyen genç kadın, sırtından)

Eylemde `yazi` yalnız kısa üst yazıdır ("Bir saat sonra"). Telefonda `tel`: mesaj, giden, arama, aranan, ses, gorusme (hat açık; süre sayar, hoparlördeki ses `kim` ve `soz` ile duyulur). Mektupta `kagit: 'kareli'` kâğıda defter karesi çizer, `kalem: 'kirmizi'` yazıyı kırmızı yapar.

## Modüller

- `js/ses.js` → `K.ses`: sentez müzik, efekt, ortam sesi, kayıtlı konuşma
- `js/sahne.js` → `K.sahne`: WebGL2 sahne motoru
- `js/konusma.js` → `K.konusma`: seslendirme (kayıt, Claude sesi, tarayıcı sesi)
- `js/oda.js` → `K.oda`: yazar odası, dil modeli zinciri
- `js/oynatici.js` → `K.oynatici`: bölüm oynatma
- `js/uygulama.js`: arayüz
- `vitrin/*.json`: hazır diziler
- `ses/<dizi>/<bolum>.mp3` + `ses/dizin.json`: kayıtlı replikler, bölüm başına tek dosya. Tek tek kayıtlar `kaynak/ses/<dizi>/<bolum>_<plan no>.mp3` altındadır.
- `mekan/derinlik.json`: bütün mekân ve eylem resimlerinin derinlik haritaları. Tek tek haritalar `kaynak/derinlik/` altındadır.
- `kaynak/` değişince `node araclar/paketle.mjs`, oyuncu ölçüleri değişince `node araclar/yuzler.mjs` çalıştırılır. Sayfa tek sürümde en çok 512 dosya tutar.

### Kostüm rengi ve baş yönü
`kadro[].kostum` (sayı, isteğe bağlı): aynı oyuncu başka bir dizide de oynuyorsa giysisi başka renge boyanır; 0 ya da yok = özgün renk. Renkler `sahne.js` içindeki `KOSTUM` tablosundadır, yalnız tene ve saça yakın olmayan giysiler değişir.
Baş, konuştuğu kişiye kendiliğinden döner (`karsi` verilmişse); iç seste uzağa dalar, `bakis` çekiminde yavaşça çevrilir. Senaryoya ayrıca yön yazılmaz.
