/* Kanca sahne motoru: çizimleri WebGL2 ile oynatır.
   Tek bir resimden göz kırpma, konuşma, baş hareketi ve kamera derinliği üretir. */
window.K = window.K || {};
{
  const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)');
  const DUYGU = ['sakin', 'mutlu', 'ofkeli', 'uzgun', 'saskin', 'sinsi'];
  const kis = (x, a, b) => Math.min(b, Math.max(a, x));
  const kar = (a, b, t) => a + (b - a) * t;
  const yum = (a, b, x) => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const cikis = t => 1 - Math.pow(1 - kis(t, 0, 1), 3);
  const gurultu = (t, s) => Math.sin(t * 1.3 + s * 7.1) * .5 + Math.sin(t * 2.1 + s * 3.7) * .3 + Math.sin(t * 3.7 + s * 1.9) * .2;

  /* Mekân ayarları: hava = parçacık türü, odak = arka plan bulanıklığı, isik = karaktere yansıyan ton */
  const MEKAN = {
    kuafor: { ad: 'Kuaför' }, terzi: { ad: 'Terzi atölyesi', hava: 'toz' }, asmutfak: { ad: 'Lokanta mutfağı', hava: 'buhar' }, vapur: { ad: 'Vapur' }, havalimani: { ad: 'Havalimanı' }, cami: { ad: 'Cami avlusu', hava: 'toz' }, kafe: { ad: 'Kafe', hava: 'buhar' }, daire: { ad: 'Modern daire' }, cati: { ad: 'Çatı', hava: 'toz' }, otobus: { ad: 'Otobüs' }, banka: { ad: 'Banka' }, tamirhane: { ad: 'Tamirhane', hava: 'toz' }, kutuphane: { ad: 'Kütüphane', hava: 'toz' }, studyo: { ad: 'Stüdyo' }, spor: { ad: 'Boks salonu', hava: 'toz' }, tarla: { ad: 'Tarla', hava: 'toz' }, kantin: { ad: 'Kantin', hava: 'buhar' }, sinif: { ad: 'Sınıf', hava: 'toz' }, bakkal: { ad: 'Bakkal' }, kahvehane: { ad: 'Kahvehane', hava: 'buhar' }, berber: { ad: 'Berber' }, halisaha: { ad: 'Halı saha' }, otel: { ad: 'Otel lobisi', hava: 'toz' }, koy: { ad: 'Köy yolu', hava: 'toz' }, bodrum: { ad: 'Bodrum', hava: 'toz' }, belediye: { ad: 'Devlet dairesi' },
    yali: { ad: 'Yalı salonu', hava: 'toz' }, holding: { ad: 'Holding katı', hava: 'toz' }, hastane: { ad: 'Hastane koridoru' },
    mahalle: { ad: 'Mahalle', hava: 'toz' }, sahil: { ad: 'Boğaz kıyısı' }, mutfak: { ad: 'Mutfak', hava: 'buhar' },
    kapi: { ad: 'Apartman kapısı', hava: 'toz' }, arasokak: { ad: 'Ara sokak', hava: 'yagmur' }, dugun: { ad: 'Düğün salonu', hava: 'yaprak' },
    mahkeme: { ad: 'Duruşma salonu', hava: 'toz' }, araba: { ad: 'Araba' }, teras: { ad: 'Teras', hava: 'toz' },
    avlu: { ad: 'Taş avlu', hava: 'toz' }, yatakodasi: { ad: 'Yatak odası', hava: 'toz' }, lokanta: { ad: 'Lokanta', hava: 'toz' },
    metro: { ad: 'Metro' }, depo: { ad: 'Liman deposu', hava: 'toz' }, kulis: { ad: 'Kulis', hava: 'toz' },
    oturma: { ad: 'Oturma odası', hava: 'toz' }, cadde: { ad: 'Şehir caddesi' }, merdiven: { ad: 'Apartman merdiveni', hava: 'toz' }, asansor: { ad: 'Asansör kabini', hava: 'toz' }, buro: { ad: 'Açık ofis, gece' }, okul: { ad: 'Okul koridoru', hava: 'toz' },
    hastaoda: { ad: 'Hasta odası', hava: 'toz' }, sorgu: { ad: 'Sorgu odası', hava: 'toz' }, otogar: { ad: 'Otogar, gece' }, mezarlik: { ad: 'Mezarlık, gece' }
  };
  /* eylem planları: yüz göstermeyen, tam kare çizimler (plan/<kod>.webp) */
  const EYLEM_ODAK = { dinleyen: .62 };   // asıl iş resmin ortasında değilse yatay odak
  const EYLEM = { omuzael: 'Omza konan el', ense: 'Ensedeki doğum lekesi', enseiz: 'Ensedeki yara izi', bebekel: 'Bebek eli', bilek: 'Yakalanan bilek', kucak: 'Kucaklaşma', gelinsirt: 'Gelin, sırtından', bossandalye: 'Boş sandalye', cocukel: 'Tutulan çocuk eli', cantakaristir: 'Karıştırılan çanta', gozluk: 'Bırakılan gözlük', yuzukcikar: 'Yüzüğünü çıkaran kadın', anahtarver: 'Avuca bırakılan anahtar', parasay: 'Para sayan eller', bavul: 'Kapanan bavul', kapicarp: 'Çarpan kapı', topuklu: 'Merdiveni koşan kadın', ustakos: 'Merdiveni koşan usta', yasliel: 'Masada tutulan yaşlı el', elsik: 'El sıkışma', yirtma: 'Yırtılan kâğıt', kapikolu: 'Kapı kolunu indiren el', golge: 'Buzlu camda bekleyen gölge', gidenkadin: 'Sokakta uzaklaşan kadın', gidenadam: 'Koridorda uzaklaşan adam', merdivenkos: 'Merdiveni koşarak çıkan ayaklar', pencere: 'Perdeyi aralayıp sokağa bakan biri', yuzlesme: 'Gün batımında karşı karşıya iki kişi', sarilma: 'Sımsıkı sarılan eller', elele: 'Masada el üstünde el', cekmece: 'Gizlice açılan çekmece', imza: 'Sözleşmeye atılan imza', direksiyon: 'Direksiyonu sıkan eller', kirik: 'Yere düşen çay tepsisi', corba: 'Çorbaya uzanan kaşık', ocak: 'Ocakta yanan tencere', yirtik: 'Yan yana gelen iki yırtık yarım', birlesen: 'Birleşen kesik kâğıt', ikicay: 'Yan yana iki bardak çay', dinleyen: 'Kapıyı dinleyen genç kadın' };
  const ozelCizim = new Map();   // diziye özel çizilen nesne: 'cizim:<no>' -> svg adresi
  const cizimMi = e => String(e || '').startsWith('cizim:');
  const ozelResim = new Map();   // kişinin kendi mekân fotoğrafı: 'ozel:<no>' -> data adresi
  const mekanYol = m => m.startsWith('ozel:') ? ozelResim.get(m) : m.includes('/') ? `${m}.webp` : `mekan/${m}.webp`;
  const mekanVar = m => !!m && (!!MEKAN[m] || ozelResim.has(m));
  /* telefon ekranının türü: yazar söylemediyse metinden anlaşılır */
  const telTur = p => { const y = String(p.yazi || '').toLocaleLowerCase('tr').trim(); if (/^(gelen arama|görüntülü arıyor|arıyor|seni arıyor)/.test(y)) return 'arama'; if (/^(aranıyor|çalıyor)/.test(y)) return 'aranan'; if (/^(ses kaydı|sesli mesaj)/.test(String(p.kimden || '').toLocaleLowerCase('tr')) || /^(ses kaydı|sesli mesaj)|\d+ ?(sn|dk|saniye|dakika)$/.test(y)) return 'ses'; return ['giden', 'arama', 'aranan', 'ses'].includes(p.tel) ? p.tel : 'mesaj'; };
  const ESYA = ['yuzuk', 'anahtar', 'zarf', 'dosya', 'kolye', 'patik', 'saat', 'usb', 'foto'];
  const FOTO_YER = ['sahil', 'teras', 'avlu', 'mahalle'];   // yüzlü fotoğrafın çekildiği yer, kişiye göre hep aynı
  /* tuvale yazı çizmeden önce yazı tipi inmiş olmalı; inmezse en çok 1,2 sn beklenir ve yedek tiple çizilir */
  let yaziSoz = null;
  const yaziHazir = () => yaziSoz || (yaziSoz = !document.fonts || !document.fonts.load ? Promise.resolve() : Promise.race([Promise.allSettled(['600 60px Caveat', '400 60px Anton', '700 30px Figtree'].map(f => document.fonts.load(f, 'Aağışçöüİ 0123'))), new Promise(r => setTimeout(r, 1200))]));
  /* kostüm rengi: [giysinin tonu, genişliği, kaydırma, doygunluk]. Yalnız tene ve saça yakın olmayan renkler değişir */
  const KOSTUM = { e_patron: [.62, .11, [[-.3, .7], [.42, .55], [0, .12]]], e_kobalt: [.62, .1, [[-.24, .75], [.33, .8], [.14, .7]]], e_mavi: [.56, .1, [[-.2, .7], [0, .08], [.3, .55]]], k_zumrut: [.44, .12, [[.17, .9], [.5, .8], [.34, .75]]], k_ogretmen: [.49, .1, [[.3, .7], [-.12, .8], [.44, .7]]], k_kot: [.6, .1, [[0, .1], [-.2, .6], [.2, .5]]], k_nine: [.78, .12, [[-.2, .9], [-.34, .7], [.16, .9]]], k_lila: [.74, .12, [[-.16, 1], [-.3, .8], [.18, 1]]], e_genc: [.62, .1, [[-.24, .8], [.36, .9], [0, .12]]], e_bez: [.62, .1, [[-.26, .5], [0, .15], [.4, .4]]], e_kazak: [.4, .12, [[.2, .8], [.55, .8], [0, .15]]] };
  const kosBul = k => { const r = k.kostum && KOSTUM[k.oyuncu]; if (!r) return [0, 0, 0, 0]; const q = r[2][(k.kostum - 1) % r[2].length]; return [r[0], r[1], q[0], q[1]]; };
  const KALABALIK = ['k_mercan', 'e_kobalt', 'k_sari', 'e_deri', 'k_gul', 'e_haki', 'k_bakir'];   // dolu salonda sırtı dönük duranlar
  /* telefon ekranı ve mektup kâğıdının resim içindeki yeri (0..1) */
  const TEL = { x0: .249, y0: .117, x1: .760, y1: .826 }, KAGIT = { x0: .2, y0: .135, x1: .8, y1: .845 };

  const VS = `#version 300 es
  in vec2 a; uniform vec4 uKutu; uniform float uAyna,uEgim,uEkran; out vec2 p; out vec2 e;
  void main(){ vec2 q=uKutu.xy+a*uKutu.zw; if(uEgim!=0.){ vec2 d=(q-.5)*vec2(uEkran,1.); float c=cos(uEgim),s=sin(uEgim); q=.5+vec2(d.x*c-d.y*s,d.x*s+d.y*c)/vec2(uEkran,1.); } e=q; p=vec2(mix(a.x,1.-a.x,uAyna),a.y); gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0,1); }`;
  const KIRP = `uniform vec4 uKirp; uniform float uEn;
  float kirp(vec2 e){ if(uKirp.w==0.) return 1.; float d=(e.y-(uKirp.x+(e.x-.5)*uKirp.y))*uKirp.w; float r=smoothstep(0.,.0016,d); if(uKirp.z>0.) r*=smoothstep(0.,.0016,uKirp.z-(d)); return r; }`;
  const FS_ARKA = `#version 300 es
  precision highp float; in vec2 p; in vec2 e; out vec4 o; uniform sampler2D uR,uD; uniform vec3 uCam; uniform vec2 uPar; uniform float uBul,uOran,uAyna2,uKoyu,uRenk,uT,uYat; ${KIRP}
  void main(){ float k=kirp(e); if(k<=0.) discard;
    vec2 m=(e-.5)*vec2(uOran,1.); float ca=cos(uYat),sa=sin(uYat); m=vec2(m.x*ca+m.y*sa,m.y*ca-m.x*sa);
    vec2 u=uCam.xy+m*vec2(1./.6667,1.)/uCam.z; vec2 b=u;
    for(int i=0;i<3;i++){ float d=texture(uD,vec2(mix(u.x,1.-u.x,uAyna2),u.y)).r; u=b+uPar*(d-.45); }
    u=clamp(u,.002,.998); u.x=mix(u.x,1.-u.x,uAyna2);
    vec3 c; if(uBul<.3) c=textureLod(uR,u,0.).rgb; else { c=vec3(0); float r=uBul*.0032; for(int i=0;i<10;i++){ float t=float(i)*2.39996+.5; float q=sqrt((float(i)+.5)/10.); vec3 s=textureLod(uR,u+vec2(cos(t),sin(t)*.667)*r*q,uBul*.55).rgb; c+=s; } c/=10.; }
    float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uRenk); c*=uKoyu; o=vec4(c,1.)*k; }`;
  const FS_KISI = `#version 300 es
  precision highp float; in vec2 p; in vec2 e; out vec4 o; uniform sampler2D uA,uB,uKp; uniform vec4 uKR[2],uKA[2]; uniform float uK,uLod,uGoz,uAgiz,uRenk,uSilme,uBul; uniform vec4 uBas; uniform vec2 uYuz; uniform vec3 uTon,uKenar; uniform float uSol,uPers; uniform vec3 uOm; uniform vec4 uY[10],uKos; uniform vec2 uBak,uAlt; ${KIRP}
  vec4 yumus(sampler2D t,vec2 p,float l){ if(uBul<1.2) return textureLod(t,p,l); float r=exp2(l)*.00052; vec4 c=vec4(0); for(int i=0;i<9;i++){ float a=float(i)*2.39996, q=sqrt((float(i)+.5)/9.); c+=textureLod(t,p+vec2(cos(a),sin(a)*.664)*r*q*1.5,max(0.,l-1.1)); } return c/9.; }
  vec3 boya(vec3 c,float a){ if(a<.02) return c; vec3 r=c/a; float mx=max(r.r,max(r.g,r.b)),mn=min(r.r,min(r.g,r.b)),d=mx-mn; if(d<.012) return c; float h=mx==r.r?mod((r.g-r.b)/d,6.):mx==r.g?(r.b-r.r)/d+2.:(r.r-r.g)/d+4.; h/=6.; float uz=abs(fract(h-uKos.x+.5)-.5); float m=smoothstep(uKos.y,uKos.y*.72,uz)*smoothstep(.05,.16,d/mx); if(m<=0.) return c; h=fract(h+uKos.z); vec3 k=clamp(abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.); float st=min(1.,d/mx*uKos.w); vec3 y=mx*mix(vec3(1.),k,st); float l0=dot(r,vec3(.3,.59,.11)),l1=dot(y,vec3(.3,.59,.11)); y*=clamp(l0/max(l1,.02),.5,1.6); return mix(c,min(y,vec3(1.))*a,m); }
  vec4 oku(sampler2D t,sampler2D kp,vec2 p,int n){
    vec4 L=uY[n],R=uY[n+1],M=uY[n+2],C=uY[n+3]; float ek=uY[n+4].x;
    if(uPers!=0.){ float d=C.y-p.y; p.x=C.x+(p.x-C.x)*(1.+uPers*d); if(uPers>0.&&d>0.) p.y=C.y-d*(1.+uPers*.42*d); }   /* alttan ya da üstten bakış: yüz çeneden alna doğru daralır ya da genişler */
    float w=smoothstep(C.y+.13,C.y-.12,p.y); vec2 nk=vec2(C.x,C.y+.06); vec2 q=p-nk; float a=uBas.z*w; q=vec2(q.x*cos(a)*1.+q.y*1.505*sin(a),(q.y*1.505*cos(a)-q.x*sin(a))/1.505); p=nk+q-uBas.xy*w; p.y+=uBas.w*(1.-w*.4)*smoothstep(1.02,.55,p.y);
    float fx=(p.x-C.x)/(C.z*1.05), fy=(p.y-(C.y+C.w)*.5)/((C.y-C.w)*.62); float fm=max(0.,1.-fx*fx)*max(0.,1.-fy*fy); vec4 Z=uY[n+4]; vec2 bn=(p-Z.zw)/vec2(C.z*.36,(C.y-C.w)*.17); fm+=.3*exp(-dot(bn,bn)); p-=uYuz*fm;   /* baş dönüşü: burun yanaktan çok kayar, uzak yanak daralır */
    if(uBak.x!=0.||uBak.y!=0.) for(int i=0;i<2;i++){ vec4 E=i==0?L:R; float yk=max(E.z-E.y,.012); vec2 g=vec2((p.x-E.x)/(E.w*.98),(p.y-(E.y+E.z)*.5)/(yk*.62)); float k=max(0.,1.-g.x*g.x)*smoothstep(1.,.55,abs(g.y)); p.x-=uBak.x*E.w*.46*k; p.y-=uBak.y*yk*.2*k; }
    vec4 ic=vec4(0); float gap=M.z-M.y; float acik=smoothstep(.004,.018,gap); float open=uAgiz*(C.y-C.w)*.1*(1.-.5*acik);
    if(open>.0004){ vec4 K=uY[n+4]; float lx=clamp((p.x-M.x)/M.w,-1.15,1.15); float cz=(K.y-K.x)*.5*lx+((K.x+K.y)*.5-M.y)*lx*lx*(1.-.6*acik); p.y-=cz*(1.-smoothstep(.02,.09,abs(p.y-M.y-cz)));
      float kay=cz*(1.-smoothstep(.02,.09,abs(p.y-M.y)));
      float dx=(p.x-M.x)/(M.w*mix(.62,.84,uAgiz)); float hx=max(0.,1.-dx*dx); float pr=mix(hx,sqrt(hx),.4); float yU=M.y-open*pr*.14, yL=M.z+open*pr; float jx=smoothstep(1.,.3,abs(p.x-C.x)/(C.z*.95));
      if(p.y>yL){ float s=open*mix(pr,jx,smoothstep(0.,.045,p.y-yL))*(1.-smoothstep(C.y-.015,C.y+.075,p.y)); p.y-=s; }
      else if(p.y>=yU&&pr>.02){ float f=(p.y-yU)/max(yL-yU,.0001); float ke=min(p.y-yU,yL-p.y); float dolu=smoothstep(.0,.0032,ke)*(1.-smoothstep(.006,.014,gap));
        float dis=smoothstep(.02,.16,f)*(1.-smoothstep(.26,.36,f))*smoothstep(.95,.45,abs(dx))*smoothstep(.3,.7,uAgiz); float dil=smoothstep(.55,.95,f)*smoothstep(.9,.2,abs(dx));
        vec3 r=mix(mix(vec3(.2,.055,.07),vec3(.87,.81,.77),dis*.92),vec3(.6,.24,.25),dil*.8); ic=vec4(r,1.)*dolu; p.y=mix(M.y,M.z,f); }
      else { p.y+=open*pr*.14*(1.-smoothstep(0.,.03,yU-p.y)); }
      p.y+=kay; }
    vec4 c=yumus(t,p,uLod+uBul); if(uKos.y>0.&&p.y>C.y-.01) c.rgb=boya(c.rgb,c.a); float ka=textureLod(t,p,5.2).a; c.rgb+=uKenar*c.a*smoothstep(.97,.5,ka)*.55; c=mix(c,vec4(ic.rgb,1.)*c.a,ic.a);
    int g=n/5; if(uGoz>.01&&uKR[g].z>0.){ vec2 v=(p-uKR[g].xy)/uKR[g].zw; if(v.x>0.&&v.x<1.&&v.y>0.&&v.y<1.){ vec4 A=uKA[g]; float ind=(1.-uGoz)*A.w/uKR[g].w; vec2 at=vec2(v.x*A.z,A.x+v.y*A.y); float ort=textureLod(kp,at,uLod+uBul).a; vec4 k=v.y+ind<1.?textureLod(kp,vec2(at.x,A.x+(v.y+ind)*A.y),uLod+uBul):vec4(0); c=c*(1.-k.a*ort)+k*ort*c.a; } }
    return (p.y<0.||p.y>1.)?vec4(0):c; }
  void main(){ float k=kirp(e); if(k<=0.) discard; vec2 pg=vec2(p.x*1.24-.12,p.y); vec4 c=oku(uB,uKp,pg,5); if(uK<1.){ vec4 a=oku(uA,uKp,pg,0); c=mix(a,c,uK); }
    float l=dot(c.rgb,vec3(.3,.59,.11)); c.rgb=mix(vec3(l),c.rgb,uRenk)*uTon; if(uSol>0.) c*=smoothstep(0.,uSol,p.x)*smoothstep(0.,uSol,1.-p.x);
    if(uOm.z>0.){ float dx=max(0.,min(p.x,1.-p.x)*1.24-.02); if(dx<uOm.z){ float q=1.-dx/uOm.z, yk=(p.x<.5?uOm.x:uOm.y)+uOm.z*1.15*(1.-sqrt(max(0.,1.-q*q))); float d=p.y-yk; c.rgb=mix(c.a*vec3(.11,.04,.07),c.rgb,smoothstep(.004,.011,d)); c*=smoothstep(-.0015,.0025,d); } }   /* resmin yan kenarında dik kesilen omuz yuvarlanır */
    c.rgb*=mix(1.,.62,smoothstep(.55,1.05,e.y)); if(uAlt.y>0.) c*=1.-smoothstep(uAlt.x,uAlt.y,e.y); o=c*k*uSilme; }`;
  const FS_DUZ = `#version 300 es
  precision highp float; in vec2 p; in vec2 e; out vec4 o; uniform sampler2D uR; uniform float uAlfa,uParla,uLod; uniform vec3 uTon; ${KIRP}
  void main(){ vec4 c=textureLod(uR,p,uLod); c.rgb*=uTon; float s=smoothstep(.09,0.,abs(p.x+p.y*.35-uParla)); c.rgb+=c.a*s*.5; o=c*uAlfa*kirp(e); }`;
  const FS_HAVA = `#version 300 es
  precision highp float; in vec2 p; in vec2 e; out vec4 o; uniform float uT,uOran,uTur,uFlas,uKarart,uVin; uniform vec3 uIs;
  float h(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
  void main(){ vec2 q=vec2(e.x*uOran,e.y); vec3 c=vec3(0); float a=0.;
    if(uTur==1.){ for(int i=0;i<3;i++){ float s=5.+float(i)*4.; vec2 g=q*s+vec2(uT*.11+float(i)*3.,-uT*.16-sin(uT*.3+float(i))*.2); vec2 c0=floor(g); vec2 f=fract(g)-.5; float r=h(c0+float(i)*17.); vec2 of=vec2(h(c0+3.),h(c0+9.))-.5; float d=length(f-of*.7); float b=smoothstep(.11*r+.02,0.,d)*step(.62,r)*(.35+.3*sin(uT*1.4+r*40.)); c+=uIs*b*.38; } }
    if(uTur==2.){ for(int i=0;i<3;i++){ float s=13.+float(i)*9.; vec2 g=vec2(q.x*s+q.y*s*.12,q.y*(2.4+float(i)*.6)-uT*(4.6+float(i)*1.3)); vec2 c0=floor(g); vec2 f=fract(g); float r=h(vec2(c0.x,c0.y+float(i)*31.)); float b=smoothstep(.09,0.,abs(f.x-.2-r*.6))*smoothstep(0.,.35,f.y)*smoothstep(1.,.75,f.y)*step(.72,r); c+=vec3(.72,.82,1.)*b*.17; } }
    if(uTur==3.){ for(int i=0;i<2;i++){ float s=4.+float(i)*2.5; vec2 g=q*s+vec2(sin(uT*.6+q.y*3.)*.35,-uT*(.42+float(i)*.12)); vec2 c0=floor(g); vec2 f=fract(g)-.5; float r=h(c0+float(i)*7.); float t=uT*(1.+r)+r*30.; f-=vec2(h(c0+2.)-.5,h(c0+5.)-.5)*.5; f=mat2(cos(t),sin(t),-sin(t),cos(t))*f; float d=length(f*vec2(1.,1.9+sin(t)*.9)); float b=smoothstep(.095,.075,d)*step(.66,r); c=mix(c,vec3(1.,.86,.86)*.9,b); a=max(a,b*.85); } }
    if(uTur==4.){ float n=0.; vec2 g=q*2.6+vec2(sin(uT*.2)*.4,uT*.22); for(int i=0;i<4;i++){ n+=sin(g.x*1.7+g.y*1.1+uT*.3)*.25; g=g*1.7+vec2(1.3,.7); } c+=vec3(1.,.95,.88)*max(0.,n)*.07*smoothstep(.95,.35,e.y); }
    float v=smoothstep(.42,.98,length((e-vec2(.5,.47))*vec2(.92,1.02)))*uVin; float al=smoothstep(.60,1.02,e.y)*.55*uVin; float kara=1.-(1.-v*.72)*(1.-al)*(1.-uKarart);
    float gr=(h(e*vec2(913.,1531.)+fract(uT)*61.)-.5)*.045; vec3 r=c*(1.-uKarart)+vec3(gr); a=max(a*(1.-uKarart),kara); r=mix(r,vec3(1.,.97,.92),uFlas); a=max(a,uFlas); o=vec4(max(r,vec3(0.)),a); }`;

  const kelimeSar = (c, metin, en) => { const s = []; let r = ''; for (const w of metin.split(/\s+/)) { const d = r ? r + ' ' + w : w; if (c.measureText(d).width > en && r) { s.push(r); r = w; } else r = d; } if (r) s.push(r); return s; };
  const yuvarlak = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

  const buyukCizim = new Set();   // masaya sığmayan çizimler (cizim kodu)
  /* kim kime bakıyor: karşısı yazılmadıysa aynı yerde en yakın çekimde konuşan öteki kişidir. Kadroda önce gelen solda durur; iki kişi hep birbirine döner */
  const yonu = (l, i, bul, kadro) => { const p = l[i]; if (!p || !p.kim || p.t === 'esya' || p.t === 'yer') return {}; const kim = bul(p.kim); if (!kim) return {}; let es = bul(p.karsi); for (const j of es ? [] : [i - 1, i + 1, i - 2, i + 2, i - 3]) { const q = l[j]; if (!q || !q.kim || (q.mekan || p.mekan) !== (p.mekan || q.mekan)) continue; const o = bul(q.kim); if (o && o !== kim) { es = o; break; } } return es ? { es: es.ad, taraf: kadro.indexOf(kim) < kadro.indexOf(es) ? -1 : 1 } : {}; };
  let yuzler = null, kapak = {}, yuzSoz = null;
  const yuzYukle = () => yuzSoz || (yuzSoz = Promise.all(['kadro/yuzler.json', 'kadro/kapak.json'].map(y => fetch(y).then(r => r.json()))).then(([j, k]) => { kapak = k; return (yuzler = j); }));

  function olustur(tuval, { dpr = 2, ustOran = null, enCok = 18 } = {}) {
    const gl = tuval.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    const derle = (t, k) => { const s = gl.createShader(t); gl.shaderSource(s, k); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = fs => { const p = gl.createProgram(); gl.attachShader(p, derle(gl.VERTEX_SHADER, VS)); gl.attachShader(p, derle(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
    let P, tampon;
    const kur = () => {
      P = { arka: prog(FS_ARKA), kisi: prog(FS_KISI), duz: prog(FS_DUZ), hava: prog(FS_HAVA) };
      tampon = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    };
    kur();
    const doku = new Map(); let sayac = 0;
    const dokuYap = (kaynak, mip = true) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, kaynak); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const resim = yol => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('resim yüklenemedi: ' + yol)); i.src = yol; });
    function al(yol) {
      let d = doku.get(yol); if (d) { d.son = ++sayac; return d.soz; }
      d = { son: ++sayac, t: null }; doku.set(yol, d);
      d.soz = resim(yol).then(i => { if (!doku.has(yol)) return null; d.t = dokuYap(i); d.w = i.naturalWidth; d.h = i.naturalHeight; if (yol.startsWith('kadro/') && !yol.includes('_kapak')) d.omuz = omuzOlc(i), d.bas = basOlc(i); if ((yol.startsWith('mekan/') || yol.startsWith('data:')) && !yol.startsWith('data:image/svg') && !yol.endsWith('_d.webp')) d.ort = ortalama(i); budama(); return d; }).catch(e => { doku.delete(yol); throw e; });
      return d.soz;
    }
    const budama = () => { if (doku.size <= enCok) return; const s = [...doku.entries()].filter(x => x[1].t && !sabit.has(x[0])).sort((a, b) => a[1].son - b[1].son); while (doku.size > enCok && s.length) { const [k, d] = s.shift(); gl.deleteTexture(d.t); doku.delete(k); } };
    const sabit = new Set();
    const omuzOlc = i => { const c = document.createElement('canvas'), w = 42, h = 126; c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, w, h); const v = x.getImageData(0, 0, w, h).data, ilk = k => { for (let y = 0; y < h; y++) if (v[(y * w + k) * 4 + 3] > 140) return y / h; return 1; }; return [ilk(1), ilk(w - 2)]; };
    const basOlc = i => { const c = document.createElement('canvas'), w = 84, h = 126; c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, w, h); const v = x.getImageData(0, 0, w, h).data; let a = w, b = 0; for (let y = 0; y < h * .5; y++) for (let q = 0; q < w; q++) if (v[(y * w + q) * 4 + 3] > 150) { a = Math.min(a, q); b = Math.max(b, q); } return [a / w, (b + 1) / w]; };
    const ortalama = i => { const c = document.createElement('canvas'); c.width = c.height = 6; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, 6, 6); const v = x.getImageData(0, 0, 6, 6).data; let r = 0, g = 0, b = 0, m = 0, mr = 0, mg = 0, mb = 0; for (let k = 0; k < v.length; k += 4) { r += v[k]; g += v[k + 1]; b += v[k + 2]; const l = v[k] * .3 + v[k + 1] * .59 + v[k + 2] * .11; if (l > m) { m = l; mr = v[k]; mg = v[k + 1]; mb = v[k + 2]; } } const n = v.length / 4 * 255; return { r: r / n, g: g / n, b: b / n, par: [mr / 255, mg / 255, mb / 255] }; };

    let G = 0, Y = 0, oran = .5, sabitB = null, altYer = 0;
    function boyut() { if (sabitB) { if (G !== sabitB[0] || Y !== sabitB[1]) { tuval.width = G = sabitB[0]; tuval.height = Y = sabitB[1]; oran = G / Y; yaziKirli = true; } return; } const w = tuval.clientWidth || tuval.width, h = tuval.clientHeight || tuval.height, d = Math.min(window.devicePixelRatio || 1, dpr); const W = Math.round(w * d), H = Math.round(h * d); if (W && H && (W !== G || H !== Y)) { tuval.width = G = W; tuval.height = Y = H; oran = W / H; yaziKirli = true; } }

    /* --- yazı katmanı: altyazı, üst yazı, telefon ve mektup --- */
    const yz = document.createElement('canvas'), yc = yz.getContext('2d'); let yaziT = null, yaziKirli = false, yaziBos = true;
    const nz = document.createElement('canvas'), nc = nz.getContext('2d'); let nesneT = null;
    const yazi = { alt: null, ust: null, jenerik: null, isim: null, soru: null };
    function yaziCiz(zaman) {
      if (!G) return; const olcek = Math.min(1, 1080 / G), W = Math.round(G * olcek), H = Math.round(Y * olcek); if (yz.width !== W || yz.height !== H) { yz.width = W; yz.height = H; } yc.clearRect(0, 0, W, H); yaziBos = true; const b = W / 390;
      if (yazi.alt && yazi.alt.metin) {
        yaziBos = false; const a = yazi.alt, bas = a.ic; yc.font = `${bas ? 'italic 700' : '800'} ${Math.round((a.metin.length > 60 ? 21 : 24) * b)}px Figtree, system-ui, sans-serif`; { const en = Math.max(...a.metin.split(/\s+/).map(w => yc.measureText(w).width)); if (en > W * .88) yc.font = yc.font.replace(/(\d+)px/, (_, n) => Math.floor(n * W * .88 / en) + 'px'); } yc.textAlign = 'center'; yc.textBaseline = 'alphabetic'; yc.lineJoin = 'round';
        const sat = kelimeSar(yc, a.metin, W * .84), sy = Math.round((a.metin.length > 60 ? 28 : 32) * b); let y = a.tepe ? H * a.y : H * a.y - (sat.length - 1) * sy / 2; let n = 0;
        if (a.rol && a.tepe) { yc.save(); yc.lineJoin = 'round'; yc.strokeStyle = 'rgba(12,4,8,.85)'; yc.lineWidth = 5.5 * b; const N = a.kim.toLocaleUpperCase('tr'), f1 = `400 ${Math.round(25 * b)}px Anton, Impact, sans-serif`, f2 = `650 ${Math.round(16 * b)}px Figtree, system-ui, sans-serif`; yc.font = f1; const w1 = yc.measureText(N).width; yc.font = f2; const w2 = yc.measureText(a.rol).width, x0 = Math.max(12 * b, W / 2 - (w1 + w2 + 10 * b) / 2), y1 = y - sy + 1 * b; yc.textAlign = 'left'; yc.font = f1; yc.strokeText(N, x0, y1); yc.fillStyle = '#fff6ea'; yc.fillText(N, x0, y1); yc.font = f2; yc.strokeText(a.rol, x0 + w1 + 10 * b, y1); yc.fillStyle = '#8ff5e2'; yc.fillText(a.rol, x0 + w1 + 10 * b, y1); yc.restore(); yc.textAlign = 'center'; }
        else if (a.rol) { yc.save(); const N = a.kim.toLocaleUpperCase('tr'); yc.lineJoin = 'round'; yc.strokeStyle = 'rgba(12,4,8,.8)'; yc.font = `600 ${Math.round(16 * b)}px Figtree, system-ui, sans-serif`; yc.lineWidth = 5 * b; const y1 = y - sy - 4 * b; yc.strokeText(a.rol, W / 2, y1); yc.fillStyle = '#8ff5e2'; yc.fillText(a.rol, W / 2, y1); yc.font = `400 ${Math.round(32 * b)}px Anton, Impact, sans-serif`; yc.lineWidth = 6.5 * b; yc.strokeText(N, W / 2, y1 - 23 * b); yc.fillStyle = '#fff6ea'; yc.fillText(N, W / 2, y1 - 23 * b); yc.restore(); }
        else if (a.kim) { yc.save(); yc.font = `700 ${Math.round(16 * b)}px Figtree, system-ui, sans-serif`; yc.fillStyle = 'rgba(0,0,0,.55)'; yc.strokeStyle = 'rgba(0,0,0,.6)'; yc.lineWidth = 4 * b; yc.strokeText(a.kim, W / 2, y - sy); yc.fillStyle = '#8ff5e2'; yc.fillText(a.kim, W / 2, y - sy); yc.restore(); }
        for (const s of sat) { const g = yc.measureText(s).width; let x = W / 2 - g / 2; yc.textAlign = 'left'; for (const w of s.split(' ')) { const okundu = n <= a.aktif; yc.strokeStyle = 'rgba(12,4,8,.92)'; yc.lineWidth = 6.5 * b; yc.strokeText(w, x, y); yc.fillStyle = okundu ? '#fff6ea' : 'rgba(255,246,234,.62)'; yc.fillText(w, x, y); x += yc.measureText(w + ' ').width; n++; } y += sy; }
      }
      if (yazi.ust) { yaziBos = false; yc.save(); yc.globalAlpha = yazi.ust.alfa ?? 1; yc.textAlign = 'center'; yc.font = `750 ${Math.round(23 * b)}px Figtree, system-ui, sans-serif`; yc.lineJoin = 'round'; yc.strokeStyle = 'rgba(12,4,8,.88)'; yc.lineWidth = 6 * b; yc.fillStyle = '#fff6ea'; let y = H * .2; for (const s of kelimeSar(yc, yazi.ust.metin, W * .78)) { yc.strokeText(s, W / 2, y); yc.fillText(s, W / 2, y); y += 31 * b; } yc.restore(); }
      if (yazi.jenerik) { yaziBos = false; const j = yazi.jenerik; yc.save(); yc.globalAlpha = j.alfa ?? 1; yc.textAlign = 'center'; yc.textBaseline = 'middle'; const m = j.baslik.toLocaleUpperCase('tr'); let p = 96 * b; yc.font = `400 ${p}px Anton, Impact, sans-serif`; const en = Math.max(...m.split(' ').map(w => yc.measureText(w).width)); p *= Math.min(1.25, W * .84 / en); yc.font = `400 ${Math.round(p)}px Anton, Impact, sans-serif`; const st = kelimeSar(yc, m, W * .86), sy = p * 1.12; let y = H * .46 - (st.length - 1) * sy / 2; yc.shadowColor = 'rgba(0,0,0,.6)'; yc.shadowBlur = 24 * b; yc.fillStyle = '#fff6ea'; for (const s of st) { yc.fillText(s, W / 2, y); y += sy; } if (j.alt) { yc.font = `600 ${Math.round(17 * b)}px Figtree, system-ui, sans-serif`; yc.fillText(j.alt, W / 2, y - sy * .28 + 10 * b); } yc.restore(); }
      if (yazi.isim) { yaziBos = false; const n = yazi.isim; yc.save(); yc.globalAlpha = n.alfa; yc.textAlign = 'left'; yc.textBaseline = 'alphabetic'; const x = 22 * b + (1 - n.alfa) * -14 * b, y = H * (n.ust ? .4 : .74); yc.font = `400 ${Math.round(30 * b)}px Anton, Impact, sans-serif`; yc.lineJoin = 'round'; yc.strokeStyle = 'rgba(12,4,8,.75)'; yc.lineWidth = 6 * b; const A = n.ad.toLocaleUpperCase('tr'); yc.strokeText(A, x, y); yc.fillStyle = '#fff6ea'; yc.fillText(A, x, y); yc.font = `600 ${Math.round(16 * b)}px Figtree, system-ui, sans-serif`; yc.lineWidth = 5 * b; yc.strokeText(n.rol, x, y + 22 * b); yc.fillStyle = '#8ff5e2'; yc.fillText(n.rol, x, y + 22 * b); yc.restore(); }
      if (yazi.soru) { yaziBos = false; const q = yazi.soru; yc.save(); yc.globalAlpha = q.alfa; yc.textAlign = 'center'; yc.textBaseline = 'middle'; yc.fillStyle = 'rgba(28,6,15,.72)'; yc.fillRect(0, 0, W, H); yc.fillStyle = '#fff6ea'; yc.font = `400 ${Math.round(38 * b)}px Anton, Impact, sans-serif`; let y = H * .3; for (const s of kelimeSar(yc, q.soru, W * .84)) { yc.fillText(s, W / 2, y); y += 50 * b; } y += 26 * b; for (const [h, m, z, r] of [['A', q.a, '#7ff0dc', '#2b0b16'], ['B', q.b, '#fff6ea', '#2b0b16']]) { yc.fillStyle = z; yuvarlak(yc, W * .08, y, W * .84, 66 * b, 18 * b); yc.fill(); yc.fillStyle = r; yc.font = `700 ${Math.round((m.length > 26 ? 18 : 21) * b)}px Figtree, system-ui, sans-serif`; { const st = kelimeSar(yc, `${h}: ${m}`, W * .76).slice(0, 2); st.forEach((t, i) => yc.fillText(t, W / 2, y + (34 + (i - (st.length - 1) / 2) * 23) * b)); } y += 80 * b; } yc.fillStyle = '#fff6ea'; yc.font = `600 ${Math.round(19 * b)}px Figtree, system-ui, sans-serif`; yc.fillText('A mı, B mi? Yorumlara yaz.', W / 2, y + 26 * b); yc.restore(); }
      if (!yaziT) { yaziT = gl.createTexture(); }
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, yaziT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, yz); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
    }
    function nesneYazisi(pl, u) {
      const W = pl.esya === 'telefon' ? 520 : 640, H = pl.esya === 'telefon' ? 1084 : 1136; if (nz.width !== W || nz.height !== H) { nz.width = W; nz.height = H; } nc.clearRect(0, 0, W, H);
      if (pl.esya === 'telefon') {
        const tur = telTur(pl), F = (k, p) => { nc.font = `${k} ${p}px Figtree, system-ui, sans-serif`; }, kd = (pl.kimden || 'Bilinmeyen numara').trim() || 'Bilinmeyen numara', harf = kd.replace(/[^\p{L}\p{N}]/gu, '').charAt(0).toLocaleUpperCase('tr') || '?';
        const sigdir = (m, k, p, en, alt = 20) => { F(k, p); while (nc.measureText(m).width > en && p > alt) F(k, --p); };
        nc.save(); yuvarlak(nc, 0, 0, W, H, 54); nc.clip(); nc.textBaseline = 'middle';
        if (tur === 'arama' || tur === 'aranan') {   /* gelen ya da giden arama: tam ekran, yanıp genişleyen halkalar */
          const g = nc.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5d1a32'); g.addColorStop(1, '#23070f'); nc.fillStyle = g; nc.fillRect(0, 0, W, H); const cx = W / 2, cy = 400;
          for (let i = 0; i < 3; i++) { const t = (u * .62 + i / 3) % 1; nc.strokeStyle = `rgba(127,240,220,${.5 * (1 - t)})`; nc.lineWidth = 5; nc.beginPath(); nc.arc(cx, cy, 96 + t * 104, 0, 7); nc.stroke(); }
          nc.fillStyle = '#7ff0dc'; nc.beginPath(); nc.arc(cx, cy, 94, 0, 7); nc.fill(); nc.fillStyle = '#3d1020'; nc.textAlign = 'center'; F(800, 88); nc.fillText(harf, cx, cy + 5); nc.fillStyle = '#fff6ea'; sigdir(kd, 750, 58, W - 70, 26); nc.fillText(kd, cx, 156); F(600, 34); nc.fillStyle = 'rgba(255,246,234,.85)'; nc.fillText(tur === 'arama' ? 'arıyor' + '.'.repeat(1 + Math.floor(u * 2) % 3) : 'aranıyor' + '.'.repeat(1 + Math.floor(u * 2) % 3), cx, 218);
          const kol = (x, y, r, z, don) => { nc.fillStyle = z; nc.beginPath(); nc.arc(x, y, r, 0, 7); nc.fill(); nc.save(); nc.translate(x, y); nc.rotate(don); nc.strokeStyle = '#fff'; nc.lineWidth = 13; nc.lineCap = 'round'; nc.beginPath(); nc.arc(0, 26, 36, -2.45, -.7); nc.stroke(); nc.lineWidth = 21; for (const k of [-1, 1]) { nc.beginPath(); nc.moveTo(k * 27, 3); nc.lineTo(k * 31, 10); nc.stroke(); } nc.restore(); };
          const by = H * .665;   /* altyazı bu düğmelerin altında kalsın */
          if (tur === 'arama') { kol(138, by, 62, '#d8432f', 0); kol(W - 138, by - Math.abs(Math.sin(u * 5)) * 12, 62, '#1f9d6b', -2.3); } else kol(cx, by, 66, '#d8432f', 0);
        } else {
          const g = nc.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fbf3ec'); g.addColorStop(1, '#f2e4dc'); nc.fillStyle = g; nc.fillRect(0, 0, W, H); const giden = tur === 'giden', bas = giden ? .35 : .9;
          nc.fillStyle = '#3d1020'; nc.fillRect(0, 0, W, 184); nc.fillStyle = '#7ff0dc'; nc.beginPath(); nc.arc(82, 122, 38, 0, 7); nc.fill(); nc.fillStyle = '#3d1020'; nc.textAlign = 'center'; F(800, 38); nc.fillText(harf, 82, 124); nc.textAlign = 'left'; nc.fillStyle = '#fff6ea'; sigdir(kd, 750, 38, W - 180); nc.fillText(kd, 138, 104); F(600, 30); nc.fillStyle = '#ffdfd6'; nc.fillText(giden || tur === 'ses' ? 'çevrimiçi' : u < bas ? 'yazıyor…' : 'şimdi', 138, 148);
          if (u < bas && !giden && tur !== 'ses') { nc.fillStyle = '#fff'; yuvarlak(nc, 34, 232, 140, 78, 36); nc.fill(); for (let i = 0; i < 3; i++) { nc.fillStyle = `rgba(61,16,32,${.35 + .5 * Math.max(0, Math.sin(u * 9 - i))})`; nc.beginPath(); nc.arc(76 + i * 29, 271, 9, 0, 7); nc.fill(); } }
          else if (tur === 'ses') {   /* sesli mesaj: oynat düğmesi ve dalga */
            const z = cikis(u / .25), h = 176; nc.save(); nc.translate(34, 232); nc.globalAlpha = z; nc.fillStyle = '#fff'; nc.shadowColor = 'rgba(61,16,32,.18)'; nc.shadowBlur = 16; nc.shadowOffsetY = 4; yuvarlak(nc, 0, 0, W - 68, h, 34); nc.fill(); nc.shadowColor = 'transparent'; nc.fillStyle = '#3d1020'; nc.beginPath(); nc.arc(62, 70, 38, 0, 7); nc.fill(); nc.fillStyle = '#fff'; nc.beginPath(); if (u > .5) { nc.rect(48, 52, 10, 36); nc.rect(66, 52, 10, 36); } else { nc.moveTo(51, 50); nc.lineTo(82, 70); nc.lineTo(51, 90); } nc.fill();
            const n = 26, gec = kis((u - .5) / 6, 0, 1); for (let i = 0; i < n; i++) { const b = 10 + 44 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * .61 + 1)); nc.fillStyle = i / n < gec ? '#c2314f' : 'rgba(61,16,32,.35)'; yuvarlak(nc, 120 + i * 12, 70 - b / 2, 7, b, 3.5); nc.fill(); } nc.fillStyle = '#2b0b16'; sigdir(pl.yazi || '', 650, 32, W - 130); nc.fillText(pl.yazi || '', 30, 142); nc.restore();
          } else {
            const m = pl.yazi || '', yp = m.length > 62 ? 40 : 46; F(650, yp); const s = kelimeSar(nc, m, W - 130), sy = yp * 1.26, h = s.length * sy + 44, w = Math.min(W - 60, Math.max(...s.map(x => nc.measureText(x).width), 60) + 60), z = cikis((u - bas) / .22); nc.save(); nc.translate(giden ? W - 34 - w : 34, 232); nc.scale(.85 + .15 * z, .85 + .15 * z); nc.globalAlpha = z; nc.fillStyle = giden ? '#bff5ea' : '#fff'; nc.shadowColor = 'rgba(61,16,32,.18)'; nc.shadowBlur = 16; nc.shadowOffsetY = 4; yuvarlak(nc, 0, 0, w, h, 34); nc.fill(); nc.shadowColor = 'transparent'; nc.fillStyle = '#2b0b16'; nc.textBaseline = 'alphabetic'; s.forEach((x, i) => nc.fillText(x, 30, 20 + yp + i * sy)); nc.restore(); if (giden) { F(600, 28); nc.fillStyle = 'rgba(43,11,22,.7)'; nc.textAlign = 'right'; nc.textBaseline = 'middle'; nc.fillText(u < bas + .7 ? 'gönderiliyor' : 'iletildi', W - 44, 232 + h + 30); nc.textAlign = 'left'; }
          }
          nc.fillStyle = '#fff'; yuvarlak(nc, 34, H - 116, W - 68, 72, 36); nc.fill(); nc.textBaseline = 'middle'; nc.fillStyle = 'rgba(61,16,32,.6)'; F(500, 28); nc.fillText('Mesaj', 70, H - 79); nc.fillStyle = '#7ff0dc'; nc.beginPath(); nc.arc(W - 72, H - 80, 27, 0, 7); nc.fill();
        }
        nc.fillStyle = '#0b0508'; yuvarlak(nc, W / 2 - 62, 18, 124, 34, 17); nc.fill(); nc.restore();
      } else {
        if (pl.kagit === 'kareli') { nc.lineWidth = 1.6; const kare = 44, A = (v, t) => .34 * Math.min(1, v / 60, (t - v) / 60); for (let x = kare / 2; x < W; x += kare) { nc.strokeStyle = `rgba(52,92,138,${Math.max(.1, A(x, W))})`; nc.beginPath(); nc.moveTo(x, 0); nc.lineTo(x, H); nc.stroke(); } for (let y = kare / 2; y < H; y += kare) { nc.strokeStyle = `rgba(52,92,138,${Math.max(.1, A(y, H))})`; nc.beginPath(); nc.moveTo(0, y); nc.lineTo(W, y); nc.stroke(); } }
        nc.fillStyle = pl.kalem === 'kirmizi' ? 'rgba(186,24,38,.96)' : 'rgba(30,20,44,.96)'; const m = pl.yazi || ''; const p = m.length > 90 ? 56 : m.length > 45 ? 68 : 84; nc.font = `600 ${p}px Caveat, cursive`; nc.textBaseline = 'alphabetic'; nc.textAlign = 'left'; const s = kelimeSar(nc, m, W - 50); const top = s.join(' ').length, gor = Math.floor(kis((u - .25) / Math.max(.8, top * .035), 0, 1) * top); let n = 0; const y0 = Math.max(110, H * .42 - s.length * p * .55); s.forEach((x, i) => { const k = kis(gor - n, 0, x.length); n += x.length + 1; nc.fillText(x.slice(0, k), 25, y0 + i * p * 1.12); });
      }
      if (!nesneT) nesneT = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, nesneT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nz); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
    }

    /* --- elle çizilen nesneler: yüzlü fotoğraf, resmî evrak, buzlu cam --- */
    const elDoku = (ad, w, h, ciz) => { let d = doku.get(ad); if (!d) { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); d = { son: 0, t: dokuYap(c), w, h, soz: null }; d.soz = Promise.resolve(d); doku.set(ad, d); } d.son = ++sayac; return d; };
    const tohumla = m => [...m].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const fotoAd = (k, k2) => `el:foto:${k.oyuncu}:${k2 ? k2.oyuncu : ''}`;
    /* albümden çıkmış gibi duran baskı: kişinin kendi yüzü, sıcak renk, beyaz kenar, köşede kırık */
    async function fotoYap(k, k2) {
      const ad = fotoAd(k, k2); if (doku.get(ad)) return; const yer = FOTO_YER[tohumla(ad) % FOTO_YER.length], l = await Promise.all([resim(`mekan/${yer}.webp`), resim(yolK(k.oyuncu, 'mutlu')), k2 && resim(yolK(k2.oyuncu, 'mutlu'))]);
      elDoku(ad, 760, 900, (x, w, h) => {
        x.lineJoin = 'round'; x.fillStyle = '#1d0b13'; x.beginPath(); x.roundRect(8, 8, w - 16, h - 16, 16); x.fill(); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#dccdbd'); x.fillStyle = g; x.beginPath(); x.roundRect(18, 18, w - 36, h - 36, 10); x.fill();
        const X = 58, Y0 = 58, W = w - 116, H = h - 196; x.save(); x.beginPath(); x.rect(X, Y0, W, H); x.clip(); x.filter = 'blur(5px)'; const a = l[0], o = W * 1.5 / a.naturalWidth; x.drawImage(a, X - W * .25, Y0 - 160, a.naturalWidth * o, a.naturalHeight * o); x.filter = 'none';
        const bas = (i, q, gx, yb, gy, ayna) => { const f = yuzler[q.oyuncu].mutlu || yuzler[q.oyuncu].sakin, fh = f.cene[1] - f.alin[1], ih = yb / fh, iw = ih * i.naturalWidth / i.naturalHeight, ex = (f.irisSol[0] + f.irisSag[0]) / 2, ey = (f.irisSol[1] + f.irisSag[1]) / 2; x.save(); x.translate(gx, gy - ey * ih); if (ayna) x.scale(-1, 1); x.drawImage(i, -ex * iw, 0, iw, ih); x.restore(); };
        if (k2) { bas(l[2], k2, X + W * .69, H * .36, Y0 + H * .47, true); bas(l[1], k, X + W * .33, H * .38, Y0 + H * .5); } else bas(l[1], k, X + W * .5, H * .46, Y0 + H * .43);
        x.globalCompositeOperation = 'soft-light'; x.fillStyle = 'rgba(255,196,120,.55)'; x.fillRect(X, Y0, W, H); x.globalCompositeOperation = 'saturation'; x.fillStyle = 'rgba(128,120,110,.32)'; x.fillRect(X, Y0, W, H); x.globalCompositeOperation = 'source-over'; const v = x.createRadialGradient(X + W / 2, Y0 + H / 2, H * .3, X + W / 2, Y0 + H / 2, H * .72); v.addColorStop(0, 'rgba(60,20,10,0)'); v.addColorStop(1, 'rgba(60,20,10,.5)'); x.fillStyle = v; x.fillRect(X, Y0, W, H);
        x.strokeStyle = 'rgba(255,250,240,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(X + W, Y0 + 90); x.lineTo(X + W - 66, Y0 + 40); x.lineTo(X + W - 96, Y0); x.stroke(); x.strokeStyle = 'rgba(255,250,240,.4)'; x.beginPath(); x.moveTo(X, Y0 + H * .62); x.quadraticCurveTo(X + W * .3, Y0 + H * .6, X + W * .52, Y0 + H * .635); x.stroke(); x.restore(); x.strokeStyle = 'rgba(29,11,19,.55)'; x.lineWidth = 4; x.strokeRect(X, Y0, W, H);
      });
    }
    /* gazete: manşet, haber fotoğrafı (karakterin kendi yüzü, siyah beyaz ve noktalı baskı), sütunlar */
    const gazeteAd = (pl, k) => `el:gazete:${k ? k.oyuncu : ''}|${pl.yazi || ''}`;
    async function gazeteYap(pl, k) {
      const ad = gazeteAd(pl, k); if (doku.get(ad)) return; const l = k ? await Promise.all([resim(`mekan/${FOTO_YER[tohumla(ad) % FOTO_YER.length]}.webp`), resim(yolK(k.oyuncu, 'sakin'))]) : null;
      elDoku(ad, 860, 1120, (x, w, h) => {
        x.lineJoin = x.lineCap = 'round'; x.fillStyle = '#1d0b13'; x.beginPath(); x.moveTo(14, 30); x.lineTo(w - 20, 12); x.lineTo(w - 10, h - 20); x.lineTo(26, h - 10); x.closePath(); x.fill(); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f4ecd9'); g.addColorStop(.6, '#e6dcc6'); g.addColorStop(1, '#c9bda6'); x.fillStyle = g; x.beginPath(); x.moveTo(26, 42); x.lineTo(w - 32, 25); x.lineTo(w - 23, h - 32); x.lineTo(38, h - 22); x.closePath(); x.fill();
        const M = 'rgba(29,16,14,.92)', X = 76, W = w - 152; x.fillStyle = M; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '900 60px Georgia, "Times New Roman", serif'; x.fillText('Günün Sesi', w / 2, 116); x.fillRect(X, 138, W, 4); x.fillRect(X, 147, W, 1.5); x.font = '600 20px Georgia, serif'; x.textAlign = 'left'; x.fillText('Yerel haber', X, 174); x.textAlign = 'right'; x.fillText('Sayfa 3', X + W, 174); x.fillRect(X, 188, W, 1.5);
        const m = pl.yazi || 'Haber'; let q = 78, st; do { x.font = `900 ${q}px Georgia, "Times New Roman", serif`; st = kelimeSar(x, m, W); } while ((st.length > 3 || st.some(s => x.measureText(s).width > W)) && (q -= 4) > 40); x.textAlign = 'left'; const sy = q * 1.1; let y = 188 + sy; st.forEach((s, i) => x.fillText(s, X, y + i * sy)); y += (st.length - 1) * sy + q * .42;
        const sutun = (x0, y0, en, alt) => { x.fillStyle = 'rgba(29,16,14,.34)'; for (let j = 0, yy = y0; yy < alt; yy += 21, j++) { const kisa = j % 7 === 6; x.fillRect(x0 + (j % 7 === 0 ? 16 : 0), yy, en * (kisa ? .58 : 1) - (j % 7 === 0 ? 16 : 0), 8); } }, alt = h - 78;
        if (l) {
          const fw = Math.round(W * .64), fh = Math.min(Math.round(fw * 1.12), alt - y - 60), c = document.createElement('canvas'); c.width = fw; c.height = fh; const z = c.getContext('2d'), a = l[0], o = fw * 1.5 / a.naturalWidth; z.filter = 'grayscale(1) contrast(.8) brightness(1.15) blur(3px)'; z.drawImage(a, -fw * .25, -fh * .3, a.naturalWidth * o, a.naturalHeight * o); z.filter = 'grayscale(1) contrast(1.15) brightness(1.12)';
          const f = yuzler[k.oyuncu].sakin, i = l[1], ih = fh * .5 / (f.cene[1] - f.alin[1]), iw = ih * i.naturalWidth / i.naturalHeight; z.drawImage(i, fw * .5 - (f.irisSol[0] + f.irisSag[0]) / 2 * iw, fh * .44 - (f.irisSol[1] + f.irisSag[1]) / 2 * ih, iw, ih); z.filter = 'none';
          z.globalCompositeOperation = 'multiply'; z.fillStyle = 'rgba(70,52,40,.16)'; for (let j = 0; j < fh; j += 5) for (let n = (j / 5 % 2) * 2.5; n < fw; n += 5) z.fillRect(n, j, 2.4, 2.4); z.fillStyle = '#eadfc8'; z.fillRect(0, 0, fw, fh); x.drawImage(c, X, y); x.strokeStyle = M; x.lineWidth = 3; x.strokeRect(X, y, fw, fh); sutun(X + fw + 26, y + 2, W - fw - 26, alt); const yA = y + fh + 26; if (alt - yA > 40) { sutun(X, yA, fw / 2 - 12, alt); sutun(X + fw / 2 + 12, yA, fw / 2 - 12, alt); }
        } else { const en = (W - 52) / 3; for (let n = 0; n < 3; n++) sutun(X + n * (en + 26), y + 6, en, alt); }
        const kat = x.createLinearGradient(0, h * .5 - 34, 0, h * .5 + 34); kat.addColorStop(0, 'rgba(60,40,24,0)'); kat.addColorStop(.48, 'rgba(60,40,24,.2)'); kat.addColorStop(.52, 'rgba(255,250,238,.34)'); kat.addColorStop(1, 'rgba(255,250,238,0)'); x.fillStyle = kat; x.fillRect(30, h * .5 - 34, w - 58, 68);
      });
    }
    const ortada = e => e === 'telefon' || e === 'mektup' || buyukCizim.has(e);   /* kendi resmi olan ya da masaya sığmayan nesne */
    const evrakAd = pl => `el:evrak:${pl.kimden || ''}|${pl.yazi || ''}`;
    function evrakYap(pl) {
      return elDoku(evrakAd(pl), 820, 1120, (x, w, h) => {
        x.lineJoin = x.lineCap = 'round'; x.fillStyle = '#1d0b13'; x.beginPath(); x.moveTo(20, 26); x.lineTo(w - 26, 14); x.lineTo(w - 12, h - 30); x.lineTo(30, h - 12); x.closePath(); x.fill(); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#fffdf6'); g.addColorStop(.7, '#f1ece2'); g.addColorStop(1, '#cfd6d8'); x.fillStyle = g; x.beginPath(); x.moveTo(32, 38); x.lineTo(w - 38, 27); x.lineTo(w - 25, h - 42); x.lineTo(42, h - 25); x.closePath(); x.fill();
        x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#241019'; const bas = (pl.kimden || 'Resmî evrak').toLocaleUpperCase('tr'); let p = 58; do x.font = `800 ${p}px Figtree, system-ui, sans-serif`; while (x.measureText(bas).width > w - 170 && --p > 28); x.fillText(bas, w / 2, 150); x.fillRect(90, 178, w - 180, 5); x.fillRect(90, 190, w - 180, 2);
        const cubuk = (y, o) => { x.fillStyle = 'rgba(36,16,25,.17)'; x.beginPath(); x.roundRect(90, y, (w - 180) * o, 15, 7); x.fill(); }; cubuk(238, 1); cubuk(272, .94); cubuk(306, .7);
        const m = pl.yazi || ''; let q = m.length > 60 ? 54 : 64; x.font = `750 ${q}px Figtree, system-ui, sans-serif`; let st = kelimeSar(x, m, w - 200); while (st.length > 6 && q > 34) { x.font = `750 ${q -= 4}px Figtree, system-ui, sans-serif`; st = kelimeSar(x, m, w - 200); } const sy = q * 1.3, y0 = 400; x.textAlign = 'left'; st.forEach((s, i) => { const en = x.measureText(s).width; x.fillStyle = 'rgba(255,206,84,.5)'; x.beginPath(); x.roundRect(86, y0 + i * sy - q * .84, en + 28, q * 1.12, 8); x.fill(); x.fillStyle = '#1d0b13'; x.fillText(s, 100, y0 + i * sy); });
        let y = y0 + st.length * sy + 8; for (const o of [.97, .88, 1, .52]) { if (y > h - 300) break; cubuk(y, o); y += 34; }
        x.save(); x.translate(w - 236, h - 190); x.rotate(-.22); x.strokeStyle = 'rgba(178,32,48,.82)'; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 104, 0, 7); x.stroke(); x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 84, 0, 7); x.stroke(); x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 19 : 44; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fillStyle = 'rgba(178,32,48,.7)'; x.fill(); for (let i = 0; i < 24; i++) { x.save(); x.rotate(i * Math.PI / 12); x.fillRect(-3, -76, 6, 13); x.restore(); } x.restore();
        x.strokeStyle = '#2b3f8f'; x.lineWidth = 7; x.beginPath(); x.moveTo(120, h - 170); x.bezierCurveTo(170, h - 290, 200, h - 80, 236, h - 190); x.bezierCurveTo(260, h - 250, 270, h - 120, 310, h - 180); x.bezierCurveTo(340, h - 215, 350, h - 150, 410, h - 192); x.stroke(); x.fillStyle = 'rgba(36,16,25,.5)'; x.fillRect(110, h - 130, 320, 4);
        x.strokeStyle = 'rgba(29,11,19,.14)'; x.lineWidth = 5; x.beginPath(); x.moveTo(36, h * .52); x.lineTo(w - 30, h * .515); x.stroke();
      });
    }
    const camArka = () => elDoku('el:cam0', 90, 160, (x, w, h) => { const g = x.createRadialGradient(w * .5, h * .4, 4, w * .5, h * .45, h * .62); g.addColorStop(0, '#ffe3ad'); g.addColorStop(.5, '#e59a52'); g.addColorStop(1, '#4a1d18'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    const camOn = () => elDoku('el:cam1', 520, 1040, (x, w, h) => {
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,240,214,${i % 2 ? .04 : .1})`; x.fillRect(i * w / 40, 0, w / 40, h); } const rs = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }; for (let i = 0; i < 900; i++) { const a = rs(i + 1), b = rs(i + 5000); x.fillStyle = `rgba(255,246,230,${.05 + .1 * ((i * 37) % 10) / 10})`; x.beginPath(); x.arc(a * w, b * h, 2 + (i % 4), 0, 7); x.fill(); }
      const k = (a, b, c, d) => { x.fillStyle = '#160609'; x.fillRect(a - 6, b - 6, c + 12, d + 12); const g = x.createLinearGradient(a, 0, a + c, 0); g.addColorStop(0, '#6b3322'); g.addColorStop(.4, '#4a2017'); g.addColorStop(1, '#2a1010'); x.fillStyle = g; x.fillRect(a, b, c, d); }; k(-10, -10, 62, h + 20); k(w - 52, -10, 62, h + 20); k(-10, h * .8, w + 20, h * .2); k(-10, -10, w + 20, 56); k(-10, h * .28, w + 20, 26);
      x.fillStyle = '#160609'; x.beginPath(); x.roundRect(w - 128, h * .69, 108, 34, 17); x.fill(); x.fillStyle = '#e0a94e'; x.beginPath(); x.roundRect(w - 122, h * .69 + 6, 96, 22, 11); x.fill(); x.fillStyle = '#fff1c4'; x.beginPath(); x.roundRect(w - 114, h * .69 + 9, 60, 6, 3); x.fill();
    });

    /* --- sahne durumu --- */
    let S = null, agizH = 0, agiz = 0, basla = 0, son = 0, kareNo = 0;
    const kisiler = new Map();   // oyuncu -> göz kırpma ve ifade geçişi
    const EGIK = { uzgun: [.022, .011], ofkeli: [0, .008], sinsi: [-.024, .003], mutlu: [.012, -.004], saskin: [0, -.008] }, SIFIR2 = [0, 0];   /* duyguya göre başın yatışı ve öne eğilişi */
    const kisiD = o => { let k = kisiler.get(o); if (!k) kisiler.set(o, k = { s: [...o].reduce((a, c) => a + c.charCodeAt(0), 0) % 97, kirp: 1 + Math.random() * 3, onceki: null, simdi: null, gecis: 0 }); return k; };
    const yolG = o => `kadro/${o}_kapak.webp`;
    const yolK = (o, d) => `kadro/${o}_${DUYGU.includes(d) ? d : 'sakin'}.webp`;

    /* konuşan orta uzaklıktayken karşısındaki ön planda karanlık bir omuz olarak durur: vesikalık görünümü kırar */
    const omuzMu = pl => !!pl.karsi && (pl.cekim === 'omuz' || (pl.cekim === 'gogus' && pl.t === 'soz'));
    /* kamera açısı: yazar söylemediyse duygudan çıkar. Öfke ve sinsilik alttan, üzüntü üstten, sarsılan an eğik */
    const aciBul = pl => pl.aci || (pl.cekim === 'ikili' || pl.cekim === 'gozler' ? 'duz' : pl.efekt === 'carpma' || pl.efekt === 'sarsinti' || (pl.duygu === 'saskin' && pl.cekim === 'yakin') ? 'egik' : pl.duygu === 'ofkeli' || pl.duygu === 'sinsi' ? 'alttan' : pl.duygu === 'uzgun' ? 'ustten' : 'duz');
    async function yukle(pl, bul) {
      await yuzYukle(); const y = []; const m = mekanVar(pl.mekan) ? pl.mekan : null; if (m) { y.push(mekanYol(m)); if (MEKAN[m]) y.push(`mekan/${m}_d.webp`); }
      const k = bul && pl.kim ? bul(pl.kim) : null, k2 = bul && pl.karsi ? bul(pl.karsi) : null; if (k && pl.t !== 'esya' && pl.t !== 'yer' && yuzler[k.oyuncu]) y.push(yolK(k.oyuncu, pl.duygu)); if (k2 && (pl.cekim === 'ikili' || pl.cekim === 'gozler' || pl.cekim === 'genis' || pl.cekim === 'afis' || omuzMu(pl)) && yuzler[k2.oyuncu]) y.push(yolK(k2.oyuncu, pl.karsiDuygu));
      const y1 = bul && pl.yuz ? bul(pl.yuz) : null, y2 = bul && pl.yuz2 ? bul(pl.yuz2) : null, f1 = y1 && yuzler[y1.oyuncu] ? y1 : null, f2 = f1 && y2 && y2 !== y1 && yuzler[y2.oyuncu] ? y2 : null, silu = pl.t === 'esya' && f1 && (pl.esya === 'golge' || (pl.esya === 'yuzlesme' && f2)), kal = pl.kalabalik && pl.t !== 'esya' ? KALABALIK.filter(o => ![k, k2].some(x => x && x.oyuncu === o)).slice(0, 5) : [];
      for (const o of kal) y.push(yolK(o, 'sakin')); if (silu) for (const q of [f1, f2]) q && y.push(yolK(q.oyuncu, 'sakin')); if (pl.t === 'esya' && pl.esya === 'foto' && f1) await fotoYap(f1, f2).catch(() => {}); if (pl.t === 'esya' && pl.esya === 'gazete') await gazeteYap(pl, f1).catch(() => {}); if (pl.t === 'esya' && pl.esya === 'evrak' && document.fonts && document.fonts.load) await document.fonts.load('800 40px Figtree').catch(() => {});
      if (pl.t === 'esya' && !silu && !EYLEM[pl.esya] && !ortada(pl.esya)) y.push('esya/masa.webp');
      if (silu || (pl.t === 'esya' && (pl.esya === 'evrak' || pl.esya === 'gazete' || (pl.esya === 'foto' && f1)))) { } else if (pl.t === 'esya' && cizimMi(pl.esya)) ozelCizim.has(pl.esya) && y.push(ozelCizim.get(pl.esya)); else if (pl.t === 'esya') EYLEM[pl.esya] ? y.push(`plan/${pl.esya}.webp`, `plan/${pl.esya}_d.webp`) : y.push(`esya/${pl.esya === 'telefon' || pl.esya === 'mektup' || ESYA.includes(pl.esya) ? pl.esya : 'zarf'}.webp`);
      const r = await Promise.allSettled(y.map(al)); if (enCok > 10 && pl.t !== 'esya') for (const x of [k, k2]) if (x && kapak[x.oyuncu]) al(yolG(x.oyuncu)).catch(() => {}); return { m, k: k && yuzler[k.oyuncu] ? k : null, k2: k2 && yuzler[k2.oyuncu] ? k2 : null, f1, f2, silu, kal, tamam: r.every(x => x.status === 'fulfilled') };
    }
    /* Planı sahneye koyar. sure: tahmini saniye (kamera hızı için) */
    let planNo = 0;
    async function plan(pl, { bul, sure = 4, simdi, es = null, taraf = 0 } = {}) {   /* es: karşısındaki kişi (kadraja girmese de), taraf: -1 solda durur sağa bakar, 1 sağda durur sola bakar */
      const bu = ++planNo, [h] = await Promise.all([yukle(pl, bul), pl.yazi || pl.t === 'jenerik' ? yaziHazir() : null]); if (bu !== planNo) return null; if (!h.m && S) h.m = S.h.m; if (!h.m) { h.m = 'yali'; await Promise.allSettled([al('mekan/yali.webp'), al('mekan/yali_d.webp')]); if (bu !== planNo) return null; }
      const ayniKisi = S && S.h.k && h.k && S.h.k.oyuncu === h.k.oyuncu && S.pl.cekim === pl.cekim && S.h.m === h.m && pl.t !== 'esya' && S.pl.t !== 'esya' && S.pl.t !== 'yer';
      for (const [k, d] of [[h.k, pl.duygu], [h.k2, pl.karsiDuygu]]) if (k) { const q = kisiD(k.oyuncu), yl = yolK(k.oyuncu, d); if (ayniKisi && q.simdi && q.simdi.yol !== yl) { q.onceki = q.simdi; q.gecis = 0; } else if (!ayniKisi) { q.onceki = null; q.gecis = 1; } q.simdi = { yol: yl, o: k.oyuncu, d: DUYGU.includes(d) ? d : 'sakin' }; }
      const no = ++kareNo; const now = simdi ?? performance.now() / 1000; sabit.clear(); for (const y of [mekanYol(h.m), `mekan/${h.m}_d.webp`, 'esya/masa.webp']) sabit.add(y); for (const k of [h.k, h.k2]) if (k) { const q = kisiD(k.oyuncu); sabit.add(q.simdi.yol); sabit.add(yolG(k.oyuncu)); q.onceki && sabit.add(q.onceki.yol); } if (pl.t === 'esya') for (const y of [cizimMi(pl.esya) ? ozelCizim.get(pl.esya) : `esya/${pl.esya}.webp`, `plan/${pl.esya}.webp`, `plan/${pl.esya}_d.webp`]) sabit.add(y);
      for (const q of [h.f1, h.f2]) if (q) { const d = kisiD(q.oyuncu); if (h.silu) d.simdi = { yol: yolK(q.oyuncu, 'sakin'), o: q.oyuncu, d: 'sakin' }, d.onceki = null, d.gecis = 1; sabit.add(yolK(q.oyuncu, 'sakin')); } for (const o of h.kal) { const d = kisiD(o); d.simdi = { yol: yolK(o, 'sakin'), o, d: 'sakin' }; d.onceki = null; d.gecis = 1; sabit.add(d.simdi.yol); } if (pl.esya === 'foto' && h.f1) sabit.add(fotoAd(h.f1, h.f2)); if (pl.esya === 'evrak') sabit.add(evrakAd(pl)); if (pl.esya === 'gazete') sabit.add(gazeteAd(pl, h.f1));
      S = { pl, h, sure, no, bas: ayniKisi ? S.bas : now, efBas: now, yon: (no % 2 ? 1 : -1), don: false, es: pl.karsi || es, taraf }; basla = now; agiz = agizH = 0; yazi.alt = null; yaziKirli = true; return h;
    }

    const ciz4 = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const bagla = (u, birim, t) => { gl.activeTexture(gl.TEXTURE0 + birim); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, birim); };
    const D = yol => { const d = doku.get(yol); if (d) d.son = ++sayac; return d && d.t ? d : null; };

    function arka(m, { z = 1.12, x = .5, y = .5, par = [0, 0], bul = 0, koyu = 1, renk = 1, ayna = 0, yat = 0, kirp = [0, 0, 0, 0] }) {
      const r = D(mekanYol(m)), d = m.startsWith('ozel:') ? null : D(m.includes('/') ? `${m}_d.webp` : `mekan/${m}_d.webp`); if (!r) return; if (!d) par = [0, 0]; const { p, u } = P.arka; gl.useProgram(p); gl.uniform4f(u.uKutu, 0, 0, 1, 1); gl.uniform1f(u.uAyna, 0); gl.uniform4fv(u.uKirp, kirp); bagla(u.uR, 0, r.t); bagla(u.uD, 1, (d || r).t);
      const gen = oran / .6667 / z, yari = gen / 2; gl.uniform3f(u.uCam, kis(x, Math.min(.5, yari + .015), Math.max(.5, .985 - yari)), kis(y, .5 / z + .01, .99 - .5 / z), z); gl.uniform2fv(u.uPar, par); gl.uniform1f(u.uBul, bul); gl.uniform1f(u.uOran, oran); gl.uniform1f(u.uYat, yat); gl.uniform1f(u.uAyna2, ayna); gl.uniform1f(u.uKoyu, koyu); gl.uniform1f(u.uRenk, renk); ciz4();
    }
    const yuzU = (o, d) => { const f = yuzler[o][d] || yuzler[o].sakin, g = a => { const x0 = a[0][0], x1 = a[1][0]; return [(x0 + x1) / 2, a[2][1], a[3][1], Math.abs(x1 - x0) / 2]; }; const ag = f.agiz; return [...g(f.gsol), ...g(f.gsag), (ag[0][0] + ag[1][0]) / 2, ag[4][1], Math.max(ag[5][1], ag[4][1]), Math.abs(ag[1][0] - ag[0][0]) / 2, f.cene[0], f.cene[1], Math.abs(f.yanSag[0] - f.yanSol[0]) / 2, f.alin[1], ag[0][1], ag[1][1], f.burun[0], f.burun[1] - (f.cene[1] - f.alin[1]) * .06]; };
    /* göz sekmesi: insan bakışı durmaz, küçük sıçramalarla gezinir */
    const sekme = (now, s) => { if (azHareket.matches) return [0, 0]; const t = now * .62 + s * 1.7, n = Math.floor(t), f = yum(0, 1, (t - n) * 9), r = i => { const v = Math.sin(i * 91.17 + s) * 43758.5; return (v - Math.floor(v) - .5) * 2; }; return [kar(r(n - 1), r(n), f) * .13, kar(r(n + 40), r(n + 41), f) * .3]; };
    /* yb: yüz yüksekliği (ekran oranı), gx/gy: göz merkezinin ekrandaki yeri */
    function kisi(k, now, { yb = .34, gx = .5, gy = .42, kirp = [0, 0, 0, 0], konusan = false, renk = 1, alfa = 1, bul = 0, ayna = 0, dolu = true, taban = 1.03, ton = [1, 1, 1], kenar = [.2, .2, .2], yat = 0, pers = 0, bak = 0, don = bak, ic = null, alt = null }) {
      const q = kisiD(k.oyuncu); const s = q.simdi; if (!s) return; const t = D(s.yol); if (!t) return; const f = yuzler[k.oyuncu][s.d] || yuzler[k.oyuncu].sakin; const fh = f.cene[1] - f.alin[1], ex = (f.irisSol[0] + f.irisSag[0]) / 2, ey = (f.irisSol[1] + f.irisSag[1]) / 2;
      if (dolu) yb = Math.max(yb, (taban - gy) * fh / (1 - ey)); const H = yb / fh, W = H * (840 / 1264) / oran; let X = gx - (ayna ? 1 - ex : ex) * W; const Yy = gy - ey * H; if (ic) { const g = t.bas || [.2, .8]; X = ic[1] > 0 ? ic[0] - (ayna ? 1 - g[1] : g[0]) * W : ic[0] - (ayna ? 1 - g[0] : g[1]) * W; } const { p, u } = P.kisi; gl.useProgram(p); gl.uniform4f(u.uKutu, X - W * .12, Yy, W * 1.24, H); gl.uniform1f(u.uAyna, ayna); gl.uniform4fv(u.uKirp, kirp);
      const on = q.onceki && q.gecis < 1 ? D(q.onceki.yol) : null; bagla(u.uB, 0, t.t); bagla(u.uA, 1, (on || t).t); gl.uniform1f(u.uK, on ? yum(0, 1, q.gecis) : 1); gl.uniform4fv(u.uY, [...yuzU(k.oyuncu, on ? q.onceki.d : s.d), ...yuzU(k.oyuncu, s.d)]);
      const gk = kapak[k.oyuncu] && D(yolG(k.oyuncu)), kb = [on ? q.onceki.d : s.d, s.d].map(d => gk && kapak[k.oyuncu][d] || null); bagla(u.uKp, 2, (gk || t).t); gl.uniform4fv(u.uKR, kb.flatMap(b => b ? b.slice(0, 4) : [0, 0, 0, 0])); gl.uniform4fv(u.uKA, kb.flatMap(b => b ? [b[5], b[6], b[7], b[4]] : [0, 0, 0, 0]));
      const lod = Math.max(0, Math.log2(1264 / (H * Y))); gl.uniform1f(u.uLod, lod * .8); gl.uniform1f(u.uBul, bul); gl.uniform1f(u.uGoz, q.goz || 0); const a = konusan ? agiz : 0; gl.uniform1f(u.uAgiz, a); const n1 = gurultu(now * .55, q.s), n2 = gurultu(now * .43, q.s + 5), n3 = gurultu(now * .37, q.s + 11); const cn = konusan ? .35 + agiz : .3;
      const yon = ayna ? -1 : 1, hal = EGIK[s.d] || SIFIR2; gl.uniform4f(u.uBas, don * yon * .011 + n1 * .0045 + (konusan ? Math.sin(now * 3.1) * .0016 : 0), n2 * .003 - a * .003 * cn, hal[0] * (bul > 2 ? 0 : 1) + (n3 * .013 + (konusan ? Math.sin(now * 2.3 + q.s) * .008 : 0)) * yon, Math.sin(now * 1.5 + q.s) * .0026); const b = bak * yon, sc = sekme(now, q.s); gl.uniform2f(u.uYuz, n3 * .011 + kis(don, -1, 1) * yon * .074, hal[1] + n2 * .006 + a * .003); gl.uniform2f(u.uBak, b * .8 + sc[0], sc[1]); gl.uniform4fv(u.uKos, kosBul(k)); gl.uniform2f(u.uAlt, ...(alt || [0, 0])); gl.uniform1f(u.uRenk, renk); gl.uniform1f(u.uSilme, alfa); gl.uniform3fv(u.uTon, ton); gl.uniform3fv(u.uKenar, kenar); gl.uniform1f(u.uSol, .012); gl.uniform3f(u.uOm, ...(t.omuz || [1, 1]), .17); gl.uniform1f(u.uPers, pers); gl.uniform1f(u.uEgim, yat); gl.uniform1f(u.uEkran, oran); ciz4();
    }
    function duz(t, [x, y, w, h], { alfa = 1, parla = -9, ton = [1, 1, 1], lod = 0, ayna = 0, kirp = [0, 0, 0, 0] } = {}) { const { p, u } = P.duz; gl.useProgram(p); gl.uniform4f(u.uKutu, x, y, w, h); gl.uniform1f(u.uAyna, ayna); gl.uniform4fv(u.uKirp, kirp); bagla(u.uR, 0, t); gl.uniform1f(u.uAlfa, alfa); gl.uniform1f(u.uParla, parla); gl.uniform1f(u.uLod, lod); gl.uniform3fv(u.uTon, ton); ciz4(); }

    /* başın ve gözün yönü: konuşan karşısındakine döner; iç seste uzağa dalar; sözsüz bakışta önce göz, sonra baş çevrilir */
    function bakisi(pl, om, ay, u, cev, es) {
      if (pl.t === 'bakis' && !azHareket.matches && es) return { bak: ay * kar(.55, -.6, yum(.25, .7, u)), don: ay * kar(.7, om ? -.9 : -.7, yum(.35, 1.25, u)) };
      if (om) return { bak: -ay * .7, don: -ay * .92 * cev }; if (pl.t === 'ic') return { bak: -ay * .6, don: -ay * .85 * cev };
      if (es) { const c = pl.cekim === 'cokyakin'; return { bak: -ay * (c ? .28 : .45), don: -ay * (c ? .45 : .68) * cev }; } return { bak: 0, don: ay * .22 * cev };
    }
    /* beden hareketi: girer, cikar, yaklasir, irkilir, egilir. Yürürken gövde hafif zıplar */
    function hareketBul(pl, u, sure, yon) {
      const h = { x: 0, y: 0, b: 1, yat: 0, pers: 0 }; if (!pl.hareket || azHareket.matches) return h; const adim = (t, g) => Math.abs(Math.sin(t * 7.2)) * .014 * g;
      if (pl.hareket === 'girer') { const g = 1 - cikis(u / 1.05); h.x = -yon * .95 * g; h.y = adim(u, g > .04 ? 1 : g * 25); h.yat = -yon * .05 * g; }
      else if (pl.hareket === 'cikar') { const b = Math.max(.9, sure * .62), g = yum(0, 1, (u - b) / .95); h.x = yon * 1.05 * g; h.y = adim(u - b, g > 0 && g < 1 ? 1 : 0); h.yat = yon * .06 * Math.sin(g * Math.PI); }
      else if (pl.hareket === 'yaklasir') { const g = cikis(u / Math.max(1.4, sure * .7)); h.b = 1 + .27 * g; h.y = .02 * g + adim(u, g < .97 ? .8 : 0); }
      else if (pl.hareket === 'irkilir') { const g = Math.exp(-u * 2.6) * (1 - Math.exp(-u * 26)); h.b = 1 - .2 * g - .05 * (1 - Math.exp(-u * 8)); h.y = -.02 * g; h.x = yon * .05 * g; h.yat = yon * .07 * g; }
      else if (pl.hareket === 'egilir') { const g = cikis((u - .3) / 1.3); h.y = .045 * g; h.yat = yon * .05 * g; h.pers = -.3 * g; }
      return h;
    }
    /* dolu salon: önde sırtı dönük karanlık başlar, konuşanın ardında bulanık bir kalabalık */
    const KON = [[.1, .9, .2], [.36, .955, .175], [.62, .93, .19], [.9, .9, .205], [.5, 1, .21]], KAR = [[.09, .36, .1], [.3, .335, .085], [.72, .34, .088], [.93, .365, .105]];
    const kalabalik = (l, arkada, now, il, renk, ton) => l.forEach((o, i) => { const q = (arkada ? KAR : KON)[i]; if (!q) return; const k = { oyuncu: o }; arkada ? kisi(k, now * .5, { yb: q[2] * 1.05, gx: q[0] + .012 * il, gy: q[1], renk: .8 * renk, ton: ton.map(v => v * .62), kenar: [.06, .06, .06], bul: 2.7, dolu: false, alt: [q[1] + .06, q[1] + .2], ayna: i % 2, bak: i % 2 ? .9 : -.9 }) : kisi(k, now * .5, { yb: q[2], gx: q[0] + (i % 2 ? .02 : -.02) * il, gy: q[1] - .05, renk: .8 * renk, ton: ton.map(v => v * .3), kenar: [.34, .3, .26], bul: 2.4, dolu: true, ayna: i % 2 }); });

    function ciz(now = performance.now() / 1000) {
      boyut(); const dt = Math.min(.1, Math.max(0, now - son)); son = now; gl.viewport(0, 0, G, Y); gl.clearColor(.05, .015, .03, 1); gl.clear(gl.COLOR_BUFFER_BIT); if (!S || !yuzler) return;
      agiz += (agizH - agiz) * Math.min(1, dt * 24);
      for (const q of kisiler.values()) { if (q.gecis < 1) q.gecis = Math.min(1, q.gecis + dt / .22); q.kirp -= dt; if (q.kirp < 0) { q.kirpT = 0; q.kirp = 2.2 + ((Math.sin(now * 91.7 + q.s) + 1) * 1.7); if (Math.sin(now * 13 + q.s) > .75) q.kirp = .32; } if (q.kirpT != null) { q.kirpT += dt; const t = q.kirpT; q.goz = t < .07 ? t / .07 : t < .11 ? 1 : t < .22 ? 1 - (t - .11) / .11 : 0; if (t > .22) { q.kirpT = null; q.goz = 0; } } if (K.sahne._goz != null) q.goz = K.sahne._goz; }
      const { pl, h, sure, yon } = S; const u = now - S.bas, ue = now - S.efBas, il = kis(u / Math.max(sure, 1), 0, 1.4), ef = pl.efekt || 'yok'; const md = D(mekanYol(h.m)), or = md && md.ort || { r: .4, g: .4, b: .4, par: [.6, .6, .6] }; const lum = or.r * .3 + or.g * .59 + or.b * .11, k0 = or.g > or.r ? .11 : .2, tn = kis(.74 + lum * .75, .78, 1.06); const ton = [or.r, or.g, or.b].map(v => tn * kar(1, kis(v / Math.max(lum, .05), .5, 1.7), k0)), kenar = or.par.map(v => v * .5);
      let sar = 0, flas = 0, kar_ = 0, zEk = 0, renk = 1; if (ef === 'carpma') { zEk = -.16 * Math.exp(-ue * 9) + .02 * Math.sin(ue * 40) * Math.exp(-ue * 8); sar = .011 * Math.exp(-ue * 5); flas = .35 * Math.exp(-ue * 16); } if (ef === 'flas') flas = Math.exp(-ue * 5); if (ef === 'sarsinti') sar = .013 * Math.max(0, 1 - ue / 1.6); if (ef === 'kalp') { const f = ue % 1.05; zEk = .022 * (Math.exp(-f * 12) + .7 * Math.exp(-Math.max(0, f - .24) * 12) * (f > .24)); } if (ef === 'karart') kar_ = yum(sure * .62, sure, ue); if (S.don) { kar_ = Math.min(kar_, .4); const d = now - S.don; renk = 1 - .75 * yum(0, .5, d); zEk += .05 * cikis(d / 3); }
      if (azHareket.matches) { sar = 0; flas *= .2; zEk *= .25; }
      const hiz = ef === 'yavas' ? 1.7 : azHareket.matches ? .3 : 1; const sx = sar * Math.sin(now * 71), sy = sar * Math.cos(now * 83); const el = .0016; const ex = gurultu(now * .6, 1) * el + sx, ey = gurultu(now * .5, 2) * el + sy;
      const cev = azHareket.matches ? 1 : kar(.5, 1, yum(0, 1, ue / .7)), itme = 1 + .055 * il * hiz + zEk, kay = yon * (.014 - .03 * il) * hiz;
      const cizim = pl.t === 'esya' && cizimMi(pl.esya) ? D(ozelCizim.get(pl.esya)) : null;
      const elC = pl.t === 'esya' && (pl.esya === 'evrak' ? evrakYap(pl) : pl.esya === 'gazete' ? D(gazeteAd(pl, h.f1)) : pl.esya === 'foto' && h.f1 ? D(fotoAd(h.f1, h.f2)) : null), hr = hareketBul(pl, ue, sure, yon);
      if (pl.t === 'yer' || (pl.t === 'esya' && cizimMi(pl.esya) && !cizim)) { const z = 1.05 + .10 * il; arka(h.m, { z: z + zEk, x: .5 + yon * (.05 - .09 * il), y: .5, par: [yon * (.03 - .055 * il), -.012 + .02 * il], koyu: 1.02, renk }); if (h.kal.length) kalabalik(h.kal, false, now, il, renk, ton); }
      else if (h.silu && pl.esya === 'golge') { const g = cikis(u / 1.2), z = 1.02 + .05 * il + zEk; duz(camArka().t, [-.1, -.05, 1.2, 1.1], { ton: [renk, renk, renk] }); kisi(h.f1, now, { yb: .185 * z, gx: .5 + yon * (.05 - .09 * il) + ex, gy: .475 + ey, ton: [.1, .05, .05], renk: 1, kenar: [.3, .12, .05], bul: 2.6, dolu: true, taban: .875, alfa: .5 + .46 * g }); const w = 1.12 * z; duz(camOn().t, [.5 - w / 2 + ex, .5 - w / 2, w, w], { ton: [renk, renk, renk] }); }
      else if (h.silu) { const z = 1.12 + .08 * il; arka(h.m, { z: z + zEk, x: .5, y: .45, par: [yon * (.02 - .04 * il), 0], bul: 2.5, koyu: 1.12, renk }); const v = { ton: [.36, .25, .28], renk: .55, kenar: or.par.map(x => x * 1.9), bul: .3, dolu: true }; kisi(h.f2, now, { ...v, yb: .15, gx: .74 - .025 * il + ex, gy: .605 + ey, ayna: 1, yat: .02 }); kisi(h.f1, now, { ...v, yb: .15, gx: .26 + .025 * il + ex, gy: .585 + ey, yat: -.02 }); }
      else if (pl.t === 'esya') {
        const tel = pl.esya === 'telefon', mek = pl.esya === 'mektup'; if (EYLEM[pl.esya]) { const v = cikis(u / 1.1); arka('plan/' + pl.esya, { z: 1.2 - .07 * v + .075 * il + zEk, x: (EYLEM_ODAK[pl.esya] || .5) + yon * (.035 - .07 * il) + ex, y: .5 + ey, par: [yon * (.035 - .07 * il), .012 - .024 * il], koyu: 1.04, renk }); }
        else if (tel || mek) { const d = D(`esya/${pl.esya}.webp`); if (d) { const z = (tel ? 1.02 : 1.04) + .06 * il + zEk, bw = Math.max(1, .6667 / oran) * z, bh = bw * oran / .6667; const x = .5 - bw / 2 + ex - (tel ? .004 : 0), y = .5 - bh / 2 + ey + (tel ? .03 : .01); duz(d.t, [x, y, bw, bh], { ton: [renk, renk, renk] }); const R = tel ? TEL : KAGIT; if (!S.nesT || now - S.nesT > (tel ? .06 : .05)) { S.nesT = now; if (u < 12) nesneYazisi(pl, u); } nesneT && duz(nesneT, [x + R.x0 * bw, y + R.y0 * bh, (R.x1 - R.x0) * bw, (R.y1 - R.y0) * bh], { alfa: 1 }); } }
        else { const masa = !ortada(pl.esya) && D('esya/masa.webp'), duzu = !cizim && (pl.esya === 'foto' || pl.esya === 'evrak' || pl.esya === 'gazete'), zm = (duzu ? 1.62 : 1.03) + .05 * il + zEk, mw = Math.max(1, .6667 / oran) * zm, mh = mw * oran / .6667; if (masa) duz(masa.t, [.5 - mw / 2 + ex + yon * (.012 - .024 * il), (duzu ? 1.13 - mh : .5 - mh / 2) + ey, mw, mh], { ton: [.92 * renk, .92 * renk, .95 * renk] }); else arka(h.m, { z: 1.5, par: [kay * .5, 0], bul: 9, koyu: .64, renk: .9 * renk }); const d = cizim || elC || D(`esya/${ESYA.includes(pl.esya) ? pl.esya : 'zarf'}.webp`), basili = pl.esya === 'evrak' || pl.esya === 'gazete', oy = basili ? .395 : masa ? .455 : .44; if (d) { const g = cikis(u / .5), z = ((cizim ? .88 : elC ? (pl.esya === 'gazete' ? .76 : basili ? .70 : .74) : .80) + .10 * g + .05 * il + zEk) * .98, w = z * Math.min(1, .56 / oran), hh = w * oran * (d.h / d.w); if (masa) { duz(d.t, [.5 - w / 2 + ex + .035, oy - hh / 2 + ey + .022, w * 1.02, hh * 1.01], { alfa: .5 * g, ton: [.05, .02, .01], lod: 5 }); duz(d.t, [.5 - w / 2 + ex + .010, oy - hh / 2 + ey + .008, w, hh], { alfa: .6 * g, ton: [.03, .01, .01], lod: 2.6 }); } else duz(d.t, [.5 - w / 2 + ex + .012, oy - hh / 2 + ey + .012, w, hh], { alfa: .45 * g, ton: [0, 0, 0], lod: 5 }); duz(d.t, [.5 - w / 2 + ex, oy - hh / 2 + ey, w, hh], { alfa: g, ton: masa ? [1.02, .95, .86] : [1, 1, 1], parla: masa || basili ? -.2 : -.2 + ((u + .2) % 3.4) * .95 }); } }
      }
      else if (pl.cekim === 'ikili' && h.k && h.k2) {
        const ty = S.taraf === 1 ? -1 : 1, g = cikis(ue / .32), a = .5 + (1 - g) * .0, eg = -.085, ust = [a, eg, 0, -1], al_ = [a, eg, 0, 1], kx = (1 - g) * .5; arka(h.m, { z: 1.45, x: .4, y: .36, par: [kay, 0], bul: 5, koyu: .9, renk, kirp: ust }); kisi(h.k, now, { yb: .262 * itme, gx: .5 - kx + ex - .02, gy: .236 + ey, kirp: ust, konusan: pl.t === 'soz', renk, ton, kenar, dolu: false, bak: .5 * ty, don: .75 * cev * ty });
        arka(h.m, { z: 1.5, x: .62, y: .6, par: [-kay, 0], bul: 5, koyu: .8, renk, ayna: 1, kirp: al_ }); kisi(h.k2, now, { yb: .262 * (1 + .04 * il), gx: .5 + kx + ex + .02, gy: .728 + ey, kirp: al_, renk: renk, ton, kenar, ayna: 1, dolu: false, bak: -.5 * ty, don: -.75 * cev * ty }); cizgi(a, eg, .0042);
      }
      else if (pl.cekim === 'gozler' && h.k) {
        const g = cikis(ue / .4), b1 = [.185, 0, .255 * g + .0001, 1], b2 = [.495, 0, .255 * g + .0001, 1], k2 = h.k2 || h.k; arka(h.m, { z: 1.9, x: .4, y: .35, bul: 8, koyu: .8, renk, kirp: b1 }); kisi(h.k, now, { yb: .74 * itme, gx: .5 + kay + ex, gy: .315 + ey, kirp: b1, renk, ton, kenar, dolu: false }); if (h.k2) { arka(h.m, { z: 1.9, x: .6, y: .5, bul: 8, koyu: .8, renk, ayna: 1, kirp: b2 }); kisi(k2, now, { yb: .74 * itme, gx: .5 - kay + ex, gy: .625 + ey, kirp: b2, renk, ton, kenar, ayna: 1, dolu: false }); }
      }
      else if (pl.cekim === 'afis' && h.k) {   /* afiş: başrol önde, karşısındaki arkada ve gölgede; ikisi birbirine dönük */
        const iki = h.k2, ay = -S.taraf || 1; arka(h.m, { z: 1.22, x: .5 + ay * .05, y: .4, par: [0, 0], bul: 3.4, koyu: .86, renk });
        if (iki) kisi(h.k2, now, { yb: .245, gx: .5 + .245 * ay, gy: .285, renk: .85, ton: ton.map(v => v * .74), kenar: or.par.map(v => v * .95), ayna: h.k2.ayna ? 0 : 1, yat: ay * .03, bul: 1, bak: -ay * .7, don: -ay });
        kisi(h.k, now, { yb: iki ? .295 : .33, gx: .5 - (iki ? .15 : .02) * ay, gy: iki ? .465 : .445, renk, ton, kenar, ayna: h.k.ayna ? 1 : 0, yat: -ay * .025, bak: iki ? 0 : ay * .3, don: ay * (iki ? .55 : .5) });
      }
      else if (pl.cekim === 'genis' && h.k) {   /* geniş plan: mekân görünür; karşısındaki de varsa ikisi aynı karede */
        const iki = h.k2, y1 = iki ? .212 : .222, ay = iki ? -S.taraf || yon : 0, kr = iki ? -.245 * ay : (h.k.ayna ? .06 : -.06); arka(h.m, { z: 1.13 + .03 * il + zEk * .4, x: .5 + kay, y: .44, par: [kay * 1.6 + ex, ey], bul: 1.1, koyu: .98, renk }); if (h.kal.length) kalabalik(h.kal, true, now, il, renk, ton);
        if (iki) kisi(h.k2, now, { yb: .204 * (1 + .02 * il), gx: .5 + .262 * ay - kay * .5 + ex, gy: .505 + ey, renk: .92 * renk, ton: ton.map(v => v * .84), kenar, ayna: h.k2.ayna ? 0 : 1, yat: ay * .02, bul: .5, bak: -ay * .8, don: -ay * .95 });
        kisi(h.k, now, { yb: y1 * itme * hr.b, gx: .5 + kr + kay * .6 + ex + hr.x, gy: .525 + ey - hr.y, konusan: pl.t === 'soz', renk, ton, kenar, ayna: h.k.ayna ? 1 : 0, yat: -ay * .02 + hr.yat, pers: hr.pers, bak: iki ? ay * .8 : 0, don: iki ? ay * .95 * cev : (S.taraf || -yon) * -.4 * cev });
      }
      else if (h.k) {
        const om = omuzMu(pl) && h.k2, aci = om && !pl.aci ? 'duz' : aciBul(pl), ay = S.taraf || (h.k.ayna ? 1 : -1), yat = aci === 'egik' ? yon * (.055 + .02 * il) : om ? -ay * .018 : 0, pers = aci === 'alttan' ? .5 : aci === 'ustten' ? -.34 : 0, kal = aci === 'alttan' ? -.025 : aci === 'ustten' ? .03 : 0;
        const c = pl.cekim === 'cokyakin' ? { yb: .5, gy: .345, bul: 9, z: 1.7 } : pl.cekim === 'yakin' ? { yb: .385, gy: .405, bul: 5.5, z: 1.42 } : { yb: .29, gy: .425, bul: 3.2, z: 1.24 }; const kr = om ? ay * .13 : S.es ? ay * .045 : 0;
        arka(h.m, { z: c.z * (1 + .02 * il + zEk * .4) * (yat ? 1.12 : 1), x: .5 + ay * .11, y: .43 - kal * 3, par: [kay * 1.5 + ex, ey], bul: c.bul, koyu: .92, renk, ayna: 0, yat }); if (h.kal.length && c.yb < .45) kalabalik(h.kal, true, now, il, renk, ton);
        kisi(h.k, now, { yb: c.yb * itme * hr.b, gx: .5 + kr + kay * .8 + ex + hr.x, gy: c.gy + kal + ey - hr.y, konusan: pl.t === 'soz', renk, ton, kenar, ayna: h.k.ayna ? 1 : 0, yat: yat + hr.yat, pers: pers + hr.pers, ...bakisi(pl, om, ay, ue, cev, S.es) });
        if (om) kisi(h.k2, now, { yb: .40 * (1 + .03 * il), gy: .565 + ey, ic: [.5 - ay * .275 - kay * 1.2 + ex, -ay], renk: .85 * renk, ton: ton.map(v => v * .34), kenar: or.par.map(v => v * .8), bul: 2.3, ayna: ay < 0 ? 0 : 1, dolu: true, bak: ay });
      } else arka(h.m, { z: 1.2 + .06 * il, par: [kay, 0], bul: 2, renk });
      /* hava, vinyet, film greni, flaş */
      { const tur = { toz: 1, yagmur: 2, yaprak: 3, buhar: 4 }[pl.t === 'esya' ? (EYLEM[pl.esya] ? 'toz' : '') : (MEKAN[h.m] || {}).hava] || 0; const { p, u: U } = P.hava; gl.useProgram(p); gl.uniform4f(U.uKutu, 0, 0, 1, 1); gl.uniform1f(U.uAyna, 0); gl.uniform1f(U.uT, now % 1000); gl.uniform1f(U.uOran, oran); gl.uniform1f(U.uTur, tur); gl.uniform1f(U.uFlas, kis(flas, 0, 1)); gl.uniform1f(U.uKarart, kis(kar_ + (yazi.jenerik ? .5 * (yazi.jenerik.alfa ?? 1) : 0), 0, 1)); gl.uniform1f(U.uVin, 1); gl.uniform3fv(U.uIs, or.par.map(v => .4 + v * .6)); ciz4(); }
      if (yaziKirli) { yaziKirli = false; yaziCiz(now); } if (!yaziBos && yaziT) duz(yaziT, [0, 0, 1, 1]);
    }
    let cizgiT = null; function cizgi(a, eg, kal) { if (!cizgiT) { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.fillStyle = '#fff6ea'; x.fillRect(0, 0, 2, 2); cizgiT = dokuYap(c, false); } duz(cizgiT, [0, 0, 1, 1], { kirp: [a - kal / 2, eg, kal, 1] }); }

    gl.canvas.addEventListener('webglcontextlost', e => e.preventDefault()); gl.canvas.addEventListener('webglcontextrestored', () => { doku.clear(); yaziT = nesneT = cizgiT = null; kur(); yaziKirli = true; if (S) yukle(S.pl, x => [S.h.k, S.h.k2].find(k => k && k.ad === x)); });
    return {
      tuval, gl, plan, ciz, boyut, sabitle(w, h) { sabitB = w ? [w, h] : null; boyut(); }, hazirla: (pl, bul) => yukle(pl, bul).catch(() => null), sifirla() { S = null; kisiler.clear(); },
      agiz: v => { agizH = kis(v, 0, 1); }, dondur: b => { if (S) S.don = b ? performance.now() / 1000 : false; },
      altYeri(v) { altYer = v || 0; },
      altyazi(a) { if (!a) { if (yazi.alt) { yazi.alt = null; yaziKirli = true; } return; } const cift = S && S.pl.cekim === 'ikili' && S.h.k2, y = altYer || (cift ? .47 : S && S.pl.cekim === 'gozler' ? .85 : sabitB ? (S && S.pl.cekim === 'cokyakin' ? (a.rol ? .77 : .74) : .69) : a.rol && S && S.pl.cekim === 'cokyakin' ? .81 : .775); a = { ...a, tepe: !altYer && !!cift }; if (!yazi.alt || yazi.alt.metin !== a.metin || yazi.alt.aktif !== a.aktif || yazi.alt.y !== y) { yazi.alt = { y, ...a }; yaziKirli = true; } },
      ustYazi(m, alfa = 1) { if (!m) { if (yazi.ust) { yazi.ust = null; yaziKirli = true; } } else { yazi.ust = { metin: m, alfa }; yaziKirli = true; } },
      jenerik(b, alt, alfa = 1) { yazi.jenerik = b ? { baslik: b, alt, alfa } : null; yaziKirli = true; },
      isim(n, alfa = 1) { if (!n) { if (yazi.isim) { yazi.isim = null; yaziKirli = true; } } else { const a = Math.round(kis(alfa, 0, 1) * 10) / 10; if (!yazi.isim || yazi.isim.alfa !== a || yazi.isim.ad !== n.ad) { yazi.isim = { ...n, alfa: a }; yaziKirli = true; } } },
      soruKarti(q, alfa = 1) { yazi.soru = q ? { ...q, alfa } : null; yaziKirli = true; },
      durum: () => S, birak() { for (const d of doku.values()) d.t && gl.deleteTexture(d.t); doku.clear(); const e = gl.getExtension('WEBGL_lose_context'); e && e.loseContext(); }
    };
  }
  /* Küçük resim üretici: senaryo ve afişler için tek kare. Tek bir gizli sahneyi sırayla kullanır. */
  let kucuk = null, kuyruk = Promise.resolve();
  function kare(pl, bul, w = 216, h = 384, { tip = 'image/jpeg', kalite = .82, an = pl.yazi ? 3.6 : .9, es = null, taraf = 0 } = {}) {
    const is = async () => { if (!kucuk) { const t = document.createElement('canvas'); kucuk = olustur(t, { dpr: 1, enCok: 7 }); if (!kucuk) return null; } const t = kucuk.tuval; t.width = w; t.height = h; Object.defineProperty(t, 'clientWidth', { value: w, configurable: true }); Object.defineProperty(t, 'clientHeight', { value: h, configurable: true }); kucuk.sifirla(); await kucuk.plan(pl, { bul, sure: 4, simdi: 100, es, taraf }); kucuk.ciz(100); kucuk.ciz(100 + an); return await new Promise(ok => t.toBlob(b => ok(b ? URL.createObjectURL(b) : null), tip, kalite)); };
    return (kuyruk = kuyruk.then(is, is).catch(() => null));
  }
  K.sahne = { cizimMi, cizimYol: k => ozelCizim.get(k), cizimVar: k => ozelCizim.has(k), ozelCizim: (kod, svg, yer) => { yer === 'yer' ? buyukCizim.add(kod) : buyukCizim.delete(kod); svg ? ozelCizim.set(kod, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)) : ozelCizim.delete(kod); }, telTur, olustur, kare, yonu, MEKAN, DUYGU, ESYA, EYLEM, yuzYukle, ozelMekan: (kod, veri) => { veri ? ozelResim.set(kod, veri) : ozelResim.delete(kod); }, mekanVar, ozeller: id => [...ozelResim.keys()].filter(k => k.startsWith(`ozel:${id}:`)) };
}
