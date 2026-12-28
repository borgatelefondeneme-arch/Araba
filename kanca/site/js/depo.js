/* Kanca depo: diziler önce bu tarayıcıda, izin varsa kişinin özel veri alanında da saklanır. */
{
  const A = 'kanca.dizi.', bellek = new Map(); let db = null, kim = null, kol = null; const dinle = new Set();
  const ls = f => { try { return f(window.localStorage); } catch { return null; } };
  const hepsi = () => [...bellek.values()].sort((a, b) => (b.zaman || 0) - (a.zaman || 0));
  const oku = () => ls(s => { for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && k.startsWith(A)) { try { const d = JSON.parse(s.getItem(k)); if (d && d.id && d.baslik && Array.isArray(d.kadro)) bellek.set(d.id, d); } catch { } } } });
  const temiz = d => JSON.parse(JSON.stringify(d, (k, v) => k.startsWith('_') || k === 'yaziliyor' ? undefined : v));
  const yazan = new Map();   // belge başına tek yazma
  async function uzak(id, veri) { if (!kol) return; const o = yazan.get(id); if (o) { o.sira = { veri }; return; } const k = { sira: null }; yazan.set(id, k); try { let v = { veri }; while (v) { k.sira = null; const r = kol.doc(id); v.veri ? await r.set({ d: JSON.stringify(v.veri), zaman: v.veri.zaman }) : await r.delete(); v = k.sira; } } catch { } finally { yazan.delete(id); } }
  oku();
  K.depo = {
    hepsi, al: id => bellek.get(id) || null, dinle: f => { dinle.add(f); return () => dinle.delete(f); },
    kaydet(d) { d.zaman = Date.now(); const t = temiz(d); bellek.set(d.id, d); let yer = ls(s => { s.setItem(A + d.id, JSON.stringify(t)); return true; }); uzak(d.id, t); dinle.forEach(f => f()); return !!yer || !!kol; },
    sil(id) { bellek.delete(id); ls(s => s.removeItem(A + id)); uzak(id, null); dinle.forEach(f => f()); },
    async bagla() {
      if (!window.claude || !window.claude.use) return; try { const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!d || !u) return; db = d; kim = await u.id(); if (!kim) return; kol = db.collection('data/users/' + kim); const s = await kol.get(); let yeni = false; for (const x of s.docs) { try { const v = x.data(), y = JSON.parse(v.d), e = bellek.get(y.id); if (y && y.id && y.baslik && (!e || (e.zaman || 0) < (y.zaman || 0))) { bellek.set(y.id, y); ls(q => q.setItem(A + y.id, JSON.stringify(y))); yeni = true; } } catch { } } const var_ = new Set(s.docs.map(x => x.id)); if (!s.metadata || !s.metadata.fromCache) for (const y of bellek.values()) if (!var_.has(y.id)) uzak(y.id, temiz(y)); if (yeni) dinle.forEach(f => f()); } catch { kol = null; }
    }
  };
}
