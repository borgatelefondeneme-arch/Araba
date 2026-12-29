// Ses: önceden sentezlenmiş kısa efektler ve kesintisiz dönen müzikler
const FX = ['ok', 'isabet', 'kemik', 'balta', 'kazma', 'devril', 'altin', 'koy', 'insa', 'seviye', 'bahar', 'can', 'boynuz', 'zafer', 'yenilgi', 'patlama', 'deprem', 'buz', 'buyu', 'kilic', 'hasar', 'dus', 'yikil', 'ates', 'sandik', 'adim', 'mancinik', 'dugme', 'kart', 'gulme', 'kus'];
const DONGU = { gun: 27.6923, gece: 30.4762, menu: 29.0909, ruzgar: 8.4, ocak: 5.7 }; // döngü boyu (sn); dosyaların iki ucunda 0,2 sn pay var
const KAZANC = { ok: .5, isabet: .55, kemik: .6, balta: .7, kazma: .5, altin: .5, koy: .5, adim: .5, bahar: .9, can: .8, boynuz: .75, zafer: .8, hasar: .8, gun: .5, gece: .55, menu: .6, ruzgar: .32, ocak: .3, kus: .3, dugme: .5, kart: .6 };
const ARA = { ok: .05, isabet: .06, kemik: .06, kilic: .07, altin: .05, koy: .05, balta: .08, buyu: .12, deprem: .12, patlama: .1, hasar: .12, ates: .15, buz: .1 };

export class Ses {
  constructor() { this.ham = {}; this.buf = {}; this.son = {}; this.amb = {}; this.vol = { muzik: .7, efekt: .9 }; this.istek = null; }
  async load(step) {
    await Promise.all([...FX, ...Object.keys(DONGU)].map(async n => { try { const r = await fetch(`sfx/${n}.mp3`); if (r.ok) this.ham[n] = await r.arrayBuffer(); } catch { /* sessiz devam */ } step?.(); }));
  }
  ac() { // ilk dokunuşta çağrılır (telefonlar sesi dokunmadan başlatmaz)
    if (!this.c) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C({ latencyHint: 'interactive' }), k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.release.value = .18; k.connect(c.destination);
      this.gE = c.createGain(); this.gM = c.createGain(); this.gE.connect(k); this.gM.connect(k); this.ayar();
      for (const n in this.ham) c.decodeAudioData(this.ham[n], b => { this.buf[n] = b; delete this.ham[n]; if (n === this.istek) this.music(n, true); if (this.amb[n]?.v) this.ambient(n, this.amb[n].v); }, () => { });
    }
    if (this.c.state !== 'running') this.c.resume?.().catch(() => { });
  }
  kis(on) { if (!this.c) return; const t = this.c.currentTime; this.gM.gain.setTargetAtTime(this.vol.muzik ** 1.5 * (on ? .35 : 1), t, .25); for (const n in this.amb) this.amb[n].o?.g.gain.setTargetAtTime(on ? 0 : this.amb[n].v * KAZANC[n], t, .2); }
  uyu(on) { if (!this.c) return; on ? this.c.suspend?.().catch(() => { }) : this.c.resume?.().catch(() => { }); }
  ayar(v) { if (v) Object.assign(this.vol, v); if (this.c) { this.gE.gain.value = this.vol.efekt ** 1.5; this.gM.gain.value = this.vol.muzik ** 1.5; } }
  play(n, vol = 1, hiz) {
    const b = this.buf[n], c = this.c; if (!b || c.state !== 'running' || this.vol.efekt <= 0) return; const t = c.currentTime; if (t - (this.son[n] ?? -9) < (ARA[n] || .02)) return; this.son[n] = t;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = hiz || (b.duration < 1.1 ? .93 + Math.random() * .14 : 1); g.gain.value = vol * (KAZANC[n] ?? .7); s.connect(g).connect(this.gE); s.start();
    if (n === 'zafer' || n === 'yenilgi' || n === 'bahar') { const m = this.gM.gain, v = this.vol.muzik ** 1.5; m.cancelScheduledValues(t); m.setTargetAtTime(v * .35, t, .1); m.setTargetAtTime(v, t + 2.6, .8); }
  }
  dongu(n, vol, dest, fade) { const c = this.c, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = this.buf[n]; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + DONGU[n]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + fade); s.connect(g).connect(dest); s.start(0, .15); return { s, g, n }; }
  sus(o, d) { if (!o) return; const t = this.c.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + d); o.s.stop(t + d + .1); }
  music(n, zorla) {
    if (!zorla && n === this.istek) return; this.istek = n; if (!this.c) return; if (this.cal?.n === n) return; this.sus(this.cal, 1.4); this.cal = null; if (n && this.buf[n]) this.cal = this.dongu(n, KAZANC[n], this.gM, n === 'gece' ? .8 : 2);
  }
  ambient(n, v) { const a = this.amb[n] ||= {}; a.v = v; if (!this.c || !this.buf[n]) return; if (!a.o && v > .01) a.o = this.dongu(n, 0, this.gE, .1); if (a.o) a.o.g.gain.setTargetAtTime(v * KAZANC[n], this.c.currentTime, .5); }
}
