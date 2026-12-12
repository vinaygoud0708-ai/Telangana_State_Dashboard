import base64
from plans import *
import run04
PLANS=[run04.P4]
from maps import resl, NM
from respage import respage
img=lambda f:'data:image/jpeg;base64,'+base64.b64encode(open(f,'rb').read()).decode()
TN={'AMR: నిర్మల్ రూరల్–సారంగాపూర్':'నిర్మల్ రూరల్–సారంగాపూర్ (AMR సీటు)','Adilabad':'ఆదిలాబాద్','Talamadugu–Indervelly':'తలమడుగు–ఇంద్రవెల్లి','Utnoor':'ఉట్నూర్','Boath–Khanapur':'బోథ్–ఖానాపూర్',
'Jainad–Talamadugu':'జైనథ్–తలమడుగు','Boath':'బోథ్','Khanapur':'ఖానాపూర్','Bhainsa–Kubeer':'భైంసా–కుబీర్','Nirmal Town':'నిర్మల్ టౌన్','Asifabad–Bellampalli':'ఆసిఫాబాద్–బెల్లంపల్లి',
'Sirpur':'సిర్పూర్','Jainoor–Kerameri':'జైనూర్–కెరమెరి','Kagaznagar':'కాగజ్‌నగర్','Chennur':'చెన్నూర్','Luxettipet':'లక్సెట్టిపేట','Mancherial':'మంచిర్యాల'}
RT={'ST':'ST','ST*':'ST (3 వస్తే)','SC':'SC','SC*':'SC (3 వస్తే)'}
MN=dict(NM); MN.update({'Soan (AMR part)':'Soan భాగం (Jafrapur, Madhapur, Pakpatla, New Velmal, Siddankunta New)','Soan (rest)':'Soan మిగతా గ్రామాలు','Nirmal Rural W (AMR part)':'Nirmal Rural వెస్ట్ ముక్కలో 8 గ్రామాలు (Vengvapet, Talwada, Langdapur, Manjlapur, Thamsa, New Mujgi, Koutla K, Chityal)','Nirmal Rural W (rest)':'Nirmal Rural వెస్ట్ ముక్కలో మిగతా 6 గ్రామాలు (Akkapur, Kondapur, Dyangapur, Ranapur, Thimmapur, Mambapur)','Mudhole (Ashta)':'Mudhole భాగం: Ashta గ్రామం','Mudhole (rest)':'Mudhole (Ashta తప్ప)'}); MN.update({'Nirmal':'Nirmal Town','Nirmal Rural W':'Nirmal Rural (పడమటి ముక్క)','Nirmal Rural E':'Nirmal Rural (తూర్పు ముక్క)','Chintalamanepally':'Chintalamanepally','Bhoraj + Jainad + Sathnala':'Jainad (+Bhoraj, Sathnala)','Boath + Sonala':'Boath (+Sonala)'})
f=lambda n:f'{n:,.0f}'
NOTE={4:'AMR సీటు: సారంగాపూర్, దిలావర్‌పూర్, లోకేశ్వరం, బాసర మండలాలు మొత్తం + నిర్మల్ రూరల్ 8 గ్రామాలు + సోన్ 5 గ్రామాలు + ముధోల్ నుంచి అష్ట గ్రామం (బాసర–లోకేశ్వరం కలిపేందుకు) + నర్సాపూర్ G, కుంటాల (జనాభా సరిపోవడానికి). ఆదిలాబాద్ వైపు ADB179-02 లాగే (ఖానాపూర్ ST).',1:'AMR సీటు: నిర్మల్ రూరల్ పడమటి ముక్క (దిలావర్‌పూర్ వైపు, 14 గ్రామాలు), దిలావర్‌పూర్, లోకేశ్వరం, సారంగాపూర్, నర్సాపూర్ (G), ముధోల్, బాసర. కుంటాల భైంసా సీటులోకి. నిర్మల్ టౌన్, తూర్పు ముక్క టౌన్ సీటులో.',
2:'AMR సీటు కూర్పు 1 లాగే (నిర్మల్ రూరల్ వెస్ట్ + ముధోల్ + బాసర). తేడా ఆదిలాబాద్ వైపు: ఖానాపూర్ సీటు (ఖానాపూర్, ఉట్నూర్, నార్నూర్, కడెం, దస్తురాబాద్, పెంబి) ST శాతంలో 2వ స్థానంలో ఉంది, కాబట్టి ST సీట్లు 2 వచ్చినా ఖానాపూర్ ST అవుతుంది.',
3:'AMR సీటు: నిర్మల్ రూరల్ పూర్తి మండలం (రెండు ముక్కలూ), సారంగాపూర్, నర్సాపూర్ (G), లోకేశ్వరం, ముధోల్, బాసర. కుంటాల భైంసా సీటులోకి, దిలావర్‌పూర్ టౌన్ సీటులోకి. ఆదిలాబాద్ వైపు కూర్పు 2 లాగే (ఖానాపూర్ ST).'}
CSS='''@font-face{font-family:T;src:url(file:///root/.fonts/noto-sans-telugu-telugu-400-normal.woff2);font-weight:400}
@font-face{font-family:T;src:url(file:///root/.fonts/noto-sans-telugu-telugu-700-normal.woff2);font-weight:700}
@font-face{font-family:L;src:url(file:///root/.fonts/noto-sans-telugu-latin-400-normal.woff2);font-weight:400}
@font-face{font-family:L;src:url(file:///root/.fonts/noto-sans-telugu-latin-700-normal.woff2);font-weight:700}
@page{size:A4 landscape;margin:0}
body{font-family:L,T;margin:0;color:#1d1d1d}
.pg{width:297mm;height:210mm;box-sizing:border-box;page-break-after:always;position:relative;overflow:hidden}
.map img{position:absolute;left:0;top:0;width:297mm;height:210mm}
.map .t{position:absolute;right:6mm;bottom:5mm;background:rgba(255,255,255,.93);border:1.5px solid #7a2e00;border-radius:6px;padding:4px 10px;font-size:12pt;font-weight:700;color:#7a2e00;max-width:150mm}
.map .t span{display:block;font-size:9.5pt;font-weight:400;color:#333}
.txt{padding:10mm 12mm}
h1{font-size:20pt;color:#7a2e00;margin:0 0 6px}h2{font-size:15pt;color:#7a2e00;margin:0 0 6px}
.sub{font-size:10pt;color:#555}
table{border-collapse:collapse;width:100%;font-size:9.4pt}th,td{border:1px solid #ccc;padding:3px 5px;vertical-align:top}
th{background:#7a2e00;color:#fff}td.n{text-align:right;white-space:nowrap}td.c{text-align:center;font-weight:700}
tr.amr td{background:#fff0cc}.ms{font-size:8.6pt;color:#333}.sm{font-size:8pt;color:#666}tr.dt td{background:#f3e4d7;font-weight:700}
.box{background:#fff6ec;border-left:5px solid #e69138;padding:6px 12px;margin:8px 0;font-size:11pt;line-height:1.55}
ul{font-size:11pt;line-height:1.6}
table.ml td,table.ml th{padding:1.6px 4px}'''
def pct(a,b): return f"{f(a)}<div class=sm>{a/b*100:.1f}%</div>"
H=[]
# intro
li=''.join(f"<li><b>{P['code']} · కూర్పు {P['id']}: {P['title']}</b> — <b style='color:#c00'>పేజీలు 2–5</b><br><span class=ms>{NOTE[P['id']]}</span></li>" for P in PLANS)+f"<li><b>ఉమ్మడి జిల్లా మండలాల జాబితా (SC, ST, ముస్లిం)</b> — <b style='color:#c00'>పేజీలు 6–7</b></li>"
H.append(f'''<div class="pg txt"><h1>ఉమ్మడి ఆదిలాబాద్ జిల్లా ఒకే యూనిట్‌గా – 179 సీట్ల ప్రకారం కూర్పు ADB179-04</h1>
<div class=sub>ప్రాథమిక అధ్యయనం · 7 డిసెంబర్ 2026 · ఆధారం: జనాభా లెక్కలు 2011 (SC, ST, మతం వారీ)</div>
<div class=box>ఉమ్మడి జిల్లా జనాభా 27,41,239. రాష్ట్ర సగటు ఒక్కో సీటుకు 1,95,551 కాబట్టి <b>14 అసెంబ్లీ సీట్లు, 2 పార్లమెంట్ సీట్లు</b> (7+7). ప్రతి సీటు జనాభా 1,75,996 – 2,15,106 (±10%) మధ్య ఉంది. ప్రతి సీటు మ్యాప్ మీద ఒకే ముక్క. బాసర మండలం ముధోల్ ద్వారా మాత్రమే కలుస్తుంది; ఈ కూర్పులో ముధోల్ మండలంలోని అష్ట గ్రామం బాసరను లోకేశ్వరంతో కలుపుతుంది. మ్యాప్‌లో గీతలు వేసిన మండలాలు (ముధోల్, సోన్, నిర్మల్ రూరల్ వెస్ట్) రెండు సీట్ల మధ్య విభజించబడ్డాయి. గ్రామాల స్థాయి సరిహద్దు మ్యాప్ మా దగ్గర లేదు, అందుకే ఆ మండలాలను గీతలతో చూపించాం; ఏ గ్రామం ఏ సీటులో ఉందో పట్టికలో ఉంది.
అన్ని కూర్పుల్లోనూ: రెండు పార్లమెంట్ సీట్లలో ఏదీ ST కాదు (ఆదిలాబాద్–నిర్మల్ వైపు ST 21.5%, ఆసిఫాబాద్–మంచిర్యాల వైపు ST 14.4%). AMR సీటు SC కాదు, ST కాదు. ముధోల్ SC కాదు. SC సీట్లు పక్కపక్కన లేవు (చెన్నూర్, ఆసిఫాబాద్–బెల్లంపల్లి, మూడోది వస్తే లక్సెట్టిపేట). తూర్పు వైపు 7 సీట్లు (8–14) అన్ని కూర్పుల్లో ఒకటే.</div>
<ul>{li}</ul>
<div class=sub>తర్వాతి 4 పేజీలు: (1) పార్లమెంట్ మ్యాప్, (2) AMR అసెంబ్లీ సీటు మ్యాప్, (3) 14 సీట్ల మండలాలు, SC, ST, ముస్లిం జనాభా, (4) పార్లమెంట్ రిజర్వేషన్ విశ్లేషణ. చివర్లో ఉమ్మడి జిల్లా మండలాల జాబితా.<br>
మ్యాప్ రంగులు: ఎరుపు మందపు గీత = పార్లమెంట్ సరిహద్దు · నలుపు మందపు గీత = అసెంబ్లీ సరిహద్దు · నీలి సన్నని గీత = మండల సరిహద్దు. ST* / SC* = మూడో రిజర్వ్ సీటు వస్తేనే రిజర్వ్.</div></div>''')
for P in PLANS:
    S=seats(P); R=resl(P,S); i=P['id']
    H.append(f'''<div class="pg map"><img src="{img(f'img/pc{i}.jpg')}"><div class=t>{P['code']} · కూర్పు {i}: {P['title']}<span>పార్లమెంట్ కూర్పు: 2 సీట్లు, ఒక్కోదానిలో 7 అసెంబ్లీలు</span></div></div>''')
    H.append(f'''<div class="pg map"><img src="{img(f'img/ac{i}.jpg')}"><div class=t style="left:6mm;right:auto;bottom:auto;top:5mm">{P['code']} · కూర్పు {i}: AMR అసెంబ్లీ సీటు<span>{NOTE[i]}</span></div></div>''')
    rows=''
    for k,s in enumerate(S):
        ms=', '.join(MN.get(m,m) for m in sorted(s['mandals'],key=lambda m:-POP[m]))
        rows+=f"<tr class={'amr' if k==0 else ''}><td><b>{k+1}. {TN[s['name']]}</b><div class=ms>{ms}</div></td><td class=n>{f(s['pop'])}<div class=sm>{(s['pop']/AVG-1)*100:+.1f}%</div></td><td class=n>{pct(s['sc'],s['pop'])}</td><td class=n>{pct(s['st'],s['pop'])}</td><td class=n>{pct(s['mus'],s['pop'])}</td><td class=c>{RT.get(R.get(k),'జనరల్')}</td></tr>"
    for h,r in (('ఆదిలాబాద్–నిర్మల్ పార్లమెంట్ (1–7)',range(7)),('ఆసిఫాబాద్–మంచిర్యాల పార్లమెంట్ (8–14)',range(7,14))):
        p=sum(S[k]['pop'] for k in r); rows+=f"<tr class=dt><td>{h}</td><td class=n>{f(p)}</td><td class=n>{pct(sum(S[k]['sc'] for k in r),p)}</td><td class=n>{pct(sum(S[k]['st'] for k in r),p)}</td><td class=n>{pct(sum(S[k]['mus'] for k in r),p)}</td><td class=c>జనరల్</td></tr>"
    H.append(f'''<div class="pg txt" style="padding:7mm 10mm"><h2>{P['code']} · కూర్పు {i}: 14 అసెంబ్లీ సీట్లు – మండలాలు, SC, ST, ముస్లిం జనాభా</h2>
<table><tr><th style="width:52%">సీటు / మండలాలు</th><th>జనాభా<br>(సగటుతో తేడా)</th><th>SC</th><th>ST</th><th>ముస్లిం</th><th>రిజర్వేషన్</th></tr>{rows}</table></div>''')
    H.append(respage(P,S,TN,f"{P['code']} · కూర్పు {i}"))
# mandal list
DTN={'Adilabad':'ఆదిలాబాద్ జిల్లా','Nirmal':'నిర్మల్ జిల్లా','Kumurambheem Asifabad':'కుమురం భీం ఆసిఫాబాద్ జిల్లా','Mancherial':'మంచిర్యాల జిల్లా'}
allrows=[]
for dname in ['Adilabad','Nirmal','Kumurambheem Asifabad','Mancherial']:
    ms=sorted([l for l in L if DIST[l]==dname],key=lambda m:MN.get(m,m))
    p=sum(POP[m] for m in ms)
    allrows.append(f"<tr class=dt><td>{DTN[dname]} ({len(ms) - (1 if dname=='Nirmal' else 0)} మండలాలు)</td><td class=n>{f(p)}</td><td class=n>{f(sum(SC[m] for m in ms))}</td><td class=n>{sum(SC[m] for m in ms)/p*100:.1f}%</td><td class=n>{f(sum(ST[m] for m in ms))}</td><td class=n>{sum(ST[m] for m in ms)/p*100:.1f}%</td><td class=n>{f(sum(MUS[m] for m in ms))}</td><td class=n>{sum(MUS[m] for m in ms)/p*100:.1f}%</td></tr>")
    for m in ms:
        allrows.append(f"<tr><td>{MN.get(m,m)}</td><td class=n>{f(POP[m])}</td><td class=n>{f(SC[m])}</td><td class=n>{SC[m]/POP[m]*100:.1f}%</td><td class=n>{f(ST[m])}</td><td class=n>{ST[m]/POP[m]*100:.1f}%</td><td class=n>{f(MUS[m])}</td><td class=n>{MUS[m]/POP[m]*100:.1f}%</td></tr>")
p=sum(POP.values()); tot=f"<tr class=dt><td>ఉమ్మడి ఆదిలాబాద్ మొత్తం</td><td class=n>{f(p)}</td><td class=n>{f(sum(SC.values()))}</td><td class=n>{sum(SC.values())/p*100:.1f}%</td><td class=n>{f(sum(ST.values()))}</td><td class=n>{sum(ST.values())/p*100:.1f}%</td><td class=n>{f(sum(MUS.values()))}</td><td class=n>{sum(MUS.values())/p*100:.1f}%</td></tr>"
hdr="<tr><th>మండలం</th><th>జనాభా</th><th>SC సంఖ్య</th><th>SC %</th><th>ST సంఖ్య</th><th>ST %</th><th>ముస్లిం సంఖ్య</th><th>ముస్లిం %</th></tr>"
half=(len(allrows)+1)//2
# split at a district boundary-ish: two columns side by side per page
chunks=[allrows[:27],allrows[27:53],allrows[53:]]
H.append(f'''<div class="pg txt" style="padding:6mm 9mm"><h2>ఉమ్మడి ఆదిలాబాద్ జిల్లా మండలాలు – SC, ST, ముస్లిం జనాభా (2011)</h2>
<div style="display:flex;gap:6mm"><table class=ml style="font-size:8.4pt">{hdr}{''.join(chunks[0])}</table><table class=ml style="font-size:8.4pt">{hdr}{''.join(chunks[1])}</table></div></div>''')
H.append(f'''<div class="pg txt" style="padding:6mm 9mm"><h2>ఉమ్మడి ఆదిలాబాద్ జిల్లా మండలాలు (కొనసాగింపు)</h2>
<div style="display:flex;gap:6mm;align-items:flex-start"><table class=ml style="font-size:8.4pt">{hdr}{''.join(chunks[2])}{tot}</table>
<div style="font-size:10pt;line-height:1.55;max-width:105mm"><b>ఈ లెక్కలు ఎలా వచ్చాయి:</b><br>
• జనాభా, SC, ST: 2011 జనాభా లెక్కల గ్రామాల వారీ సమాచారాన్ని ఇప్పటి మండలాల వారీగా కూడబెట్టాం.<br>
• ముస్లిం జనాభా: 2011 లెక్కల్లో మతం వివరాలు పాత మండలాల (తహసీల్) వారీగానే ఉన్నాయి. పాత మండలంలో ఉన్న ముస్లిం శాతాన్ని, ఆ పాత మండలం నుంచి వచ్చిన కొత్త మండలాల గ్రామాలకు సమానంగా వర్తింపజేశాం. నిర్మల్ జిల్లాలో టౌన్, గ్రామీణ ప్రాంతాలను వేరుగా లెక్కించాం. మిగతా జిల్లాల్లో పట్టణం, గ్రామం ఒకే పాత మండలంలో ఉంటే (ఉదా: ఆదిలాబాద్ అర్బన్, రూరల్, మావల) ఒకే శాతం వచ్చింది. నిజానికి పట్టణాల్లో ముస్లిం శాతం కొంచెం ఎక్కువ, గ్రామాల్లో తక్కువ ఉండవచ్చు.<br>
• భోరజ్, సత్నాల జైనథ్‌తో, సోనాల బోథ్‌తో కలిపి ఉన్నాయి (2011లో వేరు లెక్క లేదు).<br>
• నిర్మల్ రూరల్ రెండు ముక్కలు: పడమటి ముక్కలో 14 గ్రామాలు (మీరు ఇచ్చిన జాబితా), తూర్పు ముక్కలో మిగతా గ్రామాలు.<br>
• మొత్తం మండలాల సంఖ్య: ఆదిలాబాద్ 18, నిర్మల్ 19, ఆసిఫాబాద్ 15, మంచిర్యాల 18 (కొత్త మండలాల ప్రకారం, పై విలీనాలతో).</div></div></div>''')
open('/tmp/p04.html','w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>'+''.join(H)+'</body></html>')
print(len(allrows))
