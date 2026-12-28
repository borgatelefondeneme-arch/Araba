/* Kanca Türkçe okunuş: metin -> okunur sözcükler -> IPA ses dizisi -> model kimlikleri.
   Hem işçide (importScripts) hem Node'da (require) çalışır. */
(function (kok) {
'use strict';

const UNLU = new Set('aeıioöuüâîû');
const ON = new Set('eiöüî');                 // ince ünlüler
const PATLAYICI = new Set('ptkbdc');         // ikizleşince uzayanlar

/* ---------- harf -> ses ---------- */
const DUZ = { b: 'b', c: 'dʒ', 'ç': 'tʃ', d: 'd', f: 'f', h: 'h', j: 'ʒ', k: 'k', m: 'm', n: 'n', p: 'p', s: 's', 'ş': 'ʃ', t: 't', v: 'v', w: 'w', y: 'j', z: 'z', q: 'k', x: 'ks' };
// [açık hece, kapalı hece, söz sonu]
const UNLU_SES = { a: ['a', 'a', 'a'], 'â': ['a', 'a', 'a'], 'ı': ['ɯ', 'ɯ', 'ɯ'], i: ['i', 'ɪ', 'ɪ'], 'î': ['i', 'ɪ', 'ɪ'], o: ['o', 'ɔ', 'ɔ'], u: ['u', 'ʊ', 'ʊ'], 'û': ['u', 'ʊ', 'ʊ'], 'ö': ['œ', 'œ', 'œ'], 'ü': ['y', 'ø', 'ø'], e: ['e', 'ɛ', 'ɛ'] };

/** Tek sözcük -> [{s:ses, u:ünlü mü, h:harf sırası}] (vurgusuz) */
function sesler(w) {
  const r = [], n = w.length, U = i => i >= 0 && i < n && UNLU.has(w[i]);
  for (let i = 0; i < n; i++) {
    const c = w[i];
    if (U(i)) {
      const c1 = w[i + 1], c2 = w[i + 2];
      let k;                                  // 0 açık, 1 kapalı, 2 son
      if (i + 1 >= n) k = 2;
      else if (U(i + 1)) k = 0;
      else if (U(i + 2)) k = 0;
      else if (c1 === c2 && PATLAYICI.has(c1) && U(i + 3)) k = 0;
      else k = 1;
      let s = UNLU_SES[c][k];
      if (c === 'e') {
        if (k === 1 && (c1 === 'n' || c1 === 'm' || c1 === 'l')) s = 'æ';
        if (k === 0 && i > 1 && (w[i - 1] === 'c' || w[i - 1] === 'ç') && /^(nin|de|den|dir|y[ie]|ler|lik?|le)$/.test(w.slice(i + 1))) s = 'ɛ';
        if (w.slice(i - 3) === 'düler') s = 'æ';
      }
      // yumuşak g: aynı ünlü birleşir, değilse uzar ya da y'ye döner
      if (c1 === 'ğ' && c !== 'ı') {
        if (ON.has(c) && c !== 'ö' && c !== 'ü') { r.push({ s, u: 1, h: i }, { s: 'j', h: i + 1 }); i++; continue; }
        if (c2 === c) {                        // ağa -> aː
          const s2 = i + 3 >= n ? 2 : U(i + 3) || U(i + 4) ? 0 : 1;
          r.push({ s: UNLU_SES[c][s2] + 'ː', u: 1, h: i }); i += 2; continue;
        }
        r.push({ s: UNLU_SES[c][k === 1 && i + 2 < n && c !== 'o' && c !== 'u' && c !== 'ü' ? k : k === 1 && i + 2 >= n ? 1 : 0] + 'ː', u: 1, h: i }); i++; continue;
      }
      r.push({ s, u: 1, h: i }); continue;
    }
    if (c === 'ğ') { r.push({ s: 'ɯ', h: i }); continue; }
    if (c === w[i + 1] && PATLAYICI.has(c)) { r.push({ s: DUZ[c] + 'ː', h: i }); i++; continue; }
    if (c === 'l') {
      let o = -1; if (U(i - 1)) o = i - 1;
      const v = U(i + 1) ? w[i + 1] : o >= 0 ? w[o] : null;
      const ince = v && ON.has(v) || w[i - 1] === 'â' || w[i + 1] === 'â' || i > 0 && o < 0 && w.slice(i) === 'lıyor' || !v && w[i - 1] === 'l' && ON.has(w[i - 2]);
      r.push({ s: ince ? 'l' : 'ɫ', h: i }); continue;
    }
    if (c === 'g') {
      const kalin = i > 0 && /^g(e|[iü][nm]?)$/.test(w.slice(i)) && (!U(i - 1) || !ON.has(w[i - 1]));
      r.push({ s: !kalin && (U(i + 1) ? ON.has(w[i + 1]) || w[i + 1] === 'â' : ON.has(w[i - 1])) ? 'ɟ' : 'ɡ', h: i }); continue;
    }
    if (c === 'k' && i > 0 && /^ken(|lik?|ler|di[mr]?|me|den|[iec]|ce|de)$/.test(w.slice(i))) { r.push({ s: 'c', h: i }); continue; }
    if (c === 'r') { r.push({ s: r.length && r[r.length - 1].u && U(i + 1) ? 'ɾ' : 'r', h: i }); continue; }
    if (DUZ[c]) r.push({ s: DUZ[c], h: i });
  }
  return r;
}

/* ---------- vurgu ---------- */
// Sonek tabloları ve istisnalar espeak-ng'nin `tr` çıktısı ölçülerek çıkarıldı (kara kutu, kod ya da sözlük alınmadı).
// VURGU: "yer:sonek,sonek;..." yer = sondan kaçıncı ünlü; en uzun sonek kazanır; ^ söz başı
/*VURGU*/ const VURGU = '1:amda,rmda,dumda,ğumda,azda,baya,caya,çaya,daya,faya,ğaya,haya,kaya,naya,taya,vaya,yaya,zaya,aza,eza,mza,oza,zza,ççe,emde,ğümde,özde,beye,deye,feye,geye,keye,neye,peye,şeye,teye,veye,yeye,zeye,aze,bze,eze,dinize,öze,cadı,dadı,kadı,nadı,şadı,tadı,yadı,ğırdı,kırdı,lırdı,nırdı,şırdı,atırdı,amlı,amı,dımı,rmı,bayı,cayı,çayı,dayı,fayı,gayı,ğayı,kayı,nayı,payı,tayı,vayı,yayı,zayı,ıyı,azı,dınızı,rzı,dedi,jedi,nedi,pedi,itirdi,ttirdi,beli,deli,geli,keli,neli,şeli,teli,veli,yeli,zeli,ami,emi,dimi,lmi,omi,rmi,smi,zmi,ayi,beyi,deyi,feyi,geyi,keyi,neyi,peyi,şeyi,teyi,veyi,yeyi,zeyi,iyi,azi,ezi,dinizi,uyacak,iyecek,azlık,dedik,nedik,urduk,am,em,dım,kadım,yadım,lım,uyalım,ayım,uyayım,dim,dedim,nedim,lim,iyelim,eyim,km,lm,mm,om,rm,ldum,ndum,urdum,udum,ydum,ğum,düm,ğüm,zm,âm,badan,cadan,dadan,gadan,kadan,nadan,tadan,vadan,yadan,zadan,amdan,ğumdan,azdan,beden,deden,keden,neden,peden,şeden,teden,veden,yeden,emden,yimden,ğümden,ezden,özden,kken,kadın,yadın,amın,dımın,banın,canın,danın,fanın,ganın,hanın,kanın,nanın,panın,şanın,tanın,vanın,yanın,zanın,azın,dedin,fedin,dimin,benin,denin,genin,jenin,kenin,nenin,penin,şenin,tenin,venin,yenin,zenin,ezin,urdun,ğumun,ozun,cadılar,arlar,ırlar,torlar,urlar,dediler,emler,ğır,kır,lır,nır,rır,sır,şır,atır,ıtır,rtır,ttır,vır,yır,zır,air,bir,cir,fir,gir,hir,kir,lir,mir,nir,pir,rir,sir,şir,etir,itir,ttir,vir,yir,dor,for,gor,kor,lor,nor,por,sor,tor,bur,gur,hur,kur,lur,mur,nur,our,rur,sur,şur,ttur,utur,yur,zur,bür,für,gür,kür,lür,mür,nür,rür,şür,atür,ttür,ğdu,ldu,ndu,odu,urdu,udu,ydu,omu,rmu,dumu,ğumu,ozu,ğümü,özü,az,ez,hz,dınız,diniz,dediniz,oz,öz,dunuz,dünüz;2:la,amla,ma,bama,cama,dama,fama,kama,nama,şama,tama,yama,arma,ğırma,sa,ce,çe,le,emle,dimle,me,deme,keme,neme,teme,yeme,erme,itirme,se,fese,kese,ığ,sak,sek,ğil,m,sam,sem,ılım,klım,azım,alim,ilim,klim,slim,lum,num,urum,şum,tum,yum,san,tfen,ken,sen,ır,azdır,ir,emdir,ezdir,or,ğırıyor,ttiriyor,ur,urdur,ür,cakmış,ız,amız,anız,ğiz,liz,emiz,dimiz,eniz,riz,siz,şiz,yiz,deyiz,teyiz,dumuz,ğumuz,ğunuz,uruz,suz,yuz,ğümüz,ğünüz,rüz,süz;3:lada,mada,rada,sada,mda,ağımda,sanda,zda,anızda,sala,mla,sanla,mayla,rayla,zla,ama,rma,zma,sana,masa,rasa,orsa,lata,aya,za,anıza,ece,zce,cede,çede,lede,mede,rede,sede,mde,kende,esende,zde,enizde,male,cele,mele,mle,ceyle,leyle,meyle,seyle,zle,enizle,eme,rme,zme,sane,sene,ese,eçete,lete,mete,rete,eye,ze,anize,enize,adı,ımdı,ırdı,ızdı,lalı,malı,ralı,mlı,dızlı,mı,samı,sanı,dırı,yı,zı,anızı,edi,dirdi,tirdi,izdi,mali,rali,eli,imli,kenli,mi,semi,keni,yi,zi,enizi,asak,adık,malık,ralık,sanlık,zlık,edik,ştirdik,celik,lelik,relik,zlik,rduk,zluk,asam,orsam,esem,adım,dırdım,tırdım,ığım,sanım,dırım,zım,edim,dirdim,ktirdim,ştirdim,ğilim,dirim,zim,um,durdum,dürdüm,müm,adan,mdan,ağımdan,zdan,anızdan,asan,esan,orsan,latan,eden,mden,kenden,zden,eken,orken,esen,leten,adın,dırdın,tırdın,mın,anın,dırın,tırın,zın,anızın,edin,ştirdin,semin,imin,enin,dirin,ştirin,zin,enizin,rdun,mun,durun,zun,dürdün,mün,dürün,müzün,lalar,malar,ralar,salar,ımlar,umlar,sanlar,rlar,dırlar,durlar,ızlar,celer,leler,meler,reler,seler,mler,kenler,dirler,izler,ladır,madır,radır,sadır,ımdır,sandır,zdır,cedir,ledir,medir,redir,mdir,zdir,mdur,rdur,zdur,mdür,du,durdu,şturdu,mu,zu,ğunuzu,dürdü,mlü,mü,dürü,zü,ğünüzü,z,mız,ağımız,nız,sanız,ağınız,mayız,seniz,eyiz,oğumuz,oğunuz,nunuz,ursunuz,usunuz,tunuz;4:ğımda,nızda,nıza,nuza,nizde,nizle,nize,nüze,ığımı,nızı,nizi,ıracak,yacak,direcek,ktirecek,dürecek,yecek,ıralım,yalım,yayım,ştirelim,yelim,leyeyim,ğımdan,nızdan,nizden,ığımın,nızın,nizin,adılar,dırdılar,tırdılar,ediler,ştirdiler,ımıyor,ırıyor,iriyor,dürüyor,mlu,nuzu,nüzü,ğımız,orsanız,adınız,ğınız,yınız,ediniz,nuz,rdunuz;5:ğınızda,ığınıza,ığınızı'; /*VURGU*/
// ISTISNA: "söz=yer" ya da "söz=okunuş"
/*ISTISNA*/ const ISTISNA = 'iyi=ijˈi benim=1 sana=1 sadece=2 senin=1 ile=ˌilɛ onları=2 uzun=1 onların=2 bize=1 izin=1 size=1 değildir=3 ali=alˈi benimle=2 bizi=1 değildi=3 öyle=ˈœjle sizin=1 yoksa=jˌɔksa sizi=1 değilsin=3 kimin=1 yüzden=1 istedim=1 istedi=1 kedi=1 doğum=2 yedi=1 özür=1 onlardan=2 ise=ˈise veya=vejˌa değiliz=3 adı=1 edin=ɛdˈin değildim=3 eden=ɛdˈen adım=1 yedim=1 şeyim=2 posta=2 sordu=1 mavi=maːvˈɪ oğlum=ˈoːlʊm istasyona=2 bizden=1 kızı=1 getirdi=1 kızlar=1 türkiye=3 durdu=1 merhaba=3 kime=kˌimɛ kimi=1 yaptığımı=4 idi=idˈi banka=2 yaptığım=3 yedin=1 meşgulüm=mɛʃɡˈuɫøm ölü=œlˈy avrupa=3 sizden=1 ele=ˈɛle ayı=1 ağrı=2 mezun=1 yiyor=1 sene=1 istanbul=2 kızın=1 yüzde=1 yüzü=1 zordu=1 kredi=1 radyo=2 planın=1 istedin=1 tanıdığım=3 mesele=3 şüpheli=1 değiller=3 iğrenç=ɪjɾˈæntʃ kediler=1 yaşadım=1 sordum=1 kedim=1 götür=1 kıza=1 şiir=1 aldığım=3 değilsiniz=4 yedik=1 benzin=1 abd=ˌabˌedˈɛ diyor=1 yiyorum=2 istasyonda=2 yaptığımız=4 değildin=3 otur=1 iken=ˈicen yasaktır=3 olmadığımı=4 karl=kˈarl veda=vedˌa usandım=3 kısmı=1 bankaya=3 sahibiz=2 ankara=3 yüze=1 almanya=2 dizi=1 avusturya=3 yaşadığım=3 telaffuz=2 uyum=ˈujum ukrayna=2 oturma=2 sadık=1 isveç=2 krizi=1 mali=1 oynayalım=1 doğdum=1 harcadım=1 izmir=2 radyoyu=3 diyorum=2 kaçırdı=1 oynadık=1 üye=yjˈe adın=1 ingiltere=2 kamu=1 toplum=tˈɔplʊm işkence=3 oğlun=oːlˈʊn eli=ɛlˈi kültür=1 hataydı=3 randevum=2 denedin=1 istediler=1 izler=1 ısırdı=1 istasyonu=2 sabır=1 hayalim=hajˈaɫɪm değildik=3 projeyi=1 kızdı=1 bayramı=2 çalıştığım=3 kaldığım=3 değilse=3 olmadığım=3 kimden=1 vardığımda=4 bizde=1 tatlım=tˈatlɯm mahkûm=1 sizler=1 durun=1 trenin=1 yaşadın=1 yaşayacak=1 sizde=1 müze=1 oynadım=1 tanıştığım=3 deneyelim=1 zalim=zˈaɫɪm aradığım=3 ödeyecek=1 tuzu=1 kendimden=1 projeye=1 izi=1 sayı=1 yaşadık=1 bankada=3 tokat=2 üzgünüz=ˈøzɡynøz giriyor=2 analiz=anˈaɫɪz tükendi=3 yiyoruz=2 konya=2 yiyorlar=1 getiriyor=2 oynayacak=1 geçiriyor=2 portekiz=2 bayım=2 istasyondan=2 sıfır=1 oynadın=1 yumi=1 kimler=1 radyoda=3 aydın=2 yaptığınızı=5 durdum=1 bankadan=3 ayırdı=1 antalya=2 adınız=1 malzeme=2 kralı=1 kuzu=1 tükeniyor=tˈycenijɔr sordun=1 maymun=1 kızdan=1 bankanın=3 malı=1 bozdu=1 diyorlar=1 yaşadılar=1 yediler=1 bizler=1 kapadı=1 hazırdı=1 adana=2 mesela=3 uyu=ujˈu ağzı=1 filmden=1 anlamadığım=3 elim=2 oynadılar=1 sağlığınız=4 deneyimi=1 mersin=2 arzu=1 yaptığınız=4 diyorsunuz=3 mesai=3 chris=dʒˈɛhrˈɪs osaka=3 vize=1 i=ˈi isveççe=ɪsvetʃːˈɛ meşgulüz=mɛʃɡˈuɫøz aşığım=3 ab=ˌabˈɛ tecavüz=2 kayseri=3 hoşlandığım=3 gazze=1 yürüyelim=1 nadirdir=3 doktordur=2 yaptığımdan=4 salim=sˈaɫɪm hızda=1 uyandığımda=4 trabzon=2 sakarya=2 artırdı=1 insandı=3 yaşadığımı=4 aklım=ˈaklɯm siyasete=3 tümü=1 aradığınız=4 yazdığım=3 ee=ɛˈe filmler=1 insandan=3 mavidir=maːvˈɪdir filmde=1 çanakkale=3 bankalar=3 hitler=2 istediniz=1 yaşadığımız=4 diyoruz=2 çizdi=1 bıraktığım=3 sarımsak=3 düşürme=2 sally=sˈaɫlj aldığımı=4 yediniz=1 ikiyüzlü=3 maya=1 harcadık=1 umursamıyor=4 yüksektir=3 doğanın=1 aradığımı=4 olayla=3 fenerbahçe=3 kastamonu=4 insani=3 aya=1 sivas=2 pişirme=2 kendinizden=1 benimdir=2 galatasaray=4 ahır=1 geçir=1 kocaeli=kodʒˈɛjlɪ samsun=2 kovdu=1 deneyimin=1 harcayacak=1 tarzın=1 eleştiri=3 afyonkarahisar=3 radyonun=3 ağrıyı=3 kumdan=1 kaçırma=2 tanıştırayım=4 postayla=3 denizli=2 hatay=2 değiştirecek=4 üyeyim=yjejˈim tanıdığımı=4 aldığımız=4 kaldığımız=4 büyür=1 kavgaya=1 istedik=1 aklın=aklˈɯn erzurum=3 irade=3 beşiktaş=2 öte=œtˈe üniforma=2 değilmiş=3 takdirde=3 adımla=2 çadırda=3 yiyorsunuz=3 ebedi=1 planladığım=3 başlasın=baʃlasˈɯn hızı=1 kedin=1 âşığım=3 uşak=2 istesem=2 deneyimli=1 değilsen=3 tanımadığım=3 hanginiz=hˈanɡinɪz ete=ɛtˈe peçete=pˈetʃɛtɛ orduya=3 gaziantep=3 kumda=1 koyayım=1 kurtuluş=3 elazığ=2 karşılaştığımı=4 yapmadığımı=4 benzi=1 ediniz=ɛdinˈiz anın=1 yaratan=3 batman=2 giresun=2 adıyaman=3 ısparta=2 inandığım=3 meteor=1 malatya=2 yozgat=2 reçete=rˈetʃɛtɛ yapayalnız=2 doktorum=2 yapmadığım=3 dayım=2 değildirler=4 ayıracak=1 karşılaştığım=3 domuzlar=3 dinozorlar=1 aradığımda=4 anladığım=3 tekirdağ=2 getirme=2 ulu=uɫˈu elbiseni=3 yiyordum=1 seçimdi=3 anladığımı=4 postayı=3 onlarda=2 osmaniye=osmˈanɪjɛ topluyor=tɔplˈujɔr dosdoğru=3 artvin=2 kapsamlı=3 sermaye=3 cüzdan=1 teresa=3 değillerdi=4 zammı=1 hatırladığım=3 denediniz=1 maviye=maːvˈɪje oğlunuz=ˈoːlunʊz caizse=3 takımım=3 ordunun=3 sağlığım=3 kapadım=1 ağrıya=3 çarçur=1 alışkanlığım=3 iddiaya=1 adımlar=1 süreyle=3 çalıştığımı=4 kaçındı=3 yiyordu=1 uyanığım=3 norveççe=nɔrvetʃːˈɛ çimi=1 pişiriyor=2 bunalımlı=1 müdürle=3 kahveme=2 önemsemiyor=4 endonezce=2 algınlığımı=4 alışığım=3 hoşlanmadığımı=4 çizin=1 masalı=3 aydınlık=3 sansür=1 taşıyacak=1 karate=3 çevirme=2 mesafeden=1 üzereyken=3 öldürdüler=4 kullandığımız=4 dinozor=1 ağzın=1 yardımda=1 dönüştürdü=3 mumu=1 şüpheye=1 istesen=2 iddiayı=1 moralim=moɾˈaɫɪm yüzünüzden=4 ayırdığınız=4 buzun=1 harcadığım=3 durduracak=4 okumuyor=4 somun=1 adımdır=2 kaçırdığım=3 kestirdim=3 tarzda=1 kırklareli=4'; /*ISTISNA*/
// Tek başına vurgulu, tümce içinde vurgusuz sözler
const ZAYIF = new Set(['bir', 'o', 'bu', 'ben', 'biz', 'sen', 'siz', 'şu']);
const VURGUSUZ = new Set(['ve', 'de', 'da', 'ki', 'mi', 'mı', 'mu', 'mü', 'te', 'ta']);

let _vurgu = null, _istisna = null, _enUzun = 0;
function tablolar() {
  if (_vurgu) return;
  _vurgu = new Map(); _istisna = new Map();
  for (const p of VURGU.split(';')) { const [y, l] = p.split(':'); if (l) for (const e of l.split(',')) { _vurgu.set(e, +y); _enUzun = Math.max(_enUzun, e.length); } }
  for (const p of ISTISNA.split(' ')) { const i = p.indexOf('='); if (i > 0) _istisna.set(p.slice(0, i), p.slice(i + 1)); }
}
function vurguYeri(w) {
  const x = '^' + w;
  for (let n = Math.min(_enUzun, x.length); n > 0; n--) { const y = _vurgu.get(x.slice(x.length - n)); if (y) return y; }
  return 1;
}
/** sesler + vurgu imi (vurgulu ünlünün hemen önüne) */
function vurgula(d, yer, im) {
  const u = []; d.forEach((x, i) => { if (x.u) u.push(i); });
  if (!u.length || !yer) return d.map(x => x.s).join('');
  const k = u[Math.max(0, u.length - yer)];
  return d.map((x, i) => (i === k ? (im || 'ˈ') : '') + x.s).join('');
}
/** Tek sözcüğün okunuşu. zayif: tümce içinde vurgusuz söylenebilir */
function sozcuk(w, zayif) {
  tablolar();
  const h = w.replace(/'/g, '');
  if (VURGUSUZ.has(h) || (zayif && ZAYIF.has(h))) return vurgula(sesler(h), 0);
  const x = _istisna.get(h);
  if (x && !/^\d$/.test(x)) return x;
  return vurgula(sesler(h), x ? +x : vurguYeri(h));
}

/* ---------- metin -> okunur sözcükler ---------- */
const kucuk = s => s.normalize('NFC').replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase().replace(/\u0307/g, '');
const BIR = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const ONL = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
const BUYUK = ['', 'bin', 'milyon', 'milyar', 'trilyon'];
const AYLAR = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
const SIRA = { bir: 'birinci', iki: 'ikinci', 'üç': 'üçüncü', 'dört': 'dördüncü', 'beş': 'beşinci', 'altı': 'altıncı', yedi: 'yedinci', sekiz: 'sekizinci', dokuz: 'dokuzuncu', on: 'onuncu', yirmi: 'yirminci', otuz: 'otuzuncu', 'kırk': 'kırkıncı', elli: 'ellinci', 'altmış': 'altmışıncı', 'yetmiş': 'yetmişinci', seksen: 'sekseninci', doksan: 'doksanıncı', 'yüz': 'yüzüncü', bin: 'bininci', milyon: 'milyonuncu', milyar: 'milyarıncı', 'sıfır': 'sıfırıncı' };
const HARF = { a: 'a', b: 'be', c: 'ce', 'ç': 'çe', d: 'de', e: 'e', f: 'fe', g: 'ge', 'ğ': 'yumuşak ge', h: 'he', 'ı': 'ı', i: 'i', j: 'je', k: 'ka', l: 'le', m: 'me', n: 'ne', o: 'o', 'ö': 'ö', p: 'pe', r: 're', s: 'se', 'ş': 'şe', t: 'te', u: 'u', 'ü': 'ü', v: 've', w: 'dabılyu', x: 'iks', y: 'ye', z: 'ze', q: 'kû' };
const KISALTMA = { 'dr': 'doktor', 'prof': 'profesör', 'doç': 'doçent', 'av': 'avukat', 'müh': 'mühendis', 'sn': 'sayın', 'vb': 've benzeri', 'vs': 'vesaire', 'örn': 'örneğin', 'no': 'numara', 'tel': 'telefon', 'cad': 'caddesi', 'sok': 'sokak', 'sk': 'sokak', 'mah': 'mahallesi', 'apt': 'apartmanı', 'bkz': 'bakınız', 'yy': 'yüzyıl', 'alb': 'albay', 'yzb': 'yüzbaşı', 'kom': 'komiser', 'hz': 'hazreti', 'st': 'sent', 'ltd': 'limitet', 'şti': 'şirketi', 'mr': 'mister', 'ör': 'örneğin' };
const BIRIM = { km: 'kilometre', m: 'metre', cm: 'santimetre', mm: 'milimetre', kg: 'kilo', gr: 'gram', g: 'gram', lt: 'litre', ml: 'mililitre', sn: 'saniye', dk: 'dakika', sa: 'saat', tl: 'lira', mb: 'megabayt', gb: 'gigabayt', 'm²': 'metrekare', m2: 'metrekare' };
const OKUNUR = new Set(['tür', 'nato', 'aids', 'mit', 'tema', 'tübitak', 'tomu', 'afad', 'usb', 'ok']);   // harf harf okunmayanlar

/** Tam sayı -> sözcükler */
function sayi(n) {
  n = String(n).replace(/^0+(?=\d)/, '');
  if (n === '0') return 'sıfır';
  if (n.length > 15) return [...n].map(x => BIR[+x] || 'sıfır').join(' ');
  const r = []; const g = Math.ceil(n.length / 3); n = n.padStart(g * 3, '0');
  for (let i = 0; i < g; i++) {
    const a = +n[i * 3], b = +n[i * 3 + 1], c = +n[i * 3 + 2], k = g - 1 - i;
    if (!a && !b && !c) continue;
    if (a) { if (a > 1) r.push(BIR[a]); r.push('yüz'); }
    if (b) r.push(ONL[b]);
    if (c && !(k === 1 && !a && !b && c === 1)) r.push(BIR[c]);
    if (k) r.push(BUYUK[k]);
  }
  return r.join(' ');
}
const rakam = s => [...s].map(x => BIR[+x] || 'sıfır').join(' ');
const sirali = n => { const a = sayi(n).split(' '); const s = a.pop(); return [...a, SIRA[s] || s].join(' '); };
const saat = (s, d) => sayi(s) + (+d ? ' ' + (d[0] === '0' ? 'sıfır ' : '') + sayi(d) : '');
const unluUyumu = w => { const m = [...w].reverse().find(c => UNLU.has(c)) || 'e'; return 'aıâ'.includes(m) ? 'ı' : 'eiî'.includes(m) ? 'i' : 'ouû'.includes(m) ? 'u' : 'ü'; };

/** Yazıyı baştan sona okunur Türkçeye çevirir (noktalama kalır, küçük harf) */
function normallestir(t) {
  t = String(t || '').normalize('NFC')
    .replace(/[’‘ʼ´`′]/g, "'").replace(/[“”„«»"]/g, ' ').replace(/\*+|_+|~+|#+/g, ' ')
    .replace(/\[[^\]]*\]|\([^)]*\)/g, m => /^[\[(]\s*[a-zçğıöşü ]+\s*[\])]$/.test(m) && m.length < 24 ? ', ' : ' ' + m.slice(1, -1) + ' ')   // (fısıldar) gibi sahne notu okunmaz
    .replace(/\.{2,}|…/g, '…').replace(/\s+[-–—]+\s+|[–—]/g, ', ').replace(/&/g, ' ve ').replace(/@/g, ' et ').replace(/\+/g, ' artı ').replace(/=/g, ' eşittir ');
  const S = "(?:'([a-zçğıöşü]+))?";
  const R = (re, f) => { t = t.replace(re, f); };
  R(/(^|[\s,(])[Nn][Oo]\s*[:.]?\s*(?=\d)/g, '$1numara ');
  R(/(^|[\s,(])((?:[A-ZÇĞİÖŞÜ]\.){2,})/g, (m, o, k) => o + [...kucuk(k)].filter(c => c !== '.').map(c => HARF[c] || '').join(''));
  R(/(\d{1,2})[./](\d{1,2})[./](\d{4})/g, (m, g, a, y) => +a >= 1 && +a <= 12 ? `${sayi(g)} ${AYLAR[a - 1]} ${sayi(y)}` : m);
  R(/\b(\d{1,2})[:.]([0-5]\d)(?=\s*('|sular|gibi|de\b|da\b|[,.!?…]|$))/g, (m, s, d) => +s < 25 ? saat(s, d) : m);
  R(/\b(\d{1,2}):([0-5]\d)\b/g, (m, s, d) => saat(s, d));
  R(/([Ss]aat\s+)(\d{1,2})\.([0-5]\d)\b/g, (m, o, s, d) => o + saat(s, d));
  R(/%\s?(\d+)(?:[.,](\d+))?/g, (m, a, b) => 'yüzde ' + sayi(a) + (b ? ' virgül ' + sayi(b) : ''));
  R(/(\d+)(?:[.,](\d+))?\s?%/g, (m, a, b) => 'yüzde ' + sayi(a) + (b ? ' virgül ' + sayi(b) : ''));
  R(/([₺$€£])\s?(\d[\d.]*)(?:,(\d+))?/g, (m, p, a, b) => a + (b ? ',' + b : '') + ' ' + { '₺': 'lira', $: 'dolar', '€': 'avro', '£': 'sterlin' }[p]);
  R(/(\d)\s?([₺$€£])/g, (m, a, p) => a + ' ' + { '₺': 'lira', $: 'dolar', '€': 'avro', '£': 'sterlin' }[p]);
  R(/(\d)\s?TL\b/g, '$1 lira');
  while (/\d\.\d{3}(?!\d)/.test(t)) t = t.replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2');
  R(/\b(0\d{3})\s?(\d{3})\s?(\d{2})\s?(\d{2})\b/g, (m, a, b, c, d) => ['sıfır ' + sayi(a.slice(1)), sayi(b), sayi(c), sayi(d)].join(', '));
  R(/(\d+)\s?(km|cm|mm|kg|gr|lt|ml|dk|sn|m²|m2|mb|gb|m|g)(?![a-zçğıöşü0-9])/gi, (m, a, b) => a + ' ' + (BIRIM[b.toLowerCase()] || b));
  R(/(\d+)\s?[°º]\s?C?/g, '$1 derece');
  R(/(\d+)\s*[-/]\s*(\d+)/g, '$1 $2');
  R(/(\d+)[.,](\d+)/g, (m, a, b) => sayi(a) + (b === '5' ? ' buçuk' : ' virgül ' + (b[0] === '0' ? rakam(b) : sayi(b))));
  R(/(\d+)'?(?:inci|ıncı|uncu|üncü|nci|ncı|ncu|ncü)(?![a-zçğıöşü])/g, (m, a) => sirali(a));
  R(/(\d+)\.(?=\s+[a-zçğıöşüA-ZÇĞİÖŞÜ])/g, (m, a, i, s) => /^\.\s+[a-zçğıöşü]/.test(s.slice(i + a.length)) || /^\.\s+(Bölüm|Kat|Sezon|Sokak|Cadde|Gün|Ağır|Asliye|Aile|Perde|Sahne|Murat|Mehmet|Selim|Noter)/.test(s.slice(i + a.length)) ? sirali(a) : sayi(a) + '.');
  R(/(\d+)(?=\d*\D|$)/g, (m, a) => ' ' + (a.length > 1 && a[0] === '0' ? rakam(a) : sayi(a)) + ' ');
  R(/ +'/g, "'");
  R(/(^|[^A-Za-zÇĞİÖŞÜçğıöşü'])([A-Za-zÇĞİÖŞÜçğıöşü]{1,5})\.(?=\s|$|,)/g, (m, o, k, i, s) => { const v = KISALTMA[kucuk(k)]; const son = i + m.length >= s.length; return v && !(son && /^(no|sok|tel|ör|st)$/i.test(k)) ? o + v + (son ? '.' : '') : m; });
  // büyük harfli kısaltmalar: ünlüsüz ya da bilinen -> harf harf
  R(/(^|[^A-Za-zÇĞİÖŞÜçğıöşü])([A-ZÇĞİÖŞÜ]{2,5})(?![A-Za-zÇĞİÖŞÜçğıöşü])/g, (m, o, k) => {
    const a = kucuk(k); if (OKUNUR.has(a)) return m;
    const unlu = [...a].filter(c => UNLU.has(c)).length;
    if (!unlu || /^(abd|ab|akp|chp|mhp|avm|ptt|tc|öss|kdv|eft|iban|atm|ceo|ssk|sgk|mr|dna|cd|dvd|tv|it|adsl|abs)$/.test(a) && a !== 'iban') return o + [...a].map(c => HARF[c]).join('');
    return m;
  });
  t = kucuk(t);
  R(/(^|[\s,.!?…])(usb|ok)(?=[\s'.,!?…]|$)/g, (m, o, k) => o + (k === 'ok' ? 'okey' : 'uesbe'));
  R(/(^|\s)(tv|dvd|cd|sms|gps|pdf|ltd)(?=[\s'.,!?…]|$)/g, (m, o, k) => o + [...k].map(c => HARF[c]).join(''));
  R(/(^|\s)(p?[sş]{2,}t*|p[sş]+t+|ş+t|hm+|h+|m{2,}|ı+h+|öf{2,}|üf{2,}|of{2,}|pf+)(?=[\s.,!?…]|$)/g, (m, o, k) => o + ({ 'ş': 'şışt', s: 'şışt', h: k[1] === 'm' ? 'hım' : 'hıh', m: 'hım', 'ı': 'ıh', 'ö': 'öf', 'ü': 'üf', o: 'of', p: k[1] === 'f' ? 'pöf' : 'pışt' })[k[0]]);
  R(/([aeıioöuüh])\1{2,}/g, '$1$1'); R(/([^aeıioöuü\s.,!?;:…'])\1{2,}/g, '$1');
  R(/[^a-zçğıöşüâîûqwx' .,!?;:…-]/g, ' '); R(/-/g, ' ');
  R(/\s+([.,!?;:…])/g, '$1'); R(/([.,!?;:…])(?=[^\s.,!?;:…'])/g, '$1 '); R(/,(\s*,)+/g, ','); R(/^[\s,.;:]+/, '');
  return t.replace(/\s+/g, ' ').trim();
}

/** Okunur metin -> parçalar: [{sozler:[{yazi, ses}], son:'.'|','|'?'|'!'|'…'|';'|':'|''}] */
function parcala(t) {
  const r = []; const re = /([^.,!?;:…]*)([.,!?;:…]*)/g; let m;
  while ((m = re.exec(t)) && (m[0] || re.lastIndex < t.length)) {
    const w = m[1].trim().split(/\s+/).map(x => x.replace(/^'+|'+$/g, '')).filter(x => /[a-zçğıöşüâîûqwx]/.test(x)).map(x => /[aeıioöuüâîû]/.test(x) ? x : [...x].map(c => HARF[c] || '').join(''));   // ünlüsüz: harf harf
    const n = m[2]; const son = !n ? '' : n.includes('?') ? '?' : n.includes('!') ? '!' : n[0];
    if (!w.length) { if (r.length && son) r[r.length - 1].son = son; if (!m[0]) re.lastIndex++; continue; }
    const s = [];
    for (let i = 0; i < w.length; i++) {
      // "ister misin" tek söz gibi okunur
      if (w[i] === 'ister' && /^misin(iz)?$/.test(w[i + 1] || '')) { s.push({ yazi: w[i], ses: 'ɪstˈɛr' }, { yazi: w[i + 1], ses: w[i + 1] === 'misin' ? 'misɪn' : 'misinɪz', bitisik: 1 }); i++; continue; }
      s.push({ yazi: w[i], ses: sozcuk(w[i], i < w.length - 1) });
    }
    r.push({ sozler: s, son });
  }
  return r;
}
/** Metin -> espeak/piper biçiminde IPA dizgesi (sınama için) */
function ipa(metin, hazir) {
  return parcala(hazir ? metin : normallestir(metin)).map(p => p.sozler.map((s, i) => (i && !s.bitisik ? ' ' : '') + s.ses).join('') + (p.son === '…' ? '' : p.son)).join(' ').trim();
}

const API = { normallestir, parcala, ipa, sozcuk, sesler, sayi };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else kok.TTSG2P = API;
})(typeof self !== 'undefined' ? self : this);
