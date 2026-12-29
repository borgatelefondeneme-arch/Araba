// kaynak/kadro/<oyuncu>.json ölçülerini tek site/kadro/yuzler.json içinde toplar.
import fs from 'node:fs'; const d = new URL('../kaynak/kadro/', import.meta.url).pathname, h = new URL('../site/kadro/yuzler.json', import.meta.url).pathname; const o = {};
for (const f of fs.readdirSync(d).sort()) if (f.endsWith('.json')) o[f.slice(0, -5)] = JSON.parse(fs.readFileSync(d + f, 'utf8'));
fs.writeFileSync(h, JSON.stringify(o)); console.log(Object.keys(o).length, 'oyuncu');
