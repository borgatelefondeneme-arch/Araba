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

### Plan (çekim) türleri. Bir bölüm 10-14 plan, 60-80 saniye

```js
{ t:'yer',   mekan, yazi? }                                   // mekânı göster, isteğe bağlı üst yazı ("Üç yıl önce")
{ t:'soz',   kim, duygu, soz, cekim, karsi?, karsiDuygu?, mekan, efekt?, muzik? }
{ t:'bakis', kim, duygu, karsi?, karsiDuygu?, mekan, cekim, efekt?, muzik? }  // sözsüz an, tepki, bakışma
{ t:'esya',  esya, yazi?, kimden?, soz?, kim?, efekt?, muzik? }        // nesne yakın çekimi; telefon ve mektupta yazi görünür
{ t:'ic',    kim, duygu, soz, mekan, cekim }                    // iç ses / dış ses, ağız oynamaz
```

- `duygu`: sakin | mutlu | ofkeli | uzgun | saskin | sinsi
- `cekim`: gogus | yakin | cokyakin | ikili (ekran çapraz bölünür, iki yüz) | gozler (iki çift göz, bakışma)
- `efekt`: yok | carpma (ani zum + vuruş) | flas | sarsinti | kalp (kalp atışı) | karart | yavas
- `muzik`: huzun | ask | gerilim | komedi | gizem | aksiyon | sus (sessizlik). Yalnız değiştiği planda yazılır.
- `esya`: telefon | mektup | yuzuk | anahtar | zarf | dosya | kolye | patik | saat | usb | foto

### Oyuncular (`oyuncu`)

| kod | kim |
|---|---|
| k_zumrut | 29, uzun dalgalı kestane saç, zümrüt yeşili saten bluz; başrol kadın |
| k_kot | 25, kısa siyah küt saç, çil, kot ceket; mahalle kızı |
| k_sari | 34, bal sarısı saç, beyaz ceket, kırmızı ruj; soğuk iş kadını |
| k_gozluk | 37, gözlük, at kuyruğu, gri ceket; doktor, avukat, polis |
| k_gul | 30, gül kurusu başörtüsü, bej trençkot; öğretmen, gazeteci, girişimci |
| k_bordo | 52, inci kolye, bordo ceket, saçında ak tutam; varlıklı aile büyüğü |
| k_nine | 70, oyalı beyaz yazma, mor hırka; anneanne, köy bilgesi |
| e_siyah | 33, kısa sakal, siyah takım; karizmatik erkek |
| e_haki | 28, kıvırcık saç, haki ceket, kaşında iz; içten, emekçi |
| e_kobalt | 27, taranmış kumral saç, kobalt palto, küpe; şımarık veliaht |
| e_kadife | 40, gözlük, kır düşmüş sakal, kadife ceket; doktor, öğretmen |
| e_deri | 42, kazınmış baş, keçi sakal, yüzünde iz, deri ceket; komiser ya da mafya |
| e_patron | 58, gür bıyık, kır saç, lacivert yelekli takım; patron, baba |
| e_dede | 72, kasket, ak sakal, örgü yelek; dede, esnaf |
| c_yagmur | 9, iki örgü, sarı yağmurluk; kız çocuğu (asla aşk hikâyesinde değil) |

### Mekânlar (`mekan`)

yali (yalı salonu, gece) | holding (cam ofis, gün batımı) | hastane (koridor, gece) | mahalle (yokuş sokak, sabah) | sahil (Boğaz kıyısı, akşam) | mutfak (mütevazı ev) | kapi (apartman kapısı, gece) | arasokak (yağmur sonrası, neon) | dugun (düğün salonu) | mahkeme (duruşma salonu) | araba (araç içi, gece) | teras (gün batımı) | avlu (taş ev avlusu, taşra) | yatakodasi (gece) | lokanta (fırın/lokanta, sabah) | metro (peron, gece) | depo (liman deposu, gece) | kulis (tiyatro kulisi)

## Modüller

- `js/ses.js` → `K.ses`: sentez müzik, efekt, ortam sesi, kayıtlı konuşma
- `js/sahne.js` → `K.sahne`: WebGL2 sahne motoru
- `js/konusma.js` → `K.konusma`: seslendirme (kayıt, Claude sesi, tarayıcı sesi)
- `js/oda.js` → `K.oda`: yazar odası, dil modeli zinciri
- `js/oynatici.js` → `K.oynatici`: bölüm oynatma
- `js/uygulama.js`: arayüz
- `vitrin/*.json`: hazır diziler, `ses/<dizi>/<bolum>_<plan no>.mp3`: kayıtlı replikler
