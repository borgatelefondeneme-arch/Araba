// Son işleme (yalnızca Ultra kalite): 4) ekran-uzayı kararma  10) güneş huzmesi  11) hareket bulanıklığı  12) renk + parlama. Tek tam ekran geçişi.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { GRADE_GLSL } from './gfx.js';

const V2 = THREE.Vector2, V3 = THREE.Vector3, V4 = THREE.Vector4, NB = 8, U = (v) => ({ value: v });
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
const HASH = 'float ign( vec2 p ){ return fract( 52.9829189 * fract( dot( p, vec2( .06711056, .00583715 ) ) ) ); }';
const mat = (uniforms, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...o });

export class Post {
  constructor(renderer) {
    this.r = renderer; this.has = false; this.level = 2; this.dt = 1 / 60; this.frame = 0; this.q = new FullScreenQuad();
    // piksel hızı + araç kimliği + uzaklık (1. çıktı) ve kararma (2. çıktı), yarım boy
    this.mA = mat({ tD: U(null), iP: U(new THREE.Matrix4()), cR: U(new THREE.Matrix3()), pVP: U(new THREE.Matrix4()), dC: U(new V3()), bc: U(Array.from({ length: NB }, () => new V3())), bh: U(Array.from({ length: NB }, () => new V3())), bv: U(Array.from({ length: NB }, () => new V3())), nb: U(0), sh: U(0), px: U(new V2()), pj: U(1), asp: U(1), ao: U(1), fr: U(0) }, `
      precision highp float; precision highp int; layout( location = 0 ) out vec4 o0; layout( location = 1 ) out vec4 o1; in vec2 vUv;
      uniform highp sampler2D tD; uniform mat4 iP, pVP; uniform mat3 cR; uniform vec3 dC, bc[ ${NB} ], bh[ ${NB} ], bv[ ${NB} ]; uniform int nb; uniform float sh, pj, asp, ao, fr; uniform vec2 px; ${HASH}
      vec3 P( vec2 u ){ vec4 v = iP * vec4( u * 2. - 1., texture( tD, u ).r * 2. - 1., 1. ); return v.xyz / v.w; }
      void main(){ float d = texture( tD, vUv ).r; vec3 p = P( vUv ), w = cR * p, q = w; float id = 0., z = - p.z;
        for( int i = 0; i < nb; i ++ ){ vec3 k = abs( w - bc[ i ] ); if( all( lessThan( k, bh[ i ] ) ) ){ q -= bv[ i ]; id = float( i + 1 ); break; } }
        vec4 c = pVP * vec4( q + dC, 1. ); vec2 v = c.w > 0. ? ( vUv - ( c.xy / c.w * .5 + .5 ) ) * sh : vec2( 0. ); float L = length( v * vec2( asp, 1. ) ); if( L > .055 ) v *= .055 / L;
        float a = 1.;
        if( ao > 0. && z < 90. && d < .99999 ){
          vec3 l = P( vUv - vec2( px.x, 0. ) ), r = P( vUv + vec2( px.x, 0. ) ), b = P( vUv - vec2( 0., px.y ) ), t = P( vUv + vec2( 0., px.y ) );
          vec3 dx = abs( l.z - p.z ) < abs( r.z - p.z ) ? p - l : r - p, dy = abs( b.z - p.z ) < abs( t.z - p.z ) ? p - b : t - p, N = normalize( cross( dx, dy ) );
          float R = 1.25, rr = min( R * pj / z, .16 ), n = ign( gl_FragCoord.xy ), o = 0.;
          for( int i = 0; i < 10; i ++ ){ float g = ( float( i ) + n ) * 2.39996, s = rr * sqrt( ( float( i ) + .6 ) / 10. ); vec3 e = P( vUv + vec2( cos( g ) / asp, sin( g ) ) * s ) - p; float ee = dot( e, e ), f = max( R * R - ee, 0. ); o += f * f * f * max( ( dot( e, N ) - .02 - z * .0022 ) / ( ee + .012 ), 0. ); }
          a = clamp( 1. - o * ao * .62 / ( R * R * R * R * R * R ), 0., 1. ); a = mix( a, 1., smoothstep( 45., 90., z ) ); }
        o0 = vec4( v, id, min( z, 60000. ) ); o1 = vec4( a, 0., 0., 1. ); }`, { glslVersion: THREE.GLSL3, vertexShader: 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0., 1. ); }' });
    this.mD = mat({ t: U(null), px: U(new V2()), th: U(1), first: U(1) }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float th, first;
      vec3 g( vec2 o ){ vec3 c = texture2D( t, vUv + o * px ).rgb; if( first > .5 ){ if( any( isnan( c ) ) || any( isinf( c ) ) ) c = vec3( 0. ); c = min( c, vec3( 24. ) ); float l = max( c.r, max( c.g, c.b ) ), s = max( l - th, 0. ); c *= s * s / ( s + .35 ) / max( l, 1e-4 ); c /= 1. + max( c.r, max( c.g, c.b ) ) * .12; } return c; }
      void main(){ vec3 c = g( vec2( 0. ) ) * .2 + ( g( vec2( -1., -1. ) ) + g( vec2( 1., -1. ) ) + g( vec2( -1., 1. ) ) + g( vec2( 1., 1. ) ) ) * .2; gl_FragColor = vec4( c, 1. ); }`);
    this.mU = mat({ t: U(null), px: U(new V2()), k: U(1) }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float k; vec3 g( float x, float y ){ return texture2D( t, vUv + vec2( x, y ) * px ).rgb; }
      void main(){ gl_FragColor = vec4( ( g( 0., 0. ) * 4. + ( g( -1., 0. ) + g( 1., 0. ) + g( 0., -1. ) + g( 0., 1. ) ) * 2. + g( -1., -1. ) + g( 1., -1. ) + g( -1., 1. ) + g( 1., 1. ) ) / 16. * k, 1. ); }`, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
    this.mS = mat({ t: U(null), tV: U(null), s: U(new V2()), asp: U(1) }, `varying vec2 vUv; uniform sampler2D t, tV; uniform vec2 s; uniform float asp; ${HASH}
      void main(){ vec2 d = ( s - vUv ); float n = ign( gl_FragCoord.xy ); vec3 a = vec3( 0. ); float w = 1.; for( int i = 0; i < 20; i ++ ){ vec2 u = vUv + d * ( float( i ) + n ) / 20. * .92; float sk = step( 5000., texture2D( tV, u ).a ); vec2 q = ( u - s ) * vec2( asp, 1. ); a += min( texture2D( t, u ).rgb, vec3( 6. ) ) * sk * exp( - dot( q, q ) * 7. ) * w; w *= .955; } gl_FragColor = vec4( a / 13., 1. ); }`);
    this.mF = mat({ t: U(null), tV: U(null), tA: U(null), tB: U(null), tS: U(null), px: U(new V2()), asp: U(1), ex: U(1), look: U(0), bl: U(.2), sf: U(0), vig: U(.25), fr: U(0) }, `varying vec2 vUv; uniform sampler2D t, tV, tA, tB, tS; uniform vec2 px; uniform float asp, ex, look, bl, sf, vig, fr; ${HASH} ${GRADE_GLSL}
      void main(){ vec4 V = texture2D( tV, vUv ); vec3 c = texture2D( t, vUv ).rgb; float n = ign( gl_FragCoord.xy + fr );
        if( length( V.xy * vec2( asp, 1. ) ) > .0012 ){ vec3 s = c; float ws = 1.; for( int i = 0; i < 12; i ++ ){ vec2 u = vUv + V.xy * ( ( float( i ) + n ) / 12. - .5 ); vec4 q = texture2D( tV, u ); float w = abs( q.z - V.z ) < .4 ? ( ( q.w < V.w * .6 && V.z < .5 ) ? 0. : 1. ) : ( ( q.w > V.w && V.z < .5 ) ? 1. : 0. ); w *= step( 0., u.x ) * step( u.x, 1. ) * step( 0., u.y ) * step( u.y, 1. ); s += texture2D( t, u ).rgb * w; ws += w; } c = s / ws; }
        float ao = 0., aw = 0.; for( int i = 0; i < 4; i ++ ){ vec2 u = vUv + ( vec2( i == 0 || i == 2 ? - 1. : 1., i < 2 ? - 1. : 1. ) ) * px; float w = exp( - abs( texture2D( tV, u ).w - V.w ) * 3. / ( 1. + V.w * .08 ) ) + .001; ao += texture2D( tA, u ).r * w; aw += w; } ao /= aw;
        float lm = max( c.r, max( c.g, c.b ) ); c *= mix( vec3( ao ), vec3( 1. ), smoothstep( .9, 3., lm ) ) + ( 1. - ao ) * c * .12;
        c += texture2D( tB, vUv ).rgb * bl; if( sf > 0. ) { vec2 k = px * 2.6; c += ( texture2D( tS, vUv + k * vec2( -1., -.4 ) ).rgb + texture2D( tS, vUv + k * vec2( .4, -1. ) ).rgb + texture2D( tS, vUv + k * vec2( 1., .4 ) ).rgb + texture2D( tS, vUv + k * vec2( -.4, 1. ) ).rgb ) * .25 * sf; }
        vec2 q = ( vUv - .5 ) * vec2( min( asp, 1.5 ), 1. ); c *= ex * ( 1. - vig * smoothstep( .16, .85, dot( q, q ) * 1.7 ) ); c = tkGrade( tkNeutral( c ), look );
        c = mix( c * 12.92, 1.055 * pow( max( c, 0. ), vec3( .41666 ) ) - .055, step( .0031308, c ) ); gl_FragColor = vec4( c + ( n - .5 ) / 200., 1. ); }`);
    this.prev = { P: new THREE.Matrix4(), pos: new V3() }; this.vp = new THREE.Matrix4(); this.sunP = new V3();
  }
  setSize(w, h) { // çizim pikseli
    w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); if (w === this.w && h === this.h) return; this.free(); this.w = w; this.h = h; this.has = false;
    const o = { type: THREE.HalfFloatType, depthBuffer: false }; const px = w * h;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: px > 3.4e6 ? 2 : 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    this.rA = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { ...o, count: 2, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.rA.textures[1].minFilter = this.rA.textures[1].magFilter = THREE.LinearFilter;
    this.rS = new THREE.WebGLRenderTarget(w >> 2, h >> 2, o); this.b = []; for (let i = 1; i < 7; i++) this.b.push(new THREE.WebGLRenderTarget(Math.max(4, w >> i), Math.max(4, h >> i), o));
  }
  free() { if (!this.rt) return; this.rt.depthTexture.dispose(); this.rt.dispose(); this.rA.dispose(); this.rS.dispose(); for (const b of this.b) b.dispose(); this.rt = null; }
  pass(m, rt, clear = true) { const r = this.r; this.q.material = m; r.setRenderTarget(rt); const ac = r.autoClear; r.autoClear = clear; this.q.render(r); r.autoClear = ac; }
  // f: { look, exposure, bloom, bloomT, vig, sunDir, shafts, boxes:[{c,h,v}], shutter }
  render(scene, cam, dt, f) {
    const r = this.r, lv = this.level; cam.updateMatrixWorld(); r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam);
    const cp = _a.setFromMatrixPosition(cam.matrixWorld), rot = _m.extractRotation(cam.matrixWorld), u = this.mA.uniforms; u.tD.value = this.rt.depthTexture; u.iP.value.copy(cam.projectionMatrixInverse); u.cR.value.setFromMatrix4(rot);
    const now = this.vp.copy(cam.projectionMatrix).multiply(_m2.copy(rot).transpose()); u.pVP.value.copy(this.has ? this.prev.P : now); u.dC.value.subVectors(cp, this.has ? this.prev.pos : cp);
    const jump = u.dC.value.length() > 12; u.sh.value = this.has && !jump && lv > 0 && dt > 0 ? (f.shutter ?? 1) / 95 / dt : 0; u.px.value.set(2 / this.w, 2 / this.h); u.pj.value = cam.projectionMatrix.elements[5] * .5; u.asp.value = this.w / this.h; u.ao.value = lv > 1 ? 1 : 0;
    const B = f.boxes || []; u.nb.value = Math.min(NB, B.length); for (let i = 0; i < u.nb.value; i++) { u.bc.value[i].copy(B[i].c).sub(cp); u.bh.value[i].copy(B[i].h); u.bv.value[i].copy(B[i].v); }
    this.pass(this.mA, this.rA); this.prev.P.copy(now); this.prev.pos.copy(cp); this.has = true;
    // parlama zinciri
    const b = this.b, D = this.mD.uniforms; let src = this.rt.texture, sw = this.w, sh = this.h; D.th.value = f.bloomT ?? 1.1;
    for (let i = 0; i < b.length; i++) { D.t.value = src; D.px.value.set(1 / sw, 1 / sh); D.first.value = i ? 0 : 1; this.pass(this.mD, b[i]); src = b[i].texture; sw = b[i].width; sh = b[i].height; }
    const K = this.mU.uniforms; for (let i = b.length - 1; i > 0; i--) { K.t.value = b[i].texture; K.px.value.set(1 / b[i].width, 1 / b[i].height); K.k.value = .82; this.pass(this.mU, b[i - 1], false); }
    // güneş huzmesi
    let sf = 0; if (f.shafts && lv > 0) { const s = this.sunP.copy(f.sunDir).applyMatrix4(_m2).applyMatrix4(cam.projectionMatrix); const front = _b.copy(f.sunDir).applyMatrix4(_m2).z < -.05; if (front) { const S = this.mS.uniforms; S.s.value.set(s.x * .5 + .5, s.y * .5 + .5); const off = Math.max(Math.abs(s.x), Math.abs(s.y)); sf = f.shafts * Math.max(0, 1 - Math.max(0, off - .9) / .9); if (sf > .01) { S.t.value = this.rt.texture; S.tV.value = this.rA.textures[0]; S.asp.value = this.w / this.h; this.pass(this.mS, this.rS); } } }
    const F = this.mF.uniforms; this.frame = (this.frame + 1) % 64; F.fr.value = this.frame * 5.588238; F.t.value = this.rt.texture; F.tV.value = this.rA.textures[0]; F.tA.value = this.rA.textures[1]; F.tB.value = b[0].texture; F.tS.value = this.rS.texture; F.px.value.set(1.5 / this.w, 1.5 / this.h); F.asp.value = this.w / this.h; F.ex.value = f.exposure; F.look.value = f.look; F.bl.value = f.bloom; F.sf.value = sf; F.vig.value = f.vig ?? .22;
    this.pass(this.mF, f.target || null);
    if (f.labels !== false) { const bg = scene.background, ac = r.autoClear; scene.background = null; r.autoClear = false; r.clearDepth(); cam.layers.set(1); const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.render(scene, cam); r.shadowMap.autoUpdate = au; cam.layers.set(0); scene.background = bg; r.autoClear = ac; }
    r.setRenderTarget(null);
  }
}
const _a = new V3(), _b = new V3(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
