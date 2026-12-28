// "Şimdilik Sonuncu" kurgusu: hangi plan ne zaman, hangi yazı ve ses hangi vuruşta. Zaman birimi ölçü (1 ölçü = 4 vuruş, 145 BPM).
import { BAR } from './planlar.mjs';
const b = (n) => +(n * BAR).toFixed(4), URLX = 'https://borgatelefondeneme-arch.github.io/Araba/';
const T = (k, at, end, o = {}) => ({ k, at: b(at), dur: b(end - at), ...o }), S = (text, at, end, o = {}) => T('slam', at, end, { text, ...o });
const shot = (clip, bars, o = {}) => ({ clip, len: bars * BAR, ...o }), hit = (k, at, g, o = {}) => ({ k, at: b(at), g, ...o });
const starT = Array.from({ length: 9 }, (_, i) => +(0.03 + i * 0.1033).toFixed(3)).concat(0.99);

export const EDITS = {
  yatay: {
    url: URLX,
    shots: [shot('p01', 1.5, { eng: -4 }), shot('p02', 1), shot('p03', 1), shot('p04', 1), shot('p05', 1), shot('p06', 0.5), shot('p07', 1, { eng: 2 }), shot('p08', 1, { eng: 2 }), shot('p09', 1, { eng: 1 }), shot('p10', 1), shot('p11', 1), shot('p12', 1.5), shot('p13', 0.5), shot('p14', 1), shot('p15', 1.5), shot('p16', 1), shot('p17', 1), shot('p18', 1.5, { siren: 0 }), shot('p19', 1, { siren: 2 }), shot('p20', 1, { siren: 1 }), shot('p21', 0.5, { eng: 5 }), shot('p22', 1.5), shot('p23', 1), shot('p24', 1), shot('p25', 1), shot('p26', 0.5), shot('p27', 1), shot('p28', 0.5), shot('p29', 1, { eng: 3 }), shot('p30', 1.5, { eng: -3 }), shot('p31', 1), shot('p32', 1), { clip: 'p33', len: 60 - 32.5 * BAR }],
    titles: [
      S('KUŞ MU?', 0.25, 1.45, { px: 128, x: 0.8, y: 0.17 }), S('UÇAK MI?', 0.75, 1.45, { px: 128, x: 0.8, y: 0.31, c: 'gold' }),
      T('flash', 1.5, 1.62, { a: 0.55 }), T('logo', 1.5, 2.5, { x: 0.63, y: 0.27, s: 0.8 }),
      S('YOK CANIM,', 2.5, 3.5, { px: 92, y: 0.095 }), S('KÖY KAŞİFİ!', 2.75, 3.5, { px: 178, y: 0.235, c: 'red' }),
      T('rank', 3.5, 6, { v: [[0, 5], [b(2) + 0.3, 4]], hit: 1 }), S('ŞİMDİLİK SONUNCU', 3.75, 4.5, { px: 138, y: 0.86 }),
      T('region', 4.5, 5.5, { text: 'YEŞİL KÖY', sub: 'Köy Kaşifi', col: '#43a047' }), T('stars', 4.5, 5.5, { v: starT }), T('pop', 5.75, 6, { text: 'KUTU! +25', px: 110, y: 0.2 }),
      T('region', 6, 7, { text: 'ÇAM ORMANI', sub: 'Şimşek GT', col: '#e65100' }),
      T('flash', 7, 7.12, { a: 0.6, col: '#bfe3ff' }), S('NİTRO!', 7, 7.95, { px: 250, y: 0.2, c: 'neon' }),
      T('rank', 8, 9, { v: [[0, 4], [1.05, 3]] }), S('SPOR ARABA KALKTI…', 9.35, 10.06, { px: 124, y: 0.87, step: 0.14 }),
      T('region', 10.02, 11, { text: 'KIZGIN ÇÖL', sub: 'Canavar Kamyon', col: '#f57c00', y: 0.79 }), T('flash', 10.5, 10.6, { a: 0.4, col: '#ffe2b0' }), S('CANAVAR KAMYON İNDİ!', 10.5, 11.4, { px: 132, y: 0.15, c: 'fire', step: 0.12 }),
      T('rank', 11.4, 12.5, { v: [[0, 3], [0.62, 2]] }),
      T('region', 13.1, 14, { text: 'KARLI DAĞ', sub: 'Ralli Roket', col: '#1e88e5' }),
      S('PARDON KARDAN ADAM,', 14.6, 15.5, { px: 84, x: 0.72, y: 0.7, maxW: 0.5, step: 0.12 }), S('İYİ UÇUŞLAR!', 14.9, 15.5, { px: 142, x: 0.72, y: 0.83, maxW: 0.5, c: 'gold' }),
      S('KIL PAYI!', 15.75, 16.42, { px: 190, y: 0.17, c: 'gold' }), T('region', 16.65, 17.5, { text: 'GECE ŞEHRİ', sub: 'Kas Kral', col: '#5e35b1' }),
      T('edge', 17.6, 21.05), S('POLİS PEŞİNDE!', 17.85, 19, { px: 166, y: 0.16, c: 'red' }), S('YOL KAPALI MI?', 20.12, 21, { px: 160, y: 0.15 }), S('AÇARIZ.', 21.1, 21.5, { px: 150, y: 0.27, c: 'gold' }),
      T('flash', 21.5, 21.68, { a: 0.75, col: '#a8ecff' }), S('ŞOK DALGASI!', 21.5, 22.3, { px: 214, y: 0.19, c: 'neon' }), S('KAÇTIN!', 23.1, 24, { px: 210, y: 0.18, c: 'green' }),
      S('24 BOYA', 24.1, 25, { px: 150, y: 0.87, c: 'gold' }), T('slam', 25.25, 26, { lines: [[{ t: 'ALTIN' }, { t: 'JANT?' }, { t: 'OLUR.', at: b(0.5), c: 'gold' }]], px: 134, y: 0.89, step: 0.14 }), S('NEON!', 26.25, 26.6, { px: 150, y: 0.87, c: 'pink' }), S('12 ARABA', 26.62, 27.45, { px: 150, y: 0.88 }),
      T('flash', 28, 28.14, { a: 0.6 }), S('KONSEPT X', 28.02, 28.9, { px: 220, y: 0.18, c: 'red' }),
      T('wipe', 28.88, 29.14), S('BİRLİKTE OYNA', 29.2, 30.42, { px: 150, y: 0.9, c: 'gold' }),
      T('rank', 30.5, 32.45, { v: [[0, 2], [0.5, 1]] }), S('HANİ SONUNCUYDUK?', 30.75, 31.5, { px: 134, y: 0.88, step: 0.18 }), T('flash', 31.5, 31.6, { a: 0.4 }), S('BİRİNCİ!', 31.6, 32.45, { px: 250, y: 0.2, x: 0.45, c: 'gold' }),
      T('flash', 32.5, 32.6, { a: 0.45 }), { k: 'card', at: b(32.5), dur: 60 - b(32.5), lt: 0, bt: 0.62, ut: 0.83, qt: 0.83 },
    ],
    audio: {
      music: [{ f: 'music_race.mp3', from: 0.059, dur: 59.94, at: 0, g: 0 }], lowpass: [[0, 0.75], [b(1.1), 0.75], [b(1.49), 0]],
      musicEnv: [[0, 0], [b(6.5) - 0.02, 0], [b(6.5), -60], [b(7) - 0.01, -60], [b(7), 0.5], [b(21) - 0.02, 0.5], [b(21), -60], [b(21.5) - 0.01, -60], [b(21.5), 1], [60, 0.5]],
      hits: [hit('boom', 0, -13), hit('cym', 1.5, -15, { d: 0.9 }), hit('boom', 1.5, -5), hit('whoosh', 2.5, -15), hit('whoosh', 4.5, -14), hit('riser', 7, -12, { d: 0.8 }), hit('boom', 7, -4), hit('whoosh', 9, -15), hit('boom', 10.5, -3), hit('crash', 10.5, -14), hit('whoosh', 11, -14), hit('whoosh', 13, -12), hit('whoosh', 15.5, -15), hit('whoosh', 16.5, -12), hit('whoosh', 19, -15), hit('cym', 21.5, -13, { d: 0.6 }), hit('boom', 21.5, -2), hit('whoosh', 24, -14), hit('buy', 25.75, -12), hit('power', 26.25, -12), hit('riser', 28, -13, { d: 0.8 }), hit('boom', 28, -4), hit('whoosh', 29, -10), hit('cym', 31.5, -15, { d: 0.8 }), hit('boom', 31.5, -6), hit('boom', 32.5, -5), hit('pop', 33, -8), hit('pop', 33.125, -8), ...[33.75, 34.25, 34.75, 35.25].map((q, i) => hit('whoosh', q, -13 + i % 2)), hit('boom', 36, -6)],
      end: [59.2, 60], mg: -2, fg: -1, eg: 0,
    },
  },
  dikey: {
    url: URLX,
    shots: [shot('p01', 1, { eng: -4 }), shot('d02', 1.5), shot('d03', 0.5), shot('p08', 0.5, { eng: 2 }), shot('p15', 1), shot('d05', 1, { siren: 2 }), shot('d06', 1), shot('d07', 1, { eng: -3 }), shot('p31', 1), { clip: 'p33', len: 20 - 8.5 * BAR }],
    titles: [
      S('KUŞ MU?', 0.06, 0.98, { px: 170, y: 0.13 }), S('UÇAK MI?', 0.5, 0.98, { px: 170, y: 0.225, c: 'gold' }),
      T('flash', 1, 1.12, { a: 0.5 }), S('YOK CANIM,', 1.03, 1.85, { px: 110, y: 0.12 }), S('KÖY KAŞİFİ!', 1.25, 1.85, { px: 176, y: 0.2, c: 'red' }), S('ŞİMDİLİK SONUNCU', 1.88, 2.5, { px: 126, y: 0.17, step: 0.16 }), T('rank', 1.75, 2.5, { v: [[0, 5]], hit: 1, y: 0.28, x: 0.94, px: 170 }),
      S('SÜSLE!', 2.5, 3, { px: 220, y: 0.2, c: 'pink' }), T('flash', 3, 3.12, { a: 0.6, col: '#bfe3ff' }), S('NİTRO!', 3, 3.5, { px: 250, y: 0.19, c: 'neon' }),
      S('PARDON KARDAN ADAM,', 3.78, 4.5, { px: 92, y: 0.665, step: 0.12 }), S('İYİ UÇUŞLAR!', 4, 4.5, { px: 158, y: 0.735, c: 'gold' }),
      T('edge', 4.5, 5.5), S('YOL KAPALI MI?', 4.53, 5.48, { px: 140, y: 0.15, step: 0.13 }), S('AÇARIZ.', 5.05, 5.48, { px: 170, y: 0.24, c: 'gold' }),
      T('flash', 5.5, 5.68, { a: 0.7, col: '#a8ecff' }), T('slam', 5.5, 6.4, { lines: [[{ t: 'ŞOK' }], [{ t: 'DALGASI!' }]], px: 200, y: 0.2, c: 'neon' }),
      T('wipe', 6.38, 6.64), S('BİRLİKTE OYNA', 6.6, 7.46, { px: 138, y: 0.14, c: 'gold' }),
      T('rank', 7.5, 8.46, { v: [[0, 2], [0.5, 1]], y: 0.3, x: 0.94, px: 190 }), S('HANİ SONUNCUYDUK?', 7.55, 8.06, { px: 120, y: 0.17, step: 0.12 }), S('BİRİNCİ!', 8.06, 8.48, { px: 230, y: 0.17, c: 'gold' }),
      T('flash', 8.5, 8.6, { a: 0.45 }), { k: 'card', at: b(8.5), dur: 20 - b(8.5), lt: 0, bt: 0.62, ut: 0.83, qt: 0.83 },
    ],
    audio: {
      music: [{ f: 'music_race.mp3', from: 0.059 + b(4), dur: b(5), at: 0, fo: 0.015 }, { f: 'music_race.mp3', from: 0.059 + b(27.5), dur: b(3.5), at: b(5), fi: 0.004, fo: 0.015 }, { f: 'music_race.mp3', from: 0.059 + b(32.5), dur: 6, at: b(8.5), fi: 0.004 }],
      musicEnv: [[0, 0], [b(5.05), 0], [b(5.05) + 0.02, -14], [b(5.5) - 0.01, -14], [b(5.5), 1], [20, 0.5]],
      hits: [hit('boom', 0, -9), hit('boom', 1, -5), hit('whoosh', 2.5, -14), hit('riser', 3, -13, { d: 0.7 }), hit('boom', 3, -5), hit('whoosh', 3.5, -13), hit('whoosh', 4.5, -13), hit('cym', 5.5, -13, { d: 0.6 }), hit('boom', 5.5, -2), hit('whoosh', 6.5, -10), hit('whoosh', 7.5, -13), hit('win', 8.06, -9), hit('boom', 8.5, -5), hit('pop', 9, -8), hit('pop', 9.125, -8), ...[9.75, 10.25, 10.75, 11.25].map((q, i) => hit('whoosh', q, -13 + i % 2)), hit('boom', 12, -8)],
      end: [19.3, 20], mg: -2, fg: -1, eg: 0,
    },
  },
};
const D1 = { name: 'DENİZ', col: '#d32f2f' }, D2 = { name: 'BABA', col: '#1e88e5' };
export const SPLITS = [
  { id: 'p30', src: ['p30a', 'p30b'], wide: [{ x: 0.262, y: 0.42, w: 925, rot: -0.04, in: 0, fx: -0.6, fr: -0.2, nx: -0.3, ny: -1, ...D1 }, { x: 0.772, y: 0.445, w: 770, rot: 0.04, in: 0.12, fx: 0.6, fr: 0.2, nx: 0.28, ny: -1, ph: 1.7, ...D2 }] },
  { id: 'd07', src: ['d07a', 'd07b'], vsrc: 1, tall: [{ x: 0.5, y: 0.345, w: 960, rot: -0.03, in: 0, fx: -1, fr: -0.2, nx: -0.27, ny: -1, ...D1 }, { x: 0.5, y: 0.66, w: 900, rot: 0.03, in: 0.1, fx: 1, fr: 0.2, nx: 0.27, ny: -1, ph: 1.7, ...D2 }] },
];
