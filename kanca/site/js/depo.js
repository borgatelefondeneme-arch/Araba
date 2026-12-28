/* Kanca depo: diziler önce bu tarayıcıda, izin varsa kişinin özel veri alanında da saklanır.
   Silinen dizi için mezar taşı ({sil, zaman}) tutulur; böylece başka cihazdaki eski kopya onu geri getirmez. */
{
  const A = 'kanca.dizi.', bellek = new Map(), silinen = new Map(); let kol = null; const dinle = new Set(), haber = () => dinle.forEach(f => f());
  const ls = f => { try { return f(window.localStorage); } catch { return null; } };
  const hepsi = () => [...bellek.values()].sort((a, b) => (b.zaman || 0) - (a.zaman || 0));
  /* yarım kalmış bölüm (sonu yazılmamış) saklanmaz, saklanmışsa ayıklanır */
  const tam = b => !!(b && !b.yaziliyor && Array.isArray(b.planlar) && b.planlar.length && b.son && b.son.soru && b.son.a && b.son.b);
  const saglam = d => { if (!d || !d.id || !d.baslik || !Array.isArray(d.kadro) || !d.kadro.length) return null; d.bolumler = Object.fromEntries(Object.entries(d.bolumler || {}).filter(x => tam(x[1]))); return d; };
  const temiz = d => { const t = JSON.parse(JSON.stringify(d, (k, v) => k.startsWith('_') ? undefined : v)); return saglam(t) || t; };
  /* a'nın içine b'den eksik olanları katar; ortak bölümde a kazanır */
  const kat = (a, b) => { for (const k of ['bolumler', 'secimler', 'gezilen']) if (b[k]) a[k] = { ...b[k], ...(a[k] || {}) }; return a; };
  const yerel = (id, v) => ls(s => { s.setItem(A + id, JSON.stringify(v)); return true; });

  const oku = () => ls(s => { for (let i = 0; i < s.length; i++) { const k = s.key(i); if (!k || !k.startsWith(A)) continue; try { const v = JSON.parse(s.getItem(k)); if (v && v.sil) silinen.set(v.id, v.zaman); else { const d = saglam(v); if (d) bellek.set(d.id, d); } } catch { } } });
  const yazan = new Map(), uyu = ms => new Promise(r => setTimeout(r, ms));   // belge başına tek yazma; hata olursa üç kez dener
  async function uzak(id, veri) {
    if (!kol) return; const o = yazan.get(id); if (o) { o.sira = veri; return; } const k = { sira: null }; yazan.set(id, k); let v = veri, deneme = 0;
    try { while (v) { k.sira = null; try { await kol.doc(id).set(v.sil ? { sil: true, zaman: v.zaman } : { d: JSON.stringify(v), zaman: v.zaman }); deneme = 0; v = k.sira; } catch { if (k.sira) { v = k.sira; continue; } if (++deneme > 3) break; await uyu(1500 * deneme); v = k.sira || v; } } } finally { yazan.delete(id); }
  }
  oku();

  K.depo = {
    hepsi, al: id => bellek.get(id) || null, dinle: f => { dinle.add(f); return () => dinle.delete(f); },
    kaydet(d) { const e = bellek.get(d.id); if (e && e !== d) kat(d, e); d.zaman = Date.now(); const t = temiz(d); bellek.set(d.id, d); silinen.delete(d.id); const yer = yerel(d.id, t); uzak(d.id, t); haber(); return !!yer || !!kol; },
    sil(id) { const m = { id, sil: true, zaman: Date.now() }; bellek.delete(id); silinen.set(id, m.zaman); if (!yerel(id, m)) ls(s => s.removeItem(A + id)); uzak(id, m); haber(); },
    async bagla() {
      if (!window.claude || !window.claude.use) return false;
      try {
        const [db, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !u) return false; const kim = await u.id(); if (!kim) return false; kol = db.collection('data/users/' + kim); const s = await kol.get(); let yeni = false; const gorulen = new Set();
        for (const x of s.docs) {
          let v; try { v = x.data(); } catch { continue; } const id = x.id, e = bellek.get(id), sz = silinen.get(id) || 0, uz = v.zaman || 0; gorulen.add(id);
          if (v.sil) { if (e && (e.zaman || 0) > uz) uzak(id, temiz(e)); else if (e) { bellek.delete(id); silinen.set(id, uz); yerel(id, { id, sil: true, zaman: uz }); yeni = true; } continue; }
          let y; try { y = saglam(JSON.parse(v.d)); } catch { continue; } if (!y) continue;
          if (sz && sz >= uz) { uzak(id, { id, sil: true, zaman: sz }); continue; } silinen.delete(id);
          if (!e) { bellek.set(id, y); yerel(id, y); yeni = true; continue; }
          const once = JSON.stringify(temiz(e)); if ((e.zaman || 0) >= uz) kat(e, y); else { const z = kat(y, e); Object.assign(e, z); } const son = temiz(e), sm = JSON.stringify(son); if (sm !== once) { yerel(id, son); yeni = true; } if (sm !== v.d) uzak(id, son);
        }
        if (!s.metadata || !s.metadata.fromCache) { for (const y of bellek.values()) if (!gorulen.has(y.id)) uzak(y.id, temiz(y)); }
        if (yeni) haber(); return yeni;
      } catch { kol = null; return false; }
    }
  };
}
