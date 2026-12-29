// Karakterlere sonradan giydirilenler: renk değişimi, saç, örgü, sadak, buz boynuzları.
// Renkler karakter.png'nin dördüncü sırasında durur (tools/atlas.py, EK); hücre = [sütun, satır], atlas 32×8 hücredir.
import { THREE } from './motor.js';

const E = (i) => [i, 3], KAHVE = E(0), SARI = E(1), SIYAH = E(2), BEJ = E(3), TOPRAK = E(4), PAS = E(5), KIZIL = E(6), DERI = E(7), KREM = E(8), ALTIN = E(14), KEMIK = E(9), BUZ = E(10), CUPPE = E(11), MAVI = E(12), GRI = E(15), YESIL = [2, 6], KOYU = [1, 5];
// boya: eski hücre → yeni hücre; at: yalnız şu kemiğe bağlı üçgenler silinir; kirp: hücre → şu yükseklikten aşağısı silinir (uzun saç, küpe)
const kemik = { '17,5': KEMIK, '29,5': KEMIK };
export const KIYAFET = {
  koylu: { boya: { '24,1': TOPRAK, '25,1': BEJ, '25,0': KAHVE, '26,0': SIYAH }, ek: (T) => [sac(T, KAHVE)] },
  koylu2: { boya: { '0,5': BEJ, '1,5': PAS, '1,4': SIYAH } },
  // diyarların rehberleri: Zümrüt başörtülü, Dede Martı ak sakallı, Demir Usta önlüklü ve topuzlu, Fındık yaprak şapkalı
  zumrut: { boya: { '0,5': ALTIN, '1,5': MAVI, '1,4': SIYAH }, ek: (T) => ortu(T, MAVI, ALTIN) },
  marti: { boya: { '24,1': MAVI, '25,1': KREM, '25,0': KREM, '26,0': SIYAH }, ek: (T) => [sac(T, KREM), ...sakal(T, KREM), ...sapka(T, MAVI, ALTIN)] },
  demir: { boya: { '0,5': KIZIL, '1,5': TOPRAK, '1,4': SIYAH }, ek: (T) => [...topuz(T, SIYAH), ...onluk(T)] },
  findik: { kirp: { '1,4': 1.52, '3,4': 9 }, boya: { '0,5': YESIL, '1,5': TOPRAK, '1,4': KAHVE }, ek: (T) => yaprak(T) },
  okcu: { boya: { '1,5': MAVI, '0,5': GRI } },
  ece: { boya: { '1,4': KIZIL }, ek: (T) => [...orgu(T), ...sadak(T)] },
  i_er: { boya: kemik }, i_okcu: { boya: kemik }, i_zirh: { boya: kemik },
  i_buyucu: { boya: { ...kemik, '18,6': CUPPE }, at: { '18,6': 'head', '19,6': 'head', '22,4': 'head', '23,5': 'head' }, ek: (T) => boynuz(T) },
};
const kur = (g, kemik, hucre) => ({ g, kemik, hucre });
const sac = (T, c) => kur(new T.SphereGeometry(.6, 18, 9, 0, 6.2832, 0, 1.42).scale(1, .97, .97).rotateX(-.42).translate(0, 1.67, -.03), 'head', c);
const bas = (g, c) => kur(g, 'head', c);
function ortu(T, a, b) { return [bas(new T.SphereGeometry(.64, 18, 10, 0, 6.2832, 0, 1.75).scale(1.02, 1, 1.02).rotateX(-.5).translate(0, 1.66, -.03), a), bas(new T.TorusGeometry(.585, .05, 6, 22).rotateX(Math.PI / 2 - .5).translate(0, 1.83, .1), b), bas(new T.SphereGeometry(.34, 10, 8).scale(1.1, 1.5, .5).translate(0, 1.12, -.5), a), bas(new T.OctahedronGeometry(.1).translate(0, 1.98, .56), b)]; }
function sakal(T, c) { return [bas(new T.SphereGeometry(.36, 12, 10).scale(1.05, 1.15, .6).translate(0, 1.16, .4), c), bas(new T.SphereGeometry(.17, 8, 6).scale(1, 1.5, .7).translate(0, .84, .42), c), bas(new T.SphereGeometry(.12, 8, 6).scale(1.6, .6, .7).translate(-.14, 1.38, .57), c), bas(new T.SphereGeometry(.12, 8, 6).scale(1.6, .6, .7).translate(.14, 1.38, .57), c)]; }
function sapka(T, a, b) { return [bas(new T.CylinderGeometry(.5, .6, .3, 16).rotateX(-.18).translate(0, 2.12, -.06), a), bas(new T.CylinderGeometry(.62, .62, .09, 16).rotateX(-.18).translate(0, 1.98, .02), b), bas(new T.SphereGeometry(.19, 10, 8).scale(.8, .75, 1.35).translate(.06, 2.4, -.05), KREM), bas(new T.SphereGeometry(.12, 8, 6).translate(.06, 2.56, .16), KREM), bas(new T.ConeGeometry(.045, .16, 6).rotateX(Math.PI / 2).translate(.06, 2.54, .32), ALTIN), bas(new T.BoxGeometry(.34, .05, .24).translate(.06, 2.42, -.12), GRI)]; }
function topuz(T, c) { return [bas(new T.SphereGeometry(.24, 12, 9).translate(0, 2.2, -.3), c), bas(new T.TorusGeometry(.6, .05, 6, 22).rotateX(Math.PI / 2 - .25).translate(0, 1.86, .03), DERI)]; }
function onluk(T) { const c = (g, h) => kur(g, 'chest', h); return [c(new T.BoxGeometry(.52, .62, .08).translate(0, .82, .36), DERI), c(new T.BoxGeometry(.3, .2, .05).translate(0, .72, .42), KAHVE), c(new T.CylinderGeometry(.035, .035, .62, 6).rotateZ(.5).translate(-.12, 1, -.4), KAHVE), c(new T.BoxGeometry(.3, .17, .17).rotateZ(.5).translate(-.27, 1.27, -.4), GRI), c(new T.CylinderGeometry(.035, .035, .62, 6).rotateZ(-.5).translate(.12, 1, -.42), KAHVE), c(new T.BoxGeometry(.3, .17, .17).rotateZ(-.5).translate(.27, 1.27, -.42), GRI)]; }
function yaprak(T) { const L = [bas(new T.SphereGeometry(.12, 8, 6).translate(0, 2.32, -.05), KAHVE)]; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; L.push(bas(new T.SphereGeometry(.34, 8, 5).scale(.62, .14, 1.15).translate(0, 0, .34).rotateX(.42).rotateY(a).translate(0, 2.22, -.05), i % 2 ? YESIL : KOYU)); } return L; }
function orgu(T) { const L = []; for (let i = 0; i < 6; i++) { const r = .15 - i * .012; L.push(kur(new T.SphereGeometry(r, 8, 6).scale(1.15, 1, .95).translate(.05 + Math.sin(i * 1.6) * .035, 1.36 - i * .17, -.5 - Math.sin(i * .6) * .1), i < 2 ? 'head' : 'chest', i === 5 ? KREM : KIZIL)); } return L; }
function sadak(T) { const M = new T.Matrix4().makeRotationZ(-.5).setPosition(-.12, .98, -.47), L = [kur(new T.CylinderGeometry(.15, .11, .68, 9).applyMatrix4(M), 'chest', DERI), kur(new T.TorusGeometry(.15, .03, 5, 10).rotateX(Math.PI / 2).translate(0, .33, 0).applyMatrix4(M), 'chest', SARI)]; for (const [x, z] of [[-.06, 0], [.06, .04], [0, -.07], [.02, .08]]) L.push(kur(new T.BoxGeometry(.07, .22, .07).translate(x, .48, z).applyMatrix4(M), 'chest', KREM)); return L; }
function boynuz(T) { return [[0, .52, .1, 1.1], [-.27, .4, .02, .85], [.27, .4, .02, .85], [-.4, .2, -.1, .6], [.4, .2, -.1, .6]].map(([x, y, z, s]) => kur(new T.ConeGeometry(.13 * s, .62 * s, 5).translate(0, .22, 0).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(-.25, x * 2, -x * 1.5)).setPosition(x, 1.62 + y, z)), 'head', BUZ)); }

export function giydir(g, id, bones, T = THREE) {
  const K = KIYAFET[id]; if (!K) return g; const n = g.attributes.position.count, uv0 = g.attributes.uv.array, ji0 = g.attributes.aJi.array, h = (i) => Math.floor(uv0[i * 2] / 65535 * 32) + ',' + Math.floor(uv0[i * 2 + 1] / 65535 * 8);
  const ek = (K.ek ? K.ek(T) : []), m = ek.reduce((a, p) => a + p.g.attributes.position.count, 0), N = n + m;
  const P = new Float32Array(N * 3), S = new Int8Array(N * 4), V = new Uint16Array(N * 2), J = new Uint8Array(N * 4), W = new Uint8Array(N * 4); P.set(g.attributes.position.array.subarray(0, n * 3)); S.set(g.attributes.normal.data.array.subarray(0, n * 4)); V.set(uv0.subarray(0, n * 2)); J.set(ji0.subarray(0, n * 4)); W.set(g.attributes.aJw.array.subarray(0, n * 4));
  let I = Array.from(g.index.array); if (K.at) { const sil = (i) => { const k = K.at[h(i)]; return k && bones[ji0[i * 4]] === k; }, Y = []; for (let i = 0; i < I.length; i += 3) if (!(sil(I[i]) && sil(I[i + 1]) && sil(I[i + 2]))) Y.push(I[i], I[i + 1], I[i + 2]); I = Y; }
  if (K.kirp) { const sil = (i) => P[i * 3 + 1] < (K.kirp[h(i)] ?? -9), Y = []; for (let i = 0; i < I.length; i += 3) if (!(sil(I[i]) && sil(I[i + 1]) && sil(I[i + 2]))) Y.push(I[i], I[i + 1], I[i + 2]); I = Y; }
  for (let i = 0; i < n; i++) { const c = K.boya?.[h(i)]; if (!c) continue; const v = uv0[i * 2 + 1] / 65535 * 8; V[i * 2] = (c[0] + .5) / 32 * 65535; V[i * 2 + 1] = (c[1] + Math.min(.97, Math.max(.03, v - Math.floor(v)))) / 8 * 65535; }
  let o = n; for (const p of ek) { const q = p.g.attributes, c = q.position.count, b = bones.indexOf(p.kemik); p.g.computeBoundingBox(); const y0 = p.g.boundingBox.min.y, yb = p.g.boundingBox.max.y - y0 || 1; for (let i = 0; i < c; i++) { const k = o + i; P.set([q.position.getX(i), q.position.getY(i), q.position.getZ(i)], k * 3); S.set([q.normal.getX(i) * 127, q.normal.getY(i) * 127, q.normal.getZ(i) * 127, 0], k * 4); V[k * 2] = (p.hucre[0] + .5) / 32 * 65535; V[k * 2 + 1] = (p.hucre[1] + .95 - .9 * (q.position.getY(i) - y0) / yb) / 8 * 65535; J[k * 4] = b; W[k * 4] = 255; } if (p.g.index) for (const i of p.g.index.array) I.push(o + i); else for (let i = 0; i < c; i++) I.push(o + i); o += c; }
  const nb = new T.InterleavedBuffer(S, 4); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(nb, 3, 0, true)); g.setAttribute('aGlow', new T.InterleavedBufferAttribute(nb, 1, 3, true)); g.setAttribute('uv', new T.BufferAttribute(V, 2, true)); g.setAttribute('aJi', new T.BufferAttribute(J, 4)); g.setAttribute('aJw', new T.BufferAttribute(W, 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(I), 1)); return g;
}
