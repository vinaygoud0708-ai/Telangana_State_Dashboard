import pickle, base64, sys
R=pickle.load(open('/tmp/w/cmp/R.pkl','rb'))
AVG=35003674/179
f=lambda n:f'{n:,.0f}'
def inr(n):
    s=str(int(round(n))); 
    if len(s)<=3: return s
    a,b=s[:-3],s[-3:]; out=''
    while len(a)>2: out=','+a[-2:]+out; a=a[:-2]
    return a+out+','+b
CSS=open('/tmp/w/all/build04.py').read().split("CSS='''")[1].split("'''")[0]
img=lambda fn:'data:image/jpeg;base64,'+base64.b64encode(open(fn,'rb').read()).decode()
TE={'Kuntala':'కుంటాల','Sarangapur':'సారంగాపూర్','Narsapur G':'నర్సాపూర్ (G)','Dilawarpur':'దిలావర్‌పూర్','Lokeshwaram':'లోకేశ్వరం','Basar':'బాసర','Soan':'సోన్','Mudhole (Ashta)':'అష్ట గ్రామం','Bhainsa':'భైంసా','Kubeer':'కుబీర్','Tanoor':'తానూర్','Mudhole (rest)':'ముధోల్ (అష్ట తప్ప)','Mudhole':'ముధోల్','Nirmal':'నిర్మల్ టౌన్','Nirmal Rural E':'నిర్మల్ రూరల్ (తూర్పు)','Nirmal Rural W':'నిర్మల్ రూరల్ (పడమర)','Laxmanchanda':'లక్ష్మణచాంద','Mamda':'మామడ','Utnur':'ఉట్నూర్','Pembi':'పెంబి','Kaddampeddur':'కడెం','Khanapur':'ఖానాపూర్','Dasturabad':'దస్తురాబాద్','Sirikonda':'సిరికొండ','Talamadugu':'తలమడుగు','Gudihathnur':'గుడిహత్నూర్','Bazarhathnoor':'బజార్‌హత్నూర్','Boath + Sonala':'బోథ్ + సొనాల','Ichoda':'ఇచ్చోడ','Neradigonda':'నేరడిగొండ','Bheempoor':'భీంపూర్','Tamsi':'తాంసి','Adilabad Urban':'ఆదిలాబాద్ అర్బన్','Mavala':'మావల','Bhoraj + Jainad + Sathnala':'జైనథ్ + భోరజ్ + సాత్నాల','Bela':'బేల','Adilabad Rural':'ఆదిలాబాద్ రూరల్','Gadiguda':'గాదిగూడ','Narnoor':'నార్నూర్','Inderavelly':'ఇంద్రవెల్లి','Wankidi':'వాంకిడి','Asifabad':'ఆసిఫాబాద్','Jainoor':'జైనూర్','Kerameri':'కెరమెరి','Lingapur':'లింగాపూర్','Sirpur U':'సిర్పూర్ (U)','Jannaram':'జన్నారం','Kasipet':'కాసిపేట','Luxettipet':'లక్సెట్టిపేట','Dandepalle':'దండేపల్లి','Bheemaram':'భీమారం','Bheemini':'భీమిని','Jaipur':'జైపూర్','Kannepalli':'కన్నెపల్లి','Nennel':'నెన్నెల','Tandur':'తాండూర్','Rebbena':'రెబ్బెన','Tiryani':'తిర్యాణి','Mancherial':'మంచిర్యాల','Hajipur':'హాజీపూర్','Naspur':'నస్పూర్','Bellampalle':'బెల్లంపల్లి','Mandamarri':'మందమర్రి','Kouthala':'కౌటాల','Chintalamanepally':'చింతలమానేపల్లి','Sirpur T':'సిర్పూర్ (T)','Kagaznagar':'కాగజ్‌నగర్','Chennur':'చెన్నూర్','Kotapalle':'కోటపల్లి','Vemanpalle':'వేమనపల్లి','Bejjur':'బెజ్జూర్','Dahegaon':'దహెగాం','Penchikalpet':'పెంచికల్‌పేట'}
SN={'Sarangapur–Basar (AMR side)':'సారంగాపూర్–బాసర (AMR వైపు)','AMR':'AMR సీటు','Bhainsa':'భైంసా','Nirmal Town':'నిర్మల్ టౌన్','Khanapur–Utnoor':'ఖానాపూర్–ఉట్నూర్','Boath':'బోథ్','Adilabad':'ఆదిలాబాద్','Jainad–Narnoor':'జైనథ్–నార్నూర్','Jainad–Indervelly':'జైనథ్–ఇంద్రవెల్లి','Asifabad–Jainoor':'ఆసిఫాబాద్–జైనూర్','Luxettipet–Jannaram':'లక్సెట్టిపేట–జన్నారం','Tandur–Chennur west':'తాండూర్–రెబ్బెన–జైపూర్','Mancherial':'మంచిర్యాల','Bellampalli–Mandamarri':'బెల్లంపల్లి–మందమర్రి','Kagaznagar':'కాగజ్‌నగర్','Chennur–Kotapalle':'చెన్నూర్–కోటపల్లి','Asifabad–Bellampalli':'ఆసిఫాబాద్–బెల్లంపల్లి','Sirpur':'సిర్పూర్','Jainoor–Kerameri':'జైనూర్–కెరమెరి','Chennur':'చెన్నూర్','Luxettipet':'లక్సెట్టిపేట'}
DT={'Adilabad':'ఆదిలాబాద్','Kumurambheem Asifabad':'ఆసిఫాబాద్','Mancherial':'మంచిర్యాల','Nirmal':'నిర్మల్'}
def res(r,k):
    if k in r['st2']: return 'ST'
    if k in r['sc2']: return 'SC'
    if k in r['st3']: return 'ST*'
    if k in r['sc3']: return 'SC*'
    return ''
def table(c):
    r=R[c]; o='<table class=cmp style="font-size:8pt;line-height:1.25"><tr><th>#</th><th>సీటు</th><th>మండలాలు</th><th>జనాభా</th><th>సగటుతో తేడా</th><th>SC %</th><th>ST %</th><th>ముస్లిం % (అంచనా)</th><th>మిగతా OBC+OC %<br><span class=sm>(ముస్లిం కాని)</span></th><th>జిల్లా</th><th>రిజర్వేషన్</th></tr>'
    for k,s in enumerate(r['S']):
        d=(s['pop']/AVG-1)*100; sc=s['sc']/s['pop']*100; st=s['st']/s['pop']*100
        bad=' class=b' if abs(d)>10 else ''
        cr=' class=b' if len(s['dists'])>1 else ''
        rr=res(r,k); mu=s['mus']/s['pop']*100
        o+=f"<tr><td>{k+1}</td><td><b>{SN.get(s['name'],s['name'])}</b>{'<br><span class=sm>PC-1</span>' if k<7 else '<br><span class=sm>PC-2</span>'}</td><td style='font-size:7.4pt'>{', '.join(TE.get(m,m) for m in s['mandals'])}</td><td>{inr(s['pop'])}</td><td{bad}>{d:+.1f}%</td><td>{sc:.1f}</td><td>{st:.1f}</td><td>{mu:.1f}</td><td>{100-sc-st-mu:.1f}</td><td{cr}>{' + '.join(DT[x] for x in s['dists'])}</td><td><b>{rr or 'జనరల్'}</b></td></tr>"
    return o+'</table><div class=sm>SC / ST = 2 సీట్లు వచ్చినా 3 వచ్చినా రిజర్వ్; SC* / ST* = 3 సీట్లు వస్తేనే. SC + ST + ముస్లిం + మిగతా OBC+OC = 100%. ఎరుపు గడి = ±10% దాటింది లేదా జిల్లా సరిహద్దు దాటింది.</div>'
X='''<style>table.cmp{border-collapse:collapse;width:100%} table.cmp td,table.cmp th{border:1px solid #ccc;padding:2.5px 4px;vertical-align:top} table.cmp th{background:#f3eee6;color:#222;text-align:left} td.g{background:#dff3df} td.b{background:#fde0e0} .box{border:1px solid #c9a227;background:#fff8e1;padding:5px 8px;border-radius:4px}</style>'''
r5,r6=R['ADB179-05'],R['ADB179-06']
H=[]
H.append(f'''<div class="pg txt" style="padding:6mm 9mm;font-size:9.4pt;line-height:1.45">{X}<h1 style="font-size:15pt">ADB13-01 (13 సీట్ల కూర్పు) నుండి రెండు కొత్త కూర్పులు: ADB179-05, ADB179-06</h1>
<div class=sub>ప్రాథమిక అధ్యయనం · 8 డిసెంబర్ 2026 · ఉమ్మడి ఆదిలాబాద్ ఒకే యూనిట్, 179 సీట్ల లెక్క (14 సీట్లు, సగటు 1,95,551, ±10% = 1,75,996–2,15,106)</div>
<table class=cmp style="font-size:9pt"><tr><th style="width:22%">అంశం</th><th>ADB13-01<br><span class=sm>ఫోటోలలోని 13 సీట్ల కూర్పు</span></th><th>ADB179-05<br><span class=sm>ADB13-01 పడమర 7 + తూర్పు 7 కొత్తగా</span></th><th>ADB179-06<br><span class=sm>14 సీట్లు మొత్తం కొత్తగా</span></th></tr>
<tr><th>సీట్ల సంఖ్య</th><td class=b>13 (14 రావాలి)</td><td class=g>14</td><td class=g>14</td></tr>
<tr><th>±10% దాటిన సీట్లు</th><td class=b>4 (ఒకటి +42.9%)</td><td class=b>1: బోథ్ +10.4% (ADB13-01 పడమర సీటు, 687 మంది ఎక్కువ)</td><td class=g>0 (గరిష్ఠ తేడా {r6['maxdev']:.1f}%)</td></tr>
<tr><th>AMR వైపు సీటు</th><td>సారంగాపూర్–బాసర; నిర్మల్ రూరల్ టౌన్‌తో</td><td>అదే సీటు ({inr(r5['S'][0]['pop'])}); నిర్మల్ రూరల్ టౌన్‌తో</td><td class=g>నిర్మల్ రూరల్ మొత్తం + సారంగాపూర్, లోకేశ్వరం, నర్సాపూర్, ముధోల్, బాసర ({inr(r6['S'][0]['pop'])}); టౌన్ లేదు</td></tr>
<tr><th>AMR సీటు SC % (14లో స్థానం)</th><td>16.9% (13లో 6వ)</td><td class=g>{r5['S'][0]['sc']/r5['S'][0]['pop']*100:.1f}% ({r5['amr_scrank']}వ) → జనరల్</td><td class=g>{r6['S'][0]['sc']/r6['S'][0]['pop']*100:.1f}% ({r6['amr_scrank']}వ) → జనరల్</td></tr>
<tr><th>AMR సీటు సుమారు ఆధిక్యం 2023 / 2024*</th><td>+27.7 / +30.6</td><td>{r5['S'][0]['v'][0]:+.1f} / {r5['S'][0]['v'][1]:+.1f}</td><td>{r6['S'][0]['v'][0]:+.1f} / {r6['S'][0]['v'][1]:+.1f}</td></tr>
<tr><th>SC సీట్లు</th><td class=b>కాగజ్‌నగర్, బెల్లంపల్లి, చెన్నూర్ అని గుర్తు – కాగజ్‌నగర్ తప్పు; మిగతా రెండూ పక్కపక్కనే</td><td>చెన్నూర్–కోటపల్లి, బెల్లంపల్లి–మందమర్రి (దూరంగా ✔). <span style="color:#b00">3 అయితే తాండూర్–రెబ్బెన–జైపూర్: రెండింటినీ ఆనుకుని ఉంది ✘</span></td><td class=g>చెన్నూర్, ఆసిఫాబాద్–బెల్లంపల్లి; 3 అయితే లక్సెట్టిపేట – మూడూ దూరంగా ✔</td></tr>
<tr><th>ST సీట్లు</th><td class=b>ఖానాపూర్–ఉట్నూర్, జైనథ్–నార్నూర్ అని గుర్తు – ఆసిఫాబాద్–జైనూర్ (34.8%) ఖానాపూర్ కంటే ముందు</td><td>ఆసిఫాబాద్–జైనూర్, జైనథ్–నార్నూర్; 3 అయితే ఖానాపూర్–ఉట్నూర్</td><td>జైనూర్–కెరమెరి, జైనథ్–ఇంద్రవెల్లి; 3 అయితే బోథ్</td></tr>
<tr><th>జిల్లా సరిహద్దు దాటే సీట్లు</th><td class=g>3</td><td class=g>{r5['cross']}</td><td>{r6['cross']} (పడమర 1, తూర్పు 4)</td></tr>
<tr><th>సీటు లోపల రోడ్డు లేని మండల జతలు</th><td>4</td><td>{r5['noroad']}</td><td>{r6['noroad']}</td></tr>
<tr><th>సీట్లు ఒక్క ముక్కగా</th><td class=b>ఆదిలాబాద్ సీటు: మావల చిన్న ముక్క విడిగా</td><td class=b>అదే (ADB13-01 పడమర సీటు)</td><td class=g>✔ అన్నీ ఒక్క ముక్క</td></tr>
<tr><th>పార్లమెంట్ (7 + 7)</th><td colspan=3>05, 06 రెండింటిలోనూ ఒకటే: <b>PC-1 (సీట్లు 1–7, AMR సీటు ఇందులో) → జనరల్</b> (SC 14.6%, ST 21.5%); <b>PC-2 (సీట్లు 8–14) → SC అయ్యే అవకాశం ఎక్కువ</b> (SC 21.2%); ST పార్లమెంట్ రాదు. ADB13-01 లో తూర్పున 6 సీట్లే ఉన్నాయి, కాబట్టి దానికి 7+7 పార్లమెంట్ కుదరదు. వివరణ 2వ పేజీలో.</td></tr>
</table>
<div class=sm style="margin-top:4px">* సుమారు ఆధిక్యం = BJP % − తర్వాతి పార్టీ %, నిర్మల్ మండలాల ఫారం 20 మొత్తాల నుండి. బూత్ స్థాయి పూర్తి విశ్లేషణ ఇంకా చేయలేదు; మిగతా సీట్లకు ఓట్ల అంచనా ఇవ్వలేదు.</div>
<div class=box style="margin-top:6px"><b>ముఖ్యమైన విషయం:</b> తూర్పు భాగాన్ని మొత్తం మండలాలతో 6,366 రకాలుగా విభజించవచ్చు. ADB13-01 కాగజ్‌నగర్ (4 మండలాలు), మంచిర్యాల (3 మండలాలు) సీట్లు రెండూ ఉంచేవి 219. వాటిలో 3 SC సీట్లు దూరంగా ఉండేవి <b>ఒక్కటీ లేవు</b>; 2 SC సీట్లు దూరంగా ఉండేవి 19 మాత్రమే – వాటిలో మంచిది ADB179-05. మీ నియమం (2 అయినా 3 అయినా SC దూరంగా) పాటించే తూర్పు కూర్పులు మొత్తం 9 మాత్రమే – వాటిలో ఉత్తమమైనది ADBN-02 తూర్పు భాగం; అదే ADB179-06లో వాడాను.</div></div>''')
import sys; sys.path.insert(0,'/tmp/w/pc'); from pcpage import pcpage
H.append(pcpage(X,['ADB179-05','ADB179-06']))
CAP={'ADB179-05':'ADB13-01 పడమర 7 సీట్లు (మార్పు లేదు) + తూర్పు 7 కొత్తగా: ADB13-01 కాగజ్‌నగర్, మంచిర్యాల సీట్లు ఉంచి',
'ADB179-06':'14 సీట్లు కొత్తగా: AMR = నిర్మల్ రూరల్ + సారంగాపూర్ వైపు; పడమర 1 సీటే జిల్లా దాటుతుంది; తూర్పు = SC దూరంగా ఉండే ఉత్తమ కూర్పు'}
NOTE={'ADB179-05':'''<b>గమనించాల్సిన లోపాలు:</b><br>
1. 3 SC సీట్లు వస్తే: 3వ SC సీటు (10, తాండూర్–రెబ్బెన–జైపూర్) రెండు SC సీట్లనూ ఆనుకుని ఉంది – మీ నియమానికి విరుద్ధం. కాగజ్‌నగర్, మంచిర్యాల సీట్లు ఉంచితే ఇది తప్పదు.<br>
2. సీటు 10 చాలా పొడవు: తిర్యాణి నుండి జైపూర్ వరకు 8 మండలాలు. సీటు 14 (చెన్నూర్–కోటపల్లి) బెజ్జూర్, దహెగాం వరకు సాగుతుంది – దహెగాం–వేమనపల్లి (అడవి), దహెగాం–పెంచికల్‌పేట (పెద్దవాగు) మధ్య రోడ్డు లేదు.<br>
3. రోడ్డు లేని జతలు ఇంకా: కాసిపేట–లక్సెట్టిపేట (సీటు 9), ఉట్నూర్–సిరికొండ (సీటు 4).<br>
4. ADB13-01 పడమర సీట్లలోని లోపాలు అలాగే ఉన్నాయి: బోథ్ +10.4% (687 మంది ఎక్కువ – ఒక గ్రామం మార్చాలి), ఆదిలాబాద్ సీటులో మావల చిన్న ముక్క (10 చ.కి.మీ.) బోథ్ సీటు మధ్యలో విడిగా ఉంది. AMR వైపు సీటులో నిర్మల్ రూరల్ లేదు (అది టౌన్ సీటులో).<br>
<b>మంచి విషయాలు:</b> జిల్లా సరిహద్దు దాటే సీట్లు 3 మాత్రమే; AMR వైపు సీటు జనరల్ (7వ స్థానం); బాసర–లోకేశ్వరం అష్ట గ్రామం ద్వారా (ADBN-03 లాగే).''',
'ADB179-06':'''<b>ఏం మార్చాను, ఎందుకు:</b><br>
1. పడమర 7: నిర్మల్ రూరల్ + సారంగాపూర్ వైపు, టౌన్ లేకుండా, SC కాని AMR సీటు ఉండే 1,196 కూర్పుల్లో జిల్లా సరిహద్దు దాటే సీటు ఒక్కటే (ఖానాపూర్–ఉట్నూర్, ADB13-01 లాగే) ఉన్నవాటిలో ఉత్తమమైనది. బాసర ముధోల్‌తోనే.<br>
2. తూర్పు 7: 3 SC సీట్లు దూరంగా ఉండేవి 9 కూర్పులే; వాటిలో ఉత్తమమైనది (ADBN-02 తూర్పు భాగం). ADB13-01 కాగజ్‌నగర్, మంచిర్యాల సీట్లు ఈ 9లో దేనిలోనూ కుదరవు.<br>
3. బోథ్ సీటు ఇప్పుడు ±10% లోపు, ఆదిలాబాద్ సీటు ఒక్క ముక్క (తలమడుగు కలిపి).<br>
<b>మిగిలిన లోపాలు:</b> రోడ్డు లేని జతలు: భీంపూర్–జైనథ్ (సీటు 6); దహెగాం–వేమనపల్లి, దహెగాం–పెంచికల్‌పేట (సిర్పూర్); వాంకిడి–కెరమెరి, కాసిపేట–తిర్యాణి (జైనూర్–కెరమెరి); కాగజ్‌నగర్–భీమిని, కోటపల్లి–నెన్నెల (కాగజ్‌నగర్). 3వ SC (లక్సెట్టిపేట 23.1%) తేడా కాగజ్‌నగర్ (22.5%) కంటే 0.6 పాయింట్లే. ఖానాపూర్ ST కాదు (35.5%, బోథ్ 36.3% కంటే తక్కువ).'''}
for c in ['ADB179-05','ADB179-06']:
    H.append(f'''<div class="pg map"><img src="{img('/tmp/w/n56/map_'+c+'.jpg')}"><div class=t style="left:6mm;right:auto;bottom:14mm;max-width:125mm">{c}<span>{CAP[c]}</span></div></div>''')
    H.append(f'''<div class="pg txt" style="padding:5mm 7mm;font-size:9pt;line-height:1.4">{X}<h2>{c}: 14 సీట్ల వివరాలు</h2>{table(c)}<div class=box style="margin-top:4px;font-size:8.3pt;line-height:1.3">{NOTE[c]}</div></div>''')
open('/tmp/n56.html','w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>'+''.join(H)+'</body></html>')
print('ok')
