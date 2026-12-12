import re,json
PL=[21,26,28,29,16,4]
SEL={o['p']:o for o in json.load(open('sel.json'))}
MUS={21:25.8,26:25.8,28:25.1,29:25.8,16:23.2,4:26.0}
AMR={21:'పట్టణం + Nirmal Rural + Sarangapur + Waddyal గ్రామం',26:'పట్టణం + Nirmal Rural + Sarangapur + Waddyal గ్రామం',28:'పట్టణం + Nirmal Rural + Sarangapur + Narsapur (G) (2 గ్రామాలు తప్ప)',29:'పట్టణం + Nirmal Rural + Sarangapur + Waddyal గ్రామం',16:'పట్టణం + Nirmal Rural + Sarangapur + Soan (3 గ్రామాలు తప్ప)',4:'పట్టణం + Nirmal Rural + Soan + Dilawarpur + Beervelli గ్రామం'}
WEAK={21:'ఖానాపూర్ బలహీనం (అన్ని కూర్పుల్లో లాగే)',26:'ముధోల్ సీటు భైంసాను చుట్టుకుని ఉంటుంది',28:'ముధోల్ సీటు భైంసాను చుట్టుకుని ఉంటుంది',29:'3 గ్రామాలు; ముధోల్ సీటు భైంసాను చుట్టుకుని ఉంటుంది',16:'3 గ్రామాలు AMR సీటు నుండి బయటికి',4:'AMR సీటు −10% పరిమితికి 126 మంది పైనే'}
def cut(s,a,b=None):
    i=s.index(a); j=s.index(b,i+len(a)) if b else len(s); return s[i:j]
H={p:open(f'p{p}/report.html').read() for p in PL}
h0=H[21]
head=h0[:h0.index('<body>')+6]
meth=cut(h0,'<h2>2. Methodology','<h2 class=pb>3.')
g22=cut(meth,'<h3>2.2','<h3>2.3')
meth=meth.replace(g22,"""<h3>2.2 Districting Plan అంటే, ఈ 5 కూర్పులు ఎలా ఎంచుకున్నాం</h3>
<p>జిల్లాలోని 19 మండలాలను 4 గుంపులుగా చేసే, పై నియమాలు పాటించే అన్ని కూర్పులనూ (Districting Plans) వెతికాం. మొత్తం 90 కూర్పులు వచ్చాయి. వాటిలో AMR సీటు అత్యంత సురక్షితంగా ఉండి, మిగతా సీట్లూ సమతుల్యంగా ఉండి, ఒక్క గ్రామమే మార్చాల్సిన కూర్పు <b>Plan #21</b> (విభాగం 4). మిగతా వాటిలో మూడు షరతులతో టాప్ 5 ఎంచుకున్నాం: <b>(1)</b> AMR సీటు 2023 ఆధారంగా, స్థానిక వ్యతిరేకత కలిపి కూడా 80% పైగా గెలుపు అవకాశం; <b>(2)</b> మిగతా సీట్లలో గెలిచే అవకాశం; <b>(3)</b> కమిషన్ ఒప్పుకునేలా: మండలాలు పూర్తిగా, 3 గ్రామాల కంటే ఎక్కువ మార్చకూడదు, ప్రతి సీటు నిజమైన మ్యాప్‌లో ఒకే ముక్కగా ఉండాలి, సీట్ల ఆకారం కుదురుగా (compactness 0.55 పైగా; 1 అంటే పూర్తిగా గుండ్రం).</p>
<p>మొదట ఎంచుకున్న #54, #33 లను నిజమైన మ్యాప్‌లో చెక్ చేస్తే ఒక సీటు రెండు ముక్కలుగా వచ్చింది (Nirmal Rural మండలం పట్టణం చుట్టూ రెండు భాగాలుగా ఉంటుంది; పట్టణం లేకుండా Nirmal Rural ను వేరే సీటులో వేస్తే సీటు విడిపోతుంది). అందుకే వాటిని తీసేసి #29, #16 తీసుకున్నాం.</p>
""")
pres=cut(h0,'<h2 class=pb>3.','<h2 class=pb>4.')
k=pres.index('<img',pres.index('<img')+4); present=pres[:k]
present=re.sub(r'<h2 class=pb>3\.[^<]*','<h2 class=pb>3. ఇప్పటి నియోజకవర్గాలు (Delimitation 2008)',present)
lim=cut(h0,'<h2>8. పరిమితులు','</body>').replace('<h2>8. ','<h2 class=pb>10. ')
lim=lim.replace('కమిషన్ ఈ కూర్పునే','కమిషన్ ఈ కూర్పుల్లో ఒకదాన్నే')
# summary section
rows=''
for i,p in enumerate(PL):
    o=SEL[p]
    rows+=f"<tr{' style=\'background:#fff4ea\'' if p==21 else ''}><td><b>#{p}</b>{' (ఉత్తమం)' if p==21 else ''} (విభాగం {4+i})</td><td>{AMR[p]}</td><td class=n><b>{o['Nirmal']}%</b></td><td class=n>{o['Bhainsa']}%</td><td class=n>{o['Mudhole']}%</td><td class=n>{o['Khanapur']}%</td><td class=n>{o['nv']}</td><td class=n>{MUS[p]:.1f}%</td><td>{WEAK[p]}</td></tr>"
summ=f"""<h2 class=pb>1. సారాంశం: 6 కూర్పుల పోలిక (#21 + టాప్ 5)</h2>
<table><tr><th>కూర్పు</th><th>AMR సీటు</th><th>AMR గెలుపు అవకాశం</th><th>భైంసా</th><th>ముధోల్</th><th>ఖానాపూర్</th><th>మారే గ్రామాలు</th><th>AMR సీటులో ముస్లిం ఓటర్లు</th><th>బలహీన అంశం</th></tr>{rows}
</table>
<p class=small>గెలుపు అవకాశం: 2023 అసెంబ్లీ ఆధారంగా, స్థానిక వ్యతిరేకత 0–8% కలిపి (విభాగం 2.5). అన్ని కూర్పుల్లో SC సీటు అయ్యే అవకాశం ముధోల్ కే; ఖానాపూర్ ST నుండి జనరల్ కావచ్చు.</p>
<ul><li><b>AMR సీటు:</b> #21 తో సహా ఐదు కూర్పుల్లో 91–92% గెలుపు అవకాశం; #4 లో 85%.</li>
<li><b>ఖానాపూర్:</b> 2023 ఆధారంగా ఏ కూర్పులోనూ 11–13% మించలేదు. "మిగతా 3 సీట్లూ గెలవాలి" అనే షరతు ఖానాపూర్ కు ఏ కూర్పులోనూ పూర్తిగా నెరవేరదు; ప్రత్యేక వ్యూహం అవసరం. 2024 ఆధారంగా అయితే నాలుగు సీట్లూ BJP వే.</li>
<li><b>కమిషన్ ముందు:</b> #21, #26, #4 లో ఒక్క గ్రామమే మారుతుంది. #29, #16 లో 3 గ్రామాలు.</li>
<li><b>సిఫార్సు:</b> మొదటి ఎంపిక <b>#21</b> (మిగతా సీట్లు కూడా సమతుల్యంగా, ఒక్క గ్రామమే). రెండో ఎంపిక <b>#26</b>: ఒక్క గ్రామమే మారుతుంది, AMR సీటు #21 లో ఉన్నట్టే ఉంటుంది. AMR సీటులో ముస్లిం ఓటర్లను తగ్గించడమే ముఖ్యం అయితే #16.</li></ul>
<p class=small><b>ఈ document ఎలా చదవాలి:</b> విభాగాలు 1–3 అన్ని కూర్పులకూ ఉమ్మడి (నియమాలు, పద్ధతి, ఇప్పటి మ్యాప్). విభాగం 4 Plan #21, విభాగాలు 5–9 మిగతా 5 కూర్పులు. ప్రతి లెక్క ఎలా చేశామో విభాగం 4 (#21) లో మొదటి సీటు కింద వివరించాం; మిగతా విభాగాలు అక్కడికే చూపుతాయి.</p>"""
cover=f"""<div style="background:#c55a11;color:white;padding:7mm 8mm;margin:-2mm -2mm 4mm -2mm;border-radius:2mm">
<div style="font-size:10pt;letter-spacing:1px;opacity:.9">ప్రాథమిక అధ్యయనం · డిసెంబర్ 2026 · గోప్యం (Confidential)</div>
<div style="font-size:24pt;font-weight:700;line-height:1.3;margin-top:2mm">నిర్మల్ జిల్లా అసెంబ్లీ పునర్విభజన</div>
<div style="font-size:14pt;margin-top:1mm">Districting Plan #21 మరియు టాప్ 5 ప్రత్యామ్నాయ కూర్పులు</div>
<div style="font-size:10pt;margin-top:3mm;opacity:.95">పార్టీ పెద్దలు, శ్రీ అల్లేటి మహేశ్వర్ రెడ్డి (AMR) గారి కోసం</div></div>
<h2 style="margin-top:2mm">నిర్మల్ జిల్లా: 19 మండలాలు</h2>
<img src='{'/tmp/w/p21/gen/comb/'}front_nirmal.jpg' style='width:100%'>
<table style='margin-top:3mm'><tr><th>జనాభా (2011)</th><th>మండలాలు</th><th>ఇప్పటి నియోజకవర్గాలు</th><th>182 సీట్లు అయితే</th></tr>
<tr><td class=n><b>7,09,418</b></td><td class=n><b>19</b></td><td>నిర్మల్, ముధోల్ పూర్తిగా + ఖానాపూర్ (ST) లో భాగం</td><td><b>4 అసెంబ్లీ సీట్లు</b> (7,09,418 ÷ 1,92,328 = 3.69)</td></tr></table>
<p class=small>ప్రతి మండలం పేరు కింద 2011 Census జనాభా. నిర్మల్ పట్టణం చుట్టూ Nirmal Rural మండలం రెండు భాగాలుగా ఉంటుంది.</p>
<h2 class=pb>తెలంగాణ రాష్ట్రం: 33 జిల్లాలు, నిర్మల్ ఎక్కడ</h2>
<img src='{'/tmp/w/p21/gen/comb/'}front_ts.jpg' style='width:78%;display:block;margin:0 auto'>
<table><tr><th>రాష్ట్రం</th><th>జిల్లాలు</th><th>ఇప్పటి అసెంబ్లీ సీట్లు</th><th>ఈ అధ్యయనంలో అంచనా</th></tr>
<tr><td>తెలంగాణ (జనాభా 3,50,03,674)</td><td class=n>33</td><td class=n>119</td><td><b>182</b> (ఒక్కో సీటుకు సగటు 1,92,328; నియోజకవర్గం జిల్లా సరిహద్దు దాటకూడదు)</td></tr></table>
<p class=small>ఉమ్మడి ఆదిలాబాద్ జిల్లా ఇప్పుడు 4 జిల్లాలు: ఆదిలాబాద్, కొమరం భీం ఆసిఫాబాద్, మంచిర్యాల, నిర్మల్. ఈ అధ్యయనం నిర్మల్ జిల్లా మీద.</p>
<div class=box><b>విషయ సూచిక</b><ol style="margin:1mm 0 0 0">
<li>సారాంశం: 6 కూర్పుల పోలిక</li><li>Methodology: ఎలా చేశాం</li><li>ఇప్పటి నియోజకవర్గాలు</li><li>Districting Plan #21 (ఉత్తమ కూర్పు)</li><li>Plan #26</li><li>Plan #28</li><li>Plan #29</li><li>Plan #16</li><li>Plan #4</li><li>పరిమితులు</li></ol></div>
"""
secs=''
for i,p in enumerate(PL):
    N=4+i; s=H[p]
    box=cut(s,'<div class=box style="margin-top:8mm">','</ul></div>')+'</ul></div>'
    box=box.replace('style="margin-top:8mm"','')
    sm=cut(s,'<h2>1. సారాంశం</h2>','<h2>2. Methodology'); sm=sm.replace('<h2>1. సారాంశం</h2>','')
    sm=re.sub(r'<li>రాష్ట్రంలో 182.*?</li>','',sm,count=1,flags=re.S)
    p22=cut(s,'<h3>2.2','<h3>2.3'); why=p22[p22.index(f'Plan #{p} ఈ టాప్ 5'):]
    if p==21: why="Plan #21 ఉత్తమ కూర్పు: AMR సీటు అత్యంత సురక్షితం, మిగతా సీట్లూ సమతుల్యం, మండలాలు పూర్తిగా ఉంటాయి. ఒక్క Waddyal గ్రామం (5,140 మంది) మాత్రమే Laxmanchanda నుండి నిర్మల్ సీటుకు మారుతుంది, ఎందుకంటే అది లేకపోతే నిర్మల్ సీటు ±10% కంటే 4,635 మంది తక్కువ.</p>"
    why='<p>'+why
    pr=cut(s,'<h2 class=pb>3.','<h2 class=pb>4.'); k=pr.index('<img',pr.index('<img')+4); prop=pr[k:].replace('<h3>ఏ మండలం ఏ సీటుకు</h3>','').replace('<table><tr><th>మండలం / గ్రామం</th>',"<table style='page-break-inside:auto'><tr><th>మండలం / గ్రామం</th>")
    body=cut(s,'<h2 class=pb>4.','<h2>8. పరిమితులు')
    for a,b in [('4.2 లో','4.1.2 లో'),('4.3 లో','4.1.3 లో'),('4.4 లో','4.1.4 లో')]: body=body.replace(a,'@@'+b)
    body=re.sub(r'<h2 class=pb>(\d)\. ',lambda m:f'<h2 class=pb>{N}.{int(m.group(1))-3} ',body)
    body=re.sub(r'<h3([^>]*)>(\d)\.(\d) ',lambda m:f'<h3{m.group(1)}>{N}.{int(m.group(2))-3}.{m.group(3)} ',body)
    body=body.replace('@@','').replace('<h2 class=pb>','<h2 class="pb sub2">')
    secs+=(f"<h2 class=pb style='font-size:17pt;border-bottom:3px solid #c55a11'>{N}. Districting Plan #{p}</h2>"+box+
           f"<h3>{N}.0 సారాంశం, ఈ కూర్పు ఎందుకు</h3>"+sm+why+
           f"<h3 class=pb>Plan #{p} మ్యాప్: ఏ మండలం ఏ సీటుకు</h3>"+prop+body)
html=head.replace('</style></head>','h2.sub2{font-size:13pt}</style></head>',1)+cover+summ+meth+present+secs+lim+'</body></html>'
open('/tmp/w/p21/gen/comb/report.html','w').write(html); print(len(html))
