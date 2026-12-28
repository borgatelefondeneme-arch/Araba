/* Kanca oynatıcı: bir bölümü sahne motoru, müzik ve seslendirmeyle baştan sona oynatır.
   Bölüm yazılırken de oynayabilir (bolum.yaziliyor = true iken yeni çekim bekler). */
{
  const EK = { yer: 2.1, bakis: 2.1, gozler: 3.1, esya: 2.6 };
  const ORTAM = { sahil: 'deniz', yali: 'deniz', arasokak: 'yagmur', araba: 'araba', hastane: 'hastane', metro: 'metro', mahalle: 'kus', avlu: 'kus', kapi: 'gece', teras: 'sehir', depo: 'gece', holding: 'sehir', mutfak: null, yatakodasi: 'gece', lokanta: 'kus', oturma: null, cadde: 'sehir', merdiven: 'gece', asansor: 'hastane', buro: 'sehir', okul: null, hastaoda: 'hastane', sorgu: null, otogar: 'sehir', mezarlik: 'gece' };
  /* eylem çekimlerinin kendi ortam sesi ve vuruş anı */
  const EYLEM_ORTAM = { gidenkadin: 'yagmur', direksiyon: 'araba', gidenadam: 'gece', pencere: 'gece', golge: 'gece' };
  const planSure = p => { const k = K.konusma.sureTahmin; if (p.t === 'yer') { const o = p.yazi ? 2.6 : EK.yer; return p.soz ? Math.max(o, k(p.soz) + .7) : o; } if (p.t === 'bakis') return p.cekim === 'gozler' ? EK.gozler : EK.bakis; if (p.t === 'esya') { const o = p.esya === 'telefon' ? (/arama|aranan/.test(K.sahne.telTur(p)) ? 2.9 : 1.1 + Math.max(1.6, (p.yazi || '').length * .062)) : p.esya === 'mektup' ? .6 + Math.max(2.2, (p.yazi || '').length * .085) : EK.esya; return p.soz ? Math.max(o, k(p.soz) + .6) : o; } return .28 + k(p.soz, p.duygu) + .34; };

  function olustur(tuval, { sahneAyar } = {}) {
    const sahne = K.sahne.olustur(tuval, sahneAyar || { dpr: 2 }); if (!sahne) return null; const D = new Set(); const yay = (t, v) => D.forEach(f => f(t, v));
    const rolKisa = r => { const k = String(r || '').split(/[.;]/)[0].trim(); return k.length > 40 ? k.slice(0, 38).replace(/\s\S*$/, '') + '…' : k; }; let ilkRol = null;
    let dizi, yol, bolum, i = -1, nesil = 0, durak = false, bas = performance.now() / 1000, donuk = 0, durT = 0, cizim = 0, konus = null, kon0 = 0, muzikSon = null, atla = null, kayit = false, sessizOku = false, isim = new Set(), isimT = 0, isimAd = null, tekrar = false, gorunur = true;
    const saat = () => (durak ? durT : performance.now() / 1000) - donuk; K.konusma.saatKur(saat);
    const bul = ad => dizi && K.oda.kisiBul(dizi, ad);
    let tek = 0; const kare = () => { cizim = requestAnimationFrame(kare); if ((durak && !tekrar) || !gorunur) return; tekrar = false; if (sessizOku && (tek ^= 1)) return; const t = saat(); if (konus) { const g = t - kon0; sahne.agiz(konus.ic ? 0 : konus.seviye(g)); let a = -1; const kl = konus.kelimeler; while (a + 1 < kl.length && kl[a + 1] <= g + .06) a++; sahne.altyazi({ metin: konus.metin, aktif: a, kim: konus.kim, ic: konus.ic, rol: sessizOku ? null : konus.rol }); } if (isimAd && !sessizOku) { const u = t - isimT; if (u > 3) { isimAd = null; sahne.isim(null); } else sahne.isim(isimAd, Math.min(1, u / .3, (3 - u) / .4)); } sahne.ciz(t); yay('kare', t); };
    const bekle = sn => new Promise(r => { const t0 = saat(), n = nesil; const f = () => n !== nesil || atla || saat() - t0 >= sn ? r() : setTimeout(f, 30); f(); });
    const kosul = f => new Promise(r => { const n = nesil; const g = () => n !== nesil || f() ? r() : setTimeout(g, 80); g(); });

    async function oynat(basla = 0) {
      const n = ++nesil; atla = null; durdurSes(); i = basla - 1; if (basla === 0) isim = new Set(); let ortamSon;
      for (; ;) {
        i++; if (i >= bolum.planlar.length) { if (!bolum.yaziliyor) break; yay('bekliyor', true); await kosul(() => bolum.planlar.length > i || !bolum.yaziliyor); yay('bekliyor', false); if (n !== nesil) return; if (i >= bolum.planlar.length) break; }
        const p = bolum.planlar[i]; atla = null; for (let j = 0; j < 4; j++) { const q = bolum.planlar[i + j]; if (q && !sessizOku) K.konusma.hazirla(dizi, yol, i + j, q); if (q && j) sahne.hazirla(q, bul); }
        let ses = null; if (p.soz && !sessizOku) { let gec = false; const tz = setTimeout(() => { gec = true; yay('bekliyor', true); }, 700); ses = K.konusma.hazirla(dizi, yol, i, p); if (ses) await Promise.race([ses, kosul(() => atla), new Promise(r => setTimeout(r, i === basla ? 25000 : 9000))]); clearTimeout(tz); if (gec) yay('bekliyor', false); if (n !== nesil) return; }
        /* özel çizim yetişmediyse kısa süre beklenir; gelmezse konuşanın yüzüne dönülür */
        let q = p; if (K.sahne.cizimMi(p.esya) && !K.sahne.cizimVar(p.esya)) { if (!sessizOku) { yay('bekliyor', true); await Promise.race([kosul(() => atla || K.sahne.cizimVar(p.esya)), new Promise(r => setTimeout(r, 7000))]); yay('bekliyor', false); if (n !== nesil) return; } if (!K.sahne.cizimVar(p.esya)) q = p.soz && bul(p.kim) ? { ...p, t: 'soz', esya: undefined, cekim: 'yakin', duygu: p.duygu || 'sakin' } : { ...p, t: 'yer', esya: undefined }; }
        const sr = planSure(p); await sahne.plan(q, { bul, sure: sr, simdi: saat() }); if (n !== nesil) return; yay('plan', i);
        if (!sessizOku) { if (p.muzik) { muzikSon = p.muzik; K.ses.muzik(p.muzik, { gecis: p.muzik === 'sus' ? .5 : 1.2 }); } else if (i === basla && !muzikSon) K.ses.muzik(muzikSon = muzikBul(i) || dizi.tema); K.ses.yogunluk(Math.min(1, .15 + .85 * i / Math.max(8, bolum.planlar.length - 1))); { const o = p.t === 'esya' && EYLEM_ORTAM[p.esya] ? EYLEM_ORTAM[p.esya] : p.mekan ? ORTAM[p.mekan] || null : ortamSon; if (o !== ortamSon) K.ses.ortam(ortamSon = o || null); } sesEfekt(p); }
        sahne.ustYazi(p.yazi && (p.t === 'yer' || (p.t === 'esya' && K.sahne.EYLEM[p.esya])) ? p.yazi : null);
        ilkRol = null; const kk = p.t !== 'esya' && p.t !== 'yer' && bul(p.kim); if (kk && !isim.has(kk.ad) && p.cekim !== 'gozler') { isim.add(kk.ad); const rol = kk.unvan || rolKisa(kk.rol); if (p.soz) { ilkRol = rol; isimAd = null; sahne.isim(null); } else { isimAd = { ad: kk.ad, rol, ust: p.cekim === 'ikili' }; isimT = saat(); } } else if (isimAd && (!kk || isimAd.ad !== kk.ad)) { isimAd = null; sahne.isim(null); }
        const t0 = saat(); if (p.soz) { await bekle(p.t === 'esya' || p.t === 'yer' ? .7 : .22); if (n !== nesil) return; if (!atla) { if (!sessizOku) K.ses.kis(true); const c = sessizOku ? K.konusma.sessiz(p) : await K.konusma.soyle(dizi, yol, i, p); if (n !== nesil) { c.durdur(); return; } kon0 = saat(); konus = { ...c, metin: p.soz, kim: !bul(p.kim) ? '' : gizliSes(p) ? 'Bir ses' : p.kim, ic: p.t !== 'soz', rol: ilkRol }; yay('soz', konus); await Promise.race([c.bitti, kosul(() => atla)]); c.durdur(); if (n !== nesil) return; sahne.agiz(0); if (!sessizOku) K.ses.kis(false); await bekle(.3); konus = null; sahne.altyazi(null); } } if (n !== nesil) return; const kalan = sr - (saat() - t0); if ((!p.soz || p.t === 'esya' || p.t === 'yer') && kalan > 0) await bekle(kalan); if (n !== nesil) return;
        if (atla === 'geri') { i = Math.max(-1, i - 2); durdurSes(); } else if (atla === 'ileri') durdurSes();
      }
      if (n !== nesil) return; i = bolum.planlar.length - 1; sahne.dondur(true); sahne.ustYazi(null); if (isimAd) { isimAd = null; sahne.isim(null); } if (!sessizOku) { K.ses.kis(false); K.ses.muzik('sus', { gecis: .4 }); K.ses.efekt('son'); } muzikSon = null; yay('son');
    }
    /* yüzü henüz görülmemiş biri nesnenin üstünde konuşuyorsa adı söylenmez */
    const gizliSes = p => { if (p.t !== 'esya' && p.t !== 'yer') return false; if (bolum.planlar.slice(i + 1, i + 4).some(q => q.kim === p.kim && q.t !== 'esya' && q.t !== 'yer')) return false; const gordu = l => l.some(q => q.t !== 'esya' && q.t !== 'yer' && (q.kim === p.kim || q.karsi === p.kim)); if (gordu(bolum.planlar.slice(0, i))) return false; for (let n = yol.length - 1; n > 0; n--) { const b = dizi.bolumler[yol.slice(0, n)]; if (b && gordu(b.planlar)) return false; } return true; };
    const muzikBul = j => { for (let k = j; k >= 0; k--) if (bolum.planlar[k].muzik && bolum.planlar[k].muzik !== 'sus') return bolum.planlar[k].muzik; return null; };
    const sesEfekt = p => { const e = p.efekt; if (e === 'carpma') K.ses.efekt(i > bolum.planlar.length * .6 ? 'vurus2' : 'carpma'); else if (e && e !== 'yavas' && e !== 'yok') K.ses.efekt(e); if (p.t === 'esya') { if (p.esya === 'telefon') { const t = K.sahne.telTur(p), n = nesil, j = i, sonra = (ms, f) => setTimeout(() => { if (!durak && n === nesil && i === j) f(); }, ms); if (t === 'arama') { K.ses.efekt('titresim'); sonra(950, () => K.ses.efekt('titresim')); sonra(1900, () => K.ses.efekt('titresim')); } else if (t === 'aranan') { K.ses.efekt('titresim', { siddet: .3 }); } else if (t === 'giden') sonra(350, () => K.ses.efekt('dokun')); else if (t === 'mesaj') { K.ses.efekt('titresim', { siddet: .7 }); sonra(900, () => K.ses.efekt('mesaj')); } } else if (K.sahne.EYLEM[p.esya]) K.ses.efekt({ kirik: 'carpma', kapikolu: 'kapi', yirtik: 'kagit', imza: 'kagit', cekmece: 'kagit', golge: 'kalp' }[p.esya] || 'gecis', { siddet: .7 }); else if (p.esya === 'mektup' || p.esya === 'zarf' || p.esya === 'dosya' || p.esya === 'foto') K.ses.efekt('kagit'); else K.ses.efekt('pirilti', { siddet: .7 }); } else if (p.t === 'yer') K.ses.efekt('gecis', { siddet: .6 }); };
    const durdurSes = () => { if (konus) { konus.durdur(); konus = null; } sahne.altyazi(null); sahne.agiz(0); if (!sessizOku) K.ses.kis(false); };
    cizim = requestAnimationFrame(kare); const donus = () => { tekrar = true; }; addEventListener('resize', donus);
    return {
      sahne, dinle: f => { D.add(f); return () => D.delete(f); }, planSure,
      yukle(d, y, b) { dizi = d; yol = y; bolum = b; muzikSon = null; i = -1; }, oynat,
      async goster(p, simdi) { await sahne.plan(p, { bul, sure: 6, simdi: simdi ?? saat() }); },
      ileri() { atla = 'ileri'; }, geri() { atla = 'geri'; }, git(k) { sahne.dondur(false); return oynat(k); },
      duraklat(b) { if (b === durak) return; if (b) { durT = performance.now() / 1000; durak = true; } else { donuk += performance.now() / 1000 - durT; durak = false; } if (!sessizOku) { K.ses.duraklat(b); K.konusma.duraklat(b); } yay('durak', b); }, get durak() { return durak; }, get plan() { return i; }, get yol() { return yol; }, get dizi() { return dizi; }, get bolum() { return bolum; }, saat, bekle,
      sus() { nesil++; durdurSes(); if (!sessizOku) { K.ses.muzik('sus', { gecis: .4 }); K.ses.ortam(null); } isimAd = null; sahne.isim(null); sahne.ustYazi(null); sahne.jenerik(null); sahne.soruKarti(null); muzikSon = null; if (durak) this.duraklat(false); }, sessizMod(b) { sessizOku = b; }, gorunur(b) { gorunur = b; },
      birak() { removeEventListener('resize', donus); nesil++; durdurSes(); cancelAnimationFrame(cizim); D.clear(); sahne.birak(); }
    };
  }
  K.oynatici = { olustur, planSure, bolumSure: b => b.planlar.reduce((a, p) => a + planSure(p), 0) };
}
