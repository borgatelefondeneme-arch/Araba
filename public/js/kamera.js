// Film kamerası: tanıtım filmindeki açıların oynanabilir hali. Kural: yol ve araba her an görünür kalır.
// mod 'film' = hareketli + kısa ağır çekimler, 'sakin' = sabit takip (mide bulandırmaz). Birlikte oynarken ağır çekim yoktur.
import * as THREE from 'three';

const { clamp, lerp } = THREE.MathUtils, D2R = Math.PI / 180;
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), io = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) ** 3;
// yumuşak titreşim (rastgele sıçrama yerine)
const nz = (t, s) => Math.sin(t * 1.0 + s * 12.9) * 0.5 + Math.sin(t * 2.3 + s * 4.1) * 0.3 + Math.sin(t * 4.7 + s * 7.7) * 0.2;
// yaylı vuruş: kısa süreli itme, kendi kendine söner
class Yay { constructor(k = 90, d = 13) { this.k = k; this.d = d; this.x = 0; this.v = 0; } vur(v) { this.v += v; } adim(dt) { const n = Math.max(1, Math.ceil(dt / 0.012)); for (let i = 0; i < n; i++) { this.v += (-this.k * this.x - this.d * this.v) * dt / n; this.x += this.v * dt / n; } return this.x; } }

export class Kamera {
  constructor(race, mode = 'film') {
    this.r = race; this.film = mode !== 'sakin'; this.t = 0; this.k = 1; this.slow = null; this.cool = 0; this.first = true;
    this.N = 0; this.A = 0; this.T = 0; this.lat = 0; this.acc = 0; this.roll = 0; this.look = 0; this.pull = 0; this.side = 1; this.prevS = 0;
    this.kX = new Yay(60, 12); this.kL = new Yay(26, 9); this.bk = {}; this.yan = 0; this.bekle = null; this.kF = new Yay(); this.kR = new Yay(70, 11); this.kY = new Yay(120, 14); this.kZ = new Yay(40, 9);
    this.p = new THREE.Vector3(); this.l = new THREE.Vector3(); this.fov = 60; this.x = race.x || 0; this.lx = this.x; this.y = 0;
  }
  // ağır çekim: k = oyun hızı, s = gerçek saniye; ad ve ara = aynı olay için bekleme (iki ağır çekim arası da en az 2.4 sn: seyrek olunca değerli)
  yavas(k, s, ad = '', ara = 0) { if (!this.film || this.r.mp || (ad && (this.cool > 0 || this.bk[ad] > 0))) return; this.slow = { k, s }; if (ad) { this.bk[ad] = ara; this.cool = 2.4; } }
  hiz(dt) { // ana döngü her karede sorar: bu kare oyun ne kadar ilerlesin
    this.cool -= dt; for (const q in this.bk) this.bk[q] -= dt; let k = 1; if (this.slow) { k = this.slow.k; if ((this.slow.s -= dt) <= 0) this.slow = null; }
    const r = this.r; if (this.film && !r.mp && r.state === 'run') { // havada asılı kalma
      if (r.trick && r.trick.big && r.trick.t > 0.05 && r.trick.t < r.trick.s * 0.85) k = Math.min(k, 0.42);
      else if (this.big && r.y > 1.7 && Math.abs(r.vy) < 5) k = Math.min(k, 0.55);
    }
    this.k += (k - this.k) * Math.min(1, dt * (k < this.k ? 16 : 7)); return this.k;
  }
  yanBos(s) { const r = this.r, x = r.x + s * 2.9; if (Math.abs(x) > 6.4) return false; const dolu = (qx, z, hw, hl) => Math.abs(qx - x) < 1.9 + hw && z + hl > r.dist - 9 && z - hl < r.dist + 26; return !r.track.active.some(q => q.alive && ['obst', 'traffic', 'crates', 'ramp'].includes(q.kind) && dolu(q.x, q.z + (q.kind === 'ramp' ? (q.len || 8) / 2 : 0), q.hw || 1.2, q.kind === 'ramp' ? (q.len || 8) / 2 : q.hl || 1)) && r.rivals.every(a => !dolu(a.x, a.d, a.hw, a.hl)); } // kameranın gideceği yan boş mu
  acik(m) { const r = this.r; return !r.track.active.some(q => q.alive && ['obst', 'traffic', 'crates', 'ramp'].includes(q.kind) && q.z + (q.hl || 1) > r.dist - r.halfL && q.z < r.dist + m && Math.abs(q.x - r.x) < (q.hw || 1.3) + r.gW + 0.15); } // önü boş mu
  polisAci(por) { // önden bakışta polis, arabanın arkasında saklanmadan yanından görünsün
    const r = this.r, yk = Math.min(...r.police.filter(p => !p.fly && r.dist - p.d > 4).map(p => r.dist - p.d)), u0 = clamp(yk / 10.5, 1, 2.8), D = r.halfL + (por ? 9.5 : 7.4) * Math.max(1, this.pay * 0.9) * u0; let iyi = null; // polis uzaksa kamera geri çekilir, mercek daralır: polis küçülmez
    for (const x of [-5.6, -4.4, -3, -1.8, 0, 1.8, 3, 4.4, 5.6]) { const ca = (r.x - x) / D, yari = (r.gW + 0.15) / (D - r.halfL); let n = 0, m = ca; for (const p of r.police) { const g = r.dist - p.d; if (p.fly || g < 4 || g > yk + 9) continue; const u = D + g, pa = (p.x - x) / u, ac = Math.abs(pa - ca) - yari; if (ac > -p.hw * 0.4 / u && ac < (por ? 0.1 : 0.2) / u0) { n += 1 - Math.abs(ac) * u0 - (g - yk) * 0.01; m += (pa - ca) * 0.55; } } { const s = (por ? 0.065 : 0.2) / u0; m = clamp(m, ca - s, ca + s); } if (n > 0 && (!iyi || n > iyi.n)) iyi = { n, x, D, a: m, u: u0 }; }
    return iyi;
  }
  yereT() { const r = this.r, g = 30; return (r.vy + Math.sqrt(Math.max(0, r.vy * r.vy + 2 * g * r.y))) / g; } // yere kalan süre
  inisBos() { const r = this.r, g = 30, tt = (r.vy + Math.sqrt(Math.max(0, r.vy * r.vy + 2 * g * r.y))) / g, in0 = r.dist + r.speed * tt, z0 = in0 - r.speed * 0.45, z1 = in0 + Math.max(16, r.speed * 0.55); return !r.track.active.some(q => q.alive && ['obst', 'traffic', 'crates'].includes(q.kind) && q.z > z0 && q.z < z1 && Math.abs(q.x - r.x) < 2.3); } // inilecek yer boş mu
  sonraYap(b) { this.bekle?.f(); this.bekle = b; }
  olay(ad, v = 0) { // oyundaki anlar
    const F = this.film ? 1 : 0; if (!F) return;
    if (ad === 'nitro') { this.kZ.vur(-13); this.kF.vur(-90); this.sonraYap({ t: 0.13, f: () => { this.kZ.vur(40); this.kF.vur(290); this.kR.vur(-0.35); } }); const r = this.r; if (r.state === 'run' && r.y < 0.1 && this.t - (this.arkT ?? -99) > 12 && Math.abs(r.vx || 0) < 1 && this.acik(75) && r.rivals.every(a => Math.abs(a.d - r.dist) > 7)) { const s0 = r.x > 0.8 ? -1 : r.x < -0.8 ? 1 : (this.arkS = -(this.arkS || 1)), s = [s0, -s0].find(s => this.yanBos(s)); if (s) { this.arkT = this.t; this.ark = { t: 0, s, q: 1, b: this.acik(125) }; } } if (!this.ark && r.state === 'run' && r.y < 0.1 && this.t - (this.arkT ?? -99) > 6 && !this.kp && !this.kc) { const s = this.yanBos(1) ? 1 : this.yanBos(-1) ? -1 : 0; this.arkT = this.t; this.ark = { t: 0, s, q: 1, m: true }; } } // önce yaklaşır, sonra geriye fırlar
    else if (ad === 'hiz') { this.kZ.vur(11); this.kF.vur(120); }
    else if (ad === 'kilpayi') { this.kF.vur(120); this.kR.vur(v * 0.5); }
    else if (ad === 'yakin') { this.kF.vur(-125); this.kR.vur(v * 0.7); this.kX.vur(-v * 15); this.kY.vur(-10); this.yavas(0.36, 0.6, 'yakin', 5); if (this.slow?.k === 0.36 && this.acik(28)) this.kp = { t: 0, y: v || 1 }; } // kıl payı: tam yanından geçerken yavaşlar
    else if (ad === 'gecis') { this.kF.vur(65); this.kR.vur(v * 0.35); }
    else if (ad === 'lider') { this.kF.vur(150); this.yavas(0.5, 0.3, 'lider', 8); this.cool = Math.min(this.cool, 0.9); }
    else if (ad === 'sok') { if (v > 0) this.cool = 0; const hv = this.r.y > 0.4 || this.r.onRamp || this.r.trick || (this.G || 0) > 0.05 ? 0.25 : 1; this.kY.vur(15 * hv); this.kZ.vur(30 * hv); this.kF.vur(250 * (hv < 1 ? 0.5 : 1)); if (v > 0) { this.vinc = { t: 0, y: hv < 1 ? 0 : this.r.sokYon || 0, g: hv }; { const u = Math.min(99, ...this.r.rivals.filter(a => a.hop).map(a => a.hop.uz)); this.yavas(0.34, u > 10 && u < 90 ? 0.8 : 0.6, 'sok', 6); } } } // şok: kamera yükselip savrulan arabaya döner
    else if (ad === 'kardan') { this.kF.vur(-150); this.kL.vur(32); this.kR.vur(v * 0.3); this.yavas(0.36, 0.6, 'kardan', 6); } // kardan adam göğe uçar, kamera başını kaldırır
    else if (ad === 'carpma') { this.kF.vur(-160); this.kZ.vur(-11); this.kY.vur(-6); this.kX.v *= 0.2; this.kR.v *= 0.2; this.kX.vur(v * 6); this.kR.vur(v * 0.5); this.cool = 0; const s0 = v || 1, yer = this.r.y < 0.3, s = this.yanBos(s0) ? s0 : this.yanBos(-s0) ? -s0 : 0, ok = yer && s && this.acik(40); this.yavas(0.3, ok ? 0.6 : 0.42, 'carpma', 3); if (yer && this.slow) this.kc = { t: 0, s: ok ? s : s || s0, e: this.carpE, q: 1, m: !ok }; }
    else if (ad === 'son300') this.sonB = 1.8; // son 300 metre: vinç yükselir, yol ve bitiş görünür
    else if (ad === 'kutu') { this.kF.vur(75); this.kR.vur(v * 0.3); }
    else if (ad === 'rampa') { this.big = true; this.gR = false; this.side = this.r.x > 0.4 ? -1 : this.r.x < -0.4 ? 1 : (Math.random() < 0.5 ? -1 : 1); this.kF.vur(100); }
    else if (ad === 'inis') { this.big = false; this.kY.vur(-6); this.kF.vur(70); }
    else if (ad === 'bitis') { /* rakip olmayan taraftan çek */ { const r = this.r; let q = r.x * 1.5; for (const a of [...r.rivals, ...r.police]) if (a.d - r.dist > -40 && a.d - r.dist < 14) q += Math.sign(a.x - r.x) * 3; for (const a of r.remotes.values()) if (Math.abs(a.rd - r.dist) < 30) q += Math.sign(a.rx - r.x) * 3; this.bit = { t: 0, z: r.level.length + 11, s: q > 0 ? -1 : 1 }; } this.yavas(0.36, 0.85); this.kes = true; }
    else if (ad === 'son') { this.son = 0; const x = this.r.x, p = this.r.police[this.r.yakalayan ?? 0]; this.side = x > 0.5 ? -1 : x < -0.5 ? 1 : p && p.x > x ? -1 : 1; } /* kamera hep yolun ortasından bakar: korkuluk ve direk araya girmez, polisler dış yanda durur */
  }
  // arkaya bakan çekimde dünyanın arkası da kurulmalı
  get geri() { const r = this.r; return this.film && (!!this.bit || !!this.pf || (!this.pfB && r.mode === 'police' && r.state === 'run' && (r.policeGap ?? 99) < 38) || r.level.length - r.dist < 150 || ((r.state === 'countdown' || r.state === 'wait') && r.cd > 1.4)); }
  get sinema() { const r = this.r; return this.film && (!!this.bit || (this.son !== undefined && r.state === 'crashed') || r.state === 'wait' || (r.state === 'countdown' && r.cd > 0.5)); } // düğmeler gizlenir, siyah bantlar iner

  takip(sp, por) { // sürüş kamerası (arabaya göre: x sağ, y yukarı, z geri)
    const r = this.r, h = clamp(r.car.userData.height || 1.4, 1.2, 2.9), N = this.N, A = this.A, F = this.film;
    if (!F) { const o = this.ort || 0; return { p: [r.x * lerp(0.75, 1, o), (por ? 4.4 : 3.5) + Math.max(0, h - 1.7) + r.y * 0.6, (por ? 8.8 : 7.6) + 1.4 * o], l: [r.x * lerp(0.85, 1, o), 1 + r.y * 0.5, -9], fov: (por ? 74 : 60) + sp * 5 + N * 6 }; } // kazadan sonra araba yavaşça ortaya alınır
    const L = r.halfL || 2, boy = clamp((L - 2.2) * 1.2, 0, 2.4) + clamp(((r.car.userData.height || 1.4) - 1.75) * 1.1, 0, 1.6); // uzun ve yüksek araçta kamera geri çekilir
    const back = boy + (por ? 7.9 - 0.7 * sp : 6.7 - 0.7 * sp) - 0.9 * N + clamp(this.acc * 0.045, -0.7, 1), up = boy * 0.32 + h + (por ? 2.15 : 1.35) + clamp(h - 2.3, 0, 0.6) * 0.6 - (por ? 0.6 : 0.42) * sp - (por ? 0.75 : 0.5) * N; // yere yakın: hızlandıkça ve nitroda daha da alçalır
    const kan = r.kanatY ? (r.kanatY + 0.14) * (24 + back) / (24 + L * 0.8) : 0, lowUp = Math.max(0.75, 0.85 + r.y * 0.42), k = A * (por ? 0.7 : 0.85); // kan: kanadın üstünden yol görünsün
    return { p: [lerp(this.x + this.kay, r.x + this.side * (por ? 1.1 : 3.3), k), lerp(Math.max(kan, up - Math.abs(this.yan) * (por ? 0.15 : 0.32)) + r.y * 0.6, lowUp, k), back - (por ? 0.3 : 0.8) * k - Math.abs(this.yan) * 0.4], l: [lerp(this.lx, r.x, k) + this.look + this.yan * 0.5, lerp((por ? 1.25 : 1.0) + r.y * 0.5, r.y * 0.8 + 0.8, k), lerp(-10, por ? -1.5 : -2.8, k)], fov: (por ? 74 + 6 * sp + 9 * N : 60 + 9 * sp + 13 * N) - 5 * this.T };
  }
  // kadraj payı: büyük araçta ve dar ekranda (tablet) kamera geri durur
  get pay() { const r = this.r, h = r.car.userData.height || 1.4, L = r.halfL || 2; return Math.max(1, L / 2.2, h / 1.75) * (r.engine.aspect < 1 ? 1 : clamp(1.9 / r.engine.aspect, 1, 1.35)); }
  giris(cd, por) { // geri sayım: tekerlek -> önden kahraman kare -> yandan süpürerek arkaya
    const r = this.r, h = clamp(r.car.userData.height || 1.4, 1.2, 3.2), L = r.halfL || 2, W = r.halfW || 0.95, g = this.pay;
    if (cd > 2.3 && r.state === 'countdown') { const k = out(seg(cd, 3.2, 2.3)), T = r.onTeker, m = T.r / 0.34, B = r.world.theme;
      if (B === 'snow') return { p: [r.x - 4 * g, lerp(6.4, 1.7, k) + (h - 1.4) * 0.6, (por ? 7.4 : 5.2) * g], l: [r.x, h * 0.55, -1], fov: por ? 62 : 48 }; // karlı dağ: yukarıdan inen vinç
      const Y = r.world.sunDir?.x < 0 ? -1 : 1; /* güneşli yan */ if (B === 'desert') return por ? { p: [r.x + Y * (W + 1.05 * m), T.r * 1.05, T.z + (2.9 - 1.1 * k) * m], l: [r.x + Y * W * 0.7, T.r * 1.5, T.z - 1.5], fov: 60 } : { p: [r.x + Y * (W + 0.95 * m), T.r * 1.05, T.z + (2.8 - 1.3 * k) * m], l: [r.x + Y * (W - 0.55 * m), T.r * 1.35, T.z - 6], fov: 44 }; // çöl: ön tekerleğin yanından yola
      if (B === 'city') return { p: [r.x + W + (por ? 2.6 : 1.7) * g, h * 0.6, lerp(L + 1.7, -L * 0.1, k)], l: [r.x + W * 0.35, h * 0.5, lerp(L * 0.75, -L * 0.8, k)], fov: por ? 60 : 48 }; /* gece: stoptan ön kapıya kayan çekim */
      return { p: [r.x + Y * (W + (1.6 - 0.42 * k) * m), T.r * 1.05, T.z - (1.1 - 0.45 * k) * m], l: [r.x + Y * W * 0.8, T.r * 1.12, T.z + 0.12 * m], fov: por ? 46 : 35 }; } // ön tekerlek: jant ekranı doldurur
    if (cd > 1.5 && r.state === 'countdown' && r.mode === 'race' && !r.mp && r.level.n % 2 === 0 && r.rivals.length > 1) { const a = r.rivals.reduce((p, q) => q.d > p.d ? q : p), k = io(seg(cd, 2.3, 1.5)), z = -(a.d - r.dist) - a.hl; this.dizi = true; const u = por ? 26 : 25; if (this.diz === undefined) { let en = -9; const zc = a.d + a.hl + u - 1; for (const x of [-5.2, -4.4, -3.6, -2.8, -2, -1.2, 1.2, 2, 2.8, 3.6, 4.4, 5.2]) { const D = zc - r.dist, p = (r.x - x) / D; let n = 9; for (const q of r.rivals) { const w = zc - q.d; n = Math.min(n, Math.abs((q.x - x) / w - p) * D - (q.car.userData.govW || q.hw || 0.9) * D / w); } if (n > en + 0.05) { en = n; this.diz = x; } } } const s = this.diz; return { p: [s * (1.12 - 0.12 * k), 4.1 - 0.7 * k, z - u + 2 * k], l: [a.x * (por ? 0.12 : 0.32), 0.85, z + 5], fov: por ? 35 : 12.5 }; } // rakip sırası önden
    if (cd > 1.5) { // kovalamacada polisler arkada, çakarlar yanıyor
      const pol = r.police.length > 0, k = io(seg(cd, r.state === 'wait' ? 3.6 : 2.3, 1.5)), w = r.state === 'wait' ? Math.sin(this.t * 0.5) : lerp(-1, 0.75, k), yuk = pol ? 0.25 + Math.max(0, h - 1.6) * 0.5 : 0.15 * k;
      return { p: [r.x + (pol ? 0.7 - 1.4 * k : w * 1.5), 0.5 + h * 0.12 + yuk, -L - ((por ? 5.4 : 3.7) + (pol ? 0.7 : 0)) * g + 0.5 * k * (pol ? -1 : 1)], l: [r.x + (pol ? 0 : w * -0.25), h * (por ? 0.72 : 0.62), 0], fov: por ? 56 : 46 };
    }
    const c = this.takip(0, por), k = io(seg(cd, 1.5, 0.3)), a = lerp(-80, 0, k) * D2R, R = lerp(por ? Math.max(7.6 * g, (r.tL + 0.45) * 3.3) : 5.6 * g, c.p[2], k);
    this.kalkis = 0.75; const s = { p: [lerp(r.x, c.p[0], k) + Math.sin(a) * R, lerp(0.8, c.p[1], k ** 1.4), Math.cos(a) * R], l: [lerp(r.x, c.l[0], k), lerp(h * 0.55, c.l[1], k), lerp(por ? 0 : -1.2, c.l[2], por ? k ** 4 : k * k)], fov: lerp(por ? 66 : 54, c.fov, k) }; return this.vincle(s, io(seg(cd, 1.15, 0.2)), por);
  }
  vincle(c, q, por) { const r = this.r, P = [r.x * 0.5, por ? 8.4 : 6.8, por ? 11 : 10.2], L = [r.x * 0.5, 0.4, por ? -7 : -8]; for (let i = 0; i < 3; i++) { c.p[i] = lerp(c.p[i], P[i], q); c.l[i] = lerp(c.l[i], L[i], q); } return c; }
  bitis(dt, por) { // bitiş: kamera çizginin ilerisinde yerde bekler, araba üstüne gelir, sonra önünde döner; birinciye yaklaşır
    const r = this.r, b = this.bit, h = clamp(r.car.userData.height || 1.4, 1.2, 3.2), g = this.pay; b.t += dt; const q = r.place === 1 || r.mode === 'police' ? io(seg(b.t, 0.7, 2)) : 0, near = (por ? 9.6 : 5.6) * g * (1 - (por ? 0.08 : 0.09) * q), z = Math.max(b.z + (g - 1) * 6 - r.dist, near), k = io(seg(z, near + 6, near)), a = (por ? 12 + 18 * k + Math.min(10, Math.max(0, b.t - 1) * 5) : 18 + 26 * k + Math.min(20, Math.max(0, b.t - 1) * 8)) * D2R * b.s;
    const f = r.foto?.a, w = f && Math.abs(f.d - r.dist) < 14 ? 1 - io(seg(b.t, 0.75, 1.5)) : 0, fx = w ? f.x - r.x : 0, ox = w ? (Math.abs(fx) < 2.4 && f.d > r.dist ? -(Math.sign(fx) || b.s) * 2.6 : clamp(fx, -5, 5) * 0.5) * w : 0, z2 = z + w * (por ? 4 : 2.3); // foto finiş: önce iki araba birden
    if (w) return { p: [r.x + ox + Math.sin(a * (1 - 0.75 * w)) * z2, 0.75 + (0.75 - 0.35 * q) * k + h * 0.1, -Math.cos(a * (1 - 0.75 * w)) * z2 - w * clamp(f.d - r.dist, 0, 10)], l: [r.x + (Math.abs(fx) < 2.4 && f.d > r.dist ? 0 : ox), h * 0.55 + (por ? 0.25 : 0.4), 0], fov: (por ? 60 : 47) + 3 * w - 3 * q };
    return { p: [r.x + Math.sin(a) * z, 0.55 + (0.75 - 0.35 * q) * k + h * 0.1, -Math.cos(a) * z], l: [r.x, h * 0.55 + (por ? 0.5 : (f ? 0.4 : 0.25) - 0.17 * q) + Math.max(0, h - 1.9) * 0.3, 0], fov: (por ? 60 : 47) - 3 * q };
  }
  sonra(dt, por) { // kaza / yakalanma: arabanın çevresinde yavaş dönüş
    const c = this.takip(0, por), r = this.r; this.son += dt; const k = io(seg(this.son, 0, 1.8)), pol = por && r.police.length > 0 && r.caught, a = (pol ? 30 : 62) * D2R * k * this.side, yk = io(seg(this.son, 0.7, 2.3)), R = lerp(c.p[2], (por ? (pol ? 12.8 : 11) : 7.2) * clamp(this.pay, 1, 1.35), k) * (1 - (pol ? 0 : por ? 0.12 : r.police.length ? 0.2 : 0.36) * yk);
    return { p: [r.x + Math.sin(a) * R, lerp(c.p[1], pol ? 2.2 : 1.2, k) - (pol ? 0 : 0.5 * yk), Math.cos(a) * R], l: [lerp(c.l[0], r.x + (pol ? this.side * 0.5 : 0), io(seg(this.son, 0, por ? 0.22 : 0.9))), lerp(c.l[1], 0.7, k), lerp(c.l[2], pol ? -3 : 0, k)], fov: lerp(c.fov, por ? 71 - 9 * yk : 50, k) };
  }

  // yol boşken ve oyuncu şerit değiştirmezken kamera yana kayıp alçalır; ilk engelde ya da harekette hemen toparlar
  suzul(dt, r) {
    let bos = r.state === 'run' && !r.trick && r.y < 0.1 && Math.abs(r.vx || 0) < 1.2 && r.police.every(p => Math.abs(r.dist - p.d) > 9) && r.rivals.every(a => Math.abs(a.d - r.dist) > 9);
    if (bos) for (const q of r.track.active) if ((q.kind === 'obst' || q.kind === 'traffic' || q.kind === 'crates' || q.kind === 'ramp' || q.kind === 'finish') && q.alive && q.z > r.dist - 2 && q.z - r.dist < 34 + r.speed * 0.45) { bos = false; break; }
    this.bosT = bos ? (this.bosT || 0) + dt : 0; if (!((this.sz || 0) > 0.03) && this.bosT < 1.6 && this.bosT > 1.4) { if (!this.szS) { this.szS = true; this.szN = -(this.szN || -1); } this.szY = r.x > 1 ? -1 : r.x < -1 ? 1 : this.szN; } else if (!bos) this.szS = false;
    const h = this.bosT > 1.6 ? 1 : 0; this.sz = (this.sz || 0) + (h - (this.sz || 0)) * (1 - Math.exp(-(h ? 1.3 : 6) * dt));
  }
  // dik ekranda yan çekim açısı: geniş arabada daralır, araba da öndeki yol da kadraja sığar
  yanAci(a, R) { const r = this.r; return Math.min(a, Math.asin(clamp((Math.tan(28 * D2R) * (R * Math.cos(a) - r.tL) - r.tW - 0.1) / R, 0.03, 1))); }
  // çekim kamerası korkuluğun dışına çıkmaz; yaklaşmak zorunda kalırsa görüş açısı açılır
  kisit(c) {
    const lim = this.r.world.rails.length ? 6.1 : 7.3; if (Math.abs(c.p[0]) <= lim) return c; const z = c.p[2] - c.l[2], d0 = Math.hypot(c.p[0] - c.l[0], z); c.p[0] = clamp(c.p[0], -lim, lim);
    const d1 = Math.max(1, Math.hypot(c.p[0] - c.l[0], z)); c.fov = Math.min(82, 2 * Math.atan(Math.tan(c.fov * D2R / 2) * d0 / d1) / D2R); return c;
  }
  guncelle(dt, vx) { // dt: gerçek süre (ağır çekimde kamera akmaya devam eder)
    const r = this.r, cam = r.camera, por = r.engine.aspect < 1, F = this.film, e = (k) => 1 - Math.exp(-k * dt); this.t += dt;
    const sp = clamp((r.speed - 12) / 34, 0, 1), acc = dt > 0 ? (r.speed - this.prevS) / Math.max(dt, 1e-3) : 0; this.prevS = r.speed;
    this.N += ((r.nitroT > 0 ? 1 : r.boostT > 0 ? 0.45 : 0) - this.N) * e(3.2); { const h = r.y > 0.4 && !(r.vy < 0 && this.yereT() < 0.45) && this.big && r.state === 'run' ? 1 : 0, g = this.Ah || 0; this.Ah = h > g ? Math.min(h, g + dt / 0.62) : Math.max(h, g - dt / 0.85); this.A = io(this.Ah); } // ani savrulma olmasın: açı eşit hızda gider gelir
     this.T += ((r.trick ? 1 : 0) - this.T) * e(8);
    this.lat += (clamp(vx, -10, 10) - this.lat) * e(7); this.acc += (clamp(acc, -40, 40) - this.acc) * e(3);
    this.x += (r.x * (por ? 0.86 : 0.76) - this.x) * e(9); this.lx += (r.x * (por ? 0.93 : 0.87) - this.lx) * e(11);
    this.inT = r.y > 0.6 ? 0.7 : Math.max(0, (this.inT || 0) - dt); { const h = F && r.kanatY && this.inT > 0 && r.y < 1.2 && r.vy <= 0 && r.state === 'run' && !this.acik(50) ? 0.5 : 0; this.kalk = (this.kalk || 0) + (h - (this.kalk || 0)) * e(h ? 12 : 4); }
    // yakındaki araca doğru eğilme (düello ve kıl payı) + boş yolda yavaş süzülme
    let yn = 0, ym = 1e9; if (F && r.state === 'run') { const bak = (x, d) => { const dz = d - r.dist, dx = x - r.x, m = Math.abs(dz) + Math.abs(dx); if (dz > -5.5 && dz < 9 && Math.abs(dx) < 4.2 && Math.abs(dx) > 1.2 && m < ym) { ym = m; yn = Math.sign(dx) * clamp((9 - dz) / 5, 0, 1); } }; for (const a of r.rivals) bak(a.x, a.d); for (const q of r.track.active) if (q.kind === 'traffic' && q.alive) bak(q.x, q.z); for (const q of r.remotes.values()) if (q.has) bak(q.rx, q.rd); }
    this.yan += (yn - this.yan) * e(3.4); this.kay = F ? -this.yan * (por ? 0.45 : 0.95) + (r.state === 'run' ? Math.sin(this.t * 0.55) * 0.3 * (1 - Math.abs(this.yan)) * (por ? 0.5 : 1) : 0) : 0;
    if (F) this.suzul(dt, r); this.ort = (this.ort || 0) + ((r.state === 'crashed' ? 1 : 0) - (this.ort || 0)) * e(2.2);
    if (this.bekle && (this.bekle.t -= dt) <= 0) { const f = this.bekle.f; this.bekle = null; f(); }
    let look = this.lat * 0.09; const cop = r.police.find(p => p.pass && Math.abs(r.dist - p.d) < 14); if (cop) look += Math.sign(cop.x - r.x) * 0.9; this.look += ((F ? look : 0) - this.look) * e(5);
    const intro = r.state === 'countdown' || r.state === 'wait'; let c; this.dizi = false;
    if (intro && F) { c = this.giris(r.state === 'wait' ? 3 : r.cd, por); for (const q of [2.3, 1.5]) if (this.pc !== undefined && this.pc > q && r.cd <= q) this.kes = true; this.pc = r.state === 'wait' ? 3 : r.cd; }
    else if (this.bit) c = this.bitis(dt, por); else if (this.son !== undefined && F) c = this.sonra(dt, por); else { c = this.takip(sp, por); if (this.kalk > 0.01) c.p[1] += this.kalk; }
    if (F && this.sz > 0.002 && !intro && !this.bit && this.son === undefined) { const s = this.sz * (1 - this.A), y = (this.szY || 1) * (por ? 0.55 : 1) * s; c.p[0] += y * 1.75; c.p[1] = Math.max(r.kanatY ? c.p[1] : 1.25, c.p[1] - 0.4 * s); c.l[0] -= y * 0.35; c = this.kisit(c); }
    // büyük takla: önü boşsa kamera yere inip arabaya göğe karşı bakar, inişten önce geri döner
    if (F && r.state === 'run' && r.trick?.big) { if (this.gT !== r.trick) { this.gT = r.trick; this.gOk = this.inisBos(); } }
    if (F && r.state === 'run' && this.big && !this.gR && !r.trick && r.y > 0.5 && r.vy > 0) { this.gR = true; this.gOk = this.inisBos(); }
    const alt = F && r.state === 'run' && (r.trick?.big || (this.big && this.gR)) && this.gOk && r.y > 1 && !(r.vy < 0 && this.yereT() < 0.55); { const h = alt ? (r.trick ? 1 : 0.62) : 0, g = this.G || 0; this.G = h > g ? Math.min(h, g + dt / 0.8) : Math.max(h, g - dt / 0.95); } if (this.G > 0.01 && !intro && !this.bit && this.son === undefined) { const q = io(this.G), P = [r.x + this.side * (por ? 1.15 : 3.8), Math.max(0.7, r.y * 0.3), (por ? 7 : 4.8) * Math.max(1, this.pay * 0.92)], L = [r.x - this.side * (por ? 0.1 : 0.4), r.y + 0.7, por ? -2.6 : -1.6]; for (let i = 0; i < 3; i++) { c.p[i] = lerp(c.p[i], P[i], q); c.l[i] = lerp(c.l[i], L[i], q); } c.fov = lerp(c.fov, por ? 72 : 60, q); c = this.kisit(c); }
    if ((this.kp || this.ark) && (intro || this.bit || this.son !== undefined || r.state !== 'run')) this.kp = this.ark = null;
    if ((this.kc || this.yuk) && (intro || this.bit || this.son !== undefined || r.state !== 'run')) this.kc = this.yuk = null;
    if (this.kc) { const v = this.kc; v.t += dt; if (v.t > 0.12) { v.tx ??= r.tx; if (Math.abs(r.tx - v.tx) > 0.7) v.kes = true; } if (v.kes) v.q = Math.max(0, v.q - dt / 0.3); const q = io(seg(v.t, 0.02, 0.56)) * (1 - io(seg(v.t, 0.76, 1.45))) * v.q, o = v.e?.obj?.position; if (v.t > 1.45 || v.q <= 0) this.kc = null; else { const R = (por ? 7.7 * (1 + Math.max(0, r.tW - 1) * 0.45) : 5.4) * Math.max(1, this.pay * 0.95), a0 = (v.m ? 11 : por ? 20 : 29) * D2R, a = (por ? this.yanAci(a0, R) : a0) * v.s, P = [r.x + Math.sin(a) * R, por ? 1.6 : 1, Math.cos(a) * R], L = [lerp(r.x, o ? clamp(o.x, -7, 7) : r.x, por ? 0.2 : 0.35), 0.9 + (o ? clamp(o.y, 0, 5) * 0.35 : 0), -3]; for (let i = 0; i < 3; i++) { c.p[i] = lerp(c.p[i], P[i], q); c.l[i] = lerp(c.l[i], L[i], q); } c.fov = lerp(c.fov, por ? 74 : 62, q); c = this.kisit(c); } } // çarpma: yandan, uçan araca bakar
    if (this.sonB > 0 && F) { this.sonB -= dt; if (r.state === 'run' && r.y < 0.1 && !this.ark && !this.kp && !this.kc && !r.trick && this.acik(45)) { this.yuk = { t: 0 }; this.sonB = 0; } } // havadaysa inene kadar bekler
    if (this.yuk) { const v = this.yuk; v.t += dt; if (Math.abs(r.vx || 0) > 3 || r.y > 0.3) v.kes = true; v.q = Math.max(0, (v.q ?? 1) - (v.kes ? dt / 0.35 : 0)); const q = io(seg(v.t, 0, 0.6)) * (1 - io(seg(v.t, 1.05, 1.75))) * v.q; if (v.t > 1.75 || v.q <= 0) this.yuk = null; else { const P = [r.x * 0.6, por ? 7.6 : 6.4, por ? 11.5 : 10.2], L = [r.x * 0.75, 0.6, -9]; for (let i = 0; i < 3; i++) { c.p[i] = lerp(c.p[i], P[i], q); c.l[i] = lerp(c.l[i], L[i], q); } } }
    if (this.kp) { const v = this.kp; v.t += dt; const q = io(seg(v.t, 0, 0.3)) * (1 - io(seg(v.t, 0.62, 1.05))); if (v.t > 1.05) this.kp = null; else { const P = [r.x + v.y * (r.gW + (por ? 0.1 : 0.28)), por ? 1.2 : 0.9, (por ? 8.9 : 4.6) * Math.max(1, this.pay * 0.9)], L = [r.x + v.y * (por ? 0.4 : 0.75), 0.9, -5]; for (let i = 0; i < 3; i++) { c.p[i] = lerp(c.p[i], P[i], q); c.l[i] = lerp(c.l[i], L[i], q); } c.fov = lerp(c.fov, por ? 66 : 56, q); c = this.kisit(c); } } // kıl payı: alçak kamera iki aracın arasından bakar
    this.duzT = Math.abs(r.vx || 0) < 0.8 ? (this.duzT || 0) + dt : 0;
    if (F && !r.mp && !this.pfB && this.duzT > 0.5 && r.mode === 'police' && r.state === 'run' && r.runT > 5 && !(r.invT > 0) && r.y < 0.05 && !r.trick && !(r.nitroT > 0) && Math.abs(r.vx || 0) < 0.8) { const p = r.police.find(p => { const g = r.dist - p.d; return !p.fly && !(p.sersem > 0) && g > r.halfL + 4 && g < (r.runT > 9 ? 22 : 17) && (r.runT > 20 || Math.abs(p.x - r.x) > 2); }), yer = p && r.police.every(q => q.fly || Math.abs(r.dist - q.d) > r.halfL + 3) && this.acik(60) && !r.track.active.some(q => q.block && q.alive && q.z > r.dist - 6 && q.z < r.dist + 74) && this.polisAci(por); if (yer) { this.pfB = true; this.pf = { t: 0, ...yer }; r.gizle(); r.popText('POLİS PEŞİNDE!', 'kizil'); { const p = document.getElementById('pop'); p.classList.add('dev'); r.sigdir(p); } this.kes = true; this.slow = { k: 0.35, s: 0.75 }; } }
    if (this.pf) { const v = this.pf; v.t += dt; if (v.t > 0.8 || (v.t > 0.42 && Math.abs(r.vx || 0) > 1.4) || r.state !== 'run') { this.pf = null; this.kes = true; } else { c = { p: [v.x, 0.85, -v.D + 0.4 * v.t], l: [v.x + v.a * (v.D + 5), 1, 5], fov: 2 * Math.atan(Math.tan((por ? 27 : 17.5) * D2R) / v.u) / D2R }; } } // POLİS PEŞİNDE: bir kez önden bakış
    if (this.ark) { const v = this.ark; v.t += dt; if (Math.abs(r.vx || 0) > 1.6) v.kes = true; if (v.kes) v.q = Math.max(0, v.q - dt / 0.32); if (!v.kes && v.t > 0.25 && v.s && !this.yanBos(v.s)) v.kes = true; /* araya araç ya da kutu girecekse erken döner */ const T = v.m ? [0.05, 0.6, 0.75, 1.4] : v.b ? [0.08, 1.12, 1.3, 2.35] : [0.08, 0.82, 0.94, 1.7], q = io(seg(v.t, T[0], T[1])) * (1 - io(seg(v.t, T[2], T[3]))) * v.q; if (v.t > T[3] || v.q <= 0) this.ark = null; else { const R = (por ? (v.m ? 7.2 : 8.3) * (1 + Math.max(0, r.tW - 1) * 0.45) : v.b ? 5 : v.m ? 5 : 5.3) * Math.max(1, this.pay * 0.95), a0 = (v.m ? (por ? 7 : 11) : v.b ? (por ? 24 : 44) : por ? 17 : 28) * D2R, a = (por ? this.yanAci(a0, R) : a0) * v.s, P = [r.x + Math.sin(a) * R, Math.max(v.m && r.kanatY ? r.kanatY + 0.1 : 0, lerp(por ? 1.5 : v.b ? 0.8 : v.m ? 1.25 : 1, (r.car.userData.height || 1.4) * (v.m ? 1.35 : 1.05), io(seg(r.car.userData.height || 1.4, 1.75, 2.5)))), Math.cos(a) * R], L = [r.x + v.s * 0.15, 0.85, v.m ? -5 : por ? -0.9 : 0]; for (let i = 0; i < 3; i++) { c.p[i] = lerp(c.p[i], P[i], q); c.l[i] = lerp(c.l[i], L[i], q); } c.fov = lerp(c.fov, por ? 72 : 60, q); c = this.kisit(c); } } // nitro: yandan alevli yay, direksiyona dokununca hemen döner
    let vr = 0; if (this.vinc) { const v = this.vinc; v.t += dt; if (r.y > 0.4 || this.Ah > 0) v.sn = Math.min(1, (v.sn || 0) + dt / 0.35); const q = io(seg(v.t, 0, 0.24)) * (1 - io(seg(v.t, 0.72, 1.1))) * (v.g ?? 1) * (1 - 0.75 * io(v.sn || 0)); if (v.t > 1.1 || intro || this.bit || this.son !== undefined) this.vinc = null; else { v.uz ??= Math.min(99, ...r.rivals.filter(a => a.hop).map(a => a.hop.uz)); const uzak = v.uz > 10 && v.uz < 90; if (uzak) { c.fov -= 23 * q; c.l[1] -= 0.4 * q; } c.p[1] += (uzak ? 0.5 : 1.6) * q; c.p[2] += (uzak ? 1.3 : 1.5) * q; c.l[0] += v.y * (por ? 1.1 : 2) * q; c.l[1] += 0.5 * q; vr = -v.y * 4.5 * D2R * q; } }
    if (this.kalkis > 0 && !intro) { this.kalkis -= dt; const q = io(clamp(this.kalkis / 0.75, 0, 1)); if (q > 0) this.vincle(c, q, por); } // BAŞLA: yüksekten yarış yerine iner
    if (this.bit || ((intro || this.son !== undefined) && F)) c = this.kisit(c);
    // vuruşlar + yol titreşimi
    const kf = this.kF.adim(dt), kr = this.kR.adim(dt), ky = this.kY.adim(dt), kz = this.kZ.adim(dt), kx = this.kX.adim(dt), kl = this.kL.adim(dt), sh = Math.max(0, r.shake), q = this.t * 21, am = (F ? sh * sh * 0.75 + sh * 0.17 : sh * 0.12), rum = F && r.state === 'run' && r.y < 0.05 ? 0.006 * sp + 0.02 * this.N : 0, n = am + rum; r.shake = Math.max(0, r.shake - dt);
    if (por && (((r.state === 'run' || r.state === 'crashed') && !intro) || (intro && r.state === 'countdown' && r.cd < 1.5)) && !this.bit && !this.pf) { // dik ekran: araba çekimlerde kenardan taşmaz; bakış yumuşak döner, hızlı şerit değişiminde sıçramaz
      const tk = r.trick || r.savr?.takla ? 1 : clamp(this.T || 0, 0, 1), W = lerp(r.tW + 0.08, Math.hypot(r.tW, r.tH * 0.55), tk), X = c.p[0] + kx, Z = c.p[2] + kz * 0.8, L = r.tL, yw = r.car.rotation.y, cy = Math.cos(yw), sy = Math.sin(yw), A = [[-W, L], [W, L], [-W, -L], [W, -L]].map(([x, z]) => Math.atan((r.x + x * cy + z * sy - X) / Math.max(1.5, Z + x * sy - z * cy))), cek = r.trick || this.ark || this.kc || this.kp || this.Ah > 0.02 || this.T > 0.05 || r.state !== 'run', git = (a, h, v) => a + clamp((h - a) * (1 - Math.exp(-8 * dt)), -v * dt, v * dt), ge = (Math.max(...A) - Math.min(...A)) / 2 / 0.95, f0 = clamp(c.fov + kf, 35, 98); this.kf2 = git(this.kf2 || 0, cek ? clamp(2 * Math.atan(Math.tan(Math.min(ge, 0.6)) / r.engine.aspect) / D2R - f0, 0, 14) : 0, 40); c.fov += this.kf2;
      const hf = Math.atan(Math.tan(clamp(f0 + this.kf2, 35, 98) * D2R / 2) * r.engine.aspect) * 0.95, lo = Math.max(...A) - hf, hi = Math.min(...A) + hf, dz = Math.max(1, Z - c.l[2]), ax = Math.atan((c.l[0] - X) / dz);
      const yol = Math.atan((r.x - X) / (Z + 30)), n0 = lo < hi ? clamp(ax, lo, hi) : (lo + hi) / 2, n = r.state === 'run' ? clamp(n0, yol - hf * 0.9, yol + hf * 0.9) : n0; this.kd = git(this.kd || 0, ax < lo || ax > hi ? n - ax : 0, (cek ? 50 : 18) * D2R); if (Math.abs(this.kd) > 1e-4) c.l[0] = X + Math.tan(clamp(ax + this.kd, -1.2, 1.2)) * dz; // öndeki yol hep kadrajda kalır
    } else this.kd = this.kf2 = 0;
    const cine = intro || !!this.bit; cam.position.set(c.p[0] + (cine ? 0 : kx) + nz(q, 1) * n, Math.max(0.42, c.p[1] + (cine ? 0 : ky) + nz(q * 1.13, 2) * n), -r.dist + c.p[2] + (cine ? 0 : kz * 0.8));
    this.l.set(c.l[0] + nz(q * 0.9, 3) * n * 0.7, c.l[1] + kl + nz(q, 4) * n * 0.7, -r.dist + c.l[2]);
    const fov = c.fov + (cine ? 0 : kf); if (this.kes || this.first) { this.fov = fov; if (r.engine.post) r.engine.post.has = false; this.kes = this.first = false; } else this.fov += (fov - this.fov) * e(cine ? 14 : 9);
    cam.fov = clamp(this.fov, intro ? 9 : this.pf ? 14 : 35, por ? 98 : 92); cam.aspect = r.engine.aspect; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(this.l);
    const roll = F && !cine ? clamp(-this.lat * 0.42, -4.2, 4.2) + (r.trick ? r.trick.dir * -5 * Math.sin(Math.min(1, r.trick.t / r.trick.s) * Math.PI) : 0) : 0; this.roll += (roll - this.roll) * e(9); const z = (this.roll * D2R) + (kr + vr) * (cine ? 0 : 1); if (z) cam.rotateZ(z);
  }
}
