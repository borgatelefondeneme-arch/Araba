// Sahne motorundan örnek kareler alır: node sahne_kare.mjs çıktı.png
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright'); import { baslat } from './sunucu.mjs';
const { s, url } = await baslat(); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const cik = process.argv[2] || 'kare.png';
const p = await b.newPage({ viewport: { width: 260, height: 563 }, deviceScaleFactor: 1 }); p.on('console', m => console.log('K:', m.text())); p.on('pageerror', e => console.log('HATA', e.message)); await p.goto(url + 'test/sahne.html');
const planlar = JSON.parse(process.argv[3] || 'null') || [
  { p: { t: 'yer', mekan: 'yali', yazi: 'Üç yıl önce' }, ust: 'Üç yıl önce' },
  { p: { t: 'soz', kim: 'D', duygu: 'sakin', cekim: 'gogus', mekan: 'mahalle', soz: 'x' }, agiz: 0 },
  { p: { t: 'soz', kim: 'D', duygu: 'mutlu', cekim: 'yakin', mekan: 'avlu', soz: 'x' }, agiz: .5 },
  { p: { t: 'soz', kim: 'H', duygu: 'ofkeli', cekim: 'yakin', mekan: 'arasokak', soz: 'x' }, agiz: 1 },
  { p: { t: 'soz', kim: 'R', duygu: 'uzgun', cekim: 'cokyakin', mekan: 'depo', soz: 'x' }, agiz: .25, goz: 1 },
  { p: { t: 'soz', kim: 'H', karsi: 'R', duygu: 'saskin', karsiDuygu: 'sinsi', cekim: 'ikili', mekan: 'depo', soz: 'x' }, agiz: .6 },
  { p: { t: 'bakis', kim: 'H', karsi: 'Y', duygu: 'sakin', karsiDuygu: 'mutlu', cekim: 'gozler', mekan: 'teras' } },
  { p: { t: 'esya', esya: 'telefon', kimden: 'Annem', yazi: 'Defne, kızım. Kapıyı açma.', mekan: 'mutfak' } },
  { p: { t: 'esya', esya: 'mektup', yazi: 'Bu satırları okuyorsan ben artık yokum.', mekan: 'mutfak' }, u: 4 },
  { p: { t: 'esya', esya: 'kolye', mekan: 'yatakodasi' } }];
const kareler = await p.evaluate(async planlar => { const t = document.getElementById('c'); const s = K.sahne.olustur(t, { dpr: 1 }); const O = { D: 'e_dede', H: 'e_haki', R: 'e_deri', Y: 'c_yagmur' }; const bul = a => ({ ad: a, oyuncu: O[a] || a }); const r = []; for (const q of planlar) { K.sahne._goz = q.goz ?? 0; await s.plan(q.p, { bul, sure: 4, simdi: 50 }); await new Promise(z => setTimeout(z, q.goz ? 300 : 0)); s.ustYazi(q.ust || null); s.altyazi(q.p.soz ? { metin: 'Bu kapıdan bir daha çıkarsan geri dönme.', aktif: 3, kim: 'Halil' } : null); for (let i = 0; i < 12; i++) { s.agiz(q.agiz || 0); s.ciz(50 + i * .1); } s.ciz(50 + (q.u || 1.8)); r.push(t.toDataURL('image/jpeg', .9)); } return r; }, planlar);
const html = '<body style="margin:0;background:#222;display:flex;flex-wrap:wrap;gap:4px;width:1320px">' + kareler.map(k => `<img src="${k}" width=260>`).join(''); const q = await b.newPage({ viewport: { width: 1320, height: Math.ceil(kareler.length / 5) * 568 } }); await q.setContent(html); await q.screenshot({ path: cik }); await b.close(); s.close();
