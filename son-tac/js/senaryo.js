// Hikâye, öğretici ve görev yönetmeni
import * as D from './veri.js';
import { POI, HALF } from './dunya.js';
import { BOLGE, BID } from './bolge.js';
import { BIK } from './arayuz.js';
import { ik } from './ikon.js';
import { NEWGAME } from './oyun.js';
import { NO, W, diyarBasi } from './diyar.js';
import { kuralNe, kalipAdi } from './diyarveri.js';
import { kuralBilgi } from './goc.js';
import { Akis } from './diyarakis.js';
import { defter, DENEME } from './defter.js';

const hyp = Math.hypot, bekle = (s) => new Promise(r => setTimeout(r, s * 1000)), rnd = (a, b) => a + Math.random() * (b - a);
const GECTI = Symbol('gece'); // gün bitince yarım kalan görevleri keser
const SIRA = ['ocak', 'surN', 'demirci', 'kule2', 'ev1', 'ev2', 'b_altin', 'kisla', 'oduncu', 'pazar', 'surE', 'kuleE', 'maden', 'b_koru', 'surW', 'kuleW', 'b_tas', 'kule1', 'mancinik', 'b_eski', 'anit', 'kale', 'asevi', 'degirmen', 'ev3', 'b_buz', 'b_guney'];

const GIRIS = [
  ['hikaye1', 'Bin yıl boyunca Kor Diyarı’nı tek bir ateş ısıttı: Ulu Ocak.'],
  ['hikaye2', 'Sonra Kemik Kral uyandı. Ocağı söndürdü. O günden beri kar durmadı.'],
  ['kapak', 'Baban külün içinden tek bir kor çıkardı ve sana uzattı. Artık genç kral sensin.'],
];
const SON = [
  ['hikaye4', 'O sabah kar ateşe direnmedi. Kendiliğinden eridi.'],
  ['hikaye1', 'Alaz gitti. Siyah tacı da onunla eridi. Geriye son bir taç kaldı, bir de sönmeyen bir ocak.'],
  ['hikaye1', 'Ateş saklanmaz. Paylaşılır.'],
];
// Sabah konuşmaları
const SABAH = {
  2: [['ece', 'Günaydın kralım. Köylüler kapına bir kese altın bırakmış. Her sabah getireceklermiş.'], ['aras', 'O altınla ocağı büyütelim. Kar çekildikçe yeni yapılara yer açılır.'], ['ece', 'Bir de sur dikelim. Bu gece daha kalabalık gelecekler, yayım yetmez.'], ['ece', 'Yapıların üstüne dokun, güçlerini gör. Yeşil ok varsa oradan geliştirebilirsin.']],
  3: [['ece', 'Kuzeydoğudaki yıkıntıdan bütün gece bir şarkı geldi.'], ['aras', 'Yaşayan biri mi?'], ['ece', 'Yaşıyor. Ama çok kötü söylüyor. Gidip kurtaralım, hiç değilse sussun.']],
  4: [['boran', 'Karda iz buldum! Bu gece doğudan da gelecekler.'], ['aras', 'Tek kapıyı tutmak artık yetmez. Doğuya da kule ve sur lazım.'], ['boran', 'Taş kaleyi ayakta tutar, çorba adamı. Sen taşı getir, gerisi kolay.']],
  5: [['ece', 'Yer titriyor. Çok ağır bir şey yürüyor.'], ['boran', 'Kemik Yüzbaşı. Bizim köyü o yıktı. Balyozu bir vurursa surun gider.'], ['aras', 'O hâlde balyozuna yakışır bir sur örelim.']],
  6: [['ece', 'Yüzbaşının dediği aklımdan çıkmıyor. “O çok üşüyor.” Kim?'], ['aras', 'Bilmiyorum. Ama batıdaki tapınakta, buzun içinde kor rengi bir ışık gördüm.'], ['ece', 'Kor rengi mi? Demek orada ateşi bilen biri var.']],
  7: [['mira', 'Karın fısıltısını duyuyor musunuz? Bizi sayıyorlar.'], ['boran', 'Saysınlar. Ben de onları sayıyorum. Kırk ikide uyuyakaldım.'], ['mira', 'Kalabalık geldiklerinde uzaktan vurmalıyız. Bir mancınık işimizi görür.']],
  8: [['mira', 'Hatırladım, Aras. Kemik Kral’ın bir adı var: Alaz.'], ['aras', 'Olamaz. Alaz bu tacı takan ilk kral. Bin yıldır onun torunlarıyız.'], ['mira', 'Ulu Ocak’ı yakan da oydu. İlk kral, son krala savaş açtı.'], ['ece', 'Kendi yaktığı ateşi neden söndürsün ki?'], ['mira', 'Söndürmek istemedi. Uzandı, ateş elinde söndü. Neden uzandığını ben de bilmiyorum.']],
  9: [['boran', 'Bu gece kalabalıklar. Karın rengi bile değişti.'], ['aras', 'Köy de kalabalık artık, Boran. İlk gece Ece’yle iki kişiydik.'], ['boran', 'İki kişiye kazan bile kurulmaz. Böylesi güzel.']],
  10: [['mira', 'Bu gece Buz Cadısı gelecek. Onu tanıyorum.'], ['aras', 'Nereden?'], ['mira', 'Bana ateşi o öğretti. Sonra Alaz’ın peşinden buza yürüdü.'], ['ece', 'Yanındayız Mira. Hepimiz.']],
  11: [['mira', 'Öğretmenim şafakla birlikte eridi. Son sözü Alaz’ın mezarıydı.'], ['ece', 'Mezarlık köprünün ötesinde. Üç gecedir orada bir gölge görüyorum, hayal sanmıştım.'], ['boran', 'Ölülerden biri olmasın?'], ['ece', 'Ölüler pusuda beklemez. Köprüyü açtım, gidip soralım.']],
  12: [['ece', 'Üç yandan geliyorlar da güneyden niye hiç gelmiyorlar?'], ['kuzgun', 'Ölüler akan suyu geçemez. Mezarlık o yüzden öte yakada.'], ['aras', 'Ya günlük? Okuyabildin mi?'], ['kuzgun', 'Ateşin ışığına tuttum. Yazı silik, tek bir cümle seçiliyor: “Bir gece daha.” Sayfalarca hep bu.']],
  13: [['kuzgun', 'Silik sayfaları da çözdüm. Dinleyin.'], ['gunluk', 'Oğluma ateşin yarısını verdim. Öbür yarısını sakladım, vermeye kıyamadım.'], ['gunluk', 'Bir gece daha ısınayım dedim. Sonra bir gece daha. Köz küçülüyor. Ellerim titriyor.'], ['mira', 'Kor paylaşıldıkça büyür, saklandıkça söner. Bu kış onun kışı.'], ['aras', 'Demek o bir canavar değil. Üşüyen yaşlı bir adam.'], ['aras', 'Babam koru bana uzattığında elleri donmuştu. Kendine saklamadı. Verdi.']],
  14: [['boran', 'Çorba hazır! Kırk gün düşledim, on bir günde pişirdim. Herkese bir kaşık.'], ['kuzgun', 'Tuzlu.'], ['boran', 'Sevinçten ağladım, içine damladı. İç şunu.'], ['kuzgun', 'Ufukta bir beyazlık var. Yarına burada olurlar.'], ['ece', 'Yarın ne olursa olsun, bu ocağın başında bir aile oturuyor. Unutma kralım.']],
  15: [['ece', 'Ufuk bembeyaz. Bu kez hepsi geliyor. Kemik Kral da başlarında.'], ['aras', 'Onu yenmeyeceğim. Isıtacağım.'], ['mira', 'Önce seni dinleyecek kadar yorulmalı. Bin yıllık soğuk kolay çözülmez.'], ['boran', 'Yormak mı? Ben o işin ustasıyım!']],
  16: [['ece', 'Vadi yemyeşil. Alaz gitti ama ordusu hâlâ üşüyor. Işığı gören bize yürüyecek.'], ['aras', 'O zaman nöbet sürüyor. Yaşayanı ısıtır, ölüyü uykusuna yollarız.']],
};
// Sonsuz Nöbet’te gün aşırı kısa sohbetler
const SOHBET = [
  [['boran', 'Dün gece kaç tane saydın?'], ['kuzgun', 'Saymadım. Sen uyuyordun.'], ['boran', 'Dinleniyordum. İkisi ayrı şey.']],
  [['mira', 'Köyden bir çocuk ateş yakmayı öğrenmek istiyor.'], ['aras', 'Öğret. Bilen ne kadar çoksa o kadar az üşürüz.']],
  [['kuzgun', 'Mezarlıkta boş mezar kalmadı. Alaz’ınki de kapandı.'], ['aras', 'Taşına ne yazdın?'], ['kuzgun', '“Isındı.”']],
  [['boran', 'Şarkıma yeni bir dörtlük ekledim.'], ['ece', 'Söylemeyeceğine söz vermiştin!'], ['boran', 'Söz vermem demiştim. Aynen öyle demiştim.']],
  [['mira', 'Kar bu sabah hiç fısıldamadı.'], ['ece', 'Bu ne demek?'], ['mira', 'Hiçbir şey. Artık yalnızca kar demek.']],
  [['ece', 'Sabah yuvasına dönen bir leylek gördüm.'], ['boran', 'Leylek mi? Güzel olur onun…'], ['ece', 'Boran!'], ['boran', 'Yuvası! Yuvası güzel olur, diyecektim.']],
];
const DUSTU = { // kahraman düşünce, sırayla
  ece: ['Vuruldum… Sabaha toparlanırım.', 'Yayım kırıldı. Sabaha yenisini yaparım.', 'Siz devam edin, ben buradan gözlerim.'],
  boran: ['Biraz… uzanıyorum. Çorba pişince uyandırın.', 'Beş dakika… Sonra yine ben.', 'Dizlerim tutmadı. Siz gidin, ben yetişirim.'],
  mira: ['Ateşim söndü. Sabah döneceğim.', 'Kıvılcımım bitti. Beni ocağa götürün.', 'Buz kolumu tuttu… Şafakta çözülür.'],
  kuzgun: ['Gölgeye çekiliyorum.', 'Yakalandım. Bir kez olur.', 'Gölgeler bu gece kısa kaldı.'],
};
const GECE_IPUCU = {
  15: ['mira', 'Onu yıkmak yetmez. Yorulunca yanına git, seni görsün.'],
  1: ['ece', 'Hepsi kuzeyden geliyor. Yolun ağzında dur, kule sana yardım eder.'], 3: ['ece', 'Okçuları da var! Yerinde durma, hareket et.'], 4: ['boran', 'Doğuyu unutma! Kenardaki kurukafa düşmanın yönünü gösterir.'], 6: ['mira', 'Zırhlılar yavaş ama sert vurur. Uzaktan erit onları.'], 7: ['ece', 'Üç yönden geliyorlar. Ocağa yakın dur, nereye gerekirse oraya koş.'], 8: ['mira', 'Buz büyücüleri uzaktan vurur. Önce onları indir!'],
};
const KURULDU = {
  surN: ['ece', 'İşte bu! Onlar kapıda oyalanırken sen vur.'], demirci: ['ece', 'Demirciye yaklaş ya da dokun. Altınla silahın güçlenir.'], ev2: ['ece', 'Bir aile daha yerleşti. Artık iki işi aynı anda yapabiliriz!'], ev3: ['ece', 'Konak doldu. Üç usta ekibimiz var artık.'], kisla: ['boran', 'İlk askerler geldi! Kışla arada yenisini yetiştirir. Ordu düğmesine dokun, yerlerini sen seç.'], pazar: ['ece', 'Pazar kuruldu! Altınla odun ve taş al, fazlasını sat.'], oduncu: ['ece', 'Marangoz işe başladı. Sen başka iş yaparken de odun gelecek.'], maden: ['boran', 'Taş madeni çalışıyor! Sen gezerken de taş birikir.'], asevi: ['boran', 'Aşevi! Nihayet! Artık herkes yavaş yavaş iyileşir.'], mancinik: ['mira', 'Mancınık kalabalığı sever. Sürünün ortasına nişan alır.'], kale: ['ece', 'Bir kale. Gerçek bir kale. Aras, başardık.'], kule2: ['ece', 'İki kule, iki kat ok.'], surE: ['boran', 'Doğu artık kapalı. Kapıyı da biz bekleriz.'], surW: ['mira', 'Batı suru rüzgârı da kesti. Güzel.'],
  b_altin: ['ece', 'Altın madeni çalışıyor. Bak, vadiye bahar da geldi!'], b_koru: ['boran', 'Kereste kampı kuruldu. O ağaçların her biri bir ev eder!'], b_tas: ['boran', 'Derin maden açıldı! Artık taş derdimiz azalır.'], b_eski: ['mira', 'Eski kralların madeni yeniden işliyor. Hem altın hem taş.'], b_buz: ['mira', 'Kristaller şarkı söylüyor. Bize hem taş hem altın verecekler.'], b_guney: ['kuzgun', 'Bağ evi hazır. Kışın ortasında sonbahar. Garip ama güzel.'],
};

export class Senaryo {
  constructor(g, ui, ses, H = null) { // H: diyarın hikâyesi (hikaye/d2–d6); ilk diyarınki bu dosyada
    Object.assign(this, { g, ui, ses, H, GECTI }); this.nesil = 0; this.t = 0; this.okS = 0; this.son = {}; const F = () => g.S.flags;
    // gündüz saati konuşma, görev sahnesi ve pencerelerde durur; kurtarma bitmeden gece gelmez
    document.addEventListener('pointerdown', () => { this.bekler = false; const n = this.donus; if (n) { this.donus = null; setTimeout(() => { if (ui.bn === n) ui.balonBit(); }, 3500); } }, true); g.sahne = () => ui.modal > 0 && !g.serbest; // kayıt açılınca saat ilk dokunuşa kadar bekler; sahnelerde dünyadaki çubuklar gizlenir
    g.saatDur = () => !!(ui.modal || this.bekler || this.mesgul || this.ilkgun || this.finalde || !g.S.flags.ilk || (this.kurtarma && g.kalan() < 50));
    g.ekoDur = () => ui.modal || this.bekler ? 2 : this.kurtarma && g.kalan() < 50 ? 1 : 0; // 2: her şey durur (konuşma), 1: yalnız kendiliğinden gelen kaynak durur (saat kurtarmayı bekliyor)
    ui.dokunAcik = () => !!(g.S?.flags.ilk && !this.ilkgun && !this.finalde && !this.mesgul && ['gunduz', 'aksam', 'gece'].includes(g.phase));
    ui.onSaat = async () => { if (g.phase !== 'gunduz' || ui.modal) return; if (this.kurtarma) { ui.balon('ece', 'Önce onu kurtaralım. Akşam olmadan köyde oluruz.', 4); return; } if (await ui.geceLevha() && g.phase === 'gunduz') this.geceyeGec(); };
    ui.onHedef = (x, z, ad) => { this.hedef = { x, z, ikon: 'bayrak', yazi: `${ad} yolunu izle`, t: 120 }; };
    g.on('gunBitti', () => this.geceyeGec()); g.on('aksamYakin', (s) => { if (s > 20) ui.balon('ece', hyp(g.king.x, g.king.z) > 30 ? 'Hava kararıyor. Köye dönme vakti!' : 'Hava kararıyor. Birazdan gelirler, hazırlan.', 5); else ui.bildir('Gece geliyor', ik('ay')); });
    g.on('geceBekler', () => { if (!ui.modal && !this.mesgul) ui.balon('ece', 'Hazırlığın bitince saate dokun, geceyi sen başlat.', 6); });
    g.on('gokTasi', (x, z) => { ui.balon('ece', 'Gökten bir kaya düştü! İçi taş dolu, git kaz.', 6); if (!this.hedef) this.hedef = { x, z, ikon: 'tas', yazi: 'Gök taşını kaz', t: 70, bitti: () => !g.w.gok.alive }; });
    g.on('tukendi', (t) => { if (F().o_tuken || this.ilkgun || ui.modal || t.T.k === 'g') return; F().o_tuken = 1; ui.balon('ece', 'Burası bitti. Doğa yerinde saymaz: yenisi başka bir yerde çıkar.', 5); });
    g.on('araba', (o) => { ui.kazanc(g.king.x, 2.6, g.king.z, o); if (!F().o_araba) { F().o_araba = 1; ui.balon('ece', 'Terk edilmiş bir araba! Yolda gördükçe karıştır, içi boş olmaz.', 5); } });
    g.on('askerDustu', () => { if (this.gc) this.gc.asker++; if (this.uyari === g.S.day) return; if (this.bagir(g.S.heroes.boran ? 'boran' : 'ece', 'Askerlerimiz düşüyor! Kışla yenisini yetiştirene kadar dayanın.', 'asker', 25)) this.uyari = g.S.day; });
    g.on('surYari', (k) => { this.bagir('ece', `${D.YON[k]} suru yarıya indi! Oraya koş!`, 'yari' + k, 20); }); g.on('iceri', (l) => { this.bagir('ece', `${{ N: 'Kuzeyden', E: 'Doğudan', W: 'Batıdan' }[l] || 'Kapıdan'} içeri girdiler! Ocağa yürüyorlar!`, 'iceri', 20); });
    g.on('kemikBekler', (u) => { this.kb = u; if (!g.kingDown) this.bagir(g.S.heroes.mira ? 'mira' : 'ece', H ? H.final.yoruldu : 'Alaz yoruldu! Yanına git, seni görsün.', 'bekler', 9); });
    ui.onSoz = (k) => { // konuşan, karşısındakine bakar ama yüzü kameradan kaçmaz
      const q = this.sozler, u = !k ? null : k === 'aras' ? g.king : ['alaz', 'cadi', 'yuzbasi'].includes(k) || H?.soguk.includes(k) ? g.bossU : g.units.find(u => (u.hero === k || u.kisi === k) && !u.dead && !u.hide); if (!k) { this.sozler = null; g.soz = null; return; } if (!u) { g.soz ||= []; return; }
      const o = q?.o === u ? q.p : q?.o; this.sozler = { o: u, p: o }; const don = (u, h) => { let a = h ? Math.atan2(h.x - u.x, h.z - u.z) : u.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); return { u, ry: Math.max(-.85, Math.min(.85, a)) }; }; const es = o || (u === g.king ? null : g.king); if (es) u === g.king ? g.ayir(u, es, 1.8) : g.ayir(es, u, 1.8); g.soz = [don(u, es), ...(o ? [don(o, u)] : u === g.king ? [] : [don(g.king, u)])]; };
    ui.onGorev = () => { // şeride dokununca: geliştirme görevinde levha açılır, toplama görevinde kamera yeri gösterip döner
      const o = this.sonO, k = g.king; this.okS = 9; if (!g.S) return; if (!o || ui.modal || g.cs || this.mesgul) return; if (o.f) return o.f(); if (o.yapi && !o.say && (g.S.b[o.yapi] || g.insada(o.yapi)) && ui.dokunAcik()) return ui.yapi(o.yapi);
      const h = o.hedef; if (h && hyp(h[0] - k.x, h[1] - k.z) > 8 && !g._E?.some(u => !u.asleep && hyp(u.x - k.x, u.z - k.z) < 14)) this.calis(this.bak(h[0], h[1] + 1, 1.05, 1.1)); };
    ui.onBeceri = (h) => { ui.isaretle(h, false); F()['o_' + h] = 1; if (this.isaret === h) { this.isaret = null; ui.balonKapat(); } };
    g.on('phase', (p) => this.evre(p)); g.on('nightWon', () => this.calis(this.sabah())); g.on('lost', () => this.calis(this.kayip())); g.on('boss', (u) => this.calis(H ? this.patronD(u) : this.patron(u))); g.on('bossDead', (u) => { this.olen = u.ty; }); g.on('kemikDiz', (u) => this.calis(H ? this.finalD(u) : this.final(u)));
    ui.gocAcik = () => this.gocAcik(); ui.onGoc = () => this.calis(this.goc()); g.on('kural', (k) => { const K = kuralBilgi(k); if (K && !g.S.flags['k_' + k + g.S.day]) { g.S.flags['k_' + k + g.S.day] = 1; g.after(7, () => g.phase === 'gece' && !H?.ipucu[g.S.day] && ui.balon(NO === 5 ? 'kuzgun' : 'mira', K.ac, 7, { yol: 1 })); } });
    g.on('build', (id, lv) => { this.oneri = null; if (this.ilkgun) return; g.save(); const k = H?.kuruldu[id] || KURULDU[id]; const b = D.BUILD[id], uzak = hyp(g.king.x - b.x, g.king.z - b.z) > 16; if (uzak || lv > 1) ui.bildir(lv > 1 ? `${b.ad} ${lv}. seviyede` : `${b.ad} hazır`, ik(lv > 1 ? 'yukari' : 'tik')); if (id === 'ocak' && lv > 1) { if (g.phase === 'gunduz' && !ui.modal && !this.mesgul && !uzak && !g._E?.some(u => !u.asleep)) this.calis(this.bak(0, 0, lv > 2 ? 1.5 : 1.3)); if (g.phase === 'gunduz') ui.duyuru('Ocak büyüdü', D.BUILD.ocak.ne[lv - 1], { s: 2.8 }); } else if (lv === 1 && k && g.phase === 'gunduz') ui.balon(g.S.heroes[k[0]] || H && this.burada(k[0]) ? k[0] : 'ece', k[1], 7); });
    g.on('insaat', (id, lv, sira) => { this.oneri = null; const F = g.S.flags; if (!this.ilkgun) g.save(); if (sira && !F.o_sira) { F.o_sira = 1; ui.balon('ece', 'Bütün ustalar meşgul, bu iş sıraya girdi. Her yeni ev bir usta ekibi daha getirir.', 7); } else if (!F.o_insa) { F.o_insa = 1; ui.balon('ece', this.ilkgun ? 'Haydi, el birliğiyle! Yanında durursan iki kat hızlı biter.' : 'Ustalar işe koyuldu. Yanlarında durursan iki kat hızlı biter.', 6); } });
    g.on('hint', (t) => ui.balon('ece', t + '.', 4)); g.on('wallDown', (k) => { if (this.gc) this.gc.sur[k] = 1; }); g.on('wallDown', (k) => this.bagir('ece', `${D.YON[k]} suru yıkıldı! O tarafı kolla!`, 'sur', 3)); g.on('hearthHit', () => this.bagir('ece', 'Ocağa ulaştılar! Geri dön, onu koru!', 'ocak', 14)); g.on('lowhp', () => this.bagir('ece', 'Canın azaldı! Geri çekil, biraz nefes al.', 'can', 16)); g.on('kingDown', () => this.bagir('ece', 'Kral düştü! Dayanın, birazdan ayağa kalkar.', 'dus', 2)); g.on('heroDown', (h) => { const n = F().dus = (F().dus || 0) + 1; this.bagir(h, h === 'boran' && g.S.day === D.LAST ? 'Dizlerim tutmadı… Siz durmayın!' : h === 'boran' && g.S.day > 14 && n % 3 === 0 ? 'Biraz… uzanıyorum. Çorbam soğumasın.' : DUSTU[h][n % 3], 'h' + h, 2); });
    g.on('chest', (c) => ui.kazanc(c.x, 2.6, c.z, { g: c.gold, s: c.s || 0 }));
  }
  bagir(k, t, ad, ara, onem = ['sur', 'ocak', 'kral', 'bekler'].includes(ad) ? 3 : ad === 'iceri' || ad.startsWith('yari') ? 2 : 1) { const n = performance.now() / 1000; if (n - (this.son[ad] ?? -99) < ara || this.ui.modal || this.isaret) return false; this.son[ad] = n; this.ui.balon(k, t, 6, { acil: onem }); return true; }
  async bak(x, z, zoom = 1.2, sn = 1.7) { const d = this.ui.perdeSiz(); try { await this.g.pan(x, z, zoom, .8); await this.w(sn); } finally { this.g.release(); d(); } }

  w(sn) { const n = this.nesil; return bekle(sn).then(() => { if (n !== this.nesil) throw GECTI; }); }
  calis(f) { return f.catch(e => { if (e !== GECTI) throw e; }); }
  dur() { this.nesil++; this.g.onBak = 0; const q = this.q; this.q = null; q?.x(GECTI); this.isaret = null; this.hedef = null; this.kb = null; this.gc = null; this.bekler = false; this.oneri = null; this.kurtarma = false; this.mesgul = false; this.finalde = false; this.ilkgun = false; this.g.guide = null; this.g.cs = null; this.ui.hudGoster(true); this.ui.sifirla(); }

  // ---------- görev motoru ----------
  gorev(o) { const n = this.nesil; return new Promise((r, x) => { this.q = { ...o, r, x, n }; this.t = 0; }); }
  kur(id) { // gereken kaynağı toplat, sonra kurdur
    const g = this.g, b = D.BUILD[id], lv0 = g.S.b[id] || 0; return this.gorev({ dinamik: () => this.yol(id), bitti: () => (g.S.b[id] || 0) > lv0, kurma: id, ad: b.ad });
  }
  yol(id) { // yapı için eksik kaynağı toplat, tamamsa kurdur ya da geliştirt
    const g = this.g, R = g.S.res, b = D.BUILD[id]; if (b.bolge && !g.S.b[id] && g.bekcili(b.bolge)) return { ikon: 'kafa', yazi: `${b.ad}: bekçileri yen`, hedef: [b.x, b.z, 3] }; const L = g.insada(id) ? [0, 0, 0] : g.left(id), lv = g.S.b[id] || 0, eks = L.map((v, i) => v - R['wsg'[i]]), pay = (i) => [Math.min(Math.floor(R['wsg'[i]]), L[i]), L[i]]; if (eks[0] > 0) return { ikon: 'odun', yazi: `${b.ad} için odun`, say: pay(0), hedef: this.agac(), yapi: id }; if (eks[1] > 0) return { ikon: 'tas', yazi: `${b.ad} için taş`, say: pay(1), hedef: this.kaya(), yapi: id }; if (eks[2] > .5) return { ikon: 'altin', yazi: `${b.ad} için altın`, say: pay(2), hedef: this.altin(), altin: 1, yapi: id };
    const q = g.insada(id); if (q) return { ikon: 'cekic', yazi: `${b.ad} yapılıyor, yanında dur`, hedef: [...(b.wall ? b.pad : [b.x, b.z + b.r + 1]), 3.4], yapi: id }; const [x, z] = b.wall ? b.pad : lv ? [b.x, b.z + b.r * .4] : g.padPos(id); return { ikon: BIK[id] || id, yazi: `${D.belirt(b.ad)} ${lv ? 'geliştir' : 'kur'}`, hedef: [x, z, lv ? 4.2 : 1.8], yapi: id };
  }
  enYakin(L, f) { const g = this.g, k = g.king; let b = null, m = 1e9; for (const t of L) { if (!t.alive || (t.bolge !== 'vadi' && !g.acik(t.bolge)) || (f && !f(t))) continue; let d = hyp(t.x - k.x, t.z - k.z); if (d < m) { const [a, c] = g.yol(k, t.x, t.z); if (a !== t.x || c !== t.z) d = hyp(a - k.x, c - k.z) + hyp(a - t.x, c - t.z) + 3; } if (t.z > 16.5) d += 60; if (d < m) { m = d; b = t; } } return b && { b, m }; }
  hedefle(ad, L, uz, h) { const T = this[ad], k = this.g.king; if (T?.b.alive && hyp(T.b.x - k.x, T.b.z - k.z) < uz) return [T.b.x, T.b.z, h(T.b)]; const y = this[ad] = this.enYakin(L); return y && [y.b.x, y.b.z, h(y.b)]; }
  agac() { return this.hedefle('ag', this.g.w.trees, 12, (t) => t.T.h); }
  kaya() { return this.hedefle('ky', this.g.w.rocks, 14, (t) => t.T.h); }
  altin() { return this.hedefle('al', this.g.w.altinlar, 40, (t) => t.T.h); }
  tick(dt) {
    const g = this.g, ui = this.ui, k = g.king; if (!g.S || !k) return; this.okS -= dt; this.t -= dt; if (this.t > 0) return; if (this.bekler && (g.joy.x || g.joy.y)) this.bekler = false; this.t = .12; const S = g.S;
    // çevre sesleri
    const d = hyp(k.x, k.z), soguk = Math.max(0, Math.min(1, (d - g.warmTo + 3) / 5)); this.ses.ambient('ruzgar', (S.b.ocak ? .12 + .88 * soguk : 1) * (S.flags.bitti ? .2 : 1)); this.ses.ambient('ocak', S.b.ocak && g.phase !== 'yenilgi' ? Math.max(0, 1 - d / 10) : 0); if (g.phase === 'gunduz' && soguk < .3 && S.b.ocak && Math.random() < .012) this.ses.play('kus', .3 + Math.random() * .5);
    if (this.isaret && (this.isaret === 'kral' ? S.charge < 1 : g[this.isaret]?.sk > 0)) ui.onBeceri(this.isaret); if (this.isaret === undefined || g.phase === 'gece') this.beceriOgret();
    if (!S.flags.o_hiz && S.day > 1 && g.phase === 'gunduz' && S.saat > g.gunBoy() * .45 && !ui.modal && !this.mesgul && !this.kurtarma && !ui.bn?.isConnected) { S.flags.o_hiz = 1; ui.balon('ece', 'İşimiz bittiyse saatin yanındaki 2× düğmesine dokun, akşam erken gelsin. Yalnız saat hızlanır.', 7); const h = ui.$.hiz; h.classList.add('parlat'); setTimeout(() => h.classList.remove('parlat'), 7000); }
    const q = this.q; if (q) {
      if (q.bitti()) { this.q = null; g.guide = null; const o = q.dinamik ? this.sonG : { ikon: q.ikon, yazi: q.yazi }; if (o) ui.gorev({ ...o, say: null, tamam: true }); this.ses.play('altin', .8, 1.2); this.t = .9; q.r(); return; }
      const o = q.dinamik ? q.dinamik() : { ikon: q.ikon, yazi: q.yazi, say: q.say?.(), hedef: typeof q.hedef === 'function' ? q.hedef() : q.hedef }; if (!q.dinamik || !o.say) this.sonG = o; if (q.dinamik && !o.say) this.sonG = o; ui.gorev(o); this.sonO = o; g.guide = o.hedef || null; return;
    }
    // gece yaklaşınca uzaktaysan önce köye dön
    const kal = g.phase === 'gunduz' && S.day > 1 && !this.mesgul && !this.kurtarma && ui.gunAcik && !g.geceTutan() ? g.kalan() : 99, uz = hyp(k.x, k.z); if (kal >= 40) this.eve = 0; else if (uz > 24) this.eve = 1; else if (uz < 13 && (this.eve || kal < 20)) this.eve = 2; // köye varınca “kapıda bekle”ye döner, gece başlayana kadar değişmez
    if (this.eve) { const o = this.sonO = this.eve < 2 ? { ikon: 'yuva', yazi: 'Köye dön, gece geliyor', hedef: [0, 4, 3], f: () => ui.koyeDon() } : { ikon: 'kule', yazi: 'Kapıda bekle, gece geliyor', hedef: [0, -HALF + 4.5, 2], f: () => ui.onSaat() }; ui.gorev(o); g.guide = this.eve > 1 && hyp(k.x, k.z + HALF - 4.5) < 5 ? null : o.hedef; return; }
    if (g.phase === 'gece' && this.kb) { const u = this.kb; g.guide = u.dead || u.yield || this.finalde ? (this.kb = null) : [u.x, u.z, 6]; if (this.kb) ui.gik = this.H ? 'kafa' : 'kemikkral'; return; }
    const H = this.hedef; if (H && g.phase === 'gunduz' && !this.mesgul) { H.t -= .12; if (H.bitti ? H.bitti() || H.t < 0 : hyp(k.x - H.x, k.z - H.z) < 5 || H.t < 0) { this.hedef = null; g.guide = null; } else { g.guide = [H.x, H.z, 2.6]; ui.gorev(this.sonO = { ikon: H.ikon, yazi: H.yazi, hedef: g.guide, f: H.f }); return; } }
    if (!ui.gunAcik || g.phase !== 'gunduz' || this.mesgul) { ui.gorev(null); g.guide = null; return; } this.oner();
  }
  oner() { // hikâye görevi yokken en mantıklı adımı göster
    const g = this.g, ui = this.ui, S = g.S; if (g._E?.some(u => !u.asleep && hyp(u.x - g.king.x, u.z - g.king.z) < 14)) { g.guide = null; return; }
    // önce ocak ve yeni yapılar, sonra geliştirmeler; altını yeten ilk iş önerilir
    const A = SIRA.filter(id => { if (g.insada(id)) return false; if (g.pads[id]) return true; if (!S.b[id]) return false; const o = g.durum(id); return !o.son && !o.kilit; }), puan = (id) => id === 'ocak' ? -1 : (S.b[id] || 0) * 10; A.sort((a, b) => puan(a) - puan(b)); const uy = (id) => { const o = this.yol(id); return !o.altin && S.res.g >= g.left(id)[2] ? o : null; }; let o = null;
    const yk = S.day > 6 && ['N', 'E', 'W'].find(k => S.b['sur' + k] && (S.wall[k] || 0) < g.wallMax(k) * .75); if (yk) { const f = g.onarFiyat(yk), q = D.BUILD['sur' + yk]; o = S.res.s >= f ? { ikon: 'sur', yazi: `${D.belirt(q.ad)} onar`, hedef: [...q.pad, 3.4], yapi: q.id || 'sur' + yk } : { ikon: 'tas', yazi: 'Surları onarmak için taş', say: [Math.floor(S.res.s), f], hedef: this.kaya() }; }
    else if (this.oneri && A.includes(this.oneri)) { o = this.yol(this.oneri); if (o.altin && !o.hedef) o = null; } if (!o) { this.oneri = null; for (const id of A) if ((o = uy(id))) { this.oneri = id; break; } } // önerilen iş bitene kadar değişmez; başka bir şey kurulunca yeniden seçilir
    if (!o) { const c = (g.chests || []).find(c => !c.open && !c.bolge); if (c && S.day < 6) o = { ikon: 'sandik', yazi: 'Sandığı ele geçir', hedef: [c.x, c.z, 2.4] }; else if (A.length) { let m = 1e9; for (const id of A) { const q = this.yol(id), f = g.left(id)[2] - S.res.g; if (q.altin && f < m) { m = f; o = q; } } if (o && !o.hedef) o = null; } } if (!o && this.gocAcik()) o = { ikon: 'yol', yazi: 'Yeni bir diyara göç et', f: () => ui.onGoc() }; if (!o) { ui.gorev(null); g.guide = null; return; }
    if (o.ikon === 'tas' && !S.flags.g_tas) { S.flags.g_tas = 1; ui.balon('ece', 'Taş lazım. Büyük kayaların yanında dur, kazman işini görür.', 7); this.okS = 12; }
    ui.gorev(o); this.sonO = o; if (hyp(g.king.vx, g.king.vz) > .5) this.durT = 0; else if ((this.durT = (this.durT || 0) + .12) > 5) this.okS = 7; g.guide = (S.day <= 4 || this.okS > 0) ? o.hedef || null : null; // duraksayana yolu yeniden göster
  }
  beceriOgret() { // yeni açılan becerinin düğmesini ilk savaşta işaretle
    const g = this.g, F = g.S.flags; if (this.isaret || !g._E?.length || this.ui.modal || g.phase !== 'gece') return; if (!g.cluster(4)) return; const M = { ece: ['ece', 'Ok Yağmuru hazır! Resmime dokun, gökten ok yağsın.'], boran: ['boran', 'Yer Sarsıntısı! Resmime dokun da yer inlesin!'], kral: ['ece', 'Kor doldu! Düşman yaklaşınca ateş düğmesine dokun.'], mira: ['mira', 'Kor Yağmuru hazır. Resmime dokunman yeter.'], kuzgun: ['kuzgun', 'Bir dokun, gerisini gölgeler halleder.'] };
    for (const h in M) if (!F['o_' + h] && (h === 'kral' ? F.skill && g.S.charge >= 1 : F['y_' + h] && g[h] && !g[h].dead && !(g[h].sk > 0))) { if (h !== 'kral' && g.kendi !== false && g.gorevi(h) >= 0) { F['o_' + h] = 1; this.ui.balon(h, `${D.HERO[h].yet} benden! Zamanı gelince kendim yaparım, istersen resmime sen dokun.`, 7, { yol: 1 }); return; } this.isaret = h; this.ui.isaretle(h, true); this.ui.balon(M[h][0], M[h][1], 12, { yol: 1 }); setTimeout(() => { if (this.isaret === h) { this.isaret = null; this.ui.isaretle(h, false); F['o_' + h] = 1; } }, 13000); return; }
  }

  // ---------- akış ----------
  geceyeGec() { const g = this.g, S = g.S; if (g.phase !== 'gunduz') return; S.erk = (S.erk || 0) + Math.max(0, g.kalan()); S.yarim = 1; g.save(); this.anlik = JSON.stringify(S); delete S.yarim; this.ui.balonKapat(); if (S.flags.skill && !S.flags.o_kral) S.charge = 1; g.startNight(); }
  evre(p) {
    const g = this.g, S = g.S; if (p === 'aksam') { this.nesil++; this.kurtarma = false; this.hedef = null; const q = this.q; this.q = null; q?.x(GECTI); g.guide = null; this.ui.gorev(null); this.ui.duyuru(S.day > D.LAST ? `${S.day}. nöbet` : `${S.day}. gece`, S.day === D.LAST ? this.H?.final.soz || 'Onu ısıt.' : this.kuralYazi(S.day) || ['Ocağa göz kulak ol.', 'Ateş sönmesin.', 'Şafağa kadar dayan.'][S.day % 3], { s: 2.4, soguk: true }); }
    if (p === 'gece') { this.gc = { k: S.kills, asker: 0, sur: {} }; this.kb = null; const i = (this.H?.ipucu || GECE_IPUCU)[S.day]; if (i && (!this.H || this.burada(i[0]))) g.after(1, () => this.ui.balon(i[0], i[1], 6, { yol: 1 })); }
    if (p === 'safak') { S.saf = 1; S.olen = this.olen; S.oz = this.ozetle(); this.puanla(); g.save(); this.isaret = null; for (const h of ['kral', 'ece', 'boran', 'mira', 'kuzgun']) this.ui.isaretle(h, false); this.ui.balonKapat(); }
  }
  ozetle() { // gecenin tek satırlık özeti: kart ekranında görünür, kayda da girer
    const g = this.g, S = g.S, c = this.gc; if (!c || S.day === D.LAST) return ''; const n = S.kills - c.k, sur = Object.keys(c.sur).map(k => D.YON[k].toLowerCase()), h = Math.round(g.hearthHp / g.hearthMax() * 100), L = []; if (sur.length) L.push(`${sur.length > 1 ? `${sur.slice(0, -1).join(', ')} ve ${sur.at(-1)} surları` : `${sur[0]} suru`} yıkıldı`); else if (S.b.surN) L.push('surlar dayandı'); if (c.asker) L.push(`${c.asker} asker düştü`); L.push(h > 99 ? 'ocak hiç yara almadı' : `ocak %${Math.max(1, h)} ayakta kaldı`); const y = L.join(', '); return `${n} ${NO > 1 ? 'düşman durduruldu' : 'iskelet uykusuna döndü'}${g.geceAltin ? `, ${g.geceAltin} altın bıraktı` : ''}. ${y[0].toLocaleUpperCase('tr')}${y.slice(1)}.`;
  }
  puanla() { // gecenin puanı Krallar Defteri'ne; aynı gece ikinci kez yazılmaz
    const g = this.g, S = g.S, c = this.gc, sur = Object.keys(D.YON).filter(k => S.b['sur' + k]).length, as = g.askerler?.().length || 0, R = defter.gece(S, { ocak: c ? g.hearthHp / g.hearthMax() : .8, sur: sur ? 1 - Object.keys(c?.sur || {}).length / sur : .5, asker: c?.asker ? as / (as + c.asker) : as ? 1 : .5, acele: (S.erk || 0) / (g.gunBoy() * .5), deneme: S.flags.yard || 0 }); delete S.erk; if (!R) return;
    S.pz = `<b>+${R.n.toLocaleString('tr')} puan${R.deneme ? ` (${R.deneme + 1}. denemede %${DENEME[Math.min(3, R.deneme)] * 100})` : ''}.</b> ${R.gecti ? `${R.gecti.ad} geride kaldı! ` : ''}${R.on ? `${R.sira}. sıradasın${R.gecti ? '' : `, ${R.on.ad} ${(R.on.p - defter.toplam()).toLocaleString('tr')} önde`}.` : 'Defterin en başındasın!'}`; g.emit('puan', R);
  }
  kuralYazi(n) { const K = NO > 1 && kuralBilgi(kuralNe(n)); return K ? `${K.ad}. ${K.kisa}.` : NO > 1 && n <= D.LAST ? kalipAdi(n) + '.' : ''; }
  async patron(u) {
    const g = this.g, ui = this.ui; if (this.finalde) return; const ilk = !g.S.flags['p_' + u.ty]; g.S.flags['p_' + u.ty] = 1; ui.balonKapat(); const d = ui.perdeSiz(true); this.ses.play(ilk ? 'gulme' : 'boynuz'); g.fxRun = true; g.egim = u.ty === 'cadi' ? .3 : .66; await g.pan(u.x * .95, u.z * .95 - .6, u.ty === 'cadi' ? .56 : .74, 1.1); ui.duyuru(u.ad || D.ENEMY[u.ty].ad, u.alt || { yuzbasi: 'Balyozu surları ezer', cadi: 'Ateşi öğretti, ateşi unuttu', kemikkral: 'İlk kral, son düşman' }[u.ty], { s: 2.4, soguk: true, as: 1 }); await this.w(2.2); if (this.finalde) return d(); if (ilk && u.ty === 'cadi') await ui.konus([['cadi', 'Küçük kıvılcımım. Hâlâ mı o sönük ateşin başındasın?'], ['mira', 'Bana ateşi sen öğrettin. Bırak da sana hatırlatayım.']], { dur: true }); if (ilk && u.ty === 'kemikkral') await ui.konus([['kemikkral', 'O kor benim, çocuk. Onu ben yaktım.'], ['aras', 'Biliyorum, Alaz. Gel de konuşalım.']], { dur: true }); g.fxRun = false; g.release(); d();
  }
  async veda(ty, h, L) { // yenilen komutanın son sözü: şafakta, kapının önünde, yüz yüze
    const g = this.g, ui = this.ui, k = g.king, q = g[h], E = D.ENEMY[ty], d = ui.perdeSiz(); let u; await ui.karart(() => { k.x = -1; k.z = -6.3; k.vx = k.vz = 0; if (q && !q.dead) { q.x = 1.7; q.z = -5.7; q.vx = q.vz = 0; g.stay = { [h]: [1.7, -5.7] }; } u = g.bossU = g.spawnUnit(E.m, 'E', .7, -9.3, { ty, sc: E.sc, r: 1, yield: true, idle: 'Sit_Floor_Idle', ...(NO > 1 ? { tk: E, renk: E.renk } : {}) }); g.egim = g.e.pitch = .62; g.cs = { x: .2, z: -7.4, zoom: .66, k: 1, dur: 1, fx: .2, fz: -7.4, fo: .66 }; });
    await this.w(.5); await ui.konus(L); g.fx.burst(u.x, 1.2, u.z, 34, { sp: 2.4, up: 5, l: 1.6, s0: .5, cell: 'glow', ad: 1, col: [[1, 1.9, 2.4], [3, 1.6, .5]], dr: 1.2 }); g.fx.light(u.x, u.z, 9, [1.6, 1.2, .6], 1.4); this.ses.play('buz', .6); u.gone = true; g.units = g.units.filter(e => e !== u); g.bossU = null; g.stay = {}; await this.w(1.1); g.release(); d();
  }
  async sabah() { // S.saf: 1 gece kazanıldı, 2 kart da seçildi; kapatılırsa buradan sürer
    const g = this.g, ui = this.ui, S = g.S, d = S.day; this.puanla(); this.olen ||= S.olen; S.flags.yard = 0; g.save(); this.mesgul = true; ui.gunAcik = false; if (!(d === D.LAST && S.flags.bitti)) await ui.duyuru(d === 1 ? 'İlk gece bitti' : 'Şafak söktü', d === 1 ? 'Ocak hâlâ yanıyor.' : `${d}. geceyi atlattın`, { s: 2.3 });
    if (this.olen === 'yuzbasi' && d === 5) await this.veda('yuzbasi', 'ece', [['yuzbasi', 'Siz… anlamıyorsunuz. Ateşinizi söndürmek için gelmedik.'], ['yuzbasi', 'O… çok üşüyor.'], ['ece', 'Üşümek mi? İskeletler üşür mü hiç?']]);
    if (this.olen === 'cadi' && d === 10) await this.veda('cadi', 'mira', [['cadi', 'Mira… Isındım. Buza yürüdüğüm günden beri ilk kez.'], ['mira', 'Öğretmenim, Alaz bizden ne istiyor?'], ['cadi', 'Sakladığı köz bu kış söndü. Şimdi sizinkini istiyor. Mezarına bakın, orada bir defter var.']]);
    if (this.H && this.olen && W.patron[d] === this.olen) await this.vedaD(this.olen); this.olen = null; if (d === 1 && !this.H) await ui.konus([['ece', 'Kor bu gece seni izledi, Aras. Bak, sana üç yol gösteriyor.'], ['ece', 'Birini seç. Seçtiğin güç hep seninle kalır.']]);
    if (S.saf !== 2) { if (!await ui.kartlar(S.oz, S.pz) && S.pz) ui.bildir(S.pz, ik('tac')); S.saf = 2; g.save(); }
    if (d === 3 && !this.H) { S.flags.skill = 1; await ui.konus([['aras', 'Elim yanıyor. Ama acımıyor.'], ['ece', 'Kor sende birikiyor. Düşen her iskelet onu besliyor. Dolunca patlat!']]); }
    if (d === 1) S.flags.y_ece = 1; ui.kahramanlar();
    const o = S.onr; delete S.saf; delete S.olen; delete S.oz; delete S.pz; delete S.onr; const k = g.newDay(), b = [], us = !o?.n ? '' : o.yarim ? ` Taş yetmedi, ${o.ys > 1 ? `${['', '', 'iki', 'üç'][o.ys]} sur` : `${D.YON[o.yarim].toLowerCase()} suru`} yarım kaldı.` : ` Ustalar surları onardı${o.tas ? `, kasadan ${o.tas} taş gitti` : ''}.`; if (k.g) b.push(`${k.g} altın`); if (k.w) b.push(`${k.w} odun`); if (k.s) b.push(`${k.s} taş`); this.mesgul = false; const n = this.nesil; await this.w(.6); this.gelir = b.length || us ? [`${b.length ? `Sabah geliri: ${b.join(', ')}.` : ''}${us}`.trim(), us ? 7 : 5] : null; await this.w(.3); if (n === this.nesil) this.gun();
  }
  gelirSoyle() { const q = this.gelir; this.gelir = null; if (q) this.ui.balon('ece', q[0], q[1], { yol: 1 }); } // konuşma bitince; söz yarıda kesilmesin
  async gun() { // sabahın hikâyesi ve günün özel görevi
    if (this.H) return this.gunD();
    const g = this.g, ui = this.ui, S = g.S, d = S.day, n = ++this.nesil; ui.gunAcik = true; if (d === 11 && S.flags.g11 && !S.flags.guney) S.flags.g11 = 0; if (d > 11) S.flags.guney = 1; ui.kahramanlar(); const B = { 6: ['İkinci bölüm', 'Buzun Fısıltısı'], 11: ['Üçüncü bölüm', 'Kemik Kral'], 16: ['Sonsuz Nöbet', 'Ateşin yandıkça gelecekler'] }[d];
    try {
      if (!S.flags['g' + d]) { this.mesgul = true; if (B) await ui.duyuru(...B, { s: 2.6 }); const L = SABAH[d] || (d > 16 && d % 2 ? SOHBET[(d - 17 >> 1) % SOHBET.length] : null); if (L) await ui.konus(L); S.flags['g' + d] = 1; if (d === 11) S.flags.guney = 1; this.gelirSoyle(); if (d === 14) { S.res.w += 40; S.res.s += 40; S.res.g += 60; g.emit('res', 'g', 60); ui.balon('boran', 'Köylüler çorbaya eli dolu geldi: 40 odun, 40 taş, 60 altın!', 5); } this.mesgul = false; g.save(); }
      this.gelirSoyle();
      if (n !== this.nesil) return; const Y = g.yeniBolge(); for (const k of Y.slice(0, -1)) g.bolgeAc(k); if (Y.length) await this.bolge(Y[Y.length - 1], Y.length > 1); if (d >= BOLGE.altin.gun && g.acik('altin') && !S.b.b_altin && !S.flags.o_altin) { S.flags.o_altin = 1; const B = BOLGE.altin; this.hedef = { x: B.x - 6, z: B.z, ikon: 'altin', yazi: 'Altın Vadi’ye git', t: 60 }; ui.balon('ece', 'Doğu yolunu izle. Altın damarının yanında dur, kazman işini görür.', 7); }
      if (d >= 3 && !S.heroes.boran) await this.kurtar('boran'); if (d >= 6 && !S.heroes.mira) await this.kurtar('mira'); if (d >= 11 && !S.heroes.kuzgun) await this.kurtar('kuzgun'); await this.gocSor();
    } catch (e) { if (e !== GECTI) throw e; } finally { if (n === this.nesil) { this.mesgul = false; this.kurtarma = false; } }
  }
  // yeni bölgenin buzunu çözen sahne
  async bolge(k, cok) { // cok: eski kayıtta birkaç bölge birden açılır
    const g = this.g, ui = this.ui, B = BOLGE[k], [x, z] = g.w.engel[k].c; this.mesgul = true; const d = ui.perdeSiz(); await g.pan(x, z + 2, 1.1, 1.1); await this.w(.3); g.bolgeAc(k); await this.w(1.1); ui.duyuru(cok ? 'Yeni yollar açıldı' : B.ad, cok ? 'Dağların arkasında madenler ve koruluklar var.' : `Yeni bölge açıldı. ${B.kaynak}.`, { s: 3 }); await g.pan(B.x, B.z + 1, 1.45, 1.7); await this.w(1.2); await ui.konus([g.S.heroes[B.ac[0]] ? B.ac : ['ece', B.ac[1]], ...(cok ? [['ece', 'Haritaya bak kralım. Açılan yerlerin hepsi orada görünüyor.']] : [])]); g.release(); d(); this.mesgul = false; g.save();
  }
  async kurtar(h) {
    const g = this.g, ui = this.ui, S = g.S, [x, z] = POI[h]; let u = this['t_' + h]; if (!u || !g.units.includes(u)) {
      u = this['t_' + h] = g.spawnUnit(D.HERO[h].m, 'A', x, z, { captive: true, sc: D.HERO[h].sc || 1, ry: 0 }); u.an.play(h === 'kuzgun' ? 'Idle' : 'Sit_Floor_Idle'); if (h === 'mira') this.buz(x, z); const T = { boran: ['er', 'er', 'er', 'okcu', 'er'], mira: ['er', 'zirh', 'er', 'okcu', 'er', 'okcu', 'er'], kuzgun: ['zirh', 'er', 'er', 'buyucu', 'er', 'zirh', 'er', 'er', 'er'] }[h]; T.forEach((t, i) => { const a = i / T.length * 6.28 + .4; g.camp(t, x + Math.sin(a) * 4.4, z + 2.4 + Math.cos(a) * 3.4, { keep: true, tut: h }); });
    }
    this.okS = 999; this.kurtarma = true; await this.gorev({ ikon: h === 'mira' ? 'alev' : h === 'boran' ? 'kilic' : 'goz', yazi: { boran: 'Yıkıntıdaki tutsağı kurtar', mira: 'Tapınaktaki buzu çöz', kuzgun: 'Mezarlıktaki yabancıyı bul' }[h], hedef: () => { const e = g._E?.filter(q => q.tut === h && !q.asleep); return e?.length ? [e[0].x, e[0].z, 2.6] : [x, z, 2.8]; }, bitti: () => !g._E?.some(q => q.tut === h) && hyp(g.king.x - x, g.king.z - z) < 4.2 && !g.kingDown });
    this.mesgul = true; const d = ui.perdeSiz(); g.king.ry = Math.atan2(x - g.king.x, z - g.king.z); g.ayir(g.king, u, 2.2); await g.pan(x, z + 1, .72, 1);
    if (h === 'mira') { this.ses.play('buz'); g.fx.burst(x, 1.2, z, 34, { sp: 6, up: 7, l: 1.1, s0: .5, s1: .2, cell: 'chip', col: [.7, .95, 1.1], g: 14, spread: 6 }); g.fx.light(x, z, 9, [2.6, 1.3, .4], 1.4); this.buzM && (g.e.scene.remove(this.buzM), this.buzM = null); g.e.shake = .4; } u.an.stop(); u.an.play('Idle'); if (h !== 'kuzgun') u.an.once('Lie_StandUp', 1.6, true); await this.w(.9);
    await ui.konus({
      boran: [['boran', 'Kırk gün! Kırk gün şu taşın dibinde çorba düşledim! Sen kimsin delikanlı?'], ['aras', 'Aras. Ulu Ocak’ı yeniden yaktık.'], ['boran', 'Ocak mı var? Ocak varsa kazan vardır. Kazan varsa Boran da vardır!'], ['ece', 'Şarkı söylemeyeceksin ama.'], ['boran', 'Söz vermem.']],
      mira: [['mira', 'Buz… çözüldü mü? Hangi yıldayız?'], ['aras', 'Ateşin söndüğü yıldayız.'], ['mira', 'Öyleyse geç kalmadım. Ben Mira, son kor büyücüsü. Kemik Kral’ı tanıyorum.'], ['mira', 'Ama buz aklımı da dondurmuş. Beni ateşine götür, hatırlamaya çalışayım.']],
      kuzgun: [['kuzgun', 'Yavaş ol kralım. Düşman olsam çoktan arkanda olurdum.'], ['aras', 'Üç gecedir neden bizi izliyorsun?'], ['kuzgun', 'Kralların mezarını beklerim. Biri boş. Alaz’ınki.'], ['kuzgun', 'İçinden yalnızca bu günlük çıktı. Okumak için ışık gerek. Sende var.']],
    }[h]);
    u.gone = true; g.units = g.units.filter(q => q !== u); S.heroes[h] = 1; S.flags['y_' + h] = 1; g.addHero(h, x, z); g.fx.ring(x, z, .5, 4, .8, [2.4, 1.4, .4]); await ui.katildi(h); ui.kahramanlar(); g.release(); d(); this.mesgul = false; this.kurtarma = false; this.okS = 0; g.save(); if (h === 'boran') ui.balon('boran', S.b.kisla ? 'Ordu düğmesine dokun, beni bir birliğin başına geçir. Askerlere iyi bakarım!' : 'Bir kışla kur kralım. Askerlerin başına ben geçerim!', 7);
  }
  buz(x, z) { const T = this.g.T3; const m = new T.Mesh(new T.IcosahedronGeometry(1.35, 0).scale(1, 1.35, 1).translate(0, 1.2, 0), new T.MeshStandardMaterial({ color: '#9fe0f5', emissive: '#2a7fa0', emissiveIntensity: .6, transparent: true, opacity: .52, roughness: .15, flatShading: true, depthWrite: false })); m.position.set(x, 0, z); m.rotation.y = .5; this.buzM && this.g.e.scene.remove(this.buzM); this.buzM = m; this.g.e.scene.add(m); }

  // ---------- ilk gün: öğretici ----------
  ilkGun(perde) { return this.calis(this._ilkGun(perde)); }
  async _ilkGun(perde) {
    const g = this.g, ui = this.ui, S = g.S, k = g.king, ses = this.ses; this.nesil++; this.ilkgun = true; ui.gunAcik = false; this.mesgul = true; ui.hudGoster(false); ui.hud.classList.add('ilk'); g.setEnv('ayaz', 99); g.makeBuild('ocak', 1, true); k.x = 0; k.z = 12.6; k.ry = Math.PI; g.padFilter = () => false; g.noGather = true; g.refreshPads(); S.heroes.ece = 1; const e = g.addHero('ece', 2.7, 2.6); e.ry = -.4; g.stay = { ece: [2.7, 2.6] }; g.cam(0, -3, true); g.e.zoom = 1.35; ses.music('menu');
    if (perde) await ui.perde(GIRIS); let d = ui.perdeSiz(); ui.duyuru('Birinci bölüm', 'Son Kor', { s: 3 }); await g.pan(0, 6.5, .86, 3.2);
    await ui.konus([['ece', 'Aras! Buradayım. Ulu Ocak’ın taşları ayakta, ama buz gibi.'], ['aras', 'Kor yanımda. Hâlâ sıcak.'], ['ece', 'Öyleyse çabuk. Ocak yanmazsa bu geceyi çıkaramayız.']]);
    g.release(); d(); ui.hudGoster(true); const el = ui.el('Basılı tut ve sürükle'), x0 = k.x, z0 = k.z; let elv = true; const n0 = this.nesil, elT = setInterval(() => { if (n0 !== this.nesil || hyp(k.x - x0, k.z - z0) > 2.2) { if (!elv) return clearInterval(elT); elv = false; el(); clearInterval(elT); } }, 150);
    g.onBak = -3.4; await this.gorev({ ikon: 'alev', yazi: 'Ateşi Ulu Ocak’a taşı', hedef: [0, 0, 2.3], bitti: () => hyp(k.x, k.z) < 3.7 }); g.onBak = 0; if (elv) { elv = false; el(); clearInterval(elT); }
    d = ui.perdeSiz(); k.ry = Math.atan2(-k.x, -k.z); k.an.once('Interact', 1, true); g.pan(0, 1, .8, 1); for (let i = 0; i < 26; i++) { const t = i / 26; g.fx.p({ x: k.x * (1 - t), y: 1.3 + Math.sin(t * 3) * .7, z: k.z * (1 - t), vx: rnd(-.3, .3), vy: rnd(.2, .8), vz: 0, l: .5 + t, s0: .7, s1: .1, c: 'glow', ad: 1, col: [3, 1.2, .25], a: 1, r: 0, vr: 0 }); } ses.play('ates'); await this.w(.9);
    S.b.ocak = 1; g.makeBuild('ocak', 1); g.warmTo = D.WARM[1]; g.hearthHp = g.hearthMax(); g.bloom(); g.setEnv('gunduz', .55); await g.pan(0, 0, 1.28, 1.8); ses.music('gun'); await this.w(1.7);
    await ui.konus([['ece', 'Yandı… Bak, kar çekiliyor! Altında hâlâ çimen varmış.'], ['aras', 'Bahar ölmemiş. Yalnızca bekliyormuş.'], ['ece', 'Ama bu duman iskeletlere de yerimizi söyler. Kuzeye bir kule dikelim. Önce odun!']]);
    g.release(); g.stay = {}; d(); g.noGather = false; ui.hud.classList.remove('ilk'); ui.balon('ece', 'Bir ağacın yanında dur, balta işini bilir.', 8, { yol: 1 });
    await this.gorev({ ikon: 'odun', yazi: 'Odun topla', say: () => [Math.min(10, S.res.w), 10], hedef: () => this.agac(), bitti: () => S.res.w >= 10 });
    g.padFilter = (id) => id === 'kule1' && !S.b.kule1; g.refreshPads(); d = ui.perdeSiz(); await g.pan(-3, -8, 1, .9); ui.balon('ece', 'İşte yeri. Çerçevenin içinde bekle, odunları ustalar alır.', 8, { yol: 1 }); await this.w(1); g.release(); d();
    await this.kur('kule1'); await this.w(1); g.setEnv('aksam', .8); ses.play('boynuz'); const D4 = [-2.4, -.8, .8, 2.4].map((x, i) => g.enemy('er', x, -27 - (i % 2) * 1.6, { lane: 'N', gold: 3, wait: 1 + i * .3 }));
    d = ui.perdeSiz(); await g.pan(0, -20, 1, 1.1); await ui.konus([['ece', 'Kuzeyden geliyorlar! Yaklaş, arbaletin hedefini bulur.'], ['ece', 'Üstüne gelirlerse geri çekil. Bize ayakta bir kral lazım.']], { dur: true, gec: false }); g.release(); d();
    await this.gorev({ ikon: 'er', yazi: 'İskeletleri durdur', say: () => [D4.filter(u => u.dead).length, 4], hedef: () => { const u = D4.find(u => !u.dead); return u && u.z > -24 ? [u.x, u.z, 2.4] : [0, -11, 2]; }, bitti: () => D4.every(u => u.dead) });
    await this.gorev({ ikon: 'altin', yazi: 'Altınları topla', hedef: () => { const p = g.pick[0]; return p && [p.x, p.z, 1.6]; }, bitti: () => !g.pick.length }); if (S.res.g < 8) S.res.g = 8; g.setEnv('gunduz', .7);
    d = ui.perdeSiz(); await this.w(.4); await ui.konus([['aras', 'Duman düşmana yerimizi söylüyor demiştin.']]); [[16.6, 6.4], [17.8, 7.9]].forEach(([x, z], i) => g.spawnUnit(i ? 'koylu2' : 'koylu', 'A', x, z, { vil: true, sp: 1.9, run: 'Walking_A', idle: 'Unarmed_Idle', hp: 9999, max: 9999, sc: .9, wt: 0, tx: 7.6 + i * 1.6, tz: 6 + i * 1.8, tt: -9 })); g.pan(12.5, 8.4, .84, .9); await ui.konus([['ece', 'Yalnız düşmana değil. Bak, ormandan insanlar çıkıyor!'], ['aras', 'O hâlde onlara bir ev borçluyuz.']]); g.release(); d(); g.padFilter = (id) => id === 'ev1' && !S.b.ev1; g.refreshPads();
    await this.kur('ev1'); if (g.builds.ev1) g.builds.ev1.yeni = 14; g.setEnv('aksam', .4); await this.w(1.4); await ui.konus([['ece', 'Bacası tüten bir ev. Aylardır görmemiştim.'], ['ece', 'Gün batıyor. Gece kimseyi beklemez. Kuzey yolunu tut.']]);
    g.padFilter = null; g.refreshPads(); S.flags.ilk = 1; S.flags.g1 = 1; S.saat = 0; this.ilkgun = false; this.mesgul = false; ui.gunAcik = true; g.save(); g.setEnv('aksam', .35); this.hedef = { x: 0, z: -8.6, ikon: 'kule', yazi: 'Kuzey yolunda bekle', t: 99, bitti: () => { if (hyp(k.x, k.z + 8.6) < 3.6 && g.kalan() > 12.5) S.saat = g.gunBoy() - 12.5; return false; }, f: () => ui.onSaat() };
  }

  // ---------- yenilgi ve son ----------
  async kayip(acilis) { // acilis: yenilgi ekranı açıkken kapatılmıştı
    const g = this.g, ui = this.ui, S = g.S; ui.balonKapat(); this.isaret = null; if (!acilis) { g.emit('save', JSON.stringify({ ...JSON.parse(this.anlik), yenik: 1 })); const d = ui.perdeSiz(); g.pan(0, 0, .85, 1.6); await this.w(3); d(); } const ip = !S.b.demirci && S.day > 1 ? 'İpucu: Demirci kurup silahını güçlendir.' : !S.b.surN && S.day > 1 ? 'İpucu: Kuzey suru düşmanı kapıda tutar.' : S.day > 3 && !S.b.kisla ? 'İpucu: Kışladaki askerler kapıları tutar.' : S.day > 4 ? S.ordu?.b.some(b => b.kom) ? 'İpucu: En zayıf suruna dokun, onu geliştir. Birliklerini de düşmanın geldiği kapıya yerleştir.' : 'İpucu: Birliklerini düşmanın geldiği kapılara yerleştir, başlarına kahraman koy.' : 'İpucu: Kulelere ve surlara dokun, oradan güçlendir.'; if (await ui.kayip(ip)) return this.H ? this.diyarBastan() : this.yeniOyun(false);
    const s = JSON.parse(this.anlik), y = (s.flags.yard || 0) + 1, a = 15 + s.day * 5; s.flags.yard = y; const yg = [0, a, Math.round(a / 2), Math.round(a / 4)][y] || 0, yo = [0, 15, 8, 4][y] || 0; s.res.g += yg; s.res.w += yo; delete s.yarim; delete s.yenik; delete s.erk; s.saat = D.GUN_BOY(s.day) * .4; s.an = Date.now(); this.yukle(s); this.anlik = JSON.stringify(s); g.save(); ui.balon('ece', y === 1 ? `Köylüler yardım getirdi: ${yg} altın, ${yo} odun. Bu kez daha hazırız.` : y === 2 ? `Köylüler bir kez daha topladı: ${yg} altın, ${yo} odun. Düşman da yoruldu.` : y === 3 ? `Köylüler ellerinde kalanı da verdi: ${yg} altın, ${yo} odun. Düşman da yoruldu, zayıf gelecek.` : 'Bir daha deneriz. Ocak hâlâ sıcak.', 6);
  }
  yeniOyun(perde) { const g = this.g; this.dur(); this.anlik = null; g.load(NEWGAME()); g.paused = false; this.ui.kahramanlar(); return this.ilkGun(perde); }
  diyarBastan() { const g = this.g, S = g.S; this.dur(); this.anlik = null; const Y = diyarBasi({ ...S, usta: S.usta0 || S.usta }, NO, S.tur || 0); g.load(Y); g.paused = false; this.ui.kahramanlar(); g.save(); return this.varisD(); }
  yukle(S) { const g = this.g; this.dur(); this.olen = null; this.gc = null; defter.hazirla(S); if (S.varis) { g.load(S); g.paused = false; this.ui.kahramanlar(); return this.varisD(); } if (S.yenik) { delete S.yenik; this.anlik = JSON.stringify(S); g.load(S); g.setEnv('ayaz', 99); g.phase = 'yenilgi'; g.warmTo = 0; g.paused = false; this.ui.kahramanlar(); return this.calis(this.kayip(true)); }
    const yarim = S.yarim, bitti = g.insaYokken(S); delete S.yarim; if (S.saat !== undefined) S.saat = Math.min(S.saat, D.GUN_BOY(S.day) - (yarim ? 15 : 8)); g.load(S); if (S.saf) { g.phase = 'safak'; g.refreshPads(); g.setEnv('safak', 99); g.paused = false; this.ui.kahramanlar(); return this.calis(S.son ? this.sonsoz() : this.sabah()); } g.setEnv(S.saat > g.gunBoy() * .66 ? 'ikindi' : 'gunduz', 99); const o = g.yokken(); g.paused = false; this.bekler = true; this.ses.music('gun'); this.ui.kahramanlar(); this.gun(); const n0 = this.nesil, don = [yarim && 'Gece yarım kalmıştı. Hazırlan, birazdan yeniden gelirler.', o && `Sen yokken köy boş durmadı: ${Object.entries(o).map(([k, v]) => `${v} ${{ w: 'odun', s: 'taş', g: 'altın' }[k]}`).join(', ')}.`].filter(Boolean).join(' '); if (don) setTimeout(() => { if (this.nesil !== n0 || g.phase !== 'gunduz' || this.ui.modal) return; this.donus = this.ui.balon('ece', don, this.bekler ? 900 : 7, { yol: 1 }); }, 900); if (bitti.length) this.ui.bildir(bitti.length > 1 ? `Sen yokken ${bitti.length} inşaat bitti` : `Sen yokken bitti: ${D.BUILD[bitti[0]].ad}`, ik('tik')); }
  async sonsoz() { const ui = this.ui; ui.hudGoster(false); await this.sonPerde(this.H?.son || SON); ui.hudGoster(true); return this.sabah(); } // bitiş yazısı okunurken kapatılmıştı
  async final(u) {
    const g = this.g, ui = this.ui, S = g.S, k = g.king, ses = this.ses; this.finalde = true; g.phase = 'final'; g.shots = []; ui.beceriGizli = true; ui.balonKapat(); ses.music('menu'); g.gizleSur('N'); ui.hudGoster(false); let d = ui.perdeSiz(); g.setEnv('ayaz', .5); await this.w(1.4); await g.pan(u.x, u.z + 1, .8, 1.5);
    await ui.konus([['kemikkral', 'Bitir… Bin yıldır bitmiyor bu soğuk.'], ['aras', 'Bitirmeye gelmedim. Paylaşmaya geldim.'], ['kemikkral', 'Onu bana mı vereceksin? Senden her şeyi aldım.'], ['aras', 'Yarısı senin. Hep öyle olmalıydı.']]); g.release(); d(); ui.hudGoster(true);
    await this.gorev({ ikon: 'alev', yazi: 'Ateşi Alaz’la paylaş', hedef: [u.x, u.z, 4.6], bitti: () => hyp(k.x - u.x, k.z - u.z) < 3.9 && !g.kingDown });
    ui.hudGoster(false); d = ui.perdeSiz(); k.ry = Math.atan2(u.x - k.x, u.z - k.z); u.ry = Math.atan2(k.x - u.x, k.z - u.z); k.an.once('Interact', .8, true); g.pan((k.x + u.x) / 2, (k.z + u.z) / 2, .66, 1.4); ses.play('ates'); for (let i = 0; i < 40; i++) setTimeout(() => { const t = i / 40; g.fx.p({ x: k.x + (u.x - k.x) * t, y: 1.3 + Math.sin(t * 3.1) * 1.3, z: k.z + (u.z - k.z) * t, vx: rnd(-.3, .3), vy: rnd(.1, .6), vz: 0, l: 1.1, s0: .8, s1: .1, c: 'glow', ad: 1, col: [3, 1.2, .25], a: 1, r: 0, vr: 0 }); }, i * 32); await this.w(1.7); g.fx.light(u.x, u.z, 13, [1.5, .75, .2], 3); g.fx.burst(u.x, 2.6, u.z, 40, { sp: 5, up: 5, l: 1.6, s0: .7, cell: 'glow', ad: 1, col: [[3, 1.2, .3], [3, 2, .8]], dr: 1.5 });
    await ui.konus([['alaz', 'Sıcak… Bunun nasıl bir şey olduğunu unutmuşum.'], ['alaz', 'Oğlum da bana böyle bakardı. O gece kapıda beni bekledi. Gitmedim.'], ['alaz', 'Bak, közüm yeniden yandı. Bu oğlumundu. Ona geç kaldım.'], ['aras', 'Şimdi verdin işte, dede.'], ['alaz', 'Artık senin, Aras. Onu saklama.']]);
    this.puanla(); S.flags.bitti = 1; S.son = 1; S.saf = 1; S.oz = ''; g.save(); g.warmTo = 200; g.setEnv('safak', .45); ses.play('bahar'); g.e.shake = .3; for (let i = 0; i < 60; i++) setTimeout(() => g.fx.p({ x: u.x + rnd(-1.2, 1.2), y: rnd(.4, 4), z: u.z + rnd(-1, 1), vx: rnd(-.8, .8), vy: rnd(1, 3), vz: rnd(-.5, .5), l: rnd(1.4, 2.6), s0: .4, s1: .1, c: i % 2 ? 'leaf' : 'glow', ad: i % 2 ? 0 : 1, col: i % 2 ? [1.2, .75, .4] : [2.8, 1.5, .4], a: 1, r: rnd(0, 6), vr: 2 }), i * 25); await this.w(1.1); u.gone = true; g.units = g.units.filter(q => q !== u); g.bossU = null; await g.pan(k.x, k.z + 3, 1.25, 2.6); await this.w(1.2); await this.sonPerde(SON); ui.hudGoster(true); g.release(); d(); g.gizleSur('N', true); this.finalde = false; ui.beceriGizli = false; g.phase = 'gece'; g.winNight();
  }
}
Object.assign(Senaryo.prototype, Akis);
