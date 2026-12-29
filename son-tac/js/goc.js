// Diyar değiştirme ekranları: göç, yadigâr seçimi, ustalık, diyarlar listesi (UI sınıfına eklenir)
import * as D from './veri.js';
import { NO, W, DIYAR, SONNO } from './diyar.js';
import { YADIGAR } from './diyarveri.js';
import { ik } from './ikon.js';
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; }, bekle = (ms) => new Promise(r => setTimeout(r, ms));
const YE = { ece: 'ye', boran: 'a', mira: 'ya', kuzgun: 'a' };
export const diyarRes = (n) => n > 1 ? `img/d${n}.jpg` : 'img/kapak.jpg';
export const kuralBilgi = (id) => DIYAR.find(d => d?.kural?.id === id)?.kural || null;
export const sonraki = () => NO < SONNO ? NO + 1 : 2; // on iki diyar bitince yol baştan, daha zor yürünür

export const Goc = {
  gocEkrani(S) { // true: yola çık
    const n = sonraki(), d = DIYAR[n], tur = NO === SONNO; return new Promise(r => {
      const e = this.ac(el(`<div class="tam gocek"><div class="kapak" style="background-image:url(${diyarRes(n)})"></div><div class="gic"><span class="kac">${tur ? `${(S.tur || 0) + 2}. yolculuk, ${n}. diyar` : `${n}. diyar`}</span><h2>${d.ad}</h2><p class="gal">${d.alt}</p><p>${tur ? 'On iki diyarı da gezdin. Yolu baştan yürüyebilirsin: düşman daha kalabalık, sen daha ustasın.' : d.ozet}</p><ul><li>${ik('tik')}Yoldaşların, ustalıkları ve yadigârların seninle gelir</li><li>${ik('tac')}Yeni diyarda sıfırdan bir köy kurarsın, ${d.son} gün sürer</li><li>${ik('yuva')}${W.ad} geride kalır, buraya dönülmez</li></ul><div class="dugs"><button class="dug sade" data-b="kal">Biraz daha kalalım</button><button class="dug" data-b="git">Yola çık</button></div></div></div>`)), t0 = Date.now();
      e.onclick = (q) => { const b = q.target.closest('[data-b]')?.dataset.b; if (!b || Date.now() - t0 < 600) return; this.ses.play('dugme'); this.kapa(e); r(b === 'git'); };
    });
  },
  // üç karttan birini seçtirir: L = [[anahtar, simge, ad, açıklama, ek]]
  secim(baslik, alt, L, dug) {
    return new Promise(r => { this.ses.play('kart'); this.hud.classList.add('sus'); const n = this.ac(el(`<div class="kartlar secme"><h2>${baslik}</h2><p>${alt}</p>${L.map(([k, s, ad, ac, ek]) => `<button class="kart" data-k="${k}"><span class="mad">${s}</span><div><b>${ad}</b><span>${ac}</span>${ek || ''}</div></button>`).join('')}<button class="dug al" disabled>Birine dokun</button></div>`)), K = [...n.querySelectorAll('.kart')], al = n.querySelector('.al'), t0 = Date.now(); let ok = 0, sec = null;
      K.forEach(b => b.onclick = () => { if (ok || Date.now() - t0 < 600) return; sec = b; this.ses.play('dugme'); K.forEach(q => q.classList.toggle('isaretli', q === b)); al.disabled = false; al.textContent = dug(L.find(q => q[0] === b.dataset.k)); });
      al.onclick = async () => { if (ok || !sec) return; ok = 1; this.ses.play('seviye'); al.style.visibility = 'hidden'; K.forEach(q => q.classList.add(q === sec ? 'secili' : 'diger')); await bekle(520); this.kapa(n); this.hud.classList.remove('sus'); r(sec.dataset.k); }; });
  },
  async yadigarSec(S) { // aynı üç yadigâr, oyun kapanıp açılsa da değişmez
    const H = Object.keys(YADIGAR).filter(k => !S.yad?.[k]); if (!H.length) return null; let L = S.yadsec?.filter(k => H.includes(k)) || []; if (L.length < Math.min(3, H.length)) { L = []; while (L.length < 3 && H.length) L.push(H.splice(Math.random() * H.length | 0, 1)[0]); S.yadsec = L; this.g.save(); }
    return this.secim('Bir yadigâr al', 'Yolda yalnız birini taşıyabilirsin. Sonsuza dek seninle kalır.', L.map(k => [k, this.simge(YADIGAR[k].ik), YADIGAR[k].ad, YADIGAR[k].ac]), (q) => `${q[2]}: bunu al`);
  },
  ustaSec(neden = '') { // görev ödülü: bir yoldaş ustalaşır
    const g = this.g, S = g.S; S.usta ||= {}; return this.secim('Bir yoldaşın ustalaştı', `${neden}Kim bir yıldız kazansın?`, ['ece', 'boran', 'mira', 'kuzgun'].filter(h => S.heroes[h]).map(h => [h, `<img class="yz" src="img/${h}.jpg" alt="">`, D.HERO[h].ad, `%10 daha güçlü, ${D.HERO[h].yet} daha çabuk dolar`, `<div class="pul yld">${'★'.repeat(g.usta(h))}<u>★</u></div>`]), (q) => `Yıldız ${q[2]}’${YE[q[0]]} gitsin`).then(h => { S.usta[h] = (S.usta[h] || 0) + 1; g.reviveHeroes(true); g.save(); return h; });
  },
  konukGeldi(k, L) { return new Promise(r => { this.ses.play('seviye'); const [ad, un] = this.kisi(k), n = this.ac(el(`<div class="katil"><img class="por" src="${this.yuz(k)}" alt=""><h2>${ad} katıldı!</h2><p>${L[0]}</p><div class="yet">${ik('yuva')}${un}. ${L[1]}</div><button class="dug">Hoş geldin</button></div>`)); const b = () => { this.ileri = null; this.ses.play('dugme'); this.kapa(n); r(); }; n.querySelector('.dug').onclick = b; this.ileri = b; }); },
  diyarlar(S, menude) { // gezilen ve gezilecek diyarlar; menüden herhangi birine hazır kervanla gidilebilir
    const no = S?.v === 1 ? S.dunya || 1 : 1, tur = S?.tur || 0, e = this.levha(`<button class="kapat" aria-label="Kapat">${ik('kapat')}</button><h2>Diyarlar</h2><p class="alt">${tur ? `${tur + 1}. yolculuktasın.` : 'Her diyarın son gecesini geçince yenisine göç edersin.'}${menude ? ' Kaydını yitirdiysen istediğin diyardan da başlayabilirsin.' : ''}</p><div class="dylar">${DIYAR.slice(1).map(d => { const b = d.no < no || tur > 0 && d.no !== no, s = d.no === no; return `<div class="${s ? 'bu' : b || menude ? 'bit' : 'kil'}"><i style="background-image:url(${diyarRes(d.no)})"></i><p><b>${d.no}. ${d.ad}</b>${s ? `${S ? `${S.day}. gündesin. ` : ''}${d.alt}.` : b ? `Geçildi. ${d.alt}.` : `${d.alt}.${d.no === no + 1 ? ' Sıradaki diyar.' : menude ? '' : ' Kilitli.'}`}</p>${menude && !s && d.no > 1 ? `<button class="dug sade kucukd" data-n="${d.no}">Başla</button>` : ik(s ? 'bayrak' : b ? 'tik' : 'kilit')}</div>`; }).join('')}</div>`); return new Promise(r => { const bit = () => { this.ses.play('dugme'); this.kapa(e); r(); }; e.querySelector('.kapat').onclick = bit; e.onclick = async (q) => { if (q.target === e) return bit(); const n = +q.target.closest('[data-n]')?.dataset.n; if (!n) return; this.ses.play('dugme'); if (!await this.sor(`${DIYAR[n].ad} ile başlansın mı?`, `Yoldaşların, birkaç ustalık ve ${n - 1} yadigârla yeni bir köy kurarsın.${S ? ` Şimdiki oyunun (${no}. diyar, ${S.day}. gün) silinir.` : ''}`, 'Başla', 'Vazgeç')) return; await this.yolaCik(n); this.kayitB.diyar(n); }; });
  },
  yolaCik(n) { // sayfa yeniden açılırken görünen perde
    const e = this.ac(el(`<div class="tam gocek yol"><div class="kapak" style="background-image:url(${diyarRes(n)})"></div><div class="gic"><h2>Yola çıkılıyor…</h2><p>${DIYAR[n].ad} uzakta değil.</p></div></div>`)); setTimeout(() => { if (e.isConnected) e.querySelector('.gic p').textContent = 'Sayfa kendiliğinden açılmazsa oyunu kapatıp yeniden aç. Kaydın hazır, yeni diyardan sürer.'; }, 7000); return bekle(700);
  },
};
