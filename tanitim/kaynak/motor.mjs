// Çekim motoru: planları kare kare çizer. Kullanım:
//   node tanitim/kaynak/motor.mjs [plan...] [--dikey] [--olcek 0.5] [--fps 60] [--isci 3] [--kare 0.2,1.0] [--cikti klasör]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url); let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire(process.execPath + '/../../lib/node_modules/x')('playwright')); }
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), NM = path.join(ROOT, 'node_modules');
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, has = (n) => A.includes('--' + n);
const V = has('dikey'), SC = +opt('olcek', 1), FPS = +opt('fps', 60), OUT = path.resolve(opt('cikti', path.join(ROOT, 'dist/tanitim'))), FILE = path.resolve(opt('planlar', path.join(HERE, 'planlar.mjs')));
const vals = new Set(['olcek', 'fps', 'isci', 'kare', 'cikti', 'planlar'].map(n => A.indexOf('--' + n) + 1).filter(i => i > 0)); const ids = A.filter((a, i) => !a.startsWith('--') && !vals.has(i));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary', '.css': 'text/css', '.json': 'application/json', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
const MAP = [['/vendor/three/', path.join(NM, 'three')], ['/vendor/qr/', path.join(NM, 'qrcode-generator')], ['/vendor/bvh/', path.join(NM, 'three-mesh-bvh')], ['/__film/', HERE], ['/__out/', OUT]];
export function serve() { return new Promise(ok => { const s = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; let b = path.join(ROOT, 'public'), rel = u; for (const [p, d] of MAP) if (u.startsWith(p)) { b = d; rel = u.slice(p.length - 1); } const f = path.join(b, path.normalize(rel)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(0, '127.0.0.1', () => ok(s)); }); }
export async function openGame(port, W, H, dpr = 1) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: Math.round(W / dpr), height: Math.round(H / dpr) }, deviceScaleFactor: dpr }); p.on('pageerror', e => console.log('  HATA', e.message)); p.on('console', m => { if (m.type() === 'error' && !/404|WebSocket|ERR_/.test(m.text())) console.log('  konsol', m.text().slice(0, 300)); });
  await p.addInitScript(() => { let t = 1000; performance.now = () => t; window.requestAnimationFrame = () => 1; window.__adv = (ms) => { t += ms; }; try { localStorage.setItem('turbo-koy-save-v1', JSON.stringify({ quality: 'high', levelsV: 2, unlocked: 40, sound: false, music: false })); } catch {} });
  await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => window.__turboReady, null, { polling: 100, timeout: 60000 });
  await p.evaluate(() => import('/__film/sahne.js')); return { b, p };
}
const even = (n) => Math.round(n / 2) * 2;
async function main() {
  const { SHOTS } = await import(pathToFileURL(FILE)); const W = even((V ? 1080 : 1920) * SC), H = even((V ? 1920 : 1080) * SC); fs.mkdirSync(OUT, { recursive: true });
  let todo = SHOTS.filter(s => (ids.length ? ids.includes(s.id) : true) && !s.comp && (V ? s.v || s.only === 'v' : s.only !== 'v')); const stills = opt('kare') ? opt('kare').split(',').map(Number) : null;
  // yakın bölgeleri aynı işçiye ver: önyükleme tekrarlanmasın
  todo = todo.map(s => ({ id: s.id, w: (s.dur || 1) })); const srv = await serve(), port = srv.address().port, N = Math.min(+opt('isci', 3), todo.length), t0 = Date.now(); let left = todo.length;
  await Promise.all(Array.from({ length: N }, async () => {
    let g = null; while (todo.length) {
      const { id } = todo.shift(), s = SHOTS.find(x => x.id === id); let tries = 0;
      while (tries++ < 2) try {
        const w = s.size ? even(s.size[0] * SC) : W, h = s.size ? even(s.size[1] * SC) : H; if (g && (g.w !== w || g.h !== h || g.n >= 6)) { await g.b.close(); g = null; } if (!g) { g = await openGame(port, w, h, s.hud ? (s.dpr ?? 2) * SC : 1); g.w = w; g.h = h; g.n = 0; } g.n++;
        const t1 = Date.now(); await g.p.evaluate(async ([f, id, v, w, h]) => { const m = await import('/__film/' + f); const s0 = m.SHOTS.find(x => x.id === id); await window.Film.setup(v && s0.v ? { ...s0, ...s0.v } : s0, w, h); }, [path.relative(HERE, FILE), id, V, w, h]);
        const dur = V && s.v?.dur ? s.v.dur : s.dur, name = id + (V ? '-d' : '');
        if (stills) { let at = 0; for (const T of stills) { const f = Math.round(Math.min(T, dur - 1 / FPS) * FPS); while (at < f) { await g.p.evaluate(([dt, d]) => { window.Film.step(dt); if (d) window.Film.draw(); }, [1 / FPS, at === f - 2]); at++; } if (s.hud) { await g.p.evaluate(() => window.Film.draw()); await g.p.screenshot({ type: 'jpeg', quality: 92, path: path.join(OUT, `${name}@${T}.jpg`) }); } else fs.writeFileSync(path.join(OUT, `${name}@${T}.jpg`), Buffer.from(await g.p.evaluate(() => window.Film.grab(0.92)), 'base64')); } }
        else {
          const nF = Math.round(dur * FPS) + 1, tmp = path.join(OUT, name + '.tmp.mp4'), ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', SC < 1 ? '20' : '12', '-pix_fmt', 'yuv420p', '-r', String(FPS), tmp], { stdio: ['pipe', 'inherit', 'inherit'] }); const end = new Promise((ok, no) => ff.on('close', c => c ? no(new Error('ffmpeg ' + c)) : ok()));
          for (let i = 0; i < nF; i++) { let bf; if (s.hud) { await g.p.evaluate((dt) => { window.Film.step(dt); window.Film.draw(); }, 1 / FPS); bf = await g.p.screenshot({ type: 'jpeg', quality: 95 }); } else bf = Buffer.from(await g.p.evaluate(async (dt) => { window.Film.step(dt); return window.Film.grab(); }, 1 / FPS), 'base64'); if (!ff.stdin.write(bf)) await new Promise(r => ff.stdin.once('drain', r)); }
          ff.stdin.end(); await end; fs.renameSync(tmp, path.join(OUT, name + '.mp4')); fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(await g.p.evaluate(() => window.Film.report())));
          console.log(`  ${name}: ${nF} kare, kare başına ${Math.round((Date.now() - t1) / nF)} ms`);
        }
        console.log(`${name} tamam (${((Date.now() - t1) / 1000).toFixed(0)} sn, kalan ${--left})`); break;
      } catch (e) { console.log(`  ${id} HATA: ${String(e.message).split('\n').slice(0, 3).join(' | ')}`); try { await g?.b.close(); } catch {} g = null; if (tries >= 2) { left--; process.exitCode = 1; } }
    } if (g) await g.b.close();
  })); srv.close(); console.log(`bitti: ${((Date.now() - t0) / 1000).toFixed(0)} sn`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
