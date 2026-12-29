# Tuvale yazılan sayılar için: Alegreya Sans'ın eş boylu rakamlarını 0-9 yerine koyan küçük yazı tipi (fonttools ve brotli ister)
# python3 tools/rakam.py
import os
from fontTools.ttLib import TTFont
from fontTools import subset
K = os.path.join(os.path.dirname(__file__), '..', 'font', '')
for w in (800, 900):
    f = TTFont(f'{K}alegreya-sans-latin-{w}-normal.woff2'); m = {}
    for r in f['GSUB'].table.FeatureList.FeatureRecord:
        if r.FeatureTag != 'lnum': continue
        for i in r.Feature.LookupListIndex:
            for s in f['GSUB'].table.LookupList.Lookup[i].SubTable: m.update(getattr(getattr(s, 'ExtSubTable', s), 'mapping', {}))
    for t in f['cmap'].tables:
        for c in range(48, 58):
            if c in t.cmap: t.cmap[c] = m.get(t.cmap[c], t.cmap[c])
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern']; o.name_IDs = [0, 1, 2, 13, 14]; s = subset.Subsetter(o); s.populate(unicodes=range(48, 58)); s.subset(f)
    for n in f['name'].names:
        if n.nameID == 1: n.string = 'Kor Rakam'
    f.save(f'{K}kor-rakam-{w}.woff2'); print(w, len(m), os.path.getsize(f'{K}kor-rakam-{w}.woff2'))
