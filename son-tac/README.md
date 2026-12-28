# Son Taç

Telefonda tek parmakla oynanan 3B krallık kurma ve gece savunma oyunu. Kendi hikâyesi, adı ve karakterleri olan özgün bir oyundur.

- **Gündüz:** odun ve taş topla, ocağı büyüt, kule, sur, ev ve kışla kur.
- **Gece:** iskelet ordusunu kapıda tut. Ulu Ocak sönerse gece baştan oynanır.
- **Hikâye:** 15 gün, dört kahraman (Ece, Boran, Mira, Kuzgun), üç patron ve bir final. Sonra “Sonsuz nöbet” başlar.
- **Yönlendirme:** ilk gün adım adım öğretir. Sonraki günlerde görev şeridi ve yerdeki oklar sıradaki işi gösterir. Ayarlar’da “Nasıl oynanır” sayfası vardır.

## Çalıştırma

Derleme adımı yok. Klasörü herhangi bir statik sunucuyla aç:

```
cd son-tac && python3 -m http.server 8080
```

Dosyayı çift tıklayarak açmak çalışmaz, çünkü tarayıcı `file://` üzerinden modül yüklemez.

Parmağını sürükle ya da WASD ile yürü. İlerleme tarayıcıda (`localStorage`) saklanır.

## Dosyalar

| Yol | İçerik |
| --- | --- |
| `js/veri.js` | Bütün denge: yapılar, düşmanlar, geceler, kartlar, zorluk eğrisi (`ZOR`) |
| `js/senaryo.js` | Hikâye, öğretici, görevler, patron sahneleri |
| `js/oyun.js` | Oyun kuralları, savaş, kamera |
| `js/arayuz.js`, `css/` | Arayüz |
| `js/motor.js`, `js/dunya.js`, `js/efekt.js` | Çizim motoru, dünya, efektler |
| `js/ses.js`, `sfx/` | Ses |
| `tools/` | Modelleri paketleyen, ikonları çizen ve sesleri üreten betikler |

## Kaynaklar

- 3B modeller ve animasyonlar: [KayKit](https://kaylousberg.itch.io/), Kay Lousberg, CC0
- Çizim kitaplığı: [three.js](https://threejs.org/), MIT
- Yazı tipleri: Grenze Gotisch ve Alegreya Sans, SIL Open Font License
- Kapak, hikâye ve kahraman resimleri yapay zekâ ile üretildi
- Müzik ve sesler `tools/sesler.py` ile kodda sentezlendi
