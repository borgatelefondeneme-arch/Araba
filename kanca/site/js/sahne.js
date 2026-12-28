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
    yali: { ad: 'Yalı salonu', hava: 'toz' }, holding: { ad: 'Holding katı', hava: 'toz' }, hastane: { ad: 'Hastane koridoru' },
    mahalle: { ad: 'Mahalle', hava: 'toz' }, sahil: { ad: 'Boğaz kıyısı' }, mutfak: { ad: 'Mutfak', hava: 'buhar' },
    kapi: { ad: 'Apartman kapısı', hava: 'toz' }, arasokak: { ad: 'Ara sokak', hava: 'yagmur' }, dugun: { ad: 'Düğün salonu', hava: 'yaprak' },
    mahkeme: { ad: 'Duruşma salonu', hava: 'toz' }, araba: { ad: 'Araba', hava: 'yagmur' }, teras: { ad: 'Teras', hava: 'toz' },
    avlu: { ad: 'Taş avlu', hava: 'toz' }, yatakodasi: { ad: 'Yatak odası', hava: 'toz' }, lokanta: { ad: 'Lokanta', hava: 'toz' },
    metro: { ad: 'Metro' }, depo: { ad: 'Liman deposu', hava: 'toz' }, kulis: { ad: 'Kulis', hava: 'toz' }
  };
  const ESYA = ['yuzuk', 'anahtar', 'zarf', 'dosya', 'kolye', 'patik', 'saat', 'usb', 'foto'];
  /* telefon ekranı ve mektup kâğıdının resim içindeki yeri (0..1) */
  const TEL = { x0: .249, y0: .117, x1: .760, y1: .826 }, KAGIT = { x0: .2, y0: .135, x1: .8, y1: .845 };

  const VS = `#version 300 es
  in vec2 a; uniform vec4 uKutu; uniform float uAyna; out vec2 p; out vec2 e;
  void main(){ vec2 q=uKutu.xy+a*uKutu.zw; e=q; p=vec2(mix(a.x,1.-a.x,uAyna),a.y); gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0,1); }`;
  const KIRP = `uniform vec4 uKirp; uniform float uEn;
  float kirp(vec2 e){ if(uKirp.w==0.) return 1.; float d=(e.y-(uKirp.x+(e.x-.5)*uKirp.y))*uKirp.w; float r=smoothstep(0.,.0016,d); if(uKirp.z>0.) r*=smoothstep(0.,.0016,uKirp.z-(d)); return r; }`;
  const FS_ARKA = `#version 300 es
  precision highp float; in vec2 p; in vec2 e; out vec4 o; uniform sampler2D uR,uD; uniform vec3 uCam; uniform vec2 uPar; uniform float uBul,uOran,uAyna2,uKoyu,uRenk,uT; ${KIRP}
  void main(){ float k=kirp(e); if(k<=0.) discard;
    vec2 u=uCam.xy+(e-.5)*vec2(uOran/.6667,1.)/uCam.z; vec2 b=u;
    for(int i=0;i<3;i++){ float d=texture(uD,vec2(mix(u.x,1.-u.x,uAyna2),u.y)).r; u=b+uPar*(d-.45); }
    u=clamp(u,.002,.998); u.x=mix(u.x,1.-u.x,uAyna2);
    vec3 c; if(uBul<.3) c=textureLod(uR,u,0.).rgb; else { c=vec3(0); float r=uBul*.0032; for(int i=0;i<10;i++){ float t=float(i)*2.39996+.5; float q=sqrt((float(i)+.5)/10.); vec3 s=textureLod(uR,u+vec2(cos(t),sin(t)*.667)*r*q,uBul*.55).rgb; c+=s; } c/=10.; }
    float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uRenk); c*=uKoyu; o=vec4(c,1.)*k; }`;
  const FS_KISI = `#version 300 es
  precision highp float; in vec2 p; in vec2 e; out vec4 o; uniform sampler2D uA,uB; uniform float uK,uLod,uGoz,uAgiz,uRenk,uSilme,uBul; uniform vec4 uBas; uniform vec2 uYuz; uniform vec3 uTon,uKenar; uniform float uSol; uniform vec4 uY[10]; ${KIRP}
  vec4 oku(sampler2D t,vec2 p,int n){
    vec4 L=uY[n],R=uY[n+1],M=uY[n+2],C=uY[n+3]; float ek=uY[n+4].x;
    float w=smoothstep(C.y+.13,C.y-.12,p.y); vec2 nk=vec2(C.x,C.y+.06); vec2 q=p-nk; float a=uBas.z*w; q=vec2(q.x*cos(a)*1.+q.y*1.505*sin(a),(q.y*1.505*cos(a)-q.x*sin(a))/1.505); p=nk+q-uBas.xy*w; p.y+=uBas.w*(1.-w*.4)*smoothstep(1.02,.55,p.y);
    float fx=(p.x-C.x)/(C.z*1.05), fy=(p.y-(C.y+C.w)*.5)/((C.y-C.w)*.62); float fm=max(0.,1.-fx*fx)*max(0.,1.-fy*fy); p-=uYuz*fm;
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
    for(int i=0;i<2;i++){ vec4 E=i==0?L:R; float ex=(p.x-E.x)/(E.w*1.22); if(abs(ex)<1.){ float h=E.z-E.y; float pr=smoothstep(0.,.55,1.-ex*ex); float tl=h*.42; float cr=E.y-h*1.05-.004; float ld=mix(E.y,E.z+h*.1,uGoz*pr); if(p.y>cr&&p.y<ld){ if(p.y>ld-tl) p.y-=ld-E.y; else p.y=cr+(p.y-cr)*(E.y-tl-cr)/max(ld-tl-cr,.0001); } } }
    vec4 c=textureLod(t,p,uLod+uBul); float ka=textureLod(t,p,5.2).a; c.rgb+=uKenar*c.a*smoothstep(.97,.5,ka)*.55; c=mix(c,vec4(ic.rgb,1.)*c.a,ic.a); return (p.y<0.||p.y>1.)?vec4(0):c; }
  void main(){ float k=kirp(e); if(k<=0.) discard; vec2 pg=vec2(p.x*1.24-.12,p.y); vec4 c=oku(uB,pg,5); if(uK<1.){ vec4 a=oku(uA,pg,0); c=mix(a,c,uK); }
    float l=dot(c.rgb,vec3(.3,.59,.11)); c.rgb=mix(vec3(l),c.rgb,uRenk)*uTon; if(uSol>0.) c*=smoothstep(0.,uSol,p.x)*smoothstep(0.,uSol,1.-p.x);
    c.rgb*=mix(1.,.62,smoothstep(.55,1.05,e.y)); o=c*k*uSilme; }`;
  const FS_DUZ = `#version 300 es
  precision highp float; in vec2 p; in vec2 e; out vec4 o; uniform sampler2D uR; uniform float uAlfa,uParla,uLod; uniform vec3 uTon; ${KIRP}
  void main(){ vec4 c=textureLod(uR,p,uLod); c.rgb*=uTon; float s=smoothstep(.09,0.,abs(p.x+p.y*.35-uParla)); c.rgb+=c.a*s*.5; o=c*uAlfa*kirp(e); }`;
  const FS_HAVA = `#version 300 es
  precision highp float; in vec2 p; in vec2 e; out vec4 o; uniform float uT,uOran,uTur,uFlas,uKarart,uVin; uniform vec3 uIs;
  float h(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
  void main(){ vec2 q=vec2(e.x*uOran,e.y); vec3 c=vec3(0); float a=0.;
    if(uTur==1.){ for(int i=0;i<3;i++){ float s=5.+float(i)*4.; vec2 g=q*s+vec2(uT*.11+float(i)*3.,-uT*.16-sin(uT*.3+float(i))*.2); vec2 c0=floor(g); vec2 f=fract(g)-.5; float r=h(c0+float(i)*17.); vec2 of=vec2(h(c0+3.),h(c0+9.))-.5; float d=length(f-of*.7); float b=smoothstep(.11*r+.02,0.,d)*step(.62,r)*(.35+.3*sin(uT*1.4+r*40.)); c+=uIs*b*.55; } }
    if(uTur==2.){ for(int i=0;i<3;i++){ float s=13.+float(i)*9.; vec2 g=vec2(q.x*s+q.y*s*.12,q.y*(2.4+float(i)*.6)-uT*(4.6+float(i)*1.3)); vec2 c0=floor(g); vec2 f=fract(g); float r=h(vec2(c0.x,c0.y+float(i)*31.)); float b=smoothstep(.09,0.,abs(f.x-.2-r*.6))*smoothstep(0.,.35,f.y)*smoothstep(1.,.75,f.y)*step(.72,r); c+=vec3(.72,.82,1.)*b*.17; } }
    if(uTur==3.){ for(int i=0;i<2;i++){ float s=4.+float(i)*2.5; vec2 g=q*s+vec2(sin(uT*.6+q.y*3.)*.35,-uT*(.42+float(i)*.12)); vec2 c0=floor(g); vec2 f=fract(g)-.5; float r=h(c0+float(i)*7.); float t=uT*(1.+r)+r*30.; f-=vec2(h(c0+2.)-.5,h(c0+5.)-.5)*.5; f=mat2(cos(t),sin(t),-sin(t),cos(t))*f; float d=length(f*vec2(1.,1.9+sin(t)*.9)); float b=smoothstep(.095,.075,d)*step(.66,r); c=mix(c,vec3(1.,.86,.86)*.9,b); a=max(a,b*.85); } }
    if(uTur==4.){ float n=0.; vec2 g=q*2.6+vec2(sin(uT*.2)*.4,uT*.22); for(int i=0;i<4;i++){ n+=sin(g.x*1.7+g.y*1.1+uT*.3)*.25; g=g*1.7+vec2(1.3,.7); } c+=vec3(1.,.95,.88)*max(0.,n)*.07*smoothstep(.95,.35,e.y); }
    float v=smoothstep(.42,.98,length((e-vec2(.5,.47))*vec2(.92,1.02)))*uVin; float al=smoothstep(.60,1.02,e.y)*.55*uVin; float kara=1.-(1.-v*.72)*(1.-al)*(1.-uKarart);
    float gr=(h(e*vec2(913.,1531.)+fract(uT)*61.)-.5)*.045; vec3 r=c*(1.-uKarart)+vec3(gr); a=max(a*(1.-uKarart),kara); r=mix(r,vec3(1.,.97,.92),uFlas); a=max(a,uFlas); o=vec4(max(r,vec3(0.)),a); }`;

  const kelimeSar = (c, metin, en) => { const s = []; let r = ''; for (const w of metin.split(/\s+/)) { const d = r ? r + ' ' + w : w; if (c.measureText(d).width > en && r) { s.push(r); r = w; } else r = d; } if (r) s.push(r); return s; };
  const yuvarlak = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

  let yuzler = null, yuzSoz = null;
  const yuzYukle = () => yuzSoz || (yuzSoz = fetch('kadro/yuzler.json').then(r => r.json()).then(j => (yuzler = j)));

  function olustur(tuval, { dpr = 2, ustOran = null, enCok = 16 } = {}) {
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
      d.soz = resim(yol).then(i => { if (!doku.has(yol)) return null; d.t = dokuYap(i); d.w = i.naturalWidth; d.h = i.naturalHeight; if (yol.startsWith('mekan/') && !yol.endsWith('_d.webp')) d.ort = ortalama(i); budama(); return d; }).catch(e => { doku.delete(yol); throw e; });
      return d.soz;
    }
    const budama = () => { if (doku.size <= enCok) return; const s = [...doku.entries()].filter(x => x[1].t && !sabit.has(x[0])).sort((a, b) => a[1].son - b[1].son); while (doku.size > enCok && s.length) { const [k, d] = s.shift(); gl.deleteTexture(d.t); doku.delete(k); } };
    const sabit = new Set();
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
        yaziBos = false; const a = yazi.alt, bas = a.ic; yc.font = `${bas ? 'italic 700' : '800'} ${Math.round((a.metin.length > 60 ? 21 : 24) * b)}px Figtree, system-ui, sans-serif`; yc.textAlign = 'center'; yc.textBaseline = 'alphabetic'; yc.lineJoin = 'round';
        const sat = kelimeSar(yc, a.metin, W * .84), sy = Math.round((a.metin.length > 60 ? 28 : 32) * b); let y = H * a.y - (sat.length - 1) * sy / 2; let n = 0;
        if (a.rol) { yc.save(); const N = a.kim.toLocaleUpperCase('tr'); yc.lineJoin = 'round'; yc.strokeStyle = 'rgba(12,4,8,.8)'; yc.font = `600 ${Math.round(16 * b)}px Figtree, system-ui, sans-serif`; yc.lineWidth = 5 * b; const y1 = y - sy - 4 * b; yc.strokeText(a.rol, W / 2, y1); yc.fillStyle = '#8ff5e2'; yc.fillText(a.rol, W / 2, y1); yc.font = `400 ${Math.round(32 * b)}px Anton, Impact, sans-serif`; yc.lineWidth = 6.5 * b; yc.strokeText(N, W / 2, y1 - 23 * b); yc.fillStyle = '#fff6ea'; yc.fillText(N, W / 2, y1 - 23 * b); yc.restore(); }
        else if (a.kim) { yc.save(); yc.font = `700 ${Math.round(16 * b)}px Figtree, system-ui, sans-serif`; yc.fillStyle = 'rgba(0,0,0,.55)'; yc.strokeStyle = 'rgba(0,0,0,.6)'; yc.lineWidth = 4 * b; yc.strokeText(a.kim, W / 2, y - sy); yc.fillStyle = '#8ff5e2'; yc.fillText(a.kim, W / 2, y - sy); yc.restore(); }
        for (const s of sat) { const g = yc.measureText(s).width; let x = W / 2 - g / 2; yc.textAlign = 'left'; for (const w of s.split(' ')) { const okundu = n <= a.aktif; yc.strokeStyle = 'rgba(12,4,8,.92)'; yc.lineWidth = 6.5 * b; yc.strokeText(w, x, y); yc.fillStyle = okundu ? '#fff6ea' : 'rgba(255,246,234,.62)'; yc.fillText(w, x, y); x += yc.measureText(w + ' ').width; n++; } y += sy; }
      }
      if (yazi.ust) { yaziBos = false; yc.save(); yc.globalAlpha = yazi.ust.alfa ?? 1; yc.textAlign = 'center'; yc.font = `600 ${Math.round(20 * b)}px Figtree, system-ui, sans-serif`; yc.shadowColor = 'rgba(0,0,0,.8)'; yc.shadowBlur = 14 * b; yc.fillStyle = '#fff6ea'; let y = H * .2; for (const s of kelimeSar(yc, yazi.ust.metin, W * .78)) { yc.fillText(s, W / 2, y); y += 27 * b; } yc.restore(); }
      if (yazi.jenerik) { yaziBos = false; const j = yazi.jenerik; yc.save(); yc.globalAlpha = j.alfa ?? 1; yc.textAlign = 'center'; yc.textBaseline = 'middle'; const m = j.baslik.toLocaleUpperCase('tr'); let p = 96 * b; yc.font = `400 ${p}px Anton, Impact, sans-serif`; const en = Math.max(...m.split(' ').map(w => yc.measureText(w).width)); p *= Math.min(1.25, W * .84 / en); yc.font = `400 ${Math.round(p)}px Anton, Impact, sans-serif`; const st = kelimeSar(yc, m, W * .86), sy = p * 1.12; let y = H * .46 - (st.length - 1) * sy / 2; yc.shadowColor = 'rgba(0,0,0,.6)'; yc.shadowBlur = 24 * b; yc.fillStyle = '#fff6ea'; for (const s of st) { yc.fillText(s, W / 2, y); y += sy; } if (j.alt) { yc.font = `600 ${Math.round(17 * b)}px Figtree, system-ui, sans-serif`; yc.fillText(j.alt, W / 2, y - sy * .28 + 10 * b); } yc.restore(); }
      if (yazi.isim) { yaziBos = false; const n = yazi.isim; yc.save(); yc.globalAlpha = n.alfa; yc.textAlign = 'left'; yc.textBaseline = 'alphabetic'; const x = 22 * b + (1 - n.alfa) * -14 * b, y = H * (n.ust ? .4 : .74); yc.font = `400 ${Math.round(30 * b)}px Anton, Impact, sans-serif`; yc.lineJoin = 'round'; yc.strokeStyle = 'rgba(12,4,8,.75)'; yc.lineWidth = 6 * b; const A = n.ad.toLocaleUpperCase('tr'); yc.strokeText(A, x, y); yc.fillStyle = '#fff6ea'; yc.fillText(A, x, y); yc.font = `600 ${Math.round(16 * b)}px Figtree, system-ui, sans-serif`; yc.lineWidth = 5 * b; yc.strokeText(n.rol, x, y + 22 * b); yc.fillStyle = '#8ff5e2'; yc.fillText(n.rol, x, y + 22 * b); yc.restore(); }
      if (yazi.soru) { yaziBos = false; const q = yazi.soru; yc.save(); yc.globalAlpha = q.alfa; yc.textAlign = 'center'; yc.textBaseline = 'middle'; yc.fillStyle = 'rgba(28,6,15,.72)'; yc.fillRect(0, 0, W, H); yc.fillStyle = '#fff6ea'; yc.font = `400 ${Math.round(38 * b)}px Anton, Impact, sans-serif`; let y = H * .3; for (const s of kelimeSar(yc, q.soru, W * .84)) { yc.fillText(s, W / 2, y); y += 50 * b; } y += 26 * b; for (const [h, m, z, r] of [['A', q.a, '#7ff0dc', '#2b0b16'], ['B', q.b, '#fff6ea', '#2b0b16']]) { yc.fillStyle = z; yuvarlak(yc, W * .08, y, W * .84, 66 * b, 18 * b); yc.fill(); yc.fillStyle = r; yc.font = `700 ${Math.round((m.length > 26 ? 18 : 21) * b)}px Figtree, system-ui, sans-serif`; yc.fillText(`${h}: ${m}`, W / 2, y + 34 * b); y += 80 * b; } yc.fillStyle = '#fff6ea'; yc.font = `600 ${Math.round(19 * b)}px Figtree, system-ui, sans-serif`; yc.fillText('A mı, B mi? Yorumlara yaz.', W / 2, y + 26 * b); yc.restore(); }
      if (!yaziT) { yaziT = gl.createTexture(); }
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, yaziT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, yz); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
    }
    function nesneYazisi(pl, u) {
      const W = pl.esya === 'telefon' ? 520 : 640, H = pl.esya === 'telefon' ? 1084 : 1136; if (nz.width !== W || nz.height !== H) { nz.width = W; nz.height = H; } nc.clearRect(0, 0, W, H);
      if (pl.esya === 'telefon') {
        const g = nc.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fbf3ec'); g.addColorStop(1, '#f2e4dc'); nc.fillStyle = g; yuvarlak(nc, 0, 0, W, H, 54); nc.fill(); nc.save(); nc.clip();
        nc.fillStyle = '#3d1020'; nc.fillRect(0, 0, W, 176); nc.fillStyle = '#7ff0dc'; nc.beginPath(); nc.arc(82, 118, 34, 0, 7); nc.fill(); nc.fillStyle = '#3d1020'; nc.font = '800 34px Figtree, system-ui, sans-serif'; nc.textAlign = 'center'; nc.textBaseline = 'middle'; const kd = pl.kimden || 'Bilinmeyen numara'; nc.fillText(kd.trim()[0].toLocaleUpperCase('tr'), 82, 120); nc.textAlign = 'left'; nc.fillStyle = '#fff6ea'; let f = 34; nc.font = `700 ${f}px Figtree, system-ui, sans-serif`; while (nc.measureText(kd).width > W - 170 && f > 20) nc.font = `700 ${--f}px Figtree, system-ui, sans-serif`; nc.fillText(kd, 136, 106); nc.font = '500 24px Figtree, system-ui, sans-serif'; nc.fillStyle = 'rgba(255,246,234,.75)'; nc.fillText(u < .9 ? 'yazıyor…' : 'şimdi', 136, 144);
        if (u < .9) { nc.fillStyle = '#fff'; yuvarlak(nc, 34, 226, 132, 74, 34); nc.fill(); for (let i = 0; i < 3; i++) { nc.fillStyle = `rgba(61,16,32,${.35 + .5 * Math.max(0, Math.sin(u * 9 - i))})`; nc.beginPath(); nc.arc(74 + i * 28, 263, 8, 0, 7); nc.fill(); } }
        else { nc.font = '600 42px Figtree, system-ui, sans-serif'; const s = kelimeSar(nc, pl.yazi || '', W - 130), h = s.length * 54 + 50, w = Math.max(...s.map(x => nc.measureText(x).width), 60) + 60; const z = cikis((u - .9) / .22); nc.save(); nc.translate(34, 226); nc.scale(.85 + .15 * z, .85 + .15 * z); nc.globalAlpha = z; nc.fillStyle = '#fff'; nc.shadowColor = 'rgba(61,16,32,.18)'; nc.shadowBlur = 16; nc.shadowOffsetY = 4; yuvarlak(nc, 0, 0, w, h, 34); nc.fill(); nc.shadowColor = 'transparent'; nc.fillStyle = '#2b0b16'; nc.textBaseline = 'alphabetic'; s.forEach((x, i) => nc.fillText(x, 30, 62 + i * 54)); nc.restore(); }
        nc.fillStyle = '#fff'; yuvarlak(nc, 34, H - 116, W - 68, 72, 36); nc.fill(); nc.fillStyle = 'rgba(61,16,32,.5)'; nc.font = '500 26px Figtree, system-ui, sans-serif'; nc.textBaseline = 'middle'; nc.fillText('Mesaj', 70, H - 79); nc.fillStyle = '#7ff0dc'; nc.beginPath(); nc.arc(W - 72, H - 80, 27, 0, 7); nc.fill(); nc.fillStyle = '#0b0508'; yuvarlak(nc, W / 2 - 62, 18, 124, 34, 17); nc.fill();
        nc.restore();
      } else {
        nc.fillStyle = 'rgba(38,28,52,.88)'; const m = pl.yazi || ''; const p = m.length > 90 ? 56 : m.length > 45 ? 68 : 84; nc.font = `600 ${p}px Caveat, cursive`; nc.textBaseline = 'alphabetic'; nc.textAlign = 'left'; const s = kelimeSar(nc, m, W - 50); const top = s.join(' ').length, gor = Math.floor(kis((u - .25) / Math.max(.8, top * .035), 0, 1) * top); let n = 0; const y0 = Math.max(110, H * .42 - s.length * p * .55); s.forEach((x, i) => { const k = kis(gor - n, 0, x.length); n += x.length + 1; nc.fillText(x.slice(0, k), 25, y0 + i * p * 1.12); });
      }
      if (!nesneT) nesneT = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, nesneT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nz); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
    }

    /* --- sahne durumu --- */
    let S = null, agizH = 0, agiz = 0, basla = 0, son = 0, kareNo = 0;
    const kisiler = new Map();   // oyuncu -> göz kırpma ve ifade geçişi
    const kisiD = o => { let k = kisiler.get(o); if (!k) kisiler.set(o, k = { s: [...o].reduce((a, c) => a + c.charCodeAt(0), 0) % 97, kirp: 1 + Math.random() * 3, onceki: null, simdi: null, gecis: 0 }); return k; };
    const yolK = (o, d) => `kadro/${o}_${DUYGU.includes(d) ? d : 'sakin'}.webp`;

    async function yukle(pl, bul) {
      await yuzYukle(); const y = []; const m = pl.mekan && MEKAN[pl.mekan] ? pl.mekan : null; if (m) y.push(`mekan/${m}.webp`, `mekan/${m}_d.webp`);
      const k = bul && pl.kim ? bul(pl.kim) : null, k2 = bul && pl.karsi ? bul(pl.karsi) : null; if (k && pl.t !== 'esya' && yuzler[k.oyuncu]) y.push(yolK(k.oyuncu, pl.duygu)); if (k2 && (pl.cekim === 'ikili' || pl.cekim === 'gozler') && yuzler[k2.oyuncu]) y.push(yolK(k2.oyuncu, pl.karsiDuygu));
      if (pl.t === 'esya') y.push(`esya/${pl.esya === 'telefon' || pl.esya === 'mektup' || ESYA.includes(pl.esya) ? pl.esya : 'zarf'}.webp`);
      const r = await Promise.allSettled(y.map(al)); return { m, k: k && yuzler[k.oyuncu] ? k : null, k2: k2 && yuzler[k2.oyuncu] ? k2 : null, tamam: r.every(x => x.status === 'fulfilled') };
    }
    /* Planı sahneye koyar. sure: tahmini saniye (kamera hızı için) */
    let planNo = 0;
    async function plan(pl, { bul, sure = 4, simdi } = {}) {
      const bu = ++planNo, h = await yukle(pl, bul); if (bu !== planNo) return null; if (!h.m && S) h.m = S.h.m; if (!h.m) { h.m = 'yali'; await Promise.allSettled([al('mekan/yali.webp'), al('mekan/yali_d.webp')]); if (bu !== planNo) return null; }
      const ayniKisi = S && S.h.k && h.k && S.h.k.oyuncu === h.k.oyuncu && S.pl.cekim === pl.cekim && S.h.m === h.m && pl.t !== 'esya' && S.pl.t !== 'esya' && S.pl.t !== 'yer';
      for (const [k, d] of [[h.k, pl.duygu], [h.k2, pl.karsiDuygu]]) if (k) { const q = kisiD(k.oyuncu), yl = yolK(k.oyuncu, d); if (ayniKisi && q.simdi && q.simdi.yol !== yl) { q.onceki = q.simdi; q.gecis = 0; } else if (!ayniKisi) { q.onceki = null; q.gecis = 1; } q.simdi = { yol: yl, o: k.oyuncu, d: DUYGU.includes(d) ? d : 'sakin' }; }
      const no = ++kareNo; const now = simdi ?? performance.now() / 1000; sabit.clear(); for (const y of [`mekan/${h.m}.webp`, `mekan/${h.m}_d.webp`]) sabit.add(y); for (const k of [h.k, h.k2]) if (k) { const q = kisiD(k.oyuncu); sabit.add(q.simdi.yol); q.onceki && sabit.add(q.onceki.yol); } if (pl.t === 'esya') sabit.add(`esya/${pl.esya}.webp`);
      S = { pl, h, sure, no, bas: ayniKisi ? S.bas : now, efBas: now, yon: (no % 2 ? 1 : -1), don: false }; basla = now; agiz = agizH = 0; yazi.alt = null; yaziKirli = true; return h;
    }

    const ciz4 = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const bagla = (u, birim, t) => { gl.activeTexture(gl.TEXTURE0 + birim); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, birim); };
    const D = yol => { const d = doku.get(yol); if (d) d.son = ++sayac; return d && d.t ? d : null; };

    function arka(m, { z = 1.12, x = .5, y = .5, par = [0, 0], bul = 0, koyu = 1, renk = 1, ayna = 0, kirp = [0, 0, 0, 0] }) {
      const r = D(`mekan/${m}.webp`), d = D(`mekan/${m}_d.webp`); if (!r) return; const { p, u } = P.arka; gl.useProgram(p); gl.uniform4f(u.uKutu, 0, 0, 1, 1); gl.uniform1f(u.uAyna, 0); gl.uniform4fv(u.uKirp, kirp); bagla(u.uR, 0, r.t); bagla(u.uD, 1, (d || r).t);
      const gen = oran / .6667 / z, yari = gen / 2; gl.uniform3f(u.uCam, kis(x, Math.min(.5, yari + .015), Math.max(.5, .985 - yari)), kis(y, .5 / z + .01, .99 - .5 / z), z); gl.uniform2fv(u.uPar, par); gl.uniform1f(u.uBul, bul); gl.uniform1f(u.uOran, oran); gl.uniform1f(u.uAyna2, ayna); gl.uniform1f(u.uKoyu, koyu); gl.uniform1f(u.uRenk, renk); ciz4();
    }
    const yuzU = (o, d) => { const f = yuzler[o][d] || yuzler[o].sakin, g = a => { const x0 = a[0][0], x1 = a[1][0]; return [(x0 + x1) / 2, a[2][1], a[3][1], Math.abs(x1 - x0) / 2]; }; const ag = f.agiz; return [...g(f.gsol), ...g(f.gsag), (ag[0][0] + ag[1][0]) / 2, ag[4][1], Math.max(ag[5][1], ag[4][1]), Math.abs(ag[1][0] - ag[0][0]) / 2, f.cene[0], f.cene[1], Math.abs(f.yanSag[0] - f.yanSol[0]) / 2, f.alin[1], ag[0][1], ag[1][1], 0, 0]; };
    /* yb: yüz yüksekliği (ekran oranı), gx/gy: göz merkezinin ekrandaki yeri */
    function kisi(k, now, { yb = .34, gx = .5, gy = .42, kirp = [0, 0, 0, 0], konusan = false, renk = 1, alfa = 1, bul = 0, ayna = 0, dolu = true, ton = [1, 1, 1], kenar = [.2, .2, .2] }) {
      const q = kisiD(k.oyuncu); const s = q.simdi; if (!s) return; const t = D(s.yol); if (!t) return; const f = yuzler[k.oyuncu][s.d] || yuzler[k.oyuncu].sakin; const fh = f.cene[1] - f.alin[1], ex = (f.irisSol[0] + f.irisSag[0]) / 2, ey = (f.irisSol[1] + f.irisSag[1]) / 2;
      if (dolu) yb = Math.max(yb, (1.03 - gy) * fh / (1 - ey)); const H = yb / fh, W = H * (840 / 1264) / oran; const X = gx - (ayna ? 1 - ex : ex) * W, Yy = gy - ey * H; const { p, u } = P.kisi; gl.useProgram(p); gl.uniform4f(u.uKutu, X - W * .12, Yy, W * 1.24, H); gl.uniform1f(u.uAyna, ayna); gl.uniform4fv(u.uKirp, kirp);
      const on = q.onceki && q.gecis < 1 ? D(q.onceki.yol) : null; bagla(u.uB, 0, t.t); bagla(u.uA, 1, (on || t).t); gl.uniform1f(u.uK, on ? yum(0, 1, q.gecis) : 1); gl.uniform4fv(u.uY, [...yuzU(k.oyuncu, on ? q.onceki.d : s.d), ...yuzU(k.oyuncu, s.d)]);
      const lod = Math.max(0, Math.log2(1264 / (H * Y))); gl.uniform1f(u.uLod, lod * .8); gl.uniform1f(u.uBul, bul); gl.uniform1f(u.uGoz, q.goz || 0); const a = konusan ? agiz : 0; gl.uniform1f(u.uAgiz, a); const n1 = gurultu(now * .55, q.s), n2 = gurultu(now * .43, q.s + 5), n3 = gurultu(now * .37, q.s + 11); const cn = konusan ? .35 + agiz : .3;
      gl.uniform4f(u.uBas, n1 * .0045 + (konusan ? Math.sin(now * 3.1) * .0016 : 0), n2 * .003 - a * .003 * cn, (n3 * .013 + (konusan ? Math.sin(now * 2.3 + q.s) * .008 : 0)) * (ayna ? -1 : 1), Math.sin(now * 1.5 + q.s) * .0026); gl.uniform2f(u.uYuz, n3 * .011, n2 * .006 + a * .003); gl.uniform1f(u.uRenk, renk); gl.uniform1f(u.uSilme, alfa); gl.uniform3fv(u.uTon, ton); gl.uniform3fv(u.uKenar, kenar); gl.uniform1f(u.uSol, .05); ciz4();
    }
    function duz(t, [x, y, w, h], { alfa = 1, parla = -9, ton = [1, 1, 1], lod = 0, ayna = 0, kirp = [0, 0, 0, 0] } = {}) { const { p, u } = P.duz; gl.useProgram(p); gl.uniform4f(u.uKutu, x, y, w, h); gl.uniform1f(u.uAyna, ayna); gl.uniform4fv(u.uKirp, kirp); bagla(u.uR, 0, t); gl.uniform1f(u.uAlfa, alfa); gl.uniform1f(u.uParla, parla); gl.uniform1f(u.uLod, lod); gl.uniform3fv(u.uTon, ton); ciz4(); }

    function ciz(now = performance.now() / 1000) {
      boyut(); const dt = Math.min(.1, Math.max(0, now - son)); son = now; gl.viewport(0, 0, G, Y); gl.clearColor(.05, .015, .03, 1); gl.clear(gl.COLOR_BUFFER_BIT); if (!S || !yuzler) return;
      agiz += (agizH - agiz) * Math.min(1, dt * 24);
      for (const q of kisiler.values()) { if (q.gecis < 1) q.gecis = Math.min(1, q.gecis + dt / .22); q.kirp -= dt; if (q.kirp < 0) { q.kirpT = 0; q.kirp = 2.2 + ((Math.sin(now * 91.7 + q.s) + 1) * 1.7); if (Math.sin(now * 13 + q.s) > .75) q.kirp = .32; } if (q.kirpT != null) { q.kirpT += dt; const t = q.kirpT; q.goz = t < .07 ? t / .07 : t < .11 ? 1 : t < .22 ? 1 - (t - .11) / .11 : 0; if (t > .22) { q.kirpT = null; q.goz = 0; } } if (K.sahne._goz != null) q.goz = K.sahne._goz; }
      const { pl, h, sure, yon } = S; const u = now - S.bas, ue = now - S.efBas, il = kis(u / Math.max(sure, 1), 0, 1.4), ef = pl.efekt || 'yok'; const md = D(`mekan/${h.m}.webp`), or = md && md.ort || { r: .4, g: .4, b: .4, par: [.6, .6, .6] }; const lum = or.r * .3 + or.g * .59 + or.b * .11, k0 = .2, tn = kis(.74 + lum * .75, .78, 1.06); const ton = [or.r, or.g, or.b].map(v => tn * kar(1, kis(v / Math.max(lum, .05), .5, 1.7), k0)), kenar = or.par.map(v => v * .5);
      let sar = 0, flas = 0, kar_ = 0, zEk = 0, renk = 1; if (ef === 'carpma') { zEk = -.16 * Math.exp(-ue * 9) + .02 * Math.sin(ue * 40) * Math.exp(-ue * 8); sar = .011 * Math.exp(-ue * 5); flas = .35 * Math.exp(-ue * 16); } if (ef === 'flas') flas = Math.exp(-ue * 5); if (ef === 'sarsinti') sar = .013 * Math.max(0, 1 - ue / 1.6); if (ef === 'kalp') { const f = ue % 1.05; zEk = .022 * (Math.exp(-f * 12) + .7 * Math.exp(-Math.max(0, f - .24) * 12) * (f > .24)); } if (ef === 'karart') kar_ = yum(sure * .62, sure, ue); if (S.don) { const d = now - S.don; renk = 1 - .75 * yum(0, .5, d); zEk += .05 * cikis(d / 3); }
      if (azHareket.matches) { sar = 0; flas *= .2; zEk *= .25; }
      const hiz = ef === 'yavas' ? 1.7 : azHareket.matches ? .3 : 1; const sx = sar * Math.sin(now * 71), sy = sar * Math.cos(now * 83); const el = .0016; const ex = gurultu(now * .6, 1) * el + sx, ey = gurultu(now * .5, 2) * el + sy;
      const itme = 1 + .055 * il * hiz + zEk, kay = yon * (.014 - .03 * il) * hiz;
      if (pl.t === 'yer') { const z = 1.05 + .10 * il; arka(h.m, { z: z + zEk, x: .5 + yon * (.05 - .09 * il), y: .5, par: [yon * (.03 - .055 * il), -.012 + .02 * il], koyu: 1.02, renk }); }
      else if (pl.t === 'esya') {
        const tel = pl.esya === 'telefon', mek = pl.esya === 'mektup'; if (tel || mek) { const d = D(`esya/${pl.esya}.webp`); if (d) { const z = (tel ? 1.02 : 1.04) + .06 * il + zEk, bw = Math.max(1, .6667 / oran) * z, bh = bw * oran / .6667; const x = .5 - bw / 2 + ex - (tel ? .004 : 0), y = .5 - bh / 2 + ey + (tel ? .03 : .01); duz(d.t, [x, y, bw, bh], { ton: [renk, renk, renk] }); const R = tel ? TEL : KAGIT; if (!S.nesT || now - S.nesT > (tel ? .06 : .05)) { S.nesT = now; if (u < 9) nesneYazisi(pl, u); } nesneT && duz(nesneT, [x + R.x0 * bw, y + R.y0 * bh, (R.x1 - R.x0) * bw, (R.y1 - R.y0) * bh], { alfa: 1 }); } }
        else { arka(h.m, { z: 1.5, par: [kay * .5, 0], bul: 13, koyu: .5, renk: .8 * renk }); const d = D(`esya/${ESYA.includes(pl.esya) ? pl.esya : 'zarf'}.webp`); if (d) { const g = cikis(u / .5), z = (.80 + .10 * g + .05 * il + zEk) * .98, w = z, hh = w * oran * (d.h / d.w); duz(d.t, [.5 - w / 2 + ex + .012, .44 - hh / 2 + ey + .012, w, hh], { alfa: .45 * g, ton: [0, 0, 0], lod: 5 }); duz(d.t, [.5 - w / 2 + ex, .44 - hh / 2 + ey, w, hh], { alfa: g, parla: -.2 + ((u + .2) % 3.4) * .95 }); } }
      }
      else if (pl.cekim === 'ikili' && h.k && h.k2) {
        const g = cikis(ue / .32), a = .5 + (1 - g) * .0, eg = -.085, ust = [a, eg, 0, -1], al_ = [a, eg, 0, 1], kx = (1 - g) * .5; arka(h.m, { z: 1.45, x: .4, y: .36, par: [kay, 0], bul: 5, koyu: .9, renk, kirp: ust }); kisi(h.k, now, { yb: .262 * itme, gx: .5 - kx + ex - .02, gy: .236 + ey, kirp: ust, konusan: pl.t === 'soz', renk, ton, kenar, dolu: false });
        arka(h.m, { z: 1.5, x: .62, y: .6, par: [-kay, 0], bul: 5, koyu: .8, renk, ayna: 1, kirp: al_ }); kisi(h.k2, now, { yb: .262 * (1 + .04 * il), gx: .5 + kx + ex + .02, gy: .728 + ey, kirp: al_, renk: renk, ton, kenar, ayna: 1, dolu: false }); cizgi(a, eg, .0042);
      }
      else if (pl.cekim === 'gozler' && h.k) {
        const g = cikis(ue / .4), b1 = [.185, 0, .255 * g + .0001, 1], b2 = [.495, 0, .255 * g + .0001, 1], k2 = h.k2 || h.k; arka(h.m, { z: 1.9, x: .4, y: .35, bul: 8, koyu: .8, renk, kirp: b1 }); kisi(h.k, now, { yb: .74 * itme, gx: .5 + kay + ex, gy: .315 + ey, kirp: b1, renk, ton, kenar, dolu: false }); if (h.k2) { arka(h.m, { z: 1.9, x: .6, y: .5, bul: 8, koyu: .8, renk, ayna: 1, kirp: b2 }); kisi(k2, now, { yb: .74 * itme, gx: .5 - kay + ex, gy: .625 + ey, kirp: b2, renk, ton, kenar, ayna: 1, dolu: false }); }
      }
      else if (h.k) {
        const c = pl.cekim === 'cokyakin' ? { yb: .5, gy: .345, bul: 9, z: 1.7 } : pl.cekim === 'yakin' ? { yb: .385, gy: .405, bul: 5.5, z: 1.42 } : { yb: .29, gy: .425, bul: 3.2, z: 1.24 }; const kr = h.k2 || pl.karsi ? (h.k.ayna ? 1 : -1) * .045 : 0; arka(h.m, { z: c.z * (1 + .02 * il + zEk * .4), x: .5 + (h.k.ayna ? .11 : -.11), y: .43, par: [kay * 1.5 + ex, ey], bul: c.bul, koyu: .92, renk, ayna: 0 }); kisi(h.k, now, { yb: c.yb * itme, gx: .5 + kr + kay * .8 + ex, gy: c.gy + ey, konusan: pl.t === 'soz', renk, ton, kenar, ayna: h.k.ayna ? 1 : 0 });
      } else arka(h.m, { z: 1.2 + .06 * il, par: [kay, 0], bul: 2, renk });
      /* hava, vinyet, film greni, flaş */
      { const tur = { toz: 1, yagmur: 2, yaprak: 3, buhar: 4 }[pl.t === 'esya' ? '' : (MEKAN[h.m] || {}).hava] || 0; const { p, u: U } = P.hava; gl.useProgram(p); gl.uniform4f(U.uKutu, 0, 0, 1, 1); gl.uniform1f(U.uAyna, 0); gl.uniform1f(U.uT, now % 1000); gl.uniform1f(U.uOran, oran); gl.uniform1f(U.uTur, tur); gl.uniform1f(U.uFlas, kis(flas, 0, 1)); gl.uniform1f(U.uKarart, kis(kar_ + (yazi.jenerik ? .5 * (yazi.jenerik.alfa ?? 1) : 0), 0, 1)); gl.uniform1f(U.uVin, 1); gl.uniform3fv(U.uIs, or.par.map(v => .4 + v * .6)); ciz4(); }
      if (yaziKirli) { yaziKirli = false; yaziCiz(now); } if (!yaziBos && yaziT) duz(yaziT, [0, 0, 1, 1]);
    }
    let cizgiT = null; function cizgi(a, eg, kal) { if (!cizgiT) { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.fillStyle = '#fff6ea'; x.fillRect(0, 0, 2, 2); cizgiT = dokuYap(c, false); } duz(cizgiT, [0, 0, 1, 1], { kirp: [a - kal / 2, eg, kal, 1] }); }

    gl.canvas.addEventListener('webglcontextlost', e => e.preventDefault()); gl.canvas.addEventListener('webglcontextrestored', () => { doku.clear(); yaziT = nesneT = cizgiT = null; kur(); yaziKirli = true; if (S) yukle(S.pl, x => [S.h.k, S.h.k2].find(k => k && k.ad === x)); });
    return {
      tuval, gl, plan, ciz, boyut, sabitle(w, h) { sabitB = w ? [w, h] : null; boyut(); }, hazirla: (pl, bul) => yukle(pl, bul).catch(() => null),
      agiz: v => { agizH = kis(v, 0, 1); }, dondur: b => { if (S) S.don = b ? performance.now() / 1000 : false; },
      altYeri(v) { altYer = v || 0; },
      altyazi(a) { if (!a) { if (yazi.alt) { yazi.alt = null; yaziKirli = true; } return; } const y = altYer || (S && S.pl.cekim === 'ikili' && S.h.k2) ? altYer || .492 : S && S.pl.cekim === 'gozler' ? .85 : .775; if (!yazi.alt || yazi.alt.metin !== a.metin || yazi.alt.aktif !== a.aktif || yazi.alt.y !== y) { yazi.alt = { y, ...a }; yaziKirli = true; } },
      ustYazi(m, alfa = 1) { if (!m) { if (yazi.ust) { yazi.ust = null; yaziKirli = true; } } else { yazi.ust = { metin: m, alfa }; yaziKirli = true; } },
      jenerik(b, alt, alfa = 1) { yazi.jenerik = b ? { baslik: b, alt, alfa } : null; yaziKirli = true; },
      isim(n, alfa = 1) { if (!n) { if (yazi.isim) { yazi.isim = null; yaziKirli = true; } } else { const a = Math.round(kis(alfa, 0, 1) * 10) / 10; if (!yazi.isim || yazi.isim.alfa !== a || yazi.isim.ad !== n.ad) { yazi.isim = { ...n, alfa: a }; yaziKirli = true; } } },
      soruKarti(q, alfa = 1) { yazi.soru = q ? { ...q, alfa } : null; yaziKirli = true; },
      durum: () => S, birak() { for (const d of doku.values()) d.t && gl.deleteTexture(d.t); doku.clear(); const e = gl.getExtension('WEBGL_lose_context'); e && e.loseContext(); }
    };
  }
  /* Küçük resim üretici: senaryo ve afişler için tek kare. Tek bir gizli sahneyi sırayla kullanır. */
  let kucuk = null, kuyruk = Promise.resolve();
  function kare(pl, bul, w = 216, h = 384, { tip = 'image/jpeg', kalite = .82, an = .9 } = {}) {
    const is = async () => { if (!kucuk) { const t = document.createElement('canvas'); kucuk = olustur(t, { dpr: 1, enCok: 7 }); if (!kucuk) return null; } const t = kucuk.tuval; t.width = w; t.height = h; Object.defineProperty(t, 'clientWidth', { value: w, configurable: true }); Object.defineProperty(t, 'clientHeight', { value: h, configurable: true }); await kucuk.plan(pl, { bul, sure: 4, simdi: 100 }); kucuk.ciz(100); kucuk.ciz(100 + an); return await new Promise(ok => t.toBlob(b => ok(b ? URL.createObjectURL(b) : null), tip, kalite)); };
    return (kuyruk = kuyruk.then(is, is).catch(() => null));
  }
  K.sahne = { olustur, kare, MEKAN, DUYGU, ESYA, yuzYukle };
}
