# Son Taç

Telefonda tek parmakla oynanan 3B krallık kurma ve gece savunma oyunu. Kendi hikâyesi, adı ve karakterleri olan özgün bir oyundur.

- **Gündüz:** odun, taş ve altın topla, ocağı büyüt, kule, sur, ev ve kışla kur. Biten kaynak başka bir yerde, başka bir biçimde çıkar.
- **Üretim:** Marangoz, maden, evler ve bölge yapıları kendiliğinden kaynak getirir. Pazarda altınla odun ve taş alınır, fazlası satılır.
- **Yapılar:** bir yapıya dokununca gücü görünür, geliştirme aynı levhadan yapılır.
- **İnşaat:** kurmak ve geliştirmek zaman alır. Her ev bir usta ekibi getirir, kral yanında durursa iş iki kat hızlanır, altınla hemen bitirilir.
- **Harita:** 4. günden başlayarak iki günde bir yeni bölge açılır, toplam altı bölge.
- **Ordu:** kışla zamanla asker yetiştirir. Askerler birliklere ayrılır, başlarına kahraman atanır ve savunacakları yere bayrak dikilir.
- **Gece:** süre dolunca kendiliğinden gelir. 2× düğmesi yalnız saati hızlandırır: akşam ve dalgalar erken gelir, toplama, inşaat ve üretim aynı hızda kalır. Ulu Ocak sönerse oyuncu aynı günü yeniden dener ya da baştan başlar.
- **On iki diyar:** Kor Diyarı (15 gün), Kavruk Çöl, Batık Göl, Köz Dağı, Gölge Ormanı, Eşik, Yel Adaları, Altın Bozkır, Billur Mağara, Zehir Bahçesi, Çarklı Şehir ve Boş Taht (20’şer gün). Her birinin kendi görünüşü, haritası, düşmanı, gece kuralı, üç patronu ve hikâyesi vardır. Son geceyi geçen oyuncu yenisine göç eder ya da “Sonsuz nöbet”te kalır. On ikinciden sonra yol daha zor bir turla baştan yürünür. Ana menüdeki “Diyarlar”dan istenen diyardan da başlanabilir.
- **Krallar Defteri:** geçilen her gece puan getirir (ocağın canı, surlar, asker kaybı, patron, kaçıncı deneme). Her diyarda üç yıldız ve üç rakip vardır; genel sıralamada hikâyenin kralları “efsane” diye yazılır. Arkadaşlar birbirinin `TAC-` kodunu ekler. Oyun claude.ai’de hesapla açıldıysa takma adını yazanlar ortak sırada da görünür.
- **Göçte taşınanlar:** kahramanlar (Ece, Boran, Mira, Kuzgun), ustalık yıldızları ve her göçte seçilen bir yadigâr. Köy her diyarda sıfırdan kurulur.
- **Mola:** üst sıradaki durdurma düğmesi oyunu dondurur. Oyuncu bir dakika dokunmazsa ya da uygulamadan çıkarsa oyun kendiliğinden durur. Ayarlar’dan kapatılır, gecenin elle başlaması da oradan seçilir.
- **Yönlendirme:** ilk gün adım adım öğretir. Sonraki günlerde görev şeridi ve yerdeki oklar sıradaki işi gösterir. Ayarlar’da “Nasıl oynanır” sayfası vardır.

## Çalıştırma

Derleme adımı yok. Klasörü herhangi bir statik sunucuyla aç:

```
cd son-tac && python3 -m http.server 8080
```

Dosyayı çift tıklayarak açmak çalışmaz, çünkü tarayıcı `file://` üzerinden modül yüklemez.

Parmağını sürükle ya da WASD ile yürü. Bilgisayarda M haritayı, O orduyu, E yanındaki yapıyı açar. İlerleme tarayıcıda (`localStorage`), claude.ai’de açıldıysa oyuncunun hesabındaki özel alanda da saklanır. “Kaydım” ekranındaki `SONTAC-` koduyla başka cihaza taşınır.

## Dosyalar

| Yol | İçerik |
| --- | --- |
| `js/veri.js` | Bütün denge: yapılar, düşmanlar, geceler, kartlar, zorluk eğrisi (`ZOR`) |
| `js/diyar.js`, `js/ote.js`, `js/diyarveri.js` | Diyarların görünüşü, haritası, düşmanları, geceleri, kuralları (`ote.js`: 7–12); yadigârlar |
| `js/senaryo.js` | İlk diyarın hikâyesi, öğretici, görevler, patron sahneleri |
| `js/diyarakis.js`, `js/hikaye/` | 2.–12. diyarların hikâye akışı ve metinleri |
| `js/goc.js` | Göç, yadigâr, ustalık ve diyar listesi ekranları |
| `js/defter.js`, `js/defterui.js` | Krallar Defteri: puan, yıldız, sıralama, arkadaş kodu ve ekranı |
| `js/bulut.js` | Kalıcı kayıt, yedek ve kayıt kodu |
| `js/oyun.js` | Oyun kuralları, savaş, kamera |
| `js/ekonomi.js` | Gün saati, üretim, geliştirme, pazar, bölgeler |
| `js/insaat.js` | İnşaat sırası, süreler, şantiyeler, ustalar |
| `js/ordu.js` | Kışla, birlikler, komutanlar, yerleştirme |
| `js/bolge.js` | Harita bölgeleri, yol bulma, kaynak türleri |
| `js/arayuz.js`, `js/panel.js`, `css/` | Arayüz; yapı, pazar, ordu ve harita ekranları |
| `js/motor.js`, `js/dunya.js`, `js/efekt.js` | Çizim motoru, dünya, efektler |
| `js/gorunus.js`, `js/boya.js`, `js/bitki.js` | Diyarların süsleri, renkleri ve bitkileri |
| `js/patron.js`, `js/otekural.js`, `js/yaratik.js` | Patronların yetenekleri, 7–12. diyarların gece kuralları, yaratık modelleri |
| `js/kiyafet.js` | Karakterlerin renkleri, saçları ve eklentileri |
| `js/ses.js`, `sfx/` | Ses |
| `tools/` | Modelleri paketleyen, ikonları çizen ve sesleri üreten betikler |

## Kaynaklar

- 3B modeller ve animasyonlar: [KayKit](https://kaylousberg.itch.io/), Kay Lousberg, CC0
- Çizim kitaplığı: [three.js](https://threejs.org/), MIT
- Yazı tipleri: Grenze Gotisch ve Alegreya Sans, SIL Open Font License. `kor-rakam` Alegreya Sans’ın eş boylu rakamlarıdır (`tools/rakam.py`), aynı lisansla
- Kapak, ilk diyarın hikâye resimleri ve kahraman portreleri yapay zekâ ile üretildi. Öbür diyarların resimleri oyunun kendi modellerinden çekildi (`tools/resim.mjs`, `tools/yuz.mjs`)
- Müzik ve sesler `tools/sesler.py` ile kodda sentezlendi
