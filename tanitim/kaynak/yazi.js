// Yazılar, logo, bitiş kartı ve geçiş ışıkları: saydam kareler olarak çizilir, kurguda görüntünün üstüne konur.
import qrcode from 'qrcode-generator';
const cv = document.getElementById('c'), x = cv.getContext('2d', { willReadFrequently: true });
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), out3 = (t) => 1 - Math.pow(1 - cl(t), 3), in3 = (t) => Math.pow(cl(t), 3), io = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, back = (t) => { t = cl(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const F = (px, w = 900) => `italic ${w} ${px}px Kanit`;
let W, H, U, TALL, items = [], URLT = '', qr = null;
const PAL = { ice: ['#ffffff', '#b9e8ff'], fire: ['#ffe08a', '#ff6a00'], neon: ['#e0fbff', '#22d3ff'], red: ['#ffd0c8', '#ff2d2d'], green: ['#f2ffd8', '#7ed321'], gold: ['#fff3b0', '#ffb300'], pink: ['#ffe1f6', '#ff3fae'] };
export async function init(o) {
  W = o.W; H = o.H; TALL = H > W; U = Math.min(W, H) / 1080; cv.width = W; cv.height = H; items = o.items; URLT = o.url;
  await Promise.all([document.fonts.load(F(80), 'ĞÜŞİÖÇığüşöç TURBO'), document.fonts.load(F(80, 600), 'ĞÜŞİÖÇığüşöç oyna'), document.fonts.load(F(80), 'ABC'), document.fonts.load(F(80, 600), 'abc')]);
  qr = qrcode(0, 'M'); qr.addData(URLT); qr.make(); return document.fonts.check(F(80), 'ğĞşŞİı');
}
function word(txt, px, pal, cxp, cyp, o = {}) { // tek kelime: kontur + gölge + degrade
  const { sc = 1, rot = 0, a = 1, sk = 0, stroke = 0.13, dx = 0, glow = 0 } = o; if (a <= 0.003 || sc <= 0) return;
  x.save(); x.globalAlpha *= a; x.translate(cxp + dx, cyp); x.rotate(rot); x.transform(1, 0, sk, 1, 0, 0); x.scale(sc, sc);
  x.font = F(px, o.w || 900); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; const y = px * 0.35;
  if (stroke) { x.shadowColor = 'rgba(3,8,24,.55)'; x.shadowBlur = px * 0.16; x.shadowOffsetY = px * 0.07; x.strokeStyle = '#0a1330'; x.lineWidth = px * stroke; x.strokeText(txt, 0, y); x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0; x.strokeText(txt, 0, y + px * 0.035); }
  if (glow) { x.shadowColor = PAL[pal][1]; x.shadowBlur = px * glow; }
  const g = x.createLinearGradient(0, y - px * 0.78, 0, y + px * 0.05); g.addColorStop(0, PAL[pal][0]); g.addColorStop(0.45, PAL[pal][0]); g.addColorStop(1, PAL[pal][1]); x.fillStyle = g; x.fillText(txt, 0, y); x.restore();
}
const width = (t, px, w = 900) => { x.font = F(px, w); return x.measureText(t).width; };
// hareket bulanıklığı: aynı şeyi kare içinde birkaç alt anda çiz
function blurred(t, fn, on) { if (!on) { fn(t); return; } const n = 5; for (let i = 0; i < n; i++) { x.save(); x.globalAlpha = 1 / (i + 1.0) * (i ? 0.62 : 1); fn(t - (n - 1 - i) / 60 / n * 0.9); x.restore(); } }
function slam(it, t) { // kelimeler vuruşla çarpar
  const words = it.lines ? it.lines.flatMap((l, li) => l.map((w, i) => ({ ...w, li }))) : it.text.split(' ').map(w => ({ t: w, li: 0 })); const L = it.lines ? it.lines.length : 1; const px0 = (it.px || 150) * U, gap = 0.26;
  const D = it.dur, step = it.step ?? 0.2069, lay = []; let idx = 0;
  for (let li = 0; li < L; li++) { const ws = words.filter(w => w.li === li); let pxs = ws.map(w => px0 * (w.k || 1)); let tot = ws.reduce((s, w, i) => s + width(w.t, pxs[i]) + (i ? px0 * gap : 0), 0); const mx = W * (it.maxW || (TALL ? 0.9 : 0.86)); const f = tot > mx ? mx / tot : 1; pxs = pxs.map(p => p * f); tot *= f; let cx = (it.x ?? 0.5) * W - (it.al === 'l' ? 0 : it.al === 'r' ? tot : tot / 2); for (let i = 0; i < ws.length; i++) { const ww = width(ws[i].t, pxs[i]); lay.push({ w: ws[i], px: pxs[i], x: cx + ww / 2, li, i: idx++ }); cx += ww + px0 * gap * f; } }
  const lh = px0 * 0.98, y0 = (it.y ?? 0.5) * H - (L - 1) * lh / 2;
  for (const q of lay) { const at = (q.w.at ?? q.i * step), tt = t - at; if (tt < 0) continue; const ex = t - (D - 0.17); const moving = tt < 0.16 || ex > 0;
    blurred(t, (T) => { const a1 = T - at, e = T - (D - 0.17); if (a1 < 0) return; const p = cl(a1 / 0.17), sc = 2.4 - 1.4 * back(p), a = cl(a1 / 0.05), sh = a1 < 0.4 ? Math.sin(a1 * 70) * Math.exp(-a1 * 13) * 9 * U : 0; const ee = in3(e / 0.17); word(q.w.t, q.px, q.w.c || it.c || 'ice', q.x + sh, y0 + q.li * lh, { sc: sc * (1 + cl(a1 / D) * 0.035), a: a * (1 - ee), dx: ee * W * 0.25, sk: -ee * 0.5, rot: (it.rot ?? -0.035), glow: it.glow }); }, moving); }
}
function region(it, t) { // bölge adı: eğik şerit süpürür
  const D = it.dur, px = (it.px || 104) * U, tw = width(it.text, px), h = px * 1.18, sw = tw + px * 1.1, X = (it.x ?? (TALL ? 0.5 : 0.055)) * W - (TALL ? sw / 2 : 0), Y = (it.y ?? 0.84) * H; const a = out3(t / 0.26), e = in3((t - (D - 0.2)) / 0.2); x.save(); x.translate(X + e * W * 0.5 * (TALL ? 1.3 : -1), Y); x.transform(1, 0, -0.2, 1, 0, 0);
  const col = it.col || '#ff6a00'; x.globalAlpha = 1 - e * 0.4; x.shadowColor = 'rgba(3,8,24,.45)'; x.shadowBlur = 24 * U; x.shadowOffsetY = 8 * U; x.fillStyle = col; x.fillRect(-px * 0.18 - sw * 0.02, -h / 2 - 7 * U, sw * out3(t / 0.2) + px * 0.2, h + 14 * U); x.shadowColor = 'transparent'; x.fillStyle = '#0b1533'; x.fillRect(0, -h / 2, sw * a, h); x.beginPath(); x.rect(0, -h, sw * a, h * 2); x.clip(); x.transform(1, 0, 0.2, 1, 0, 0);
  word(it.text, px, it.c || 'ice', sw / 2 + (1 - out3((t - 0.06) / 0.3)) * -px * 1.4, 0, { stroke: 0 }); x.restore();
}
function pop(it, t) { const D = it.dur, p = cl(t / 0.14), e = cl((t - (D - 0.14)) / 0.14), px = (it.px || 120) * U; word(it.text, Math.min(px, px * W * 0.9 / Math.max(1, width(it.text, px))), it.c || 'gold', (it.x ?? 0.5) * W, (it.y ?? 0.3) * H - t * 26 * U, { sc: back(p) * (1 + e * 0.5), a: 1 - e, rot: it.rot ?? -0.06, glow: it.glow }); }
function logo(cx, cy, s, t, o = {}) {
  const px = 250 * U * s, p1 = t, p2 = t - (o.gap ?? 0.2069); const f = (T, dir, txt, pal, y) => { if (T < 0) return; blurred(T, (q) => { if (q < 0) return; const p = cl(q / 0.2), b = back(p), sh = q < 0.45 ? Math.sin(q * 64) * Math.exp(-q * 11) * 12 * U : 0; word(txt, px, pal, cx + dir * (1 - out3(p)) * W * 0.6 + (dir * (1 - b) * 20) + sh, cy + y, { sc: 1, a: cl(q / 0.06), rot: -0.03, stroke: 0.11 }); }, T < 0.2); };
  f(p1, -1, 'TURBO', 'ice', -px * 0.42); f(p2, 1, 'KÖY', 'fire', px * 0.44);
  const st = t - 0.75; if (st > 0 && st < 0.7) { x.save(); x.globalCompositeOperation = 'source-atop'; const gx = cx - px * 2 + st / 0.7 * px * 4, g = x.createLinearGradient(gx - px * 0.4, 0, gx + px * 0.4, px * 0.2); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(cx - px * 2, cy - px, px * 4, px * 2); x.restore(); }
}
function rr(a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); }
function card(it, t) { // bitiş kartı: logo, düğme, adres, QR
  const dk = io(t / 0.35); const g = x.createLinearGradient(0, 0, TALL ? 0 : W, TALL ? H : 0); if (TALL) { g.addColorStop(0, `rgba(6,12,34,${0.74 * dk})`); g.addColorStop(0.42, `rgba(6,12,34,${0.2 * dk})`); g.addColorStop(1, `rgba(6,12,34,${0.86 * dk})`); } else { g.addColorStop(0, `rgba(6,12,34,${0.72 * dk})`); g.addColorStop(0.5, `rgba(6,12,34,${0.28 * dk})`); g.addColorStop(1, `rgba(6,12,34,${0.72 * dk})`); }
  const L = TALL ? { lx: 0.5, ly: 0.17, ls: 1.0, bx: 0.5, by: 0.655, qx: 0.5, qy: 0.845, qs: 380, ux: 0.5, uy: 0.735 } : { lx: 0.285, ly: 0.36, ls: 1.0, bx: 0.285, by: 0.69, qx: 0.8, qy: 0.5, qs: 430, ux: 0.285, uy: 0.835 };
  x.save(); logo(L.lx * W, L.ly * H, L.ls, t - (it.lt ?? 0.0)); x.restore();
  const tb = t - (it.bt ?? 0.83); if (tb > 0) { const p = back(tb / 0.25), pul = 1 + Math.max(0, Math.sin((tb - 0.3) * Math.PI * 2 / 0.8276)) * 0.03 * (tb > 0.3 ? 1 : 0), bw = 640 * U, bh = 138 * U; x.save(); x.translate(L.bx * W, L.by * H); x.scale(p * pul, p * pul); x.shadowColor = 'rgba(255,106,0,.65)'; x.shadowBlur = 46 * U; const gg = x.createLinearGradient(0, -bh / 2, 0, bh / 2); gg.addColorStop(0, '#ffb340'); gg.addColorStop(1, '#ff5e00'); x.fillStyle = gg; rr(-bw / 2, -bh / 2, bw, bh, bh / 2); x.fill(); x.shadowColor = 'transparent'; x.fillStyle = 'rgba(255,255,255,.22)'; rr(-bw / 2 + 12 * U, -bh / 2 + 8 * U, bw - 24 * U, bh * 0.4, bh * 0.3); x.fill(); x.fillStyle = '#fff'; x.font = F(80 * U); x.textAlign = 'center'; x.shadowColor = 'rgba(120,40,0,.6)'; x.shadowBlur = 8 * U; x.shadowOffsetY = 3 * U; x.fillText('Hemen oyna', 34 * U, 28 * U); const tx = -bw / 2 + 58 * U; x.beginPath(); x.moveTo(tx, -24 * U); x.lineTo(tx + 38 * U, 0); x.lineTo(tx, 24 * U); x.fill(); x.restore(); }
  const tu = t - (it.ut ?? 1.24); if (tu > 0) { x.save(); x.globalAlpha = io(tu / 0.25); x.textAlign = 'center'; x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 14 * U; const u = URLT.replace('https://', '').replace(/\/$/, ''); let px = 41 * U; const mx = W * (TALL ? 0.92 : 0.46); const w0 = width(u, px, 600); if (w0 > mx) px *= mx / w0; x.font = F(px, 600); x.fillText(u, L.ux * W, L.uy * H - (TALL ? 6 : 22) * U); x.font = F(30 * U, 600); x.fillStyle = '#ffd9a0'; x.fillText('Telefon · Tablet · Bilgisayar', L.ux * W, L.uy * H + (TALL ? 38 : 28) * U); x.restore(); }
  const tq = t - (it.qt ?? 1.24); if (tq > 0) { const p = back(tq / 0.28), S = L.qs * U; x.save(); x.translate(L.qx * W, L.qy * H); x.scale(p, p); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 40 * U; x.fillStyle = '#fff'; const pd = 34 * U, lab = TALL ? 0 : 62 * U; rr(-S / 2 - pd, -S / 2 - pd, S + pd * 2, S + pd * 2 + lab, 34 * U); x.fill(); x.shadowColor = 'transparent'; const n = qr.getModuleCount(), m = Math.floor(S / n), o = -m * n / 2; x.fillStyle = '#0b1533'; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) x.fillRect(o + c * m, o + r * m, m + 0.4, m + 0.4); if (lab) { x.font = F(40 * U); x.textAlign = 'center'; x.fillText('Tara, yarış!', 0, S / 2 + pd + 24 * U); } x.restore(); }
  x.save(); x.globalCompositeOperation = 'destination-over'; x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore();
}
function flash(it, t) { const p = t / it.dur; x.save(); x.globalAlpha = (it.a ?? 0.85) * Math.pow(1 - cl(p), 2); x.fillStyle = it.col || '#fff'; x.fillRect(0, 0, W, H); x.restore(); }
function wipe(it, t) { // eğik ışık şeritleri kesmeyi örter
  const p = t / it.dur, dir = it.dir || 1; const cols = it.cols || ['#ff6a00', '#ffffff', '#22b8ff']; x.save(); x.transform(1, 0, -0.35, 1, H * 0.35 / 2, 0); cols.forEach((c, i) => { const w = W * (i === 1 ? 0.55 : 0.32), a = p * 1.75 - 0.2 - (i - 1) * 0.16, cx = dir > 0 ? a * W * 1.3 - w : W - a * W * 1.3; x.fillStyle = c; x.globalAlpha = 0.95; x.fillRect(cx, -10, w, H + 20); }); x.restore(); }
function bars(it, t) { const D = it.dur, k = io(t / 0.35) * (1 - io((t - (D - 0.3)) / 0.3)), h = H * (it.h ?? 0.1) * k; x.fillStyle = '#000'; x.fillRect(0, 0, W, h); x.fillRect(0, H - h, W, h + 1); }
function fade(it, t) { x.save(); x.globalAlpha = it.from !== undefined ? it.from + (it.to - it.from) * cl(t / it.dur) : cl(t / it.dur); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.restore(); }
function hud(it, t) { const p = out3(t / 0.2), e = in3((t - it.dur + 0.18) / 0.18), px = (it.px || 58) * U; x.save(); x.globalAlpha = p * (1 - e); const tw = width(it.text, px, 900), X = (it.x ?? 0.5) * W, Y = (it.y ?? 0.88) * H; x.fillStyle = 'rgba(8,15,40,.78)'; rr(X - tw / 2 - 38 * U, Y - px * 0.72 + (1 - p) * 30 * U, tw + 76 * U, px * 1.44, px * 0.72); x.fill(); word(it.text, px, it.c || 'ice', X, Y + (1 - p) * 30 * U, { stroke: 0 }); x.restore(); }
const K = { slam, region, pop, card, flash, wipe, bars, fade, hud, logo: (it, t) => { const e = in3((t - it.dur + 0.2) / 0.2); x.save(); x.globalAlpha = 1 - e; x.translate(W / 2, H / 2); x.scale(1 + e * 0.5 + t * 0.02, 1 + e * 0.5 + t * 0.02); x.translate(-W / 2, -H / 2); logo((it.x ?? 0.5) * W, (it.y ?? 0.5) * H, it.s ?? 1, t); x.restore(); } };
const ORDER = { bars: 0, card: 1, fade: 5, wipe: 4, flash: 3 };
export function active(T) { return items.some(it => T >= it.at - 1e-6 && T < it.at + it.dur - 1e-6); }
export function draw(T) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, W, H); for (const it of [...items].sort((a, b) => (ORDER[a.k] ?? 2) - (ORDER[b.k] ?? 2))) if (T >= it.at - 1e-6 && T < it.at + it.dur - 1e-6) { x.save(); K[it.k](it, T - it.at); x.restore(); } }
export async function grab(T) { draw(T); const b = await new Promise(ok => cv.toBlob(ok, 'image/png')); const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }
window.Yazi = { init, draw, grab, active };
