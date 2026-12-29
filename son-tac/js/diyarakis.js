// 2.–12. diyarların hikâye akışı: varış, sabahlar, görevler, patronlar, final ve göç (Senaryo sınıfına eklenir)
import * as D from './veri.js';
import { POI, HALF } from './dunya.js';
import { NO, W, SONNO, diyarBasi } from './diyar.js';
import { sonraki } from './goc.js';
import { ik } from './ikon.js';
const hyp = Math.hypot, rnd = (a, b) => a + Math.random() * (b - a), SIRA_AD = ['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci'];
const GOC_SOZ = { // finalden sonra yeni diyara çağrı
  1: [['mira', 'Alaz’ın günlüğünden son bir sayfa çözüldü. “Babam beş diyara beş armağan verdi. Ötekiler de saklıyormuş.”'], ['aras', 'Tacımdaki taş güneye doğru parlıyor. Oralarda da üşüyen birileri var demek.'], ['boran', 'Güney mi? Güney sıcaktır! Kazanı ben taşırım.'], ['ece', 'Vadi artık güvende, nöbeti köylüler tutar. Sen ne dersen o, kralım.']],
  2: [['zumrut', 'Gidiyorsunuz, değil mi? Matarayı doldurdum. Bedava.'], ['aras', 'Pınar göldeki dostunu anlattı. Taştaki ışık da nehri izliyor.'], ['zumrut', 'Kuyu beni bekler. Siz gidin, anlatacak şeyiniz olsun.']],
  3: [['marti', 'Dağdan gelen o ses var ya… Tak, tak, tak. Yunus “Tunç o” diyor.'], ['boran', 'Dağ mı? İçinde sıcak su var mı?'], ['marti', 'Var, Boran. Bak, adını bildim. Hadi yolunuz açık olsun.']],
  4: [['demir', 'Çizmelerinizin çivilerini çaktım. Orman yolu yumuşak, dağ yolu taşlık.'], ['kuzgun', 'Ormana ben götürürüm. Yolunu biliyorum.'], ['ece', 'Sen nereden biliyorsun?'], ['kuzgun', 'Oradan geldim.']],
  5: [['mira', 'Beş taş da yandı, Aras. Taç yolu gösteriyor. Yukarıyı.'], ['findik', 'Yukarısı neresi?'], ['kuzgun', 'Yolların bittiği yer. Sen babamın başında dur, masal bilirsin.']],
  6: [['boran', 'Eve döndük, çorba içtik. Rahatız. Değil mi? Neden kimse bir şey demiyor?'], ['marti', 'Açık kapıdan bir uçurtma düşmüş, kral. İpi hâlâ yukarı gidiyor. Kuyruğunda bir not: “Bulan geri getirsin.”'], ['mira', 'Yazı çok eski. İlk Ata’nın yazısına benziyor.'], ['aras', 'Altı armağanı topladık. Belki yedincisi o ipin ucundadır.'], ['ece', 'Yol uzunsa bu sefer kazanı ben taşırım.']],
  7: [['poyraz', 'İp aşağı iniyor. Altın rengi bir yere. Otlar bele kadar!'], ['boran', 'Otlar mı, başaklar mı?'], ['poyraz', 'Başak!'], ['boran', 'Ekmek. Gidiyoruz.']],
  8: [['ayca', 'Yağız ipin girdiği deliği buldu. Aşağıdan tak tak diye ses geliyor.'], ['kuzgun', 'Karanlık. Severim.'], ['ayca', 'Tolga Han size bir şey söyledi: “Giderken el sallayın.”'], ['aras', 'Sallayacağız.']],
  9: [['kazim', 'Yukarıda çiçek kokusu var! Çok koku! Kötü koku!'], ['billur', 'Kâzım Dayı, burnun da mı keskin?'], ['kazim', 'Kesin, kızım, kesin!'], ['aras', 'Çiçek kokusunun peşinden gidiyoruz o zaman.']],
  10: [['nane', 'İp bacaların olduğu yere gidiyor. Hava kuru orada. Şu şişeyi alın.'], ['boran', 'Nane limon mu?'], ['nane', 'Nane limon. Bir de hırka. Ağzını aç, bu da yolluk.']],
  11: [['tiktik', 'İp gerildi! Kendi kendine! Biri çekiyor!'], ['mira', 'Beş düğüm oldu. Son durak bu.'], ['tiktik', 'Beni kurup gidin! Dönene kadar yeter mi?'], ['boran', 'Yetmezse geri gelir, yine kurarım.']],
  12: [['boran', 'Dede çorbayı beğendi. Tarifini istedi. Vermedim, gel yine iç dedim.'], ['ece', 'Yolunu şaşıranlar hâlâ var. On bir diyar bir ip boyu uzakta.'], ['aras', 'Bir kez daha dolaşalım. Bu sefer dönmeyi biliyoruz.']],
};
const isik = (g, a, b, col, n = 40) => { for (let i = 0; i < n; i++) setTimeout(() => { const t = i / n; g.fx.p({ x: a.x + (b.x - a.x) * t, y: 1.3 + Math.sin(t * 3.1) * 1.3, z: a.z + (b.z - a.z) * t, vx: rnd(-.3, .3), vy: rnd(.1, .6), vz: 0, l: 1.1, s0: .8, s1: .1, c: 'glow', ad: 1, col, a: 1, r: 0, vr: 0 }); }, i * 32); };

export const Akis = {
  // ---------- varış: kor yeni diyarın sönük ocağına taşınır ----------
  varisD() { return this.calis(this._varis()); },
  async _varis() {
    const g = this.g, ui = this.ui, S = g.S, k = g.king, ses = this.ses, H = this.H, F = S.flags; this.nesil++; this.ilkgun = true; ui.gunAcik = false; this.mesgul = true; ui.hudGoster(false); ui.hud.classList.add('ilk'); g.setEnv('ayaz', 99); g.makeBuild('ocak', 1, true); k.x = 0; k.z = 12.6; k.ry = Math.PI; g.padFilter = () => false; g.noGather = true; g.refreshPads();
    const yer = { ece: [2.7, 3.6], boran: [-3.1, 4.2], mira: [4.4, 1.2], kuzgun: [-4.6, 1] }; g.stay = {}; for (const h in yer) if (g[h]) { const [x, z] = yer[h]; Object.assign(g[h], { x, z, vx: 0, vz: 0, ry: Math.atan2(-x, 12 - z) }); g.stay[h] = yer[h]; } g.cam(0, -3, true); g.e.zoom = 1.35; ses.music('menu');
    await ui.perde(H.giris); let d = ui.perdeSiz(); ui.duyuru(W.ad, W.alt, { s: 3.2 }); await g.pan(0, 6.5, .86, 3.2); await ui.konus(H.varis.once); g.release(); d(); ui.hudGoster(true);
    g.onBak = -3.4; await this.gorev({ ikon: 'alev', yazi: 'Koru Ulu Ocak’a taşı', hedef: [0, 0, 2.3], bitti: () => hyp(k.x, k.z) < 3.7 }); g.onBak = 0;
    d = ui.perdeSiz(); k.ry = Math.atan2(-k.x, -k.z); k.an.once('Interact', 1, true); g.pan(0, 1, .8, 1); isik(g, { x: k.x, z: k.z }, { x: 0, z: 0 }, [3, 1.2, .25], 26); ses.play('ates'); await this.w(.9);
    const lv = S.yad?.kor ? 2 : 1; S.b.ocak = lv; g.makeBuild('ocak', lv); g.warmTo = D.WARM[lv]; g.hearthHp = g.hearthMax(); g.bloom(); g.setEnv('gunduz', .55); await g.pan(0, 0, 1.28, 1.8); ses.music('gun'); await this.w(1.7); await ui.konus(H.varis.sonra); g.release(); g.stay = {}; d(); g.noGather = false; ui.hud.classList.remove('ilk');
    delete S.varis; F.g1 = 1; S.saat = 0; this.ilkgun = false; this.mesgul = false; ui.gunAcik = true; g.padFilter = null; g.refreshPads(); ui.kahramanlar(); g.save(); ui.duyuru('Birinci bölüm', W.bolum[0][1], { s: 2.8 }); setTimeout(() => ui.balon('ece', 'Önce odun ve taş toplayalım. Akşama bir kule, bir de sur yetişirse rahat ederiz.', 7, { yol: 1 }), 3200);
  },

  // ---------- sabah ----------
  async gunD() {
    const g = this.g, ui = this.ui, H = this.H, S = g.S, d = S.day, F = S.flags, n = ++this.nesil; ui.gunAcik = true; ui.kahramanlar(); const i = W.bolum.findIndex(b => b[0] === d), B = W.bolum[i];
    try {
      if (!F['g' + d]) {
        this.mesgul = true; if (B && d > 1) await (d > D.LAST ? ui.duyuru(B[1], 'Işığı gören yürüyor', { s: 2.6 }) : ui.duyuru(`${SIRA_AD[i]} bölüm`, B[1], { s: 2.6 })); const L = H.sabah[d] || (d > D.LAST + 1 && d % 2 === 0 ? H.sohbet[((d - D.LAST - 2) >> 1) % H.sohbet.length] : null); if (L) await ui.konus(L.filter(q => this.burada(q[0]))); F['g' + d] = 1; this.gelirSoyle();
        const a = H.armagan?.[d]; if (a) { for (const k in a.o) { S.res[k] += a.o[k]; g.emit('res', k, a.o[k]); } ui.balon(...a.soz, 6); } this.mesgul = false; g.save();
      }
      this.gelirSoyle(); if (n !== this.nesil) return; const Y = g.yeniBolge(); for (const k of Y.slice(0, -1)) g.bolgeAc(k); if (Y.length) await this.bolge(Y[Y.length - 1], Y.length > 1);
      for (const q of H.gorev) if (d >= q.gun && !F['q_' + q.yer]) await this.gorevD(q);
      await this.gocSor();
    } catch (e) { if (e !== this.GECTI) throw e; } finally { if (n === this.nesil) { this.mesgul = false; this.kurtarma = false; } }
  },
  burada(k) { const q = W.rehber?.find(r => r[0] === k); return !q || !!this.g.S.flags['q_' + q[2]] || NO === 6 || NO === 12; }, // rehber henüz kurtarılmadıysa konuşmaz

  // ---------- görevler ----------
  async gorevD(q) {
    const g = this.g, ui = this.ui, S = g.S, [x, z] = POI[q.yer], ad = 'q_' + q.yer; let u = this['t_' + q.yer];
    if (!this['b_' + q.yer] || (u && !g.units.includes(u))) { const K = []; if (q.m) { K.push([q.kim, q.sc, 0]); if (q.kim2) K.push([q.kim2[0], q.kim2[2], 1.3]); if (q.kim3) K.push([q.kim3[0], q.kim3[2], -1.3]); } this['k_' + q.yer] = K.map(([m, sc, dx]) => { const t = g.spawnUnit(m, 'A', x + dx, z + Math.abs(dx) * .4, { captive: true, sc, ry: 0, kisi: m, idle: 'Unarmed_Idle' }); t.an.play('Sit_Floor_Idle'); return t; }); u = this['t_' + q.yer] = this['k_' + q.yer][0] || null; this['b_' + q.yer] = 1; g.units = g.units.filter(e => e.tut !== q.yer); q.bekci.forEach((t, i) => { const a = i / q.bekci.length * 6.28 + .4; g.camp(t, x + Math.sin(a) * 4.4, z + 2.4 + Math.cos(a) * 3.4, { keep: true, tut: q.yer }); }); }
    this.okS = 999; this.kurtarma = true; await this.gorev({ ikon: q.ik, yazi: q.yazi, hedef: () => { const e = g._E?.filter(e => e.tut === q.yer && !e.asleep); return e?.length ? [e[0].x, e[0].z, 2.6] : [x, z, 2.8]; }, bitti: () => !g._E?.some(e => e.tut === q.yer) && hyp(g.king.x - x, g.king.z - z) < 4.6 && !g.kingDown });
    this.mesgul = true; const d = ui.perdeSiz(), K = this['k_' + q.yer]; g.king.ry = Math.atan2(x - g.king.x, z - g.king.z); if (u) g.ayir(g.king, u, 2.2); await g.pan(x, z + 1, .76, 1); for (const t of K) { t.an.stop(); t.an.play('Unarmed_Idle'); t.an.once('Lie_StandUp', 1.6, true); } await this.w(K.length ? .9 : .4); await ui.konus(q.konus);
    for (const t of K) t.gone = true; g.units = g.units.filter(e => !K.includes(e)); S.flags[ad] = 1; if (q.kim && q.m) await ui.konukGeldi(q.kim, q.katil); g.villagers(); g.save(); await ui.ustaSec(); g.release(); d(); this.mesgul = false; this.kurtarma = false; this.okS = 0; g.save();
  },

  // ---------- patronlar ----------
  async patronD(u) {
    const g = this.g, ui = this.ui, H = this.H, F = g.S.flags; if (this.finalde || u.klon) return; const ilk = !F['p_' + u.ty]; F['p_' + u.ty] = 1; ui.balonKapat(); const d = ui.perdeSiz(true); this.ses.play(ilk ? 'gulme' : 'boynuz'); g.fxRun = true; g.egim = .62; await g.pan(u.x * .95, u.z * .95 - .6, u.ty === D.SONP ? .82 : .76, 1.1); ui.duyuru(u.ad || D.ENEMY[u.ty].ad, u.alt || D.ENEMY[u.ty].alt, { s: 2.4, soguk: true, as: 1 }); await this.w(2.2); if (this.finalde) return d(); if (ilk && H.patron[u.ty]) await ui.konus(H.patron[u.ty].filter(q => this.burada(q[0])), { dur: true }); g.fxRun = false; g.release(); d();
  },
  async vedaD(ty) { const v = this.H.veda[ty]; if (!v) return; const L = v.L.filter(q => this.burada(q[0])); if (v.h) await this.veda(ty, v.h, L); else await this.ui.konus(L); },

  // ---------- final ----------
  async finalD(u) {
    const g = this.g, ui = this.ui, S = g.S, k = g.king, ses = this.ses, H = this.H.final, ad = D.ENEMY[u.ty].ad; this.finalde = true; g.phase = 'final'; g.shots = []; g.zones = []; g.kuralBit(); ui.beceriGizli = true; ui.balonKapat(); ses.music('menu'); g.gizleSur('N'); ui.hudGoster(false); let d = ui.perdeSiz(); g.setEnv('ayaz', .5); await this.w(1.4); await g.pan(u.x, u.z + 1, .8, 1.5); await ui.konus(H.once); g.release(); d(); ui.hudGoster(true);
    await this.gorev({ ikon: H.ik, yazi: H.gorev, hedef: [u.x, u.z, 4.6], bitti: () => hyp(k.x - u.x, k.z - u.z) < 3.9 && !g.kingDown });
    ui.hudGoster(false); d = ui.perdeSiz(); k.ry = Math.atan2(u.x - k.x, u.z - k.z); u.ry = Math.atan2(k.x - u.x, k.z - u.z); const yan = (q) => { const dx = u.z - k.z, dz = k.x - u.x, m = hyp(dx, dz) || 1; Object.assign(q, { x: k.x + dx / m * 1.9, z: k.z + dz / m * 1.9, hide: false, dead: 0, vx: 0, vz: 0, tx: k.x + dx / m * 1.9, tz: k.z + dz / m * 1.9, tt: 99 }); q.ry = Math.atan2(u.x - q.x, u.z - q.z); };
    const r = H.kim ? g.units.find(q => q.kisi === H.kim) : H.yoldas ? g[H.yoldas] || (g.reviveHeroes(true), g[H.yoldas]) : null; if (r) { yan(r); if (H.yoldas) g.stay = { [H.yoldas]: [r.x, r.z] }; g.fx.dust(r.x, r.z, 8, [.8, .8, .9]); }
    k.an.once('Interact', .8, true); g.pan((k.x + u.x) / 2, (k.z + u.z) / 2, .7, 1.4); ses.play('ates'); isik(g, { x: k.x, z: k.z }, { x: u.x, z: u.z }, H.renk); await this.w(1.7); g.fx.light(u.x, u.z, 13, H.renk.map(v => v * .5), 3); g.fx.burst(u.x, 2.6, u.z, 40, { sp: 5, up: 5, l: 1.6, s0: .7, cell: 'glow', ad: 1, col: [H.renk, [3, 2, .8]], dr: 1.5 }); await ui.konus(H.sonra);
    this.puanla(); S.flags.bitti = 1; S.son = 1; S.saf = 1; S.oz = ''; g.save(); g.warmTo = 200; g.setEnv('safak', .45); ses.play('bahar'); g.e.shake = .3; for (let i = 0; i < 60; i++) setTimeout(() => g.fx.p({ x: u.x + rnd(-1.2, 1.2), y: rnd(.4, 4), z: u.z + rnd(-1, 1), vx: rnd(-.8, .8), vy: rnd(1, 3), vz: rnd(-.5, .5), l: rnd(1.4, 2.6), s0: .4, s1: .1, c: i % 2 ? 'leaf' : 'glow', ad: i % 2 ? 0 : 1, col: i % 2 ? [1.2, .9, .5] : H.renk, a: 1, r: rnd(0, 6), vr: 2 }), i * 25); await this.w(1.1); u.gone = true; g.units = g.units.filter(q => q !== u); g.bossU = null; g.stay = {}; await g.pan(k.x, k.z + 3, 1.25, 2.6); await this.w(1.2);
    await this.sonPerde(); ui.hudGoster(true); g.release(); d(); g.gizleSur('N', true); this.finalde = false; ui.beceriGizli = false; g.phase = 'gece'; g.winNight();
  },
  // bitiş panelleri, sonuç ve göç çağrısı; yarıda kapanırsa kayıttan sürer
  async sonPerde(P = this.H?.son) { const S = this.g.S; await this.ui.perde(P); await this.ui.jenerik(S); delete S.son; await this.gocSor(true); },

  // ---------- göç ----------
  gocAcik() { const g = this.g; return !!(g.S?.flags.bitti && g.phase === 'gunduz' && !this.mesgul && !this.kurtarma && !this.finalde); },
  async gocSor(son) { // finalden hemen sonra, eski bitmiş kayıtta ilk açılışta, bir de beş gün sonra sorulur
    const S = this.g.S, F = S.flags; if (!F.bitti || F.gocsoz2 || (F.gocsoz && S.day < D.LAST + 6)) return; if (!son) { if (F.gocsoz && this.ui.modal) return; this.mesgul = true; } F[F.gocsoz ? 'gocsoz2' : 'gocsoz'] = 1; if (S.day > D.LAST + 5) F.gocsoz2 = 1; await this.ui.konus(GOC_SOZ[NO].filter(q => this.burada(q[0]))); await this.goc(); this.mesgul = false;
  },
  async goc() {
    const g = this.g, ui = this.ui, S = g.S; if (!await ui.gocEkrani(S)) { if (g.phase === 'gunduz') ui.balon('ece', `Peki, acele yok. ${ui.gocYeri || 'Sağdaki'} “Göç” düğmesi seni bekler.`, 5); g.save(); return false; }
    const y = await ui.yadigarSec(S), n = sonraki(), Y = diyarBasi({ ...S, yad: { ...S.yad, ...(y ? { [y]: 1 } : {}) }, gecmis: [...(S.gecmis || []), { no: NO, gun: S.day, tur: S.tur || 0 }] }, n, (S.tur || 0) + (NO === SONNO ? 1 : 0)); this.nesil++; g.gocuyor = 1; await ui.yolaCik(n); g.emit('goc', Y, '1'); return new Promise(() => { });
  },
};
