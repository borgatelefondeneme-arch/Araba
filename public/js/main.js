// Uygulama: menüler, garaj, harita, yarış akışı ve çok oyunculu lobi
import { Engine } from './engine.js';
import { Showroom } from './showroom.js';
import { Race } from './race.js';
import { renderMap } from './map.js';
import { Net } from './net.js';
import { CARS, UPGRADES, MAX_UPG, upgradeCost, carStats, LEVELS, PAINTS, FINISHES, RIMS, SPOILERS, NEONS, DECALS, TINTS, defaultCustom } from './data.js';
import { FOCUS } from './mods.js';
import { save, persist, resetSave } from './save.js';
import { sesBekle, engineStop, initAudio, setSound, sfx, playMusic, setMusic } from './audio.js';
import { preloadModels, raceModel } from './cars.js';
import { trafficSet } from './track.js';
import { preloadWorld } from './world.js';
import qrcode from 'qrcode-generator';

const $ = (id) => document.getElementById(id);
const engine = new Engine($('gl'), save.quality);
const showroom = new Showroom(engine);
showroom.onLoading = (on) => $('car-loading').classList.toggle('hidden', !on);
const net = new Net();
let screen = 'home', race = null, paused = false, currentLevel = null, raceMode = null, mpRoom = null, mpResults = [], garageIdx = 0;
setSound(save.sound); setMusic(save.music !== false);

// ---------- yardımcılar ----------
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); }
function wallet() { $('w-stars').textContent = save.dev ? '∞' : kisa(save.stars); $('w-dias').textContent = save.dev ? '∞' : kisa(save.diamonds); }
const kisa = (n) => n >= 10000 ? (Math.floor(n / 100) / 10).toString().replace('.', ',') + ' B' : n; // 19400 -> 19,4 B
const dokunmatik = matchMedia('(pointer: coarse)').matches;
if (!dokunmatik) $('lc-hint').innerHTML = [['← →', 'Yön tuşu', 'DÖN'], ['␣', 'Boşluk', 'ZIPLA'], ['🔥', 'Shift', 'NİTRO'], ['💥', 'Q', 'ŞOK']].map(([i, a, b]) => `<span><i>${i}</i>${a}<b>${b}</b></span>`).join('');
const odakBirak = () => { const a = document.activeElement; if (a && a !== document.body) a.blur(); };
// kart her açılışta en üstten başlar
function kartAc(id) { $(id).classList.remove('hidden'); $(id).querySelector('.card').scrollTop = 0; odakVer(id); }
// klavyede Enter kartın ana düğmesine basar
function odakVer(id) { odakBirak(); if (!dokunmatik) $(id).querySelector('.btn.primary')?.focus({ preventScroll: true }); }
addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.repeat || document.activeElement?.matches('input,select,button')) return; const b = [...document.querySelectorAll('.modal:not(.hidden) .btn.primary')].pop(); if (b) { e.preventDefault(); b.click(); } });
const carById = (id) => CARS.find(c => c.id === id) || CARS[0];
const customOf = (c) => ({ ...defaultCustom(c), ...(save.custom[c.id] || {}) });
const carColor = (c) => customOf(c).paint;
const upgOf = (c) => { const u = { ...(save.upgrades[c.id] || {}) }; for (const [k, v] of Object.entries(c.look || {})) u[k] = Math.max(u[k] || 0, v); return u; }; // görünüm: yükseltme + aracın hazır kiti
// arabanın ekranda büyük görüneceği bölge
function zoneFor(name) {
  const W = innerWidth, H = innerHeight, land = W > H;
  if (name === 'garage') { const r = $('car-zone').getBoundingClientRect(); if (r.width > 50 && r.height > 50) return { x: r.left, y: r.top, w: r.width, h: r.height }; return { x: 0, y: H * 0.15, w: W, h: H * 0.4 }; }
  if (name === 'home') return land ? { x: W * 0.02, y: H * (H > 560 ? 0.3 : 0.31), w: W * (H > 560 ? 0.56 : 0.55), h: H * (H > 560 ? 0.6 : 0.64) } : { x: 0, y: H * 0.22, w: W, h: H * 0.34 };
  return { x: 0, y: H * 0.2, w: W, h: H * 0.6 };
}
const stars = (n) => [1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('');
const costHtml = (p) => [p.stars ? `★ ${p.stars}` : '', p.diamonds ? `◆ ${p.diamonds}` : ''].filter(Boolean).join(' + ');
const canPay = (p) => save.stars >= (p.stars || 0) && save.diamonds >= (p.diamonds || 0);
const eksik = (p) => { const s = (p.stars || 0) - save.stars, d = (p.diamonds || 0) - save.diamonds, t = [s > 0 ? `${s} yıldız` : '', d > 0 ? `${d} elmas` : ''].filter(Boolean); return t.length ? `<span class="az">${t.join(' ve ')} daha lazım</span>` : ''; };
function pay(p) { save.stars -= p.stars || 0; save.diamonds -= p.diamonds || 0; persist(); wallet(); }

function show(name) {
  screen = name;
  for (const s of ['home', 'map', 'garage', 'mp', 'settings']) $(s).classList.toggle('hidden', s !== name);
  $('wallet').classList.toggle('hidden', name === 'race' || name === 'mp' || name === 'settings');
  document.body.classList.toggle('menu-bg', name !== 'race' && name !== 'map');
  if (name !== 'race') playMusic('menu');
  showroom.active = name === 'garage' || name === 'home';
  if (name === 'home' || name === 'mp' || name === 'settings') { showroom.zone = zoneFor(name); const c = carById(save.car); showroom.setCar(c.type, customOf(c), upgOf(c)); showroom.resetView(); }
  if (name === 'map') renderMap($('map-wrap'), save, openLevelCard, currentLevel?.n);
  if (name === 'garage') { garageIdx = CARS.findIndex(c => c.id === save.car); preview = {}; gtab = 'up'; renderGarage(); requestAnimationFrame(() => { showroom.zone = zoneFor('garage'); }); }
  if (name === 'mp') enterMp();
  if (name === 'settings') { $('s-name').value = save.name; $('s-quality').value = save.quality; $('s-sound').checked = save.sound; $('s-fps').checked = !!save.showFps; $('s-steer').value = save.steer || 'free'; $('s-kam').value = kameraModu(); $('s-music').checked = save.music !== false; }
  wallet();
}
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { initAudio(); sfx.click(); show(b.dataset.go); }));

// ---------- Garaj ----------
let gtab = 'up', preview = {};
const TABS = [['up', '⚡ Yükselt'], ['paint', '🎨 Boya'], ['finish', '✨ Kaplama'], ['rim', '🛞 Jant'], ['spoiler', '🪽 Kanat'], ['neon', '💡 Neon'], ['decal', '🏷️ Çıkartma'], ['tint', '🕶️ Cam']];
const ITEMS = { finish: FINISHES, rim: RIMS, spoiler: SPOILERS, neon: NEONS, decal: DECALS, tint: TINTS };
const itemOwned = (field, it) => !it.price || !!save.items[field + ':' + it.id];
let lastCarKey = '';
function garageCar(highlight) {
  const car = CARS[garageIdx], view = { ...customOf(car), ...preview };
  showroom.setCar(car.type, view, upgOf(car), highlight);
}
function renderGarage(highlight) {
  const car = CARS[garageIdx], owned = !!save.owned[car.id], cust = customOf(car), view = { ...cust, ...preview };
  garageCar(highlight);
  $('g-name').textContent = car.name;
  $('g-lock').textContent = owned ? (save.car === car.id ? '✓ Kullanılıyor' : 'Senin') : '🔒 Kilitli – önce satın al';
  // satın al / seç
  const act = $('g-action'); act.innerHTML = '';
  const b = document.createElement('button'); b.className = 'btn big';
  if (owned) {
    if (save.car === car.id) { b.textContent = '✓ Bu arabayla yarışıyorsun'; b.disabled = true; }
    else { b.textContent = 'Bu arabayı seç'; b.classList.add('primary'); b.onclick = () => { save.car = car.id; persist(); sfx.buy(); renderGarage(); }; }
  } else {
    b.innerHTML = `Satın al: ${costHtml(car.price)}${eksik(car.price)}`; b.classList.add('primary'); b.disabled = !canPay(car.price);
    b.onclick = () => arabaAl(car);
  }
  act.appendChild(b);
  // sekmeler
  const tabs = $('g-tabs'); tabs.innerHTML = '';
  for (const [id, label] of TABS) { const t = document.createElement('button'); t.className = 'tab' + (gtab === id ? ' on' : ''); t.textContent = label; t.onclick = () => { gtab = id; preview = boyaKal(car, owned); sfx.click(); showroom.focus(FOCUS[id === 'up' ? 'paint' : id]); renderGarage(); }; tabs.appendChild(t); if (gtab === id) requestAnimationFrame(() => { tabs.scrollLeft = t.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - t.offsetWidth) / 2; }); }
  const body = $('g-body'); body.innerHTML = '';
  const fixed = car.colors.length === 1 && car.colors[0] === 'orig';
  if (gtab === 'up') {
    const box = document.createElement('div'); box.className = 'upgrades'; body.appendChild(box);
    const u = upgOf(car);
    for (const g of UPGRADES) {
      const lv = u[g.id] || 0, base = car.base[g.id];
      const row = document.createElement('div'); row.className = 'upg';
      const pips = Array.from({ length: 5 + MAX_UPG }, (_, i) => `<i class="${i < base ? 'b' : i < base + lv ? 'u' : ''}"></i>`).join('');
      row.innerHTML = `<div class="ico">${g.icon}</div><div><div class="nm">${g.name} <span class="muted small">Sv ${lv}/${MAX_UPG}</span></div><div class="ds">${g.desc}</div><div class="pips">${pips}</div></div>`;
      row.onclick = () => showroom.focus(FOCUS[g.id]);
      const btn = document.createElement('button'); btn.className = 'btn';
      if (!owned) { btn.textContent = '🔒'; btn.disabled = true; }
      else if (lv >= MAX_UPG) { btn.textContent = 'MAKS'; btn.disabled = true; }
      else {
        const cost = upgradeCost(lv); btn.innerHTML = costHtml(cost); btn.disabled = !canPay(cost); if (!btn.disabled) btn.classList.add('primary');
        btn.onclick = (e) => { e.stopPropagation(); if (!canPay(cost)) return; pay(cost); (save.upgrades[car.id] ||= {})[g.id] = lv + 1; persist(); sfx.buy(); toast(`${g.name} seviye ${lv + 1}! Arabaya bak 👀`); showroom.focus(FOCUS[g.id]); renderGarage(g.id); };
      }
      row.appendChild(btn); box.appendChild(row);
    }
  } else if (gtab === 'paint') {
    if (fixed) body.innerHTML = '<p class="note">Bu aracın boyası özeldir 🚓🚒 – Kaplama, Jant, Neon ve diğerlerini deneyebilirsin!</p>';
    else {
      const sw = document.createElement('div'); sw.className = 'swatches'; body.appendChild(sw);
      for (const col of [...PAINTS.map(p => p.id), 'orig']) {
        const d = document.createElement('div'); d.className = 'swatch' + (view.paint === col ? ' on' : ''); d.title = col === 'orig' ? 'Orijinal' : PAINTS.find(p => p.id === col).name;
        d.style.background = col === 'orig' ? 'conic-gradient(#ff8a80, #ffd180, #b9f6ca, #80d8ff, #ea80fc, #ff8a80)' : col;
        d.onclick = () => { sfx.click(); showroom.focus(FOCUS.paint); if (owned) { (save.custom[car.id] ||= {}).paint = col; persist(); preview = {}; } else preview = { paint: col }; renderGarage(); };
        sw.appendChild(d);
      }
    }
  } else {
    const list = ITEMS[gtab], grid = document.createElement('div'); grid.className = 'items'; body.appendChild(grid);
    if (gtab === 'finish' && fixed) { body.insertAdjacentHTML('afterbegin', '<p class="note small">Bu araçta kaplama sadece özel boyaya uygulanır.</p>'); }
    for (const it of list) {
      const has = itemOwned(gtab, it), on = view[gtab] === it.id;
      const el = document.createElement('button'); el.className = 'item' + (on ? ' on' : '');
      let pv = '';
      if (gtab === 'rim') pv = `<span class="pv" style="background:${it.id === 'orig' ? 'radial-gradient(#ddd,#777)' : `radial-gradient(circle at 35% 30%, #fff8, ${it.id})`}">🛞</span>`;
      else if (gtab === 'neon') pv = `<span class="pv" style="background:${it.id === 'none' ? '#333' : it.id === 'rainbow' ? 'conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)' : it.id};box-shadow:0 0 14px ${it.id === 'none' ? 'transparent' : it.id === 'rainbow' ? '#f0f' : it.id}">💡</span>`;
      else if (gtab === 'finish') pv = `<span class="pv" style="background:${{ gloss: 'radial-gradient(circle at 30% 25%,#fff,#d32f2f 45%)', metal: 'radial-gradient(circle at 30% 25%,#fff,#9e9e9e 40%,#424242)', matte: '#7a2424', pearl: 'linear-gradient(135deg,#fff,#f8bbd0,#b3e5fc,#fff)', candy: 'radial-gradient(circle at 30% 25%,#ffcdd2,#c2185b 50%,#4a0020)', chrome: 'linear-gradient(135deg,#fff,#888 40%,#fff 55%,#555)' }[it.id]}"></span>`;
      else if (gtab === 'tint') pv = `<span class="pv" style="background:rgba(10,15,25,${{ none: 0.15, light: 0.45, dark: 0.75, black: 0.95 }[it.id]});border:2px solid #9ab">🕶️</span>`;
      else pv = `<span class="pv" style="background:rgba(255,255,255,.12)">${it.icon || '•'}</span>`;
      el.innerHTML = `${pv}<span>${it.name}</span><span class="pr ${it.price ? '' : 'free'}">${has ? (it.price ? 'Senin' : 'Ücretsiz') : '★ ' + it.price}</span>${has ? '' : '<span class="lk">🔒</span>'}`;
      el.onclick = () => {
        sfx.click(); showroom.focus(FOCUS[gtab]);
        if (has && owned) { (save.custom[car.id] ||= {})[gtab] = it.id; persist(); preview = {}; renderGarage(gtab); }
        else { preview = { ...boyaKal(car, owned), [gtab]: it.id }; renderGarage(gtab); showTry(car, gtab, it, owned); }
      };
      grid.appendChild(el);
    }
  }
  if (!preview || !Object.keys(preview).length) $('g-try').classList.add('hidden');
  body.querySelector('.item.on')?.scrollIntoView({ block: 'nearest' }); // takılı parça yarım kalmaz
  wallet();
}
// kilitli arabada denenen (ücretsiz) boya, sekme değişince de kalır
function boyaKal(car, owned) { return !owned && preview.paint !== undefined ? { paint: preview.paint } : {}; }
function arabaAl(car) {
  if (!canPay(car.price)) return; pay(car.price); save.owned[car.id] = true; save.car = car.id;
  for (const [k, v] of Object.entries(preview)) if (v !== undefined) { const i = ITEMS[k]?.find(i => i.id === v); if (k === 'paint' || (i && itemOwned(k, i))) { (save.custom[car.id] ||= {})[k] = v; delete preview[k]; } } // denenen ücretsiz boya ya da eldeki parça arabayla birlikte gelir
  persist(); sfx.buy(); toast(`${car.name} senin! 🎉`); renderGarage();
  const f = gtab, it = preview[f] !== undefined && ITEMS[f]?.find(i => i.id === preview[f]); if (it) showTry(car, f, it, true); // denenen parça ekranda kalır
}
function showTry(car, field, it, owned) {
  requestAnimationFrame(() => document.querySelector('#g-body .item.on')?.scrollIntoView({ block: 'nearest' })); // satın alma çubuğu açılınca seçili kart örtülmez
  const t = $('g-try'); t.classList.remove('hidden'); t.innerHTML = '';
  const cancel = document.createElement('button'); cancel.className = 'btn'; cancel.textContent = 'Vazgeç';
  cancel.onclick = () => { preview = boyaKal(car, owned); renderGarage(); };
  const buy = document.createElement('button'); buy.className = 'btn primary';
  const has = itemOwned(field, it);
  if (!owned) { buy.innerHTML = `Önce arabayı al: ${costHtml(car.price)}${eksik(car.price)}`; buy.disabled = !canPay(car.price); }
  else if (has) { buy.textContent = 'Uygula'; }
  else { buy.innerHTML = `Satın al ★ ${it.price}${eksik({ stars: it.price })}`; buy.disabled = save.stars < it.price; }
  if (owned) { const s = document.createElement('small'); s.className = 'secili'; s.textContent = it.name; buy.prepend(s); }
  buy.onclick = () => {
    if (!owned) return arabaAl(car);
    if (!has) { if (save.stars < it.price) return; pay({ stars: it.price }); save.items[field + ':' + it.id] = true; }
    (save.custom[car.id] ||= {})[field] = it.id; persist(); preview = {}; sfx.buy(); toast(`${it.name} takıldı! ✨`); renderGarage(field);
  };
  t.append(cancel, buy);
}
$('g-prev').onclick = () => { garageIdx = (garageIdx + CARS.length - 1) % CARS.length; preview = {}; sfx.click(); showroom.resetView(); renderGarage(); };
$('g-next').onclick = () => { garageIdx = (garageIdx + 1) % CARS.length; preview = {}; sfx.click(); showroom.resetView(); renderGarage(); };
let hintT = 0; addEventListener('pointerdown', () => { if (screen === 'garage' && ++hintT > 2) $('drag-hint').classList.add('off'); });

// ---------- Harita / bölüm kartı ----------
function openLevelCard(l) {
  initAudio(); sfx.click(); currentLevel = l;
  $('lc-title').textContent = `Bölüm ${l.n}`; $('lc-region').textContent = l.regionName;
  $('lc-stars').innerHTML = stars(save.levels[l.n] || 0);
  $('lc-len').textContent = `${(l.length / 1000).toFixed(1)} km`;
  $('lc-reward').textContent = `★ ${l.reward} + topladıkların`;
  $('lc-mode').innerHTML = l.mode === 'police' ? '🚓 <b>Polis Kovalamacası</b> – Polislere yakalanmadan bitişe ulaş! Şok dalgası polisleri geri iter.' : '🏁 <b>Yarış</b> – 4 rakibi geçip birinci ol! Kıl payı geçişler kombo ve nitro kazandırır.';
  $('lc-kam').textContent = !save.kamera && kameraModu() === 'film' && (l.n <= 4 || l.n % 6 === 0) ? 'Başın dönerse: ❚❚ Duraklat → 🎥 Kamera: Sakin' : dokunmatik ? '💥 ŞOK düğmesi önünü açar · Havada yana kaydır: TAKLA! 🤸' : 'Havada ← ya da →: TAKLA! 🤸 · Esc: duraklat';
  kartAc('level-card');
}
$('lc-close').onclick = () => $('level-card').classList.add('hidden');
$('lc-go').onclick = () => { $('level-card').classList.add('hidden'); startRace(currentLevel, { mp: false }); };

// ---------- Yarış ----------
function tryFullscreen() { if (matchMedia('(pointer: coarse)').matches && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); }
// Rakipler: oyuncunun arabası dışındaki araçlardan, bölüme göre sabit seçim
function rivalsFor(level) {
  const pool = CARS.filter(c => c.id !== save.car && c.type !== 'concept' && c.id !== 'police' && c.id !== 'fire'), out = [];
  // renk ailesi: herkes ayrı renkte olsun, oyuncunun arabası hemen seçilsin ('orig' her modelde başka, o yüzden kullanılmaz)
  const aile = (h) => { const v = parseInt(String(h).slice(1), 16); if (!(v >= 0)) return 'kirmizi'; const r = v >> 16, g = (v >> 8) & 255, b = v & 255, M = Math.max(r, g, b), m = Math.min(r, g, b); if (M - m < 40) return M < 90 ? 'siyah' : 'beyaz'; const H = (M === r ? ((g - b) / (M - m) + 6) % 6 : M === g ? (b - r) / (M - m) + 2 : (r - g) / (M - m) + 4) * 60; return H < 18 || H > 345 ? 'kirmizi' : H < 35 ? 'turuncu' : H < 70 ? 'sari' : H < 170 ? 'yesil' : H < 250 ? 'mavi' : 'mor'; };
  const me = carById(save.car), ORJ = { hatch: '#43a047', sport: '#1fa6a0', offroad: '#c79a3a', pickup: '#5f8fd0', muscle: '#dba53a', rally: '#6f9bd8', monster: '#8a72d8', police: '#1e3a8a', fire: '#e53935' }, var_ = new Set([aile(/^#/.test(customOf(me).paint) ? customOf(me).paint : ORJ[me.id])]), yedek = ['#1e88e5', '#fdd835', '#43a047', '#f5f5f5', '#ff7b1c', '#8e24aa', '#e53935'];
  for (let i = 0; i < 4; i++) {
    const c = pool[(level.n * 3 + i * 5) % pool.length], L = c.colors.filter(k => k !== 'orig'); let col = null;
    for (const k of [...L.slice((level.n + i) % L.length), ...L, ...yedek]) if (!var_.has(aile(k))) { col = k; break; }
    col ||= yedek[i]; var_.add(aile(col)); out.push({ model: raceModel(c.type), color: col });
  }
  return out;
}
// Kamera: 'film' (hareketli açılar, kısa ağır çekim) ya da 'sakin' (sabit takip)
const kameraModu = () => save.kamera || (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'sakin' : 'film');
function kameraYaz() { $('p-kam').textContent = kameraModu() === 'film' ? '🎥 Kamera: Film gibi' : '🎥 Kamera: Sakin'; }
$('p-kam').onclick = () => { for (const i of ['pop', 'banner']) if (getComputedStyle($(i)).opacity === '0') $(i).classList.remove('go'); /* biten yazı yeniden oynamaz */ save.kamera = kameraModu() === 'film' ? 'sakin' : 'film'; persist(); kameraYaz(); if (race) { race.kam.film = save.kamera === 'film'; if (!race.kam.film) race.kam.sakinles(); document.body.classList.toggle('sakin', !race.kam.film); } };
async function startRace(level, o) {
  initAudio(); tryFullscreen();
  if (race) { race.dispose(); race = null; }
  for (const id of ['result', 'pause', 'level-card']) $(id).classList.add('hidden');
  $('loading').classList.remove('hidden');
  for (const s of ['home', 'map', 'garage', 'mp', 'settings']) $(s).classList.add('hidden');
  $('wallet').classList.add('hidden'); document.body.classList.remove('menu-bg');
  odakBirak(); screen = 'race'; raceMode = o; currentLevel = level; paused = false; sesBekle(false); document.body.classList.remove('durdu');
  const car = carById(save.car);
  const players = (o.players || []).map(p => ({ ...p, model: raceModel(carById(p.car).type) }));
  const rivals = o.mp ? [] : level.mode === 'police' ? [] : rivalsFor(level);
  try { await Promise.all([preloadModels([raceModel(car.type), ...trafficSet(level), ...players.map(p => p.model), ...rivals.map(r => r.model), ...(level.mode === 'police' && !o.mp ? ['police-car'] : [])]), preloadWorld(level.theme, engine.quality)]); }
  catch (e) { console.warn(e); toast('Araç modelleri yüklenemedi'); }
  if (screen !== 'race' || raceMode !== o) return;
  race = new Race(engine, {
    level, carDef: car, color: carColor(car), custom: customOf(car), upg: upgOf(car), stats: carStats(car, save.upgrades[car.id]),
    seed: o.mp ? o.seed : level.seed, mp: o.mp, net, players, myId: net.id, countdown: 3.2, waitGo: !!o.waitGo,
    rivals, steerMode: save.steer || 'free', kamera: kameraModu(), final: !o.mp && level.n === LEVELS.length, acemi: !o.mp && level.n <= 3 && !save.levels[level.n], ogrendi: Object.keys(save.ipucu || {}), ogren: (k) => { (save.ipucu ||= {})[k] = 1; persist(); }, gazIpucu: Object.keys(save.levels).length < 3,
    onEnd: (r) => raceEnded(r), onPause: () => togglePause(true), onCizgi: () => { if (!$('pause').classList.contains('hidden')) togglePause(false); }, onResume: () => togglePause(false),
    onDegrade: () => { if (save.quality === 'auto' || save.quality === 'medium' || save.quality === 'high') { save.quality = 'low'; persist(); toast('Akıcı oynanış için grafik kalitesi Düşük yapıldı'); } },
  });
  // gölgelendiricileri yükleme ekranındayken derle (yarış ortasında donma olmasın)
  try { await race.warmup(); } catch (e) { console.warn('warmup', e); }
  engine.resetFps();
  playMusic(o.mp ? 'race' : level.mode === 'police' ? 'police' : 'race');
  $('loading').classList.add('hidden');
  if (o.waitGo) { if (mpGo) race.go((mpGo.countdown || 3500) / 1000); else net.send({ t: 'ready' }); }
}
function raceEnded(r) {
  engineStop(); sfx.sirenStop(); // sonuç kartında motor ve siren susar
  if (raceMode.mp) { showMpResults(r, mpBitti); return; }
  const l = currentLevel, firstTime = r.success && !save.levels[l.n];
  let bonusStars = 0, bonusDia = 0;
  if (r.success) { bonusStars = l.reward; if (r.rating === 3 && (save.levels[l.n] || 0) < 3) bonusDia = 3; if (firstTime) bonusDia += 1; if (l.n === LEVELS.length && r.place === 1 && (save.levels[l.n] || 0) < 3) bonusDia += 50; } // son bölümün birincisine ödül
  save.stars += r.stars + bonusStars; save.diamonds += r.diamonds + bonusDia;
  if (r.success) { save.levels[l.n] = Math.max(save.levels[l.n] || 0, r.rating); save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, l.n + 1)); }
  persist();
  $('r-title').textContent = !r.success ? (r.caught ? 'Polis Yakaladı! 🚓' : 'Kaza Yaptın! 💥') : r.mode === 'race' ? (r.place === 1 ? (l.n === LEVELS.length ? 'ŞAMPİYON OLDUN! 👑' : 'BİRİNCİ OLDUN! 🏆') : r.place === r.racers ? 'Az Kaldı, Bir Daha! 💪' : `${r.place}. Oldun 🏁`) : r.mode === 'police' ? 'Polisten Kaçtın! 🚓💨' : 'Bölüm Tamam! 🏁';
  $('r-title').classList.toggle('altin', r.success && (r.mode === 'police' || r.place === 1 || r.place === r.racers)); $('r-rating').innerHTML = stars(r.rating);
  $('r-body').innerHTML = `<div class="reward"><span><b class="ic star">★</b><b data-say="${r.stars + bonusStars}"></b></span><span><b class="ic dia">◆</b><b data-say="${r.diamonds + bonusDia}"></b></span></div>
    <p class="muted olc"><span>Puan: <b>${r.score}</b></span>${r.nearMisses ? `<span>Kıl payı: <b>${r.nearMisses}</b></span>` : ''}<span>${r.success ? `Süre: <b>${r.time.toFixed(1)} sn</b>` : ''}</span></p>${r.success ? '' : `<div class="yolum" role="img" aria-label="Yolun yüzde ${Math.round(r.dist / l.length * 100)} kadarını gittin"><i style="width:${Math.min(97, Math.round(r.dist / l.length * 100))}%"></i><b style="left:${Math.min(94, Math.max(3, Math.round(r.dist / l.length * 100)))}%">🚗</b><s>🏁</s></div>`}
    ${r.standings ? `<ul class="results">${r.standings.map(x => `<li class="${x.me ? 'me' : ''}"><span>${x.place}. ${x.name}</span><span>${x.place === 1 ? '🏆' : x.place === 2 ? '🥈' : x.place === 3 ? '🥉' : ''}</span></li>`).join('')}</ul>` : ''}
    ${r.success && l.n === LEVELS.length && r.place === 1 ? '<p class="hint">Köyden Gece Şehri\'ne bütün rakipleri geçtin. Sen bir şampiyonsun! 🎉</p>' : ''}${r.success && r.rating < 3 ? `<p class="hint">${r.mode === 'race' ? (r.foto?.onde ? `📸 ${r.foto.ad} ${r.foto.s < 0.06 ? 'bir burun farkla' : r.foto.s.toFixed(1).replace('.', ',') + ' sn farkla'} geçti! ${r.foto.nitro ? 'Nitroya biraz daha erken bas' : 'Nitronu sona sakla'} 🔥` : r.place === r.racers ? `${r.place}. oldun. Önün boşken 🔥 nitroya bas, geçersin!` : '3 yıldız için birinci ol!') : r.mode === 'police' ? '3 yıldız için hiç can kaybetme! ❤️❤️❤️' : '3 yıldız için yıldızların %70\'ini topla ve hiç çarpma!'}</p>` : ''}${!r.success ? `<p class="hint">${r.dist / l.length > 0.7 ? 'Çok az kalmıştı! Bir daha dene 💪' : r.caught ? ({ gaz: '👆 Parmağını kaldırma, gaz hep açık kalsın!', sok: 'Polis yanına gelince 💥 ŞOK\'a bas!', nitro: 'Polis yaklaşınca 🔥 NİTRO\'ya bas!' }[r.neden] || 'Engellere çarpma, hızını koru! 🏎️') : (r.sokVar ? 'Önün kapalıysa 💥 ŞOK\'a bas!' : 'Engeli görünce yana kay! 👈👉')}</p>` : ''}`;
  const btns = $('r-buttons'); btns.innerHTML = '';
  const B = (t, cls, f) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = t; b.onclick = () => { sfx.click(); f(); }; btns.appendChild(b); };
  B('Harita', '', () => exitRace('map'));
  B(r.success ? 'Tekrar' : '↻ Tekrar Dene', r.success && l.n < LEVELS.length ? '' : 'primary', () => startRace(l, { mp: false }));
  if (r.success && l.n < LEVELS.length) B('Sonraki ▶', 'primary', () => startRace(LEVELS[l.n], { mp: false }));
  $('result').querySelector('.card').classList.toggle('iki', !!r.standings); kartAc('result'); say();
}
// ödül sayarak artar
function say() { for (const e of document.querySelectorAll('#r-body [data-say]')) { const n = +e.dataset.say, t0 = performance.now(), f = () => { const k = Math.min(1, (performance.now() - t0) / 800); e.textContent = '+' + Math.round(n * (1 - (1 - k) ** 3)); if (k < 1 && e.isConnected) requestAnimationFrame(f); }; f(); } }
function exitRace(to) {
  clearTimeout(devamZ);
  if (race) { race.dispose(); race = null; } paused = false; sesBekle(false); document.body.classList.remove('durdu');
  for (const id of ['result', 'pause']) $(id).classList.add('hidden');
  show(to);
}
function togglePause(on) {
  if (!race || (on && !['run', 'countdown', 'wait'].includes(race.state))) return;
  const mp = raceMode.mp, say3 = !on && paused && !mp && race.state === 'run'; clearTimeout(devamZ); if (on && race.state === 'run') $('countdown').textContent = ''; paused = (on && !mp) || say3; race.paused = on; sesBekle(on && !mp); kameraYaz(); $('p-title').textContent = mp ? 'Yarış sürüyor!' : 'Durduruldu'; $('p-retry').classList.toggle('hidden', mp); $('p-map').textContent = mp ? 'Yarıştan Çık' : 'Haritaya Dön'; sesYaz(); $('pause').classList.toggle('hidden', !on); document.body.classList.toggle('durdu', paused); if (on) odakVer('pause'); else odakBirak(); if (say3) devamSay(3);
}
$('hud-pause').onclick = () => togglePause(true);
function sesYaz() { $('p-ses').textContent = save.sound ? '🔊 Ses: Açık' : '🔇 Ses: Kapalı'; }
$('p-ses').onclick = () => { save.sound = !save.sound; persist(); setSound(save.sound); setMusic(save.music !== false); sesYaz(); };
$('horn-btn').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); sfx.horn(); });
$('p-resume').onclick = () => togglePause(false);
// Devam: kısa 3-2-1, parmak yerine gelsin
let devamZ = 0;
function devamSay(n) { clearTimeout(devamZ); const el = $('countdown'); if (!race || !paused) return; if (n > 0) { el.textContent = n; devamZ = setTimeout(() => devamSay(n - 1), 420); } else { el.textContent = ''; paused = false; document.body.classList.remove('durdu'); } }
$('p-retry').onclick = () => startRace(currentLevel, { mp: false });
$('p-map').onclick = () => raceMode.mp ? mpCik() : exitRace('map');
function mpCik() { net.send({ t: 'leave' }); mpRoom = null; mpMine = null; exitRace('mp'); }
document.addEventListener('visibilitychange', () => { if (document.hidden && race && !raceMode.mp && race.state === 'run') togglePause(true); });

// ---------- Birlikte oyna ----------
function enterMp() {
  $('mp-name').value = save.name; $('mp-need').value = String(save.mpNeed || 2);
  net.connect();
  $('mp-hint').textContent = net.mode === 'peer' ? 'Bir cihaz "Oda Kur"a bassın. Diğeri ekranda çıkan 4 harfli kodu yazıp "Katıl"a bassın. İnternet bağlantısı yeterli, aynı Wi-Fi gerekmez.' : net.mode === 'room' ? 'İki cihazda da bu sayfayı aynı Claude hesabıyla aç. Biri oda kursun, diğeri listeden katılsın.' : 'Tüm cihazlar aynı Wi-Fi\'de olmalı. Bir cihaz oda kurar, diğeri listeden katılır.';
  net.send({ t: 'profile', name: save.name, car: save.car, color: carColor(carById(save.car)) });
  net.send({ t: 'listRooms' });
  renderMpRoom();
}
function renderRooms(list) {
  const box = $('mp-rooms'); box.innerHTML = '';
  if (!list.length) { box.innerHTML = '<p class="muted">Henüz açık oda yok. Bir oda kur!</p>'; return; }
  for (const r of list) {
    const d = document.createElement('div'); d.className = 'room';
    d.innerHTML = `<div><b>${escapeHtml(r.host)}</b> <span class="muted">· ${r.count}${r.need ? "/" + r.need : ""} kişi · Bölüm ${r.level}</span></div>`;
    const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = 'Katıl'; b.onclick = () => joinRoom(r.code);
    d.appendChild(b); box.appendChild(d);
  }
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function profileFromInput() {
  const n = $('mp-name').value.trim(); if (n) { save.name = n; persist(); }
  net.send({ t: 'profile', name: save.name, car: save.car, color: carColor(carById(save.car)) });
}
function joinRoom(code) { initAudio(); sfx.click(); profileFromInput(); net.send({ t: 'join', code }); }
$('mp-create').onclick = () => { initAudio(); sfx.click(); profileFromInput(); save.mpNeed = +$('mp-need').value || 2; persist(); net.send({ t: 'create', level: Math.min(save.unlocked, LEVELS.length), need: save.mpNeed }); };
$('mp-join').onclick = () => { const c = $('mp-code').value.trim().toUpperCase(); if (c.length === 4) joinRoom(c); else toast('4 harfli oda kodunu yaz'); };
$('mp-leave').onclick = () => { net.send({ t: 'leave' }); mpRoom = null; renderMpRoom(); };
$('mp-back').onclick = () => { if (mpRoom) net.send({ t: 'leave' }); mpRoom = null; show('home'); };
$('mp-start').onclick = () => { initAudio(); net.send({ t: 'start' }); };
$('mp-level').onchange = () => net.send({ t: 'setLevel', level: +$('mp-level').value });
// ---------- Davet bağlantısı (oyunu yüklemeye gerek yok: bağlantı tarayıcıda açılır ve odaya katılır) ----------
function inviteUrl(code) { const u = new URL(location.href); u.search = '?oda=' + encodeURIComponent(code); u.hash = ''; return u.toString(); }
function inviteText(code) { return `Turbo Köy'de benimle yarış! 🏁🚗 Oda kodu: ${code}`; }
$('mp-share').onclick = async () => {
  if (!mpRoom) return; sfx.click();
  const url = inviteUrl(mpRoom.code), text = inviteText(mpRoom.code);
  if (navigator.share) { try { await navigator.share({ title: 'Turbo Köy', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + '\n' + url); toast('Davet bağlantısı kopyalandı – mesaja yapıştır'); } catch { toast(url); }
};
$('mp-bt').onclick = async () => {
  if (!mpRoom) return; sfx.click();
  const url = inviteUrl(mpRoom.code), text = inviteText(mpRoom.code);
  if (navigator.share) { try { await navigator.share({ title: 'Turbo Köy', text, url }); } catch (e) {} toast('Menüden Bluetooth / Quick Share / AirDrop seç'); }
  else toast('Bu tarayıcı paylaşmayı desteklemiyor – QR kodu kullan');
};
$('mp-qr').onclick = () => {
  if (!mpRoom) return; sfx.click();
  const box = $('mp-qr-box'); box.classList.toggle('hidden'); if (box.classList.contains('hidden')) return;
  const qr = qrcode(0, 'M'); qr.addData(inviteUrl(mpRoom.code)); qr.make();
  const n = qr.getModuleCount(), cv = $('mp-qr-canvas'), x = cv.getContext('2d'), sz = cv.width / n;
  x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) x.fillRect(Math.floor(c * sz), Math.floor(r * sz), Math.ceil(sz), Math.ceil(sz));
};
$('mp-wa').onclick = () => { if (!mpRoom) return; sfx.click(); open('https://wa.me/?text=' + encodeURIComponent(inviteText(mpRoom.code) + '\n' + inviteUrl(mpRoom.code)), '_blank'); };
// sayfa davet bağlantısıyla açıldıysa (…?oda=ABCD) doğrudan odaya git
const inviteCode = new URLSearchParams(location.search).get('oda');
function handleInvite() {
  if (!inviteCode) return;
  history.replaceState(null, '', location.pathname);
  show('mp'); $('mp-code').value = inviteCode.toUpperCase();
  if (save.name && save.name !== 'Oyuncu') setTimeout(() => joinRoom(inviteCode.toUpperCase()), 300);
  else { toast('Adını yaz ve "Katıl"a bas 👇'); setTimeout(() => $('mp-name').focus(), 200); }
}

function renderMpRoom() {
  $('mp-lobby-list').classList.toggle('hidden', !!mpRoom); $('mp-room').classList.toggle('hidden', !mpRoom);
  if (!mpRoom) return;
  const host = mpRoom.hostId === net.id;
  $('mp-rcode').textContent = mpRoom.code;
  $('mp-players').innerHTML = mpRoom.players.map(p => `<div class="player"><span class="c" style="background:${escapeHtml(p.color)}"></span>${escapeHtml(p.name)} <span class="muted">· ${escapeHtml(carById(p.car).name)}</span>${p.id === mpRoom.hostId ? ' 👑' : ''}${p.id === net.id ? ' <span class="muted">(sen)</span>' : ''}</div>`).join('');
  const sel = $('mp-level');
  const maxL = host ? Math.max(save.unlocked, mpRoom.level) : mpRoom.level;
  sel.innerHTML = LEVELS.filter(l => l.n <= maxL).map(l => `<option value="${l.n}">Bölüm ${l.n} – ${l.regionName}</option>`).join('');
  sel.value = mpRoom.level; sel.disabled = !host;
  const need = Math.max(1, mpRoom.need || 1), n = mpRoom.players.length, full = n >= need;
  $('mp-invite').classList.toggle('hidden', !host || full);
  $('mp-count').innerHTML = `Oyuncular: <b>${n} / ${need}</b>`;
  $('mp-start').classList.toggle('hidden', !host);
  $('mp-start').disabled = !full; $('mp-start').style.opacity = full ? 1 : 0.45;
  $('mp-wait').textContent = host ? (full ? 'Herkes geldi, başlatabilirsin! 🏁' : `${need - n} kişi daha bekleniyor… Arkadaşlarını davet et.`) : (full ? 'Oda sahibinin başlatması bekleniyor…' : `Oyuncular bekleniyor (${n}/${need})… Sonra oda sahibi başlatacak.`);
}
net.on('open', () => $('mp-status').classList.add('on'));
net.on('close', () => { $('mp-status').classList.remove('on'); if (screen === 'mp' && net.mode === 'ws') toast('Sunucu bağlantısı yok. Bilgisayarda "npm start" çalışıyor mu?'); });
net.on('rooms', (m) => renderRooms(m.list));
net.on('room', (m) => { mpRoom = m; if (screen === 'mp') renderMpRoom(); });
net.on('rooms', (m) => { if (net.mode === 'peer' && !m.list.length) $('mp-rooms').innerHTML = '<p class="muted">Arkadaşının oda kodunu aşağıya yaz 👇</p>'; });
net.on('error', (m) => toast(m.msg));
let mpBitti = false; // herkes bitirdi ama bitiş çekimi sürüyor
net.on('start', (m) => { mpResults = []; mpGo = null; mpBitti = false; renderMpResults.paid = false; mpMine = null; startRace(LEVELS[m.level - 1], { mp: true, seed: m.seed, players: m.players, waitGo: true }); });
// herkes yüklemeyi bitirince oda sahibi 'go' gönderir -> tüm cihazlarda geri sayım aynı anda başlar
let mpGo = null;
net.on('go', (m) => { mpGo = m; if (race && race.mp && race.state === 'wait') race.go((m.countdown || 3500) / 1000); });
net.on('state', (m) => race?.remoteState(m));
net.on('left', (m) => race?.removeRemote(m.id));
net.on('finish', (m) => { mpResults = m.results; if (race?.ended) renderMpResults(false); for (const r of m.results) { const rr = race?.remotes.get(r.id); if (rr) rr.finished = true; } });
net.on('raceEnd', (m) => { mpResults = m.results; if (race) { if (!race.ended && race.state === 'finish') mpBitti = true; else if (!race.ended) { race.ended = true; showMpResults(race.result(), true); } else renderMpResults(true); } });
let mpMine = null;
function showMpResults(r, forced) {
  mpMine = r;
  save.stars += r.stars; save.diamonds += r.diamonds; persist();
  renderMpResults(!!forced);
}
function renderMpResults(final) {
  const me = mpResults.find(x => x.id === net.id);
  const won = me && me.place === 1;
  if (final && won && !renderMpResults.paid) { save.diamonds += 3; persist(); renderMpResults.paid = true; }
  $('r-title').classList.toggle('altin', !!won); $('r-title').textContent = me ? (me.place === 1 ? 'BİRİNCİ OLDUN! 🏆' : `${me.place}. oldun 🏁`) : 'Yarış bitti';
  $('r-rating').innerHTML = '';
  const list = mpResults.map(x => `<li class="${x.id === net.id ? 'me' : ''}"><span>${x.place}. ${escapeHtml(x.name)}</span><span>${x.time.toFixed(1)} sn · ★${x.stars}</span></li>`).join('');
  $('r-body').innerHTML = `<ul class="results">${list || ''}</ul>${final ? '' : '<p class="muted">Diğer oyuncular bekleniyor…</p>'}
    ${mpMine ? `<div class="reward"><span><b class="ic star">★</b>+${mpMine.stars}</span>${final || mpMine.diamonds ? `<span><b class="ic dia">◆</b>+${mpMine.diamonds + (won && final ? 3 : 0)}</span>` : ''}</div>` : ''}`;
  const btns = $('r-buttons'); btns.innerHTML = '';
  if (final) { const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = 'Lobiye Dön'; b.onclick = () => { renderMpResults.paid = false; mpMine = null; exitRace('mp'); }; btns.appendChild(b); }
  else { const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Odadan Çık'; b.onclick = mpCik; btns.appendChild(b); }
  $('result').querySelector('.card').classList.remove('iki'); $('pause').classList.add('hidden'); if ($('result').classList.contains('hidden')) kartAc('result');
}

// ---------- Ayarlar ----------
$('s-name').onchange = () => { save.name = $('s-name').value.trim() || 'Oyuncu'; persist(); };
$('s-quality').onchange = () => { save.quality = $('s-quality').value; persist(); toast('Kalite, oyunu yeniden açınca uygulanır'); };
$('s-music').onchange = () => { save.music = $('s-music').checked; persist(); setMusic(save.music); };
$('s-steer').onchange = () => { save.steer = $('s-steer').value; persist(); };
$('s-kam').onchange = () => { save.kamera = $('s-kam').value; persist(); };
$('s-fps').onchange = () => { save.showFps = $('s-fps').checked; persist(); };
$('s-sound').onchange = () => { save.sound = $('s-sound').checked; persist(); setSound(save.sound); setMusic(save.music !== false); };
$('s-full').onclick = () => document.documentElement.requestFullscreen?.().catch(() => toast('Bu cihaz tam ekranı desteklemiyor'));
// ---------- Gizli deneme modu ----------
// Sürüm yazısına 5 kez dokun -> kod alanı açılır. Kod: TURBO2026
let verTaps = 0, verT = 0;
$('s-version').onclick = () => { const n = Date.now(); verTaps = n - verT < 4000 ? verTaps + 1 : 1; verT = n; if (verTaps >= 5) { $('s-secret').classList.remove('hidden'); $('s-dev-off').classList.toggle('hidden', !save.dev); } };
$('s-code-go').onclick = () => {
  const code = $('s-code').value.trim().toUpperCase().replace(/İ/g, 'I');
  if (code !== 'TURBO2026') { toast('Kod yanlış'); return; }
  if (!save.dev) save.devBackup = JSON.stringify({ stars: save.stars, diamonds: save.diamonds, owned: save.owned, items: save.items, upgrades: save.upgrades, unlocked: save.unlocked, levels: save.levels });
  save.dev = true; save.stars = 999999; save.diamonds = 99999; save.unlocked = LEVELS.length;
  for (const c of CARS) save.owned[c.id] = true;
  for (const [f, list] of Object.entries({ finish: FINISHES, rim: RIMS, spoiler: SPOILERS, neon: NEONS, decal: DECALS, tint: TINTS })) for (const it of list) save.items[f + ':' + it.id] = true;
  persist(); wallet(); sfx.buy(); $('s-code').value = ''; $('s-dev-off').classList.remove('hidden');
  toast('🔓 Deneme modu açık: tüm arabalar, parçalar ve bölümler açıldı');
};
$('s-dev-off').onclick = () => {
  if (!save.dev) return;
  try { Object.assign(save, JSON.parse(save.devBackup || '{}')); } catch {}
  save.dev = false; delete save.devBackup; if (!save.owned[save.car]) save.car = 'hatch';
  persist(); wallet(); toast('Deneme modu kapandı, gerçek ilerlemene dönüldü'); $('s-dev-off').classList.add('hidden');
};

let resetArm = 0;
$('s-reset').onclick = () => {
  if (Date.now() - resetArm > 3000) { resetArm = Date.now(); $('s-reset').textContent = 'Emin misin? Silmek için tekrar bas'; setTimeout(() => { $('s-reset').textContent = 'İlerlemeyi sıfırla'; }, 3000); return; }
  resetArm = 0; resetSave(); show('home'); toast('Sıfırlandı');
};
addEventListener('resize', () => { if (screen === 'garage' || screen === 'home') setTimeout(() => { showroom.zone = zoneFor(screen); }, 50); });

// ---------- Ana döngü ----------
let last = performance.now(), fpsShowT = 0;
function fpsOverlay(dt) {
  const el = $('fps'); if (!save.showFps) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden'); fpsShowT -= dt; if (fpsShowT > 0) return; fpsShowT = 0.5;
  const i = engine.renderer.info.render; el.textContent = `${Math.round(engine.lastFps || 0)} FPS · ${engine.level} · ${i.calls} çizim · ${Math.round(i.triangles / 1000)}k üçgen · çöz ${engine.pr}`;
}
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (race) { if (!paused) race.tick(dt); race.render(dt); }
  else if (screen !== 'map') { showroom.update(dt); showroom.render(dt); }
  fpsOverlay(dt);
  requestAnimationFrame(loop);
}
show('home');
$('loading').classList.add('hidden');
handleInvite();
requestAnimationFrame(loop);
window.__turboReady = true;
window.__game = { get race() { return race; }, save, startRace, LEVELS, show };
