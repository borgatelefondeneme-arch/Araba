// Yapı levhası, pazar, ordu, birlik yerleştirme ve harita ekranları (UI sınıfına eklenir)
import { THREE } from './motor.js';
import * as D from './veri.js';
import { BOLGE, BID, GATES, HALF, roads, riverZ } from './bolge.js';
import { NO, W, GOR } from './diyar.js';
import { ik } from './ikon.js';
import { sureYaz } from './insaat.js';

const SAVASAN = (id) => { const b = D.BUILD[id]; return b.tower || b.wall || b.cata || ['ocak', 'kisla', 'kale'].includes(id); };
const uretim = (u) => WSG.map((k, i) => u?.[k] ? `${u[k]} ${AD[i]}` : '').filter(Boolean).join(' ve ');
const hyp = Math.hypot, WSG = ['w', 's', 'g'], RN = ['odun', 'tas', 'altin'], AD = ['odun', 'taş', 'altın'];
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const im = (n, alt = '') => `<img src="img/i/${n}.webp" alt="${alt}">`, bekle = (ms) => new Promise(r => setTimeout(r, ms));
export const BIK = { ocak: 'ocak', kule1: 'kule', kule2: 'kule', kuleE: 'kule', kuleW: 'kule', surN: 'sur', surE: 'sur', surW: 'sur', ev1: 'ev', ev2: 'ev', ev3: 'ev', anit: 'anit' + NO };
const bim = (id) => im(BIK[id] || id), sayi = (v) => typeof v === 'number' ? v.toLocaleString('tr') : v;
const kar = (a, b, t) => { const q = (h, i) => parseInt(h.slice(i, i + 2), 16); return '#' + [1, 3, 5].map(i => Math.round(q(a, i) + (q(b, i) - q(a, i)) * t).toString(16).padStart(2, '0')).join(''); }; // iki rengi karıştırır
const KAPAT = `<button class="kapat" aria-label="Kapat">${ik('kapat')}</button>`;
const HEDEF = [['Kuzey kapısı', 0, -11], ['Doğu kapısı', 11, -4], ['Batı kapısı', -11, -4], ['Ulu Ocak', 0, 5.4]];
export const BUYRUK = { oto: ['oto', 'Kapıları koru', 'Hangi kapıya saldırılırsa oraya koşar'], izle: ['izle', 'Beni izle', 'Kralın yanından ayrılmaz'], nokta: ['bayrak', 'Nokta tut', 'Bayrağın dikildiği yeri savunur'] };

export const Panel = {
  // Kapatma düğmesi ve boşluğa dokunma aynı işi yapar
  sayfaAc(html, sinif = '') { const e = this.levha(html); if (sinif) e.firstElementChild.classList.add(sinif); let coz; const son = new Promise(r => { coz = r; }); e.bit = (v, sessiz) => { if (e._kapali) return; if (!sessiz) this.ses.play('dugme'); this.kapa(e); this.kaydet(); coz(v); }; e.son = son; e.addEventListener('click', (q) => { if (q.target === e || q.target.closest('.kapat')) e.bit(); }); return e; },
  bildir(metin, ikon) { this.ust.querySelector('.bildir')?.remove(); const n = el(`<div class="bildir">${ikon || ''}<span>${metin}</span></div>`); this.ust.append(n); setTimeout(() => n.remove(), 2600); },

  // ---------- dokunarak seçme ----------
  zemin(x, y) { const R = this._ray ||= new THREE.Raycaster(), v = this._n2 ||= new THREE.Vector2(); v.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); this.g.e.cam.updateMatrixWorld(); R.setFromCamera(v, this.g.e.cam); const o = R.ray.origin, d = R.ray.direction, t = -o.y / d.y; return [o.x + d.x * t, o.z + d.z * t]; },
  dokunma(x, y) {
    const g = this.g; if (this.modal || !g.S || !this.dokunAcik?.() || this.yeniKapandi() || this.ayniYer(x, y)) return; const [wx, wz] = this.zemin(x, y), S = g.S;
    // önce askerler: küçükler, üstlerine dokunmak zor
    let u = null, m = 34; for (const q of g.units) { if (q.dead || q.hide || !(q.soldier || (q.hero && g.gorevi(q.hero) >= 0))) continue; const p = this.ekran(q.x, 1, q.z), d = hyp(p.x - x, p.y - y); if (d < m) { m = d; u = q; } }
    let id = null, uz = 1e9; for (const M of [g.saha, g.builds]) for (const k in M) { const h = this._ray.intersectObject(M[k].g, true)[0]; if (h && h.distance < uz) { uz = h.distance; id = k; } }
    if (!id) for (const k in { ...g.builds, ...g.saha }) { const b = D.BUILD[k]; if (b.wall) { const G = GATES[b.wall], hor = b.wall === 'N'; if (Math.abs(hor ? wz - G.z : wx - G.x) < 1.6 && Math.abs(hor ? wx : wz) < HALF + 1) id ||= k; } else if (hyp(wx - b.x, wz - b.z) < b.r + .7) id = k; }
    if (u && !(id && m > 20)) { this.ses.play('dugme'); this.ordu(u.hero ? g.gorevi(u.hero) : u.bl); return; }
    if (!id) for (const k in g.pads) { const p = g.pads[k]; if (Math.abs(wx - p.x) < p.hw + .4 && Math.abs(wz - p.z) < p.hw + .6) id = k; }
    if (id) { this.ses.play('dugme'); S.flags.o_yapi = 1; this.yapi(id); }
  },

  // ---------- yapı levhası ----------
  yapi(id) {
    const g = this.g, b = D.BUILD[id], e = this.sayfaAc('<header class="bas"></header><div class="yic"></div>', 'yapis'), K = e.querySelector('.yic'), BS = e.querySelector('.bas');
    const ciz = () => {
      const o = g.durum(id), lv = o.lv, S = g.S, A = g.ozellik(id, lv), N = o.son ? [] : g.ozellik(id, lv + 1), guc = g.guc(id), guc2 = o.son ? 0 : g.guc(id, lv + 1), kap = b.wall ? g.wallMax(b.wall) : 0, can = b.wall ? S.wall[b.wall] || 0 : id === 'ocak' ? g.hearthHp : 0, cmx = b.wall ? kap : id === 'ocak' ? g.hearthMax() : 0;
      const L = (N.length ? N : A).map(([ad, y]) => { const s = A.find(q => q[0] === ad)?.[1]; return `<div><span>${ad}</span><b>${s === undefined ? '' : sayi(s)}${!o.son && s !== y ? `${s === undefined ? '' : ik('sagok')}<em>${sayi(y)}</em>` : ''}</b></div>`; }).join('');
      const onar = b.wall && lv ? g.onarFiyat(b.wall) : 0, tam = o.son ? null : g.tamamlaFiyat(id), eks = o.son || o.kilit ? '' : o.eksik.map((v, i) => v > 0 ? `${v} ${AD[i]}` : '').filter(Boolean).join(', ');
      const ozel = !lv ? '' : id === 'demirci' ? `<button class="dug sade" data-a="demirci">${ik('kilic')}Silahları geliştir</button>` : id === 'pazar' ? `<button class="dug sade" data-a="pazar">${im('altin')}Al ve sat</button>` : id === 'kisla' ? this.egitim() + `<button class="dug sade" data-a="ordu">${ik('ordu')}Orduyu yönet</button>` : '';
      BS.innerHTML = `<div class="ybas"><span class="yres">${bim(id)}</span><div><h2>${b.ad}</h2><div class="sev">${lv ? `<b>${lv}. seviye</b>` : '<b>' + (o.insa ? o.insa.sira ? 'Sırada' : 'Kuruluyor' : 'Henüz kurulmadı') + '</b>'}<span class="pul">${b.c.map((_, i) => `<i class="${i < lv ? 'd' : i === lv ? 'y' : ''}"></i>`).join('')}</span></div></div></div>${KAPAT}`;
      K.innerHTML = `<div class="y1">${SAVASAN(id) ? `<div class="guc">${ik('kalkan')}<span>Güç</span><b>${sayi(guc)}</b>${o.son ? '' : `${ik('sagok')}<em>${sayi(guc2)}</em>`}</div>` : ''}<p class="alt">${D.DESC[id] || ''}</p><div class="ozel">${L}</div></div><div class="y2">
        ${lv && cmx ? `<div class="canb"><u><i style="transform:scaleX(${Math.max(0, Math.min(1, can / cmx)).toFixed(3)})"></i></u><b>${Math.ceil(can)} / ${Math.round(cmx)} can</b>${onar ? `<button class="dug kucukd" data-a="onar" ${S.res.s < onar || g.surVuruluyor(b.wall) ? 'disabled' : ''}>${ik('onar')}${g.surVuruluyor(b.wall) ? 'Sura vuruyorlar' : `Onar ${im('tas')}${onar}`}</button>` : ''}</div>` : ''}
        ${ozel ? `<div class="ek">${ozel}</div>` : ''}
        ${o.son ? `<p class="kilit tamamk">${ik('tik')}En yüksek seviyede</p>` : o.insa ? `<div class="canb insab"><u><i style="transform:scaleX(${o.insa.k.toFixed(3)})"></i></u><b>${o.insa.sira ? `Sırada bekliyor, ${sureYaz(o.insa.kalan)} sürecek` : `${lv ? `${lv + 1}. seviyeye` : 'Bitmesine'} ${sureYaz(o.insa.kalan)}`}</b></div><p class="not sol">${o.insa.sira ? `${g.ekip() > 1 ? `${g.ekip()} usta ekibin de` : 'Usta ekibin'} başka işte. Her yeni ev bir ekip daha getirir.` : 'Yanında durursan iki kat hızlı biter.'}</p>
        <div class="dugs">${o.insa.sira ? '<button class="dug sade" data-a="one">Öne al</button>' : ''}<button class="dug yap" data-a="bitir" ${S.res.g < o.insa.altin ? 'disabled' : ''}>Hemen bitir<small>${im('altin')}${o.insa.altin} altın</small></button></div>` : `<div class="fiyat">${o.L.map((v, i) => v > 0 ? `<span class="${o.eksik[i] > 0 ? 'yok' : ''}">${im(RN[i], AD[i])}<b>${Math.floor(S.res[WSG[i]])}</b>/${v}</span>` : '').join('')}</div>
        ${o.kilit ? `<p class="kilit">${ik('kilit')}${o.kilit}</p>` : eks ? `<p class="kilit eks">Eksik: ${eks}</p>` : ''}
        <div class="dugs">${tam !== null ? `<button class="dug sade" data-a="tamamla">Tamamla ve ${lv ? 'geliştir' : 'kur'}<small>${im('altin')}${tam + o.L[2]} altın</small></button>` : ''}<button class="dug yap" data-a="yap" ${o.hazir ? '' : 'disabled'}>${lv ? 'Geliştir' : 'Kur'}<small>${ik('cekic')}${sureYaz(D.insaSn(id, lv + 1))} sürer</small></button></div>`}</div>`;
    }; ciz();
    e.addEventListener('click', async (q) => {
      const a = q.target.closest('[data-a]')?.dataset.a; if (!a) return; const lv0 = g.S.b[id] || 0; if (a === 'bitir') { if (g.hemenBitir(id)) { e.bit(1, 1); this.yapiyaBak(id); } return; } if (a === 'one') { g.oneAl(id); this.ses.play('dugme'); ciz(); return; }
      if (a === 'yap' || a === 'tamamla') { if (a === 'yap' ? !g.gelistir(id) : !g.tamamla(id)) return; this.sonDok = { x: q.clientX, y: q.clientY, t: Date.now(), n: 0 }; e.bit(1, 1); const d = g.insaDurum(id); this.bildir(d.sira ? `${b.ad} sıraya alındı` : `${b.ad}: ${lv0 ? `${lv0 + 1}. seviye` : 'inşaat'} başladı`, ik('cekic')); this.yapiyaBak(id); return; }
      if (a === 'onar') { if (g.onar(b.wall)) ciz(); return; } if (a === 'egit') { if (g.hemenEgit()) ciz(); return; } if (a === 'tur') { g.S.ordu.tur = q.target.closest('[data-t]').dataset.t; this.ses.play('dugme'); ciz(); return; }
      e.bit(1); if (a === 'demirci') this.demirci(); if (a === 'pazar') this.pazar(); if (a === 'ordu') this.ordu();
    }); return e.son;
  },
  async yapiyaBak(id) { const g = this.g, b = D.BUILD[id], [x, z] = b.wall ? b.pad : [b.x, b.z], t = g.e.target; if (g.phase !== 'gunduz' || g.cs || hyp(x - t.x, z - t.z) < 9) return; const d = this.perdeSiz(); await g.pan(x, z + 1.5, 1, .5); await bekle(850); g.release(); d(); },
  // kışladaki eğitim durumu: yapı levhasında ve ordu ekranında aynı
  egitim() { const g = this.g, O = g.S.ordu, n = g.askerler().length, kap = g.kapasite(), dolu = n >= kap, f = g.egitFiyat(); return `<div class="egit"><div class="canb"><u><i style="transform:scaleX(${dolu ? 1 : O.e.toFixed(3)})"></i></u><b>${dolu ? `Kışla dolu: ${n} asker` : `${n} / ${kap} asker, yenisi yolda`}</b></div>${g.S.b.kisla > 1 ? `<div class="secim">${[['k', 'Kılıçlı'], ['o', 'Okçu'], ['ko', 'Karışık']].map(([t, a]) => `<button data-a="tur" data-t="${t}" class="${O.tur === t ? 'on' : ''}">${a}</button>`).join('')}</div>` : ''}<button class="dug kucukd" data-a="egit" ${dolu || g.S.res.g < f ? 'disabled' : ''}>Hemen eğit ${im('altin')}${f}</button></div>`; },

  // ---------- pazar ----------
  pazar() {
    const g = this.g, S = g.S; S.flags.o_pazar = 1; const e = this.sayfaAc(`${KAPAT}<h2>Pazar</h2><p class="alt">Altın verip odun ve taş al, fazlasını altına çevir.</p><div class="kese"></div><div class="takas"></div>`, 'pazs'), K = e.querySelector('.kese'), T = e.querySelector('.takas');
    const ciz = () => {
      const lv = S.b.pazar, al = D.PAZAR.al[lv], sat = D.PAZAR.sat[lv], son = lv < D.PAZAR.al.length - 1; K.innerHTML = WSG.map((k, i) => `<span>${im(RN[i], AD[i])}<b>${Math.floor(S.res[k])}</b></span>`).join('');
      const sira = (tip, k, i) => { const v = tip === 'al' ? Math.floor(S.res.g) : Math.floor(S.res[k]), f = tip === 'al' ? al[k] : sat[k], ver = tip === 'al' ? 2 : i, alr = tip === 'al' ? i : 2; return `<div class="ts"><span class="yon2">${im(RN[ver])}${ik('sagok')}${im(RN[alr])}</span><p><b>${tip === 'al' ? `${AD[i][0].toLocaleUpperCase('tr')}${AD[i].slice(1)} al` : `${AD[i][0].toLocaleUpperCase('tr')}${AD[i].slice(1)} sat`}</b></p><div>${[10, 50, 0].map(n => { const q = n || v; return `<button class="dug kucukd" data-t="${tip}" data-k="${k}" data-n="${q}" ${v < Math.max(q, 1) || Math.floor(q * f) < 1 ? 'disabled' : ''}>${n ? `${n} ${AD[ver]}` : `Hepsi: ${q}`}<small>+${Math.floor(q * f)} ${AD[alr]}</small></button>`; }).join('')}</div></div>`; };
      T.innerHTML = `${sira('al', 'w', 0)}${sira('al', 's', 1)}${sira('sat', 'w', 0)}${sira('sat', 's', 1)}${son ? '<p class="not">Pazarı geliştirdikçe fiyatlar iyileşir.</p>' : ''}`;
    }; ciz();
    T.onclick = (q) => { const b = q.target.closest('[data-t]'); if (!b) return; const n = g.takas(b.dataset.k, b.dataset.t === 'al', +b.dataset.n); if (!n) return; this.ses.play('altin'); S.flags.takas = 1; this.bildir(`+${n} ${b.dataset.t === 'al' ? AD[WSG.indexOf(b.dataset.k)] : 'altın'}`, im(b.dataset.t === 'al' ? RN[WSG.indexOf(b.dataset.k)] : 'altin')); ciz(); }; return e.son;
  },

  // ---------- ordu ----------
  ordu(ac = -1) {
    const g = this.g, S = g.S; if (!S.b.kisla) { this.balon('ece', S.day < D.BUILD.kisla.req[0][0] ? `Asker için Kışla gerekir. ${D.BUILD.kisla.req[0][0]}. günde kurabiliriz.` : 'Asker için önce Kışla kuralım.', 5); return; } const O = g.orduKur(); S.flags.o_orduac = 1;
    const e = this.sayfaAc(`${KAPAT}<h2>Ordu</h2><div class="oic"></div>`, 'ordus'), K = e.querySelector('.oic'), H = ['ece', 'boran', 'mira', 'kuzgun'].filter(h => S.heroes[h]);
    const ciz = () => {
      g.say(); const bos = O.bos.k + O.bos.o, L = D.ORDU.birlik[S.b.kisla];
      K.innerHTML = `${this.egitim()}<label class="otol"><input type="checkbox" ${O.oto ? 'checked' : ''}><span>Yeni askerler birliklere kendiliğinden katılsın</span></label>${bos ? `<p class="bosta">${ik('ordu')}<span><b>${bos} asker boşta.</b> Artıyla bir birliğe kat.</span></p>` : ''}
        ${O.b.slice(0, L).map((b, i) => { const B = D.BIRLIK[i], n = b.k + b.o, yer = b.mod === 'nokta' ? this.yerAdi(b.x, b.z) : BUYRUK[b.mod][2]; return `<section class="birlik" data-i="${i}" style="--r:${B.renk}"><header><span class="bay">${ik('bayrak')}</span><b>${B.ad.split(' ')[0]}<span> birlik</span></b><span class="say">${im('asker', 'kılıçlı')}${b.k}${im('nisanci', 'okçu')}${b.o}</span><button data-a="eksi" aria-label="Asker çıkar" ${n ? '' : 'disabled'}>${ik('eksi')}</button><button data-a="arti" aria-label="Asker ekle">${ik('arti')}</button></header>
          <div class="kom"><span>Komutan</span>${H.map(h => { const j = g.gorevi(h); return `<button data-h="${h}" class="${b.kom === h ? 'on' : ''}" aria-label="${D.HERO[h].ad}"><img src="img/${h}.jpg" alt="">${j >= 0 && j !== i ? `<i style="background:${D.BIRLIK[j].renk}"></i>` : ''}</button>`; }).join('')}<em>${b.kom ? `${D.HERO[b.kom].ad}: ${D.KOMUTAN[b.kom]}.${g.kendi !== false ? ` ${ik('oto')} Yeteneğini kendi kullanır.` : ''}` : 'Bir kahraman seç'}</em></div>
          <div class="buyruk">${Object.keys(BUYRUK).map(m => `<button data-m="${m}" class="${b.mod === m ? 'on' : ''}">${ik(BUYRUK[m][0])}${BUYRUK[m][1]}</button>`).join('')}</div><p class="yer">${yer}</p></section>`; }).join('')}
        ${L < 4 ? '<p class="not">Kışlayı geliştirdikçe yeni birlikler kurarsın.</p>' : ''}`; K.querySelector('.otol input').onchange = (q) => { O.oto = q.target.checked ? 1 : 0; if (O.oto) while (g.askerler(-1).length) g.aktar(g.enBos(), 1); ciz(); };
    }; ciz(); if (ac > 0) K.querySelectorAll('.birlik')[ac]?.scrollIntoView({ block: 'nearest' });
    K.onclick = async (q) => {
      const b = q.target.closest('button'); if (!b || b.disabled) return; const a = b.dataset.a, i = +b.closest('[data-i]')?.dataset.i; if (a === 'egit') { if (g.hemenEgit()) ciz(); return; } this.ses.play('dugme'); if (a === 'tur') { O.tur = b.dataset.t; ciz(); return; }
      if (a === 'arti' || a === 'eksi') { if (a === 'eksi' && O.oto) { O.oto = 0; this.bildir('Asker boşa çıktı. Kendiliğinden katılma kapandı', ik('ordu')); } const r = g.aktar(i, a === 'arti' ? 1 : -1); if (!r) this.bildir('Boşta asker yok, biraz bekle', ik('ordu')); else if (a === 'arti' && r.nereden >= 0) this.bildir(`Boşta asker yoktu, ${D.BIRLIK[r.nereden].ad}ten alındı`, ik('ordu')); ciz(); return; }
      if (b.dataset.h) { g.ata(O.b[i].kom === b.dataset.h ? -1 : i, b.dataset.h); ciz(); return; } if (b.dataset.m === 'nokta') { e.bit(1, 1); this.yerlestir(i); return; } if (b.dataset.m) { g.konuslan(i, b.dataset.m); ciz(); }
    }; return e.son;
  },
  yerAdi(x, z) { let ad = null, m = 5.5; for (const [a, hx, hz] of HEDEF) { const d = hyp(x - hx, z - hz); if (d < m) { m = d; ad = a; } } if (ad) return `Bayrağı ${ad} yanında`; for (const k of BID) if (hyp(x - BOLGE[k].x, z - BOLGE[k].z) < BOLGE[k].r + 1) return `Bayrağı ${BOLGE[k].ad} içinde`; return `Bayrağı köyün ${Math.abs(x) > Math.abs(z) ? (x > 0 ? 'doğusunda' : 'batısında') : z > 0 ? 'güneyinde' : 'kuzeyinde'}`; },

  // Birliği yerleştirme: oyun durur, parmakla sürükleyip bakılır, dokunulan yere bayrak dikilir
  yerlestir(i, bas) {
    const g = this.g, b = g.S.ordu.b[i], B = D.BIRLIK[i], es = { mod: b.mod, x: b.x, z: b.z }, y0 = bas || (b.mod === 'nokta' ? [b.x, b.z] : [g.king.x, g.king.z]), c = g.serbest = { x: y0[0], z: y0[1] + 1, zoom: 1.45 }; let secti = false;
    const H = [...HEDEF, ...BID.filter(k => g.acik(k)).map(k => [BOLGE[k].ad, BOLGE[k].x + 2, BOLGE[k].z - 2.4])], n = this.ac(el(`<div class="yerles"><p style="--r:${B.renk}">${ik('bayrak')}<span><b>${B.ad} nereyi tutsun?</b><small>Yere dokun, bayrak dikilsin. Sürükleyip başka yere bakabilirsin.</small></span></p><div class="alt2"><div class="cipler">${H.map((h, j) => `<button data-j="${j}">${h[0]}</button>`).join('')}</div><div class="dugs"><button class="dug sade" data-a="iptal">Vazgeç</button><button class="dug" data-a="tamam" disabled>Tamam</button></div></div></div>`)); this.hud.classList.add('sus');
    const tam = n.querySelector('[data-a=tamam]'), koy = (x, z, git) => { const r = hyp(x, z); if (r < 3.8) { const a = r > .2 ? Math.atan2(x, z) : 0; x = Math.sin(a) * 3.8; z = Math.cos(a) * 3.8; } if (!g.gecerli(x, z)) { this.ses.play('koy', .6, .6); this.bildir('Oraya bayrak dikilemez', ik('kapat')); return; } g.konuslan(i, 'nokta', x, z); secti = true; tam.disabled = false; if (git) { c.x = x; c.z = z + 1; } };
    return new Promise(r => {
      const bit = (ok) => { this.ses.play('dugme'); if (!ok && secti) g.konuslan(i, es.mod, es.x, es.z); g.serbest = null; this.hud.classList.remove('sus'); this.kapa(n); this.kaydet(); r(ok); }; let p = null, uzak = 0;
      n.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; p = [e.clientX, e.clientY]; uzak = 0; n.setPointerCapture?.(e.pointerId); });
      n.addEventListener('pointermove', (e) => { if (!p) return; const a = this.zemin(...p), d = this.zemin(e.clientX, e.clientY); uzak += hyp(e.clientX - p[0], e.clientY - p[1]); p = [e.clientX, e.clientY]; if (uzak < 9) return; c.x = Math.max(-80, Math.min(80, c.x + a[0] - d[0])); c.z = Math.max(-80, Math.min(80, c.z + a[1] - d[1])); });
      n.addEventListener('pointerup', (e) => { if (p && uzak < 9) koy(...this.zemin(e.clientX, e.clientY)); p = null; }); n.addEventListener('pointercancel', () => { p = null; });
      n.addEventListener('click', (e) => { const q = e.target.closest('button'); if (!q) return; if (q.dataset.j) { const h = H[+q.dataset.j]; koy(h[1], h[2], true); } if (q.dataset.a === 'iptal') bit(false); if (q.dataset.a === 'tamam') bit(true); });
    });
  },

  // ---------- harita ----------
  harita() {
    const g = this.g, S = g.S, R = 86, N = 720; S.flags.o_harita = 1; const P = NO > 1 ? { dis: kar(GOR.harita[0], '#101018', .45), dag: kar(GOR.harita[0], '#101018', .3), dag2: kar(GOR.harita[0], '#ffffff', .12), kenar: kar(GOR.harita[0], '#101018', .6), ac: GOR.harita[1], kapali: kar(GOR.harita[0], '#101018', .12), cim: GOR.harita[2], cip: kar(GOR.harita[1], '#8a7a68', .4), donuk: GOR.donuk[1], su: GOR.su[0], su2: GOR.su[1], ort: 'rgba(20,16,26,.34)' } : { dis: '#7f98ae', dag: '#6d869c', dag2: '#8fa8bb', kenar: '#5a7186', ac: '#dfe9f0', kapali: '#93a9ba', cim: '#9fc46a', cip: '#cfc7b8', donuk: '#a9cfe0', su: '#3d93b0', su2: '#4fb4cf', ort: 'rgba(228,238,246,.55)' }; const e = this.sayfaAc(`${KAPAT}<h2>${W.ad}</h2><div class="hrt"><canvas width="${N}" height="${N}"></canvas></div><div class="hbil"></div>`, 'haritas'), c = e.querySelector('canvas').getContext('2d'), I = e.querySelector('.hbil'), k = N / R / 2, X = (v) => (v + R) * k; let sec = null;
    const daire = (x, z, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(X(x), X(z), r * k, 0, 7); c.fill(); }, yazi = (t, x, z, f = '#fff', b = 28) => { c.font = `900 ${b}px "Kor Rakam", "Alegreya Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = 'rgba(28,20,24,.85)'; c.lineJoin = 'round'; const y = c.measureText(t).width / 2 + 10, px = Math.max(y, Math.min(c.canvas.width - y, X(x))); c.strokeText(t, px, X(z)); c.fillStyle = f; c.fillText(t, px, X(z)); }; // kenara taşan ad içeri çekilir
    const ciz = () => {
      c.fillStyle = P.dis; c.fillRect(0, 0, N, N); for (let i = 0; i < 260; i++) { const a = i * 2.399, r = Math.sqrt(i / 260) * R * 1.35, x = Math.sin(a) * r, z = Math.cos(a) * r; c.fillStyle = i % 3 ? P.dag : P.dag2; c.beginPath(); c.moveTo(X(x), X(z) - 13); c.lineTo(X(x) + 9, X(z) + 7); c.lineTo(X(x) - 9, X(z) + 7); c.fill(); }
      const nehir = (f, w, n = R) => { c.strokeStyle = f; c.lineWidth = w * k; c.lineCap = 'butt'; c.lineJoin = 'round'; c.beginPath(); for (let x = -n; x <= n; x += 3) c[x > -n ? 'lineTo' : 'moveTo'](X(x), X(riverZ(x))); c.stroke(); }; nehir(P.kenar, 7.4); nehir(P.donuk, 5); // dağların arasında donmuş akar
      const ac = (id) => g.acik(id); for (const f of [P.kenar, 0]) { const d = f ? 1.4 : 0; for (const id of BID) { const b = BOLGE[id], q = f || (ac(id) ? P.ac : P.kapali); c.strokeStyle = q; c.lineCap = 'round'; c.lineWidth = (9 + d * 2) * k; c.beginPath(); c.moveTo(X(b.g[0]), X(b.g[1])); c.lineTo(X(b.x), X(b.z)); c.stroke(); daire(b.x, b.z, b.r + d, q); } daire(0, 0, 45 + d, f || P.ac); }
      daire(0, -6, Math.min(44, Math.max(0, g.warmTo)), P.cim); for (const id of BID) if (ac(id)) daire(BOLGE[id].x, BOLGE[id].z, BOLGE[id].r - 1.5, S.b['b_' + id] ? P.cim : P.cip);
      c.strokeStyle = '#d9b380'; c.lineWidth = 2.4 * k; c.lineJoin = 'round'; for (const y of roads) { const son = y[y.length - 1], id = BID.find(q => hyp(BOLGE[q].x - son[0], BOLGE[q].z - son[1]) < 3); c.beginPath(); for (let i = 0; i < y.length; i++) { if (id && !ac(id) && hyp(...y[i]) > 46) break; c[i ? 'lineTo' : 'moveTo'](X(y[i][0]), X(y[i][1])); } c.stroke(); }
      c.save(); c.beginPath(); c.arc(X(0), X(0), 45 * k, 0, 7); c.clip(); nehir(P.su, 6.2); nehir(P.su2, 5); c.restore(); c.fillStyle = '#8a5a34'; c.fillRect(X(-1.6), X(17), 3.2 * k, 8 * k);
      c.strokeStyle = '#6b6f7a'; c.lineWidth = 1.5 * k; for (const w of 'NEW') if (S.b['sur' + w]) { const G = GATES[w]; c.beginPath(); w === 'N' ? (c.moveTo(X(-14), X(G.z)), c.lineTo(X(14), X(G.z))) : (c.moveTo(X(G.x), X(-14)), c.lineTo(X(G.x), X(14))); c.stroke(); }
      const RK = { w: '#2f7d3c', s: '#777f8c', g: '#eaa21c' }; for (const t of g.w.dugum) if (t.alive && (t.bolge === 'vadi' || ac(t.bolge)) && t.tur !== 'gok' && (t.T.k !== 'w' || t.T.r > .6)) daire(t.x, t.z, t.T.k === 'g' ? 1.35 : 1, RK[t.T.k]);
      for (const id in g.builds) { const b = D.BUILD[id]; if (b.wall) continue; if (id === 'ocak') { daire(0, 0, 3, '#7c2c0b'); daire(0, 0, 2, '#ffab3a'); } else { c.fillStyle = '#5b3a22'; c.fillRect(X(b.x - 1.8), X(b.z - 1.8), 3.6 * k, 3.6 * k); c.fillStyle = b.bolge ? '#e2622b' : '#3f86c9'; c.fillRect(X(b.x - 1.2), X(b.z - 1.2), 2.4 * k, 2.4 * k); } }
      for (const q of g.chests || []) if (!q.open) { c.fillStyle = '#7c4a12'; c.fillRect(X(q.x) - 7, X(q.z) - 6, 14, 12); c.fillStyle = '#ffd25a'; c.fillRect(X(q.x) - 7, X(q.z) - 2, 14, 3); } for (const u of g.units) if (u.side === 'E' && !u.dead && u.lane) daire(u.x, u.z, 1.2, '#c02330');
      for (const id of BID) { const b = BOLGE[id]; if (!ac(id)) { daire(b.x, b.z, b.r + .2, P.ort); yazi(b.ad, b.x, b.z - 3.4, '#eaf4fb'); yazi(`${b.gun}. gün`, b.x, b.z + 4, '#bfe4f5', 27); } else yazi(b.ad, b.x, b.z + (b.z > 40 ? -9 : 9.5), sec === id ? '#ffd36b' : '#fff'); if (sec === id) { c.strokeStyle = '#ffb02e'; c.lineWidth = 5; c.beginPath(); c.arc(X(b.x), X(b.z), (b.r + 1) * k, 0, 7); c.stroke(); } }
      yazi('Köy', 0, 11); (S.ordu?.b || []).forEach((b, i) => { const [x, z] = g.merkez(i), n = b.k + b.o; if (!n && !b.kom) return; c.fillStyle = '#241a1c'; c.fillRect(X(x) - 2, X(z) - 30, 4, 32); c.fillStyle = D.BIRLIK[i].renk; c.fillRect(X(x) + 2, X(z) - 32, 30, 23); c.fillStyle = '#fff'; c.font = '900 20px "Kor Rakam", "Alegreya Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, X(x) + 17, X(z) - 20); });
      const K = g.king; daire(K.x, K.z, 3.1, '#241a1c'); daire(K.x, K.z, 2.4, '#ffcf4a'); c.fillStyle = '#7c2c0b'; c.beginPath(); [[-1.5, 1], [-1.6, -1], [-.7, 0], [0, -1.4], [.7, 0], [1.6, -1], [1.5, 1]].forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](X(K.x + a), X(K.z + b))); c.fill();
      const b = BOLGE[sec], id = 'b_' + sec; I.innerHTML = !sec ? `<p>${BID.every(ac) ? 'Bütün bölgeler açık.' : `Sıradaki: <b>${BOLGE[BID.find(q => !ac(q))].ad}</b>, ${BOLGE[BID.find(q => !ac(q))].gun}. gün.`} Bir bölgeye dokun.</p><div class="lej"><span><i style="background:#2f7d3c"></i>Bol odun</span><span><i style="background:#777f8c"></i>Taş</span><span><i style="background:#eaa21c"></i>Altın</span><span><i class="kare" style="background:#ffd25a;border-color:#7c4a12"></i>Sandık</span><span><i class="kare" style="background:#3f86c9"></i>Yapı</span><span><i class="kare" style="background:#e2622b"></i>Tesis</span>${S.b.kisla ? `<span>${ik('bayrak')}Birlik</span>` : ''}<span>${ik('tac')}Kral</span></div>` : `<p><b>${b.ad}.</b> ${b.kaynak}. ${!ac(sec) ? `${b.gun}. günde açılır.` : S.b[id] ? `${D.BUILD[id].ad} (${S.b[id]}. seviye) dakikada ${uretim(g.hiz(id))} getiriyor.` : `${D.BUILD[id].ad} ${g.insada(id) ? 'kuruluyor, bitince' : 'kurarsan'} dakikada ${uretim(g.hiz(id, 1))} gelir.`}</p>${ac(sec) ? `<div class="dugs"><button class="dug" data-a="git">${ik('bayrak')}Yolu göster</button>${S.b.kisla ? `<button class="dug sade" data-a="birlik">${ik('ordu')}Birlik gönder</button>` : ''}</div>` : ''}`;
    }; ciz();
    c.canvas.onclick = (q) => { const r = c.canvas.getBoundingClientRect(), x = (q.clientX - r.left) / r.width * R * 2 - R, z = (q.clientY - r.top) / r.height * R * 2 - R, id = BID.find(i => hyp(BOLGE[i].x - x, BOLGE[i].z - z) < BOLGE[i].r + 3); if (id !== sec) this.ses.play('dugme'); sec = id || null; ciz(); };
    I.onclick = async (q) => { const a = q.target.closest('[data-a]')?.dataset.a; if (!a) return; const b = BOLGE[sec]; if (a === 'git') { e.bit(); this.onHedef?.(b.x + 1, b.z - 2, b.ad); } if (a === 'birlik') { const L = D.ORDU.birlik[S.b.kisla]; I.innerHTML = `<p>Hangi birlik gitsin?</p><div class="cipler">${D.BIRLIK.slice(0, L).map((B, i) => `<button data-b="${i}" style="--r:${B.renk}">${ik('bayrak')}${B.ad} (${S.ordu.b[i].k + S.ordu.b[i].o})</button>`).join('')}</div>`; I.querySelectorAll('[data-b]').forEach(t => t.onclick = (w) => { w.stopPropagation(); e.bit(); this.yerlestir(+t.dataset.b, [b.x + 1, b.z - 2]); }); } }; return e.son;
  },
};
