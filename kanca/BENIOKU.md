# Kanca

Telefonda çalışan Türkçe dikey dizi stüdyosu. Bir cümle yazılır; yapay zekâ yazar odası diziyi kurar, ilk bölümü yazar, beş yapay izleyiciye izletir, sıkıldıkları yerleri düzeltir. Bölüm, çizimli ve dudakları oynayan oyuncularla sesli olarak izlenir. Her bölüm bir soruyla biter; izleyici seçer ya da kendi kararını yazar, sıradaki bölüm o karara göre yazılır.

Sayfa `site/` klasöründedir ve derleme gerektirmez. claude.ai üzerinde yapıt (artifact) olarak yayımlanır; yazma işleri `window.claude` ile sayfayı açan kişinin hesabında çalışır. Bu bağlantı yoksa hazır diziler yine izlenir.

| Dosya | İşi |
|---|---|
| `site/js/sahne.js` | WebGL sahne: çekimler, dudak, göz kırpma, hava, efekt, yazılar |
| `site/js/oda.js` | Yazar odası istemleri: künye, bölüm, jüri, doktor, tek replik |
| `site/js/ses.js` | Anlık üretilen müzik, efekt ve ortam sesleri |
| `site/js/konusma.js`, `tts*.js` | Kayıtlı ses, tarayıcı içi Türkçe ses, yedekler |
| `site/js/oynatici.js`, `izle.js` | Bölüm akışı, karar kartı, canlı yazılan bölüm, video kaydı |
| `site/js/senaryo.js` | Çekim çekim düzenleme ve jüri eğrisi |
| `site/js/uygulama.js` | Ana ekran, yazar odası ekranı, dizi sayfası |
| `site/vitrin/*.json` | Hazır diziler |
| `SOZLESME.md` | Dizi, bölüm ve çekim biçimi |

Denemek için: `node test/sunucu.mjs 8123` ve `http://127.0.0.1:8123/site/`.
Sınamalar: `node test/akis_test.mjs`, `node test/ses_test.mjs`, `node test/vitrin_test.mjs`. `test/kopru.mjs` sayfayı bu makinedeki modele bağlar, `test/kumanda.mjs` elle deneme içindir.

## Sesler ve depoda olmayan dosya

Hazır dizilerin replikleri kayıtlıdır (`site/ses/`). Canlı yazılan bölümleri tarayıcının içinde çalışan küçük bir Türkçe ses modeli okur (`site/ses-model/`), ses dosyası hiçbir sunucuya gitmez.

`kadin.bin` ve `kadin.json` bu depoda yoktur: modelin kartı MIT diyor ama eğitim kayıtlarının kaynağını açıklamıyor (`site/ses-model/ATIF.txt`). Yeniden üretmek için `araclar/ses_modeli.py` kullanılır. Dosya yoksa kadın replikleri tarayıcının kendi sesine düşer.

Senaryolar, çizimler ve sesler yapay zekâ ile üretilmiştir.
