// Küçük dosyaları toplar (sayfa tek sürümde en çok 512 dosya tutar): kaynak/ içindeki tek tek kayıtlar bölüm başına bir mp3, derinlik haritaları tek json olur.
// node araclar/paketle.mjs
import fs from 'node:fs'; import path from 'node:path'; const K = new URL('../', import.meta.url).pathname, S = K + 'site/', no = f => +f.match(/_(\d+)\.mp3$/)[1];
const dizin = {}; let ses = 0; for (const d of fs.readdirSync(K + 'kaynak/ses')) { const y = K + 'kaynak/ses/' + d; if (!fs.statSync(y).isDirectory()) continue; const g = {}; for (const f of fs.readdirSync(y)) if (f.endsWith('.mp3')) (g[f.replace(/_\d+\.mp3$/, '')] ||= []).push(f); fs.mkdirSync(S + 'ses/' + d, { recursive: true });
  for (const [b, l] of Object.entries(g)) { let a = 0; const p = l.sort((x, z) => no(x) - no(z)).map(f => { const v = fs.readFileSync(path.join(y, f)); dizin[`${d}/${f.slice(0, -4)}`] = [a, v.length]; a += v.length; return v; }); fs.writeFileSync(`${S}ses/${d}/${b}.mp3`, Buffer.concat(p)); ses++; } }
fs.writeFileSync(S + 'ses/dizin.json', JSON.stringify(dizin));
const der = {}; for (const k of ['mekan', 'plan']) for (const f of fs.readdirSync(K + 'kaynak/derinlik/' + k)) if (f.endsWith('_d.webp')) der[`${k}/${f}`] = 'data:image/webp;base64,' + fs.readFileSync(`${K}kaynak/derinlik/${k}/${f}`).toString('base64'); fs.writeFileSync(S + 'mekan/derinlik.json', JSON.stringify(der));
console.log(ses, 'ses paketi,', Object.keys(dizin).length, 'replik,', Object.keys(der).length, 'derinlik haritası');
