/* Senaryoda yeni resim çizdirme: pencerenin açılış ayarları, bekleme süresi, vazgeçme, bitince yerine oturma. node test/resim_test.mjs */
import { ac } from './kopru.mjs'; import fs from 'node:fs';
const de = (o, m) => { console.log(o ? 'tamam' : 'HATA', m); if (!o) process.exitCode = 1; };
const t = await ac({ canli: false }), p = t.sayfa; await p.waitForSelector('#vitrin .afis');
p.setDefaultTimeout(12000);
await p.addInitScript(() => {
  /* ressam: ilk çizim sürer ve durdurulabilir, sonrakiler hemen biter */
  const svg = '<svg viewBox="0 0 800 800"><defs><linearGradient id="a"><stop offset="0" stop-color="#246"/><stop offset="1" stop-color="#8ac"/></linearGradient></defs><g id="nesne">' + Array.from({ length: 40 }, (_, i) => `<path d="M${200 + i * 5} 200L${600 - i * 3} 600L${240 + i} 640Z" fill="url(#a)" stroke="#123" stroke-width="4"/>`).join('') + '</g></svg>';
  window.__istek = []; const asil = window.claude.use; let n = 0; window.claude.use = async a => { if (a !== 'sample') return asil(a); const f = async (i, o = {}) => { const m = typeof i === 'string' ? i : JSON.stringify(i); if (!/<svg/.test(m)) throw { code: 'upstream_error' }; window.__istek.push(m); if (n++ === 0) await new Promise((_, no) => o.signal && o.signal.addEventListener('abort', () => no({ code: 'aborted' }))); o.onText && o.onText({ text: svg, delta: svg }); return { text: svg }; }; f.json = async () => { throw { code: 'upstream_error' }; }; return f; };
});
await p.reload(); await p.waitForSelector('#vitrin .afis');
const v = JSON.parse(fs.readFileSync(new URL('../site/vitrin/eksi-bir.json', import.meta.url)));
await p.evaluate(async v => {
  const d = { ...v, id: 'resimdene', secimler: {}, biten: {}, zaman: Date.now() }; delete d.vitrin; delete d.gizli; delete d.sesli; d.bolumler = { 1: JSON.parse(JSON.stringify(v.bolumler['1'])) };
  d.bolumler['1'].planlar.unshift({ t: 'soz', kim: d.kadro[0].ad, soz: 'Vazo nerede?', duygu: 'sakin', cekim: 'gogus', mekan: 'sokak', vakit: 'gece' }); K.depo.kaydet(d);
  K.app.diziAc(K.depo.al('resimdene'));
}, v);
await p.waitForTimeout(500); await p.click('.dizi .sira .ikinci'); await p.waitForSelector('.cekimler li');
const esyaSatiri = await p.evaluate(() => K.depo.al('resimdene').bolumler['1'].planlar.findIndex(q => q.t === 'esya' && !/^cizim/.test(q.esya)));
const ac_ = async i => { await p.locator('.cekim').nth(i).click(); await p.waitForSelector('.duzen'); };
/* gece sahnesi */
await ac_(0); await p.locator('.duzen select').filter({ has: p.locator('option[value="yeniNesne"]') }).first().selectOption('yeniNesne').catch(() => {}); await p.waitForSelector('.kayitK');
de(await p.locator('.kayitK select option[value="olay"]').count() === 0, 'yüzlü çekimin yanına olay anı istenmez'); await p.click('.kayitK >> text=Vazgeç'); await p.waitForTimeout(300); await p.locator('.cekim').nth(0).click();
const onceki = await p.evaluate(i => JSON.stringify(K.depo.al('resimdene').bolumler['1'].planlar[i]), esyaSatiri);
await p.evaluate(i => { const b = K.depo.al('resimdene').bolumler['1']; b.planlar[i].vakit = 'gece'; }, esyaSatiri); await ac_(esyaSatiri); await p.locator('.duzen select').first().selectOption('yeniNesne'); await p.waitForSelector('.kayitK');
const alanlar = () => p.evaluate(() => [...document.querySelectorAll('.kayitK label.alan')].filter(l => !l.hidden).map(l => [l.querySelector('span').textContent, (x => x.tagName === 'SELECT' ? x.selectedOptions[0].textContent : x.value)(l.querySelector('input,select,textarea'))]));
await p.locator('.kayitK select').filter({ has: p.locator('option[value="olay"]') }).selectOption('olay'); const a = Object.fromEntries(await alanlar()); console.log(JSON.stringify(a));
de('Üstünde okunan yazı' in a, 'olay anında da okunan yazı sorulur'); de(a['Hareketi'] === 'Dursun', 'hareket dursun ile açılır'); de(a['Işık'] === (await p.evaluate(i => K.sahne.geceMi(K.depo.al('resimdene').bolumler['1'].planlar, i), esyaSatiri) ? 'Gece' : 'Gündüz'), 'ışık sahnenin vaktiyle açılır: ' + a['Işık']);
await p.locator('.kayitK input').first().fill('Vazo rafta sallanıyor'); await p.locator('.kayitK label.alan:has-text("okunan yazı") input').fill('Beni ara'); await p.click('.kayitK .ana'); await p.waitForSelector('.duzen >> text=/Çiziliyor.*Vazgeç/', { timeout: 6000 }).catch(() => {});
await p.waitForTimeout(1300); const yz = await p.locator('.duzen button').allTextContents(); de(yz.some(x => /Çiziliyor, yaklaşık \d+ sn · Vazgeç/.test(x)), 'beklerken süre ve vazgeç görünür: ' + yz.find(x => /iziliyor/.test(x)));
de(/Beni ara/.test(await p.evaluate(() => window.__istek[0] || '')), 'yazı ressama gider');
await p.click('.duzen >> text=/Vazgeç/'); await p.waitForTimeout(500); de(await p.evaluate(([i, o]) => { const d = K.depo.al('resimdene'), q = { ...d.bolumler['1'].planlar[i] }, e = JSON.parse(o); return q.esya === e.esya && ![...document.querySelectorAll('.duzen option')].some(o => /^Vazo rafta/.test(o.textContent)); }, [esyaSatiri, onceki]), 'vazgeçince çekim eski hâline döner, yarım çizim kalmaz'); de(!/çizilemedi/.test(await p.evaluate(() => document.body.innerText)), 'vazgeçmek hata gibi anlatılmaz');
/* ikinci çizim biter */
await p.locator('.duzen select').first().selectOption('yeniNesne'); await p.waitForSelector('.kayitK'); await p.locator('.kayitK select').filter({ has: p.locator('option[value="olay"]') }).selectOption('olay'); await p.locator('.kayitK input').first().fill('Vazo rafta sallanıyor'); await p.click('.kayitK .ana'); await p.waitForFunction(i => { const d = K.depo.al('resimdene'), k = d.bolumler['1'].planlar[i].esya; return d.cizimler && d.cizimler[k] && d.cizimler[k].svg; }, esyaSatiri, { timeout: 15000 }).catch(() => {});
await p.waitForTimeout(1500); de(await p.locator('.duzen >> text=Bu resmi yeniden çiz').count() === 1, 'vazgeçilen ad yeniden çizdirilir; bitince satırda yeniden çiz düğmesi durur');
de(!t.hatalar.length, 'sayfa hatası yok ' + t.hatalar.slice(0, 3).join(' | ')); await t.kapat(); process.exit(process.exitCode || 0);
