import json, base64
S=json.load(open('doc/seats.json'))
img=lambda f:'data:image/jpeg;base64,'+base64.b64encode(open('doc/'+f,'rb').read()).decode()
TN={'Nirmal Rural-Sarangapur':'నిర్మల్ గ్రామీణం–సారంగాపూర్','Adilabad':'ఆదిలాబాద్','Boath':'బోథ్','Indervelly-Narnoor':'ఇంద్రవెల్లి–నార్నూర్',
'Khanapur':'ఖానాపూర్','Mudhole-Bhainsa':'ముధోల్–భైంసా','Nirmal Town':'నిర్మల్ టౌన్','Asifabad-Bellampalli':'ఆసిఫాబాద్–బెల్లంపల్లి','Sirpur':'సిర్పూర్',
'Jainoor-Kerameri':'జైనూర్–కెరమెరి','Kagaznagar':'కాగజ్‌నగర్','Chennur':'చెన్నూర్','Luxettipet':'లక్సెట్టిపేట','Mancherial':'మంచిర్యాల'}
RT={'ST':'ST','ST*':'ST (3 వస్తే)','SC':'SC','SC*':'SC (3 వస్తే)','':'జనరల్'}
DT={'Adilabad':'ఆదిలాబాద్','Nirmal':'నిర్మల్','Kumurambheem Asifabad':'ఆసిఫాబాద్','Mancherial':'మంచిర్యాల'}
f=lambda n:f'{n:,.0f}'
rows=''
for k,s in enumerate(S):
    ms=', '.join(m.replace('Bhoraj + Jainad + Sathnala','Jainad (+Bhoraj, Sathnala)').replace('Boath + Sonala','Boath (+Sonala)').replace('Nirmal','Nirmal Town') if m=='Nirmal' or '+' in m else m for m in s['mandals'])
    ds=sorted(set(s['mdist'].values())); dd=' + '.join(DT[d] for d in ds)
    m24=s['b24']-s['i24']; r23=max(s['r23'],s['c23']); m23=s['b23']-r23
    cls='amr' if k==0 else ''
    rows+=f"""<tr class="{cls}"><td><b>{k+1}. {TN[s['name']]}</b><div class=ms>{ms}</div><div class=dd>జిల్లా: {dd}</div></td>
<td class=n>{f(s['pop'])}<div class=sm>{s['dev']:+.1f}%</div></td><td class=n>{s['sc']:.1f}%</td><td class=n>{s['st']:.1f}%</td><td class=r>{RT[s['res']]}</td>
<td class=n>{s['b24']:.0f} / {s['i24']:.0f}<div class="sm {'g' if m24>0 else 'b'}">{m24:+.1f}</div></td><td class=n>{s['b23']:.0f} / {r23:.0f}<div class="sm {'g' if m23>0 else 'b'}">{m23:+.1f}</div></td></tr>"""
CSS='''@font-face{font-family:T;src:url(file:///root/.fonts/noto-sans-telugu-telugu-400-normal.woff2);font-weight:400}
@font-face{font-family:T;src:url(file:///root/.fonts/noto-sans-telugu-telugu-700-normal.woff2);font-weight:700}
@font-face{font-family:L;src:url(file:///root/.fonts/noto-sans-telugu-latin-400-normal.woff2);font-weight:400}
@font-face{font-family:L;src:url(file:///root/.fonts/noto-sans-telugu-latin-700-normal.woff2);font-weight:700}
body{font-family:L,T;font-size:11.5pt;line-height:1.55;color:#1d1d1d;margin:0}
h1{font-size:19pt;margin:0 0 4px;color:#7a2e00}h2{font-size:14pt;color:#7a2e00;border-bottom:2px solid #f0c9a8;padding-bottom:2px;margin:18px 0 8px}
.sub{color:#555;font-size:10.5pt}.box{background:#fff6ec;border-left:5px solid #e69138;padding:8px 12px;margin:10px 0}
table{border-collapse:collapse;width:100%;font-size:9.6pt}th,td{border:1px solid #ddd;padding:4px 5px;vertical-align:top}th{background:#7a2e00;color:#fff;font-weight:700}
td.n{text-align:right;white-space:nowrap}td.r{text-align:center;font-weight:700}.ms{font-size:8.6pt;color:#444}.dd{font-size:8.2pt;color:#888}.sm{font-size:8.5pt;color:#666}
.g{color:#0a7a2a;font-weight:700}.b{color:#b00;font-weight:700}tr.amr td{background:#fff3d6}
img{width:100%}.pb{page-break-before:always}.ok{color:#0a7a2a;font-weight:700}li{margin-bottom:5px}.warn{background:#fdeeee;border-left:5px solid #c00;padding:8px 12px}'''
html=f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<h1>ఉమ్మడి ఆదిలాబాద్ జిల్లా – 179 సీట్ల ప్రకారం ఒక కూర్పు</h1>
<div class=sub>ప్రాథమిక అధ్యయనం · 6 డిసెంబర్ 2026 · ఆధారం: జనాభా లెక్కలు 2011, ఫారం 20 / ఎన్నికల ఫలితాలు 2023, 2024</div>
<div class=box><b>సారాంశం:</b> తెలంగాణకు 179 అసెంబ్లీ సీట్లు అంటే ఒక్కో సీటుకు సగటు జనాభా <b>1,95,551</b>. ఉమ్మడి ఆదిలాబాద్ జనాభా 27,41,239 కాబట్టి
27,41,239 ÷ 1,95,551 = 14.02 → <b>14 అసెంబ్లీ సీట్లు</b>, అంటే <b>2 పార్లమెంట్ సీట్లు</b> (7+7). ప్రతి సీటు జనాభా 1,75,996 నుండి 2,15,106 మధ్య (సగటు ±10%) ఉంది.
మీరు చెప్పిన 4 షరతులూ ఈ కూర్పులో నెరవేరాయి.</div>
<h2>రిజర్వేషన్ సీట్లు ఎన్ని వస్తాయి</h2>
<ul><li><b>SC:</b> రాష్ట్రానికి 28 SC సీట్లు. ఒక్కో SC సీటుకు 1,93,171 SC జనాభా. ఉమ్మడి జిల్లాలో SC జనాభా 4,88,596 ÷ 1,93,171 = <b>2.53</b>. అంటే 2 ఖచ్చితం, మూడోది సరిహద్దులో ఉంది (రాష్ట్రంలో మిగతా జిల్లాలతో పోలిస్తే 0.53 కటాఫ్ దగ్గర). అందుకే <b>2 వచ్చినా, 3 వచ్చినా</b> షరతులు నిలిచేలా కూర్పు చేశాం.</li>
<li><b>ST:</b> రాష్ట్రానికి 16 ST సీట్లు. ఒక్కో ST సీటుకు 1,98,621 ST జనాభా. ఉమ్మడి జిల్లాలో ST జనాభా 4,95,794 ÷ 1,98,621 = <b>2.50</b>. ఇది కూడా సరిగ్గా సగం మీద ఉంది, కాబట్టి <b>2 లేదా 3</b>.</li>
<li>నియమం: ST శాతం ఎక్కువ ఉన్న సీట్లు ముందు ST అవుతాయి. మిగిలిన వాటిలో SC శాతం ఎక్కువ ఉన్న సీట్లు SC అవుతాయి.</li></ul>
<h2>పూర్తి మ్యాప్ (14 సీట్లు)</h2>
<img src="{img('all.jpg')}"><div class=sub>ఎర్ర గీత = రెండు పార్లమెంట్ సీట్ల మధ్య సరిహద్దు. చుక్కల గీత = ఇప్పటి జిల్లా సరిహద్దు. * = మూడో సీటు వస్తేనే రిజర్వ్.</div>
<h2 class=pb>14 సీట్లు: మండలాలు, జనాభా, SC/ST, ఓట్లు</h2>
<table><tr><th>సీటు / మండలాలు</th><th>జనాభా<br>(సగటుతో తేడా)</th><th>SC</th><th>ST</th><th>రిజర్వేషన్</th><th>2024 లోక్‌సభ<br>BJP / INC %</th><th>2023 అసెంబ్లీ<br>BJP / ముఖ్య ప్రత్యర్థి %</th></tr>{rows}</table>
<div class=sub>ఓట్ల శాతం ఎలా లెక్కించాం: ప్రతి మండలానికి ఆ మండలం ఓట్ల శాతం (నిర్మల్ జిల్లాకు మండలాల వారీ ఫారం 20; మిగతా జిల్లాలకు ఆ మండలం ఉన్న ఇప్పటి నియోజకవర్గం ఫలితం) తీసుకుని, మండల జనాభా బరువుతో సగటు చేశాం. ఆకుపచ్చ = BJP ముందు, ఎరుపు = వెనుక.</div>
<h2 class=pb>మీ 4 షరతులు ఎలా నెరవేరాయి</h2>
<ol>
<li><b>AMR కి సీటు (సీటు 1):</b> నిర్మల్ గ్రామీణం, సారంగాపూర్, నర్సాపూర్ (G), కుంటాల, కుబీర్, లోకేశ్వరం. <b>నిర్మల్ టౌన్ ఇందులో లేదు</b> (టౌన్ సోన్, దిలావర్‌పూర్, లక్ష్మణచాంద, మామడతో వేరే సీటు 7). జనాభా 2,07,268 (+6.0%). SC 16.8% మాత్రమే. 14 సీట్లలో SC శాతంలో ఇది 7వ స్థానం, అంటే SC అయ్యే ప్రమాదం లేదు. ST 15.5%, అది కూడా రాదు. <span class=ok>2024లో BJP 60% vs INC 28% (+32), 2023లో BJP 55% vs BRS 32% (+24).</span> 14 సీట్లలో BJP కి ఇదే అత్యంత సురక్షిత సీటు.</li>
<li><b>ఉమ్మడి జిల్లాలో ST పార్లమెంట్ రాకూడదు:</b> ఆదిలాబాద్+నిర్మల్ వైపు 7 సీట్లు ఒక పార్లమెంట్ (ST 21.5%, SC 14.6%). ఆసిఫాబాద్+మంచిర్యాల వైపు 7 సీట్లు మరో పార్లమెంట్ (ST 14.4%, SC 21.2%). ఇప్పుడు ఆదిలాబాద్+ఆసిఫాబాద్ కలిసి ఉండటం వల్లే ST (29%) అవుతోంది; ఈ కూర్పులో ఆ రెండూ వేరు. రాష్ట్రానికి 26 పార్లమెంట్ సీట్లలో ST కి 2 (26 × 9.08% = 2.36). భద్రాద్రి+మహబూబాబాద్+ములుగు ప్రాంతంలోనే ST 36% ఉంది, అక్కడ రెండు ST పార్లమెంట్ సీట్లు సుమారు 27% నుండి 35% ST తో ఏర్పడతాయి. 21.5% ఉన్న మన సీటు మూడో స్థానానికి వెళ్తుంది, కాబట్టి జనరల్. <span class=ok>ఆదిలాబాద్+నిర్మల్ పార్లమెంట్: 2024లో BJP 49% vs INC 38%.</span></li>
<li><b>ముధోల్ SC కాదు, ఖానాపూర్ ST అయినా పర్వాలేదు:</b> ముధోల్–భైంసా సీటు (సీటు 6: బాసర, భైంసా, ముధోల్, తానూర్) SC 16.1%, ST 4.9%. ఎలాంటి రిజర్వేషన్ రాదు. ఖానాపూర్ సీటు (సీటు 5) ST 33.2%. ST సీట్లు 3 వస్తే ఇది మూడో ST అవుతుంది. 2 వస్తే జనరల్.</li>
<li><b>SC సీట్లు పక్క పక్కన ఉండకూడదు:</b> SC అయ్యేవి: చెన్నూర్ (27.7%), ఆసిఫాబాద్–బెల్లంపల్లి (23.5%), మూడోది వస్తే లక్సెట్టిపేట (23.1%). ఈ మూడింటిలో ఏ రెండింటికీ ఉమ్మడి సరిహద్దు లేదు (మ్యాప్‌లో 12, 8, 13). ST 2 వచ్చినా 3 వచ్చినా, SC 2 వచ్చినా 3 వచ్చినా ఇదే ఫలితం.</li></ol>
<h2 class=pb>పశ్చిమ భాగం: ఆదిలాబాద్ + నిర్మల్ పార్లమెంట్ (సీట్లు 1–7)</h2><img src="{img('west.jpg')}">
<h2 class=pb>తూర్పు భాగం: ఆసిఫాబాద్ + మంచిర్యాల పార్లమెంట్ (సీట్లు 8–14)</h2><img src="{img('east.jpg')}">
<h2 class=pb>గమనించాల్సిన విషయాలు</h2>
<div class=warn><ul>
<li><b>SC తేడా చాలా తక్కువ:</b> మూడో SC లక్సెట్టిపేట 23.1%. దాని తర్వాత సిర్పూర్, కాగజ్‌నగర్ రెండూ 22.5%. తేడా 0.6% మాత్రమే. కమిషన్ కొన్ని గ్రామాలు మార్చినా సిర్పూర్ (BJP సిట్టింగ్ సీటు) SC అయ్యే ప్రమాదం ఉంది. ఈ తేడాను పెంచేలా గ్రామ స్థాయిలో ఇంకా పని చేయాలి.</li>
<li><b>మంచిర్యాల జిల్లాలో SC ఎక్కువ (24.7%):</b> అందుకే SC సీట్లు పక్కపక్కన రాకుండా చేయడానికి తూర్పు వైపు సీట్లు కొంచెం పొడవుగా ఉన్నాయి (ఆసిఫాబాద్ + బెల్లంపల్లి, కాగజ్‌నగర్ + కోటపల్లి). ఆసిఫాబాద్–మంచిర్యాల వైపు 6,366 కూర్పులు చూశాం. ఈ షరతుకు సరిపడినవి 10 మాత్రమే. కమిషన్ దీన్ని ఒప్పుకోవాలంటే బలమైన వాదన కావాలి.</li>
<li><b>జిల్లా గీతలు దాటే సీట్లు:</b> ఖానాపూర్ (నిర్మల్ + ఆదిలాబాద్), సిర్పూర్, ఆసిఫాబాద్–బెల్లంపల్లి, కాగజ్‌నగర్, లక్సెట్టిపేట (ఆసిఫాబాద్ + మంచిర్యాల). ఉమ్మడి జిల్లాను ఒకే యూనిట్‌గా తీసుకుంటేనే ఇవి సాధ్యం.</li>
<li><b>BJP కి లెక్క (2024 ఓట్లతో):</b> 14 లో 7 సీట్లలో ముందు (1, 2, 3, 5, 6, 7, 9). ఇంద్రవెల్లి–నార్నూర్ దాదాపు సమానం (−0.2). 2023 ఓట్లతో 4 సీట్లు (1, 2, 6, 7).</li>
<li><b>డేటా పరిమితులు:</b> 2011 జనాభా మండలాల వారీగా తీసుకున్నాం. భోరజ్, సత్నాల జైనథ్‌తో, సోనాల బోథ్‌తో కలిపి ఉన్నాయి (2011లో వేరు లెక్క లేదు). ఆదిలాబాద్, ఆసిఫాబాద్, మంచిర్యాల జిల్లాలకు మండలాల వారీ ఫారం 20 మా దగ్గర లేదు, అందుకే ఇప్పటి నియోజకవర్గం ఫలితమే వాడాం. ఇది ఇంకా లోతుగా చూడాలి.</li>
<li>179 సంఖ్య 26 పార్లమెంట్ సీట్లకు సరిగ్గా భాగం కాదు (26 × 7 = 182). చట్టంలో ఇంకా స్పష్టత రావాలి.</li></ul></div>
</body></html>'''
open('/tmp/a179.html','w').write(html)
