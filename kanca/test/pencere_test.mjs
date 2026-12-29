/* Çökme koruması sınaması: node test/pencere_test.mjs. İki pencere açıkken ses motoru "çöktü" sayılmamalı; işaret sahipsiz kaldıysa sayılmalı. */
import { createRequire } from 'node:module'; import { baslat } from './sunucu.mjs'; const { chromium } = createRequire(import.meta.url)('playwright');
const su = await baslat(), b = await chromium.launch(), c = await b.newContext({ viewport: { width: 360, height: 720 } }); let kotu = 0; const de = (k, m) => { if (!k) kotu++; console.log((k ? 'tamam ' : 'HATA  ') + m); };
const ac = async () => { const s = await c.newPage(); await s.goto(su.url + 'site/index.html'); await s.waitForFunction(() => window.K && K.konusma && K.app); return s; }, oku = s => s.evaluate(() => [localStorage.getItem('kanca.ttsAcik'), localStorage.getItem('kanca.ttsCoktu')]);
const bir = await ac(); await bir.evaluate(() => { K.tts.yukle = () => new Promise(() => { }); K.konusma.ttsYukle(); }); de((await oku(bir))[0] === '1', 'motor açılırken işaret konuyor');
const iki = await ac(); await iki.waitForTimeout(400); let o = await oku(iki); de(o[1] === null, 'öteki pencere yaşıyorsa çökme sayılmıyor'); de(o[0] === '1', 'öteki pencerenin işareti geri konuyor'); await iki.close(); await bir.waitForTimeout(100); de((await oku(bir))[0] === '1', 'motorsuz pencere kapanınca işaret silinmiyor');
await bir.close(); const uc = await ac(); await uc.waitForTimeout(300); de((await oku(uc))[1] === null, 'düzgün kapanan pencereden iz kalmıyor');
await uc.evaluate(() => localStorage.setItem('kanca.ttsAcik', '1')); const dort = await ac(); await dort.waitForTimeout(400); de(!!(await oku(dort))[1], 'sahipsiz işaret çökme sayılıyor');
await b.close(); su.s ? su.s.close() : 0; process.exit(kotu ? 1 : 0);
