# Turbo Köy tanıtım filmi

- `turbo-koy-yatay.mp4`: 60 saniye, 1920x1080, 60 FPS (YouTube, site, sunum)
- `turbo-koy-dikey.mp4`: 20 saniye, 1080x1920, 60 FPS (Reels, TikTok, Shorts)
- `kapak-yatay.jpg`, `kapak-dikey.jpg`: kapak görselleri

Görüntünün tamamı oyunun kendi 3D sahnesinden, en yüksek grafik ayarında ve sahte saatle kare kare çekildi.
Müzik ve efektler oyunun kendi dosyalarıdır; yalnız geçiş ve vurgu sesleri (hışırtı, gümbürtü, patlama kuyruğu, yükselen ses, siren) kodla üretildi.

## Yeniden üretmek

Çekim kodu `kaynak/` klasöründedir, oyunun dosyalarına dokunmaz.

    node tanitim/kaynak/motor.mjs --fps 60                  # yatay çekimler (dist/tanitim)
    node tanitim/kaynak/motor.mjs --dikey --fps 60          # dikey çekimler
    PY=python3 node tanitim/kaynak/yap.mjs yatay            # kurgu + ses + yazı
    PY=python3 node tanitim/kaynak/yap.mjs dikey

Gerekenler: Node 20+, Playwright + Chromium, ffmpeg, Python'da numpy, scipy, soundfile, librosa.

- `planlar.mjs`: bütün çekimler (bölüm, araba, kamera, rakipler)
- `kurgu.mjs`: zaman çizelgesi, yazılar, müzik ve efekt vuruşları (145 BPM ızgarası)
- `sahne.js`: oyunu film için kuran katman, `ses.py`: ses miksi, `yazi.js`: yazılar ve bitiş kartı
