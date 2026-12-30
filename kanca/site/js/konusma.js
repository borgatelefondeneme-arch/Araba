/* Kanca konuşma: her repliği en iyi kaynaktan okur.
   Sıra: kayıtlı ses (vitrin) -> sayfanın kendi Türkçe ses motoru (K.tts) -> tarayıcının sesi -> sessiz, altyazılı. */
{
  const ayar = { ses: true };
  const metinTemiz = s => String(s || '').replace(/[“”"«»]/g, '').replace(/…/g, '...').replace(/\s+/g, ' ').trim();
  const sureTahmin = (m, d) => { const n = metinTemiz(m), h = n.length, dur = (n.match(/[.,!?;:]/g) || []).length; const hiz = { ofkeli: .92, mutlu: .95, saskin: .95, korkmus: .94, uzgun: 1.18, sinsi: 1.08 }[d] || 1; return Math.max(.9, (h * .064 + dur * .16 + .25) * hiz); };
  /* anlatıcı kadroda yoktur; ona sabit bir ses verilir */
  const konusan = (dizi, p) => dizi.kadro.find(x => x.ad === (p.dis || p.kim)) || ((p.dis || p.kim) === 'Anlatıcı' ? { oyuncu: 'e_kadife', ses: 'kalin' } : {});
  const sesDuygu = p => p.dis ? p.disDuygu || 'sakin' : p.duygu;   /* kadraj dışından konuşanın duygusu */
  const icten = p => p.t === 'ic' || p.t === 'esya' || p.t === 'yer';
  const kelimeAni = (metin, sure) => { const k = metin.split(/\s+/), a = k.map(w => w.length + 1.2 + (/[.,!?…]$/.test(w) ? 3 : 0)), t = a.reduce((x, y) => x + y, 0); let s = 0; return k.map((_, i) => { const r = s / t * sure; s += a[i]; return r; }); };
  /* kayıt yolu planın kendisinde durur (p.kayit); replik değişirse kayıt düşer */
  const kayitYolu = (dizi, yol, i, p) => p && p.kayit ? 'ses/' + p.kayit : null;
  const kayitVeri = new Map(), ttsVeri = new Map();
  /* kayıtlar bölüm başına tek dosyada durur; ses/dizin.json her repliğin yerini söyler: "eksi-bir/1a_3": [başlangıç, uzunluk]; üç bölümü tek dosyadaysa üçüncü sırada dosyanın adı */
  let dizinS = null; const paket = new Map(), indir = (y, tur) => fetch(y).then(r => { if (!r.ok) throw new Error('kayıt yok'); return r[tur](); });
  const kayitAl = async y => { const d = await (dizinS || (dizinS = indir('ses/dizin.json', 'json').catch(e => { dizinS = null; throw e; }))), k = y.slice(4, -4), yer = d[k], b = `ses/${yer && yer[2] ? k.split('/')[0] + '/' + yer[2] : k.replace(/_\d+$/, '')}.mp3`; if (!yer) throw new Error('kayıt yok'); if (!paket.has(b)) { if (paket.size > 3) paket.delete(paket.keys().next().value); paket.set(b, indir(b, 'arrayBuffer').catch(e => { paket.delete(b); throw e; })); } return (await paket.get(b)).slice(yer[0], yer[0] + yer[1]); };
  const anahtar = (dizi, p) => { const k = konusan(dizi, p); return [k.oyuncu, k.ses, sesDuygu(p), icten(p), metinTemiz(p.soz)].join('|'); };
  function hazirla(dizi, yol, i, p) {
    if (!ayar.ses || !p || !p.soz) return null; const y = kayitYolu(dizi, yol, i, p);
    if (y) { if (!kayitVeri.has(y)) { if (kayitVeri.size > 40) kayitVeri.delete(kayitVeri.keys().next().value); kayitVeri.set(y, kayitAl(y).catch(() => { kayitVeri.delete(y); return ttsHazirla(dizi, p); })); } return kayitVeri.get(y); }
    return ttsHazirla(dizi, p);
  }
  function ttsHazirla(dizi, p) {
    if (K.tts && K.tts.destek() && !ttsKapali) { const a = anahtar(dizi, p); if (!ttsVeri.has(a)) { if (ttsVeri.size > 60) ttsVeri.delete(ttsVeri.keys().next().value); const k = konusan(dizi, p); ttsVeri.set(a, ttsYukle(dizi).then(() => K.tts.uret({ metin: metinTemiz(p.soz), oyuncu: k.oyuncu, ses: k.ses, duygu: sesDuygu(p) || 'sakin', ic: icten(p) })).catch(e => { ttsVeri.delete(a); return null; })); } return ttsVeri.get(a); }
    return null;
  }
  /* Çökme koruması: ses motoru bellek yer. Sayfa, motor açıkken ve ekrandayken ölürse işaret geride kalır; sonraki açılışlarda iki hafta tarayıcının sesi kullanılır. */
  const iz = { oku: a => { try { return localStorage.getItem('kanca.' + a); } catch { return null; } }, yaz: (a, d) => { try { d == null ? localStorage.removeItem('kanca.' + a) : localStorage.setItem('kanca.' + a, d); } catch { } } };
  /* İşareti bırakan, hâlâ açık duran başka bir pencere de olabilir: ona sorulur, yanıt gelirse çökme sayılmaz. */
  let kanal; try { kanal = new BroadcastChannel('kanca.ses'); } catch { }
  const sormaya = !!iz.oku('ttsAcik'), eskiCoktu = iz.oku('ttsCoktu'); if (sormaya) { iz.yaz('ttsAcik', null); iz.yaz('ttsCoktu', Date.now()); }
  let ttsKapali = Date.now() - (+iz.oku('ttsCoktu') || 0) < 12096e5, ttsSoz = null, ttsAcik = false; const dinleyen = new Set();
  const isaretle = () => { if (ttsAcik || !document.hidden) iz.yaz('ttsAcik', ttsAcik && !document.hidden ? 1 : null); }; document.addEventListener('visibilitychange', isaretle); addEventListener('pagehide', () => { if (ttsAcik) iz.yaz('ttsAcik', null); }); addEventListener('pageshow', isaretle);
  if (kanal) { kanal.onmessage = o => { if (o.data === 'var mı' && ttsAcik) { kanal.postMessage('var'); isaretle(); } else if (o.data === 'var' && sormaya && ttsKapali) { iz.yaz('ttsCoktu', eskiCoktu); ttsKapali = Date.now() - (+eskiCoktu || 0) < 12096e5; } }; if (sormaya) kanal.postMessage('var mı'); }
  /* yalnız gereken modeli açar: önce başrolün cinsiyetindeki ses, öteki ihtiyaç olunca */
  const ttsYukle = dizi => ttsSoz || (ttsAcik = true, isaretle(), ttsSoz = K.tts.yukle(o => dinleyen.forEach(f => f(o)), dizi && dizi.kadro ? { oyuncular: dizi.kadro.map(k => k.oyuncu) } : undefined).catch(e => { ttsKapali = true; ttsSoz = null; ttsAcik = false; isaretle(); throw e; }));
  const zaman = ms => new Promise(r => setTimeout(r, ms));

  let trSes; const sentezSes = () => { if (!window.speechSynthesis) return null; if (trSes) return trSes; const v = speechSynthesis.getVoices().filter(x => /^tr/i.test(x.lang)); trSes = v.find(x => /natural|neural|premium|enhanced|google/i.test(x.name)) || v[0] || null; return trSes; };
  if (window.speechSynthesis) { try { speechSynthesis.getVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', () => { trSes = null; }); } catch { } }

  /* Repliği söyler. Dönen: { bitti: Promise, sure, seviye(gecen), kelimeler, durdur() } */
  async function soyle(dizi, yol, i, p, enCok = 9000) {
    const metin = p.soz, tah = sureTahmin(metin, sesDuygu(p));
    if (ayar.ses) {
      const bekle = hazirla(dizi, yol, i, p); if (bekle) {
        const v = await Promise.race([bekle, zaman(Math.min(enCok, p.kayit ? 5000 : 9000)).then(() => 'gec')]);
        if (v && v !== 'gec') { try {
          if (v instanceof ArrayBuffer) { const c = await K.ses.cal(v.slice(0)); return { bitti: c.bitti, sure: c.sure, seviye: () => Math.min(1, c.seviye() * 1.25), kelimeler: p.kz && p.kz.length === metin.split(/\s+/).length ? p.kz : kelimeAni(metin, c.sure), durdur: c.durdur, sesli: true }; }
          const ac = K.ses.ac(), b = ac.createBuffer(1, v.pcm.length, v.oran); b.copyToChannel(v.pcm, 0); const c = await K.ses.cal(b); return { bitti: c.bitti, sure: c.sure, seviye: g => v.zarf ? (v.zarf[Math.floor(g * 60)] || 0) / 255 : c.seviye(), kelimeler: v.kelimeler && v.kelimeler.length === metin.split(/\s+/).length ? v.kelimeler : kelimeAni(metin, c.sure), durdur: c.durdur, sesli: true };
        } catch (e) { /* sıradaki kaynağa geç */ } }
      }
      const s = !kayitSuruyor && !sustu && sentezHata < 2 && sentezSes(); if (s) { const r = await sentez(s, dizi, p, tah); if (r) return r; sentezHata++; }
    }
    return sessiz(p);
  }
  function sessiz(p) { const tah = sureTahmin(p.soz, sesDuygu(p)); let dur; const bitti = new Promise(r => { dur = r; }); return { bitti: Promise.race([bitti, sayac(tah)]), sure: tah, seviye: g => sahte(g, tah), kelimeler: kelimeAni(p.soz, tah), durdur: () => dur(), sesli: false }; }
  let kayitSuruyor = false, sustu = false;
  /* oynatıcı saatine bağlı bekleme: duraklatınca durur */
  let saat = () => performance.now() / 1000; const sayac = sn => new Promise(r => { const t0 = saat(); const f = () => saat() - t0 >= sn ? r() : setTimeout(f, 40); f(); });
  const sahte = (g, s) => g > s - .12 ? 0 : Math.max(0, .42 + .38 * Math.sin(g * 21) + .25 * Math.sin(g * 13.7 + 1)) * (Math.sin(g * 4.1) > -.86 ? 1 : 0);
  /* iPhone, tarayıcı sesine ancak bir dokunuşun içinde bir kez çağrıldıktan sonra izin verir */
  let sentezHata = 0; if (window.speechSynthesis) document.addEventListener('click', () => { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch { } }, { once: true, capture: true });
  async function sentez(ses, dizi, p, tah) {
    const k = konusan(dizi, p), u = new SpeechSynthesisUtterance(metinTemiz(p.soz)); u.voice = ses; u.lang = 'tr-TR'; const kadin = (k.oyuncu || 'k')[0] !== 'e'; const no = [...(k.oyuncu || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % 5; u.pitch = String(k.oyuncu)[0] === 'c' ? 1.7 : (kadin ? 1.02 + no * .07 : .52 + no * .06) - (k.ses === 'kalin' ? .1 : 0) - (k.ses === 'yasli' ? .08 : 0); u.rate = ({ ofkeli: 1.14, mutlu: 1.08, saskin: 1.1, korkmus: 1.12, uzgun: .9, sinsi: .93 }[sesDuygu(p)] || 1.02) * (k.ses === 'yasli' ? .88 : 1); u.volume = p.t === 'ic' ? .8 : 1;
    let bit, bas; const bitti = new Promise(r => { bit = r; }), basladi = new Promise(r => { bas = r; }); u.onstart = () => bas(true); const t0 = saat(), kes = () => { /* ses kapatıldıysa replik yazıyla süresini tamamlar */ if (sustu) sayac(Math.max(0, tah - (saat() - t0))).then(bit); else bit(); }; u.onend = () => { bas(true); kes(); }; u.onerror = () => { bas(false); kes(); }; try { speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { bas(false); } setTimeout(() => bas(false), 1500);
    if (!await basladi) { try { speechSynthesis.cancel(); } catch { } return null; } sayac(tah * 2.2 + 3).then(bit);
    return { bitti, sure: tah, seviye: g => sahte(g, tah * 1.4), kelimeler: kelimeAni(p.soz, tah), durdur: () => { try { speechSynthesis.cancel(); } catch { } bit(); }, sesli: true };
  }
  const sustur = b => { sustu = b; if (b) try { window.speechSynthesis && speechSynthesis.cancel(); } catch { } };
  K.konusma = { sustur, ayar, hazirla, soyle, sessiz, sureTahmin, kelimeAni, saatKur: f => { saat = f; }, sayac, kayit: b => { kayitSuruyor = b; }, ilerlemeDinle: f => { dinleyen.add(f); return () => dinleyen.delete(f); }, ttsGerek: dizi => !!(K.tts && K.tts.destek() && !ttsKapali && !K.tts.hazir()), ttsYukle: dizi => ttsYukle(dizi), temizle: () => { if (K.tts && K.tts.iptal && K.tts.destek()) { K.tts.iptal(); ttsVeri.clear(); } }, duraklat: b => { try { window.speechSynthesis && (b ? speechSynthesis.pause() : speechSynthesis.resume()); } catch { } } };
}
