/* Kanca izle: tam ekran oynatma, bölüm sonu kararı, canlı yazılan bölüm ve video kaydı. */
{
  const { el, koy, ikon, dugme, ikonDugme, bildir, hata, sor, secSor } = K.p; const kok = document.getElementById('oynat'), tuval = document.getElementById('tuval');
  let onceO = null, onceD = null, oyn = null, D = null, Y = '1', acik = false, bagli = null, kapaninca = null, sessiz = false, kaydediyor = false, acilis = 0; const S = {};
  const oynaticiAl = () => oyn || (oyn = K.oynatici.olustur(tuval, { dpr: Math.min(2, window.devicePixelRatio || 1) }));
  const bolumAdi = (b, y) => `${y.length}. bölüm${b && b.baslik ? ': ' + b.baslik : ''}`;
  const etiketli = (ad, etiket, on, yazi) => { const d = ikonDugme(ad, etiket, on, { className: 'ikon yazili' }); d.append(el('small', { 'aria-hidden': 'true' }, yazi)); return d; };

  function senaryodanDon(g, y) {
    if (!acik) return; if (g != null) { oyn.duraklat(false); if (y !== Y) return bolumBaslat(y, g); S.kart.hidden = true; S.kol.classList.remove('sonda'); oyn.yukle(D, Y, D.bolumler[Y]); dilimle(); oyn.git(g); return; }
    if (!S.kart.hidden) { oyn.yukle(D, Y, D.bolumler[Y]); dilimle(); sonKart(); return; }
    if (D.bolumler[Y] !== oyn.bolum || oyn.plan >= D.bolumler[Y].planlar.length) { const i = Math.min(Math.max(0, oyn.plan), D.bolumler[Y].planlar.length - 1); oyn.yukle(D, Y, D.bolumler[Y]); dilimle(); oyn.git(i); } else { dilimle(); dilimBoya(oyn.plan); }
  }
  function kur() {
    if (S.kuruldu) return; S.kuruldu = true;
    S.dilim = el('div.dilim', { 'aria-hidden': 'true' }); S.ad = el('b'); S.alt = el('span'); S.sesD = ikonDugme('ses', 'Sesi kapat', () => sesAyar(!sessiz)); S.okunan = el('p.gizli', { 'aria-live': 'polite' });
    S.senD = etiketli('senaryo', 'Senaryoyu aç ve değiştir', () => { oyn.duraklat(true); K.senaryo.ac(D, Y, { plan: Math.max(0, oyn.plan), kapaninca: senaryodanDon }); }, 'Senaryo'); S.kayD = etiketli('kaydet', 'Bölümü video olarak kaydet', () => videoKaydet(), 'Video');
    S.bekle = el('div.bekliyor', { hidden: true }, el('i')); S.durak = el('div.durakIsaret', { hidden: true }, ikon('oynat')); S.kart = el('div.kart', { hidden: true, role: 'group', 'aria-labelledby': 'kararSorusu' }); S.yaz = el('div.yaziyor', { hidden: true }); S.kaySerit = el('div.kaySerit', { hidden: true });
    let bas = null, kaydi = 0;
    S.dokun = el('button.dokun', { type: 'button', 'aria-label': 'Oynat ya da duraklat. Sol kenar önceki, sağ kenar sonraki çekim. Yukarı kaydırınca sonraki dizi.', onclick: e => {
      if (kaydediyor || performance.now() - kaydi < 400 || performance.now() - acilis < 900) return; const r = S.kol.getBoundingClientRect(), x = e.detail ? (e.clientX - r.left) / r.width : .5; if (x < .27) cekimGit('geri'); else if (x > .73) cekimGit('ileri'); else oyn.duraklat(!oyn.durak);
    }, onpointerdown: e => { bas = { x: e.clientX, y: e.clientY }; }, onpointerup: e => { if (!bas || kaydediyor) return; const dx = e.clientX - bas.x, dy = e.clientY - bas.y; bas = null; if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx) * 1.4) { kaydi = performance.now(); komsuya(dy < 0 ? 1 : -1); } }, onpointercancel: () => { bas = null; } });
    S.kol = el('div.kol', {}, S.dokun, S.bekle, S.durak, el('div.ust', {}, S.dilim, el('div.satir', {}, ikonDugme('geri', 'Kapat', () => kapat()), el('p', {}, S.ad, S.alt), S.sesD)), el('div.sagalt', {}, S.senD, S.kayD), S.kart, S.yaz, S.kaySerit, S.okunan); S.arka = el('div.arka', { 'aria-hidden': 'true' }); kok.append(S.arka, S.kol);
    kok.setAttribute('role', 'dialog'); kok.setAttribute('aria-modal', 'true'); kok.setAttribute('aria-label', 'Bölüm oynatıcı');
    document.addEventListener('keydown', e => { if (!acik || K.p.yigin.length || kaydediyor) return; if (/INPUT|TEXTAREA/.test(e.target.tagName)) { if (e.key === 'Escape') e.target.blur(); return; } const oynuyor = S.kart.hidden && S.yaz.hidden; if (e.key === 'Escape') { e.preventDefault(); kapat(); } else if (e.key === 'ArrowRight' && oynuyor) cekimGit('ileri'); else if (e.key === 'ArrowLeft' && oynuyor) cekimGit('geri'); else if (e.key === 'ArrowDown' && oynuyor) komsuya(1); else if (e.key === 'ArrowUp' && oynuyor) komsuya(-1); else if (e.key === ' ' && oynuyor && (e.target.tagName !== 'BUTTON' || e.target === S.dokun)) { e.preventDefault(); oyn.duraklat(!oyn.durak); } });
    document.addEventListener('keyup', e => { if (acik && e.key === ' ' && e.target === S.dokun) e.preventDefault(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && acik && !oyn.durak && S.kart.hidden && S.yaz.hidden && !kaydediyor) oyn.duraklat(true); });
  }
  const cekimGit = y => { oyn.duraklat(false); oyn[y](); };
  const komsuya = y => { const d = K.app.komsu(D, y); if (d && d !== D) K.app.oynat(d); };
  const sesAyar = b => { sessiz = b; K.ses.sessiz(b); S.sesD.replaceChildren(ikon(b ? 'sessiz' : 'ses')); S.sesD.setAttribute('aria-label', b ? 'Sesi aç' : 'Sesi kapat'); };
  const dilimle = () => { const b = oyn.bolum, n = b.yaziliyor ? Math.max(13, b.planlar.length + 1) : b.planlar.length; if (S.dilim.childElementCount !== n) S.dilim.replaceChildren(...Array.from({ length: n }, () => el('i'))); };
  const dilimBoya = i => [...S.dilim.children].forEach((x, k) => { x.className = k < i ? 'dolu' : k === i ? 'simdi' : ''; if (k === i) x.style.setProperty('--s', oyn.planSure(oyn.bolum.planlar[i]) + 's'); });
  let birakD = null;
  function sahneyeAl() {
    kur(); acik = true; kok.hidden = false; K.p.kilitle(); K.p.geriKur(); S.kol.prepend(tuval); oyn.sahne.boyut(); if (birakD) birakD();
    birakD = oyn.dinle((t, v) => { if (t === 'plan') { dilimle(); dilimBoya(v); D && !kaydediyor && K.app.izlendi(D, Y, v); } else if (t === 'soz') { if (sessiz || !v.sesli) S.okunan.textContent = `${v.kim ? v.kim + ': ' : ''}${v.metin}`; } else if (t === 'bekliyor') S.bekle.hidden = !v; else if (t === 'durak') { S.durak.hidden = !v; S.kol.classList.toggle('durdu', v); } else if (t === 'son' && !kaydediyor) sonKart(); });
  }
  /* yazılan bölüm ekrandan ayrılınca durmaz: arkada biter, haber verilir */
  const ayril = () => { if (!bagli) return; const w = bagli; bagli = null; w.izleyen = false; if (w.b.yaziliyor && w.d.bolumler[w.yol] === w.b) delete w.d.bolumler[w.yol]; };
  const oynatilir = () => { if (oynaticiAl()) return true; bildir('Bu tarayıcı sahneyi çizemiyor. Senaryoyu okuyabilirsin.', 6); return false; };

  function ac(dizi, yol = '1', { basla = 0, kapaninca: kp, karta = false } = {}) {
    K.ses.uyandir(); if (!oynatilir()) return; acilis = performance.now(); if (kp !== undefined) kapaninca = kp; if (!acik) { onceO = document.activeElement; onceD = dizi.id; } ayril(); bolumBaslat.nes = null; oyn.sus(); oyn.sessizMod(false); oyn.sahne.altYeri(0); D = dizi; sahneyeAl(); K.p.afis(dizi).then(u => { if (u) S.arka.style.backgroundImage = `url(${u})`; });
    if (!dizi.bolumler[yol]) uret(yol); else if (karta) kartaGit(yol); else bolumBaslat(yol, basla); S.dokun.focus({ preventScroll: true });
  }
  const basliklar = (b, yol) => { S.ad.textContent = D.baslik; S.alt.textContent = bolumAdi(b, yol); };
  /* izlenmiş bölümün son karesine, doğrudan karara gider */
  async function kartaGit(yol) { const d = D, b = d.bolumler[yol]; Y = yol; S.yaz.hidden = true; S.kol.classList.remove('yazimda'); S.kol.classList.add('sonda'); oyn.yukle(d, yol, b); basliklar(b, yol); S.kayD.hidden = S.senD.hidden = false; dilimle(); await oyn.goster(b.planlar[b.planlar.length - 1]); if (!acik || D !== d || Y !== yol) return; oyn.sahne.dondur(true); sonKart(); }
  async function bolumBaslat(yol, basla = 0) {
    acilis = performance.now(); Y = yol; const b = D.bolumler[yol]; S.kart.hidden = true; S.yaz.hidden = true; S.okunan.textContent = ''; S.kol.classList.remove('sonda', 'yazimda'); oyn.sus(); oyn.yukle(D, yol, b); basliklar(b, yol); S.kayD.hidden = S.senD.hidden = !!b.yaziliyor; dilimle(); for (const x of S.dilim.children) x.className = ''; oyn.sahne.dondur(false); K.ses.hazirla([...new Set([D.tema, ...b.planlar.map(p => p.muzik)])].filter(m => m && m !== 'sus'));
    const nes = {}; bolumBaslat.nes = nes; if (basla === 0 && !kaydediyor) { await jenerik(b, yol); if (bolumBaslat.nes !== nes || !acik) return; } oyn.oynat(basla); if (document.hidden && !kaydediyor) oyn.duraklat(true);
  }
  async function jenerik(b, yol, tam, i = 0) { const d = D, p0 = b.planlar[i]; await oyn.goster(p0.t === 'esya' ? { t: 'yer', mekan: p0.mekan || 'yali' } : { ...p0, efekt: undefined, hareket: undefined, t: p0.t === 'yer' ? 'yer' : 'bakis', cekim: ['ikili', 'omuz', 'genis'].includes(p0.cekim) ? 'gogus' : p0.cekim }); K.ses.efekt('jenerik'); const t0 = oyn.saat(), alt = bolumAdi(b, yol); await new Promise(r => { const f = () => { const u = oyn.saat() - t0; if (!acik || D !== d || Y !== yol || u > 1.9 || (kaydediyor && kaydediyor.signal.aborted)) { oyn.sahne.jenerik(null); return r(); } oyn.sahne.jenerik(d.baslik, alt, Math.min(1, tam ? 1 : u / .2, (1.9 - u) / .3)); requestAnimationFrame(f); }; f(); }); }

  function sonKart() {
    const b = D.bolumler[Y] || oyn.bolum, s = b.son; if (!s) return; dilimBoya(99); S.durak.hidden = true; S.kol.classList.add('sonda'); D.biten = { ...(D.biten || {}), [Y]: 1 }; const oz = s.ozel ? Object.entries(s.ozel) : []; const izlendi = h => (D.gezilen || {})[Y + h] ? el('small', {}, 'Bu yolu izledin') : null;
    const sayac = el('small.sayac', { hidden: true }), giris = el('textarea', { rows: 1, maxLength: 220, placeholder: 'Sence ne olsun?', oninput: () => { giris.style.height = 'auto'; giris.style.height = Math.min(132, giris.scrollHeight + 4) + 'px'; const k = 220 - giris.value.length; sayac.hidden = k > 50; sayac.textContent = k ? `${k} harf kaldı` : 'Yer kalmadı'; }, onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } }, 'aria-label': 'Kendi kararını yaz', id: 'ozelKarar', enterkeyhint: 'go', autocomplete: 'off' }); const form = el('form.kendin', { onsubmit: e => { e.preventDefault(); const m = giris.value.trim(); if (m.length < 3) { giris.focus(); return; } const k = 'cdefghjkmnprstuvyz'.split('').find(h => !(s.ozel || {})[h]); if (!k) return bildir('Bu bölüme on sekiz ayrı yol açtın. Yazdıklarından birini seç ya da silmek için diziyi baştan başlat.', 6); s.ozel = { ...(s.ozel || {}), [k]: { etiket: m, yon: '' } }; sec(k); } }, giris, dugme('ana', null, 'Çek', null, { type: 'submit' }), sayac);
    koy(S.kart, el('div.kartUst', {}, el('p.kancaAd', {}, bolumAdi(b, Y) + ' bitti'), dugme('yazi', 'yukari', 'Sonraki dizi', () => komsuya(1))), el(s.soru.length > 80 ? 'h2.uzun' : 'h2', { id: 'kararSorusu' }, s.soru), dugme('secim', null, '', () => sec('a')), dugme('secim.b', null, '', () => sec('b')), ...oz.map(([h, v]) => { const q = dugme('secim.c', null, '', () => sec(h)); q.append(el('span', {}, v.etiket), el('small', {}, 'Senin yazdığın yol')); return q; }), form, el('div.altsira', {}, dugme('yazi', 'tekrar', 'Baştan izle', () => bolumBaslat(Y)), dugme('yazi', 'senaryo', 'Senaryo', () => S.senD.click()), dugme('yazi', 'kaydet', 'Video', () => videoKaydet())));
    const [a, c] = S.kart.querySelectorAll('.secim'), sp = b.planlar[b.planlar.length - 1]; a.append(el('span', {}, s.a.etiket), izlendi('a') || ''); c.append(el('span', {}, s.b.etiket), izlendi('b') || ''); S.kart.classList.toggle('yaziustu', sp && sp.t === 'esya'); S.kart.hidden = false; S.kart.scrollTop = 0; a.focus({ preventScroll: true }); K.app.izlendi(D, Y, 0, true);
  }
  function sec(h) { K.ses.uyandir(); K.ses.efekt('secim'); const y = Y + h; D.secimler = { ...(D.secimler || {}), [Y]: h }; K.app.kaydet(D); if (D.bolumler[y]) bolumBaslat(y); else uret(y); }

  /* --- yazım işi: ekrandan bağımsız yürür, aynı bölüm için ikinci çağrı açılmaz --- */
  const isler = new Map();
  function yazdir(d, yol) {
    const an = d.id + '|' + yol; if (isler.has(an)) return isler.get(an); const ic = new AbortController(), b = { baslik: '', planlar: [], son: null, hatirla: '', yaziliyor: true }, w = { d, yol, b, ic, dinle: null, izleyen: false }; isler.set(an, w);
    const vazgec = new Promise((_, no) => ic.signal.addEventListener('abort', () => no({ code: 'cancelled' })));
    w.soz = (async () => {
      try {
        if (!await Promise.race([K.oda.hazir(), vazgec])) throw { code: 'yok' };
        const r = await Promise.race([vazgec, K.oda.bolum(d, yol, { sinyal: ic.signal, olay: (t, v) => { if (ic.signal.aborted) return; if (t === 'baslik') b.baslik = v; else if (t === 'ciz') K.app.cizdir(d, v); else if (t === 'plan') { b.planlar.push(v); K.konusma.hazirla(d, yol, b.planlar.length - 1, v); } w.dinle && w.dinle(t, v); } })]);
        Object.assign(b, { baslik: r.baslik, son: r.son, hatirla: r.hatirla, ...(r.plan && { plan: r.plan }) }); if (r.planlar.length > b.planlar.length) b.planlar.push(...r.planlar.slice(b.planlar.length)); b.yaziliyor = false; if (!K.depo.al(d.id)) throw { code: 'cancelled' }; d.bolumler[yol] = b; K.app.kaydet(d);
        if (!w.izleyen) bildir(`“${d.baslik}”, ${yol.length}. bölüm hazır.`, 12, { etiket: 'İzle', on: () => K.app.oynat(d, yol) }); return b;
      } catch (e) { if (b.yaziliyor && d.bolumler[yol] === b) delete d.bolumler[yol]; b.yaziliyor = false; if (!w.izleyen && !ic.signal.aborted) { const m = hata(e, ic.signal); if (m) bildir(`“${d.baslik}”, ${yol.length}. bölüm yazılamadı. ${m}`, 8); } throw e; } finally { isler.delete(an); K.app.yazimBitti(d); }
    })(); w.soz.catch(() => { }); return w;
  }
  /* --- bölüm canlı yazılır, ilk çekimler gelince oynamaya başlar --- */
  async function uret(yol) {
    ayril(); const d = D, ustYol = yol.slice(0, -1), onceki = d.bolumler[ustYol], karar = K.oda.yolSecim(d, yol), w = bagli = yazdir(d, yol), b = w.b; w.izleyen = true; const burada = () => acik && D === d && Y === yol && bagli === w;
    oyn.sus(); Y = yol; S.kart.hidden = true; S.kol.classList.remove('sonda'); S.kol.classList.add('yazimda'); S.yaz.hidden = false; S.dilim.replaceChildren(); S.ad.textContent = d.baslik; S.alt.textContent = `${yol.length}. bölüm yazılıyor`;
    const bas = performance.now(), durum = el('p.durum', { role: 'status' }, karar ? 'Senarist kararını okuyor' : 'Senarist masaya oturuyor'), ozet = el('p.ozetSoz');
    /* beklerken televizyondaki gibi: geçen bölümden kareler */
    if (onceki) oyn.yukle(d, ustYol, onceki); const ozetP = onceki ? onceki.planlar.filter(p => p.soz && p.t !== 'esya' && p.t !== 'yer').slice(-7) : []; let kn = 0; const kart = () => { if (!burada()) return; if (!ozetP.length) { if (!kn++) oyn.goster({ t: 'yer', mekan: 'arasokak' }); return; } const p = ozetP[kn++ % ozetP.length]; oyn.sahne.dondur(false); oyn.goster(p); ozet.replaceChildren(el('b', {}, p.kim), p.soz); ozet.classList.remove('yeni'); void ozet.offsetWidth; ozet.classList.add('yeni'); }; kart(); const kt = setInterval(kart, 4200);
    const st = setInterval(() => { const sn = (performance.now() - bas) / 1000; if (!b.planlar.length) durum.textContent = sn < 9 ? (karar ? 'Senarist kararını okuyor' : 'Senarist masaya oturuyor') : sn < 20 ? 'Bölümün sonunu buluyor' : sn < 45 ? 'Replikleri konuşturuyor' : 'Son rötuşlar sürüyor'; }, 1000);
    koy(S.yaz, karar && el('p.karar', {}, 'Kararın: ', el('b', {}, karar.etiket)), ozetP.length && el('p.gecen', {}, 'Geçen bölümde'), ozet, durum, el('p.ipucu', {}, 'Beklemek zorunda değilsin. Çıkarsan arkada yazılır, hazır olunca haber veririz.'), dugme('yazi', 'kapat', 'Yazmayı durdur', () => w.ic.abort()));
    let basladi = false; const bitir = () => { clearInterval(kt); clearInterval(st); }; const basla = () => { if (basladi || !burada() || w.ic.signal.aborted) return; basladi = true; bitir(); d.bolumler[yol] = b; bolumBaslat(yol); };
    w.dinle = (t, v) => { if (!burada()) return; if (t === 'baslik') S.alt.textContent = bolumAdi(b, yol); else if (t === 'plan') { durum.textContent = 'Çekim başlıyor'; if (basladi) dilimle(); if (b.planlar.length >= 3) basla(); } }; if (b.planlar.length >= 3) basla();
    try { await w.soz; basla(); bitir(); if (burada()) { bagli = null; S.kayD.hidden = S.senD.hidden = false; S.alt.textContent = bolumAdi(b, yol); dilimle(); } } catch (e) {
      bitir(); if (!burada()) return; bagli = null; oyn.sus(); const m = hata(e, w.ic.signal); if (m) bildir(m, 7); if (!onceki) return kapat(); await kartaGit(ustYol);
    }
  }

  function kapat() { if (!acik) return; if (kaydediyor) { kaydediyor.abort(); return; } acik = false; if (D && D.yarim) K.app.kaydet(D); const w = bagli; ayril(); if (w && w.b.yaziliyor && !w.ic.signal.aborted && isler.has(w.d.id + '|' + w.yol)) bildir('Bölüm arkada yazılıyor. Hazır olunca haber veririz.', 5); bolumBaslat.nes = null; oyn.duraklat(false); oyn.sus(); if (birakD) birakD(); birakD = null; kok.hidden = true; K.p.kilitle(); S.kart.hidden = S.yaz.hidden = true; S.kol.classList.remove('sonda', 'yazimda', 'durdu'); K.app.vitrineDon(); if (!K.p.yigin.length) K.p.odakla(onceO, onceD); const f = kapaninca; kapaninca = null; f && f(); }

  /* --- video kaydı: bölümü bir kez oynatırken tuvali ve sesi dosyaya yazar --- */
  const tipSec = () => window.MediaRecorder ? ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => { try { return MediaRecorder.isTypeSupported(t); } catch { return false; } }) : null;
  async function videoKaydet() {
    const tip = tipSec(); if (!tip || !tuval.captureStream) { bildir('Bu tarayıcı video kaydedemiyor. Bilgisayarda Chrome ile deneyebilirsin.', 6); return; } const b = D.bolumler[Y], sure = l => Math.round(l.reduce((t, p) => t + oyn.planSure(p), 0) + 6), sondaydi = !S.kart.hidden; let ilkP = b.planlar.length - 1; while (ilkP > 0 && sure(b.planlar.slice(ilkP)) < 17) ilkP--; oyn.duraklat(true);
    const ne = await secSor('Video olarak kaydet', 'Seçtiğin bölüm bir kez oynarken kaydedilir; sayfa açık kalsın. Sonunda karar sorusu çıkar, arkadaşların yorumlara A ya da B yazar.', [[`Son sahne ve soru, ${sure(b.planlar.slice(ilkP))} saniye`, 'son', 'ana'], [`Bütün bölüm, ${sure(b.planlar)} saniye`, 'tam']]); if (!ne) { if (sondaydi) oyn.duraklat(false); return; } if (ne === 'tam') ilkP = 0; const sn = sure(b.planlar.slice(ilkP));
    const ip = kaydediyor = new AbortController(); const durdu = new Promise(r => ip.signal.addEventListener('abort', () => r())); S.kart.hidden = true; S.kol.classList.remove('sonda'); S.kol.classList.add('kayitta'); oyn.sus(); K.ses.uyandir(); K.ses.sessiz(false); K.konusma.kayit(true); S.kaySerit.hidden = false; const yz = el('span', {}, 'Sesler hazırlanıyor'); S.kaySerit.replaceChildren(el('i'), yz, dugme('yazi', null, 'Durdur', () => ip.abort())); let kayitci = null, dosya = null;
    try {
      for (let i = ilkP; i < b.planlar.length; i++) if (b.planlar[i].soz) { yz.textContent = `Sesler hazırlanıyor, ${i + 1}/${b.planlar.length}`; await Promise.race([K.konusma.hazirla(D, Y, i, b.planlar[i]), new Promise(r => setTimeout(r, 30000)), durdu]); if (ip.signal.aborted) throw { code: 'cancelled' }; }
      oyn.sahne.sabitle(720, 1280); oyn.yukle(D, Y, b); oyn.sahne.dondur(false); const akis = tuval.captureStream(30); const sd = K.ses.kayitDugumu(); sd && sd.stream.getAudioTracks().forEach(t => akis.addTrack(t)); const parca = []; kayitci = new MediaRecorder(akis, { mimeType: tip, videoBitsPerSecond: 5e6, audioBitsPerSecond: 160e3 }); kayitci.ondataavailable = e => e.data.size && parca.push(e.data); let basladi = false; const kes = () => { if (ip.signal.aborted) throw { code: 'cancelled' }; }; const bitti = new Promise(r => { kayitci.onstop = r; }); const t0 = performance.now(), sayi = setInterval(() => { yz.textContent = `Kaydediliyor, ${Math.min(sn, Math.round((performance.now() - t0) / 1000))}/${sn} sn`; }, 500);
      /* ilk kare boş kalmasın: başlık çizildikten sonra kayıt başlar, küçük resim de başlıklı çıkar */
      try { await oyn.goster(b.planlar[ilkP]); oyn.sahne.jenerik(D.baslik, bolumAdi(b, Y), 1); await new Promise(r => setTimeout(r, 260)); kes(); kayitci.start(1000); basladi = true; await jenerik(b, Y, true, ilkP); kes(); await new Promise((ok, no) => { const br = oyn.dinle(t => { if (t === 'son') { br(); ok(); } }); ip.signal.addEventListener('abort', () => { br(); no({ code: 'cancelled' }); }); oyn.oynat(ilkP); }); const z = oyn.saat(); await new Promise(r => { const f = () => { const u = oyn.saat() - z; oyn.sahne.soruKarti({ soru: b.son.soru, a: b.son.a.etiket, b: b.son.b.etiket }, Math.min(1, Math.max(0, (u - .5) / .4))); u > 4 || ip.signal.aborted ? r() : requestAnimationFrame(f); }; f(); }); } finally { clearInterval(sayi); if (kayitci.state !== 'inactive') kayitci.stop(); if (basladi) await Promise.race([bitti, new Promise(r => setTimeout(r, 5000))]); akis.getVideoTracks().forEach(t => t.stop()); }
      if (ip.signal.aborted) throw { code: 'cancelled' }; dosya = new Blob(parca, { type: tip.split(';')[0] });
    } catch (e) { const m = hata(e); if (m) bildir('Video kaydedilemedi. ' + m, 6); }
    oyn.sus(); oyn.sahne.sabitle(null); K.konusma.kayit(false); K.ses.sessiz(sessiz); S.kol.classList.remove('kayitta'); S.kaySerit.hidden = true; kaydediyor = false; if (!acik) return; await kartaGit(Y); if (dosya && acik) videoGoster(dosya, tip);
  }
  /* dikey kapak: başrolün yüzü ve dizinin adı */
  async function kapakYap() {
    const u = await K.p.afis(D, 1080, 1920); if (!u) return null; const i = await new Promise((ok, no) => { const r = new Image(); r.onload = () => ok(r); r.onerror = no; r.src = u; }), c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 1080, 1920); const g = x.createLinearGradient(0, 1000, 0, 1920); g.addColorStop(0, 'rgba(33,7,15,0)'); g.addColorStop(.7, 'rgba(33,7,15,.92)'); x.fillStyle = g; x.fillRect(0, 900, 1080, 1020);
    const m = D.baslik.toLocaleUpperCase('tr').split(' '); let p = 210; const olc = () => { x.font = `400 ${p}px Anton, Impact, sans-serif`; return Math.max(...m.map(w => x.measureText(w).width)); }; while (olc() > 940 && p > 60) p -= 6; const st = []; let r = ''; for (const w of m) { const d = r ? r + ' ' + w : w; if (x.measureText(d).width > 940 && r) { st.push(r); r = w; } else r = d; } st.push(r); x.textAlign = 'center'; x.fillStyle = '#fff6ea'; let y = 1690 - (st.length - 1) * p * 1.12; for (const s of st) { x.fillText(s, 540, y); y += p * 1.12; } x.font = '600 44px Figtree, system-ui, sans-serif'; x.fillText(bolumAdi(D.bolumler[Y], Y), 540, y - p * 1.12 + 78); return new Promise(ok => c.toBlob(ok, 'image/jpeg', .92));
  }
  async function videoGoster(dosya, tip) {
    const u = URL.createObjectURL(dosya), uz = /mp4/.test(tip) ? 'mp4' : 'webm', ad = `${D.baslik} ${Y.length}. bölüm.${uz}`; let ind = null; try { ind = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch { }
    const indir = async (isim, veri, soz) => { try { await ind.save({ filename: isim, data: veri }); bildir(soz, 6); return true; } catch (e) { if (e && e.code !== 'declined') bildir('Bu görünüm dosya kaydedemiyor. Sayfayı tarayıcıda açıp yeniden dene.', 6); return false; } };
    let alindi = !ind; const cik = async () => { if (alindi || await sor('Video silinsin mi?', 'Videoyu henüz cihazına kaydetmedin.', 'Sil', true)) k.kapat(); }; const v = el('video', { src: u, controls: true, playsInline: true, loop: true }); const k = K.p.katman('video', 'Kaydedilen video', el('div.kutu', {}, el('div.kutuBas', {}, el('h2', {}, 'Video hazır'), ikonDugme('kapat', 'Kapat', () => cik())), v, ind ? el('p.not', {}, 'Önce cihazına kaydet. Sonra WhatsApp, Instagram ya da TikTok’ta galeriden seçip paylaş.') : el('p', {}, 'Bu görünüm dosya indiremiyor. Videoya basılı tutup kaydetmeyi dene.'), ind && dugme('ana.genis', 'kaydet', 'Videoyu cihaza kaydet', async () => { if (await indir(ad, dosya, 'Video kaydedildi. Galerinden paylaşabilirsin.')) alindi = true; }), ind && dugme('ikinci.koyu.genis', 'kaydet', 'Kapak resmini kaydet', async () => { const r = await kapakYap().catch(() => null); if (r) indir(`${D.baslik} kapak.jpg`, r, 'Kapak resmi kaydedildi.'); else bildir('Kapak resmi hazırlanamadı.'); }), dugme('ikinci.koyu.genis', null, 'Kapat', cik))); k.kapatIste = cik; k.kapaninca = () => { v.pause(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
  }
  K.izle = { ac, kapat, oynaticiAl, oynatilir, get acik() { return acik; }, bolumAdi, yaziliyor: (d, y) => isler.has(d.id + '|' + y) };
}
