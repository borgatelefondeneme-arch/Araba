// Vitrin dizilerini SOZLESME.md'ye göre denetler. Çalıştır: node kanca/test/vitrin_test.mjs
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..', 'site', 'vitrin');
const DIZIN = JSON.parse(readFileSync(join(KOK, '..', 'ses', 'dizin.json'), 'utf8'));
const kume = s => new Set(s.split(/[\s|]+/).filter(Boolean));

const TUR = kume('ask|sir|intikam|gerilim|komedi|aile|fantastik');
const TEMA = kume('huzun|ask|gerilim|komedi|gizem|aksiyon');
const MUZIK = new Set([...TEMA, 'sus']);
const SES = kume('ince|orta|kalin|yasli|cocuk');
const DUYGU = kume('sakin|mutlu|ofkeli|uzgun|kirgin|saskin|korkmus|sinsi');
const CEKIM = kume('genis|gogus|yakin|cokyakin|omuz|ikili|gozler');
const HAREKET = kume('girer|cikar|yaklasir|irkilir|egilir');
const ACI = kume('duz|alttan|ustten|egik');
const EFEKT = kume('yok|carpma|flas|sarsinti|kalp|karart|yavas');
const ODA = createRequire(import.meta.url)('../site/js/oda.js');
const ESYA = new Set([...ODA.ESYA, ...Object.keys(ODA.EYLEM)]), MEKAN = new Set(Object.keys(ODA.MEKAN)), OYUNCU = new Set(Object.keys(ODA.OYUNCU));
const ALAN = {
  yer: kume('t mekan yazi soz kim duygu kz efekt muzik kalabalik'),
  soz: kume('t kim duygu soz cekim aci hareket kalabalik karsi karsiDuygu nesne nesneYer mekan efekt muzik kz'),
  bakis: kume('t kim duygu dis disDuygu soz kz karsi karsiDuygu nesne nesneYer mekan cekim aci hareket kalabalik efekt muzik'),
  esya: kume('t arka eski yakin esya yuz yuz2 kimin hal yirtik yari yirtilan foto yazi kimden tel kagit kalem mekan soz kim duygu efekt muzik kz'),
  ic: kume('t kim duygu soz nesne nesneYer mekan cekim aci hareket kalabalik efekt muzik kz'),
};

const SOZ_SINIR = 560, PLAN_EN_AZ = 11, PLAN_EN_COK = 15 /* 14 ve sondaki sözsüz karar görüntüsü */, MEKAN_EN_COK = 3, CUMLE_KELIME = 9;
let hata = 0;
const sayimlar = [];

function denetle(dosya) {
  const de = (yer, kosul, ileti) => { if (!kosul) { hata++; console.error(`HATA ${dosya} ${yer}: ${ileti}`); } };
  const dolu = v => typeof v === 'string' && v.trim().length > 0;

  let d;
  try { d = JSON.parse(readFileSync(join(KOK, dosya), 'utf8')); }
  catch (e) { de('', false, 'JSON okunamadı: ' + e.message); return; }

  for (const k of ['id', 'baslik', 'slogan', 'ozet']) de(k, dolu(d[k]), 'boş');
  de('id', d.id + '.json' === dosya, `dosya adıyla uyuşmuyor (${d.id})`);
  de('tur', TUR.has(d.tur), d.tur);
  de('tema', TEMA.has(d.tema), d.tema);

  de('kadro', d.kadro?.length >= 3 && d.kadro.length <= 5, `3-5 kişi olmalı, ${d.kadro?.length}`);
  const adlar = new Set();
  for (const k of d.kadro ?? []) {
    for (const a of ['ad', 'rol', 'istek', 'sir']) de(`kadro ${k.ad}`, dolu(k[a]), `${a} boş`);
    de(`kadro ${k.ad}`, OYUNCU.has(k.oyuncu), `oyuncu ${k.oyuncu}`);
    de(`kadro ${k.ad}`, SES.has(k.ses), `ses ${k.ses}`);
    de(`kadro ${k.ad}`, !adlar.has(k.ad), 'ad yineleniyor');
    adlar.add(k.ad);
  }
  de('kadro', new Set(d.kadro.map(k => k.oyuncu)).size === d.kadro.length, 'aynı oyuncu iki rolde');

  for (const c of [d.yildiz, ...Object.entries(d.cizimler || {}).map(([kod, v]) => ({ kod, ...v }))].filter(Boolean)) de(c.kod, dolu(c.ad) && /^cizim:/.test(c.kod) && /^<svg[^>]+width=[\s\S]+<\/svg>$/.test(c.svg) && !/<script|<image|<text|href|\son\w+=/i.test(c.svg), 'nesne çizimi eksik ya da bozuk');

  de('yay', d.yay?.length === 10, `10 bölüm olmalı, ${d.yay?.length}`);
  (d.yay ?? []).forEach((y, i) => {
    de(`yay ${i + 1}`, y.no === i + 1, `no ${y.no}`);
    for (const a of ['baslik', 'olay', 'kanca']) de(`yay ${i + 1}`, dolu(y[a]), `${a} boş`);
  });

  de('bolumler', ['1', '1a', '1b'].every(k => d.bolumler?.[k]), "'1', '1a', '1b' olmalı");
  for (const [no, b] of Object.entries(d.bolumler ?? {})) {
    const p = b.planlar ?? [];
    let toplam = 0, carpma = 0, gozler = 0, genis = 0, hareket = 0, muzik = d.tema;
    const mekanlar = new Set();
    de(no, dolu(b.baslik), 'başlık boş');
    de(no, dolu(b.hatirla), 'hatirla boş');
    de(no, dolu(b.son?.soru), 'son.soru boş');
    for (const s of ['a', 'b']) {
      de(no, dolu(b.son?.[s]?.etiket) && dolu(b.son?.[s]?.yon), `son.${s} eksik`);
      de(no, (b.son?.[s]?.etiket ?? '').length <= 32, `son.${s} etiketi uzun`);
    }
    de(no, p.length >= PLAN_EN_AZ && p.length <= PLAN_EN_COK, `plan sayısı ${p.length}`);
    de(no, p[0]?.t !== 'yer', 'ilk plan kanca olmalı, mekân tanıtımı değil');
    de(no, p.at(-1)?.t !== 'yer', 'son plan mekân tanıtımı olamaz');

    p.forEach((x, i) => {
      const y = `${no}/${i + 1}`;
      const alan = ALAN[x.t];
      de(y, alan, `plan türü ${x.t}`);
      if (!alan) return;
      for (const k of Object.keys(x)) de(y, alan.has(k), `'${x.t}' planında '${k}' alanı yok`);

      if (x.t !== 'esya') { de(y, MEKAN.has(x.mekan) || ((d.cizimler || {})[x.mekan] || {}).yer === 'mekan', `mekan ${x.mekan}`); mekanlar.add(x.mekan); }
      if (['soz', 'bakis', 'ic'].includes(x.t)) {
        de(y, adlar.has(x.kim), `kim ${x.kim}`);
        de(y, DUYGU.has(x.duygu), `duygu ${x.duygu}`);
        de(y, CEKIM.has(x.cekim), `cekim ${x.cekim}`);
        if (x.hareket) { de(y, HAREKET.has(x.hareket), `hareket ${x.hareket}`); hareket++; } if (x.cekim === 'genis') genis++;
        if (x.aci) de(y, ACI.has(x.aci), `aci ${x.aci}`); if (x.cekim === 'omuz') de(y, x.karsi, 'omuz için karsi gerekli');
        if (['ikili', 'gozler'].includes(x.cekim)) de(y, x.karsi && x.karsiDuygu, `${x.cekim} için karsi ve karsiDuygu gerekli`);
      }
      if (x.t === 'soz' || x.t === 'ic') de(y, dolu(x.soz), 'soz boş');
      if (x.nesne) { de(y, ODA.ONDE.includes(x.nesne) || (d.yildiz && x.nesne === d.yildiz.kod) || !!(d.cizimler || {})[x.nesne], `nesne ${x.nesne}`); de(y, ['on', 'arka', 'yan', 'el'].includes(x.nesneYer), `nesneYer ${x.nesneYer}`); de(y, ['yakin', 'gogus'].includes(x.cekim) && !(x.cekim === 'gogus' && x.karsi), 'nesne yalnız yakin ya da tek kişilik gogus çekimde görünür'); }
      if (x.tel) de(y, x.esya === 'telefon' && ['mesaj', 'giden', 'arama', 'aranan', 'ses', 'gorusme'].includes(x.tel), `tel ${x.tel}`);
      if (x.karsi) de(y, adlar.has(x.karsi) && x.karsi !== x.kim, `karsi ${x.karsi}`);
      if (x.karsiDuygu) de(y, x.karsi && DUYGU.has(x.karsiDuygu), `karsiDuygu ${x.karsiDuygu}`);
      if (x.efekt) de(y, EFEKT.has(x.efekt), `efekt ${x.efekt}`);
      if (x.t === 'esya') {
        const cz = (d.yildiz && x.esya === d.yildiz.kod) || !!(d.cizimler || {})[x.esya]; de(y, ESYA.has(x.esya) || cz, `esya ${x.esya}`);
        if (x.soz) de(y, adlar.has(x.kim), `kim ${x.kim}`);
        if (!cz && x.esya !== 'evrak' && x.esya !== 'gazete') de(y, existsSync(join(KOK, '..', ODA.EYLEM[x.esya] ? 'plan' : 'esya', x.esya + '.webp')), `resmi yok: ${x.esya}`);
        if (x.esya === 'telefon') de(y, dolu(x.kimden) && dolu(x.yazi), 'telefonda kimden ve yazi gerekli');
        if (x.esya === 'evrak') de(y, dolu(x.kimden) && dolu(x.yazi), 'evrakta kimden (belgenin adı) ve yazi gerekli');
        if (['foto', 'golge', 'yuzlesme'].includes(x.esya)) de(y, x.arka || (x.esya === 'foto' && /^(kız|erkek) çocuk$/.test(x.yuz) && adlar.has(x.kimin)) || adlar.has(x.yuz) && (x.esya !== 'yuzlesme' || (adlar.has(x.yuz2) && x.yuz2 !== x.yuz)), `${x.esya}: kim olduğu (yuz) yazılmalı`);
        if (x.esya === 'mektup') de(y, dolu(x.yazi), 'mektupta yazi gerekli');
        if (x.yazi) de(y, x.yazi.length <= 60, `yazi uzun (${x.yazi.length})`);
      }
      if (x.muzik) {
        de(y, MUZIK.has(x.muzik), `muzik ${x.muzik}`);
        de(y, i === 0 || x.muzik !== muzik, `muzik zaten '${x.muzik}', yalnız değişince yazılır`);
        muzik = x.muzik;
      }
      if (x.soz) {
        toplam += x.soz.length;
        for (const c of x.soz.split(/[.!?…:]+/)) {
          const n = c.trim().split(/\s+/).filter(Boolean).length;
          de(y, n <= CUMLE_KELIME, `cümle ${n} kelime: ${c.trim()}`);
        }
      }
      if (x.efekt === 'carpma') carpma++;
      if (x.cekim === 'gozler') gozler++;
    });

    /* sesli listesindeki her çekimin kaydı yerinde ve konuşan bir çekim */
    for (const i of d.sesli?.[no] ?? []) { de(`${no}/${i + 1}`, p[i]?.soz, 'kaydı var ama repliği yok'); de(`${no}/${i + 1}`, DIZIN[`${d.id}/${no}_${i}`] && existsSync(join(KOK, '..', 'ses', d.id, `${DIZIN[`${d.id}/${no}_${i}`][2] || no}.mp3`)), 'ses kaydı eksik'); }
    de(no, toplam <= SOZ_SINIR, `konuşma ${toplam} karakter, sınır ${SOZ_SINIR}`);
    de(no, carpma <= 2, `${carpma} carpma`);
    de(no, genis >= 1 && genis <= 3, `${genis} geniş çekim (1-3 olmalı)`);
    de(no, hareket <= 4, `${hareket} hareket`);
    de(no, gozler <= 1, `${gozler} gozler`);
    de(no, mekanlar.size <= MEKAN_EN_COK, `${mekanlar.size} mekân`);
    // kaba süre: saniyede 14 karakter konuşma, plan başına 2,2 sn nefes
    sayimlar.push({ dizi: d.id, bolum: no, plan: p.length, karakter: toplam, 'yaklaşık sn': Math.round(toplam / 14 + p.length * 2.2) });
  }
}

const dosyalar = readdirSync(KOK).filter(f => f.endsWith('.json')).sort();
if (!dosyalar.length) { console.error('HATA: vitrin boş'); process.exit(1); }
dosyalar.forEach(denetle);
/* her oyuncunun yüz ölçüsü ve altı ifadesi yerinde mi: ölçüsü olmayan oyuncu ekranda hiç görünmez */
{ const KD = join(KOK, '..', 'kadro'), YZ = JSON.parse(readFileSync(join(KD, 'yuzler.json'), 'utf8')); for (const o of OYUNCU) { if (!YZ[o] || !YZ[o].sakin) { console.error('HATA: yüz ölçüsü yok', o); hata++; } for (const h of ['sakin', 'mutlu', 'ofkeli', 'uzgun', 'saskin', 'sinsi']) if (!existsSync(join(KD, `${o}_${h}.webp`))) { console.error('HATA: resim yok', o, h); hata++; } } }
console.table(sayimlar);
console.log(hata ? `${hata} hata` : `Tamam: ${dosyalar.length} dizi, ${sayimlar.length} bölüm`);
process.exit(hata ? 1 : 0);
