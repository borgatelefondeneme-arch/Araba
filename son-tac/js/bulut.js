// Kalıcı kayıt. Tarayıcı belleğine güvenilmez: iPhone, başka bir sitenin içinde açılan sayfanın belleğini uygulama kapanınca siler.
// Oyun claude.ai içinde açıldığında kayıt oyuncunun hesabındaki özel alana da yazılır (data/users/<kimlik>/kayit, yalnız kendisi görür);
// başka yerde (düz site, APK) yalnız tarayıcı belleği kullanılır. "yedek" en ileri kayıttır, daha geride bir oyun üstüne yazılırken saklanır.
export const KAYIT = 'sontac_v1', YEDEK = 'sontac_yedek';
const ARA = 20000, KIM = Math.random().toString(36).slice(2), bekle = (ms) => new Promise(r => setTimeout(r, ms));
const al = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, koy = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return localStorage.getItem(k) === v; } catch { return false; } };
export const coz = (s) => { try { const S = typeof s === 'string' ? JSON.parse(s) : s; return S?.v === 1 && S.flags ? S : null; } catch { return null; } };
export const ilerleme = (S) => S ? (S.tur || 0) * 1e5 + (S.dunya || 1) * 1e3 + (S.day || 1) : 0;
export const enYeni = (...L) => L.filter(Boolean).sort((a, b) => (b.an || 0) - (a.an || 0))[0] || null;
export const yerel = {
  oku: () => coz(al(KAYIT)), yedek: () => coz(al(YEDEK)),
  sakla(S) { const e = coz(al(KAYIT)); if (e && ilerleme(e) > ilerleme(S) && ilerleme(e) >= ilerleme(yerel.yedek())) koy(YEDEK, JSON.stringify(e)); },
  yaz(s) { yerel.sakla(coz(s)); return koy(KAYIT, s); }, sil() { yerel.sakla(null); return koy(KAYIT, null); },
};
// önbellekten gelen eski kopyayı değil, sunucunun kesin cevabını bekler
const tek = (d) => new Promise((r, x) => { let dur, bit = 0; const o = (s) => { if (bit || s.metadata?.fromCache) return; bit = 1; dur?.(); r(s.exists ? s.data() : null); }; try { dur = d.onSnapshot(o, (e) => { if (!bit) { bit = 1; x(e); } }); if (bit) dur?.(); } catch (e) { x(e); return; } d.get().then(o, () => { }); });

export const bulut = {
  durum: globalThis.claude?.use ? 'bekliyor' : 'yok', kayit: null, yedek: null, son: 0, bakis: 0, L: [],
  dinle(f) { this.L.push(f); return () => { this.L = this.L.filter(q => q !== f); }; },
  haber() { for (const f of this.L) try { f(); } catch (e) { console.error(e); } },
  ac() { return this.is ||= this.durum === 'yok' ? Promise.resolve() : this.baglan(); },
  tekrar() { if (this.durum === 'kapali') { this.durum = 'bekliyor'; this.is = null; this.ac(); } },
  async baglan() {
    try {
      const c = globalThis.claude, [db, user] = await Promise.all([c.use('db'), c.use('user')]), id = await user?.id(); if (!db || !id) throw { code: 'yok' };
      this.db = db; this.id = id; const yol = `data/users/${id}/`; this.d1 = db.doc(yol + 'kayit'); this.d2 = db.doc(yol + 'yedek');
      const [a, b] = await Promise.all([tek(this.d1), tek(this.d2)]); this.kayit = coz(a?.s); this.yedek = coz(b?.s); this.bakis = Date.now(); this.durum = 'hazir'; this.hata = '';
    } catch (e) { this.durum = 'kapali'; this.hata = e?.code || String(e); }
    this.haber(); if (this.durum === 'hazir') this.pompa();
  },
  // s: kayıt metni. Yeni gün, göç ya da uygulamadan çıkış hemen yazılır, gündüzün sıradan kayıtları 20 saniyede bir
  yaz(s, acele) { if (this.durum === 'yok') return Promise.resolve(); this.bek = s; const S = coz(s); return this.pompa(acele || !this.kayit || ilerleme(S) !== ilerleme(this.kayit)); },
  async pompa(acele) {
    if (this.durum !== 'hazir' || this.dur || !this.bek) return; if (this.ya) { await this.ya; if (acele) return this.pompa(true); return; }
    clearTimeout(this.z); const kal = ARA - (Date.now() - this.son); if (!acele && kal > 0) { this.z = setTimeout(() => this.pompa(), kal); return; }
    const s = this.bek; this.bek = null; this.ya = this.gonder(s); try { await this.ya; } finally { this.ya = null; } if (this.bek) this.pompa();
  },
  async gonder(s) {
    const S = coz(s); if (!S) return; try {
      if (Date.now() - this.bakis > 180000) { const a = await tek(this.d1), B = coz(a?.s); this.bakis = Date.now(); if (B && a.c !== KIM && (B.an || 0) > (this.kayit?.an || 0) && this.baska) { this.kayit = B; this.bek ||= s; this.dur = 1; this.baska(B); return; } }
      const K = this.kayit; if (K && ilerleme(K) > ilerleme(S) && ilerleme(K) >= ilerleme(this.yedek)) { await this.d2.set({ v: 1, t: K.an || 0, s: JSON.stringify(K) }); this.yedek = K; }
      await this.d1.set({ v: 1, t: S.an || 0, c: KIM, gun: S.day, diyar: S.dunya || 1, s }); this.kayit = S; this.son = this.bakis = Date.now(); this.hata = '';
    } catch (e) { const k = e?.code || ''; this.hata = k || String(e); this.bek ||= s; this.son = Date.now(); if (!['unavailable', 'resource_exhausted', ''].includes(k)) { this.durum = 'kapali'; } }
    this.haber();
  },
  surdur() { this.dur = 0; this.pompa(true); }, // başka cihazdaki kayıt yerine buradaki sürsün
};
// En ileri yedek, yalnız şimdiki oyundan ilerideyse gösterilir
export const eskisi = (S) => { const y = [bulut.yedek, yerel.yedek()].filter(Boolean).sort((a, b) => ilerleme(b) - ilerleme(a))[0]; return y && ilerleme(y) > ilerleme(S) ? y : null; };

// ---- elden taşınan kayıt kodu ----
const b64 = (u) => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, b64c = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const boru = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(T)).arrayBuffer());
export async function kodYap(S) { const u = new TextEncoder().encode(JSON.stringify(S)); try { return 'SONTAC-Z' + b64(await boru(u, new CompressionStream('deflate-raw'))); } catch { return 'SONTAC-D' + b64(u); } }
export async function kodOku(t) { const m = String(t).replace(/\s+/g, '').match(/SONTAC-([ZD])([\w-]+)/); if (!m) return null; try { let u = b64c(m[2]); if (m[1] === 'Z') u = await boru(u, new DecompressionStream('deflate-raw')); return coz(new TextDecoder().decode(u)); } catch { return null; } }
export { bekle };
