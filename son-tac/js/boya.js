// Doku hücrelerini diyarın renklerine boyar: hücrenin ışık-gölgesi kalır, rengi değişir
import { THREE } from './motor.js';
import { GOR, NO } from './diyar.js';
export function boya(t, m, sut, sat) {
  if (!m || !Object.keys(m).length) return t; const I = t.image, W = I.width, H = I.height, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(I, 0, 0); const cw = W / sut, ch = H / sat;
  for (const k in m) { const [x, y] = k.split(',').map(Number), n = parseInt(m[k].slice(1), 16), R = n >> 16, G = n >> 8 & 255, B = n & 255, d = g.getImageData(x * cw, y * ch, cw, ch), a = d.data; let o = 0; for (let i = 0; i < a.length; i += 4) o += a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; o /= a.length / 4; for (let i = 0; i < a.length; i += 4) { const q = (a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) / (o || 1), w = Math.max(0, q - 1) * .35; a[i] = R * q + (255 - R) * w; a[i + 1] = G * q + (255 - G) * w; a[i + 2] = B * q + (255 - B) * w; } g.putImageData(d, x * cw, y * ch); }
  const y = new THREE.CanvasTexture(c); return y;
}
export const dunyaBoya = (t) => boya(t, GOR.boya, 16, 8);
export const karakterBoya = (t) => NO === 1 ? t : boya(t, { '9,3': GOR.kemik, '17,5': GOR.kemik, '25,5': GOR.kemik, '11,3': GOR.kumas, '17,6': GOR.kumas, '18,6': GOR.kumas, '23,5': GOR.kumas, '25,6': GOR.kumas, '26,6': GOR.kumas, '31,5': GOR.kumas, '10,3': GOR.boynuz || GOR.duvar[0], ...(GOR.metal ? { '19,4': GOR.metal, '18,5': GOR.metal, '27,4': GOR.metal } : {}) }, 32, 8);
