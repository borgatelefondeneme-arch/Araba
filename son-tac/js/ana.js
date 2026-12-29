// Başlangıç: yükleme, ana döngü, kayıt, görüntü kalitesi
import { THREE, Engine, Pack } from './motor.js';
import { World } from './dunya.js';
import { FX } from './efekt.js';
import { Game, NEWGAME, POSTS } from './oyun.js';
import { Ses } from './ses.js';
import { UI } from './arayuz.js';
import { Senaryo } from './senaryo.js';
import { NO, W } from './diyar.js';
import { dunyaBoya, karakterBoya } from './boya.js';

const KAYIT = 'sontac_v1', AYAR = 'sontac_ayar';
const oku = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, yaz = (k, v) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch { /* depolama kapalıysa oyun yine çalışır */ } };
const $ = (i) => document.getElementById(i), P = new URLSearchParams(location.search);

async function basla() {
  const ses = new Ses(), TOP = 48; let n = 0; const adim = (k = 1) => { n += k; $('yukle').style.transform = `scaleX(${Math.min(1, n / TOP)})`; };
  const img = (src) => new Promise((r, x) => { const i = new Image(); i.onload = () => { adim(); r(i); }; i.onerror = x; i.src = src; }), tl = new THREE.TextureLoader();
  const [bin, json, dunya, kar, iO, iT, iA] = await Promise.all([fetch('assets/modeller-veri.json').then(r => r.json()).then(o => { const t = atob(o.b64), u = new Uint8Array(t.length); for (let i = 0; i < u.length; i++) u[i] = t.charCodeAt(i); adim(4); return u.buffer; }), fetch('assets/modeller.json').then(r => r.json()), tl.loadAsync('assets/dunya.png').then(t => (adim(), t)), tl.loadAsync('assets/karakter.png').then(t => (adim(), t)), ...['odun', 'tas', 'altin'].map(k => img(`img/i/${k}.webp`)), ses.load(adim), ...['900 54px "Alegreya Sans"', '900 54px "Kor Rakam"', '800 38px "Kor Rakam"', '800 38px "Alegreya Sans"', '500 20px "Alegreya Sans"', '800 60px "Grenze Gotisch"'].map(f => document.fonts.load(f, 'Aağşıİ0').catch(() => { }))]);
  $('yukleyazi').textContent = NO === 1 ? 'Kar yağıyor…' : `${W.ad} kuruluyor…`; await new Promise(r => setTimeout(r, 30));
  const ayar = Object.assign({ muzik: .7, efekt: .9, kalite: 'oto', oto: 'yuksek', kendi: true, gece: 'oto', mola: true }, oku(AYAR)); ses.ayar({ muzik: ayar.muzik, efekt: ayar.efekt });
  const eng = new Engine($('sahne')), pack = new Pack(bin, json, dunyaBoya(dunya), karakterBoya(kar)), world = new World(eng, pack), fx = new FX(eng, pack), g = new Game(eng, pack, world, fx, ses); g.icons = { odun: iO, tas: iT, altin: iA };
  const ui = new UI(g, ses), hik = new Senaryo(g, ui, ses); ui.ayarV = ayar; g.kendi = ayar.kendi !== false; g.geceAyar = ayar.gece;
  // köy fenerleri ocak büyüyünce dikilir
  const fener = POSTS.map(([x, z]) => { const m = pack.mesh('post_lantern', .95); m.position.set(x, 0, z); m.rotation.y = x > 0 ? Math.PI : 0; m.visible = false; eng.scene.add(m); return m; });
  const kal = () => { const q = ayar.kalite === 'oto' ? ayar.oto : ayar.kalite; if (eng.qname !== q) eng.setQuality(q); fx.k = eng.q.fx; world.snowU.k.value = q === 'dusuk' ? .5 : 1; }; kal(); ui.onAyar = (k) => { if (k === 'kalite') kal(); if (k === 'kendi') { g.kendi = ayar.kendi !== false; ui.kahramanlar(); } if (k === 'gece') { g.geceAyar = ayar.gece; g.tutGun = 0; } yaz(AYAR, ayar); };
  g.on('save', (s) => { g.sonKayit = s; yaz(KAYIT, s); });
  const boy = () => { const w = innerWidth, h = innerHeight; if (w && h && (w !== eng.w || h !== eng.h)) eng.resize(w, h); }; addEventListener('resize', boy); addEventListener('orientationchange', () => setTimeout(boy, 250));

  // ---- döngü ----
  let son = 0, gitti = 0, gizli = document.hidden, ort = 16, say = 0, dus = 0; const kare = (dt) => { g.update(dt); hik.tick(dt); ui.tick(dt); for (const m of fener) m.visible = (g.S?.b.ocak || 0) >= 2; };
  const dongu = (t) => { requestAnimationFrame(dongu); const ham = t - son; son = t; if (gizli || !g.S) return; const dt = Math.min(.05, ham / 1000); kare(dt); eng.render();
    if (ayar.kalite === 'oto' && ham < 200) { ort += (ham - ort) * .02; if (++say > 150) { say = 0; if (ort > 27 && ++dus > 1) { dus = 0; if ((eng.scale || 1) > .8 && eng.qname !== 'dusuk') { eng.scale = (eng.scale || 1) - .15; eng.resize(); } else { const s = { yuksek: 'orta', orta: 'dusuk' }[ayar.oto]; if (s) { eng.scale = 1; ayar.oto = s; kal(); yaz(AYAR, ayar); } } } else if (ort < 24) dus = 0; } } };
  let dok = performance.now(); for (const n of ['pointerdown', 'pointermove', 'keydown']) addEventListener(n, () => { dok = performance.now(); }, true);
  // uzun süre dokunulmazsa ve oyuna geri dönülünce mola ekranı açılır; kral elsiz savaşıyorsa da oyuncu bir şey kaçırmaz
  setInterval(() => { if (ayar.mola !== false && !gizli && performance.now() - dok > 60000 && !ui.modal && ui.dokunAcik?.() && !hik.bekler) ui.mola('dokun'); }, 1500);
  document.addEventListener('visibilitychange', () => { gizli = document.hidden; ses.uyu(gizli); son = performance.now(); if (!gizli) { dok = son; if (son - gitti > 4000) ui.mola('don'); } else gitti = son; if (gizli) { ui.kolSon(); if (g.phase === 'gunduz' && g.S?.flags.ilk && !hik.ilkgun) g.save(); } });

  // iOS arka planda ekran belleğini boşaltabilir: geri dönünce kaldığı yerden aç
  $('sahne').addEventListener('webglcontextlost', () => { if (g.phase === 'gunduz' && g.S?.flags.ilk && !hik.ilkgun) g.save(); const ac = () => { if (!document.hidden) setTimeout(() => location.reload(), 400); }; ac(); document.addEventListener('visibilitychange', ac); });

  // ---- menü ve başlatma ----
  const menu = async () => { ui.hudGoster(false); ses.music('menu'); const kay = oku(KAYIT) || (g.sonKayit && JSON.parse(g.sonKayit)), gec = kay?.v === 1 && kay.flags?.ilk ? kay : null, s = await ui.menu(gec); setTimeout(() => $('acilis')?.remove(), 700); if (s === 'devam') { ui.hudGoster(true); hik.yukle(gec); } else await hik.yeniOyun(true); };
  ui.onMenu = () => { if (g.phase === 'gunduz' && g.S.flags.ilk) g.save(); hik.dur(); menu(); };
  setInterval(() => { if (g.phase === 'gunduz' && g.S?.flags.ilk && !ui.modal && !hik.ilkgun) g.save(); }, 15000);
  g.load(NEWGAME()); g.setEnv('ayaz', 99); kare(.016); eng.r.compile?.(eng.scene, eng.cam); eng.render(); adim(99);
  window.SONTAC = { g, ui, hik, ses, eng, world, fx, kare, NEWGAME }; document.title = 'Son Taç';
  requestAnimationFrame((t) => { son = t; requestAnimationFrame(dongu); });
  if (P.has('test')) { $('acilis').remove(); ui.hudGoster(true); return; }
  await menu();
}
basla().catch((e) => { console.error(e); $('yukleyazi').textContent = /webgl/i.test(e?.message || '') ? 'Bu cihazda 3B görüntü (WebGL) açılamadı. Tarayıcını güncelleyip yeniden dene.' : 'Yükleme yarıda kaldı. İnternetini kontrol edip sayfayı yenile.'; });
