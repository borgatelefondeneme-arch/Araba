// Sinema grafikleri: 12 teknik tek yerde. Telefonu yormamak için çoğu iş malzemenin içinde (ek ekran geçişi olmadan) yapılır.
//  1 yordamsal gürültü  2 kabartma (lastik izi)  3 pürüzlülük (buz/ıslak yol)  4 temas kararması  5 HDR gökyüzü  6 yumuşak gölge
//  7 düzlem yansıması   8 karın içten parlaması  9 parçacıklar  10 ışık hüzmesi  11 hareket bulanıklığı (engine.js)  12 renk düzeltme
import * as THREE from 'three';
import { fbm, rng } from './textures.js';

const C = THREE.ShaderChunk, V2 = THREE.Vector2, V3 = THREE.Vector3, V4 = THREE.Vector4;
export const LOOKS = ['village', 'forest', 'desert', 'snow', 'city'];

// ---------- 12) renk düzeltme: ton eşlemenin içinde, bölgeye göre (toneMappingExposure = bölge*16 + pozlama) ----------
export const GRADE_GLSL = `
vec3 tkNeutral( vec3 c ) { const float S = 0.76; float x = min( c.r, min( c.g, c.b ) ); c -= x < 0.08 ? x - 6.25 * x * x : 0.04; float p = max( c.r, max( c.g, c.b ) ); if ( p < S ) return c; float d = 1. - S, np = 1. - d * d / ( p + d - S ); c *= np / p; return mix( c, vec3( np ), 1. - 1. / ( 0.15 * ( p - np ) + 1. ) ); }
vec3 tkGrade( vec3 c, float look ) {
  int k = int( look + 0.5 ); vec3 tS, tH; float sat, con;
  if ( k == 0 ) { tS = vec3( .95, 1.0, 1.06 ); tH = vec3( 1.05, 1.02, .95 ); sat = 1.16; con = .22; }
  else if ( k == 1 ) { tS = vec3( .93, 1.0, 1.05 ); tH = vec3( 1.08, 1.01, .90 ); sat = 1.14; con = .26; }
  else if ( k == 2 ) { tS = vec3( .97, .99, 1.07 ); tH = vec3( 1.07, 1.01, .91 ); sat = 1.12; con = .22; }
  else if ( k == 3 ) { tS = vec3( .88, .98, 1.14 ); tH = vec3( 1.09, 1.01, .90 ); sat = 1.18; con = .24; }
  else { tS = vec3( .92, .98, 1.14 ); tH = vec3( 1.09, 1.0, .92 ); sat = 1.22; con = .14; }
  vec3 g = sqrt( max( c, 0. ) ); float l = dot( g, vec3( .3, .59, .11 ) );
  g = mix( vec3( l ), g, sat ) * mix( tS, tH, smoothstep( .08, .8, l ) ); g = clamp( g, 0., 1. ); g = mix( g, g * g * ( 3. - 2. * g ), con ); return g * g;
}`;
C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  GRADE_GLSL + '\nvec3 CustomToneMapping( vec3 color ) { float k = floor( toneMappingExposure / 16. ); return tkGrade( tkNeutral( color * ( toneMappingExposure - k * 16. ) ), k ); }');

// ---------- sis: güneşe doğru bakınca ışıkla dolar (hacimsel ışık hissi); doğrusal renk uzayında ----------
const SCATTER = `vec3 tkFog( vec3 fogC, vec3 sunC, float sd ) { sd = max( sd, 0. ); float a = sd * sd; a *= a; float b = a * a; b *= b * b; return fogC + mix( sunC, vec3( dot( sunC, vec3( .3, .59, .11 ) ) ), .35 ) * ( a * .03 + b * .07 ); }`;
C.fog_pars_fragment += '\n#ifdef USE_FOG\n' + SCATTER + '\n#endif\n';
C.tonemapping_fragment = `
#ifdef USE_FOG
  { vec3 fC = fogColor;
  #ifdef FOG_EXP2
    float fF = fogDensity * vFogDepth; fF = 1. - exp( - fF * fF );
  #else
    float fF = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  #if defined( STANDARD ) && ( NUM_DIR_LIGHTS > 0 )
    fC = tkFog( fC, directionalLights[ 0 ].color, dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ) );
  #endif
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fC, fF ); }
#endif
` + C.tonemapping_fragment;
C.fog_fragment = '';
export function linearFog(color, density) { const f = new THREE.FogExp2(0, density); f.color.setRGB(...color); f.color.getRGB = function (t) { t.r = this.r; t.g = this.g; t.b = this.b; return t; }; return f; }

// ---------- 6) yumuşak gölge: dibinde keskin, uzakta yumuşak ----------
export function initShadows(high) {
  const n = high ? 12 : 6;
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(/shadow = \(\s*texture\( shadowMap[\s\S]*?\) \* 0\.2;/, (old) => `
  if ( shadowRadius > 2. ) { ${old} } else {
    float pen = ${high ? '1.3' : '1.5'};
    ${high ? `float b1 = 0., b2 = 0.; vec2 br = texelSize * 9.;
    for ( int i = 0; i < 4; i ++ ) { vec2 o = shadowCoord.xy + vogelDiskSample( i, 4, phi ) * br; b1 += 1. - texture( shadowMap, vec3( o, shadowCoord.z - .011 ) ); b2 += 1. - texture( shadowMap, vec3( o, shadowCoord.z - .045 ) ); }
    pen = mix( mix( 1.3, 4.5, b1 * .25 ), 9.5, b2 * .25 );` : ''}
    shadow = 0.; for ( int i = 0; i < ${n}; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, ${n}, phi ) * texelSize * pen, shadowCoord.z ) );
    shadow /= ${n}.; }`);
}

// ---------- 1) gürültü dokuları (bir kez üretilir) ----------
let NT = null, KT = null;
function noiseTextures() {
  if (NT) return;
  const N = 256, a = fbm(N, N, 41, 5, 6), b = fbm(N, N, 87, 4, 4), d = new Uint8Array(N * N * 4), k = new Uint8Array(N * N * 4), r = rng(19), G = 12, pts = [];
  const st = (f) => { let lo = 9, hi = -9; for (const v of f) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < f.length; i++) f[i] = (f[i] - lo) / (hi - lo); }; st(a); st(b);
  for (let i = 0; i < G * G; i++) pts.push([r(), r(), r()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, h = a[i], gx = a[y * N + (x + 1) % N] - a[y * N + (x + N - 1) % N], gy = a[((y + 1) % N) * N + x] - a[((y + N - 1) % N) * N + x];
    d[i * 4] = 127.5 + Math.max(-127, Math.min(127, gx * 900)); d[i * 4 + 1] = 127.5 + Math.max(-127, Math.min(127, gy * 900)); d[i * 4 + 2] = h * 255; d[i * 4 + 3] = b[i] * 255;
    // hücreler: çatlak çizgisi (iki en yakın noktanın farkı), hücre rastgelesi, beyaz gürültü
    const fx = x / N * G, fy = y / N * G, cx = Math.floor(fx), cy = Math.floor(fy); let d1 = 9, d2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const p = pts[((cy + j + G) % G) * G + (cx + q + G) % G], dd = Math.hypot(cx + q + p[0] - fx, cy + j + p[1] - fy); if (dd < d1) { d2 = d1; d1 = dd; id = p[2]; } else if (dd < d2) d2 = dd; }
    k[i * 4] = Math.min(1, d2 - d1) * 255; k[i * 4 + 1] = id * 255; k[i * 4 + 2] = r() * 255; k[i * 4 + 3] = r() * 255;
  }
  const mk = (arr) => { const t = new THREE.DataTexture(arr, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
  NT = mk(d); KT = mk(k);
}

// ---------- 2) lastik izi kaydı: her araç için yol boyunca x konumu (512 örnek x 0,5 m) ----------
const TN = 512, TS = 0.5;
export class Tracks {
  constructor() {
    this.data = new Uint16Array(TN * 3 * 4); this.far = THREE.DataUtils.toHalfFloat(99); this.data.fill(this.far, 0, TN * 8); this.last = new Array(8).fill(null);
    const t = this.tex = new THREE.DataTexture(this.data, TN, 3, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    this.d0 = new V4(-1e4, -1e4, -1e4, -1e4); this.d1 = this.d0.clone();
  }
  put(i, d, x, ground, skid = 0) { // i: araç sırası, d: yoldaki yer (m)
    const l = this.last[i]; let a = l && d - l.d < 40 && d > l.d ? l.d : d - TS; const n0 = Math.floor(a / TS), n1 = Math.floor(d / TS), row = i < 4 ? 0 : 1, c = i % 4;
    for (let n = n0; n <= n1 + 1; n++) { const q = (((n % TN) + TN) % TN), k = l && n1 > n0 ? Math.min(1, Math.max(0, (n - n0) / (n1 - n0))) : 1; this.data[(row * TN + q) * 4 + c] = ground ? THREE.DataUtils.toHalfFloat(l ? l.x + (x - l.x) * k : x) : this.far; if (row === 0) this.data[(2 * TN + q) * 4 + c] = THREE.DataUtils.toHalfFloat(skid); }
    this.last[i] = { d, x }; (row ? this.d1 : this.d0).setComponent(c, d); this.tex.needsUpdate = true;
  }
  dispose() { this.tex.dispose(); }
}

// ---------- göller: 1200 m'lik arazi döngüsünde iki göl (c: yol konumu, x: merkez, rx/rs: yarıçaplar) ----------
export const LAKES = { village: [[330, 38, 26, 78], [905, -40, 28, 86]], forest: [[300, -40, 28, 92], [880, 42, 30, 96]], desert: [[420, 36, 22, 56], [1010, -38, 24, 60]], snow: [[270, 41, 31, 110], [820, -42, 32, 118]] };
export function lakeR(L, x, s) { // 1 = kıyı, <1 göl içi
  if (!L) return 9; let m = 9;
  for (const [c, cx, rx, rs] of L) { let ds = (s - c + 600) % 1200; if (ds < 0) ds += 1200; ds -= 600; const a = Math.abs((x - cx) / rx), b = Math.abs(ds / rs); if (a > 3 || b > 3) continue; const w = 0.05 * Math.sin(ds * 0.13 + cx) + 0.035 * Math.sin(x * 0.31 + ds * 0.07); m = Math.min(m, Math.cbrt(a * a * a + b * b * b) + w); }
  return m;
}

// ---------- ortak gölgelendirici değişkenleri ----------
const U = (v) => ({ value: v });
export const GU = { uN: U(null), uK: U(null), uTr: U(null), uTD0: U(new V4()), uTD1: U(new V4()), uTime: U(0), uCar: U(new V4()), uBlur: U(0), uRef: U(null), uRefM: U(new THREE.Matrix4()), uRefOn: U(0), uHead: U(new V3()), uLamp: U(new V3()), uLk: U([new V4(), new V4()]) };
const LAKE_FN = `float lakeR( float X, float S ) { float m = 9.; for ( int i = 0; i < 2; i ++ ) { vec4 L = uLk[ i ]; if ( L.z < 1. ) continue; float ds = mod( S - L.x + 600., 1200. ) - 600.; vec2 q = abs( vec2( ( X - L.y ) / L.z, ds / L.w ) ); q = min( q, vec2( 4. ) ); m = min( m, pow( q.x * q.x * q.x + q.y * q.y * q.y, .33333 ) + .05 * sin( ds * .13 + L.y ) + .035 * sin( X * .31 + ds * .07 ) ); } return m; }`;
const PARS = `
varying vec3 vWP;
uniform sampler2D uN, uK, uTr, uRef; uniform vec4 uTD0, uTD1, uCar; uniform float uTime, uBlur, uRefOn; uniform mat4 uRefM; uniform vec3 uHead, uLamp; uniform vec4 uLk[ 2 ];
float tFw = 0., tH = 0., tCov = 0., tWet = 0., tGl = 0.; vec2 tG = vec2( 0. );
#ifdef TK_LAKEV
varying float vLk;
#else
${LAKE_FN}
#endif
// lastik izi: x = iz derinliği, y = diş deseni, z = kauçuk (kayma) izi
vec3 tkTracks( float X, float S ) {
  float u = S / ${(TN * TS).toFixed(1)}; vec4 a = texture2D( uTr, vec2( u, 1. / 6. ) ), b = texture2D( uTr, vec2( u, .5 ) ), k = texture2D( uTr, vec2( u, 5. / 6. ) );
  vec4 g0 = uTD0 - S, g1 = uTD1 - S; vec4 e0 = abs( X - a ), e1 = abs( X - b ); e0 = min( e0, e1 ); if ( min( min( e0.x, e0.y ), min( e0.z, e0.w ) ) > .95 ) return vec3( 0. ); vec4 o0 = step( 0., g0 ) * step( g0, vec4( 190. ) ) * exp( - clamp( g0, 0., 200. ) * .009 ), o1 = step( 0., g1 ) * step( g1, vec4( 190. ) ) * exp( - clamp( g1, 0., 200. ) * .009 );
  vec4 l0 = abs( X - a ) - .7, l1 = abs( X - b ) - .7; vec4 w0 = smoothstep( .19, .12, abs( l0 ) ) * o0, w1 = smoothstep( .19, .12, abs( l1 ) ) * o1;
  float d = max( max( max( w0.x, w0.y ), max( w0.z, w0.w ) ), max( max( w1.x, w1.y ), max( w1.z, w1.w ) ) );
  float l = w0.x > .01 ? l0.x : w0.y > .01 ? l0.y : w0.z > .01 ? l0.z : w0.w > .01 ? l0.w : w1.x > .01 ? l1.x : l1.y;
  vec4 r = w0 * k; float fw = tFw; return vec3( d, d * mix( smoothstep( .25, .6, abs( fract( S * 4.6 + abs( l ) * 5.5 ) - .5 ) * 2. ), .55, smoothstep( .22, .75, fw ) ), max( max( r.x, r.y ), max( r.z, r.w ) ) );
}
vec3 tkBump( vec3 N, float h, float k ) { vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, N ), r2 = cross( N, sx ); float dt = dot( sx, r1 ); return normalize( abs( dt ) * N - sign( dt ) * k * ( dFdx( h ) * r1 + dFdy( h ) * r2 ) ); }
`;
// 8) içten parlama: ışık yüzeyin içinde dağılır; gölge kenarı yumuşar, ışığa karşı bakınca parlar
const SSS = `
void RE_Direct_TK( const in IncidentLight dl, const in vec3 gp, const in vec3 N, const in vec3 V, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight rl ) {
  RE_Direct_Physical( dl, gp, N, V, cn, m, rl );
  float nl = dot( N, dl.direction ), wr = max( nl + .5, 0. ) / 1.5; wr = wr * wr - max( nl, 0. ) * .55; float bk = pow( max( dot( V, - normalize( dl.direction + N * .3 ) ), 0. ), 3. );
  #ifdef TK_LEAF
    float lf = smoothstep( .02, .16, max( m.diffuseColor.g, m.diffuseColor.r ) - m.diffuseColor.b ) * smoothstep( .015, .06, m.diffuseColor.g ), sn = smoothstep( .45, .7, min( m.diffuseColor.b, m.diffuseColor.g ) );
    rl.directDiffuse += dl.color * m.diffuseContribution * RECIPROCAL_PI * ( ( max( wr, 0. ) * .35 + bk * 1.5 ) * lf * vec3( 1.1, 1.05, .5 ) + ( max( wr, 0. ) * .4 + bk * .8 ) * sn * vec3( .8, .95, 1.2 ) );
  #else
    rl.directDiffuse += dl.color * m.diffuseContribution * RECIPROCAL_PI * ( max( wr, 0. ) * vec3( .30, .42, .62 ) + bk * vec3( 1.1, .85, .6 ) ) * tCov;
  #endif
}
#undef RE_Direct
#define RE_Direct RE_Direct_TK
`;
const REFL = (str, blur) => `
  if ( uRefOn > 0. ) { vec4 rp = uRefM * vec4( vWP, 1. ); vec2 ru = rp.xy / rp.w; vec3 nw = ( vec4( normal, 0. ) * viewMatrix ).xyz; ru += nw.xz * vec2( .10, .16 ); float lod = ${blur};
    vec3 rc = ( texture2DLodEXT( uRef, ru, lod ).rgb * 2. + texture2DLodEXT( uRef, ru + vec2( 0., .006 + lod * .006 ), lod ).rgb + texture2DLodEXT( uRef, ru - vec2( 0., .006 + lod * .006 ), lod ).rgb ) * .25;
    rc = min( rc, vec3( 1.5 ) ); float fr = .05 + .95 * pow( 1. - saturate( dot( normal, geometryViewDir ) ), 4. ); reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, rc * fr, uRefOn * ${str} ); }`.replace(/texture2DLodEXT/g, 'textureLod');
// sokak lambaları (40 m arayla, iki yanda) ve far havuzu: ek ışık nesnesi olmadan
const LIGHTS = `
  #if defined( TK_LAMP ) && ! defined( TK_FINE )
  { float S0 = - vWP.z; for ( int i = 0; i < 2; i ++ ) { float of = i == 0 ? 4. : 24., kS = floor( ( S0 - of ) / 40. + .5 ) * 40. + of; vec3 L = vec3( ( i == 0 ? 6.06 : - 6.06 ) - vWP.x, 6.7 - vWP.y, - kS - vWP.z ); float d2 = dot( L, L ); vec3 lc = uLamp / ( d2 * .055 + 1. ) * smoothstep( 420., 60., d2 ), ld = ( viewMatrix * vec4( L / sqrt( d2 ), 0. ) ).xyz; reflectedLight.directDiffuse += lc * saturate( dot( geometryNormal, ld ) ) * material.diffuseContribution * RECIPROCAL_PI; float hs = saturate( dot( geometryNormal, normalize( ld + geometryViewDir ) ) ); reflectedLight.directSpecular += lc * tWet * ( pow( hs, 160. ) * .5 + pow( hs, 24. ) * .035 ); } }
  #elif defined( TK_LAMP )
  { IncidentLight li; li.visible = true; float S0 = - vWP.z;
    for ( int i = 0; i < 4; i ++ ) { float sd = i < 2 ? 1. : - 1., of = i < 2 ? 4. : 24., kS = ( floor( ( S0 - of ) / 40. ) + ( i == 0 || i == 2 ? 0. : 1. ) ) * 40. + of; vec3 L = vec3( sd * 6.06 - vWP.x, 6.7 - vWP.y, - kS - vWP.z ); float d2 = dot( L, L ); li.color = uLamp / ( d2 * .055 + 1. ) * smoothstep( 900., 60., d2 ); li.direction = normalize( ( viewMatrix * vec4( L, 0. ) ).xyz ); RE_Direct( li, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } }
  #endif
  if ( uHead.x > 0. ) { float ds = - vWP.z - uCar.y - 1.8, lx = vWP.x - uCar.x; if ( ds > 0. ) { float w = .55 + ds * .24, f = exp( - lx * lx / ( w * w ) ) * smoothstep( .3, 5., ds ) / ( 1. + ds * ds * .0042 ); reflectedLight.directDiffuse += uHead * f * material.diffuseContribution; } }`;

const ROAD_MAP = `
  float X = vWP.x, S = - vWP.z, fd = length( vViewPosition ), nr = 1. - smoothstep( 22., 85., fd );
  #ifdef USE_MAP
    vec2 gx = dFdx( vMapUv ), gy = dFdy( vMapUv ); gy.y += ( gy.y < 0. ? - 1. : 1. ) * uBlur / 12.; diffuseColor *= textureGrad( map, vMapUv, gx, gy );
  #endif
  vec4 n0 = texture2D( uN, vec2( X, S ) * .037 ), n1 = texture2D( uN, vec2( X, S ) * .21 + .31 ); tFw = fwidth( S ) * 4.6; vec3 tr = fd < 75. ? tkTracks( X, S ) : vec3( 0. ); float ax = abs( X );
  diffuseColor.rgb *= .82 + .36 * n0.b;
  tRg = .82 + ( n1.b - .5 ) * .3;
  #ifdef TH_SNOW
    float wob = ( n0.b - .5 ) * .8, Xl = X - 3.4 * clamp( floor( X / 3.4 + .5 ), - 1., 1. ) + wob * .5, rut = smoothstep( .55, .08, abs( abs( Xl ) - .74 ) + ( n1.b - .5 ) * .42 );
    float ice = smoothstep( .60, .69, texture2D( uN, vec2( X * .055 + .5, S * .0165 ) ).a + ( n1.b - .5 ) * .12 ) * smoothstep( 6.1, 5.2, ax );
    tCov = clamp( 1.12 + ( n1.b - .5 ) * 1.0 + ( n0.a - .5 ) * .9 - rut * 1.12 + smoothstep( 4.9, 6., ax ), 0., 1. ); tCov *= 1. - ice * .93; tCov *= 1. - tr.x * .5;
    float ck = texture2D( uK, vec2( X, S ) * .15 ).r, ln = smoothstep( .05, .0, ck ) * ice;
    vec3 wetC = diffuseColor.rgb * vec3( .42, .46, .54 ), iceC = mix( vec3( .035, .085, .115 ), vec3( .10, .19, .24 ), n1.b ) + ln * vec3( .35, .42, .46 ), snC = vec3( .80, .87, .97 ) * ( .80 + .22 * n1.b );
    diffuseColor.rgb = mix( mix( wetC, iceC, ice ), snC, tCov ); diffuseColor.rgb *= 1. - tr.y * .16 - tr.x * .10;
    tRg = mix( mix( .38, .045 + ln * .5, ice ), .95, tCov ); tG = ( n1.rg - .5 ) * tCov * .8;
    #ifdef TK_FINE
      tH = tCov * .06; if ( tr.x > .004 && tFw < 1.6 ) { vec3 tx = tkTracks( X + .02, S ), ts = tkTracks( X, S + .02 ); tG += clamp( vec2( ( tr.x - tx.x ) * .05 + ( tr.y - tx.y ) * .028, ( tr.x - ts.x ) * .05 + ( tr.y - ts.y ) * .028 ) / .02, - 1.2, 1.2 ) * nr; }
    #else
      tH = tCov * .06 - tr.x * .03 - tr.y * .015;
    #endif
    tWet = ice * ( 1. - tCov );
  #endif
  #ifdef TH_CITY
    float pd = smoothstep( .50, .63, n0.a + ( n1.b - .5 ) * .22 ); diffuseColor.rgb *= mix( .62, .34, pd ); tRg = mix( .42 + ( n1.b - .5 ) * .2, .05, pd ); tWet = mix( .38, 1., pd ); tFlat = pd;
  #endif
  #ifdef TH_DESERT
    tCov = smoothstep( .56, .86, n0.b * .8 + smoothstep( 3., 6.2, ax ) * .42 + ( n1.b - .5 ) * .35 ) * .92; tCov *= 1. - tr.x * .55; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .60, .41, .24 ) * ( .8 + .3 * n1.b ), tCov ); tRg = mix( tRg, .96, tCov ); tH = tCov * .03 - tr.y * tCov * .02; tG = ( n1.rg - .5 ) * tCov * .7;
  #endif
  #ifdef TH_FOREST
    float dm = smoothstep( .55, .72, n0.a ); diffuseColor.rgb *= 1. - dm * .38; tRg = mix( tRg, .26, dm ); vec2 lu = vec2( X, S ) * 5.2, li = floor( lu ); vec4 kc = textureLod( uK, ( li + .5 ) / 256., 0. ); vec2 lf = lu - li - .5 - ( kc.ba - .5 ) * .35; float la = kc.b * 6.283, lcs = cos( la ), lsn = sin( la ); lf = vec2( lcs * lf.x + lsn * lf.y, lcs * lf.y - lsn * lf.x ); float lr = length( lf * vec2( 1., 2.1 ) ), lwa = fwidth( lr ) + .02, lv = smoothstep( .36 + lwa, .36 - lwa, lr ) * step( 1.02 - n0.b * .34 - smoothstep( 3.2, 6., ax ) * .42, kc.a ); kc.g = kc.a; vec3 lc = mix( vec3( .42, .15, .035 ), vec3( .52, .30, .06 ), fract( kc.g * 7. ) ); diffuseColor.rgb = mix( diffuseColor.rgb, lc, lv * nr ); tRg = mix( tRg, .8, lv ); tH = lv * .012;
  #endif
  #ifdef TH_VILLAGE
    float du = smoothstep( .5, .85, n0.b * .6 + smoothstep( 4., 6.2, ax ) * .5 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .30, .235, .15 ) * ( .8 + .4 * n1.b ), du * .6 );
  #endif
  diffuseColor.rgb *= ( 1. - tr.z * .72 ) * ( 1. - .38 * smoothstep( 5.5, 6.25, ax ) );`;
const GROUND_MAP = `
  float X = vWP.x, S = - vWP.z, fd = length( vViewPosition ), nr = 1. - smoothstep( 25., 130., fd ), lk = vLk;
  vec4 n0 = texture2D( uN, vec2( X, S ) * .0093 ), n1 = texture2D( uN, vec2( X, S ) * .061 + .37 );
  vec3 tc = vec3( .5 );
  #ifdef USE_MAP
    vec4 t0 = texture2D( map, vMapUv );
    #ifdef TK_LITE
      vec4 t1 = t0;
    #else
      vec4 t1 = texture2D( map, mat2( .8, .6, - .6, .8 ) * vMapUv * .27 );
    #endif
    tc = mix( t0.rgb, t1.rgb, .28 + .34 * n1.b ); diffuseColor.rgb *= tc;
  #endif
  diffuseColor.rgb *= .70 + .62 * mix( n0.b, n1.b, .4 ); tRg = .95;
  #ifdef TH_SNOW
    float sl = dot( tc, vec3( .333 ) ); vec4 n2 = texture2D( uN, vec2( X * .16 + n0.r, S * .31 ) ); tCov = 1.; diffuseColor.rgb = vec3( .80, .87, .97 ) * ( .74 + .20 * n1.b + .22 * smoothstep( .1, .5, sl ) ); tG = ( n1.rg - .5 ) * 1.1 + ( n2.rg - .5 ) * .75 * nr;
    float sp = texture2D( uK, vec2( X, S ) * 2.9 ).b; tGl = step( .985, fract( sp + dot( normalize( vViewPosition ), vec3( 3.1, 5.7, 4.3 ) ) ) ) * ( 1. - smoothstep( 5., 26., fd ) ); tRg = .92;
    diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .62, .78, .9 ), smoothstep( 1.12, 1.0, lk ) );
  #endif
  #ifdef TH_DESERT
    float rp = sin( ( X * .9 + S * .35 ) * 5.2 + n1.b * 9. ); tG = ( n1.rg - .5 ) * .9 + vec2( .9, .35 ) * cos( ( X * .9 + S * .35 ) * 5.2 + n1.b * 9. ) * .16 * nr; diffuseColor.rgb *= 1. + rp * .05 * nr; tCov = .35; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .64, .43, .235 ) * ( .72 + .5 * n1.b ), .62 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .10, .15, .05 ) * ( .7 + n1.b ), smoothstep( 1.5, 1.08, lk ) * smoothstep( .3, .6, n1.b + .15 ) );
  #endif
  #ifdef TH_VILLAGE
    diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.28, 1.12, .62 ), smoothstep( .45, .8, n0.a ) * .7 ); tG = ( n1.rg - .5 ) * .5;
  #endif
  #ifdef TH_FOREST
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .085, .115, .03 ) * ( .6 + n1.b ), smoothstep( .52, .72, n0.a ) * .75 ); tG = ( n1.rg - .5 ) * .6;
  #endif
  #ifdef TH_CITY
    { float sw = smoothstep( 13.5, 13.4, abs( X ) ), row = floor( S / .8 ); vec2 pq = vec2( X / 1.2 + .5 * mod( row, 2. ), S / .8 ), pc = floor( pq ), pf = .5 - abs( fract( pq ) - .5 ), fwp = fwidth( pq ) + .012; float jn = min( smoothstep( .0, fwp.x + .012, pf.x ), smoothstep( .0, fwp.y + .018, pf.y ) ), ph = fract( sin( dot( pc, vec2( 12.99, 78.23 ) ) ) * 437.58 ); jn = mix( .8, jn, nr );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .235, .225, .22 ) * ( .72 + .34 * mix( .5, ph, nr ) + .3 * ( n1.b - .5 ) ) * mix( .45, 1., jn ), sw ); tRg = mix( .7, .5 + .2 * ph, sw ); tFlat = sw; } // döşeme taşlı kaldırım
  #endif
  #ifndef TH_SNOW
    diffuseColor.rgb *= mix( 1., .45, smoothstep( 1.16, 1.0, lk ) ); tRg = mix( tRg, .35, smoothstep( 1.12, 1.0, lk ) );
  #endif
  diffuseColor.rgb *= 1. - .42 * smoothstep( 7.4, 6.3, abs( X ) );`;
const LAKE_MAP = `
  float X = vWP.x, S = - vWP.z, fd = length( vViewPosition ), nr = 1. - smoothstep( 20., 110., fd ), lk = lakeR( X, S ); vec4 n0 = texture2D( uN, vec2( X, S ) * .021 );
  #ifdef TH_SNOW
    vec4 n1 = texture2D( uN, vec2( X, S ) * .13 ); float c1 = texture2D( uK, vec2( X, S ) * .043 + n0.rg * .03 ).r, c2 = texture2D( uK, vec2( X, S ) * .15 + n0.rg * .05 ).r, ln = max( smoothstep( .035, .0, c1 ), smoothstep( .05, .0, c2 ) * .5 );
    tCov = smoothstep( .60, .78, n0.a + ( n1.b - .5 ) * .3 + smoothstep( .86, 1., lk ) * .5 ); diffuseColor.rgb = mix( mix( vec3( .03, .09, .125 ), vec3( .12, .25, .31 ), n1.b * n0.b * 1.6 ) + ln * vec3( .30, .38, .42 ), vec3( .80, .87, .97 ) * ( .8 + .2 * n1.b ), tCov );
    tRg = mix( .05 + ln * .3, .93, tCov ); tG = ( n1.rg - .5 ) * mix( .025, .6, tCov ); tWet = 1. - tCov; tH = tCov * .05;
  #else
    vec2 w1 = texture2D( uN, vec2( X, S ) * .11 + vec2( uTime * .013, uTime * .021 ) ).rg - .5, w2 = texture2D( uN, vec2( X, S ) * .27 - vec2( uTime * .025, uTime * .012 ) ).rg - .5; tG = ( w1 + w2 * .6 ) * mix( .05, .16, nr ); tWet = 1.; tRg = .06;
    diffuseColor.rgb = mix( vec3( .012, .045, .05 ), vec3( .05, .09, .06 ), smoothstep( .7, 1., lk ) );
  #endif
  diffuseColor.a = smoothstep( 1.0, .965, lk );`;

// malzemeye ekle. kind: road | ground | lake | leaf
export function patch(m, kind, theme, q) {
  noiseTextures(); GU.uN.value = NT; GU.uK.value = KT; const T = 'TH_' + theme.toUpperCase(), own = kind !== 'leaf';
  m.defines = { ...(m.defines || {}) }; if (own) m.defines[T] = 1; else m.defines.TK_LEAF = 1; const lamp = own && kind !== 'lake' && (theme === 'city' || theme === 'snow') && !q.lite; if (lamp) m.defines.TK_LAMP = 1; if (own && q.fx) m.defines.TK_FINE = 1; if (kind === 'ground') m.defines.TK_LAKEV = 1; if (q.lite) m.defines.TK_LITE = 1;
  m.customProgramCacheKey = () => 'tk-' + kind + '-' + theme + (q.fx ? 2 : q.lite ? 0 : 1);
  m.onBeforeCompile = (s) => {
    let f = s.fragmentShader;
    if (!own) { // ağaç gölgesi kapalı kalitede yaprak altları ve gövde ucuz yoldan koyulaşır
      f = f.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + (q.fx ? SSS : SSS.replace('bk * 1.5', 'bk * .7').replace('bk * .8', 'bk * .4')));
      if (!q.propShadows) f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { float ny = ( vec4( normal, 0. ) * viewMatrix ).y, k = mix( .32, 1., smoothstep( -.35, .55, ny ) ); reflectedLight.directDiffuse *= k; reflectedLight.directSpecular *= k; reflectedLight.indirectDiffuse *= mix( .7, 1., k ); }');
      s.fragmentShader = f; return; }
    Object.assign(s.uniforms, GU); const lv = kind === 'ground';
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;' + (lv ? '\nvarying float vLk; uniform vec4 uLk[ 2 ];\n' + LAKE_FN : '')).replace('#include <project_vertex>', '#include <project_vertex>\nvWP = ( modelMatrix * vec4( transformed, 1. ) ).xyz;' + (lv ? ' vLk = lakeR( vWP.x, - vWP.z );' : ''));
    if (theme === 'city') f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometryPosition, directLight );', 'getPointLightInfo( pointLight, geometryPosition, directLight ); directLight.color *= .1;')); // arabayı aydınlatan dolgu ışığı ıslak yolda beyaz top gibi parlamasın
    f = f.replace('#include <common>', '#include <common>\n' + PARS + 'float tRg = 1., tFlat = 0.;')
      .replace('#include <map_fragment>', kind === 'road' ? ROAD_MAP : kind === 'ground' ? GROUND_MAP : LAKE_MAP)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( tRg, .04, 1. );\n#ifdef USE_ROUGHNESSMAP\n roughnessFactor = clamp( tRg + ( texture2D( roughnessMap, vRoughnessMapUv ).g - .7 ) * .4 * ( 1. - tFlat ) * step( .12, tRg ), .04, 1. );\n#endif')
      .replace('#include <normal_fragment_maps>', `vec3 nF = normal;\n#include <normal_fragment_maps>\n normal = normalize( mix( normal, nF, clamp( tFlat + tWet * ${kind === 'lake' ? '0.' : '.6'} + tCov * .55, 0., 1. ) ) + ( viewMatrix * vec4( - tG.x, 0., tG.y, 0. ) ).xyz );${q.lite ? '' : `\n if ( nr > .01 ) normal = tkBump( normal, tH, nr );`}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (theme === 'city' && kind === 'road' ? ' reflectedLight.directSpecular *= 0.; reflectedLight.indirectSpecular = min( reflectedLight.indirectSpecular, vec3( .07, .08, .11 ) );\n' : '') /* gökyüzü yansımasındaki ay ıslak yolda beyaz top gibi parlamasın; sokak lambasının uzun yansıması kalır */ + (q.lite ? '' : LIGHTS) + (q.fx && (kind === 'lake' || theme === 'city' && kind === 'road') ? REFL('tWet', kind === 'lake' ? (theme === 'snow' ? '1.2' : '.4') : 'mix( 3.2, .5, tFlat )') : ''))
      .replace('#include <opaque_fragment>', (theme === 'snow' && kind === 'ground' ? '#if NUM_DIR_LIGHTS > 0\n outgoingLight += directionalLights[ 0 ].color * tGl * 1.6 * saturate( dot( reflectedLight.directDiffuse, vec3( 1.2 ) ) );\n#endif\n' : '') + '#include <opaque_fragment>');
    if (theme === 'snow' && lv) f = f.replace('#include <fog_fragment>', `#include <fog_fragment>
 { float uz = smoothstep( 80., 240., length( vWP - cameraPosition ) ) * smoothstep( 5., 30., vWP.y ); if ( uz > .01 ) { // uzak dağlar: güneşli kar, gölgeli yamaç ve kaya damarı (düz karton gibi durmasın)
  float n = texture2D( uN, vec2( vWP.x + vWP.z, vWP.y * 1.7 ) * .011 ).b * .62 + texture2D( uN, vec2( vWP.x - vWP.z, vWP.y * 2.2 ) * .037 ).b * .38, l = .3;
  #if NUM_DIR_LIGHTS > 0
   l = dot( normal, directionalLights[ 0 ].direction );
  #endif
  gl_FragColor.rgb *= mix( vec3( 1. ), mix( vec3( .60, .67, .84 ), vec3( 1.12, 1.07, 1.02 ), smoothstep( -.2, .5, l ) ) * mix( 1., .76, smoothstep( .4, .68, n ) ), uz * .85 ); } }`);
    if (!q.lite && (theme === 'snow' || theme === 'desert')) f = f.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + SSS);
    s.fragmentShader = f;
  };
  m.needsUpdate = true; return m;
}

// ---------- 5) HDR gökyüzü: görünen renk + parlaklık haritası ----------
const EQ = `uniform sampler2D tS, tL; vec3 tkSky( vec2 u ) { return texture2D( tS, u ).rgb * exp2( texture2D( tL, u ).r * 6. ); }`;
export function skyEnv(renderer, sky, gain) { // yansıma/dolaylı ışık haritası
  const rt = new THREE.WebGLRenderTarget(512, 256, { type: THREE.HalfFloatType, depthBuffer: false }), m = new THREE.ShaderMaterial({ uniforms: { tS: U(sky), tL: U(gain) }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: 'varying vec2 vUv; ' + EQ + ' void main(){ gl_FragColor = vec4( min( tkSky( vUv ), vec3( 40. ) ), 1. ); }', depthTest: false, depthWrite: false, toneMapped: false });
  const g = new THREE.PlaneGeometry(2, 2), q = new THREE.Mesh(g, m), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(q, cam); renderer.setRenderTarget(old);
  rt.texture.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(rt.texture); pm.dispose(); rt.dispose(); m.dispose(); g.dispose(); return env;
}
export function skyDome(sky, gain, rot, sun, fog) {
  const m = new THREE.ShaderMaterial({ uniforms: { tS: U(sky), tL: U(gain), rot: U(rot), sd: U(sun.dir), sc: U(sun.col), fc: U(fog.color) }, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ); gl_Position = p.xyww; gl_Position.z *= .999999; }',
    fragmentShader: `varying vec3 vD; uniform float rot; uniform vec3 sd, sc, fc; ${EQ} ${SCATTER}
      void main(){ vec3 d = normalize( vD ); float a = atan( d.z, d.x ) + rot; vec2 u = vec2( fract( a * .15915494 + .5 ), asin( clamp( d.y, - 1., 1. ) ) * .31830989 + .5 ); vec3 c = tkSky( u ); float h = max( d.y, 0. );
        c = mix( c, tkFog( fc, sc, dot( d, sd ) ), exp( - h * 13. ) * .9 ); c += sc * pow( max( dot( d, sd ), 0. ), 900. ) * .9; gl_FragColor = vec4( min( c, vec3( 30. ) ), 1. );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), m); o.frustumCulled = false; o.renderOrder = 1; return o;
}

// ---------- 4) temas kararması: ağaç/ev dibinde yumuşak koyuluk + (gölgesiz kalitede) güneş yönünde uzayan ağaç gölgesi ----------
function decalTex(tree) {
  const c = document.createElement('canvas'); c.width = 64; c.height = tree ? 128 : 64; const x = c.getContext('2d');
  if (!tree) { const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(.35, 'rgba(0,0,0,.55)'); g.addColorStop(.7, 'rgba(0,0,0,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  else { x.filter = 'blur(3px)'; x.fillStyle = 'rgba(0,0,0,.85)'; x.fillRect(29, 88, 6, 40); for (const [y, r] of [[78, 21], [56, 19], [34, 14], [18, 8]]) { x.beginPath(); x.ellipse(32, y, r, 15, 0, 0, 7); x.fill(); } }
  const t = new THREE.CanvasTexture(c); return t;
}
export class Contacts {
  constructor(scene, sunDir, fake) {
    const mk = (tex, op, n) => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: tex, color: 0x05070c, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), n); im.frustumCulled = false; im.count = 0; im.renderOrder = 2; scene.add(im); return im; };
    this.a = mk(decalTex(false), 0.62, 520); this.b = fake ? mk(decalTex(true), 0.42, 160) : null; this.yaw = Math.atan2(sunDir.x, sunDir.z); this.len = Math.min(2.4, Math.sqrt(1 - sunDir.y * sunDir.y) / Math.max(sunDir.y, 0.2)); this.dx = -sunDir.x / Math.hypot(sunDir.x, sunDir.z); this.dz = -sunDir.z / Math.hypot(sunDir.x, sunDir.z);
  }
  begin() { this.n = 0; this.k = 0; }
  add(x, y, z, r, h, nx, nz, tree) {
    if (this.n < 520) { _n.set(-nx, 1, -nz).normalize(); _q.setFromUnitVectors(_up, _n); _p.set(x, y + 0.07, z); _s.set(r * 2, 1, r * 2); this.a.setMatrixAt(this.n++, _m.compose(_p, _q, _s)); }
    if (this.b && tree && Math.abs(x) < 24 && this.k < 160) { const L = h * this.len; _q.setFromAxisAngle(_up, this.yaw); _p.set(x + this.dx * L / 2, Math.max(0, y) + 0.035, z + this.dz * L / 2); _s.set(r * 2.2, 1, L); this.b.setMatrixAt(this.k++, _m.compose(_p, _q, _s)); }
  }
  end() { this.a.count = this.n; this.a.instanceMatrix.needsUpdate = true; if (this.b) { this.b.count = this.k; this.b.instanceMatrix.needsUpdate = true; } }
  dispose() { for (const o of [this.a, this.b]) if (o) { o.geometry.dispose(); o.material.map.dispose(); o.material.dispose(); o.dispose(); } }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new V3(), _s = new V3(), _n = new V3(), _up = new V3(0, 1, 0);

// ---------- 9) parçacıklar: tekerlek savurması + havada uçuşan kar/yaprak/toz ----------
export const SPRAY = {
  village: { col: [.50, .42, .30], rate: .16, size: .5, a: .16, up: 1.1, air: { n: 90, col: [1, .95, .7], size: .035, v: [.5, -.05, .3], a: .7 } },
  forest: { col: [.40, .31, .20], rate: .3, size: .55, a: .2, up: 1.2, air: { n: 150, col: [.62, .27, .06], size: .13, v: [.9, -.8, .5], a: .95, leaf: 1 } },
  desert: { col: [.70, .50, .31], rate: 1, size: .95, a: .30, up: 1.6, air: { n: 160, col: [.9, .7, .45], size: .04, v: [3.4, -.1, 1], a: .6 } },
  snow: { col: [.86, .92, 1], rate: 1.35, size: .72, a: .36, up: 1.5, air: { n: 700, col: [.95, .97, 1], size: .07, v: [1.2, -1.7, .6], a: .9 } },
  city: { col: [.42, .47, .56], rate: .9, size: .55, a: .16, up: 1.5, air: null },
};
export class Spray {
  constructor(scene, theme, q, sunDir, sunCol) {
    const D = this.D = SPRAY[theme], k = q.lite ? .35 : q.fx ? 1 : .6, n = this.n = Math.round(300 * k); this.k = k; this.scene = scene; this.i = 0; this.acc = 0; this.P = Array.from({ length: n }, () => ({ l: 0 })); this.sunDir = sunDir;
    const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 3); this.dat = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('dat', new THREE.BufferAttribute(this.dat, 3));
    noiseTextures(); const lit = new V3(...D.col), day = theme === 'city' ? .22 : .55;
    this.mat = new THREE.ShaderMaterial({ uniforms: { uN: U(NT), sc: U(500), col: U(lit), sun: U(new V3(sunCol.r, sunCol.g, sunCol.b)), amb: U(day), ph: U(0), hd: U(0) }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec3 dat; uniform float sc; varying vec3 vK; void main(){ vK = dat; vec4 p = modelViewMatrix * vec4( position, 1. ); vK.y *= smoothstep( 1.5, 6.5, - p.z ); gl_PointSize = min( dat.x * sc / max( - p.z, .4 ), 420. ); gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform sampler2D uN; uniform vec3 col, sun; uniform float amb, ph, hd; varying vec3 vK; void main(){ vec2 q = gl_PointCoord - .5; float r = length( q ) * 2.; float n = texture2D( uN, gl_PointCoord * .55 + vK.z ).b; float a = smoothstep( 1., .15, r + ( n - .5 ) * .9 ) * vK.y; if ( a < .004 ) discard; vec3 c = col * ( amb + sun * ( .16 + ph * ( .25 + .75 * smoothstep( .2, 1., r ) ) ) + hd ); gl_FragColor = vec4( c, a );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.o = new THREE.Points(g, this.mat); this.o.frustumCulled = false; this.o.renderOrder = 6; scene.add(this.o);
    if (D.air) { const A = D.air, m = Math.round(A.n * k), ag = new THREE.BufferGeometry(), r = rng(7), s = new Float32Array(m * 3); for (let i = 0; i < m * 3; i++) s[i] = r(); ag.setAttribute('position', new THREE.BufferAttribute(s, 3));
      this.am = new THREE.ShaderMaterial({ uniforms: { t: U(0), cam: U(new V3()), sc: U(500), col: U(new V3(...A.col)), v: U(new V3(...A.v)), sz: U(A.size), al: U(A.a), sun: this.mat.uniforms.sun, ph: this.mat.uniforms.ph, amb: U(day + .15) }, transparent: true, depthWrite: false, defines: A.leaf ? { LEAF: 1 } : {},
        vertexShader: 'uniform float t, sc, sz; uniform vec3 cam, v; varying float vA, vR; void main(){ vec3 B = vec3( 44., 15., 60. ), w = position * B + v * t * ( .7 + position.x * .6 ); w.x += sin( t * 1.3 + position.y * 40. ) * .5; vec3 c = cam + vec3( 0., 3.5, -24. ); vec3 p = mod( w - c, B ) - B * .5 + c; vec4 q = viewMatrix * vec4( p, 1. ); vA = smoothstep( 54., 30., - q.z ) * smoothstep( .5, 2.5, - q.z ) * step( 0., p.y ); vR = t * ( 2. + position.z * 3. ) + position.x * 6.; gl_PointSize = clamp( sz * ( .6 + position.z ) * sc / max( - q.z, .5 ), 1.2, 60. ); gl_Position = projectionMatrix * q; }',
        fragmentShader: `uniform vec3 col, sun; uniform float al, ph, amb; varying float vA, vR; void main(){ vec2 q = gl_PointCoord - .5;
          #ifdef LEAF
            q = mat2( cos( vR ), sin( vR ), - sin( vR ), cos( vR ) ) * q; q.y /= .25 + .75 * abs( sin( vR * 1.7 ) ); float a = step( abs( q.y ), .23 * ( 1. - 4. * q.x * q.x ) );
          #else
            float a = smoothstep( .5, .1, length( q ) );
          #endif
          a *= al * vA; if ( a < .01 ) discard; gl_FragColor = vec4( col * ( amb + sun * ( .22 + ph * .5 ) ), a );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
      this.air = new THREE.Points(ag, this.am); this.air.frustumCulled = false; this.air.renderOrder = 5; scene.add(this.air); }
  }
  emit(x, y, z, vx, vy, vz, s, l, a) { const p = this.P[this.i = (this.i + 1) % this.n]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = s; p.l = p.L = l; p.a = a; p.k = Math.random(); }
  wheels(x, z, hl, speed, dt, amt = 1, side = 0) { // arka tekerleklerden savrulma
    const D = this.D; this.acc += D.rate * amt * this.k * dt * Math.min(1.6, speed / 24) * 62; let n = Math.min(8, Math.floor(this.acc)); this.acc -= Math.floor(this.acc);
    while (n-- > 0) { const s = Math.random() < .5 ? -1 : 1, r = Math.random; this.emit(x + s * (.7 + (r() - .5) * .25), .12 + r() * .12, z + hl * .62 + r() * .5, s * (.4 + r() * 1.5) + side * 2, D.up * (.4 + r()), -speed * (.30 + r() * .28), D.size * (.35 + r() * .5), .45 + r() * .6, D.a * (.5 + r() * .7)); }
  }
  burst(x, y, z, speed, n, pow = 1) { const D = this.D; for (let i = 0; i < n * this.k; i++) { const a = Math.random() * 6.28, v = (2 + Math.random() * 5) * pow; this.emit(x + Math.cos(a) * .8, y + .15, z + Math.sin(a) * 1.5, Math.cos(a) * v, (1 + Math.random() * 3) * pow, Math.sin(a) * v - speed * .6, D.size * (.6 + Math.random() * .8), .6 + Math.random() * .6, D.a * 1.2 * Math.min(1, D.rate + .4)); } }
  update(dt, cam, h, time) {
    const P = this.P, q = this.pos, d = this.dat; let live = 0;
    for (let i = 0; i < P.length; i++) { const p = P[i]; if (p.l <= 0) { if (d[i * 3 + 1] !== 0) { d[i * 3 + 1] = 0; d[i * 3] = 0; } continue; } live++; p.l -= dt; const dr = Math.exp(-2.6 * dt); p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - 1.1 * dt; p.x += p.vx * dt; p.y = Math.max(.05, p.y + p.vy * dt); p.z += p.vz * dt; const t = 1 - Math.max(0, p.l) / p.L; q[i * 3] = p.x; q[i * 3 + 1] = p.y; q[i * 3 + 2] = p.z; d[i * 3] = p.s * (1 + t * 2.6); d[i * 3 + 1] = p.a * Math.min(1, t * 6) * (1 - t) * (1 - t * .4); d[i * 3 + 2] = p.k; }
    this.o.visible = live > 0; this.g.attributes.position.needsUpdate = true; this.g.attributes.dat.needsUpdate = true;
    const sc = h / (2 * Math.tan(cam.fov * Math.PI / 360)); this.mat.uniforms.sc.value = sc; cam.getWorldDirection(_p); this.mat.uniforms.ph.value = Math.pow(Math.max(0, _p.dot(this.sunDir)), 3);
    if (this.am) { const u = this.am.uniforms; u.t.value = time; u.sc.value = sc; u.cam.value.copy(cam.position); }
  }
  dispose() { this.g.dispose(); this.mat.dispose(); if (this.air) { this.air.geometry.dispose(); this.am.dispose(); } }
}

// ---------- 10) hacimsel ışık: far ve sokak lambası hüzmeleri ----------
const BEAM = (inst) => ({ uniforms: { uN: GU.uN, uTime: GU.uTime, col: U(new V3(1, .9, .7)), I: U(1), pw: U(2.2), yn: U(0) }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
  vertexShader: `varying vec3 vN2, vP2, vW2, vA2; varying float vT; void main(){ vT = uv.y; mat4 M = modelMatrix${inst ? ' * instanceMatrix' : ''}; vec4 w = M * vec4( position, 1. ); vW2 = w.xyz; vec4 p = viewMatrix * w; vP2 = - p.xyz; vN2 = mat3( viewMatrix ) * mat3( M ) * normal; vA2 = mat3( viewMatrix ) * mat3( M ) * vec3( 0., 0., - 1. ); gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform sampler2D uN; uniform float uTime, I, pw, yn; uniform vec3 col; varying vec3 vN2, vP2, vW2, vA2; varying float vT; void main(){ float e = pow( abs( dot( normalize( vN2 ), normalize( vP2 ) ) ), pw ); float n = texture2D( uN, vW2.xz * .11 + vec2( uTime * .05, vW2.y * .17 - uTime * .03 ) ).b; float a = e * vT * vT * ( .45 + .8 * n ) * smoothstep( .6, 3.5, length( vP2 ) ); a *= mix( 1., .16 + .84 * smoothstep( .35, .95, abs( dot( normalize( vA2 ), normalize( vP2 ) ) ) ), yn ); gl_FragColor = vec4( col * I * a, 1. );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
export function headBeams(car, I) { // arabaya bağlı iki far hüzmesi
  const L = 11, g = new THREE.CylinderGeometry(.09, 1.55, L, 20, 1, true); g.translate(0, -L / 2, 0); g.rotateX(Math.PI / 2 - .035); g.scale(1, .62, 1); const p = BEAM(false); p.uniforms.I.value = I; p.uniforms.yn.value = 1; const m = new THREE.ShaderMaterial(p), o = new THREE.Group();
  for (const s of [-1, 1]) { const b = new THREE.Mesh(g, m); b.position.set(s * car.userData.halfW * .62, .68, -car.userData.halfL * .96); b.rotation.y = -s * .02; b.renderOrder = 7; b.frustumCulled = false; o.add(b); } o.userData.mat = m; o.userData.geo = g; car.add(o); return o;
}
export function lampCones(scene, I) { const g = new THREE.CylinderGeometry(.16, 2.9, 6.6, 18, 1, true); g.translate(0, -3.3, 0); const p = BEAM(true); p.uniforms.I.value = I; p.uniforms.col.value.set(1, .74, .42); p.uniforms.pw.value = 1.8; const im = new THREE.InstancedMesh(g, new THREE.ShaderMaterial(p), 40); im.count = 0; im.frustumCulled = false; im.renderOrder = 7; scene.add(im); return im; }

// ---------- 7) düzlem yansıması: sahne su/yol düzleminin altından bir kez daha, küçük boyda çizilir ----------
export class Planar {
  constructor(w, h) { this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cam = new THREE.PerspectiveCamera(); this.pl = new THREE.Plane(); this.cp = new V4(); this.qq = new V4(); }
  render(R, scene, camera, y, hide, near) {
    const c = this.cam; camera.updateMatrixWorld(); const cw = _p.setFromMatrixPosition(camera.matrixWorld); if (cw.y <= y) return false;
    // aynalanmış kamera
    const look = _s.set(0, 0, -1).applyMatrix4(_m.extractRotation(camera.matrixWorld)).add(cw); c.position.set(cw.x, 2 * y - cw.y, cw.z); c.up.set(0, 1, 0).applyMatrix4(_m); c.up.y *= -1; c.lookAt(look.x, 2 * y - look.y, look.z); c.near = camera.near; c.far = Math.min(camera.far, near); c.updateMatrixWorld(); c.projectionMatrix.copy(camera.projectionMatrix);
    const M = GU.uRefM.value; M.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // düzlemin altını kes (eğik yakın düzlem)
    this.pl.setFromNormalAndCoplanarPoint(_n.set(0, 1, 0), _s.set(0, y - .02, 0)).applyMatrix4(c.matrixWorldInverse); const p = c.projectionMatrix, e = p.elements, k = this.cp.set(this.pl.normal.x, this.pl.normal.y, this.pl.normal.z, this.pl.constant), q = this.qq; q.x = (Math.sign(k.x) + e[8]) / e[0]; q.y = (Math.sign(k.y) + e[9]) / e[5]; q.z = -1; q.w = (1 + e[10]) / e[14]; k.multiplyScalar(2 / k.dot(q)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1; e[14] = k.w; c.projectionMatrixInverse.copy(p).invert();
    const vis = hide.map(o => o.visible); for (const o of hide) o.visible = false; const au = R.shadowMap.autoUpdate, old = R.getRenderTarget(), on = GU.uRefOn.value; R.shadowMap.autoUpdate = false; GU.uRefOn.value = 0; R.setRenderTarget(this.rt); R.clear(); R.render(scene, c); R.setRenderTarget(old); R.shadowMap.autoUpdate = au; GU.uRefOn.value = on; hide.forEach((o, i) => { o.visible = vis[i]; }); GU.uRef.value = this.rt.texture; return true;
  }
  dispose() { this.rt.dispose(); }
}
