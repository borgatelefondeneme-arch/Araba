#!/usr/bin/env python3
"""Oyunun bütün ses ve müziklerini sentezler (telifsiz, tamamen kodla).  python3 tools/sesler.py"""
import numpy as np, subprocess, os, sys, tempfile
from multiprocessing import Pool
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sfx')
rng = np.random.default_rng(5)
T = lambda d: np.arange(int(d * SR)) / SR
def filt(x, lo=None, hi=None, o=2):
    if lo and hi: return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
    return sosfilt(butter(o, lo or hi, 'high' if lo else 'low', fs=SR, output='sos'), x)
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def env(d, a=.003, k=12): t = T(d); return np.minimum(1, t / a) * np.exp(-t * k)
def ping(f, d, k, parts=((1, 1),), a=.001): t = T(d); return np.minimum(1, t / a) * sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k * (.6 + .4 * m)) for m, g in parts)
def sweep(f0, f1, d, c=1.): t = T(d); f = f0 * (f1 / f0) ** ((t / d) ** c); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def mix(d, *L):
    o = np.zeros(int(d * SR))
    for at, x, g in L: i = int(at * SR); n = min(len(x), len(o) - i); o[i:i + n] += x[:n] * g if n > 0 else 0
    return o
def verb(x, d=1.2, w=.25, lp=4500):
    ir = filt(noise(d) * np.exp(-T(d) * 5.5 / d), hi=lp); ir /= np.sqrt((ir ** 2).sum()); y = np.concatenate([x, np.zeros(int(d * SR))]); return y + fftconvolve(y, ir)[:len(y)] * w
def ks(f, d, br=.5, damp=.996):
    """Karplus-Strong tel (lavta / arp)"""
    n = int(d * SR); p = SR / f; N = int(p); fr = p - N; b = filt(noise(N / SR + .01)[:N], hi=2500 + 5000 * br, o=1); y = np.zeros(n + N + 2); y[1:N + 1] = b - b.mean()
    for s in range(N + 1, n + N, N - 1):      # blok blok: her blok bir önceki periyottan
        e = min(s + N - 1, n + N); i = np.arange(s, e); y[i] = damp * (.5 * ((1 - fr) * y[i - N] + fr * y[i - N - 1]) + .5 * y[i - N])
    y = y[N + 1:N + 1 + n]; return y * np.minimum(1, np.arange(n)[::-1] / (.03 * SR))
def horn(f, d, br=1., vib=4.5):
    t = T(d); ph = 2 * np.pi * np.cumsum(f * (1 + .004 * np.sin(2 * np.pi * vib * t) * np.minimum(1, t * 2)) * (1 - .03 * np.exp(-t * 18))) / SR; e = np.minimum(1, t / .07) * np.minimum(1, (d - t) / .12).clip(0); return e * sum(np.sin(ph * k) / k ** (1.7 - .5 * br * e) for k in range(1, 11)) * .6
def flute(f, d): t = T(d); ph = 2 * np.pi * np.cumsum(f * (1 + .006 * np.sin(2 * np.pi * 5 * t) * np.clip(t * 2 - .3, 0, 1))) / SR; e = np.minimum(1, t / .06) * np.minimum(1, (d - t) / .1).clip(0); return e * (np.sin(ph) + .25 * np.sin(2 * ph) + .08 * np.sin(3 * ph) + filt(noise(d), f * .8, min(9000, f * 3)) * .12)
def strings(f, d, a=.25):
    t = T(d); e = np.minimum(1, t / a) * np.minimum(1, (d - t) / .3).clip(0); x = sum(((f * dt * t + p) % 1) * 2 - 1 for dt, p in ((1, 0), (1.004, .3), (.996, .6), (2.003, .1))); return filt(x * e, hi=1400) * .3
def drum(f=70, d=.7, k=7, s=.6): return sweep(f * 2.3, f, d, .25) * env(d, .001, k) + filt(noise(d), hi=900) * env(d, .001, 38) * s
def bell(f, d, k=1.2): return ping(f, d, k, ((.5, .5), (1, 1), (1.19, .6), (1.56, .35), (2, .5), (2.51, .3), (2.66, .22), (3.01, .2), (4.1, .12)), .002)
def knock(f, k=60): return ping(f, .16, k, ((1, 1), (2.76, .4), (5.4, .15)))
def chime(fs, gap, d=1.4, k=4): return mix(gap * len(fs) + d, *[(i * gap, ping(f, d, k, ((1, 1), (2, .3), (3.01, .12))), .5) for i, f in enumerate(fs)])
N = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
def hz(n): return 440 * 2 ** ((N[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)

def sfx():
    S = {}
    S['ok'] = mix(.35, (0, filt(noise(.22), 700, 5200) * env(.22, .004, 17), .8), (0, ping(165, .2, 24, ((1, 1), (2, .4))), .7), (.005, ks(196, .25, .8, .97), .35))
    S['isabet'] = mix(.2, (0, knock(820), .7), (0, knock(1500, 80), .4), (0, filt(noise(.05), 1500, 6000) * env(.05, .001, 70), .6))
    S['kemik'] = verb(mix(.6, *[(t, knock(f, 45), g) for t, f, g in zip(np.sort(rng.uniform(0, .38, 11)), rng.uniform(600, 2100, 11), rng.uniform(.25, .8, 11))], (0, filt(noise(.12), hi=500) * env(.12, .001, 30), 1)), .4, .15)
    S['balta'] = mix(.3, (0, ping(210, .2, 26, ((1, 1), (1.9, .6), (3.3, .3))), .9), (0, filt(noise(.09), 500, 3800) * env(.09, .001, 45), .9), (.012, knock(640, 50), .4))
    S['kazma'] = mix(.4, (0, ping(1900, .35, 22, ((1, .7), (1.72, .6), (2.63, .4), (3.9, .2))), .45), (0, filt(noise(.1), 900, 7000) * env(.1, .001, 42), .7), (0, ping(240, .1, 40), .6))
    cr = np.sign(np.sin(2 * np.pi * np.cumsum(np.linspace(30, 75, int(.45 * SR))) / SR)); S['devril'] = verb(mix(1., (0, filt(cr * rng.uniform(.4, 1, len(cr)), 300, 1900) * np.linspace(.1, 1, len(cr)), .25), (.4, drum(58, .5, 9), .9), (.42, filt(noise(.4), 600, 5000) * env(.4, .01, 11), .5)), .5, .15)
    S['altin'] = mix(.5, (0, ping(1568, .4, 13, ((1, 1), (2.4, .35), (4.1, .15))), .5), (.055, ping(2349, .42, 11, ((1, 1), (2.4, .3))), .5))
    S['koy'] = mix(.16, (0, sweep(320, 620, .08) * env(.08, .003, 24), .8), (0, knock(400, 60), .4))
    ham = lambda f: mix(.25, (0, knock(f, 38), .8), (0, filt(noise(.06), 800, 6000) * env(.06, .001, 60), .6), (0, ping(130, .15, 25), .8))
    S['insa'] = verb(mix(1.7, (0, ham(520), .7), (.13, ham(560), .7), (.26, ham(640), .9), (.36, drum(62, .5, 8), .7), (.38, chime([hz(x) for x in ('D5', 'F#5', 'A5', 'D6')], .06), .7)), .9, .25)
    S['seviye'] = verb(mix(2.2, *[(i * .075, ks(hz(n), 1.6, .8), .55) for i, n in enumerate(('D4', 'A4', 'D5', 'F#5', 'A5', 'D6'))], (.42, chime([hz('A6'), hz('D7')], .08), .5), (0, drum(70, .5, 8), .6)), 1.2, .3)
    g = [hz(n + str(o)) for o in (3, 4, 5, 6) for n in ('D', 'E', 'F#', 'A', 'B')]
    S['bahar'] = verb(mix(3.4, (0, filt(noise(2.2), 250, 2600) * np.sin(np.pi * T(2.2) / 2.2) ** 2, .7), (0, drum(48, 1.2, 3.4), 1.1), *[(.12 + i * .055, ks(f, 1.7, .7), .4) for i, f in enumerate(g)], (1.15, chime([hz('D6'), hz('F#6'), hz('A6'), hz('D7')], .1, 1.6, 2.6), .45), *[(.15, strings(hz(n), 2.8, .5), .5) for n in ('D3', 'A3', 'D4', 'F#4')]), 1.8, .35)
    S['can'] = verb(mix(4., (0, bell(196, 3.6, .9), .55), (1.25, bell(196, 2.7, 1.), .5)), 2, .3)
    S['boynuz'] = verb(mix(2.1, *[(0, horn(f, .75), g) for f, g in ((hz('D3'), .5), (hz('A3'), .3))], *[(.72, horn(f, 1.25, 1.2), g) for f, g in ((hz('A3'), .5), (hz('D3'), .4), (hz('E4'), .25))]), 1.8, .4)
    fan = [(0, 'D4', .2), (.2, 'D4', .12), (.33, 'D4', .12), (.46, 'A4', .32), (.8, 'F#4', .2), (1.0, 'A4', .2), (1.2, 'D5', 1.1)]
    S['zafer'] = verb(mix(2.7, *[(t, horn(hz(n), d + .06, 1.3), .5) for t, n, d in fan], *[(1.2, horn(hz(n), 1.1), .3) for n in ('F#4', 'A3', 'D3')], (0, drum(75, .6, 7), .8), (.46, drum(75, .6, 7), .8), (1.2, drum(58, 1, 4), 1.2), (1.2, chime([hz(n) for n in ('D6', 'F#6', 'A6')], .07, 1.2), .4)), 1.6, .3)
    S['yenilgi'] = verb(mix(3.4, *[(i * .48, horn(hz(n), .7, .5), .5) for i, n in enumerate(('A3', 'F3', 'E3'))], (1.44, horn(hz('D3'), 1.7, .4), .6), *[(0, strings(hz(n), 3.2, .6), .5) for n in ('D2', 'A2', 'F3')], (1.44, drum(45, 1.4, 3), 1.2)), 2, .4)
    ex = noise(1.3); S['patlama'] = verb(mix(1.5, (0, filt(ex, hi=2600) * env(1.3, .002, 5.5), .9), (0, filt(ex, hi=380) * env(1.3, .002, 3.4), 1.8), (0, sweep(150, 34, .8, .5) * env(.8, .002, 5), 1.3), (.02, filt(noise(.5), 1500, 7000) * env(.5, .01, 12), .4)), 1, .2)
    S['deprem'] = verb(mix(1.1, (0, sweep(120, 38, .7, .4) * env(.7, .001, 6), 1.5), (0, filt(noise(.8), hi=700) * env(.8, .001, 8), 1.2), *[(t, knock(f, 40), .3) for t, f in zip(rng.uniform(.05, .4, 7), rng.uniform(250, 700, 7))]), .8, .18)
    S['buz'] = verb(mix(.9, *[(t, ping(f, .3, 20, ((1, 1), (2.76, .3))), .22) for t, f in zip(np.sort(rng.uniform(0, .3, 14)), rng.uniform(2200, 6500, 14))], (0, filt(noise(.3), 2500, 9000) * env(.3, .002, 18), .5), (0, drum(80, .3, 14), .5)), .7, .25)
    t = T(.9); S['buyu'] = verb(mix(1.2, (0, sum(np.sin(2 * np.pi * np.cumsum(f * (1 + t * .9)) / SR + 3 * np.sin(2 * np.pi * 7 * t)) for f in (330, 495, 662)) * np.sin(np.pi * t / .9) ** 1.5, .22), (0, filt(noise(.9), 1800, 7000) * np.sin(np.pi * t / .9) ** 2, .22), (.45, chime([hz('A5'), hz('E6'), hz('B6')], .07, .8), .35)), 1, .3)
    S['kilic'] = mix(.4, (0, filt(noise(.16), 1400, 6500) * np.sin(np.pi * T(.16) / .16) ** 2, .8), (.07, ping(2700, .3, 17, ((1, .6), (1.48, .5), (2.21, .3))), .25))
    S['hasar'] = mix(.3, (0, sweep(210, 85, .18) * env(.18, .002, 15), 1), (0, filt(noise(.1), 300, 2200) * env(.1, .002, 30), .7))
    S['dus'] = verb(mix(.8, (0, drum(62, .5, 9), 1), (.05, ping(1300, .3, 16, ((1, .5), (1.6, .5), (2.4, .3))), .3), (.2, drum(80, .3, 12), .6), (.23, ping(1700, .25, 20, ((1, .5), (1.7, .5))), .2)), .5, .2)
    S['yikil'] = verb(mix(1.4, (0, drum(50, .9, 5), 1.2), *[(t, knock(f, 30), g) for t, f, g in zip(np.sort(rng.uniform(0, .7, 18)), rng.uniform(180, 900, 18), rng.uniform(.3, .8, 18))], (0, filt(noise(1.1), hi=2200) * env(1.1, .01, 5), .8)), .9, .2)
    S['ates'] = mix(.7, (0, filt(noise(.6), 180, 1800) * np.sin(np.pi * T(.6) / .6) ** 1.4, 1))
    S['sandik'] = verb(mix(1.6, (0, filt(cr[:int(.3 * SR)] * rng.uniform(.4, 1, int(.3 * SR)), 400, 2400), .2), (.22, drum(90, .3, 13), .5), (.28, chime([hz(n) for n in ('A5', 'D6', 'F#6', 'A6', 'D7')], .055, 1), .6)), 1, .3)
    S['adim'] = mix(.12, (0, filt(noise(.09), 200, 1500) * env(.09, .008, 34), .9))
    S['mancinik'] = verb(mix(.7, (0, filt(cr[:int(.16 * SR)], 250, 1500), .2), (.13, drum(95, .3, 12), .9), (.15, filt(noise(.4), 350, 2600) * np.sin(np.pi * T(.4) / .4) ** 1.5, .6)), .5, .15)
    S['dugme'] = mix(.09, (0, knock(760, 75), .6), (0, sweep(500, 760, .04) * env(.04, .002, 40), .5))
    S['kart'] = verb(mix(1.1, (0, filt(noise(.25), 900, 6000) * np.sin(np.pi * T(.25) / .25) ** 2, .5), (.1, chime([hz('D5'), hz('A5'), hz('E6')], .05, .9), .7)), .9, .3)
    t = T(1.7); gr = np.sign(np.sin(2 * np.pi * np.cumsum(58 + 12 * np.sin(2 * np.pi * 5.2 * t) * (t > .25)) / SR)) + noise(1.7) * .5; S['gulme'] = verb(sum(filt(gr, a, b) * g for a, b, g in ((90, 260, 1), (420, 760, .7), (950, 1300, .25))) * np.minimum(1, t / .1) * np.clip((1.7 - t) / .5, 0, 1) * (.35 + .65 * np.abs(np.sin(2 * np.pi * 2.6 * t))) * .8, 1.8, .5)
    b = [(at, sweep(f, f * r, .07) * np.sin(np.pi * T(.07) / .07), .3) for at, f, r in ((0, 3200, 1.3), (.1, 3500, 1.25), (.2, 3300, 1.35), (.36, 4100, .8), (.45, 4000, .82))]; S['kus'] = verb(mix(.6, *b), .8, .3)
    # döngüler: uç uca eklenir
    def loop(x, f=.6): n = int(f * SR); y = x[:-n].copy(); k = np.linspace(0, 1, n); y[:n] = y[:n] * np.sqrt(k) + x[-n:] * np.sqrt(1 - k); return y
    t = T(9); S['ruzgar'] = loop(filt(noise(9), 200, 900) * (.55 + .3 * np.sin(2 * np.pi * t / 4.2) + .15 * np.sin(2 * np.pi * t / 1.7)) + filt(noise(9), 700, 1300, 3) * .25 * (.5 + .5 * np.sin(2 * np.pi * t / 5.3)))
    c = filt(noise(6), 90, 600) * .35; 
    for at in rng.uniform(0, 5.8, 60): i = int(at * SR); q = filt(noise(.03), 1200, 7000) * env(.03, .0005, 130) * rng.uniform(.3, 1.4); c[i:i + len(q)] += q
    S['ocak'] = loop(c, .3)
    return S

def wrap(L, d, verbd=2., w=.3, lp=4200):
    """Kusursuz döngü: taşan kuyruk başa eklenir"""
    n = int(d * SR); o = np.zeros(n + int(6 * SR))
    for at, x, g in L: i = int(at * SR); o[i:i + len(x)] += x * g if i + len(x) <= len(o) else 0
    o = verb(o, verbd, w, lp); y = np.zeros(n)
    for i in range(0, len(o), n): s = o[i:i + n]; y[:len(s)] += s
    return y
def gun():  # sakin köy ezgisi: lavta + flüt, 3/4, re dorian
    b = 60 / 104; bar = 3 * b; ch = ['D', 'D', 'C', 'G', 'D', 'F', 'C', 'A', 'F', 'C', 'G', 'D', 'F', 'G', 'A', 'D']; V = {'D': ('D3', 'A3', 'D4', 'F4'), 'C': ('C3', 'G3', 'C4', 'E4'), 'G': ('G2', 'D3', 'B3', 'D4'), 'F': ('F2', 'C3', 'A3', 'C4'), 'A': ('A2', 'E3', 'A3', 'C4')}; L = []
    for i, c in enumerate(ch):
        t = i * bar; v = V[c]
        for k, (o, n) in enumerate(((0, 0), (1, 2), (1.5, 3), (2, 1), (2.5, 2))): L.append((t + o * b + rng.uniform(0, .012), ks(hz(v[n]), 1.9, .45), .34 if o else .5))
        L += [(t, drum(82, .4, 11, .3), .28), (t + 2 * b, drum(120, .25, 18, .6), .12)]; L += [(t, strings(hz(v[1]), bar + .25, .4), .16), (t, strings(hz(v[2]), bar + .25, .4), .12)]
    m = [('A4', 2), ('G4', .5), ('F4', .5), ('E4', 1), ('F4', .5), ('G4', .5), ('A4', 1), ('G4', 2), ('E4', 1), ('D4', 3), ('F4', 1), ('A4', 1), ('D5', 1), ('C5', 2), ('A4', 1), ('G4', 1), ('A4', .5), ('G4', .5), ('E4', 1), ('E4', 3),
         ('C5', 2), ('D5', .5), ('C5', .5), ('A4', 1), ('G4', 1), ('E4', 1), ('D4', 1), ('G4', 1), ('B4', 1), ('A4', 3), ('F4', 1), ('G4', 1), ('A4', 1), ('B4', 1), ('A4', .5), ('G4', .5), ('E4', 1), ('C5', 1), ('B4', .5), ('G4', .5), ('A4', 1), ('D4', 3)]; t = 0
    for n, d in m: x = flute(hz(n), d * b * .97); L.append((t, x, .13)); L.append((t, ks(hz(n) * 2, 1.4, .7), .1)); t += d * b
    return wrap(L, len(ch) * bar)
def gece():  # gece savaşı: davullar + yaylı ostinato + boru
    b = 60 / 126; bar = 4 * b; ch = ['D', 'D', 'A#', 'C', 'D', 'D', 'F', 'A', 'D', 'D', 'A#', 'C', 'G', 'A#', 'A', 'A']; tr = {'D': ('D2', 'D3', 'A3', 'F3'), 'A#': ('A#1', 'A#2', 'F3', 'D3'), 'C': ('C2', 'C3', 'G3', 'E3'), 'F': ('F1', 'F2', 'C3', 'A3'), 'A': ('A1', 'A2', 'E3', 'C#4'), 'G': ('G1', 'G2', 'D3', 'A#3')}; L = []
    def cel(f): x = T(.2); return filt((((f * x) % 1) * 2 - 1 + ((f * 1.005 * x + .4) % 1) * 2 - 1) * env(.2, .006, 13), hi=1700) * .5
    for i, c in enumerate(ch):
        t = i * bar; v = [hz(n) for n in tr[c]]; pat = [1, 1, 2, 1, 3, 1, 2, 1]
        for k in range(8): L.append((t + k * b / 2, cel(v[pat[k]]), .5 if k % 4 == 0 else .36)); L.append((t + k * b / 2, cel(v[0] * 2), .26))
        L += [(t, strings(v[0], bar + .2, .1), .4), (t, strings(v[2], bar + .2, .3), .2), (t, strings(v[3], bar + .2, .3), .16)]
        for o, f, g in ((0, 52, 1), (1.5, 60, .6), (2, 52, .85), (3, 72, .55), (3.5, 66, .6)): L.append((t + o * b, drum(f, .7, 7, .5), g * .55))
        for k in range(8): L.append((t + k * b / 2, filt(noise(.05), 5000, 11000) * env(.05, .001, 80), .06 if k % 2 else .1))
        if i % 4 == 3: [L.append((t + (2 + k * .25) * b, drum(95 - k * 4, .3, 13, .6), .2 + k * .04)) for k in range(8)]
    for at, n, d in ((0, 'D4', 3), (3, 'E4', 1), (4, 'F4', 3), (7, 'E4', 1), (8, 'D4', 4), (12, 'C4', 2), (14, 'E4', 2), (32, 'A4', 3), (35, 'G4', 1), (36, 'F4', 4), (40, 'D4', 3), (43, 'F4', 1), (44, 'G4', 2), (46, 'E4', 2), (48, 'A#4', 4), (52, 'A4', 2), (54, 'F4', 2), (56, 'E4', 4), (60, 'C#4', 4)): L.append((at * b, horn(hz(n), d * b * .96, .7), .17)); L.append((at * b, horn(hz(n) / 2, d * b * .96, .5), .12))
    return wrap(L, len(ch) * bar, 1.6, .24)
def menu():  # açılış: yavaş arp, uzak rüzgâr
    b = 60 / 66; bar = 4 * b; ch = [('D2', 'A2', 'D3', 'F3', 'A3', 'E4'), ('A#1', 'F2', 'D3', 'F3', 'A3', 'C4'), ('F2', 'C3', 'F3', 'A3', 'C4', 'G4'), ('C2', 'G2', 'E3', 'G3', 'C4', 'D4'), ('D2', 'A2', 'D3', 'F3', 'A3', 'E4'), ('G2', 'D3', 'G3', 'A#3', 'D4', 'A4'), ('A#1', 'F2', 'D3', 'A3', 'D4', 'F4'), ('A1', 'E2', 'C#3', 'E3', 'A3', 'C#4')]; L = []
    for i, c in enumerate(ch):
        t = i * bar; [L.append((t + k * b / 2 + rng.uniform(0, .015), ks(hz(c[j]), 2.8, .35), .36)) for k, j in enumerate((0, 2, 3, 4, 5, 4, 3, 2))]; [L.append((t, strings(hz(c[j]), bar + .4, .9), g)) for j, g in ((0, .32), (1, .2), (3, .16), (4, .14))]
    for at, n, d in ((0, 'A4', 3), (3, 'G4', 1), (4, 'F4', 3), (7, 'E4', 1), (8, 'C5', 3), (11, 'A4', 1), (12, 'G4', 4), (16, 'A4', 2), (18, 'D5', 2), (20, 'C5', 1), (21, 'A#4', 1), (22, 'A4', 2), (24, 'F4', 2), (26, 'D4', 2), (28, 'E4', 4)): L.append((at * b, flute(hz(n), d * b * .97), .1))
    return wrap(L, len(ch) * bar, 2.8, .45)

def write(a):
    n, x, br, gain = a; x = x / (np.abs(x).max() + 1e-9) * gain
    if n in LOOPS: k = int(.2 * SR); x = np.concatenate([x[-k:], x, x[:k]])  # mp3 boşluğu döngüye girmesin: iki uçta pay (ses.js DONGU)
    else:  # sondaki sessizliği kırp
        i = np.nonzero(np.abs(x) > .002)[0]; x = x[:i[-1] + 1]; f = min(len(x), int(.02 * SR)); x[-f:] *= np.linspace(1, 0, f)
    p = tempfile.mktemp('.raw'); (np.clip(np.tanh(x * 1.05) / np.tanh(1.05), -1, 1) * 32000).astype('<i2').tofile(p); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', p, '-b:a', f'{br}k', os.path.join(OUT, n + '.mp3')], check=True); os.remove(p); return n, round(len(x) / SR, 2), os.path.getsize(os.path.join(OUT, n + '.mp3')) // 1024
LOOPS = {'gun', 'gece', 'menu', 'ruzgar', 'ocak'}
def job(k): return [(k, globals()[k](), 80, .85)] if k in ('gun', 'gece', 'menu') else [(n, x, 64, .9) for n, x in sfx().items()]
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    with Pool(4) as p:
        L = [q for r in p.map(job, ['gun', 'gece', 'menu', 'sfx'], 1) for q in r]; print(p.map(write, L))
