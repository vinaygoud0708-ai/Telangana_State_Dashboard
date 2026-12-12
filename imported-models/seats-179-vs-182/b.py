import json
d=json.load(open('/mnt/project-files/sc-seats-district/calc.json')); S=json.load(open('seats.json'))
R={r[1]:r for r in d['R']}; P=d['P']; SC=d['SC']; q=SC/28
te={'Adilabad':'ఆదిలాబాద్','Kumuram Bheem':'కుమ్రంభీం ఆసిఫాబాద్','Mancherial':'మంచిర్యాల','Nirmal':'నిర్మల్','Nizamabad':'నిజామాబాద్','Kamareddy':'కామారెడ్డి','Karimnagar':'కరీంనగర్','Jagtial':'జగిత్యాల','Peddapalli':'పెద్దపల్లి','Rajanna Sircilla':'రాజన్న సిరిసిల్ల','Medak':'మెదక్','Sangareddy':'సంగారెడ్డి','Siddipet':'సిద్దిపేట','Hyderabad':'హైదరాబాద్','Rangareddy':'రంగారెడ్డి','Medchal-Malkajgiri':'మేడ్చల్-మల్కాజిగిరి','Vikarabad':'వికారాబాద్','Mahabubnagar':'మహబూబ్‌నగర్','Nagarkurnool':'నాగర్‌కర్నూల్','Wanaparthy':'వనపర్తి','Jogulamba Gadwal':'జోగులాంబ గద్వాల','Narayanpet':'నారాయణపేట','Nalgonda':'నల్గొండ','Suryapet':'సూర్యాపేట','Yadadri Bhuvanagiri':'యాదాద్రి భువనగిరి','Hanumakonda':'హనుమకొండ','Warangal':'వరంగల్','Jangaon':'జనగాం','Jayashankar':'జయశంకర్ భూపాలపల్లి','Mulugu':'ములుగు','Mahabubabad':'మహబూబాబాద్','Khammam':'ఖమ్మం','Bhadradri Kothagudem':'భద్రాద్రి కొత్తగూడెం'}
order=list(te)
assert set(order)==set(R)
fmt=lambda x:f"{x:,.0f}" if x<1e5 else (lambda s:s)(ind(x))
def ind(x):
    s=str(int(round(x)));h,t=s[:-3],s[-3:]
    while len(h)>2: t=h[-2:]+','+t; h=h[:-2]
    return (h+','+t) if h else t
rows=''
tot={182:0,179:0,'sc':0}
for k in order:
    r=R[k]; pop=r[2]; sc=r[5]; scq=sc/q; scs=int(scq)+(1 if d['b'][k]>int(scq) else 0)
    assert scs==d['b'][k]
    cells=''
    diff = S['182']['lr'][k]!=S['179']['hh'][k]
    for N,key in ((182,'lr'),(179,'hh')):
        s=S[str(N)][key][k]; avg=S[str(N)]['avg']; a=pop/s; dv=(a/avg-1)*100
        tot[N]+=s
        cls=' bad' if abs(dv)>10 else ''
        cells+=f'<td class="c b{" ch" if diff else ""}">{s}</td><td class="n">{ind(a)}</td><td class="n{cls}">{dv:+.1f}%</td>'
    tot['sc']+=scs
    frac=scq%1
    mark=''
    if k in('Nirmal','Mahabubabad','Rajanna Sircilla','Nalgonda','Adilabad','Wanaparthy','Jayashankar','Narayanpet'): mark=' edge'
    rows+=f'<tr><td>{te[k]}</td><td class="n">{ind(pop)}</td>{cells}<td class="n">{ind(sc)}</td><td class="n">{r[6]*100:.1f}%</td><td class="n{mark}">{scq:.2f}</td><td class="c big">{scs}</td></tr>'
print(tot)
html=f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:T;src:url(file:///root/.fonts/noto-sans-telugu-telugu-400-normal.woff2);font-weight:400}}
@font-face{{font-family:T;src:url(file:///root/.fonts/noto-sans-telugu-telugu-700-normal.woff2);font-weight:700}}
@font-face{{font-family:L;src:url(file:///root/.fonts/noto-sans-telugu-latin-400-normal.woff2);font-weight:400}}
@font-face{{font-family:L;src:url(file:///root/.fonts/noto-sans-telugu-latin-700-normal.woff2);font-weight:700}}
body{{font-family:L,T,sans-serif;font-size:7.6pt;line-height:1.32;color:#1a1a1a;margin:0}}
h1{{font-size:12.5pt;margin:0;color:#7a2e0e}} .sub{{color:#555;margin:0 0 1.2mm}}
table{{border-collapse:collapse;width:100%;margin:1mm 0}} th,td{{border:1px solid #bbb;padding:.15mm 1mm}}
th{{background:#f3e3d6;font-size:7.2pt;line-height:1.2}} td.n{{text-align:right;white-space:nowrap}} td.c{{text-align:center}} td.b{{font-weight:700}}
td.big{{font-weight:700;background:#e4f0e0}} td.ch{{background:#ffe08a}} td.bad{{color:#b00000;font-weight:700}} td.edge{{background:#fde2e2}}
tfoot td{{font-weight:700;background:#eee}} .box{{display:flex;gap:2mm}} .box div{{flex:1;border:1px solid #c55a11;border-radius:1.5mm;padding:1mm 1.6mm}}
b.h{{color:#7a2e0e}} p{{margin:.6mm 0}}
</style></head><body>
<h1>179 సీట్లు vs 182 సీట్లు – జిల్లాల వారీగా అసెంబ్లీ సీట్లు, సగటు జనాభా, ఎస్సీ సీట్లు</h1>
<p class="sub">ప్రాథమిక అధ్యయనం · ఆధారం: జనాభా లెక్కలు 2011 (తెలంగాణ మొత్తం 3,50,03,674; ఎస్సీ 54,08,800 = 15.45%) · ఇప్పటి 33 జిల్లాలు · 10 డిసెంబర్ 2026</p>
<div class="box">
<div><b class="h">సందర్భం 1: 182 సీట్లు</b><br>రాష్ట్ర సగటు = 3,50,03,674 ÷ 182 = <b>1,92,328</b> మంది ఒక్క సీటుకు.<br>±10% పరిధి = 1,73,095 నుంచి 2,11,561.</div>
<div><b class="h">సందర్భం 2: 179 సీట్లు</b><br>రాష్ట్ర సగటు = 3,50,03,674 ÷ 179 = <b>1,95,551</b> మంది ఒక్క సీటుకు.<br>±10% పరిధి = 1,75,996 నుంచి 2,15,106.</div>
</div>
<table><thead>
<tr><th rowspan=2>జిల్లా</th><th rowspan=2>జనాభా 2011</th><th colspan=3>182 సీట్లు అయితే</th><th colspan=3>179 సీట్లు అయితే</th><th colspan=4>ఎస్సీ సీట్లు (రెండింటిలో ఒకటే)</th></tr>
<tr><th>సీట్లు</th><th>ఒక్క సీటుకు సగటు జనాభా</th><th>రాష్ట్ర సగటు కంటే తేడా</th><th>సీట్లు</th><th>ఒక్క సీటుకు సగటు జనాభా</th><th>రాష్ట్ర సగటు కంటే తేడా</th><th>ఎస్సీ జనాభా</th><th>ఎస్సీ %</th><th>ఎస్సీ జనాభా ÷ 1,93,171</th><th>ఎస్సీ సీట్లు</th></tr></thead>
<tbody>{rows}</tbody>
<tfoot><tr><td>మొత్తం</td><td class="n">3,50,03,674</td><td class="c">{tot[182]}</td><td class="n">1,92,328</td><td></td><td class="c">{tot[179]}</td><td class="n">1,95,551</td><td></td><td class="n">54,08,800</td><td class="n">15.45%</td><td class="n">28.00</td><td class="c">{tot['sc']}</td></tr></tfoot></table>
<p><b class="h">సీట్లు ఎలా లెక్కించాం:</b> జిల్లా జనాభా ÷ రాష్ట్ర సగటు = జిల్లా వాటా (ఉదా: నిర్మల్ 7,09,418 ÷ 1,92,328 = 3.69 → 4 సీట్లు). ముందు పూర్తి అంకెలు ఇచ్చి, మిగిలిన సీట్లు భిన్నం (దశాంశం) ఎక్కువ ఉన్న జిల్లాలకు ఇచ్చాం. 179 లో "చిన్న జిల్లాకు న్యాయం" పద్ధతి (Huntington-Hill) వాడాం, లేకపోతే ములుగుకు 1 సీటే వచ్చి అది సగటు కంటే 51% పెద్దదవుతుంది. జిల్లా సగటు = జిల్లా జనాభా ÷ ఆ జిల్లా సీట్లు. జిల్లా సరిహద్దు దాటకూడదు కాబట్టి ప్రతి జిల్లా సీటు సగటు ±10% లోపల ఉండాలి.</p>
<p><b class="h">179 లో తేడా వచ్చే 3 జిల్లాలు (పసుపు రంగు):</b> రంగారెడ్డి 13→12, మేడ్చల్-మల్కాజిగిరి 13→12, భద్రాద్రి కొత్తగూడెం 6→5. ఎందుకంటే 3 సీట్లు తగ్గినప్పుడు, వాటా దశాంశం తక్కువగా ఉన్న జిల్లాల నుంచే తగ్గుతాయి (రంగారెడ్డి 12.62→12.41, మేడ్చల్ 12.79→12.58, భద్రాద్రి 5.56→5.47). మిగిలిన 30 జిల్లాల సీట్లు మారవు. <b>ఎరుపు అంకె</b> = ±10% దాటిన జిల్లా (ఆసిఫాబాద్, ములుగు చిన్నవి; నాగర్‌కర్నూల్ పెద్దది; 182 లో హనుమకొండ పాత కూర్పుతో +10.5%); ఇక్కడ కమిషన్ ప్రత్యేక మినహాయింపు ఇవ్వాల్సి వస్తుంది.</p>
<p><b class="h">ఎస్సీ సీట్లు ఎలా, ఎందుకు:</b> (1) రాష్ట్రంలో ఎస్సీలు 15.45%. 182 × 15.45% = 28.12 → <b>28</b>; 179 × 15.45% = 27.66 → <b>28</b>. రెండింటిలోనూ 28. (2) ఒక్క ఎస్సీ సీటుకు ఎస్సీ జనాభా = 54,08,800 ÷ 28 = <b>1,93,171</b> (రెండు సందర్భాల్లో ఒకటే, అందుకే జిల్లా పంపిణీ కూడా ఒకటే). (3) జిల్లా ఎస్సీ జనాభా ÷ 1,93,171 = ఆ జిల్లా వాటా. పూర్తి అంకెలతో 10 సీట్లు వచ్చాయి (రంగారెడ్డి 1, హైదరాబాద్ 1, మేడ్చల్ 1, సంగారెడ్డి 1, నల్గొండ 1, మంచిర్యాల 1, ఖమ్మం 1, సూర్యాపేట 1, హనుమకొండ 1, నిజామాబాద్ 1). మిగిలిన 18 సీట్లు దశాంశం ఎక్కువ ఉన్న జిల్లాలకు ఇచ్చాం (2004 కమిషన్ మార్గదర్శకాల ప్రకారం జిల్లా వారీ పంపిణీ, జిల్లాలో ఎస్సీ % ఎక్కువ ఉన్న సీటు రిజర్వ్). ఫలితం: రంగారెడ్డి 2, మరో 26 జిల్లాలకు 1 చొప్పున; <b>ఆదిలాబాద్, ఆసిఫాబాద్, వనపర్తి, జయశంకర్ భూపాలపల్లి, నారాయణపేట, ములుగు – 0.</b></p>
<p><b class="h">అంచున ఉన్నవి (గులాబీ రంగు):</b> చివరగా సీటు పొందినవి నిర్మల్ 0.56, మహబూబాబాద్ 0.54, సిరిసిల్ల 0.53. కొద్దిలో కోల్పోయినవి నల్గొండ 2వ సీటు (1.52), ఆదిలాబాద్ 0.51, వనపర్తి 0.48, జయశంకర్ 0.48, నారాయణపేట 0.47. కమిషన్ వేరే పద్ధతి (జిల్లా సీట్లు × ఎస్సీ %) వాడితే మహబూబాబాద్ బయటకు, ఆదిలాబాద్ లోపలికి రావచ్చు.</p>
<p style="color:#555"><b>పరిమితులు:</b> 2021 లో హనుమకొండ–వరంగల్ మండలాల మార్పు తర్వాత ఇద్దరికీ కలిపి 9 సీట్లే, కానీ విభజన హనుమకొండ 4 / వరంగల్ 5 అయ్యే అవకాశం ఎక్కువ (ఈ పట్టికలో పాత కూర్పు 5/4); ఎస్సీ సీటు రెండింటికీ 1 చొప్పునే. 2027 జనాభా లెక్కలు వస్తే అన్ని అంకెలు మారతాయి. ఎస్టీ సీట్లు ఈ నోట్‌లో లేవు.</p>
</body></html>'''
open('/tmp/n/note.html','w').write(html)
