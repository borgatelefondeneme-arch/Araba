# Doku atlaslarını üretir (KayKit renk paletleri, CC0). pack-models.mjs çağırır.
import sys
from PIL import Image
import colorsys
out, hexa, dung, hall, rogue, knight, mage, barb, skel = sys.argv[1:]
S = 512
def L(f): return Image.open(f).convert('RGB').resize((S, S), Image.LANCZOS)
def grad(im, cx, cy, top, bot, w=1):
    """8x4 palet hücresini yeni bir renk geçişiyle doldur"""
    x0 = cx * S // 8; y0 = cy * S // 4; cw = S // 8 * w; ch = S // 4
    for y in range(ch):
        t = y / (ch - 1); c = tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3))
        im.paste(c, (x0, y0 + y, x0 + cw, y0 + y + 1))
def shift(im, fn, cells):
    px = im.load()
    for cx, cy in cells:
        for x in range(cx * S // 8, (cx + 1) * S // 8):
            for y in range(cy * S // 4, (cy + 1) * S // 4):
                h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in px[x, y]]); h, l, s = fn(h, l, s)
                px[x, y] = tuple(int(max(0, min(1, v)) * 255) for v in colorsys.hls_to_rgb(h % 1, max(0, min(1, l)), max(0, min(1, s))))
    return im
W = Image.new('RGB', (S * 2, S * 2))
W.paste(L(hexa), (0, 0)); W.paste(L(dung), (S, 0)); W.paste(L(hall), (0, S)); W.paste(L(rogue), (S, S))
W.save(out + '/dunya.png', optimize=True)
C = Image.new('RGB', (S * 4, S * 2))
king = L(knight); soldier = L(knight)
allc = [(x, y) for x in range(8) for y in range(4)]
# asker: kırmızılar krallık mavisine döner
def toblue(h, l, s): return (.58, l * .95, s * .85) if (h < .05 or h > .9) and s > .35 else (h, l, s)
soldier = shift(soldier, toblue, allc)
kuz = L(rogue)
def dark(h, l, s): return (.62, l * .38, .22) if .25 < h < .55 and s > .2 else (h, l, s)
kuz = shift(kuz, dark, allc)
def frost(h, l, s):   # bordo kumaşlar gece moruna, kemikler hafif soğuğa
    if (h > .88 or h < .02) and s > .3: return (.8, l * .75, s * .55)
    return (h, l, s)
sk = shift(L(skel), frost, [(x, y) for x in range(8) for y in (0, 1, 2)])
def ice(h, l, s):
    if (h > .88 or h < .02) and s > .3: return (.95, l * .62, s * .8)
    if s < .2: return (.52, l * .9, .16)
    return (h, l, s)
skb = shift(L(skel), ice, [(x, y) for x in range(8) for y in (0, 1, 2)])
for i, t in enumerate([king, soldier, L(mage), L(barb), L(rogue), kuz, sk, skb]): C.paste(t, (i % 4 * S, i // 4 * S))
# boş dördüncü sıra: oyunda sonradan giydirilen renkler (js/kiyafet.js bu sırayla okur)
EK = ['5b3a26 2e1b12', 'c9a86a 86643a', '3a3230 1b1717', '7f8ea0 525f70', 'a27a4e 6b4a2c', '8f4a34 562a1f', 'b9462a 5e1c12', '96623a 553319',
      'f4ecd8 c9b48e', 'a9c0ba 4f7476', 'd2f6ff 4aa9cf', '3f7485 1a3547', '4f9be8 1f4f9a', '7d4fb0 3a2262', 'e9b64a a8701f', '6f5a48 41332a']
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
for i, e in enumerate(EK):
    a, b = map(rgb, e.split())
    for y in range(S // 4):
        t = y / (S // 4 - 1); C.paste(tuple(int(a[k] + (b[k] - a[k]) * t) for k in range(3)), (i * S // 8, S * 3 // 4 + y, (i + 1) * S // 8, S * 3 // 4 + y + 1))
C.save(out + '/karakter.png', optimize=True)
