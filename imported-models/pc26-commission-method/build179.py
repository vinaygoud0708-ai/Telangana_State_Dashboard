import json,re
src=open('build.py').read()
exec(re.search(r"(TE=\{.*?\}\n)",src,re.S).group(1)); exec(re.search(r"(PN=\[.*?\]\n)",src,re.S).group(1))
CSS=re.search(r"CSS='''(.*?)'''",src,re.S).group(1)
old=json.load(open('draft.json'))['out']; PNn={o['name']:PN[o['no']-1] for o in old}
D=json.load(open('draft179.json')); out=D['out']; s=D['seats']
R=json.load(open('res179.json')); rows=R['rows']
TE2=dict(TE); TE2.update({'Kumuram Bheem Asifabad':'కుమురంభీం ఆసిఫాబాద్','Jayashankar Bhupalapally':'జయశంకర్ భూపాలపల్లి','Rajanna Sircilla':'రాజన్న సిరిసిల్ల'})
PT={'Adilabad':'ఆదిలాబాద్','Nizamabad':'నిజామాబాద్','Karimnagar':'కరీంనగర్','Medak':'మెదక్','Hyderabad':'హైదరాబాద్','Rangareddy':'రంగారెడ్డి','Mahbubnagar':'మహబూబ్‌నగర్','Nalgonda':'నల్గొండ','Warangal':'వరంగల్','Khammam':'ఖమ్మం'}
chg={'Ranga Reddy':13,'Medchal Malkajgiri':13,'Bhadradri Kothagudem':6}
dt='';last=None
for x in rows:
    pc=f"<td class=c rowspan={sum(1 for r in rows if r['p']==x['p'])}><b>{x['code']}</b><br>{PT[x['p']]}</td>" if x['p']!=last else ''; last=x['p']
    gen=x['n']-x['sc']-x['st']; w=' ⚠' if gen<=1 else ''
    nn=f"{x['n']}<span class=small> ({chg[x['d']]})</span>" if x['d'] in chg else str(x['n'])
    dt+=f"<tr>{pc}<td>{TE2[x['d']]}</td><td class=c>{nn}</td><td class=c><b>{x['a']}–{x['z']}</b></td><td class=n>{x['scp']:.1f}</td><td class=n>{x['stp']:.1f}</td><td class=c><b>{x['sc'] or '–'}</b></td><td class=c><b>{x['st'] or '–'}</b></td><td class=c>{gen}{w}</td></tr>"
SCN={'Mancherial–Peddapalli','Khammam','Karimnagar–Bhupalpally','Nagarkurnool–Wanaparthy'};STN={'Adilabad–Asifabad','Bhadrachalam–Kothagudem'}
pt=''
for o in out:
    parts=' + '.join(f"{TE[k]} {v}" for k,v in o['parts'].items())
    tag='<b style="color:#2e7d32">ST</b>' if o['name'] in STN else ('<b style="color:#1f4e79">SC</b>' if o['name'] in SCN else 'జనరల్')
    six=' style="background:#fff4d6"' if o['n']==6 else ''
    pt+=f"<tr{six}><td class=c><b>{o['no']}</b></td><td class=b>{PNn[o['name']]}</td><td>{parts}</td><td class=c>{o['n']}</td><td class=n>{o['pop']/1e5:.2f}</td><td class=n>{o['dev']:+.1f}%</td><td class=n>{o['sc']:.1f}</td><td class=n>{o['st']:.1f}</td><td class=c>{tag}</td></tr>"
H=f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<h1>179 అసెంబ్లీ స్థానాలతో 26 పార్లమెంట్ కూర్పు</h1>
<div class=small>తెలంగాణ · ప్రాథమిక అధ్యయనం · 2011 సెన్సస్ · 2011 సెన్సస్ జిల్లా వరుసలో నంబరింగ్ · డిసెంబర్ 2026 · కోడ్: <b>TSPC179-01</b></div>
<div class=box><b>ముఖ్యాంశాలు</b><ul>
<li><b>179 సీట్లు:</b> సగటు అసెంబ్లీ = 3,50,03,674 ÷ 179 = <b>1,95,551</b> మంది. 182 తో పోలిస్తే 3 సీట్లు తక్కువ: రంగారెడ్డి 13→12, మేడ్చల్ 13→12, భద్రాద్రి 6→5. మిగతా 30 జిల్లాలు అదే.</li>
<li><b>26 పార్లమెంట్ = 23 × 7 + 3 × 6.</b> 6 అసెంబ్లీల సీట్లు: మల్కాజిగిరి–పటాన్‌చెరు, ఇబ్రహీంపట్నం–ఎల్బీ నగర్, భద్రాచలం–కొత్తగూడెం. ఈ మూడు జిల్లాల్లో అసెంబ్లీ సీట్లు పెద్దవి (2.03–2.14 లక్షలు). అందుకే 6 సీట్ల పార్లమెంట్‌లు అక్కడ పెడితే జనాభా సమంగా ఉంటుంది.</li>
<li><b>నంబరింగ్:</b> 2011 సెన్సస్ జిల్లా వరుస (532 ఆదిలాబాద్ → 541 ఖమ్మం). కొత్త జిల్లాలు వాటి పాత జిల్లా కింద, ఉత్తరం/ఈశాన్యం నుండి. అసెంబ్లీ 1 (ఆసిఫాబాద్) నుండి 179 (ఖమ్మం). పార్లమెంట్ నంబర్లు, ముసాయిదా కూర్పు TSPC26-02 లాగే ఉన్నాయి.</li>
<li><b>రిజర్వేషన్లు (2011):</b> అసెంబ్లీ <b>SC 28</b> (179 × 15.45% = 27.66), <b>ST 16</b> (179 × 9.08% = 16.25). పార్లమెంట్ <b>SC 4, ST 2</b>. 182 తో పోలిస్తే ST ఒకటి తగ్గింది (భద్రాద్రి 4→3).</li>
<li><b>సమస్యలు:</b> ఆసిఫాబాద్ 3 సీట్లు (−12.1%), ములుగు 2 (−24.7%), నాగర్‌కర్నూల్ 4 (+10.2%) ±10% దాటుతాయి. మహబూబాబాద్‌లో జనరల్ సీటు ఉండదు (SC 1 + ST 3). భద్రాద్రి, ములుగులో జనరల్ ఒక్కటే.</li></ul></div>

<h2>1. జిల్లాల వరుస, అసెంబ్లీ నంబర్లు, రిజర్వేషన్లు (179)</h2>
<table><tr><th>2011 కోడ్<br>(పాత జిల్లా)</th><th>కొత్త జిల్లా</th><th>సీట్లు<br><span class=small>(182 లో)</span></th><th>అసెంబ్లీ<br>నంబర్లు</th><th>SC %</th><th>ST %</th><th>SC</th><th>ST<br>(అంచనా)</th><th>జనరల్</th></tr>{dt}
<tr style="font-weight:700;background:#eee"><td colspan=2>తెలంగాణ</td><td class=c>179</td><td class=c>1–179</td><td class=n>15.45</td><td class=n>9.08</td><td class=c>28</td><td class=c>16</td><td class=c>135</td></tr></table>
<div class=calc><b>లెక్కలు:</b> జిల్లా సీట్లు = జిల్లా జనాభా ÷ 1,95,551 (ములుగు 1.51, హైదరాబాద్ 20.17 లాంటి అంచు కేసులకు “సమాన నిష్పత్తి” పద్ధతి; ములుగుకు 1 ఇస్తే +51% అవుతుంది).<br>
<b>SC:</b> 54,08,800 ÷ 28 = 1,93,171 SC జనాభాకు ఒక సీటు; జిల్లా SC ÷ 1,93,171, భిన్నం ఎక్కువ ఉన్న జిల్లాలకు మిగిలినవి. 182 లోని జిల్లా పంపకమే, ఏమీ మారదు.<br>
<b>ST:</b> రాష్ట్రమంతా ST శాతం ఎక్కువ ఉన్న 16 అసెంబ్లీలు (మండలాల ST శాతంతో అంచనా). 16వది నల్గొండ రెండోది (26.0%), తర్వాత నిర్మల్ (25.0%), మహబూబ్‌నగర్ (24.1%).</div>

<h2 class=pb>2. 26 పార్లమెంట్ సీట్లు (179 ఆధారంగా)</h2>
<img src="file:///tmp/pc/map_TSPC179-01.png" style="width:92%">
<p class=small>గోధుమ = జనరల్, నీలం = SC, ఆకుపచ్చ = ST. గీతలు ఉన్న జిల్లా = రెండు పార్లమెంట్‌లలో పంచుకున్నది. ఎరుపు గీత = నంబర్ల వరుస.</p>
<table><tr><th>నం.</th><th>పార్లమెంట్ (తాత్కాలిక పేరు)</th><th>జిల్లా + అసెంబ్లీ సీట్లు</th><th>అసెంబ్లీలు</th><th>జనాభా<br>(లక్షలు)</th><th>ఒక్కో అసెంబ్లీ సగటుతో తేడా</th><th>SC %</th><th>ST %</th><th>అంచనా</th></tr>{pt}</table>
<p class=small>పసుపు = 6 అసెంబ్లీల పార్లమెంట్. “తేడా” = (పార్లమెంట్ జనాభా ÷ అసెంబ్లీల సంఖ్య) రాష్ట్ర సగటు 1,95,551 తో పోలిస్తే.</p>
<ul><li><b>ST పార్లమెంట్ (2):</b> భద్రాచలం–కొత్తగూడెం 36.8%, ఆదిలాబాద్–ఆసిఫాబాద్ 29.2%. మహబూబాబాద్–వరంగల్ 24.8% మూడో స్థానం, జనరల్.</li>
<li><b>SC పార్లమెంట్ (4):</b> మంచిర్యాల–పెద్దపల్లి 22.5, ఖమ్మం 19.9, కరీంనగర్–భూపాలపల్లి 19.6, నాగర్‌కర్నూల్–వనపర్తి 19.2. ఐదో జనగామ–భువనగిరి 19.0 (తేడా 0.2).</li>
<li><b>నిర్మల్–ఆర్మూర్ (3):</b> SC 14.6, ST 9.3, జనరల్.</li></ul>

<h2>3. పరిమితులు</h2>
<ul><li><b>179 చట్టపరమైన సమస్య:</b> డీలిమిటేషన్ చట్టం సెక్షన్ 8 ప్రకారం అసెంబ్లీ సీట్లు పార్లమెంట్ సీట్లకు సరిగ్గా గుణకం కావాలి (182 = 26 × 7). 179 లో 3 పార్లమెంట్‌లు 6 సీట్లతో ఉంటాయి; దీనికి కొత్త బిల్లులో ప్రత్యేక నిబంధన అవసరం.</li>
<li>ఇది జిల్లా స్థాయి ముసాయిదా; పంచుకున్న జిల్లాల్లో మండలాలు ఇంకా గీయలేదు. SC/ST % అక్కడ జిల్లా సగటుతో వేశాం.</li>
<li>ST అసెంబ్లీ సంఖ్య జిల్లా వారీగా అంచనా మాత్రమే. మహబూబాబాద్/భద్రాద్రిలో SC, ST ఒకే జిల్లాలో ఎక్కువై జనరల్ సీటు లేకపోతే కమిషన్ SC సీటును జరపవచ్చు.</li>
<li>ఆధారాలు: 2011 సెన్సస్ జిల్లా/మండల జనాభా; 2004 కమిషన్ మార్గదర్శకాలు; 2008 తెలంగాణ ఆదేశం.</li></ul>
</body></html>'''
open('report179.html','w').write(H)
