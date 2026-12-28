/* Kanca izle: tam ekran oynatma, bölüm sonu kararı, canlı yazılan bölüm ve video kaydı. */
{
  const { el, koy, ikon, dugme, ikonDugme, bildir, hata, sor } = K.p; const kok = document.getElementById('oynat'), tuval = document.getElementById('tuval');
  let oyn = null, D = null, Y = '1', acik = false, iptal = null, kapaninca = null, sessiz = false, kaydediyor = false; const S = {};
  const oynaticiAl = () => oyn || (oyn = K.oynatici.olustur(tuval, { dpr: Math.min(2, window.devicePixelRatio || 1) }));
  const bolumAdi = (b, y) => `${y.length}. bölüm${b && b.baslik ? ': ' + b.baslik : ''}`;

  function kur() {
    if (S.kuruldu) return; S.kuruldu = true;
    S.dilim = el('div.dilim', { 'aria-hidden': 'true' }); S.ad = el('b'); S.alt = el('span'); S.sesD = ikonDugme('ses', 'Sesi kapat', () => sesAyar(!sessiz)); S.senD = ikonDugme('senaryo', 'Senaryoyu aç', () => { oyn.duraklat(true); K.senaryo.ac(D, Y, { plan: Math.max(0, oyn.plan), kapaninca: g => { if (!acik) return; if (g != null) { S.kart.hidden = true; oyn.duraklat(false); oyn.yukle(D, Y, D.bolumler[Y]); dilimle(); oyn.git(g); } } }); });
    S.kayD = ikonDugme('kaydet', 'Videoyu kaydet', () => videoKaydet()); S.bekle = el('div.bekliyor', { hidden: true }, el('i')); S.durak = el('div.durakIsaret', { hidden: true }, ikon('oynat')); S.kart = el('div.kart', { hidden: true }); S.yaz = el('div.yaziyor', { hidden: true }); S.kaySerit = el('div.kaySerit', { hidden: true });
    S.dokun = el('button.dokun', { type: 'button', 'aria-label': 'Oynat ya da duraklat. Sol kenar önceki, sağ kenar sonraki çekim.', onclick: e => { if (kaydediyor) return; const r = S.kol.getBoundingClientRect(), x = e.detail ? (e.clientX - r.left) / r.width : .5; if (x < .27) { oyn.duraklat(false); oyn.geri(); } else if (x > .73) { oyn.duraklat(false); oyn.ileri(); } else oyn.duraklat(!oyn.durak); } });
    S.kol = el('div.kol', {}, S.dokun, S.bekle, S.durak, el('div.ust', {}, S.dilim, el('div.satir', {}, ikonDugme('geri', 'Kapat', () => kapat()), el('p', {}, S.ad, S.alt), S.sesD)), el('div.sagalt', {}, S.senD, S.kayD), S.kart, S.yaz, S.kaySerit); S.arka = el('div.arka', { 'aria-hidden': 'true' }); kok.append(S.arka, S.kol);
    kok.setAttribute('role', 'dialog'); kok.setAttribute('aria-modal', 'true'); kok.setAttribute('aria-label', 'Bölüm oynatıcı');
    document.addEventListener('keydown', e => { if (!acik || K.p.yigin.length || /INPUT|TEXTAREA/.test(e.target.tagName) || kaydediyor) return; if (e.key === 'Escape') { e.preventDefault(); kapat(); } else if (e.key === 'ArrowRight') oyn.ileri(); else if (e.key === 'ArrowLeft') oyn.geri(); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); oyn.duraklat(!oyn.durak); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden && acik && !oyn.durak && S.kart.hidden && !kaydediyor) oyn.duraklat(true); });
  }
  const sesAyar = b => { sessiz = b; K.ses.sessiz(b); S.sesD.replaceChildren(ikon(b ? 'sessiz' : 'ses')); S.sesD.setAttribute('aria-label', b ? 'Sesi aç' : 'Sesi kapat'); };
  const dilimle = () => { const b = oyn.bolum, n = b.yaziliyor ? Math.max(13, b.planlar.length + 1) : b.planlar.length; if (S.dilim.childElementCount !== n) S.dilim.replaceChildren(...Array.from({ length: n }, () => el('i'))); };
  const dilimBoya = i => [...S.dilim.children].forEach((x, k) => { x.className = k < i ? 'dolu' : k === i ? 'simdi' : ''; if (k === i) x.style.setProperty('--s', oyn.planSure(oyn.bolum.planlar[i]) + 's'); });
  let birakD = null;
  function sahneyeAl() { kur(); acik = true; kok.hidden = false; document.body.classList.add('kilit'); S.kol.prepend(tuval); oynaticiAl(); oyn.sahne.boyut(); if (birakD) birakD(); birakD = oyn.dinle((t, v) => { if (t === 'plan') { dilimle(); dilimBoya(v); D && !kaydediyor && K.app.izlendi(D, Y, v); K.senaryo.isaretle && K.senaryo.isaretle(v); } else if (t === 'bekliyor') S.bekle.hidden = !v; else if (t === 'durak') S.durak.hidden = !v; else if (t === 'son' && !kaydediyor) sonKart(); }); }

  function ac(dizi, yol = '1', { basla = 0, kapaninca: kp } = {}) {
    K.ses.uyandir(); if (!oynaticiAl()) { bildir('Bu tarayıcı sahneyi çizemiyor. Senaryoyu okuyabilirsin.'); return; } if (kp !== undefined) kapaninca = kp; oyn.sus(); oyn.sessizMod(false); D = dizi; sahneyeAl(); K.p.afis(dizi).then(u => { if (u) S.arka.style.backgroundImage = `url(${u})`; });
    if (dizi.bolumler[yol]) bolumBaslat(yol, basla); else uret(yol); S.dokun.focus({ preventScroll: true });
  }
  async function bolumBaslat(yol, basla = 0) {
    Y = yol; const b = D.bolumler[yol]; S.kart.hidden = true; S.yaz.hidden = true; S.kol.classList.remove('sonda'); oyn.sus(); oyn.yukle(D, yol, b); S.ad.textContent = D.baslik; S.alt.textContent = bolumAdi(b, yol); S.kayD.hidden = !!b.yaziliyor; dilimle(); oyn.sahne.dondur(false);
    const nes = {}; bolumBaslat.nes = nes; if (basla === 0 && !kaydediyor) { await jenerik(b, yol); if (bolumBaslat.nes !== nes || !acik) return; } oyn.oynat(basla);
  }
  async function jenerik(b, yol) { await oyn.goster(b.planlar[0].t === 'esya' ? { t: 'yer', mekan: b.planlar[0].mekan || 'yali' } : { ...b.planlar[0], efekt: undefined, t: b.planlar[0].t === 'yer' ? 'yer' : 'bakis', cekim: b.planlar[0].cekim === 'ikili' ? 'gogus' : b.planlar[0].cekim }); K.ses.efekt('jenerik'); const t0 = oyn.saat(); const alt = bolumAdi(b, yol); await new Promise(r => { const f = () => { const u = oyn.saat() - t0; if (!acik || u > 1.9) { oyn.sahne.jenerik(null); return r(); } oyn.sahne.jenerik(D.baslik, alt, Math.min(1, u / .2, (1.9 - u) / .3)); requestAnimationFrame(f); }; f(); }); }

  function sonKart() {
    const b = D.bolumler[Y] || oyn.bolum, s = b.son; dilimBoya(99); S.kol.classList.add('sonda'); const oz = s.ozel ? Object.entries(s.ozel) : []; const izlendi = h => (D.gezilen || {})[Y + h] ? el('small', {}, 'Bu yolu izledin') : null;
    const giris = el('input', { type: 'text', maxLength: 140, placeholder: 'Sence ne olsun? Kendin yaz', 'aria-label': 'Kendi kararını yaz', id: 'ozelKarar', enterkeyhint: 'go' }); const form = el('form.kendin', { onsubmit: e => { e.preventDefault(); const m = giris.value.trim(); if (m.length < 3) { giris.focus(); return; } const k = 'cdefghjkmnprstuvyz'.split('').find(h => !(s.ozel || {})[h]); if (!k) return; s.ozel = { ...(s.ozel || {}), [k]: { etiket: m, yon: '' } }; sec(k); } }, giris, dugme('ana', null, 'Çek', null, { type: 'submit' }));
    koy(S.kart, el('p.kancaAd', {}, bolumAdi(b, Y) + ' bitti'), el('h2', {}, s.soru), dugme('secim', null, '', () => sec('a')), dugme('secim.b', null, '', () => sec('b')), ...oz.map(([h, v]) => { const q = dugme('secim.c', null, '', () => sec(h)); q.append(el('span', {}, v.etiket), el('small', {}, 'Senin yolun')); return q; }), form, el('div.altsira', {}, dugme('yazi', 'tekrar', 'Baştan izle', () => bolumBaslat(Y)), dugme('yazi', 'senaryo', 'Senaryo', () => S.senD.click()), dugme('yazi', 'kaydet', 'Video', () => videoKaydet())));
    const [a, c] = S.kart.querySelectorAll('.secim'); a.append(el('span', {}, s.a.etiket), izlendi('a') || ''); c.append(el('span', {}, s.b.etiket), izlendi('b') || ''); S.kart.hidden = false; a.focus({ preventScroll: true });
  }
  function sec(h) { K.ses.uyandir(); K.ses.efekt('secim'); const y = Y + h; D.secimler = { ...(D.secimler || {}), [Y]: h }; K.app.kaydet(D); if (D.bolumler[y]) bolumBaslat(y); else uret(y); }

  /* --- bölüm canlı yazılır, ilk çekimler gelince oynamaya başlar --- */
  async function uret(yol) {
    const eski = Y, karar = K.oda.yolSecim(D, yol); Y = yol; S.kart.hidden = true; S.kol.classList.remove('sonda'); S.yaz.hidden = false; S.dilim.replaceChildren(); S.ad.textContent = D.baslik; S.alt.textContent = `${yol.length}. bölüm yazılıyor`;
    iptal = new AbortController(); const ic = iptal; const bas = performance.now(); const durum = el('p.durum', {}, 'Senarist kararını okuyor'), satirlar = el('ol.canli'), kisi = el('div.kimdir'); let kn = 0; const kart = () => { const k = D.kadro[kn++ % D.kadro.length]; kisi.replaceChildren(K.p.yuzResmi(k.oyuncu), el('p', {}, el('b', {}, k.ad), k.istek)); }; kart(); const kt = setInterval(kart, 6500);
    const st = setInterval(() => { const sn = (performance.now() - bas) / 1000; if (!satirlar.childElementCount) durum.textContent = sn < 9 ? 'Senarist kararını okuyor' : sn < 20 ? 'Bölümün sonunu buluyor' : sn < 45 ? 'Replikleri konuşturuyor' : 'Son rötuşlar sürüyor'; }, 1000);
    koy(S.yaz, karar && el('p.karar', {}, 'Kararın: ', el('b', {}, karar.etiket)), durum, kisi, satirlar, dugme('yazi', 'kapat', 'Vazgeç', () => { ic.abort(); }));
    const b = { baslik: '', planlar: [], son: null, hatirla: '', yaziliyor: true }; let basladi = false; const bitir = () => { clearInterval(kt); clearInterval(st); }; const basla = () => { if (basladi || !acik || Y !== yol || ic.signal.aborted) return; basladi = true; bitir(); D.bolumler[yol] = b; bolumBaslat(yol); };
    try {
      if (!await K.oda.hazir()) throw { code: 'yok' };
      const r = await K.oda.bolum(D, yol, { sinyal: ic.signal, olay: (t, v) => { if (t === 'baslik') { b.baslik = v; S.alt.textContent = bolumAdi(b, yol); } else if (t === 'plan') { b.planlar.push(v); durum.textContent = 'Çekim başlıyor'; if (v.soz) { satirlar.append(el('li', {}, el('b', {}, v.kim), v.soz)); while (satirlar.childElementCount > 3) satirlar.firstChild.remove(); } K.konusma.hazirla(D, yol, b.planlar.length - 1, v); if (basladi) dilimle(); if (b.planlar.length >= 3) basla(); } } });
      Object.assign(b, { baslik: r.baslik, son: r.son, hatirla: r.hatirla }); if (r.planlar.length > b.planlar.length) b.planlar.push(...r.planlar.slice(b.planlar.length)); b.yaziliyor = false; D.bolumler[yol] = b; K.app.kaydet(D); basla(); if (Y === yol && acik) { S.kayD.hidden = false; dilimle(); }
    } catch (e) { bitir(); b.yaziliyor = false; delete D.bolumler[yol]; if (!acik || Y !== yol) return; oyn.sus(); Y = eski; const m = hata(e); if (m) bildir(m, 7); if (D.bolumler[eski] && eski !== yol) { oyn.yukle(D, eski, D.bolumler[eski]); const p = D.bolumler[eski].planlar; await oyn.goster(p[p.length - 1]); oyn.sahne.dondur(true); S.yaz.hidden = true; S.ad.textContent = D.baslik; S.alt.textContent = bolumAdi(D.bolumler[eski], eski); dilimle(); sonKart(); } else kapat(); }
  }

  function kapat() { if (!acik) return; if (kaydediyor) { kaydediyor.abort(); return; } acik = false; iptal && iptal.abort(); bolumBaslat.nes = null; oyn.duraklat(false); oyn.sus(); if (birakD) birakD(); birakD = null; kok.hidden = true; document.body.classList.toggle('kilit', K.p.yigin.length > 0); S.kart.hidden = S.yaz.hidden = true; K.app.vitrineDon(); const f = kapaninca; kapaninca = null; f && f(); }

  /* --- video kaydı: bölümü bir kez oynatırken tuvali ve sesi dosyaya yazar --- */
  const tipSec = () => window.MediaRecorder ? ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => { try { return MediaRecorder.isTypeSupported(t); } catch { return false; } }) : null;
  async function videoKaydet() {
    const tip = tipSec(); if (!tip || !tuval.captureStream) { bildir('Bu tarayıcı video kaydedemiyor. Bilgisayarda Chrome ile deneyebilirsin.', 6); return; } const b = D.bolumler[Y], sn = Math.round(K.oynatici.bolumSure(b) + 6); oyn.duraklat(true); if (!await sor('Video olarak kaydet', `Bölüm baştan bir kez oynarken kaydedilir, yaklaşık ${sn} saniye sürer. Bu sırada sayfa açık kalsın. Videonun sonunda karar sorusu çıkar.`, 'Kaydı başlat')) return;
    const ip = kaydediyor = new AbortController(); S.kart.hidden = true; S.kol.classList.remove('sonda'); S.kol.classList.add('kayitta'); oyn.sus(); K.ses.uyandir(); K.ses.sessiz(false); K.konusma.kayit(true); S.kaySerit.hidden = false; const yz = el('span', {}, 'Sesler hazırlanıyor'); S.kaySerit.replaceChildren(el('i'), yz, dugme('yazi', null, 'Durdur', () => ip.abort())); let kayitci = null, dosya = null;
    try {
      for (let i = 0; i < b.planlar.length; i++) if (b.planlar[i].soz) { yz.textContent = `Sesler hazırlanıyor, ${i + 1}/${b.planlar.length}`; await Promise.race([K.konusma.hazirla(D, Y, i, b.planlar[i]), new Promise(r => setTimeout(r, 30000))]); if (ip.signal.aborted) throw { code: 'cancelled' }; }
      oyn.sahne.sabitle(720, 1280); oyn.yukle(D, Y, b); oyn.sahne.dondur(false); const akis = tuval.captureStream(30); const sd = K.ses.kayitDugumu(); sd && sd.stream.getAudioTracks().forEach(t => akis.addTrack(t)); const parca = []; kayitci = new MediaRecorder(akis, { mimeType: tip, videoBitsPerSecond: 5e6, audioBitsPerSecond: 160e3 }); kayitci.ondataavailable = e => e.data.size && parca.push(e.data); const bitti = new Promise(r => { kayitci.onstop = r; }); const t0 = performance.now(), sayi = setInterval(() => { yz.textContent = `Kaydediliyor, ${Math.min(sn, Math.round((performance.now() - t0) / 1000))}/${sn} sn`; }, 500);
      try { await jenerikHazir(b); kayitci.start(1000); await jenerik(b, Y); await new Promise((ok, no) => { const br = oyn.dinle(t => { if (t === 'son') { br(); ok(); } }); ip.signal.addEventListener('abort', () => { br(); no({ code: 'cancelled' }); }); oyn.oynat(0); }); const z = oyn.saat(); await new Promise(r => { const f = () => { const u = oyn.saat() - z; oyn.sahne.soruKarti({ soru: b.son.soru, a: b.son.a.etiket, b: b.son.b.etiket }, Math.min(1, Math.max(0, (u - .5) / .4))); u > 4 || ip.signal.aborted ? r() : requestAnimationFrame(f); }; f(); }); } finally { clearInterval(sayi); if (kayitci.state !== 'inactive') kayitci.stop(); await bitti; }
      if (ip.signal.aborted) throw { code: 'cancelled' }; dosya = new Blob(parca, { type: tip.split(';')[0] });
    } catch (e) { const m = hata(e); if (m) bildir('Video kaydedilemedi. ' + m, 6); }
    oyn.sus(); oyn.sahne.sabitle(null); K.konusma.kayit(false); K.ses.sessiz(sessiz); S.kol.classList.remove('kayitta'); S.kaySerit.hidden = true; kaydediyor = false; if (!acik) return; const p = b.planlar; oyn.yukle(D, Y, b); await oyn.goster(p[p.length - 1]); oyn.sahne.dondur(true); sonKart(); if (dosya) videoGoster(dosya, tip);
  }
  const jenerikHazir = b => oyn.goster(b.planlar[0]);
  async function videoGoster(dosya, tip) {
    const u = URL.createObjectURL(dosya), uz = /mp4/.test(tip) ? 'mp4' : 'webm', ad = `${D.baslik} ${Y.length}. bölüm.${uz}`; let ind = null; try { ind = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch { }
    const v = el('video', { src: u, controls: true, playsInline: true, loop: true }); const k = K.p.katman('video', 'Kaydedilen video', el('div.kutu', {}, el('h2', {}, 'Video hazır'), v, ind ? dugme('ana.genis', 'kaydet', 'Cihaza kaydet', async () => { try { await ind.save({ filename: ad, data: dosya }); bildir('Video kaydedildi.'); } catch (e) { if (e && e.code !== 'declined') bildir('Bu görünüm dosya kaydedemiyor. Sayfayı tarayıcıda açıp yeniden dene.', 6); } }) : el('p', {}, 'Bu görünüm dosya indiremiyor. Videoya basılı tutup kaydetmeyi dene.'), dugme('ikinci.koyu.genis', null, 'Kapat', () => k.kapat()))); k.kapaninca = () => { v.pause(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
  }
  K.izle = { ac, kapat, oynaticiAl, get acik() { return acik; }, bolumAdi };
}
