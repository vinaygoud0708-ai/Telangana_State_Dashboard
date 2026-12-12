import json
D=json.load(open('/mnt/project-files/sc-seats-district/calc.json'))
R={r[1]:r for r in D['R']}; sh=D['sh']; b=D['b']; ac=D['ac']; acq=D['acq']
TE={'Rangareddy':'రంగారెడ్డి','Hyderabad':'హైదరాబాద్','Medchal-Malkajgiri':'మేడ్చల్-మల్కాజిగిరి','Wanaparthy':'వనపర్తి','Sangareddy':'సంగారెడ్డి','Nagarkurnool':'నాగర్‌కర్నూల్','Jogulamba Gadwal':'జోగులాంబ గద్వాల','Yadadri Bhuvanagiri':'యాదాద్రి భువనగిరి','Mancherial':'మంచిర్యాల','Nalgonda':'నల్గొండ','Mahabubnagar':'మహబూబ్‌నగర్','Adilabad':'ఆదిలాబాద్','Peddapalli':'పెద్దపల్లి','Karimnagar':'కరీంనగర్','Warangal':'వరంగల్','Suryapet':'సూర్యాపేట','Mahabubabad':'మహబూబాబాద్','Hanumakonda':'హనుమకొండ','Jangaon':'జనగామ','Kumuram Bheem':'కుమురంభీం ఆసిఫాబాద్','Vikarabad':'వికారాబాద్','Jayashankar':'జయశంకర్ భూపాలపల్లి','Khammam':'ఖమ్మం','Siddipet':'సిద్దిపేట','Bhadradri Kothagudem':'భద్రాద్రి కొత్తగూడెం','Narayanpet':'నారాయణపేట','Rajanna Sircilla':'రాజన్న సిరిసిల్ల','Mulugu':'ములుగు','Medak':'మెదక్','Kamareddy':'కామారెడ్డి','Jagtial':'జగిత్యాల','Nizamabad':'నిజామాబాద్','Nirmal':'నిర్మల్'}
NOW={'Mancherial':(2,'చెన్నూర్, బెల్లంపల్లి'),'Jagtial':(1,'ధర్మపురి'),'Karimnagar':(2,'చొప్పదండి, మానకొండూర్'),'Kamareddy':(1,'జుక్కల్'),
'Sangareddy':(2,'ఆందోల్, జహీరాబాద్'),'Rangareddy':(1,'చేవెళ్ల'),'Vikarabad':(1,'వికారాబాద్'),'Hyderabad':(1,'కంటోన్మెంట్'),'Nagarkurnool':(1,'అచ్చంపేట'),
'Jogulamba Gadwal':(1,'అలంపూర్'),'Nalgonda':(1,'నకిరేకల్'),'Suryapet':(1,'తుంగతుర్తి'),'Jangaon':(1,'స్టేషన్ ఘన్‌పూర్'),'Warangal':(1,'వర్ధన్నపేట'),'Khammam':(2,'సత్తుపల్లి, మధిర')}
assert sum(v[0] for v in NOW.values())==19 and sum(b.values())==28 and sum(ac.values())==182
# borderline: fraction within 0.07 of the cut (0.529 in / 0.517 out)
def flag(k):
    f=sh[k]%1
    if b[k]>int(sh[k]) and f<0.575: return 'in'
    if b[k]==int(sh[k]) and f>0.47: return 'out'
    return ''
rows=''
for k in sorted(sh,key=lambda k:-sh[k]):
    r=R[k]; fl=flag(k); n=NOW.get(k,(0,''))
    ch=b[k]-n[0]; cs=('+%d'%ch if ch>0 else ('%d'%ch if ch<0 else '='))
    cls={'in':' class=wi','out':' class=wo'}.get(fl,'')
    mark={'in':' ⚠','out':' ⚠'}.get(fl,'')
    rows+=(f"<tr{cls}><td class=b>{TE[k]}{mark}</td><td class=n>{r[5]:,}</td><td class=n>{r[6]*100:.1f}%</td><td class=c>{ac[k]}</td>"
           f"<td class=n>{sh[k]:.2f}</td><td class='c big'>{b[k]}</td><td class=c>{n[0]}</td><td class=c>{cs}</td></tr>")
nowrows=''.join(f"<tr><td class=b>{TE[k]}</td><td class=c>{v[0]}</td><td>{v[1]}</td><td class=c>{b[k]}</td></tr>" for k,v in sorted(NOW.items(),key=lambda t:-t[1][0]))
whole=[k for k in sh if int(sh[k])>=1]
frac_order=sorted(sh,key=lambda k:-(sh[k]%1))
fr=''.join(f"<tr{' class=wo' if i>=18 else ''}><td class=c>{i+1}</td><td>{TE[k]}{' (రెండో సీటు)' if int(sh[k])>=1 else ''}</td><td class=n>{sh[k]%1:.2f}</td><td>{'వస్తుంది' if i<18 else 'రాదు'}</td></tr>" for i,k in enumerate(frac_order[:22]))
P=D['P'];SC=D['SC'];q=D['q']
CSS='''@font-face{font-family:T;src:url(file:///root/.fonts/noto-sans-telugu-telugu-400-normal.woff2);font-weight:400}
@font-face{font-family:T;src:url(file:///root/.fonts/noto-sans-telugu-telugu-700-normal.woff2);font-weight:700}
@font-face{font-family:L;src:url(file:///root/.fonts/noto-sans-telugu-latin-400-normal.woff2);font-weight:400}
@font-face{font-family:L;src:url(file:///root/.fonts/noto-sans-telugu-latin-700-normal.woff2);font-weight:700}
body{font-family:L,T,sans-serif;font-size:10.5pt;line-height:1.5;color:#1a1a1a;margin:0}
h1{font-size:17pt;margin:0 0 1mm;color:#7a2e0e}h2{font-size:13.5pt;margin:4mm 0 1.5mm;color:#7a2e0e;border-bottom:2px solid #c55a11;padding-bottom:1mm}
.pb{page-break-before:always}
table{border-collapse:collapse;width:100%;font-size:9.6pt;margin:1.5mm 0;page-break-inside:auto}tr{page-break-inside:avoid}
th,td{border:1px solid #bbb;padding:.7mm 1.4mm;vertical-align:middle}th{background:#f3e3d6;text-align:center;font-size:9pt;line-height:1.3}
td.n{text-align:right;white-space:nowrap}td.c{text-align:center}td.b{font-weight:700}td.big{font-weight:700;font-size:11pt}
tr.wi td{background:#fff4d6}tr.wo td{background:#fde2e2}tfoot td{font-weight:700;background:#eee}
.box{background:#f7f7f7;border-left:4px solid #c55a11;padding:2mm 3mm;margin:2mm 0}
.small{font-size:9pt;color:#444}ol,ul{margin:1mm 0 1mm 5mm;padding-left:3mm}li{margin:.6mm 0}
.calc{background:#eef5ff;border-left:4px solid #2f5597;padding:1.5mm 3mm;margin:1.5mm 0}
.sw{display:inline-block;width:10px;height:10px;border:1px solid #999;vertical-align:middle;margin:0 2px}'''
H=f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<h1>తెలంగాణ: ఏ జిల్లాకు ఎన్ని SC అసెంబ్లీ సీట్లు?</h1>
<div class=small>182 అసెంబ్లీ సీట్ల ప్రకారం జిల్లాల వారీ ప్రాథమిక అధ్యయనం · 2011 జనాభా లెక్కలు · డిసెంబర్ 2026</div>
<div class=box><b>ముఖ్యాంశాలు</b><ul>
<li>182 సీట్లలో <b>28 SC సీట్లు</b> వస్తాయి. ఇప్పుడు 119 లో 19 ఉన్నాయి. అంటే 9 పెరుగుతాయి.</li>
<li>33 జిల్లాల్లో <b>27 జిల్లాలకు ఒక్కో SC సీటు</b>, <b>రంగారెడ్డికి 2</b>. <b>6 జిల్లాలకు SC సీటు రాదు</b>: ఆదిలాబాద్, వనపర్తి, జయశంకర్ భూపాలపల్లి, నారాయణపేట, కుమురంభీం ఆసిఫాబాద్, ములుగు.</li>
<li>ఇప్పుడు 2 SC సీట్లు ఉన్న మంచిర్యాల, కరీంనగర్, సంగారెడ్డి, ఖమ్మం ఒక్కోటికి తగ్గే అవకాశం ఉంది. సిద్దిపేట, పెద్దపల్లి, నిర్మల్ సహా 12 జిల్లాలకు కొత్తగా SC సీటు వస్తుంది.</li>
<li><b>అంచు మీద ఉన్నవి (⚠):</b> నిర్మల్, మహబూబాబాద్, రాజన్న సిరిసిల్ల కొద్ది తేడాతో సీటు పొందుతాయి. నల్గొండ రెండో సీటు, ఆదిలాబాద్, వనపర్తి, జయశంకర్, నారాయణపేట కొద్ది తేడాతో కోల్పోతాయి.</li></ul></div>

<h2>1. జిల్లాల వారీ SC సీట్లు</h2>
<table><thead><tr><th>జిల్లా</th><th>SC జనాభా<br>(2011)</th><th>SC %</th><th>మొత్తం<br>సీట్లు<br>(182 లో)</th><th>SC వాటా</th><th>SC సీట్లు<br>(అంచనా)</th><th>ఇప్పుడు<br>SC సీట్లు<br>(119 లో)</th><th>మార్పు</th></tr></thead>
<tbody>{rows}</tbody>
<tfoot><tr><td>తెలంగాణ</td><td class=n>{SC:,}</td><td class=n>{SC/P*100:.2f}%</td><td class=c>182</td><td class=n>28.00</td><td class=c>28</td><td class=c>19</td><td class=c>+9</td></tr></tfoot></table>
<div class=small><span class=sw style="background:#fff4d6"></span> కొద్ది తేడాతో సీటు వస్తుంది &nbsp; <span class=sw style="background:#fde2e2"></span> కొద్ది తేడాతో సీటు రాదు &nbsp; · జిల్లాలు SC వాటా ఎక్కువ నుండి తక్కువ వరుసలో ఉన్నాయి.<br>
“ఇప్పుడు” కాలమ్: 2008 నుండి ఉన్న 19 SC సీట్లను ఇప్పటి జిల్లాల్లో చూపాం (వివరాలు సెక్షన్ 4). కొన్ని సీట్లు రెండు జిల్లాల్లో విస్తరించి ఉన్నాయి; ఎక్కువ భాగం ఉన్న జిల్లాలో లెక్కించాం.</div>

<h2 class=pb>2. లెక్క ఎలా చేశాం (ఫార్ములా)</h2>
<ol>
<li><b>రాష్ట్రానికి ఎన్ని SC సీట్లు:</b> రాష్ట్ర జనాభాలో SC ఎంత శాతమో, సీట్లలో కూడా అంతే శాతం.
<div class=calc>SC జనాభా {SC:,} ÷ రాష్ట్ర జనాభా {P:,} = {SC/P*100:.2f}%<br>182 × {SC/P*100:.2f}% = {SC/P*182:.2f} → <b>28 సీట్లు</b></div></li>
<li><b>ఒక్క SC సీటుకు ఎంత SC జనాభా:</b>
<div class=calc>{SC:,} ÷ 28 = <b>{q:,.0f}</b> మంది SC లకు ఒక SC సీటు</div></li>
<li><b>జిల్లా వాటా:</b> జిల్లా SC జనాభాను ఈ సంఖ్యతో భాగిస్తాం.
<div class=calc>ఉదా: రంగారెడ్డి {R['Rangareddy'][5]:,} ÷ {q:,.0f} = {sh['Rangareddy']:.2f} &nbsp;·&nbsp; నిర్మల్ {R['Nirmal'][5]:,} ÷ {q:,.0f} = {sh['Nirmal']:.2f} &nbsp;·&nbsp; ఆదిలాబాద్ {R['Adilabad'][5]:,} ÷ {q:,.0f} = {sh['Adilabad']:.2f}</div></li>
<li><b>పూర్తి సీట్లు ముందు:</b> వాటా 1 దాటిన 10 జిల్లాలకు ఒక్కో సీటు (రంగారెడ్డి, నల్గొండ, ఖమ్మం, సంగారెడ్డి, హైదరాబాద్, మేడ్చల్, నిజామాబాద్, హనుమకొండ, సూర్యాపేట, మంచిర్యాల) = 10 సీట్లు.</li>
<li><b>మిగిలిన 18 సీట్లు:</b> దశాంశ భాగం (వాటాలో 1 తీసేశాక మిగిలింది) ఎక్కువ ఉన్న జిల్లాల నుండి వరుసగా 18 జిల్లాలకు. ఈ పద్ధతిని “అత్యధిక శేషం పద్ధతి” అంటారు.</li>
<li><b>జిల్లాలో ఏ సీటు SC:</b> కొత్త సీట్ల సరిహద్దులు గీశాక, జిల్లాలో SC శాతం అత్యధికంగా ఉన్న సీటు SC అవుతుంది.</li></ol>
<h3 style="margin:2mm 0 1mm;font-size:11pt">మిగిలిన 18 సీట్లు ఎవరికి (దశాంశ భాగం వరుస)</h3>
<table><thead><tr><th>వరుస</th><th>జిల్లా</th><th>దశాంశ భాగం</th><th>సీటు</th></tr></thead><tbody>{fr}</tbody></table>
<div class=box><b>ఈ పద్ధతి ఎందుకు?</b> “సగం (0.50) దాటితే ఒక సీటు” అనే నియమం పెడితే మొత్తం 30 SC సీట్లు అవుతాయి. కానీ రాజ్యాంగం ప్రకారం 28 మాత్రమే ఉండాలి. అత్యధిక శేషం పద్ధతి సరిగ్గా 28 ఇస్తుంది, ఎక్కువ దశాంశం ఉన్న జిల్లాకు ముందు ప్రాధాన్యం ఇస్తుంది. కమిషన్ ఈ దశాంశ నియమాన్ని ఎక్కడా ప్రకటించలేదు. కాబట్టి ఇది మా అంచనా పద్ధతి.<br>
<b>మొత్తం సీట్లు (182 లో):</b> జిల్లా జనాభా ÷ ఒక సీటుకు సగటు జనాభా ({P/182:,.0f}). ఉదా: నిర్మల్ {R['Nirmal'][2]:,} ÷ {P/182:,.0f} = {acq['Nirmal']:.2f} → 4. హైదరాబాద్ (20.50 → 20 లేదా 21), హనుమకొండ (5.52 → 5 లేదా 6) అంచు మీద ఉన్నాయి. ఇది SC లెక్కను మార్చదు.</div>

<h2 class=pb>3. దీనికి చట్టం మద్దతు ఉందా?</h2>
<table><thead><tr><th style="width:30%">నిబంధన</th><th>ఏం చెబుతుంది</th><th style="width:22%">మా లెక్కలో ఏ భాగానికి</th></tr></thead><tbody>
<tr><td class=b>రాజ్యాంగం ఆర్టికల్ 332(3)</td><td>అసెంబ్లీలో SC సీట్లు రాష్ట్ర జనాభాలో SC నిష్పత్తికి వీలైనంత దగ్గరగా ఉండాలి.</td><td>రాష్ట్రానికి 28 సీట్లు. <b>పూర్తి మద్దతు.</b></td></tr>
<tr><td class=b>పునర్విభజన చట్టం 2002, సెక్షన్ 8</td><td>ఆర్టికల్ 330, 332 ప్రకారం SC, ST సీట్ల సంఖ్యను కమిషన్ నిర్ణయిస్తుంది.</td><td>రాష్ట్రానికి 28. <b>మద్దతు.</b></td></tr>
<tr><td class=b>అదే చట్టం, సెక్షన్ 9(1)(c)</td><td>SC సీట్లు రాష్ట్రంలోని వేర్వేరు ప్రాంతాల్లో విస్తరించి ఉండాలి, SC శాతం ఎక్కువ ఉన్న చోట ఉండాలి.</td><td>జిల్లాల వారీ పంపకం, జిల్లాలో ఎక్కువ SC % సీటు. <b>మద్దతు ఉంది, కానీ జిల్లా పదం లేదు.</b></td></tr>
<tr><td class=b>పునర్విభజన (రెండో) బిల్లు 2026</td><td>పార్లమెంటు ఆమోదించింది (రాష్ట్రాల ఆమోదం పెండింగ్). సెక్షన్ 8, 9 లో ఇవే నిబంధనలు. 2002 చట్టం స్థానంలో వస్తుంది.</td><td>పై పద్ధతి అలాగే కొనసాగుతుంది.</td></tr>
<tr><td class=b>2002 కమిషన్ మార్గదర్శకాలు (2004)</td><td>రాష్ట్ర SC సీట్లు జనాభా నిష్పత్తిలో; తర్వాత జిల్లాల వారీగా SC సీట్ల సంఖ్య వేరుగా లెక్కించాలి; జిల్లాలో SC శాతం ఎక్కువ ఉన్న సీట్లు SC.</td><td>జిల్లా పంపకానికి ఆధారం. <b>చట్టం కాదు, అధికారిక పద్ధతి.</b></td></tr>
</tbody></table>
<div class=box><b>సారాంశం:</b> రాష్ట్రానికి 28 SC సీట్లు అనేది చట్టం ప్రకారం దాదాపు ఖచ్చితం. జిల్లాల వారీ పంపకం చట్టం సూత్రం (విస్తరణ + SC ఎక్కువ ఉన్న చోట) మరియు 2008 కమిషన్ పద్ధతి మీద ఆధారపడింది. దశాంశ భాగాన్ని ఎలా పంచుతారో కమిషన్ ప్రకటించలేదు, కాబట్టి ⚠ గుర్తు ఉన్న జిల్లాల ఫలితం మారవచ్చు. కమిషన్ తుది ఉత్తర్వులను కోర్టులో ప్రశ్నించలేరు (మేఘరాజ్ కొఠారి కేసు, 1966), కాబట్టి ముసాయిదా దశలోనే అభ్యంతరాలు చెప్పాలి.</div>

<h2>4. గతంలో ఎలా చేశారు (2008 పునర్విభజన)</h2>
<ul>
<li>2002 లో ఏర్పడిన కమిషన్ (జస్టిస్ కుల్దీప్ సింగ్) 2001 జనాభా లెక్కలతో పని చేసింది. ఉమ్మడి AP ముసాయిదా జనవరి 2007 లో వచ్చింది, తుది ఉత్తర్వు 19 ఫిబ్రవరి 2008 నుండి అమలులోకి వచ్చింది.</li>
<li>పద్ధతి: ముందు రాష్ట్ర SC సీట్లు (ఉమ్మడి AP లో 294 లో 48), తర్వాత ఒక్కో జిల్లాకు దాని SC జనాభా ప్రకారం సీట్లు, చివరగా జిల్లాలో SC శాతం ఎక్కువ ఉన్న సీటు SC. ఉదా: ప్రకాశం వాటా 2.53 కు 3 సీట్లు, కృష్ణా 2.91 కు 3 సీట్లు ఇచ్చారు.</li>
<li>ఫలితం: తెలంగాణ ప్రాంతంలో SC సీట్లు <b>15 నుండి 19</b> కి పెరిగాయి (119 లో). ST సీట్లు 7 నుండి 12.</li>
<li>2007 ముసాయిదాలో పాత 10 జిల్లాల SC సీట్లు: ఆదిలాబాద్ 2, నిజామాబాద్ 1, కరీంనగర్ 3, మెదక్ 2, రంగారెడ్డి 2, హైదరాబాద్ 1, మహబూబ్‌నగర్ 2, నల్గొండ 2, వరంగల్ 2, ఖమ్మం 2 = 19.</li>
<li>పాత SC సీట్లు చాలా మారాయి: SC శాతం మారిన చోట కమిషన్ రిజర్వేషన్‌ను కొత్త సీటుకు మార్చింది. ఈసారి కూడా అలాగే జరిగే అవకాశం ఉంది.</li></ul>
<h3 style="margin:2mm 0 1mm;font-size:11pt">ఇప్పుడున్న 19 SC సీట్లు ఇప్పటి జిల్లాల్లో, కొత్త అంచనాతో పోలిక</h3>
<table><thead><tr><th>జిల్లా</th><th>ఇప్పుడు</th><th>ఇప్పటి SC సీట్లు</th><th>182 లో అంచనా</th></tr></thead><tbody>{nowrows}</tbody></table>
<div class=small>మిగిలిన 18 జిల్లాల్లో ఇప్పుడు SC సీటు లేదు; వాటిలో 12 జిల్లాలకు కొత్తగా SC సీటు వచ్చే అవకాశం ఉంది.</div>

<h2>5. పరిమితులు, ఇంకా చేయాల్సింది</h2>
<ul class=small>
<li><b>సమాచార మూలం:</b> 2011 జనాభా లెక్కలు, ఇప్పటి 33 జిల్లాల SC, ST జనాభా (మొత్తం 3,50,03,674; SC 54,08,800).</li>
<li>కమిషన్ 2027 జనాభా లెక్కలు వాడితే SC శాతాలు, సీట్లు మారతాయి.</li>
<li>మొత్తం సీట్లు 179 అయినా రాష్ట్ర SC సీట్లు 28 గానే ఉంటాయి (179 × 15.45% = 27.66 → 28), కానీ జిల్లా వాటాలు కొద్దిగా మారతాయి.</li>
<li>దశాంశ భాగం పంచే నియమం ప్రకటించలేదు. ⚠ జిల్లాలు రెండు వైపులా మారవచ్చు.</li>
<li>ఏ సీటు SC అవుతుందో తెలియాలంటే, ప్రతి జిల్లాలో కొత్త సరిహద్దులతో మండలాల వారీ SC శాతం లెక్కించాలి (నిర్మల్‌కు ఈ పని జరిగింది).</li></ul>
</body></html>'''
open('/tmp/screp.html','w').write(H)
