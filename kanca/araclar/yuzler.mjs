// kadro/<oyuncu>.json dosyalarını tek kadro/yuzler.json içinde toplar.
import fs from 'node:fs'; const d = new URL('../site/kadro/', import.meta.url).pathname; const o = {};
for (const f of fs.readdirSync(d)) if (f.endsWith('.json') && f !== 'yuzler.json' && f !== 'kapak.json') o[f.slice(0, -5)] = JSON.parse(fs.readFileSync(d + f, 'utf8'));
fs.writeFileSync(d + 'yuzler.json', JSON.stringify(o)); console.log(Object.keys(o).length, 'oyuncu');
