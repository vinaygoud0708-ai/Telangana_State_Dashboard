import json, base64, html
F=json.load(open('/tmp/w/final.json')); acs=F['acs']; pcs=F['pcs']
ORDER=['Adilabad','Nizamabad','Karimnagar','Medak','Hyderabad','Rangareddy','Mahbubnagar','Nalgonda','Warangal','Khammam']
TE={'Adilabad':'ఆదిలాబాద్','Nizamabad':'నిజామాబాద్','Karimnagar':'కరీంనగర్','Medak':'మెదక్','Hyderabad':'హైదరాబాద్','Rangareddy':'రంగారెడ్డి','Mahbubnagar':'మహబూబ్‌నగర్','Nalgonda':'నల్గొండ','Warangal':'వరంగల్','Khammam':'ఖమ్మం'}
POPE={'Adilabad':2741239,'Hyderabad':3943323,'Karimnagar':3777582,'Khammam':2607066,'Mahbubnagar':4053028,'Medak':3033288,'Nalgonda':3488809,'Nizamabad':2545249,'Rangareddy':5296741,'Warangal':3517349}
SCQ={'Adilabad':2.53,'Hyderabad':1.29,'Karimnagar':3.68,'Khammam':2.28,'Mahbubnagar':3.68,'Medak':2.79,'Nalgonda':3.31,'Nizamabad':1.92,'Rangareddy':3.38,'Warangal':3.15}
def img(p): return 'data:image/jpeg;base64,'+base64.b64encode(open(p,'rb').read()).decode()
def f(n): 
    s=str(int(round(n))); 
    if len(s)<=3: return s
    last=s[-3:]; rest=s[:-3]; parts=[]
    while len(rest)>2: parts.insert(0,rest[-2:]); rest=rest[:-2]
    if rest: parts.insert(0,rest)
    return ','.join(parts)+','+last
RES={'SC':'<b class="sc">SC</b>','ST':'<b class="st">ST</b>','GEN':'జనరల్'}
fnt=base64.b64encode(open('/tmp/font/package/files/noto-sans-telugu-telugu-400-normal.woff2','rb').read()).decode()
fntb=base64.b64encode(open('/tmp/font/package/files/noto-sans-telugu-telugu-700-normal.woff2','rb').read()).decode()
css=f'''@font-face{{font-family:T;src:url(data:font/woff2;base64,{fnt})}}@font-face{{font-family:T;font-weight:700;src:url(data:font/woff2;base64,{fntb})}}
@page{{size:297mm 210mm;margin:0}} body{{margin:0;font-family:T,'Noto Sans',sans-serif;color:#222}}
.pg{{width:297mm;height:210mm;box-sizing:border-box;padding:9mm 11mm;page-break-after:always;position:relative;overflow:hidden}}
.code{{position:absolute;top:4mm;right:11mm;font-size:9pt;color:#b00;font-weight:700}}
.pn{{position:absolute;bottom:4mm;right:11mm;font-size:8pt;color:#888}}
h1{{font-size:19pt;margin:0 0 3mm}} h2{{font-size:14pt;margin:0 0 2.5mm;color:#123}} p,li{{font-size:10pt;line-height:1.45;margin:1mm 0}}
table{{border-collapse:collapse;width:100%}} td,th{{border:1px solid #bbb;padding:1.1mm 1.6mm;font-size:8.4pt;vertical-align:top}} th{{background:#eef2f7}}
.sm td{{font-size:7.2pt;padding:.7mm 1.2mm}} .sc{{color:#c55a00}} .st{{color:#1d6b4f}} .amr{{background:#fff3c4}}
.map{{width:100%;height:178mm;object-fit:contain}} .box{{border:1px solid #d6dbe3;background:#f7f9fc;padding:2.5mm 4mm;border-radius:2mm;margin:2mm 0}}
.two{{display:flex;gap:6mm}} .two>div{{flex:1}} .r{{text-align:right}}'''
pages=[]; PN=[0]
def page(body):
    PN[0]+=1; pages.append(f'<div class="pg"><div class="code">TS179-01</div>{body}<div class="pn">పేజీ {PN[0]}</div></div>')
amr=acs[0]; pc1=[p for p in pcs if p['no']==1][0]
stp=sorted(pcs,key=lambda p:-p['st']); scp=sorted([p for p in pcs if p['res']!='ST'],key=lambda p:-p['sc'])
cross=sum(1 for o in acs if len(o['nds'])>1)
# summary rows
rows=''
for e in ORDER:
    L=[o for o in acs if o['ed']==e]; k=len(L)
    pcn=sorted(set(o['pc'] for o in L))
    rows+=f"<tr><td>{TE[e]}</td><td class=r>{f(POPE[e])}</td><td class=r>{k}</td><td class=r>{f(POPE[e]/k)}</td><td class=r>{sum(o['res']=='SC' for o in L)} <span style='color:#888'>({SCQ[e]})</span></td><td class=r>{sum(o['res']=='ST' for o in L)}</td><td>{', '.join(str(x) for x in pcn)}</td></tr>"
rows+=f"<tr><th>మొత్తం</th><th class=r>3,50,03,674</th><th class=r>179</th><th class=r>1,95,551</th><th class=r>28</th><th class=r>16</th><th>26</th></tr>"
page(f'''<h1>TS179-01: తెలంగాణ 179 అసెంబ్లీ + 26 పార్లమెంటు స్థానాల కూర్పు</h1>
<p style="font-size:11pt;margin-bottom:3mm">ప్రాథమిక అధ్యయనం, మొదటి వెర్షన్ · 7 డిసెంబర్ 2026 · ఆధారం: 2011 జనగణన, 10 ఉమ్మడి జిల్లాలు యూనిట్‌గా</p>
<div class="two"><div>
<div class="box"><b>ముఖ్య ఫలితాలు</b>
<p>1. <b>AMR సీటు (నం.1, నిర్మల్ రూరల్–సారంగాపూర్) జనరల్.</b> SC 17.2%. ఉమ్మడి ఆదిలాబాద్‌లో 3 SC సీట్లు వచ్చినా ఇది 7వ స్థానంలో ఉంది (SC సీట్లు: చెన్నూర్ 27.7%, ఆసిఫాబాద్–బెల్లంపల్లి 23.4%, లక్సెట్టిపేట 23.1%).</p>
<p>2. <b>AMR పార్లమెంటు (నం.1, ఆదిలాబాద్–నిర్మల్) జనరల్.</b> ST {pc1['st']}%, SC {pc1['sc']}%. రెండు ST పార్లమెంటు స్థానాలు భద్రాచలం–కొత్తగూడెం ({stp[0]['st']}%), మహబూబాబాద్ ({stp[1]['st']}%) కు వెళ్లాయి. AMR పార్లమెంటు {round(stp[1]['st']-pc1['st'],1)} పాయింట్లు వెనుక ఉంది.</p>
<p>3. SC పార్లమెంటు స్థానాలు (4): {', '.join(f"{p['name']} {p['sc']}%" for p in scp[:4])}. 5వది {scp[4]['name']} {scp[4]['sc']}% (తేడా కేవలం {round(scp[3]['sc']-scp[4]['sc'],2)} పాయింట్లు).</p>
<p>4. ప్రతి సీటు తన ఉమ్మడి జిల్లా సగటుకు ±10% లోపు ఉంది (గరిష్ఠ తేడా {max(abs(o['dev']) for o in acs)}%). {cross} సీట్లు ప్రస్తుత 33 జిల్లాల గీతలు దాటుతాయి.</p></div>
</div><div>
<table><tr><th>ఉమ్మడి జిల్లా</th><th>2011 జనాభా</th><th>సీట్లు</th><th>ఒక్కో సీటు సగటు</th><th>SC (వాటా)</th><th>ST</th><th>పార్లమెంటు నంబర్లు</th></tr>{rows}</table>
<p style="font-size:8.5pt;color:#555">SC వాటా = జిల్లా SC జనాభా ÷ 1,93,171 (రాష్ట్ర SC జనాభా 54,08,800 ÷ 28). పూర్తి సంఖ్యలు ముందు, తర్వాత పెద్ద భిన్నాలు ఉన్న జిల్లాలకు మిగతా సీట్లు.</p>
</div></div>''')
page(f'''<h2>లెక్కలు ఎలా చేశాం (సులభంగా)</h2>
<div class="two"><div>
<p><b>1. రాష్ట్ర సగటు:</b> 3,50,03,674 ÷ 179 = <b>1,95,551</b> మంది ఒక్కో సీటుకు. పోలవరం మండలాలు (1,90,304) ఆంధ్రకు వెళ్లినందున లెక్కలో లేవు.</p>
<p><b>2. జిల్లాకు సీట్లు:</b> జిల్లా జనాభా ÷ 1,95,551. ఉదా: ఆదిలాబాద్ 27,41,239 ÷ 1,95,551 = 14.02, అంటే 14 సీట్లు. అన్ని జిల్లాల పూర్తి సంఖ్యలు ముందు, మిగతావి పెద్ద భిన్నాల ప్రకారం (మొత్తం 179).</p>
<p><b>3. ±10% నియమం:</b> ప్రతి సీటు జనాభా దాని ఉమ్మడి జిల్లా సగటుకు 10% కంటే ఎక్కువ తేడా ఉండకూడదు (2002 కమిషన్ మార్గదర్శకాల ప్రకారం). ఉదా: ఆదిలాబాద్ సగటు 1,95,803, కాబట్టి ప్రతి సీటు 1,76,223 నుండి 2,15,383 మధ్యలో ఉండాలి.</p>
<p><b>4. సీటు ఎలా గీశాం:</b> గ్రామీణ ప్రాంతాల్లో పూర్తి మండలాలు. ప్రతి సీటు మ్యాప్‌లో ఒకే ముక్క, వీలైనంత గుండ్రంగా, కొత్త జిల్లాల గీతలు తక్కువగా దాటేలా గీశాం. హైదరాబాద్, GHMC ప్రాంతం: 2011 వార్డుల వారీ జనాభాతో. ఆదిలాబాద్: మీరు ఖరారు చేసిన ADB179-04 అలాగే.</p>
<p><b>5. పెద్ద పట్టణ మండలాలు:</b> 1.25 లక్షల కంటే ఎక్కువ ఉన్న పట్టణ మండలాలను (వరంగల్, హనుమకొండ, కరీంనగర్, రామగుండం, నిజామాబాద్, ఖమ్మం, నల్గొండ, సూర్యాపేట మొదలైనవి) సమాన భాగాలుగా విభజించి చూపాం. వార్డుల సమాచారం వచ్చాక ఈ గీతలు సరిచేయాలి.</p>
</div><div>
<p><b>6. SC సీట్లు (28):</b> 179 × 15.45% = 27.66, అంటే 28. జిల్లా వాటా = జిల్లా SC జనాభా ÷ 1,93,171. జిల్లాలో SC% ఎక్కువ ఉన్న సీట్లకు SC. <b>మీ నియమం ప్రకారం ఒకే జిల్లాలో SC సీట్లు ఒకదానికొకటి ఆనుకోకుండా</b> గీశాం.</p>
<p><b>7. ST సీట్లు (16):</b> 179 × 9.08% = 16.25, అంటే 16. 2008 కమిషన్ పద్ధతిలో రాష్ట్రమంతా ST% ఎక్కువ ఉన్న 16 సీట్లు: ఖమ్మం 7, ఆదిలాబాద్ 4, వరంగల్ 4, నల్గొండ 1. 16వ సీటు 24.5%, 17వది 23.8%.</p>
<p><b>8. పార్లమెంటు (26):</b> 26 × 7 = 182 అవుతుంది, 3 తక్కువ. కాబట్టి 23 స్థానాల్లో 7 అసెంబ్లీలు, 3 స్థానాల్లో 6 అసెంబ్లీలు: హైదరాబాద్ (7+7+6), నిజామాబాద్ (7+6), ఖమ్మం (7+6). ఆదిలాబాద్ 2, మహబూబ్‌నగర్ 3 జిల్లా లోపలే. కరీంనగర్+మెదక్ కలిపి 5. నల్గొండ+వరంగల్+రంగారెడ్డి కలిపి 9.</p>
<p><b>9. పార్లమెంటు రిజర్వేషన్:</b> ST: 26 × 9.08% = 2.36, అంటే 2. SC: 26 × 15.45% = 4.02, అంటే 4. ST% ఎక్కువ ఉన్న 2 స్థానాలు ST. మిగతా వాటిలో SC% ఎక్కువ ఉన్న 4 స్థానాలు SC.</p>
<p><b>10. శాతాలు:</b> సీటు SC% = సీటులోని SC జనాభా ÷ సీటు జనాభా × 100. "BC + OC" = 100 − SC% − ST% (ముస్లింలు ఇందులోనే ఉంటారు).</p>
</div></div>''')
page(f'<img class="map" src="{img("/tmp/w/m_state_ac.jpg")}">')
page(f'<img class="map" src="{img("/tmp/w/m_state_res.jpg")}">')
page(f'<img class="map" src="{img("/tmp/w/m_state_pc.jpg")}">')
acn={o['no']:o for o in acs}
pr=''
for p in pcs:
    cls=' class="amr"' if p['no']==1 else ''
    pr+=f"<tr{cls}><td>{p['no']}</td><td>{html.escape(p['name'])}</td><td>{RES[p['res']]}</td><td>{', '.join(TE[e] for e in p['eds'])}</td><td>{len(p['acs'])}: {', '.join(str(a) for a in p['acs'])}</td><td class=r>{f(p['pop'])}</td><td class=r>{p['sc']}</td><td class=r>{p['st']}</td></tr>"
page(f'<h2>26 పార్లమెంటు స్థానాలు</h2><table class="sm"><tr><th>నం.</th><th>పేరు</th><th>రిజర్వేషన్</th><th>ఉమ్మడి జిల్లా</th><th>అసెంబ్లీ సీట్లు (నంబర్లు)</th><th>జనాభా</th><th>SC%</th><th>ST%</th></tr>{pr}</table><p style="font-size:8.5pt">పార్లమెంటు పేరు = అందులో పెద్ద మండలం/పట్టణం పేరు (తాత్కాలిక పేరు).</p>')
for e in ORDER:
    L=[o for o in acs if o['ed']==e]
    page(f'<img class="map" src="{img(f"/tmp/w/m_{e}.jpg")}">')
    tr=''
    for o in L:
        cls=' class="amr"' if o['no']==1 else ''
        u=', '.join(o['units'])
        tr+=f"<tr{cls}><td>{o['no']}</td><td>{html.escape(o['name'])}</td><td>{RES[o['res']]}</td><td>{o['pc']}</td><td class=r>{f(o['pop'])}</td><td class=r>{o['dev']:+}</td><td class=r>{o['sc']}</td><td class=r>{o['st']}</td><td class=r>{o['obc']}</td><td>{html.escape(u)}</td></tr>"
    small='sm' if e in ('Hyderabad','Rangareddy','Mahbubnagar') else ''
    page(f'<h2>{TE[e]}: {len(L)} అసెంబ్లీ సీట్లు (సగటు {f(POPE[e]/len(L))})</h2><table class="{small} sm"><tr><th>నం.</th><th>సీటు పేరు</th><th>రిజర్వేషన్</th><th>PC</th><th>జనాభా</th><th>సగటుకు తేడా %</th><th>SC%</th><th>ST%</th><th>BC+OC%</th><th>మండలాలు / వార్డులు</th></tr>{tr}</table>')
page(f'''<h2>పరిమితులు, తర్వాత చేయాల్సిన పని</h2>
<p>1. <b>పట్టణ మండలాల విభజన:</b> పెద్ద పట్టణ మండలాలను విస్తీర్ణం ప్రకారం సమాన భాగాలుగా విభజించి, జనాభాను సమానంగా పంచాం. వార్డుల వారీ జనాభా వస్తే ఈ గీతలు మారతాయి (వరంగల్, హనుమకొండ, కరీంనగర్, రామగుండం, నిజామాబాద్, ఖమ్మం, నల్గొండ, సూర్యాపేట, మిర్యాలగూడ, సిద్దిపేట, జహీరాబాద్, కామారెడ్డి, మహబూబ్‌నగర్, కంటోన్మెంట్).</p>
<p>2. <b>GHMC వార్డులు:</b> జనాభా 2011 జనగణన అసలు అంకెలు (150 వార్డులు, 67,31,790). కానీ మ్యాప్‌లోని వార్డు గీతలు 2016 విభజనవి. పేర్లతో జోడించాం, కాబట్టి కొన్ని వార్డుల జనాభా సుమారుగానే ఉంది. వార్డుల వారీ SC/ST లేదు, మండలం సగటు వాడాం.</p>
<p>3. <b>ఇతర జిల్లాల SC సీట్లు పక్కపక్కనే:</b> ఒకే జిల్లాలో SC సీట్లు ఆనుకోవు. కానీ జిల్లా సరిహద్దు దగ్గర 6 జతలు ఆనుకుంటున్నాయి: 12–37, 13–36, 41–155, 60–97, 61–97, 109–113. దీన్ని కూడా తప్పించాలంటే చెప్పండి, రెండో వెర్షన్‌లో సరిచేస్తాను.</p>
<p>4. <b>AMR పార్లమెంటు రిస్క్:</b> వరంగల్ వైపు పార్లమెంటు గీతలు వేరేలా గీస్తే మహబూబాబాద్ స్థానం ST% 20.9%కు పడిపోవచ్చు. అప్పుడు AMR పార్లమెంటు (21.5%) రెండో ST స్థానంగా మారుతుంది. మేము పరిశీలించిన 18 కూర్పుల్లో 5 ఇలానే ఉన్నాయి. కాబట్టి వరంగల్–ఖమ్మం గిరిజన ప్రాంతం ఒకే పార్లమెంటులో ఉండేలా వాదించాలి.</p>
<p>5. <b>SC పార్లమెంటు అంచు:</b> 4వ SC స్థానం జహీరాబాద్ 19.41%, 5వది హనుమకొండ 19.33%. చిన్న మార్పుతో ఇవి తారుమారు కావచ్చు.</p>
<p>6. <b>డేటా సవరణలు:</b> V1 ఫైల్‌లో నస్పూర్ 3,024 అని ఉంది (తప్పు). పాత ఫైల్ ప్రకారం నస్పూర్ 73,617, మంచిర్యాల 89,935 వాడాం (మొత్తం మారలేదు). వెలైర్ (కరీంనగర్ భాగం 4,773) వరంగల్‌లో, రుద్రంగి (నిజామాబాద్ భాగం 6,086) కరీంనగర్‌లో లెక్కించాం.</p>
<p>7. <b>ఇంకా చేయాల్సినవి:</b> ప్రతి సీటుకు 2023/2024 ఫలితాల (Form 20) అంచనా, రోడ్లు–నదుల ఆధారంగా గీతల సవరణ, మహిళా రిజర్వేషన్ రొటేషన్ ప్రభావం.</p>
<p style="margin-top:4mm;font-size:9pt;color:#555">ఆధారాలు: Telangana 2011 Census V1 (గ్రామాల వారీ), GHMC వార్డుల వారీ 2011 జనాభా (populationindia.com, జనగణన మూలం), మండలాల మ్యాప్ (TS 621 మండలాలు), GHMC వార్డుల మ్యాప్ (OpenStreetMap). నియమాలు: డీలిమిటేషన్ చట్టం 2002 s.8–9, 2026 బిల్లు, 2004 కమిషన్ మార్గదర్శకాలు, 2008 AP ఉత్తర్వు.</p>''')
open('/tmp/w/TS179-01.html','w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{css}</style></head><body>{"".join(pages)}</body></html>')
print('pages',len(pages))
