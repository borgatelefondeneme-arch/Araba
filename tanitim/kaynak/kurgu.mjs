// "Şimdilik Sonuncu" kurgusu: hangi plan ne zaman, hangi yazı ve ses hangi vuruşta. Zaman birimi ölçü (1 ölçü = 4 vuruş, 145 BPM).
import { BAR } from './planlar.mjs';
const b = (n) => +(n * BAR).toFixed(4), URLX = 'https://borgatelefondeneme-arch.github.io/Araba/';
const T = (k, at, end, o = {}) => ({ k, at: b(at), dur: b(end - at), ...o }), S = (text, at, end, o = {}) => { const q = T('slam', at, end, { text, ...o }), k = Math.min(0.04, q.at); return { ...q, at: q.at - k, dur: q.dur + k }; }; // kelime tam vuruşta otursun diye bir nefes erken başlar
const shot = (clip, bars, o = {}) => ({ clip, len: bars * BAR, ...o }), hit = (k, at, g, o = {}) => ({ k, at: b(at), g, ...o });
const starT = Array.from({ length: 9 }, (_, i) => +(0.03 + i * 0.1033).toFixed(3)).concat(0.99);

const M0 = 0.03; // müzik dosyasında ilk vuruşun atağı (ölçüldü)
// Bir plan biterken yazısı da bitmiş olur (uçlar kesmeden ~0,06 sn önce).
export const EDITS = {
  yatay: {
    url: URLX,
    shots: [shot('p01', 1.5, { eng: -4 }), shot('p03', 1), shot('p02', 1), shot('p04', 1), shot('p05', 1), shot('p06', 0.5), shot('p07', 1, { eng: 2 }), shot('p08', 1, { eng: 2 }), shot('p09', 1, { eng: 1 }), shot('p10', 1), shot('p11', 1), shot('p12', 1.5), shot('p13', 0.5), shot('p14', 1), shot('p15', 1.5), shot('p16', 1), shot('p17', 1), shot('p18', 1.5, { siren: [-10, -2] }), shot('p19', 1, { siren: -4 }), shot('p20', 1, { siren: -6 }), shot('p21', 0.5, { eng: 5 }), shot('p22', 1), shot('p23', 0.75), shot('p30', 1.5, { eng: -3 }), shot('p24', 0.75), shot('p25', 0.75), shot('p26', 0.5), shot('p27', 0.75), shot('p28', 0.5), shot('p29', 1, { eng: 3 }), shot('m1', 0.25, { eng: 3 }), shot('m2', 0.5, { eng: 2, fxg: -3 }), shot('m3', 0.25, { eng: 4 }), shot('m4', 0.5, { eng: 4 }), shot('p31', 1), shot('p32', 1, { eng: 2 }), { clip: 'p33', len: 60 - 32.5 * BAR }],
    titles: [
      S('KUŞ MU?', 0.08, 1.46, { px: 128, x: 0.8, y: 0.17 }), S('UÇAK MI?', 0.5, 1.46, { px: 128, x: 0.8, y: 0.31, c: 'gold' }),
      T('flash', 1.5, 1.62, { a: 0.4 }), S('YOK CANIM,', 1.5, 2.46, { px: 104, y: 0.105 }), S('KÖY KAŞİFİ!', 1.75, 2.46, { px: 178, y: 0.86, c: 'red' }),
      T('logo', 2.47, 3.46, { x: 0.5, y: 0.25, s: 0.8 }),
      T('rank', 3.5, 6, { v: [[0, 3], [0.8, 4], [1.03, 5], [b(2) + 0.3, 4]] }), S('ŞİMDİLİK SONUNCU', 3.72, 4.46, { px: 138, y: 0.86 }),
      T('region', 4.5, 5.46, { text: 'YEŞİL KÖY', sub: 'Köy Kaşifi', col: '#43a047' }), T('stars', 4.5, 5.46, { v: starT }), T('pop', 5.62, 5.96, { text: 'KUTU! +25', px: 118, x: 0.3, y: 0.24 }),
      T('region', 6, 6.95, { text: 'ÇAM ORMANI', sub: 'Şimşek GT', col: '#e65100' }),
      T('flash', 7, 7.12, { a: 0.5, col: '#bfe3ff' }), S('NİTRO!', 7, 7.95, { px: 250, y: 0.2, c: 'neon' }),
      T('rank', 8, 8.96, { v: [[0, 4], [1.05, 3]] }), S('SPOR ARABA KALKTI…', 9.32, 9.96, { px: 124, y: 0.87, step: 0.12 }),
      T('region', 10.02, 10.96, { text: 'KIZGIN ÇÖL', sub: 'Canavar Kamyon', col: '#f57c00', y: 0.79 }), T('flash', 10.5, 10.6, { a: 0.3, col: '#ffe2b0' }), S('CANAVAR KAMYON İNDİ!', 10.5, 11.3, { px: 132, y: 0.15, c: 'fire', step: 0.12 }),
      T('rank', 11.4, 12.46, { v: [[0, 3], [0.62, 2]] }),
      T('region', 13.1, 13.95, { text: 'KARLI DAĞ', sub: 'Ralli Roket', col: '#1e88e5' }), T('rank', 13.35, 13.95, { v: [[0, 2]] }),
      S('PARDON KARDAN ADAM,', 14.34, 15.45, { px: 84, x: 0.29, y: 0.12, maxW: 0.46, step: 0.12 }), S('İYİ UÇUŞLAR!', 14.65, 15.45, { px: 142, x: 0.29, y: 0.25, maxW: 0.46, c: 'gold', step: 0.14 }),
      S('KIL PAYI!', 15.75, 16.36, { px: 190, y: 0.17, c: 'gold' }), T('rank', 15.75, 16.4, { v: [[0, 2]] }), T('region', 16.65, 17.45, { text: 'GECE ŞEHRİ', sub: 'Kas Kral', col: '#5e35b1' }), T('rank', 16.85, 17.46, { v: [[0, 2], [b(17.12 - 16.85), 3]] }),
      T('edge', 17.6, 21.05), S('POLİS PEŞİNDE!', 17.75, 18.95, { px: 166, y: 0.16, c: 'red' }), S('YOL KAPALI MI?', 20.1, 20.95, { px: 160, y: 0.15 }), S('AÇARIZ.', 21.04, 21.45, { px: 170, y: 0.2, c: 'gold' }),
      T('flash', 21.5, 21.68, { a: 0.6, col: '#a8ecff' }), S('ŞOK DALGASI!', 21.5, 22.4, { px: 156, y: 0.105, c: 'neon' }), S('KAÇTIK!', 22.6, 23.2, { px: 210, y: 0.18, c: 'green' }),
      T('wipe', 23.12, 23.38), S('BİRLİKTE OYNA', 23.45, 24.7, { px: 150, y: 0.9, c: 'gold' }),
      S('24 BOYA', 24.8, 25.45, { px: 150, y: 0.87, c: 'gold', step: 0.12 }), T('slam', 25.5, 26.21, { lines: [[{ t: 'ALTIN' }, { t: 'JANT?' }, { t: 'OLUR.', at: b(0.36), c: 'gold' }]], px: 134, y: 0.89, step: 0.12 }), S('NEON!', 26.375, 26.71, { px: 170, y: 0.87, c: 'pink' }), S('12 ARABA', 26.8, 27.42, { px: 170, y: 0.14, c: 'gold', step: 0.12 }),
      T('flash', 28, 28.14, { a: 0.5 }), S('KONSEPT X', 28, 28.95, { px: 220, x: 0.57, y: 0.17, c: 'red' }),
      T('rank', 28.2, 28.97, { v: [[0, 3], [b(28.55 - 28.2), 2]], y: 0.34 }), T('rank', 29.02, 31.46, { v: [[0, 2], [b(31.05 - 29.02), 1]] }), S('HANİ SONUNCUYDUK?', 30.7, 31.44, { px: 134, y: 0.88, step: 0.16 }), T('flash', 31.5, 31.6, { a: 0.3 }), S('BİRİNCİ!', 31.5, 32.45, { px: 250, y: 0.84, x: 0.5, c: 'gold' }),
      T('flash', 32.5, 32.6, { a: 0.35 }), { k: 'card', at: b(32.5), dur: 60 - b(32.5), lt: 0, bt: 0.41, ut: 0.62, qt: 0.83, hit: b(3) },
    ],
    audio: {
      // şarkının tonuyla biter: do-re, son vuruş sol
      music: [{ f: 'music_race.mp3', from: M0, dur: b(34.5), at: 0, fo: 0.012 }, { f: 'music_race.mp3', from: M0 + b(33), dur: b(1), at: b(34.5), fi: 0.003, fo: 0.012 }, { f: 'music_race.mp3', from: M0 + b(34), dur: 1.2, at: b(35.5), fi: 0.003, fo: 1.05 }], lowpass: [[0, 0], [0.12, 0], [0.32, 0.55], [b(1.1), 0.6], [b(1.47), 0]],
      musicEnv: [[0, 0], [b(1), -1.5], [b(1.47), 0], [b(2.5), -0.5], [b(3.5), -2], [b(6), -2], [b(6.5) - 0.05, -2], [b(6.5) - 0.012, -60], [b(7) - 0.006, -60], [b(7) - 0.003, 0], [b(21) - 0.05, 0], [b(21) - 0.012, -60], [b(21.5) - 0.006, -60], [b(21.5) - 0.003, 0.8], [b(27.5), 0.5], [b(28), 1.8], [b(31.04), 1.8], [b(31.05), -0.4], [b(31.17), -0.4], [b(31.25), 1.8], [60, 1.8]],
      hits: [hit('boom', 0, -9), hit('jump', 0.01, -9), hit('pop', 0.08, -8), hit('pop', 0.5, -8), hit('whoosh', 0.55, -14, { d: 0.5 }), hit('whoosh', 1.05, -13, { d: 0.5 }), hit('cym', 1.5, -15, { d: 0.9 }), hit('boom', 1.5, -4), hit('land', 1.5, -3), hit('whoosh', 2.5, -12), hit('pop', 3.983, -5), hit('pop', 4.122, -5), hit('horn', 4.122, -9, { r: 0.8 }), hit('boom', 2.5, -11), hit('pop', 2.625, -9), hit('whoosh', 4.08, -8, { d: 0.45, pan: -0.6 }), hit('whoosh', 4.23, -9, { d: 0.45, pan: 0.6 }), hit('whoosh', 4.5, -14), hit('riser', 7, -12, { d: 0.8 }), hit('boom', 7, -4), hit('whoosh', 9, -15), hit('boom', 10.5, -3), hit('crash', 10.5, -14), hit('whoosh', 11, -14), hit('whoosh', 13, -12), hit('crash', 14.25, -8), hit('blast', 14.25, -10, { d: 0.5 }), hit('boom', 14.25, -9), hit('whoosh', 14.62, -11, { d: 0.6 }), hit('pop', 14.79, -8), hit('whoosh', 15.5, -15), hit('whoosh', 15.75, -9, { d: 0.5 }), hit('whoosh', 16.5, -11), hit('tires', 16.6, -13), hit('boom', 17.75, -9), hit('land', 17.75, -8), hit('pop', 20.1, -7), hit('pop', 8.634, -5), hit('horn', 17.0, -11), hit('pop', 17.12, -5), hit('whoosh', 19, -15), hit('cym', 21.5, -13, { d: 0.6 }), hit('boom', 21.5, -6), hit('blast', 21.5, -2), hit('whoosh', 22.1, -12, { pan: -0.4 }), hit('whoosh', 22.5, -12), hit('power', 22.6, -10), hit('crash', 22.86, -13), hit('boom', 22.86, -11), hit('crash', 23.1, -15), hit('whoosh', 23.25, -9), hit('diamond', 24, -9), hit('pop', 24, -7), hit('whoosh', 24.75, -13), hit('buy', 25.875, -11), hit('power', 26.375, -11), hit('whoosh', 26.75, -11), hit('riser', 28, -13, { d: 0.8 }), hit('boom', 28, -5), hit('blast', 28, -9), hit('pop', 28.55, -5), hit('power', 28.55, -11), hit('whoosh', 29, -11), hit('whoosh', 29.25, -13), hit('whoosh', 29.63, -11, { d: 0.5 }), hit('whoosh', 29.75, -13, { d: 0.4 }), hit('whoosh', 30, -12, { d: 0.4 }), hit('diamond', 31.05, -1), hit('power', 31.05, -7), hit('pop', 31.05, -3), hit('cym', 31.5, -15, { d: 0.8 }), hit('boom', 31.5, -5), hit('blast', 31.5, -9), hit('boom', 32.5, -6), hit('pop', 32.75, -8), hit('pop', 33, -8), hit('whoosh', 34.25, -11), hit('whoosh', 35, -10), hit('boom', 35.5, -4), hit('power', 35.5, -10)],
      end: [59.8, 60], mg: -2, fg: -1, eg: 0,
    },
  },
  dikey: {
    url: URLX,
    shots: [shot('p01', 1, { eng: -4 }), shot('d02', 1.5), shot('d03', 0.5), shot('p08', 0.5, { eng: 2, fxg: -2 }), shot('p15', 1), shot('d05', 0.5, { siren: -4 }), shot('p21', 0.5, { eng: 5, siren: -9 }), shot('d06', 1), shot('d07', 1, { eng: -3 }), shot('p29', 0.75, { eng: 3 }), shot('p31', 1.25), { clip: 'p33', len: 20 - 9.5 * BAR }],
    titles: [
      S('KUŞ MU?', 0.06, 0.96, { px: 156, y: 0.105 }), S('UÇAK MI?', 0.4, 0.96, { px: 156, y: 0.188, c: 'gold' }),
      T('mini', 1.02, 8.93), T('mini', 9.17, 9.46), T('flash', 1, 1.12, { a: 0.35 }), S('YOK CANIM,', 1.02, 1.83, { px: 110, y: 0.13 }), S('KÖY KAŞİFİ!', 1.25, 1.83, { px: 176, y: 0.205, c: 'red' }), S('ŞİMDİLİK SONUNCU', 1.88, 2.46, { px: 126, y: 0.17, step: 0.14 }), T('rank', 1.75, 2.5, { nf: 1, v: [[0, 3], [b(2.13 - 1.75), 4], [b(2.28 - 1.75), 5]], y: 0.28, x: 0.84, px: 170 }),
      S('SÜSLE!', 2.5, 2.95, { px: 220, y: 0.2, c: 'pink' }), T('flash', 3, 3.12, { a: 0.5, col: '#bfe3ff' }), S('NİTRO!', 3, 3.46, { px: 250, y: 0.19, c: 'neon' }), T('rank', 3, 3.5, { nf: 1, v: [[0, 5], [b(0.08), 4], [b(0.29), 3]], y: 0.3, x: 0.84, px: 170 }),
      S('PARDON KARDAN ADAM,', 3.77, 4.45, { px: 92, y: 0.13, step: 0.08 }), S('İYİ UÇUŞLAR!', 3.93, 4.45, { px: 158, y: 0.2, c: 'gold', step: 0.1 }),
      T('edge', 4.5, 5.5), S('YOL KAPALI MI?', 4.51, 4.96, { px: 140, y: 0.16, step: 0.09 }), S('AÇARIZ.', 5.02, 5.45, { px: 220, y: 0.19, c: 'gold' }),
      T('flash', 5.5, 5.68, { a: 0.55, col: '#a8ecff' }), T('slam', 5.48, 6.36, { lines: [[{ t: 'ŞOK' }], [{ t: 'DALGASI!' }]], px: 176, y: 0.182, c: 'neon' }),
      T('wipe', 6.38, 6.64), S('BİRLİKTE OYNA', 6.6, 7.45, { px: 138, y: 0.14, c: 'gold' }),
      T('flash', 7.5, 7.6, { a: 0.4 }), S('KONSEPT X', 7.5, 8.2, { px: 190, y: 0.18, c: 'red' }), T('rank', 7.62, 9.42, { v: [[0, 3], [b(0.42), 2], [b(1.12), 1]], y: 0.262, x: 0.86, px: 180 }),
      S('HANİ SONUNCUYDUK?', 8.27, 8.96, { px: 120, y: 0.17, step: 0.1 }), S('BİRİNCİ!', 9, 9.45, { px: 240, y: 0.7, c: 'gold' }),
      T('flash', 9.5, 9.6, { a: 0.35 }), { k: 'card', at: b(9.5), dur: 20 - b(9.5), lt: 0, bt: 0.41, ut: 0.62, qt: 0.83, hit: b(2) },
    ],
    audio: {
      music: [{ f: 'music_race.mp3', from: M0 + b(4), dur: b(5), at: 0, fo: 0.015 }, { f: 'music_race.mp3', from: M0 + b(27.5), dur: b(4.5), at: b(5), fi: 0.004, fo: 0.015 }, { f: 'music_race.mp3', from: M0 + b(32.5), dur: b(2) + 0.85, at: b(9.5), fi: 0.003, fo: 0.75 }],
      musicEnv: [[0, -1.5], [b(4.9), -1], [b(5.02), -14], [b(5.5) - 0.006, -14], [b(5.5) - 0.003, 0.5], [b(7.22), 0.8], [b(7.27), -14], [b(7.5) - 0.006, -14], [b(7.5) - 0.003, 1.2], [b(8.73), 1.2], [b(8.74), -0.9], [b(8.86), -0.9], [b(8.94), 1.2], [20, 1.2]],
      hits: [hit('boom', 0, -9), hit('pop', 0.06, -8), hit('pop', 0.4, -8), hit('whoosh', 0.75, -13, { d: 0.5 }), hit('boom', 1, -4), hit('land', 1, -3), hit('whoosh', 1.8, -9, { d: 0.5 }), hit('whoosh', 2.5, -14), hit('pop', 2.13, -5), hit('pop', 2.28, -5), hit('pop', 3.08, -5), hit('pop', 3.29, -5), hit('riser', 3, -13, { d: 0.7 }), hit('boom', 3, -5), hit('whoosh', 3.5, -13), hit('crash', 3.75, -8), hit('blast', 3.75, -10, { d: 0.5 }), hit('boom', 3.75, -9), hit('whoosh', 4.05, -11, { d: 0.6 }), hit('whoosh', 4.5, -13), hit('whoosh', 5, -11), hit('cym', 5.5, -13, { d: 0.6 }), hit('boom', 5.5, -7), hit('blast', 5.5, -2), hit('whoosh', 6.5, -10), hit('diamond', 7, -9), hit('pop', 7, -7), hit('riser', 7.5, -11, { d: 0.8 }), hit('cym', 7.5, -13, { d: 0.6 }), hit('boom', 7.5, -5), hit('blast', 7.5, -9), hit('pop', 8.04, -7), hit('power', 8.04, -12), hit('diamond', 8.74, -1), hit('power', 8.74, -7), hit('pop', 8.74, -3), hit('whoosh', 8.25, -13), hit('win', 9, -6), hit('blast', 9, -9), hit('boom', 9, -6), hit('boom', 9.5, -9), hit('pop', 9.75, -8), hit('pop', 10, -8), hit('boom', 11.5, -5), hit('horn', 11.5, -12), hit('power', 11.5, -10)],
      end: [19.75, 20], mg: -2, fg: -1, eg: 0,
    },
  },
};
const D1 = { name: 'DENİZ', col: '#d32f2f', win: 1 }, D2 = { name: 'BABA', col: '#1e88e5' }; // win: ev anında öne geçen
export const SPLITS = [
  { id: 'p30', ev: b(0.75), src: ['p30a', 'p30b'], wide: [{ x: 0.275, y: 0.42, w: 850, rot: -0.04, in: 0, fx: -0.6, fr: -0.2, nx: -0.3, ny: -1, ...D1 }, { x: 0.768, y: 0.44, w: 715, rot: 0.04, in: 0.12, fx: 0.6, fr: 0.2, nx: 0.28, ny: -1, ph: 1.7, ...D2 }] },
  { id: 'd07', ev: b(0.5), src: ['d07a', 'd07b'], vsrc: 1, tall: [{ x: 0.48, y: 0.35, w: 900, rot: -0.03, in: 0, fx: -1, fr: -0.2, nx: -0.27, ny: -1, ...D1 }, { x: 0.48, y: 0.65, w: 850, rot: 0.03, in: 0.1, fx: 1, fr: 0.2, nx: 0.27, ny: -1, ph: 1.7, ...D2 }] },
];
