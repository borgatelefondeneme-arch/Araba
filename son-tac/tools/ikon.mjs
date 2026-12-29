// node tools/ikon.mjs  (önce: son-tac klasörünü 8123 portunda sun)
import { writeFileSync, mkdirSync } from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 560, height: 420 } });
p.on('pageerror', e => { console.log(e.message); process.exit(1); }); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 500))); await p.goto('http://localhost:8123/tools/ikon.html'); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 30000 });
const o = await p.evaluate(() => window.out), d = new URL('../img/i/', import.meta.url).pathname; mkdirSync(d, { recursive: true }); let n = 0; for (const k in o) { const x = Buffer.from(o[k].split(',')[1], 'base64'); n += x.length; writeFileSync(d + k + '.webp', x); } console.log(Object.keys(o).length, 'ikon', n >> 10, 'KB'); if (process.argv[2]) await p.screenshot({ path: process.argv[2] }); await b.close();
