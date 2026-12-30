# Açık avuç: yeşil fon ayrılır, kaynak/el/avucac.webp ve site/kadro/el.json içindeki "avucac" yazılır.
# python araclar/avuc_ac.py [ham.png]   (ham verilmezse yalnız kaynak/el/avucac.webp pakete konur)
import sys, json, base64, numpy as np, cv2
from PIL import Image
if len(sys.argv) > 1:
    a = np.array(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    f = g - np.maximum(r, b); m = 1 - np.clip((f - 18) / 120, 0, 1); m = cv2.GaussianBlur(np.minimum(m, cv2.erode(m, np.ones((3, 3))) * .7 + m * .3), (0, 0), .7)
    a[..., 1] = np.minimum(g, np.maximum(r, b) + 4)   # kenarda yeşil kalmaz
    ic = (m > .9).astype(np.float32); w = cv2.GaussianBlur(ic, (0, 0), 3); d = cv2.GaussianBlur(a * ic[..., None], (0, 0), 3) / np.maximum(w, 1e-3)[..., None]; k = (ic < .5) & (w > .02); a[k] = d[k]
    Image.fromarray(np.dstack([np.clip(a, 0, 255), m * 255]).astype(np.uint8), 'RGBA').save('kaynak/el/avucac.webp', quality=84, method=6, alpha_quality=90)
j = json.load(open('site/kadro/el.json')); j['avucac'] = 'data:image/webp;base64,' + base64.b64encode(open('kaynak/el/avucac.webp', 'rb').read()).decode()
json.dump(j, open('site/kadro/el.json', 'w'), separators=(',', ':')); print(len(j['avucac']))
