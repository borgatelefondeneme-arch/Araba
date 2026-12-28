"""Piper ses modellerini tarayıcıda çalışan küçük biçime çevirir: site/ses-model/{kadin,erkek}.{bin,json}
Çalıştırma: pip install onnx==1.24.0 onnxruntime==1.32.0 numpy
            python3 kanca/araclar/ses_modeli.py [kadin] [erkek] [--cikis klasor] [--kaynak klasor]

Kaynak dosyalar Hugging Face'ten sabit sürümle iner (ses başına ~63 MB), sha256'sı tutmazsa durur. --kaynak verilirse indirilenler
orada saklanır ve yeniden kullanılır. Yapılan değişiklikler: süre çıkışı (`sure`), ses başına süre girişi (`hiz`), int8/fp16 ağırlıklar.
kadin: kartında MIT yazar ama eğitim kaydının kaynağı açıklanmamıştır; bu yüzden üretilen dosya depoya konmaz (bkz. ATIF.txt)."""
import argparse, hashlib, json, os, re, sys, tempfile, time, urllib.error, urllib.request
import numpy as np, onnx, onnxruntime as ort
from onnx import TensorProto as T, helper as H, numpy_helper as nh

HF = 'https://huggingface.co/'
SESLER = {
    'kadin': dict(ad='Ilkız', kok=HF + 'ilkeraktuna/piper-tts-tr-ilkiz-medium/resolve/ecf42bcc271974d000542f5868d81bbcf4e4ec0f/', dosya='ilkiz.onnx',
                  onnx='c8dbe6ea87210f2a4132efd53aaf6d548f187c756ca656dd7a20e8b251dd14c7', ayar='f6b72e99f239b180083edb87d70e5eb77fdede8a7454ac28d29eb996fdd8fa57',
                  bin='19722a9a147e103212fa9c57097e6e2d849755143718aaa403c14e91a96dd78f', json='9bfe98213c733648bc01527d9a9e04d3077b7f6fac222792d7b2ad9891dee920'),
    'erkek': dict(ad='Fahrettin', kok=HF + 'rhasspy/piper-voices/resolve/375a0fe641dea077c2a47b4e9a056d6da521eed3/tr/tr_TR/fahrettin/medium/', dosya='tr_TR-fahrettin-medium.onnx',   # v1.0.0
                  onnx='39081c47270180e8a0dfac69b07bf329fb6d039fcc1279dbe26c2daf2848b190', ayar='93741b234acc5f123430a0e343f619e01cfda6b1dc0970ee80bce7da22b1a09b',
                  bin='a31c6bee87a33de5bd3ec1176acb2bf84b3613dc4986d5d1471abd27713b715f', json='8d323b4355285decb8a646d1572f68c4707bfc85bc5692b21bacf83acff625ac'),
}
FP16 = re.compile(r'^(dp|dec)\.')   # int8'in bozduğu bölümler: süre kestirici ve ses üretici
SIMGE = " !,.:;?abcdefghijklmnopqrstuvwxyzæøœɔəɛɟɡɣɪɫɯɹɾʃʊʒˈˌːŋ^$_"


def ozet(yol):
    h = hashlib.sha256()
    with open(yol, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()


def indir(url, yol, beklenen):
    """sha256 denetimli indirme; hız sınırına takılırsa bekleyip yeniden dener"""
    if os.path.exists(yol) and ozet(yol) == beklenen: return
    for deneme in range(6):
        try:
            with urllib.request.urlopen(url, timeout=120) as r, open(yol + '.yarim', 'wb') as f:
                for b in iter(lambda: r.read(1 << 20), b''): f.write(b)
            break
        except (urllib.error.URLError, ConnectionError, TimeoutError) as e:
            if getattr(e, 'code', 0) in (401, 403, 404) or deneme == 5: raise
            time.sleep(15)
    if ozet(yol + '.yarim') != beklenen: os.remove(yol + '.yarim'); sys.exit(f'sha256 tutmadı, kullanılmadı: {url}')
    os.replace(yol + '.yarim', yol)


def cevir(giris, cikis, gecici):
    """ONNX -> süre çıkışlı, `hiz` girişli, küçük ağırlıklı ONNX"""
    m = onnx.load(giris); tavan = [n for n in m.graph.node if n.op_type == 'Ceil']; assert len(tavan) == 1
    m.graph.output.append(H.make_tensor_value_info(tavan[0].output[0], T.FLOAT, None))
    ek, sade = os.path.join(gecici, 'ek.onnx'), os.path.join(gecici, 'sade.onnx'); onnx.save(m, ek)
    o = ort.SessionOptions(); o.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC; o.optimized_model_filepath = sade
    ort.InferenceSession(ek, o, providers=['CPUExecutionProvider']); m = onnx.load(sade); g = m.graph
    # scales[1] (tek hız) yerine ses başına çarpan: hiz [1,1,T]
    ureten = {c: n for n in g.node for c in n.output}; carp = ureten[next(n for n in g.node if n.op_type == 'Ceil').input[0]]; assert carp.op_type == 'Mul'
    al = ureten[carp.input[1]]; assert al.op_type == 'Gather' and al.input[0] == 'scales'
    carp.input[1] = 'hiz'; g.node.remove(al); g.input.append(H.make_tensor_value_info('hiz', T.FLOAT, [1, 1, 'phonemes']))
    ad = {g.output[0].name: 'ses', g.output[1].name: 'sure'}
    for n in g.node:
        for l in (n.output, n.input):
            for i, x in enumerate(l):
                if x in ad: l[i] = ad[x]
    for x in g.output: x.name = ad[x.name]
    kullanan = {}
    for n in g.node:
        for i, x in enumerate(n.input): kullanan.setdefault(x, []).append((n.op_type, i))
    # ağırlıklar: Cast (fp16) ya da Cast + Mul (kanal başına int8). ORT açılışta fp32'ye katlar, hız değişmez
    yeni, sabit = [], []
    for t in g.initializer:
        if t.data_type != T.FLOAT or np.prod(t.dims) < 512: sabit.append(t); continue
        w = nh.to_array(t); k = kullanan.get(t.name, [('?', 0)])[0]
        if FP16.search(t.name): sabit.append(nh.from_array(w.astype(np.float16), t.name + '_y')); yeni.append(H.make_node('Cast', [t.name + '_y'], [t.name], to=T.FLOAT)); continue
        eksen = 1 if k[0] == 'ConvTranspose' else (w.ndim - 1 if k[0] == 'MatMul' and k[1] == 1 else 0)
        s = np.abs(w).max(axis=tuple(a for a in range(w.ndim) if a != eksen), keepdims=True) / 127; s[s == 0] = 1
        sabit += [nh.from_array(np.clip(np.round(w / s), -127, 127).astype(np.int8), t.name + '_q'), nh.from_array(s.astype(np.float32), t.name + '_o')]
        yeni += [H.make_node('Cast', [t.name + '_q'], [t.name + '_c'], to=T.FLOAT), H.make_node('Mul', [t.name + '_c', t.name + '_o'], [t.name])]
    d = list(g.node); del g.node[:]; g.node.extend(yeni + d); del g.initializer[:]; g.initializer.extend(sabit); del g.value_info[:]
    onnx.checker.check_model(m); onnx.save(m, cikis)


def dene(yol, kimlik):
    """Üretilen dosya açılıp kısa bir sözü seslendirebiliyor mu"""
    ids = [kimlik['^'], 0] + [k for c in 'mˈɛrhaba.' for k in (kimlik[c], 0)] + [kimlik['$']]; n = len(ids)
    ses, sure = ort.InferenceSession(yol, providers=['CPUExecutionProvider']).run(['ses', 'sure'], {
        'input': np.array([ids], np.int64), 'input_lengths': np.array([n], np.int64), 'scales': np.array([.4, 1, .4], np.float32), 'hiz': np.ones((1, 1, n), np.float32)})
    assert sure.size == n and ses.size == int(sure.sum()) * 256 and np.isfinite(ses).all() and np.abs(ses).max() > .05, 'üretilen model beklenen sesi vermedi'


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('sesler', nargs='*', help='kadin, erkek (boş: ikisi)')
    a.add_argument('--cikis', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site', 'ses-model')); a.add_argument('--kaynak'); a = a.parse_args()
    if set(a.sesler) - set(SESLER): sys.exit('bilinmeyen ses: ' + ' '.join(set(a.sesler) - set(SESLER)))
    os.makedirs(a.cikis, exist_ok=True)
    with tempfile.TemporaryDirectory() as gecici:
        kaynak = a.kaynak or gecici; os.makedirs(kaynak, exist_ok=True)
        for ad in a.sesler or SESLER:
            s = SESLER[ad]; model = os.path.join(kaynak, s['dosya']); indir(s['kok'] + s['dosya'], model, s['onnx']); indir(s['kok'] + s['dosya'] + '.json', model + '.json', s['ayar'])
            with open(model + '.json', encoding='utf8') as f: j = json.load(f)
            kimlik = {c: v[0] for c, v in j['phoneme_id_map'].items() if len(v) == 1 and c in SIMGE}
            ara = os.path.join(gecici, ad); cevir(model, ara + '.bin', gecici); dene(ara + '.bin', kimlik)
            with open(ara + '.json', 'w', encoding='utf8') as f: json.dump({'ad': s['ad'], 'oran': j['audio']['sample_rate'], 'adim': 256, 'dil': 'tr', 'kimlik': kimlik}, f, ensure_ascii=False)
            for u in ('bin', 'json'):
                ayni = ozet(f'{ara}.{u}') == s[u]; hedef = os.path.join(a.cikis, f'{ad}.{u}')
                with open(f'{ara}.{u}', 'rb') as k, open(hedef, 'wb') as h: h.write(k.read())
                print(os.path.normpath(hedef), os.path.getsize(hedef), 'bayt', 'sha256 aynı' if ayni else 'UYARI: sha256 yayındakinden farklı (onnx/onnxruntime sürümü farklı olabilir); tts_test.mjs ile sınayın')
            if os.path.getsize(ara + '.bin') > 30e6: sys.exit('dosya 30 MB sınırını aşıyor')


if __name__ == '__main__': main()
