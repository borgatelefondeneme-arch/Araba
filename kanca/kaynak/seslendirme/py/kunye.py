import json,re
K='/tmp/claude-0/s/466198932768/scratchpad/seslendirme/'; O=json.load(open(K+'ref/olcu.json'))
AD=dict(Nine='Nermin'); s=''
for k,v in O.items(): s+=f"- {AD.get(k,k)}: {re.match(r'[(](.*?)[)]',v['istem'])[1]}\n"
open('/home/user/Araba/kanca/site/ses/KUNYE.txt','w').write(open(K+'KUNYE.txt').read().replace('@@SESLER@@\n',s))
