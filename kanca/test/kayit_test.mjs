/* Video kaydı gerçekten yapılır: node test/kayit_test.mjs [hepsi] [klasör]
   Karar satırı olan ikinci bölümün ilk çekimi, "Kararın" ve "Dizinin adı" ayarlarının birleşimleriyle kaydedilir.
   hepsi: dokuz birleşimin dokuzu. klasör verilirse videolar oraya yazılır. */
import fs from 'node:fs'; import path from 'node:path'; import { ac } from './kopru.mjs';
const hepsi = process.argv.includes('hepsi'), kl = process.argv.slice(2).find(x => x !== 'hepsi'); kl && fs.mkdirSync(kl, { recursive: true }); let kotu = 0; const de = (k, m) => { console.log(k ? 'tamam' : 'HATA', m); if (!k) kotu++; };
const L = [['ust', 'ust'], ['ust', 'orta'], ['bas', 'ust'], ['0', 'ust'], ...(hepsi ? [['ust', 'yok'], ['bas', 'orta'], ['bas', 'yok'], ['0', 'orta'], ['0', 'yok']] : [])];
const kos = async liste => {
  const t = await ac({ canli: false }), p = t.sayfa; p.on('pageerror', e => de(false, 'sayfa hatası: ' + e.message)); await p.waitForSelector('#vitrin .afis'); await p.waitForFunction(() => K.app.dizi('dolapta-kocam-var')); const sec = (ad, v) => p.locator('.kayitK label.alan', { has: p.locator('span', { hasText: new RegExp('^' + ad + '$') }) }).locator('select').selectOption(v);
  for (const [karar, ad] of liste) {
    await p.evaluate(() => { const d = K.app.dizi('dolapta-kocam-var'); K.app.diziAc(d); K.app.oynat(d, '1a'); }); await p.waitForTimeout(1500); await p.click('[aria-label="Bölümü video olarak kaydet"]'); await p.waitForSelector('.kayitK');
    if (karar === 'ust' && ad === 'ust') de(await p.locator('.kayitK select').evaluateAll(l => l.map(s => s.value).join()) === (await p.evaluate(() => { const l = [...document.querySelectorAll('.kayitK select')]; return ['tam', l[1].value, l[2].value, 'ust', '1', 'ust', 'ben', l[7].value].join(); })), 'pencere hazır ayarlarla açılıyor');
    await sec('Neresi', 'kendi'); await sec('Şu çekimden', '0'); await sec('Şu çekime', '0'); await sec('Kararın', karar); await sec('Dizinin adı', ad); await sec('Görüntü', '720'); await p.click('.kayitK .ana');
    const son = await p.waitForFunction(() => document.querySelector('.video video') ? 'video' : /kaydedilemedi/.test(document.getElementById('bildir').textContent) ? 'uyarı' : null, null, { timeout: 90000 }).then(h => h.jsonValue()).catch(() => 'süre doldu');
    let boy = 0; if (son === 'video') { const v = await p.evaluate(async () => { const b = await (await fetch(document.querySelector('.video video').src)).blob(), u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }); const d = Buffer.from(v, 'base64'); boy = d.length; kl && fs.writeFileSync(path.join(kl, `${karar}_${ad}.webm`), d); }
    de(son === 'video' && boy > 60000, `karar ${karar}, ad ${ad}: ${son}, ${Math.round(boy / 1024)} KB`); await p.evaluate(() => { document.getElementById('bildir').textContent = ''; const v = document.querySelector('.video video'); }); if (son === 'video') { await p.locator('.video .kutu > button', { hasText: 'Kapat' }).click(); await p.locator('.sor button', { hasText: /^Sil$/ }).click(); await p.waitForSelector('.video video', { state: 'detached' }); } await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  }
  await t.kapat();
};
const y = Math.ceil(L.length / 2); await Promise.all([kos(L.slice(0, y)), kos(L.slice(y))]); process.exit(kotu ? 1 : 0);
