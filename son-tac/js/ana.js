// Başlangıç: yükleme, ana döngü, kayıt, görüntü kalitesi
import { THREE, Engine, Pack } from './motor.js';
import { World } from './dunya.js';
import { FX } from './efekt.js';
import { Game, NEWGAME, POSTS } from './oyun.js';
import { Ses } from './ses.js';
import { UI } from './arayuz.js';
import { Senaryo } from './senaryo.js';
import { NO, TUR_NO, W, GEC, KAYITLI, diyarHazir } from './diyar.js';
import { bulut, yerel, coz, enYeni, eskisi, bekle } from './bulut.js';
import { diyarRes } from './goc.js';
import { defter, ortak } from './defter.js';
import { dunyaBoya, karakterBoya } from './boya.js';

const AYAR = 'sontac_ayar', HIKAYE = { 2: () => import('./hikaye/d2.js'), 3: () => import('./hikaye/d3.js'), 4: () => import('./hikaye/d4.js'), 5: () => import('./hikaye/d5.js'), 6: () => import('./hikaye/d6.js'), 7: () => import('./hikaye/d7.js'), 8: () => import('./hikaye/d8.js'), 9: () => import('./hikaye/d9.js'), 10: () => import('./hikaye/d10.js'), 11: () => import('./hikaye/d11.js'), 12: () => import('./hikaye/d12.js') };
const oku = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, yaz = (k, v) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch { /* depolama kapalıysa oyun yine çalışır */ } };
const $ = (i) => document.getElementById(i), P = new URLSearchParams(location.search);

if (NO > 1) document.querySelector('#acilis .kapak').style.backgroundImage = `url(${diyarRes(NO)})`;

async function basla() {
  const ses = new Ses(), TOP = 48; let n = 0; const adim = (k = 1) => { n += k; $('yukle').style.transform = `scaleX(${Math.min(1, n / TOP)})`; };
  const img = (src) => new Promise((r, x) => { const i = new Image(); i.onload = () => { adim(); r(i); }; i.onerror = x; i.src = src; }), tl = new THREE.TextureLoader();
  const hikS = HIKAYE[NO]?.().then(m => m.default); const [bin, json, dunya, kar, iO, iT, iA] = await Promise.all([fetch('assets/modeller-veri.json').then(r => r.json()).then(o => { const t = atob(o.b64), u = new Uint8Array(t.length); for (let i = 0; i < u.length; i++) u[i] = t.charCodeAt(i); adim(4); return u.buffer; }), fetch('assets/modeller.json').then(r => r.json()), tl.loadAsync('assets/dunya.png').then(t => (adim(), t)), tl.loadAsync('assets/karakter.png').then(t => (adim(), t)), ...['odun', 'tas', 'altin'].map(k => img(`img/i/${k}.webp`)), ses.load(adim), ...['900 54px "Alegreya Sans"', '900 54px "Kor Rakam"', '800 38px "Kor Rakam"', '800 38px "Alegreya Sans"', '500 20px "Alegreya Sans"', '800 60px "Grenze Gotisch"'].map(f => document.fonts.load(f, 'Aağşıİ0').catch(() => { }))]);
  $('yukleyazi').textContent = NO === 1 ? 'Kar yağıyor…' : `${W.ad} kuruluyor…`; await new Promise(r => setTimeout(r, 30));
  const ayar = Object.assign({ muzik: .7, efekt: .9, kalite: 'oto', oto: 'yuksek', kendi: true, gece: 'oto', mola: true }, oku(AYAR)); ses.ayar({ muzik: ayar.muzik, efekt: ayar.efekt });
  const eng = new Engine($('sahne')), pack = new Pack(bin, json, dunyaBoya(dunya), karakterBoya(kar)), world = new World(eng, pack), fx = new FX(eng, pack), g = new Game(eng, pack, world, fx, ses); g.icons = { odun: iO, tas: iT, altin: iA };
  const H = await hikS || null, ui = new UI(g, ses, H), hik = new Senaryo(g, ui, ses, H); ui.ayarV = ayar; g.kendi = ayar.kendi !== false; g.geceAyar = ayar.gece;
  // köy fenerleri ocak büyüyünce dikilir
  const fener = POSTS.map(([x, z]) => { const m = pack.mesh('post_lantern', .95); m.position.set(x, 0, z); m.rotation.y = x > 0 ? Math.PI : 0; m.visible = false; eng.scene.add(m); return m; });
  const kal = () => { const q = ayar.kalite === 'oto' ? ayar.oto : ayar.kalite; if (eng.qname !== q) eng.setQuality(q); fx.k = eng.q.fx; world.snowU.k.value = q === 'dusuk' ? .5 : 1; }; kal(); ui.onAyar = (k) => { if (k === 'kalite') kal(); if (k === 'kendi') { g.kendi = ayar.kendi !== false; ui.kahramanlar(); } if (k === 'gece') { g.geceAyar = ayar.gece; g.tutGun = 0; } yaz(AYAR, ayar); };
  const topla = () => { for (const S of [KAYITLI, yerel.oku(), yerel.yedek(), bulut.kayit, bulut.yedek]) defter.kat(S?.dft); }; defter.oku(); topla(); bulut.dinle(topla); g.on('puan', () => ortak.gonder(bulut, g.S));
  g.on('save', (s) => { if (g.gocuyor) return; g.sonKayit = s; yerel.yaz(s); bulut.yaz(s); });
  // diyar değişince sayfa yeniden açılır; kayıt önce hesaba ulaşsın diye kısa bir süre beklenir
  const gec = async (S, im) => { g.gocuyor = 1; if (S) { S.an = Date.now(); defter.kat(S.dft); S.dft = defter.disa(); } const s = S ? JSON.stringify(S) : ''; let tamam = S ? yerel.yaz(s) : yerel.sil(); if (S) await Promise.race([bulut.yaz(s, true), bekle(4000)]); try { sessionStorage.setItem('sontac_gec', im); tamam = tamam && sessionStorage.getItem('sontac_gec') === im; } catch { tamam = false; } if (!tamam) window.name = `sontac|${im}|${s}`; setTimeout(() => location.reload(), 60); }; g.on('goc', gec);
  const boy = () => { const w = innerWidth, h = innerHeight; if (w && h && (w !== eng.w || h !== eng.h)) eng.resize(w, h); }; addEventListener('resize', boy); addEventListener('orientationchange', () => setTimeout(boy, 250));

  // ---- döngü ----
  let son = 0, gitti = 0, gizli = document.hidden, ort = 16, say = 0, dus = 0; const kare = (dt) => { g.update(dt); hik.tick(dt); ui.tick(dt); for (const m of fener) m.visible = (g.S?.b.ocak || 0) >= 2; };
  const dongu = (t) => { requestAnimationFrame(dongu); const ham = t - son; son = t; if (gizli || !g.S) return; const dt = Math.min(.05, ham / 1000); kare(dt); eng.render();
    if (ayar.kalite === 'oto' && ham < 200) { ort += (ham - ort) * .02; if (++say > 150) { say = 0; if (ort > 27 && ++dus > 1) { dus = 0; if ((eng.scale || 1) > .8 && eng.qname !== 'dusuk') { eng.scale = (eng.scale || 1) - .15; eng.resize(); } else { const s = { yuksek: 'orta', orta: 'dusuk' }[ayar.oto]; if (s) { eng.scale = 1; ayar.oto = s; kal(); yaz(AYAR, ayar); } } } else if (ort < 24) dus = 0; } } };
  let dok = performance.now(); for (const n of ['pointerdown', 'pointermove', 'keydown']) addEventListener(n, () => { dok = performance.now(); }, true);
  // uzun süre dokunulmazsa ve oyuna geri dönülünce mola ekranı açılır; kral elsiz savaşıyorsa da oyuncu bir şey kaçırmaz
  setInterval(() => { if (ayar.mola !== false && !gizli && performance.now() - dok > 60000 && !ui.modal && ui.dokunAcik?.() && !hik.bekler) ui.mola('dokun'); }, 1500);
  document.addEventListener('visibilitychange', () => { gizli = document.hidden; ses.uyu(gizli); son = performance.now(); if (!gizli) { dok = son; if (son - gitti > 4000) ui.mola('don'); } else gitti = son; if (gizli) { ui.kolSon(); if (g.phase === 'gunduz' && g.S?.flags.ilk && !hik.ilkgun) g.save(); if (g.sonKayit && !g.gocuyor) bulut.yaz(g.sonKayit, true); } else bulut.tekrar(); });

  // iOS arka planda ekran belleğini boşaltabilir: geri dönünce kaldığı yerden aç
  $('sahne').addEventListener('webglcontextlost', () => { if (g.phase === 'gunduz' && g.S?.flags.ilk && !hik.ilkgun) g.save(); const ac = () => { if (!document.hidden) setTimeout(() => location.reload(), 400); }; ac(); document.addEventListener('visibilitychange', ac); });

  // ---- menü ve başlatma ----
  addEventListener('pointerdown', () => ses.ac(), true); // göçten sonra menü açılmaz, ses ilk dokunuşla başlar
  const devamlik = (gec0) => { const k = (gec0 && KAYITLI) || enYeni(coz(g.sonKayit), yerel.oku(), bulut.kayit, KAYITLI); return k?.v === 1 && k.flags?.ilk ? k : null; };
  ui.kayitB = { bulut, son: () => devamlik(), eski: () => eskisi(devamlik()), ac: (S) => gec(S, '1'), diyar: (n) => gec(diyarHazir(n), '1') };
  const menu = async (gec0) => { ui.hudGoster(false); ses.music('menu'); const s = gec0 === '1' && devamlik(1) ? 'devam' : gec0 === 'yeni' ? 'yeni' : await ui.menu(), k = devamlik(gec0); setTimeout(() => $('acilis')?.remove(), 700);
    if (s === 'devam') { if ((k.dunya || 1) !== NO || (k.tur || 0) !== TUR_NO) { await ui.yolaCik(k.dunya || 1); return gec(k, '1'); } ui.hudGoster(true); hik.yukle(k); } else if (NO > 1) { await ui.yolaCik(1); gec(null, 'yeni'); } else await hik.yeniOyun(true); };
  // aynı hesapla başka bir cihazda daha ileri gidilmişse
  bulut.baska = async (B) => { const ac = await ui.sor('Daha yeni bir kayıt var', `Bu oyunu başka bir yerde ${B.dunya || 1}. diyar, ${B.day}. güne getirmişsin. Hangisi sürsün?`, 'Yeni olanı aç', 'Buradaki kalsın'); if (ac) { bulut.dur = 0; gec(B, '1'); } else bulut.surdur(); };
  ui.onMenu = () => { if (g.phase === 'gunduz' && g.S.flags.ilk) g.save(); hik.dur(); menu(); };
  setInterval(() => { if (g.phase === 'gunduz' && g.S?.flags.ilk && !ui.modal && !hik.ilkgun) g.save(); }, 15000);
  g.load(NEWGAME()); g.setEnv('ayaz', 99); kare(.016); eng.r.compile?.(eng.scene, eng.cam); eng.render(); adim(99);
  window.SONTAC = { g, ui, hik, ses, eng, world, fx, kare, NEWGAME, gec }; document.title = 'Son Taç';
  requestAnimationFrame((t) => { son = t; requestAnimationFrame(dongu); });
  if (P.has('test')) { $('acilis').remove(); ui.hudGoster(true); return; }
  await menu(GEC);
}
basla().catch((e) => { console.error(e); $('yukleyazi').textContent = /webgl/i.test(e?.message || '') ? 'Bu cihazda 3B görüntü (WebGL) açılamadı. Tarayıcını güncelleyip yeniden dene.' : 'Yükleme yarıda kaldı. İnternetini kontrol edip sayfayı yenile.'; });
