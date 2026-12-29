"""dizilerin eksiklerini say; yeni tamamlanan dizi için bir kez 'DIZI TAMAM' yaz"""
import json,os,time
K='/tmp/claude-0/s/466198932768/scratchpad/seslendirme/'; V='/home/user/Araba/kanca/site/vitrin/'
G=set(json.load(open(K+'tamam.json'))) if os.path.exists(K+'tamam.json') else set()
for d in ('sahte-torun','sesli-mesaj','yarim-tarif','eksi-bir','kareli-defter'):
    D=json.load(open(V+d+'.json')); e=[]; n=0
    for b in ('1','1a','1b'):
        for i,p in enumerate(D['bolumler'][b]['planlar']):
            if p.get('soz'):
                n+=1
                if i not in D.get('sesli',{}).get(b,[]): e.append(f'{b}_{i}')
    print(time.strftime('%T'),d,f'{n-len(e)}/{n}','eksik',e)
    if not e and d not in G: G.add(d); print('DIZI TAMAM',d)
json.dump(sorted(G),open(K+'tamam.json','w'))
