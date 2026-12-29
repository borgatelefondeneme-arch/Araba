import json
K={
'Defne':(["A Turkish woman in her late twenties with a low, slightly husky alto voice. Dry, guarded, understated, as if hiding a wound. Natural film acting, close microphone, quiet room.",
          "Young adult woman, 28, low-pitched warm but dry voice, a little tired, holds her feelings back, speaks plainly and quietly, realistic drama performance"],
  "Ben iyiyim, merak etme. Akşam eve geçerim, bir çay koyarım, sonra da yatarım. Kimseye bir şey anlatmak zorunda değilim."),
'Nalan':(["A Turkish lady in her late fifties, well-off and elegant, composed mature voice of medium-high pitch, warm on the surface, measured pace, polished diction, realistic drama acting, quiet room",
          "Mature woman, 58, refined and motherly, clear medium-pitched voice with a slight age to it, smooth, soothing, controlled, a hint of worry underneath"],
  "Canım benim, sen hiç üzülme. Her şeyin bir yolu bulunur. Ben yarın sabah erkenden gelirim, beraber oturur, güzelce konuşuruz."),
'Deniz':(["A woman of 37 with a very deep, dark contralto voice. Very calm, quiet, slow and even, almost no emotion on the surface, intimate close microphone, realistic drama acting",
          "Adult woman, low-pitched dark smoky voice, soft-spoken, unhurried, steady and grave, speaks at low volume with quiet certainty"],
  "Acelem yok, beklerim. Yıllardır bekledim zaten. Siz ne zaman isterseniz, o zaman konuşuruz. Ben bir yere gitmiyorum."),
'Nine':(["An elderly Turkish woman, 75 years old, aged slightly raspy voice with a subtle tremor, unhurried, shrewd, dry sense of humour, realistic film acting, quiet room",
          "Old grandmother, seventy-five, low-pitched weathered grainy voice, slow and self-assured, wise, wry, matriarch who never raises her voice"],
  "Evladım, ben bu dükkânı tek tezgâhla açtım. Düğmeyi düğmeden, insanı insandan ayırmayı orada öğrendim. Otur hele, çayını iç."),
'Mert':(["A Turkish man, 28, light quick baritone voice, charming con man, lively, playful, a smile in the voice, fast talker, natural comedy acting, quiet room",
          "Young adult man in his late twenties, bright energetic medium-pitched voice, persuasive, cheeky and likeable, speaks briskly"],
  "Abi bak, şimdi beni iyi dinle. İş çok basit, iki günde hallederiz. Sen bana güven, gerisini hiç düşünme. Olur mu, anlaştık mı?"),
'Handan':(["A Turkish businesswoman, 45, crisp clear medium-high voice, icy politeness, precise articulation, cool and superior, restrained smile, realistic drama acting, quiet room",
          "Woman in her mid forties, elegant cold executive, clean bright voice, courteous but chilling, controlled and exact"],
  "Zahmet ettiniz, teşekkür ederim. Evrakları masaya bırakabilirsiniz. Geri kalanını ben kendim hallederim. Size de iyi akşamlar dilerim."),
'Cemre':(["A young Turkish woman, 26, bright lively higher-pitched voice, cheeky and street-smart neighbourhood cook, warm, quick, a grin in the voice, natural romantic comedy acting, quiet room",
          "Young woman in her mid twenties, spirited, playful, clear high voice with a bit of attitude, talks like someone raised on the street, friendly and bold"],
  "Dede, sen karışma, ocağın başında ben varım. Tuzunu da ben atarım, suyunu da. Yanarsa da ben yakarım, tamam mı?"),
'Yusuf':(["A Turkish man, 32, deep low bass-baritone voice, soft-spoken, gentle, restrained, says little and holds the rest back, intimate close microphone, romantic drama acting",
          "Man in his early thirties, very deep warm velvety voice, quiet, slow, calm, tender but reserved"],
  "Acele etme, ben buradayım. Çayın soğumadan iç. Konuşmak istersen dinlerim. İstemezsen de olur, öyle otururuz."),
'Halil':(["An elderly Turkish man, 75, gravelly hoarse aged voice, stubborn retired master cook, gruff, a bit breathless, realistic drama acting, quiet room",
          "Old grandfather, seventy-five, rough raspy weathered voice, grumpy and proud with a soft heart, speaks in short firm phrases"],
  "Ben bu ocağın başında elli sene durdum evladım. Kimseden de akıl almadım. Et öyle pişmez, böyle pişer, o kadar."),
}
J=[]
for ad,(ps,m) in K.items():
    for pi,p in enumerate(ps):
        for k in range(4): J.append(dict(id=f'{ad}_{pi}{k}',metin=f'({p}){m}',soz=m,tohum=1000*pi+k+1,cfg=2.0,ust=int((len(m)/8+3)*6.25)))
json.dump(J,open('/tmp/claude-0/s/466198932768/scratchpad/seslendirme/kadro_isler.json','w'),ensure_ascii=False); print(len(J),J[0]['ust'])
