import json,re
from engine import U
src=open('/tmp/pc/build.py').read()
exec(re.search(r"(TE=\{.*?\}\n)",src,re.S).group(1)); exec(re.search(r"(PN=\[.*?\]\n)",src,re.S).group(1))
CSS=re.search(r"CSS='''(.*?)'''",src,re.S).group(1)+" td.m{font-size:8.2pt;line-height:1.35}"
TE.update({'Kumuram Bheem Asifabad':'ఆసిఫాబాద్','Jayashankar Bhupalapally':'భూపాలపల్లి'})
old=json.load(open('/tmp/pc/draft.json'))['out']; PNn={o['name']:PN[o['no']-1] for o in old}
F=json.load(open('final.json')); A=F['ACS']; PO=F['PCO']; b=F['b']
EN=U.en.values; KIND=U.kind.values; CMv=U.cm.values; POPv=U['pop'].values
def units_txt(us):
    names=[];wards=[]
    for u in sorted(us,key=lambda u:-POPv[u]):
        e=EN[u]
        if KIND[u]=='ward': wards.append(e)
        elif KIND[u]=='part': names.append(f"{CMv[u]} (భాగం)" if CMv[u] else e)
        elif KIND[u]=='rest': names.append(e.replace('(outside GHMC)','(GHMC బయట)'))
        else: names.append(e)
    names=list(dict.fromkeys(names))
    t=', '.join(names)
    if wards: t+=(' + ' if t else '')+f"GHMC వార్డులు ({len(wards)}): "+', '.join(wards)
    return t
RT={'SC':'<b style="color:#1f4e79">SC</b>','ST':'<b style="color:#2e7d32">ST</b>','GEN':'జనరల్'}
pt=''
for p in PO:
    pt+=f"<tr><td class=c><b>{p['no']}</b></td><td class=b>{PNn[p['name']]}</td><td class=c>{len(p['acs'])}</td><td class=small>{', '.join(map(str,p['acs']))}</td><td class=n>{p['pop']/1e5:.2f}</td><td class=n>{p['sc']:.1f}</td><td class=n>{p['st']:.1f}</td><td class=c>{RT[p['res']]}</td></tr>"
at=''
byno={a['no']:a for a in A}
for p in PO:
    at+=f"<tr><td colspan=7 style='background:#f3e3d6'><b>పార్లమెంట్ {p['no']}: {PNn[p['name']]}</b> · {RT[p['res']]} · SC {p['sc']:.1f}% · ST {p['st']:.1f}%</td></tr>"
    for n in p['acs']:
        a=byno[n]
        at+=f"<tr><td class=c><b>{n}</b></td><td class=b>{a['name']}<br><span class=small>{TE.get(a['d'],a['d'])}</span></td><td class=m>{units_txt(a['units'])}</td><td class=n>{a['pop']/1e5:.2f}<br><span class=small>{a['ddev']:+.1f}%</span></td><td class=n>{a['sc']:.1f}</td><td class=n>{a['st']:.1f}</td><td class=c>{RT[a['res']]}</td></tr>"
from collections import Counter
cnt=Counter((a['d'],a['res']) for a in A)
zero=[d for d in set(a['d'] for a in A) if cnt[(d,'GEN')]==0]
nPCsc=[p for p in PO if p['res']=='SC']; nPCst=[p for p in PO if p['res']=='ST']
gen_sorted=sorted([p for p in PO if p['res']=='GEN'],key=lambda p:-p['sc'])
sc_last=min(nPCsc,key=lambda p:p['sc'])
H=f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<h1>తెలంగాణ పూర్తి డీలిమిటేషన్: 179 అసెంబ్లీ, 26 పార్లమెంట్</h1>
<div class=small>కమిషన్ పద్ధతిలో ప్రాథమిక అధ్యయనం · 2011 సెన్సస్ · మండలాల స్థాయి · డిసెంబర్ 2026 · కోడ్: <b>TSFD179-01</b></div>
<div class=box><b>ముఖ్యాంశాలు</b><ul>
<li><b>179 అసెంబ్లీ సీట్లు</b> 33 జిల్లాల్లో మండలాలను కలిపి గీశాం. ఏ సీటూ జిల్లా దాటదు. 32 జిల్లాల్లో ప్రతి సీటు జిల్లా సగటుకు ±10% లోపు. <b>ఖమ్మం ఒక్కటే ±15%</b>: అక్కడ మండలాలు పెద్దవి, గ్రామాల స్థాయిలో విడగొడితేనే ±10% వస్తుంది.</li>
<li><b>26 పార్లమెంట్ సీట్లు:</b> 23 సీట్లలో 7 అసెంబ్లీలు, 3 సీట్లలో 6. ప్రతి పార్లమెంట్ ఒకే ముద్దగా ఉంది. ఒక అసెంబ్లీ రెండు పార్లమెంట్‌లలో లేదు.</li>
<li><b>నంబర్లు:</b> 2011 సెన్సస్ జిల్లా వరుసలో, ప్రతి జిల్లాలో ఉత్తరం/ఈశాన్యం నుండి జిగ్-జాగ్‌గా: 1 (సిర్పూర్ ప్రాంతం) నుండి 179 (ఖమ్మం) వరకు. పార్లమెంట్ నంబర్ = అందులోని అతి చిన్న అసెంబ్లీ నంబర్ వరుస.</li>
<li><b>రిజర్వేషన్లు (2011):</b> అసెంబ్లీ <b>SC 28, ST 16</b>, జనరల్ 135. పార్లమెంట్ <b>ST 2:</b> {', '.join(f"{p['no']} {PNn[p['name']]}" for p in nPCst)}. <b>SC 4:</b> {', '.join(f"{p['no']} {PNn[p['name']]}" for p in nPCsc)}.</li>
<li><b>4వ SC పార్లమెంట్ అంచున ఉంది:</b> {sc_last['no']} {PNn[sc_last['name']]} {sc_last['sc']:.1f}%. తర్వాత {', '.join(f"{p['no']} {PNn[p['name']]} {p['sc']:.1f}" for p in gen_sorted[:3])}. మండలం అటూ ఇటూ మారితే SC పార్లమెంట్ మారుతుంది.</li>
<li><b>జనరల్ సీటు లేని జిల్లాలు:</b> {', '.join(TE.get(d,d) for d in zero)}. అక్కడ SC, ST సీట్లతోనే అన్ని సీట్లు నిండిపోతాయి.</li></ul></div>
<h2>1. ఎలా గీశాం (కమిషన్ పద్ధతి)</h2>
<ol><li>జిల్లాకు సీట్లు: జిల్లా జనాభా ÷ 1,95,551. అంచు కేసుల్లో సమాన నిష్పత్తి పద్ధతి వాడాం. ఆసిఫాబాద్ 3 సీట్లు −11.9%, ములుగు 2 సీట్లు −24.5%; ఇవి తప్పించలేనివి. హనుమకొండ 4, వరంగల్ 5 (2021 జిల్లాల పునర్విభజన తర్వాతి మండలాల ప్రకారం; ముందు నివేదికల్లో 5, 4).</li>
<li>ప్రతి జిల్లాలో మండలాలు కలిపి సాధ్యమైన అన్ని కూర్పులు లెక్కించాం. ±10% లోపు ఉన్నవాటిలో సరిహద్దు తక్కువ (గుండ్రంగా ఉండే) సీట్లు, మండలాలు విడిపోని కూర్పులు ఎంచుకున్నాం.</li>
<li>పార్లమెంట్ గుంపులు TSPC179-01 లోనివే. రెండు పార్లమెంట్‌ల మధ్య పంచుకున్న జిల్లాల్లో, పక్క జిల్లాకు ఆనుకుని ఉన్న సీట్లే ఆ పార్లమెంట్‌కు వెళ్ళేలా చూశాం.</li>
<li>ST: రాష్ట్రమంతా ST శాతం ఎక్కువ ఉన్న 16 సీట్లు. SC: ప్రతి జిల్లాకు వచ్చిన SC సీట్లు ఆ జిల్లాలో SC శాతం ఎక్కువ ఉన్న సీట్లకు (ST అయిన సీట్లు వదిలి). పార్లమెంట్: ST శాతం ఎక్కువ ఉన్న 2, మిగతావాటిలో SC శాతం ఎక్కువ ఉన్న 4.</li>
<li>సీటు పేర్లు తాత్కాలికం: సీటులో జనాభా ఎక్కువ ఉన్న మండలం పేరు పెట్టాం.</li></ol>
<h2 class=pb>2. రాష్ట్ర మ్యాప్</h2><img src="file:///tmp/fd/fd_state.png">
<h2 class=pb>3. హైదరాబాద్ ప్రాంతం</h2><img src="file:///tmp/fd/fd_hyd.png">
<h2 class=pb>4. 26 పార్లమెంట్ సీట్లు</h2>
<table><tr><th>నం.</th><th>పార్లమెంట్ (తాత్కాలిక పేరు)</th><th>అసెం.</th><th>అసెంబ్లీ నంబర్లు</th><th>జనాభా (లక్షలు)</th><th>SC %</th><th>ST %</th><th>రిజర్వేషన్</th></tr>{pt}</table>
<h2 class=pb>5. 179 అసెంబ్లీ సీట్లు: మండలాలు, జనాభా, రిజర్వేషన్</h2>
<p class=small>జనాభా కింద % = జిల్లా సగటుతో తేడా. “భాగం” = పెద్ద పట్టణ మండలంలో ఒక భాగం (అంచనా సరిహద్దు).</p>
<table><tr><th>నం.</th><th>సీటు / జిల్లా</th><th>మండలాలు</th><th>జనాభా (లక్షలు)</th><th>SC %</th><th>ST %</th><th>రిజ.</th></tr>{at}</table>
<h2>6. పరిమితులు</h2><ul>
<li>మండలాల స్థాయిలో మాత్రమే గీశాం; గ్రామాల స్థాయిలో కాదు. కమిషన్ కొన్ని చోట్ల మండలాలను గ్రామాల వారీగా విడగొడుతుంది (ఖమ్మం లాంటి చోట్ల).</li>
<li>హైదరాబాద్/మేడ్చల్/రంగారెడ్డిలో GHMC వార్డుల 2011 జనాభా వాడాం; వార్డుల SC/ST శాతం మండల సగటే. పెద్ద పట్టణ మండలాలను సమాన భాగాలుగా విభజించాం (అంచనా).</li>
<li>నదులు, అడవులు, రోడ్డు కనెక్షన్ అన్ని జిల్లాలకు ఇంకా చూడలేదు; సీట్లు ఒకే ముద్దగా ఉండటం మాత్రమే చూశాం.</li>
<li>ఇది కమిషన్ పద్ధతిలో ఒక సాధ్యమైన కూర్పు మాత్రమే. పార్టీ ఓట్ల (Form 20) లెక్క ఇందులో లేదు. AMR సీటు (నిర్మల్) మన ప్రాధాన్య ప్రణాళిక D33-04 కాదు; కమిషన్ పద్ధతిలో సహజంగా వచ్చిన కూర్పు.</li>
<li>మహబూబాబాద్, భద్రాద్రి లాంటి జిల్లాల్లో జనరల్ సీటు లేకపోతే కమిషన్ SC సీటును పక్క జిల్లాకు జరపవచ్చు.</li></ul>
</body></html>'''
open('rep.html','w').write(H)
