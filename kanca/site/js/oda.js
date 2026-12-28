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
    c_yagmur: ['Yağmur', '9 yaşında kız çocuğu, iki örgü, sarı yağmurluk (yalnız aile ve sır hikâyelerinde, asla aşkta)']
  };
  const MEKAN = { yali: 'yalı salonu, gece, Boğaz manzarası', holding: 'cam duvarlı ofis katı, gün batımı', hastane: 'hastane koridoru, gece', mahalle: 'yokuşlu mahalle sokağı, sabah', sahil: 'Boğaz kıyısı, akşam', mutfak: 'mütevazı ev mutfağı', kapi: 'apartman kapısı önü, gece', arasokak: 'yağmurlu ara sokak, neon', dugun: 'düğün salonu', mahkeme: 'duruşma salonu', araba: 'arabanın içi, gece', teras: 'şehir manzaralı teras, gün batımı', avlu: 'taş evin avlusu, taşra', yatakodasi: 'yatak odası, gece', lokanta: 'fırın ve lokanta, sabah', metro: 'metro peronu, gece', depo: 'liman deposu, gece', kulis: 'tiyatro kulisi, aynalar' };
  const DUYGU = ['sakin', 'mutlu', 'ofkeli', 'uzgun', 'saskin', 'sinsi'], CEKIM = ['gogus', 'yakin', 'cokyakin', 'ikili', 'gozler'], EFEKT = ['yok', 'carpma', 'flas', 'sarsinti', 'kalp', 'karart', 'yavas'], MUZIK = ['huzun', 'ask', 'gerilim', 'komedi', 'gizem', 'aksiyon', 'sus'], ESYA = ['telefon', 'mektup', 'yuzuk', 'anahtar', 'zarf', 'dosya', 'kolye', 'patik', 'saat', 'usb', 'foto'], SES = ['ince', 'orta', 'kalin', 'yasli', 'cocuk'];
  const TUR = { ask: 'Aşk', sir: 'Sır', intikam: 'İntikam', gerilim: 'Gerilim', komedi: 'Komedi', aile: 'Aile', fantastik: 'Fantastik' };

  const DIL = `TÜRKÇE KURALLARI (en önemli bölüm, her replikte uygula):
- Konuşma dili yaz. Zamiri düşür, devrik kur, yarım bırak, lafı kes. "Ben sana güvendim ve sen beni aldattın" değil, "Güvendim sana. Güvendim ya."
- Çeviri kokan cümle yasak. "Bunu yapmak zorunda değilsin, biliyorsun" değil, "Yapma. Mecbur musun?"
- Duygunun adını söyletme, davranışını yazdır. "Çok kızgınım" değil, "Anahtarı bırak. Masaya."
- Herkesin bildiğini anlattırma. "Sen üç yıl önce ölen abimin karısısın" değil, "Abim seni bana emanet etti."
- Şiirsel kalıp yok. "Kalbimdeki fırtına" değil, "Üç gecedir uyumadım."
- "Tanrım", "Aman Allah'ım", "Bu inanılmaz", "Neler oluyor", "Sen... sen kimsin?" yok. Karşısındakinin adını her cümlede söyletme.
- Herkes farklı konuşur: kapıcı "Abla, ben bu işi beğenmedim" der, avukat "İmzadan önce okuyun" der. Yaş, sınıf, memleket cümlede duyulsun.
- Replik 3-9 kelime. En çok 11. Bir kişi üst üste en çok iki replik.`;
  const AHLAK = `SINIRLAR: Aşk yalnız yetişkinler arasında ve karşılıklı. Şiddet, taciz, zorla evlilik romantik gösterilmez. Gerçek kişi, marka, parti adı yok. Cinsellik, ayrıntılı şiddet ve kendine zarar yok. Kullanıcının fikri bunları isterse, aynı gerilimi koruyan temiz bir hikâyeye çevir; bunu metinde açıklama.`;

  const oyuncuListe = () => Object.entries(OYUNCU).map(([k, v]) => `${k}: ${v[1]}`).join('\n');
  const mekanListe = () => Object.entries(MEKAN).map(([k, v]) => `${k} (${v})`).join(', ');

  function istemKunye(fikir, { tur, basrol } = {}) {
    return `Sen Türkiye'nin en çok izlenen dikey dizilerinin baş yazarısın. Telefonda izlenen, bölümü 60-80 saniye süren bir dizi kuracaksın. İzleyici her bölümün sonunda ne olacağına kendisi karar verecek.

FİKİR: """${fikir.slice(0, 600)}"""
${tur && TUR[tur] ? `TÜR: ${TUR[tur]}\n` : ''}${basrol ? `BAŞROLÜN ADI: ${basrol.slice(0, 40)}\n` : ''}
NASIL DÜŞÜN (yazmadan önce, içinden):
1. Bu fikrin akla ilk gelen halini at. İkinciyi de at. Üçüncüden başla: gerçek bir Türk ailesinde, mahallesinde, işyerinde olabilecek kadar somut.
2. Motoru bul: başkahraman iki şeyi aynı anda isteyemez hale gelmeli (aşk ile aile, doğru ile sadakat, para ile onur). Bu gerilim on bölüm bitmemeli.
3. Karşı tarafın haklı bir sebebi olsun. Karikatür kötü yok.
4. Sezonun son sırrını önce bul, sonra ipuçlarını geriye doğru yerleştir.
5. Başlık iki ya da üç kelime olsun, somut bir nesne ya da durum söylesin, akılda kalsın. Klişe başlık yok (Kader, Yalan, İhanet, Gölge, Sessiz Çığlık gibi).

${AHLAK}

OYUNCU KADROSU (karakterlere en uygun olanı ver, her oyuncu en çok bir kez):
${oyuncuListe()}

ÇIKTI: Yalnız JSON satırları. Her satır tek başına geçerli bir JSON nesnesi. Başka hiçbir şey yazma, kod bloğu açma. Sıra tam böyle:
{"tip":"dizi","baslik":"...","slogan":"en çok 9 kelime, merak uyandıran","ozet":"2 cümle, izleyiciye anlatır gibi, sonu söyleme","tur":"${Object.keys(TUR).join('|')}","tema":"huzun|ask|gerilim|komedi|gizem|aksiyon"}
sonra 3 ile 5 arası karakter, başrol ilk sırada:
{"tip":"kisi","ad":"yalnız ön ad ya da lakap","oyuncu":"kod","rol":"en çok 4 kelime, başrole yakınlığı ya da işi (ör. Defne'nin babası)","istek":"ne istiyor, 1 cümle","sir":"kimsenin bilmediği, 1 cümle","ses":"${SES.join('|')}","konusma":"nasıl konuşur: söz alışkanlığı, ağzı, ritmi; 1 cümle"}
sonra tam 10 bölümlük harita, her biri bir öncekinin sonucu olsun, her bölümde bir şey geri dönülmez biçimde değişsin:
{"tip":"yay","no":1,"baslik":"2-4 kelime","olay":"1 cümle, somut eylem","kanca":"bölüm sonunda havada kalan soru, 1 cümle"}`;
  }

  const kisiSatir = k => `- ${k.ad} (${(OYUNCU[k.oyuncu] || ['', ''])[1].split(',')[0]}; ${k.rol}). İster: ${k.istek} Sırrı: ${k.sir}${k.konusma ? ' Konuşması: ' + k.konusma : ''}`;
  const planMetin = (p, i) => { const n = i == null ? '' : `${i + 1}. `; if (p.t === 'yer') return `${n}[${p.mekan}${p.yazi ? ', yazı: ' + p.yazi : ''}]`; if (p.t === 'esya') return `${n}[yakın çekim: ${p.esya}${p.kimden ? ', gönderen: ' + p.kimden : ''}${p.yazi ? ', yazan: "' + p.yazi + '"' : ''}]${p.soz ? ' ' + p.kim + ': ' + p.soz : ''}`; if (p.t === 'bakis') return `${n}[${p.kim}${p.karsi ? ' ve ' + p.karsi : ''} bakar, ${p.duygu}]`; return `${n}${p.kim}${p.t === 'ic' ? ' (iç ses)' : ''} [${p.duygu}]: ${p.soz}`; };
  const yolListe = yol => { const r = []; for (let i = 1; i <= yol.length; i++) r.push(yol.slice(0, i)); return r; };
  const yolSecim = (dizi, yol) => { if (yol.length < 2) return null; const o = dizi.bolumler[yol.slice(0, -1)], h = yol.slice(-1); return o && o.son ? o.son[h] || (o.son.ozel || {})[h] || null : null; };

  function istemBolum(dizi, yol) {
    const no = yol.length, onceki = yolListe(yol.slice(0, -1)).map(y => ({ y, b: dizi.bolumler[y] })).filter(x => x.b), sec = yolSecim(dizi, yol), son = onceki[onceki.length - 1], harita = dizi.yay.slice(Math.max(0, no - 1), no + 2);
    return `Sen Türkiye'nin en çok izlenen dikey dizilerinin senaristi ve yönetmenisin. "${dizi.baslik}" dizisinin ${no}. bölümünü çekim çekim yazacaksın. Bölüm telefonda, dikey ekranda, 60-80 saniye sürecek. İzleyicinin parmağı ekranda; sıkıldığı anda kaydırır.

DİZİ: ${dizi.ozet}
KARAKTERLER:
${dizi.kadro.map(kisiSatir).join('\n')}

SEZON HARİTASI (yön verir; izleyicinin seçimi haritayla çelişirse seçim kazanır):
${harita.map(y => `${y.no}. ${y.baslik}: ${y.olay} Kanca: ${y.kanca}`).join('\n')}
${onceki.length ? `\nŞİMDİYE KADAR:\n${onceki.map(x => `${x.y.length}. bölüm "${x.b.baslik}": ${x.b.hatirla || ''}`).join('\n')}\n\nBİR ÖNCEKİ BÖLÜMÜN SON ANLARI:\n${son.b.planlar.slice(-5).map(p => planMetin(p)).join('\n')}\n` : ''}${sec ? `\nİZLEYİCİNİN KARARI: "${sec.etiket}"${sec.yon ? ` (yön: ${sec.yon})` : ''}\nBu karar ilk 5 saniyede gerçekleşsin ve hemen beklenmedik bir bedeli ya da ödülü olsun. İzleyici "bunu ben yaptım" desin.\n` : ''}
BÖLÜMÜ KUR (yazmadan önce, içinden):
1. Önce son planı bul: cevapta değil soruda kesen bir görüntü ya da söz. Tür örnekleri: ifşa, beklenmeyen kişinin gelişi, imkânsız seçim, geri sayım, kulak misafiri, yarım itiraf, çekmeceden çıkan nesne, güç dönüşü.
2. İlk plan 3 saniyede soru doğursun. Selamlaşma, manzara anlatımı, "geçen bölümde" yok. Olayın ortasından gir.
3. Ortada tek bir büyük ters köşe olsun, ipucu daha önce gösterilmiş olsun.
4. Sahnede herkes bir şey istesin ve kimse ne istediğini doğrudan söylemesin. En az bir an sözsüz geçsin: bir nesne, bir bakış, yarım kalan bir hareket.
5. En büyük söz söylenmeden hemen önce müziği sustur ("muzik":"sus").
6. SADE TUT: tek olay, tek hat. İzleyici diziyi ilk kez görüyor ve telefonda; kim kime ne yapıyor, beşinci çekimde anlamış olsun. ${no === 1 ? 'İlk bölümde en çok 3 karakter konuşsun, gerisi sonra gelsin. ' : 'Bölümde en çok 3 karakter konuşsun. '}Yakınlığı hitapla duyur (anne, abi, kayınço, hocam). Her çekim bir öncekinin sonucu ya da cevabı olsun; tesadüfen tam zamanında gelen mesaj ya da kişi olmasın.
7. Mekân ya da zaman değişince önce {"t":"yer"} çekimi koy; "yazi" ile söyle ("Aynı akşam"). Biri sahneye giriyorsa girişini duyur (kapı, ayak sesi, bir söz).
8. Bitince baştan sona oku: her replik bir öncekine cevap mı, kim neyi biliyor tutarlı mı, bir yabancı bunu anlar mı? Anlamazsa kes, sadeleştir.

${DIL}

${AHLAK}

ÇEKİM TÜRLERİ (11-14 çekim yaz; bütün "soz" metinlerinin toplamı en çok 620 harf):
{"t":"soz","kim":"ad","duygu":"D","soz":"replik","cekim":"C","mekan":"M"} konuşan kişi. Karşıdakini de görmek için "karsi":"ad","karsiDuygu":"D" ekle ve "cekim":"ikili" yap.
{"t":"bakis","kim":"ad","duygu":"D","cekim":"C","mekan":"M"} sözsüz tepki. İki kişi göz göze gelirse "karsi","karsiDuygu" ekle ve "cekim":"gozler" yap (bölümde en çok bir kez).
{"t":"ic","kim":"ad","duygu":"D","soz":"...","cekim":"C","mekan":"M"} iç ses, bölümde en çok iki kez.
{"t":"esya","esya":"E","mekan":"M"} nesne yakın çekimi. telefon ve mektup için "yazi":"ekranda ya da kâğıtta yazan, en çok 60 harf", telefon için "kimden":"rehberdeki ad".
{"t":"yer","mekan":"M"} mekânı göster; gerekirse "yazi":"Üç yıl önce" gibi üst yazı. En çok iki kez.
İsteğe bağlı: "efekt" (${EFEKT.slice(1).join(', ')}; carpma en çok iki kez) ve "muzik" (${MUZIK.join(', ')}; yalnız değiştiği çekimde).
D: ${DUYGU.join(', ')}. C: gogus, yakin, cokyakin, ikili, gozler. Çekimleri değiştir, art arda üç aynı ölçek olmasın.
E: ${ESYA.join(', ')}.
M: ${mekanListe()}. Bölümde en çok 3 mekân. Yalnız bu kodları kullan.
"kim" ve "karsi" yalnız karakter listesindeki adlar olabilir. Listede olmayan biri görünmez; telefonda sesi ya da mesajı duyulabilir.

ÇIKTI: Yalnız JSON satırları, her satır tek nesne, başka hiçbir şey yazma, kod bloğu açma. Sıra:
{"tip":"bolum","baslik":"2-4 kelime"}
çekimler, her biri kendi satırında
{"tip":"son","soru":"ikilem, izleyiciye sorulur, en çok 9 kelime","a":{"etiket":"en çok 5 kelime, eylem","yon":"bu seçilirse ne olur, 1 cümle"},"b":{"etiket":"en çok 5 kelime, eylem","yon":"1 cümle"}}
İki seçenek de çekici ve bedelli olsun; biri "doğru" gibi durmasın, ikisi bambaşka bölümlere açılsın.
{"tip":"hatirla","metin":"bu bölümde değişen her şey, 2 cümle; sırlar ve kimin neyi bildiği dahil"}`;
  }

  const JURI = [['Gülten', '54, Denizli, akşam dizilerini kaçırmaz, duyguyu hemen anlar, saçmalığa gelemez'], ['Emirhan', '19, İzmir, video kaydırır, ilk üç saniyede karar verir'], ['Selin', '31, İstanbul, ofiste çalışır, klişe görünce çıkar'], ['Hakan', '42, Ankara, taksici, gerilim ve ters köşe sever, mantık hatası yakalar'], ['Nisa', '24, Konya, öğretmen adayı, karakterlere bağlanmak ister']];
  const istemJuri = (dizi, b) => `Bir dikey dizi bölümünü beş ayrı izleyicinin gözünden, çekim çekim izle. Kibar olma, dürüst ol. Sıradan bir bölüm 5-6 alır, 9 nadirdir.
İZLEYİCİLER: ${JURI.map(j => `${j[0]} (${j[1]})`).join('; ')}.
DİZİ: ${dizi.baslik}. ${dizi.ozet}
BÖLÜM "${b.baslik}":
${b.planlar.map(planMetin).join('\n')}
SON SORU: ${b.son.soru} A) ${b.son.a.etiket} B) ${b.son.b.etiket}

Şunlara bak: ilk çekim soru doğuruyor mu; hangi replik kitap gibi, çeviri gibi ya da herkesin söyleyebileceği türden; nerede tahmin edilebilir; nerede mantık kopuyor; son çekim "devamı nerede" dedirtiyor mu.
Yalnız şu JSON'u yaz:
{"egri":[${b.planlar.length} tam sayı, 0-100, her çekimde ortalama ilgi],"izleyici":[{"ad":"Gülten","puan":0-10,"kacis":çekim no ya da null,"yorum":"kendi ağzından, en çok 14 kelime"}, ... beş kişi],"sorun":[{"no":çekim no,"neden":"en çok 10 kelime","oneri":"somut düzeltme, en çok 15 kelime"}]}
"sorun" en çok 5 tane, en zararlıdan başla. Bölüm gerçekten iyiyse az yaz.`;
  const istemDoktor = (dizi, b, j) => `Sen senaryo doktorusun. "${dizi.baslik}" dizisinin bir bölümünü beş izleyici izledi, sıkıldıkları yerleri söyledi. Yalnız gereken çekimleri düzelt, iyi olana dokunma.
KARAKTERLER:
${dizi.kadro.map(kisiSatir).join('\n')}
BÖLÜM "${b.baslik}" (her satır bir çekim, JSON):
${b.planlar.map((p, i) => `${i + 1}: ${JSON.stringify(p)}`).join('\n')}
SON: ${JSON.stringify(b.son)}
İZLEYİCİ NOTLARI:
${j.sorun.map(s => `- ${s.no}. çekim: ${s.neden} Öneri: ${s.oneri}`).join('\n')}
${j.izleyici.map(z => `- ${z.ad} (${z.puan}/10): ${z.yorum}`).join('\n')}

${DIL}

${AHLAK}
Kurallar: çekim biçimi, kodlar ve karakter adları aynen kalır. Toplam konuşma uzamasın. İzleyicinin anlamadığı yeri açıklama ekleyerek değil, sadeleştirerek düzelt. Bir değişiklik ötekilerle çelişmesin; gerekiyorsa komşu repliği de düzelt.
ÇIKTI: Yalnız JSON satırları, başka hiçbir şey yazma:
{"no":4,"plan":{...çekimin tamamı...}} değiştirmek için
{"no":4,"sil":true} çıkarmak için
{"no":4,"sonra":{...yeni çekim...}} 4'ten sonra eklemek için
{"son":{...}} yalnız son soru değişecekse`;
  const istemSatir = (dizi, b, i, istek) => `"${dizi.baslik}" dizisinin bir bölümünde tek bir çekimi yeniden yazacaksın.
KARAKTERLER:
${dizi.kadro.map(kisiSatir).join('\n')}
BÖLÜM:
${b.planlar.map(planMetin).join('\n')}
DEĞİŞECEK ÇEKİM (${i + 1}. sıra): ${JSON.stringify(b.planlar[i])}
İSTEK: """${(istek || 'Daha gerçek, daha keskin, daha az beklenen bir hale getir.').slice(0, 300)}"""
${DIL}
${AHLAK}
Kodlar: duygu ${DUYGU.join(', ')}; cekim ${CEKIM.join(', ')}; efekt ${EFEKT.join(', ')}; esya ${ESYA.join(', ')}.
Üç farklı seçenek yaz; üçü gerçekten farklı olsun. Yalnız JSON satırları, her satırda çekimin tamamı, aynı alanlarla:
{"plan":{...}}`;

  /* --- temizlik: modelin çıktısını sözleşmeye oturtur --- */
  const kisalt = (s, n) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
  const sade = s => String(s || '').toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z_]/g, '');
  const sec = (l, v, y) => { const q = sade(v); return l.find(x => x === q) || l.find(x => q && (x.startsWith(q) || q.startsWith(x))) || y; };
  const DUYGU_ES = { kizgin: 'ofkeli', sinirli: 'ofkeli', korku: 'saskin', korkmus: 'saskin', gergin: 'ofkeli', endiseli: 'uzgun', soguk: 'sakin', kararli: 'sakin', alayci: 'sinsi', umutlu: 'mutlu' };
  const duyguT = d => DUYGU.includes(d) ? d : DUYGU_ES[sade(d)] || sec(DUYGU, d, 'sakin');
  const kisiBul = (dizi, ad) => { if (!ad) return null; const q = sade(ad); return dizi.kadro.find(k => k.ad === ad) || dizi.kadro.find(k => sade(k.ad) === q) || dizi.kadro.find(k => q && (sade(k.ad).startsWith(q) || q.startsWith(sade(k.ad)))) || null; };
  function planTemiz(p, dizi, onceki) {
    if (!p || typeof p !== 'object') return null; let t = String(p.t || p.tip || ''); if (!['yer', 'soz', 'bakis', 'esya', 'ic'].includes(t)) t = p.esya ? 'esya' : p.soz ? 'soz' : p.kim ? 'bakis' : p.mekan ? 'yer' : ''; if (!t) return null;
    const r = { t }, k = kisiBul(dizi, p.kim), k2 = kisiBul(dizi, p.karsi); r.mekan = sec(Object.keys(MEKAN), p.mekan, onceki ? onceki.mekan : 'mutfak');
    if (t === 'yer') { if (p.yazi) r.yazi = kisalt(p.yazi, 40); }
    else if (t === 'esya') { r.esya = sec(ESYA, p.esya, 'zarf'); if (p.yazi) r.yazi = kisalt(p.yazi, 90); if (p.kimden) r.kimden = kisalt(p.kimden, 24); if (p.soz && k) { r.kim = k.ad; r.soz = kisalt(p.soz, 120); } if (r.esya === 'telefon' && !r.yazi) r.yazi = '…'; }
    else { if (!k) return null; r.kim = k.ad; r.duygu = duyguT(p.duygu); r.cekim = sec(CEKIM, p.cekim, 'yakin'); if (t !== 'bakis') { r.soz = kisalt(p.soz, 140); if (!r.soz) return null; } if (k2 && k2 !== k) { r.karsi = k2.ad; r.karsiDuygu = duyguT(p.karsiDuygu); } if (!r.karsi && (r.cekim === 'ikili' || r.cekim === 'gozler')) r.cekim = r.cekim === 'gozler' ? 'cokyakin' : 'yakin'; if (r.cekim === 'gozler' && t !== 'bakis') r.cekim = 'ikili'; }
    const ef = p.efekt && sec(EFEKT, p.efekt, 'yok'); if (ef && ef !== 'yok') r.efekt = ef; const m = p.muzik && sec(MUZIK, p.muzik, ''); if (m) r.muzik = m; return r;
  }
  const secenekT = (s, y) => ({ etiket: kisalt(s && s.etiket || y, 42), yon: kisalt(s && s.yon || '', 220) });
  const sonTemiz = s => ({ soru: kisalt(s && s.soru || 'Sence ne yapmalı?', 80), a: secenekT(s && s.a, 'Gerçeği söyle'), b: secenekT(s && s.b, 'Sus ve bekle') });
  function kunyeTemiz(d) {
    const k = [], kul = new Set(); for (const x of d.kadro) { let o = sec(Object.keys(OYUNCU), x.oyuncu, null); if (!o || kul.has(o)) o = Object.keys(OYUNCU).find(q => !kul.has(q) && q !== 'c_yagmur' && (!x.oyuncu || q[0] === String(x.oyuncu)[0])) || Object.keys(OYUNCU).find(q => !kul.has(q)); if (!o || !x.ad || k.length >= 6) continue; kul.add(o); k.push({ ad: kisalt(x.ad, 22), oyuncu: o, rol: kisalt(x.rol, 60), istek: kisalt(x.istek, 200), sir: kisalt(x.sir, 220), ses: sec(SES, x.ses, 'orta'), konusma: kisalt(x.konusma, 200) }); }
    return { id: d.id || 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), baslik: kisalt(d.baslik || 'Adsız dizi', 40), slogan: kisalt(d.slogan, 90), ozet: kisalt(d.ozet, 400), tur: sec(Object.keys(TUR), d.tur, 'sir'), tema: sec(MUZIK.slice(0, 6), d.tema, 'gizem'), kadro: k, yay: d.yay.slice(0, 12).map((y, i) => ({ no: i + 1, baslik: kisalt(y.baslik, 40), olay: kisalt(y.olay, 240), kanca: kisalt(y.kanca, 200) })), bolumler: {} };
  }

  /* --- model çağrısı --- */
  let ornek; const sampleAl = async () => { if (ornek !== undefined) return ornek; try { ornek = kok.claude && kok.claude.use ? await kok.claude.use('sample') : null; } catch { ornek = null; } return ornek; };
  /* Satır satır JSON akışı: her tamamlanan satır için satir(nesne) çağrılır */
  async function akis(istem, { seviye = 'default', caba, sinyal, satir, dusun }) {
    const f = await sampleAl(); if (!f) throw { code: 'yok' }; let kalan = '', ilk = true;
    const ye = l => { l = l.trim().replace(/^```\w*|```$/g, '').replace(/,\s*$/, '').trim(); if (!l || l[0] !== '{') return; let v; try { v = JSON.parse(l); } catch { try { v = JSON.parse(l.replace(/[\u201c\u201d]/g, '"').replace(/,\s*}/g, '}')); } catch { return; } } satir(v); };
    const o = { modelTier: seviye, cache: false, onText: ({ delta }) => { if (ilk) { ilk = false; dusun && dusun(false); } kalan += delta; const l = kalan.split('\n'); kalan = l.pop(); l.forEach(ye); } }; if (caba) o.effort = caba; if (sinyal) o.signal = sinyal; dusun && dusun(true); const r = await f(istem, o); if (ilk && r && r.text) r.text.split('\n').forEach(ye); else if (kalan.trim()) ye(kalan); return r;
  }

  async function kunye(fikir, { tur, basrol, sinyal, olay = () => { } } = {}) {
    const d = { kadro: [], yay: [] }; await akis(istemKunye(fikir, { tur, basrol }), { seviye: 'complex', sinyal, dusun: b => olay('dusun', b), satir: v => { if (v.tip === 'dizi' || (v.baslik && v.ozet)) { Object.assign(d, v); olay('dizi', v); } else if (v.tip === 'kisi' || v.oyuncu) { d.kadro.push(v); olay('kisi', { ...v, oyuncu: sec(Object.keys(OYUNCU), v.oyuncu, null) }); } else if (v.tip === 'yay' || v.kanca) { d.yay.push(v); olay('yay', v); if (d.yay.length === 3 && d.kadro.length > 1) olay('yeter', { ...kunyeTemiz(d), fikir }); } } });
    if (!d.baslik || d.kadro.length < 2 || !d.yay.length) throw { code: 'eksik' }; const r = kunyeTemiz(d); r.fikir = fikir; return r;
  }
  async function bolum(dizi, yol, { sinyal, olay = () => { }, caba = 'medium' } = {}) {
    const b = { baslik: '', planlar: [], son: null, hatirla: '' }; const y = await akis(istemBolum(dizi, yol), { seviye: 'complex', caba, sinyal, dusun: x => olay('dusun', x), satir: v => { if (v.tip === 'bolum') { b.baslik = kisalt(v.baslik, 40); olay('baslik', b.baslik); } else if (v.tip === 'son' || (v.soru && v.a)) { b.son = sonTemiz(v); olay('son', b.son); } else if (v.tip === 'hatirla') b.hatirla = kisalt(v.metin || v.hatirla, 500); else { const p = planTemiz(v, dizi, b.planlar[b.planlar.length - 1]); if (p && b.planlar.length < 18) { b.planlar.push(p); olay('plan', p, b.planlar.length - 1); } } } });
    if (b.planlar.length < 5 || (y && y.truncated && !b.son)) throw { code: 'eksik' }; b.baslik = b.baslik || `${yol.length}. bölüm`; b.son = b.son || sonTemiz(null); b.hatirla = b.hatirla || b.planlar.filter(p => p.soz).slice(-4).map(p => `${p.kim}: ${p.soz}`).join(' '); return b;
  }
  async function juri(dizi, b, { sinyal } = {}) {
    const f = await sampleAl(); if (!f) throw { code: 'yok' }; const o = { modelTier: 'default', effort: 'low', cache: false }; if (sinyal) o.signal = sinyal; const v = await f.json(istemJuri(dizi, b), o); const n = b.planlar.length, sy = (x, a, u, y) => Number.isFinite(+x) && x !== null ? Math.max(a, Math.min(u, Math.round(+x))) : y; const e = Array.isArray(v.egri) ? v.egri : [];
    const j = { egri: b.planlar.map((_, i) => sy(e[i], 0, 100, sy(e[i - 1], 0, 100, 60))), izleyici: (Array.isArray(v.izleyici) ? v.izleyici : []).slice(0, 5).map(z => ({ ad: kisalt(z.ad, 20), puan: sy(z.puan, 0, 10, 6), kacis: z.kacis ? sy(z.kacis, 1, n, null) : null, yorum: kisalt(z.yorum, 140) })), sorun: (Array.isArray(v.sorun) ? v.sorun : []).slice(0, 5).map(s => ({ no: sy(s.no, 1, n, 1), neden: kisalt(s.neden, 120), oneri: kisalt(s.oneri, 160) })) }; j.puan = j.izleyici.length ? Math.round(j.izleyici.reduce((a, z) => a + z.puan, 0) / j.izleyici.length * 10) / 10 : null; return j;
  }
  async function doktor(dizi, b, j, { sinyal, olay = () => { } } = {}) {
    const deg = new Map(), sil = new Set(), ek = new Map(); let son = null; await akis(istemDoktor(dizi, b, j), { seviye: 'complex', caba: 'medium', sinyal, dusun: x => olay('dusun', x), satir: v => { const i = +v.no - 1; if (v.son) { son = sonTemiz(v.son); return; } if (!(i >= 0 && i < b.planlar.length)) return; if (v.sil) { sil.add(i); olay('sil', i); } else if (v.plan) { const p = planTemiz(v.plan, dizi, b.planlar[i]); if (p) { deg.set(i, p); olay('degis', p, i); } } else if (v.sonra) { const p = planTemiz(v.sonra, dizi, b.planlar[i]); if (p) { ek.set(i, [...(ek.get(i) || []), p]); olay('ekle', p, i); } } } });
    const pl = []; b.planlar.forEach((p, i) => { if (!sil.has(i)) pl.push(deg.get(i) || p); if (ek.has(i)) pl.push(...ek.get(i)); }); if (pl.length < 6) return b; return { ...b, planlar: pl.slice(0, 18), son: son || b.son, duzeltme: deg.size + sil.size + ek.size };
  }
  async function satir(dizi, b, i, istek, { sinyal } = {}) { const r = []; await akis(istemSatir(dizi, b, i, istek), { seviye: 'complex', caba: 'low', sinyal, satir: v => { const p = planTemiz(v.plan || v, dizi, b.planlar[i]); if (p && r.length < 3) r.push(p); } }); if (!r.length) throw { code: 'eksik' }; return r; }

  const FIKIR = ['Defne ölen annesinin telefonuna her gece kayıt atar. Bir gece cevap gelir.', 'Kapıcının kızı, on bir yıldır boş duran dairenin aidatını babasının ödediğini bulur.', 'Yalıdaki bakıcı, holdingin bir gecede kendi adına geçtiğini öğrenir.', 'Düğün kameramanı, kurguda üç yıl önce ölen abisini görür.', 'Kadın taksicinin her perşembeki yolcusu, eski davasının tek tanığıdır.', 'Boşandığını herkesten gizleyen çift aynı terfiye oynar.', 'Metro görevlisine, içinde kendi çocukluk fotoğrafı olan bir çanta gelir.', 'Ünlü oyuncu kaybolur, dublörü otuz gün onun hayatını oynar.', 'Karşı balkondan gelen ışık mesajı şunu söyler: Evindekine güvenme.', 'Fırıncı her sabah bir kararını geri alabilir. Her seferinde biri onu unutur.', 'Küs iki kuzen, miras için mahalle kulübünü bir sezonda kurtarmak zorundadır.', 'Gece nöbetindeki hemşire, kimliksiz hastanın cebinde kendi adını bulur.', 'Kız istemeye gelenler aslında Zehra\'nın şirketinin peşindedir. Zehra bunu biliyordur.', 'Apartmanın WhatsApp grubuna her gece on ikide, ertesi gün olacak bir şey yazılır.', 'Emekli öğretmen, eski öğrencisinin hazırladığı mükemmel soygunun planında kendi ders notlarını tanır.', 'İkinci el dükkânından alınan palto cebinden bir nikâh davetiyesi çıkar: damat, kızın babasıdır.', 'Anneannesinin yemek defterindeki tarifler aslında birer adrestir.', 'Sınav gözetmeni, kopya çeken öğrencinin kâğıdında kendi imzasını görür.', 'Boğaz vapurunda her sabah aynı koltuğa bırakılan çay, bir gün iki bardak olur.', 'Mahallenin en tatlı dedesi vefat eder. Cenazesine üç ayrı aile gelir.', 'Yeni gelin, kayınvalidesinin gizlice üniversite okuduğunu fark eder.', 'Kayıp ilanındaki kedi, üç farklı evde üç farklı isimle yaşıyordur. Evlerden biri boştur.'];
  kok.K.oda = { OYUNCU, MEKAN, DUYGU, CEKIM, EFEKT, MUZIK, ESYA, TUR, SES, FIKIR, JURI, hazir: async () => !!(await sampleAl()), kunye, bolum, juri, doktor, satir, planTemiz, sonTemiz, planMetin, yolSecim, yolListe, kisiBul, _istem: { istemKunye, istemBolum, istemJuri, istemDoktor, istemSatir } };
  if (typeof module !== 'undefined') module.exports = kok.K.oda;
}
