/* K.tts tarayıcı sınaması: node kanca/test/tts_test.mjs [--wav klasor] [--kisa]
   Yükleme süresi, ilerleme, oyuncular, zarf/sözcük anları, önbellek, iptal, gerçek zaman oranı, bellek. RTF=0.35 verilirse hız da sınanır. */
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process'; import { createRequire } from 'module';
const require = createRequire(import.meta.url), tarayicilar = require('playwright'), TARAYICI = process.env.TARAYICI || 'chromium';   // TARAYICI=webkit: Safari motoru
const SITE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../site'), arg = process.argv.slice(2);
const WAV = arg.includes('--wav') ? arg[arg.indexOf('--wav') + 1] : null, KISA = arg.includes('--kisa');
const I = require(path.join(SITE, 'js/tts-isci.js')), G = require(path.join(SITE, 'js/tts-g2p.js'));
let hata = 0; const bak = (k, ad, ek = '') => { if (!k) hata++; console.log((k ? 'tamam ' : 'HATA  ') + ad + (ek !== '' ? '  ' + ek : '')); };

/* --- okunuş: birkaç sabit örnek (espeak-ng `tr` ile aynı) --- */
for (const [m, ipa] of [
  ['Bunu sana daha önce söylemem gerekirdi, biliyorum.', 'bunˈʊ sanˈa dahˈa ˈœndʒɛ sœjlemˈæm ɟeɾekɪrdˈɪ, bilˈijoɾʊm.'],
  ['Bu mu?', 'bʊ mʊ?'], ['Kahve ister misin?', 'kahvˈɛ ɪstˈɛrmisɪn?'], ['Ağaç, çığlık ve öğretmen.', 'ˈaːtʃ, tʃɯɯɫˈɯk vɛ œːɾɛtmˈæn.'],
]) bak(G.ipa(m) === ipa, 'okunuş: ' + m, G.ipa(m) === ipa ? '' : G.ipa(m));
for (const [m, n] of [["Saat 14:30'da 250 TL getir.", "saat on dört otuz'da iki yüz elli lira getir."], ['12.05.2024', 'on iki mayıs iki bin yirmi dört'], ['%50 indirim', 'yüzde elli indirim'], ['3. kat, No: 5', 'üçüncü kat, numara beş'], ['1.250.000 lira', 'bir milyon iki yüz elli bin lira'], ['Dr. Selim', 'doktor selim']]) bak(G.normallestir(m) === n, 'yazı: ' + m, G.normallestir(m) === n ? '' : G.normallestir(m));

const TUR = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const sunucu = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/__tts.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><link rel=icon href="data:,"><meta charset=utf-8><script src="js/tts.js"></script>'); }
  const p = path.join(SITE, u); if (!p.startsWith(SITE) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(p)] || 'application/octet-stream', 'content-length': fs.statSync(p).size }); fs.createReadStream(p).pipe(r);
});
await new Promise(c => sunucu.listen(0, c));
const t = await tarayicilar[TARAYICI].launch(), s = await t.newPage(), kon = []; s.on('console', m => kon.push(m.text())); s.on('pageerror', e => kon.push('sayfa hatası ' + e));
await s.goto(`http://localhost:${sunucu.address().port}/__tts.html`);
// kendi tarayıcımızın en büyük sekme süreci (aynı makinede başka tarayıcılar da olabilir)
const bellek = () => { try {
  const l = execSync('ps -eo pid,ppid,rss,args', { maxBuffer: 1 << 26 }).toString().split('\n').map(x => x.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)/)).filter(Boolean), bizim = new Set([String(process.pid)]);
  for (let d = 1; d;) { d = 0; for (const x of l) if (bizim.has(x[2]) && !bizim.has(x[1])) { bizim.add(x[1]); d = 1; } }
  return Math.max(0, ...l.filter(x => bizim.has(x[1]) && /type=renderer|WebKitWebProcess/.test(x[4])).map(x => x[3] / 1024)); } catch { return 0; } };
// işçi iş parçacığının işlemci süresi (sn): makine meşgulken de güvenilir hız ölçüsü; yalnız Linux + Chromium
const isciSuresi = () => { try { let t = 0; for (const p of fs.readdirSync('/proc').filter(x => /^\d+$/.test(x) && bizimSurec(x))) for (const k of fs.readdirSync(`/proc/${p}/task`)) { const s = fs.readFileSync(`/proc/${p}/task/${k}/stat`, 'utf8'), i = s.lastIndexOf(')'); if (/DedicatedWorker/.test(s.slice(0, i))) { const a = s.slice(i + 2).split(' '); t += (+a[11] + +a[12]) / 100; } } return t; } catch { return 0; } };
const ata = p => { try { const s = fs.readFileSync(`/proc/${p}/stat`, 'utf8'); return s.slice(s.lastIndexOf(')') + 2).split(' ')[1]; } catch { return '0'; } };
const bizimSurec = p => { for (let q = p, i = 0; q > 1 && i < 12; q = ata(q), i++) if (q === String(process.pid)) return p !== String(process.pid); return false; };
const b0 = bellek();
bak(await s.evaluate(() => K.tts.destek()), 'destek()'); bak(!(await s.evaluate(() => K.tts.hazir())), 'yüklemeden önce hazir() = false');
const y = await s.evaluate(async () => { const o = [], t0 = performance.now(); await K.tts.yukle(v => o.push(v), { sesler: ['kadin'] }); const t1 = performance.now(); await K.tts.yukle(); const t2 = performance.now(); await K.tts.yukle(); return { o, kadin: t1 - t0, erkek: t2 - t1, tekrar: performance.now() - t2 }; });
bak(y.o.length > 5 && y.o.every((v, i) => !i || v >= y.o[i - 1]) && y.o.at(-1) === 1, 'ilerleme artan ve 1 ile bitiyor', y.o.length + ' adım');
bak(y.tekrar < 50, 'yineleyen yukle() anında', y.tekrar.toFixed(1) + ' ms'); console.log(`      yükleme: çalışma zamanı + kadın ${(y.kadin / 1000).toFixed(2)} sn, erkek ${(y.erkek / 1000).toFixed(2)} sn`);
bak(await s.evaluate(() => K.tts.hazir() && K.tts.hazir('e_dede') && K.tts.hazir('k_kot')), 'hazir()'); const b1 = bellek();

const REPLIK = { k_zumrut: ['ofkeli', 'Bana yalan söyledin, hem de gözümün içine baka baka!'], k_kot: ['saskin', 'Nasıl yani, bütün bunları sen mi yaptın?'], k_sari: ['sinsi', 'Bakalım o imzayı attıktan sonra ne yapacaksın.'], k_gozluk: ['sakin', 'Test sonuçları geldi, oturup konuşmamız gerekiyor.'], k_gul: ['mutlu', 'İnanamıyorum, sonunda başardık!'], k_bordo: ['ofkeli', 'Sen kim oluyorsun da benim oğluma karışıyorsun?'], k_nine: ['uzgun', 'Bu evde yıllardır kimse gülmedi, yavrum...'], c_yagmur: ['uzgun', 'Babam geri gelecek, değil mi?'], e_siyah: ['sakin', 'Kimse bilmiyor ama bu yalı artık benim üzerime.'], e_haki: ['uzgun', 'Keşke o gün seni bırakmasaydım.'], e_kobalt: ['mutlu', 'Bu gece bütün şehir benim adımı konuşacak!'], e_kadife: ['sakin', "Saat 14:30'da 250 lirayı bana getirdi."], e_deri: ['sinsi', 'Merak etme, kimse gerçeği öğrenmeyecek.'], e_patron: ['ofkeli', 'Yeter artık, çık git bu evden!'], e_dede: ['sakin', 'Otur biraz evladım, çay koyayım sana.'],
  k_ogretmen: ['sakin', 'Seni ilk gördüğüm günü dün gibi hatırlıyorum.'], k_safir: ['sinsi', 'Bu ailede hiçbir şey karşılıksız kalmaz.'], k_mercan: ['uzgun', 'Ben bu elleri senin için nasır ettim kızım.'], k_bakir: ['mutlu', 'Aradılar, işe alınmışım!'], e_mavi: ['saskin', 'Bu yüzük sende ne arıyor?'], e_bilinmeyen: ['sakin', 'Kapıyı açık bırakmışlar.'] };
let ts = 0, tm = 0; const F = {}, is0 = isciSuresi();
for (const [oy, [duygu, metin]] of Object.entries(REPLIK).filter((_, i) => !KISA || i % 5 === 0)) {
  const r = await s.evaluate(async i => { const t0 = performance.now(), r = await K.tts.uret(i), ms = performance.now() - t0; let b = ''; new Uint8Array(r.pcm.buffer).forEach(v => { b += String.fromCharCode(v); }); return { ms, oran: r.oran, pcm: btoa(b), zarf: Array.from(r.zarf), zt: r.zarf.constructor.name, k: r.kelimeler }; }, { metin, oyuncu: oy, duygu });
  const p = new Float32Array(Uint8Array.from(Buffer.from(r.pcm, 'base64')).buffer), sn = p.length / r.oran, L = I.lufs(p, r.oran); let tp = 0; for (const v of p) tp = Math.max(tp, Math.abs(v)); ts += sn; tm += r.ms / 1000;
  const f0 = I.ortanca(Array.from(I.perdeIzi(p, r.oran, 60, 520).f0)), n = metin.split(/\s+/).length; F[oy] = Math.round(f0);
  bak(sn > 0.6 && sn < 9 && tp <= 0.9 && Math.abs(L + 18) < 4.5 && p.every(Number.isFinite) && r.zt === 'Uint8Array' && Math.abs(r.zarf.length - sn * 60) <= 1 && Math.max(...r.zarf) > 200 && r.k.length === n && r.k.every((v, i) => v >= 0 && v < sn && (!i || v >= r.k[i - 1])), oy.padEnd(13) + duygu.padEnd(7), `${sn.toFixed(2)} sn  ${L.toFixed(1)} LUFS  tepe ${tp.toFixed(2)}  F0 ${f0.toFixed(0)} Hz  ${r.ms.toFixed(0)} ms`);
  if (WAV) { fs.mkdirSync(WAV, { recursive: true }); const b = Buffer.alloc(44 + p.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + p.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(r.oran, 24); b.writeUInt32LE(r.oran * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(p.length * 2, 40); p.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2)); fs.writeFileSync(path.join(WAV, `${oy}_${duygu}.wav`), b); }
}
const isl = (isciSuresi() - is0) / ts; if (isl) console.log(`      işlemci süresi / ses süresi ${isl.toFixed(3)}  (makine yükü ${fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0]})`);
const rtf = tm / ts; console.log(`      gerçek zaman oranı ${rtf.toFixed(3)} (${ts.toFixed(1)} sn ses, ${tm.toFixed(1)} sn hesap; tek iş parçacığı)`); if (process.env.RTF) bak(rtf < +process.env.RTF, 'oran < ' + process.env.RTF);
if (!KISA) bak(F.c_yagmur > 250 && Math.min(F.k_zumrut, F.k_kot, F.k_gul) > 175 && Math.max(F.e_siyah, F.e_deri, F.e_patron, F.e_kadife) < 160, 'perdeler yerli yerinde', JSON.stringify(F));
const x = await s.evaluate(async () => {
  const i = { metin: 'Merhaba, nasılsın?', oyuncu: 'k_kot', duygu: 'mutlu' }; await K.tts.uret(i); const t0 = performance.now(); await K.tts.uret(i); const on = performance.now() - t0;
  const l = ['Birinci cümle.', 'İkinci cümle.', 'Üçüncü cümle.'].map(m => K.tts.uret({ metin: m, oyuncu: 'e_haki' }).then(() => 'bitti', e => e.name)); K.tts.iptal(); const ip = await Promise.all(l);
  const son = await K.tts.uret({ metin: 'İptalden sonra da çalışıyor.', oyuncu: 'e_kadife', ses: 'kalin', ic: true }), bos = await K.tts.uret({ metin: '...', oyuncu: 'k_gul' }); return { on, ip, son: son.pcm.length, bos: bos.pcm.length };
});
bak(x.on < 5, 'önbellek', x.on.toFixed(2) + ' ms'); bak(x.ip.every(v => v === 'AbortError'), 'iptal()', x.ip.join(' ')); bak(x.son > 10000 && x.bos > 0, 'iptalden sonra üretim, boş metin');
const b2 = bellek(); await s.evaluate(() => K.tts.kapat()); await new Promise(c => setTimeout(c, 1500)); const b3 = bellek();
console.log(`      bellek (sekme RSS): başta ${b0.toFixed(0)} MB, iki model açık ${b1.toFixed(0)} MB, üretimden sonra ${b2.toFixed(0)} MB, kapat() sonrası ${b3.toFixed(0)} MB`);
bak(!(await s.evaluate(() => K.tts.hazir())), 'kapat() sonrası hazir() = false'); bak(!kon.length, 'konsol temiz', kon.slice(0, 5).join(' | '));
const boy = fs.readdirSync(path.join(SITE, 'ses-model')).map(f => [f, fs.statSync(path.join(SITE, 'ses-model', f)).size]); bak(boy.every(b => b[1] < 30e6) && boy.reduce((a, b) => a + b[1], 0) < 50e6, 'dosya boyları', boy.map(b => `${b[0]} ${(b[1] / 1e6).toFixed(2)}`).join(', ') + ' MB');
await t.close(); sunucu.close(); console.log(hata ? `\n${hata} HATA` : '\nhepsi tamam'); process.exit(hata ? 1 : 0);
