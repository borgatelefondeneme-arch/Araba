/* Kanca depo: diziler önce bu tarayıcıda, izin varsa kişinin özel veri alanında da saklanır.
   Silinen dizi için mezar taşı ({sil, zaman}) tutulur; böylece başka cihazdaki eski kopya onu geri getirmez.
   Her yerel kayıt sahibinin kimliğini taşır: aynı tarayıcıdaki başka bir hesabın dizileri görünmez ve taşınmaz. */
{
  const A = 'kanca.dizi.', F = 'kanca.foto.', bellek = new Map(), silinen = new Map(); let kol = null, kimlik = null; const dinle = new Set(), haber = () => dinle.forEach(f => f()), kayipD = new Set();
  const ls = f => { try { return f(window.localStorage); } catch { return null; } };
  const hepsi = () => [...bellek.values()].sort((a, b) => (b.zaman || 0) - (a.zaman || 0));
  /* yarım kalmış bölüm (sonu yazılmamış) saklanmaz, saklanmışsa ayıklanır */
  const tam = b => !!(b && !b.yaziliyor && Array.isArray(b.planlar) && b.planlar.length && b.son && b.son.soru && b.son.a && b.son.b);
  const saglam = d => { if (!d || !d.id || !d.baslik || !Array.isArray(d.kadro) || !d.kadro.length) return null; d.bolumler = Object.fromEntries(Object.entries(d.bolumler || {}).filter(x => tam(x[1]))); return d; };
  const temiz = d => { const t = JSON.parse(JSON.stringify(d, (k, v) => k.startsWith('_') ? undefined : v)); return saglam(t) || t; };
  /* a'nın içine b'den eksik olanları katar; ortak bölümde a kazanır */
  const kat = (a, b) => { for (const k of ['bolumler', 'secimler', 'gezilen', 'biten']) if (b[k]) a[k] = { ...b[k], ...(a[k] || {}) }; for (const [k, c] of Object.entries(b.cizimler || {})) { const x = (a.cizimler = a.cizimler || {})[k]; if (!x || (!x.svg && c.svg)) a.cizimler[k] = c; } if (a.yildiz && b.yildiz && !a.yildiz.svg && a.yildiz.kod === b.yildiz.kod && b.yildiz.svg) a.yildiz.svg = b.yildiz.svg; if (b.dogum > (a.dogum || 0)) a.dogum = b.dogum; return a; };
  /* hesaba giden kopya: hiçbir çekimde geçmeyen çizimler gönderilmez, uzun dizi sıkıştırılır (belge başına yer sınırlı) */
  const sade = v => { const { sahip, ...y } = v; if (y.cizimler) { const g = new Set(Object.values(y.bolumler || {}).flatMap(b => b.planlar.flatMap(p => [p.esya, p.nesne, p.mekan]))); y.cizimler = Object.fromEntries(Object.entries(y.cizimler).filter(x => g.has(x[0]))); } return JSON.stringify(y); };
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const paket = async m => { if (m.length < 90000 || typeof CompressionStream === 'undefined') return { d: m }; return { z: b64(new Uint8Array(await new Response(new Blob([m]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())) }; };
  const paketAc = async v => v.z ? new Response(new Blob([Uint8Array.from(atob(v.z), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : v.d;
  const yerel = (id, v) => ls(s => { s.setItem(A + id, JSON.stringify(kimlik ? { ...v, sahip: kimlik } : v)); return true; });

  /* sahibi yazılı kayıtlar, hesabın kim olduğu belli olana dek gösterilmez: aynı telefonda başka hesap açılmış olabilir */
  const tutulan = new Map(), geciken = new Set(), hesapVar = () => !!(window.claude && window.claude.use);
  const birak = kim => { const v = tutulan.size > 0; for (const [id, d] of tutulan) { if (kim && d.sahip !== kim) continue; const e = bellek.get(id); if (e) kat(e, d); else bellek.set(id, d); } tutulan.clear(); for (const id of geciken) { const e = bellek.get(id); if (e) yerel(id, temiz(e)); } geciken.clear(); if (v) haber(); return v; };
  const oku = () => ls(s => { for (let i = 0; i < s.length; i++) { const k = s.key(i); if (!k || !k.startsWith(A)) continue; try { const v = JSON.parse(s.getItem(k)); if (v && v.sil) silinen.set(v.id, { zaman: v.zaman, sahip: v.sahip }); else { const d = saglam(v); if (d) (d.sahip && hesapVar() ? tutulan : bellek).set(d.id, d); } } catch { } } });
  const yazan = new Map(), uyu = ms => new Promise(r => setTimeout(r, ms));   // belge başına tek yazma; hata olursa üç kez dener
  async function uzak(id, veri) {
    if (!kol) return false; const o = yazan.get(id); if (o) { o.sira = veri; return o.soz; } const k = { sira: null }; yazan.set(id, k); let v = veri, deneme = 0;
    k.soz = (async () => { try { while (v) { k.sira = null; try { await kol.doc(id).set(v.sil ? { sil: true, zaman: v.zaman } : { ...await paket(sade(v)), zaman: v.zaman }); deneme = 0; v = k.sira; } catch { if (k.sira) { v = k.sira; continue; } if (++deneme > 3) return false; await uyu(1500 * deneme); v = k.sira || v; } } return true; } finally { yazan.delete(id); } })(); return k.soz;
  }
  oku();

  K.depo = {
    hepsi, al: id => bellek.get(id) || null, dinle: f => { dinle.add(f); return () => dinle.delete(f); }, kayipDinle: f => { kayipD.add(f); },
    kaydet(d) {
      if (tutulan.has(d.id)) { d.zaman = Date.now(); bellek.set(d.id, d); geciken.add(d.id); haber(); return true; }
      /* aynı tarayıcının öteki sekmesi bu arada bölüm yazmış ya da diziyi silmiş olabilir */
      const y = ls(s => JSON.parse(s.getItem(A + d.id))), sz = silinen.get(d.id); if (!d.vitrin && (sz || (y && y.sil))) { if (bellek.delete(d.id)) haber(); return true; } if (sz) d.dogum = sz.zaman;
      if (y && !y.sil && (!y.sahip || y.sahip === kimlik) && (y.zaman || 0) > (d.dogum || 0)) { const q = saglam(y); q && kat(d, q); }
      const e = bellek.get(d.id); if (e && e !== d) kat(d, e); d.zaman = Date.now(); const t = temiz(d); bellek.set(d.id, d); silinen.delete(d.id); const yer = yerel(d.id, t); const u = uzak(d.id, t), hs = !!kol; if (hs || !yer) u.then(oldu => { if (!oldu) kayipD.forEach(f => f(yer ? 'hesap' : '')); }); haber(); return !!yer || !!kol;
    },
    sil(id) { tutulan.delete(id); const m = { id, sil: true, zaman: Date.now() }; bellek.delete(id); silinen.set(id, { zaman: m.zaman, sahip: kimlik }); if (!yerel(id, m)) ls(s => s.removeItem(A + id)); ls(s => { for (let i = s.length - 1; i >= 0; i--) { const k = s.key(i); if (k && k.startsWith(F + 'ozel:' + id + ':')) s.removeItem(k); } }); uzak(id, m); haber(); },
    /* kişinin mekân olarak kullandığı fotoğraflar yalnız bu cihazda durur, hesaba gönderilmez */
    fotolar: () => { const r = {}; ls(s => { for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && k.startsWith(F)) r[k.slice(F.length)] = s.getItem(k); } }); return r; }, fotoKoy: (kod, veri) => !!ls(s => { s.setItem(F + kod, veri); return true; }),
    async bagla() {
      if (!hesapVar()) return birak();
      try {
        const [db, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !u) return birak(); const kim = await u.id(); if (!kim) return birak(); kimlik = kim; let yeni = birak(kim);
        for (const [id, d] of [...bellek]) { if (d.sahip && d.sahip !== kim) { bellek.delete(id); yeni = true; } else if (!d.sahip) { d.sahip = kim; yerel(id, temiz(d)); } } for (const [id, m] of [...silinen]) if (m.sahip && m.sahip !== kim) silinen.delete(id);
        kol = db.collection('data/users/' + kim); let s; for (let n = 1; ; n++) try { s = await kol.get(); break; } catch (h) { if (n > 2) throw h; await uyu(1200 * n); } const gorulen = new Set();
        for (const x of s.docs) {
          let v; try { v = x.data(); } catch { continue; } const id = x.id, e = bellek.get(id), sz = (silinen.get(id) || {}).zaman || 0, uz = v.zaman || 0; gorulen.add(id);
          if (v.sil) { if (e && (e.zaman || 0) > uz) uzak(id, temiz(e)); else if (e) { bellek.delete(id); silinen.set(id, { zaman: uz, sahip: kim }); yerel(id, { id, sil: true, zaman: uz }); yeni = true; } continue; }
          let y, vd; try { vd = await paketAc(v); y = saglam(JSON.parse(vd)); } catch { continue; } if (!y) continue; y.sahip = kim;
          if (sz && sz >= uz) { uzak(id, { id, sil: true, zaman: sz }); continue; } silinen.delete(id);
          if (!e || (y.dogum || 0) > (e.zaman || 0)) { bellek.set(id, y); yerel(id, y); yeni = true; continue; }
          const once = JSON.stringify(temiz(e)); if ((e.dogum || 0) > uz) { /* bu cihazda baştan başlatılmış, hesaptaki eski hali alınmaz */ } else if ((e.zaman || 0) >= uz) kat(e, y); else { const z = kat(y, e); Object.assign(e, z); } const son = temiz(e), sm = JSON.stringify(son); if (sm !== once) { yerel(id, son); yeni = true; } if (sade(son) !== vd) uzak(id, son);
        }
        if (!s.metadata || !s.metadata.fromCache) { for (const y of bellek.values()) if (!gorulen.has(y.id)) uzak(y.id, temiz(y)); }
        if (yeni) haber(); return yeni;
      } catch { const b = birak(kimlik); if (kol) { kol = null; kayipD.forEach(f => f('gelmedi')); } return b; }
    }
  };
}
