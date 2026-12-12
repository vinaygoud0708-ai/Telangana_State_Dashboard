import pandas as pd, json
g=pd.read_csv('/tmp/w/er_ac.csv').sort_values('AC_NO')
M={int(k):v for k,v in json.load(open('/tmp/w/ac_nd.json')).items()}
TE={'Kumuram Bheem Asifabad':'కొమురంభీం ఆసిఫాబాద్','Mancherial':'మంచిర్యాల','Adilabad':'ఆదిలాబాద్','Nirmal':'నిర్మల్','Nizamabad':'నిజామాబాద్','Kamareddy':'కామారెడ్డి','Jagitial':'జగిత్యాల','Peddapalli':'పెద్దపల్లి','Karimnagar':'కరీంనగర్','Rajanna Sircilla':'రాజన్న సిరిసిల్ల','Siddipet':'సిద్దిపేట','Medak':'మెదక్','Sangareddy':'సంగారెడ్డి','Hyderabad':'హైదరాబాద్','Medchal Malkajgiri':'మేడ్చల్','Ranga Reddy':'రంగారెడ్డి','Vikarabad':'వికారాబాద్','Narayanpet':'నారాయణపేట','Mahabubnagar':'మహబూబ్‌నగర్','Wanaparthy':'వనపర్తి','Jogulamba Gadwal':'జోగులాంబ గద్వాల','Nagarkurnool':'నాగర్‌కర్నూల్','Yadadri Bhuvanagiri':'యాదాద్రి భువనగిరి','Suryapet':'సూర్యాపేట','Nalgonda':'నల్గొండ','Jayashankar Bhupalapally':'భూపాలపల్లి','Mulugu':'ములుగు','Warangal':'వరంగల్','Hanumakonda':'హనుమకొండ','Jangoan':'జనగాం','Bhadradri Kothagudem':'భద్రాద్రి కొత్తగూడెం','Mahabubabad':'మహబూబాబాద్','Khammam':'ఖమ్మం'}
EN=[('ADILABAD','ఆదిలాబాద్'),('NIZAMABAD','నిజామాబాద్'),('KARIMNAGAR','కరీంనగర్'),('MEDAK','మెదక్'),('RANGAREDDI','రంగారెడ్డి'),('HYDERABAD','హైదరాబాద్'),('MAHBUBNAGAR','మహబూబ్‌నగర్'),('NALGONDA','నల్గొండ'),('WARANGAL','వరంగల్'),('KHAMMAM','ఖమ్మం')]
AV=g.el.mean()
def ind(n):
    s='; '.join(f"{TE.get(d,d)} {f}%" for d,f in M[n] if f>=10)
    return s
def inr(n):
    s=str(int(n)); a,b=s[:-3],s[-3:]; p=[]
    while len(a)>2: p.insert(0,a[-2:]); a=a[:-2]
    if a: p.insert(0,a)
    return ','.join(p)+','+b if p else b
summ=''; pages=''
for i,(d,t) in enumerate(EN):
    s=g[g.DIST_NAME==d]; nds=sorted({x for n in s.AC_NO for x,f in M[n] if f>=10},key=lambda x:list(TE).index(x) if x in TE else 99)
    sp=int(s.split.sum())
    summ+=f"<tr><td class=l><b>{t}</b></td><td>{s.AC_NO.min()}–{s.AC_NO.max()}</td><td>{len(s)}</td><td class=l>{', '.join(TE[x] for x in nds)}</td><td>{len(s)-sp}</td><td><b>{sp}</b></td></tr>"
    rows=''
    for r in s.itertuples():
        res='ఎస్సీ' if '(SC' in r.AC_NAME else 'ఎస్టీ' if '(ST' in r.AC_NAME else ''
        rows+=f"<tr{' class=sp' if r.split else ''}><td>{r.AC_NO}</td><td class=l>{r.AC_NAME.split(' (')[0]}</td><td>{res}</td><td class=l>{r.PC_NAME.split('(')[0].strip().title()}</td><td>{inr(r.el)}</td><td>{r.dev:+.0f}%</td><td class=l>{ind(r.AC_NO)}</td></tr>"
    pages+=f"""<div class=pb></div><img src='file:///tmp/w/er_d{i+1:02d}.jpg'>
<table><tr><th>నం.</th><th class=l>అసెంబ్లీ</th><th>రిజ.</th><th class=l>పార్లమెంట్</th><th>ఓటర్లు 2025</th><th>సగటుతో తేడా</th><th class=l>ఇప్పుడు ఏ కొత్త జిల్లా(ల)లో (విస్తీర్ణం %)</th></tr>{rows}</table>"""
CSS="""@page{size:A4;margin:10mm}
body{font-family:'Noto Sans','Noto Sans Telugu',sans-serif;font-size:10.4pt;line-height:1.5;color:#111}
h1{font-size:15.5pt;color:#123a7a;margin:0 0 2px}h2{font-size:12.4pt;color:#123a7a;border-bottom:2px solid #123a7a;margin:11px 0 5px}
table{border-collapse:collapse;width:100%;margin:4px 0}th,td{border:1px solid #bbb;padding:2px 4px;text-align:right;font-size:8.9pt;vertical-align:top}th{background:#e6ecf7}.l{text-align:left}
tr.sp td{background:#ffecec}.box{border:2px solid #123a7a;background:#eef3fb;padding:7px 10px;border-radius:6px;margin:6px 0}.code{float:right;background:#123a7a;color:#fff;padding:2px 8px;border-radius:4px;font-weight:bold}
.pb{page-break-before:always}img{width:100%}ul{margin:3px 0 3px 18px;padding:0}.g{color:#555;font-size:8.6pt}"""
tot_sp=int(g.split.sum())
big=g.sort_values('el',ascending=False).head(6); small=g.sort_values('el').head(4)
html=f"""<!DOCTYPE html><html><head><meta charset=utf-8><style>{CSS}</style></head><body>
<span class=code>ER-01</span><h1>ఉమ్మడి జిల్లాల వారీగా అసెంబ్లీ సీట్లు ఎలా ఏర్పడ్డాయి, ఇప్పుడు 33 జిల్లాల్లో ఎలా ఉన్నాయి</h1>
<div class=g>ప్రాథమిక అధ్యయనం · 10 డిసెంబర్ 2026 · ఆధారం: డీలిమిటేషన్ ఆర్డర్ 2008, 2025 ఓటర్ల జాబితా సంఖ్యలు, 33 జిల్లాల సరిహద్దులు</div>
<h2>1. 2008లో సీట్లు ఎలా ఏర్పాటు చేశారు</h2>
<ul><li>2008 కమిషన్ అప్పటి <b>10 జిల్లాలను</b> యూనిట్‌గా తీసుకుంది. ప్రతి జిల్లాకు 2001 జనాభా ప్రకారం సీట్లు ఇచ్చింది. <b>ఒక సీటు కూడా జిల్లా సరిహద్దు దాటలేదు.</b> సీట్లు మండలాలను కలిపి చేశారు, నగరాల్లో డివిజన్లు/వార్డులతో.</li>
<li>పార్లమెంట్ సీట్లు మాత్రం జిల్లా దాటవచ్చు. ఉదాహరణకు పెద్దపల్లి = ఆదిలాబాద్ 3 + కరీంనగర్ 4 సీట్లు.</li>
<li>2016లో (తర్వాత 2019లో) జిల్లాలు 33 అయ్యాయి. కొత్త జిల్లాలు మండలాల ఆధారంగా చేశారు, అసెంబ్లీ సీట్ల ఆధారంగా కాదు. అందుకే చాలా సీట్లు ఇప్పుడు రెండు, మూడు కొత్త జిల్లాల్లో పడుతున్నాయి.</li></ul>
<h2>2. సారాంశం (మ్యాప్ ER-02)</h2>
<div class=box>119 సీట్లలో <b>{119-tot_sp} సీట్లు ఒకే కొత్త జిల్లాలో</b> ఉన్నాయి. <b>{tot_sp} సీట్లు 2 లేదా అంతకంటే ఎక్కువ కొత్త జిల్లాల్లో</b> విడిపోయాయి. ఉమ్మడి జిల్లా సరిహద్దు మాత్రం ఏ సీటూ దాటదు, అది 2008 నుంచి అలాగే ఉంది. కొత్త డీలిమిటేషన్‌లో సీట్లు 33 జిల్లాల లోపలే గీస్తే (మా అంచనా), ఈ {tot_sp} సీట్ల ఆకారం తప్పకుండా మారుతుంది.</div>
<table><tr><th class=l>ఉమ్మడి జిల్లా</th><th>సీట్ల నం.</th><th>సీట్లు</th><th class=l>ఇప్పుడు ఆ ప్రాంతంలోని కొత్త జిల్లాలు</th><th>ఒకే జిల్లాలో</th><th>విడిపోయినవి</th></tr>{summ}</table>
<h2>3. ఓటర్ల అసమానత (మ్యాప్ ER-03)</h2>
<p>2025లో ఒక సీటుకు సగటు ఓటర్లు {inr(AV)}. హైదరాబాద్ చుట్టూ సీట్లు చాలా పెద్దవి: {', '.join(f"{r.AC_NAME.split(' (')[0]} {inr(r.el)} ({r.dev:+.0f}%)" for r in big.itertuples())}. చిన్నవి: {', '.join(f"{r.AC_NAME.split(' (')[0]} {inr(r.el)} ({r.dev:+.0f}%)" for r in small.itertuples())}. కొత్త డీలిమిటేషన్‌లో హైదరాబాద్ చుట్టూ (రంగారెడ్డి, మేడ్చల్, సంగారెడ్డి) సీట్లు ఎక్కువగా పెరగడానికి ఇదే కారణం.</p>
<p class=g>గమనిక: సీటు ఏ కొత్త జిల్లాలో ఎంత ఉందో <b>విస్తీర్ణం</b> ప్రకారం లెక్కించాం (జనాభా ప్రకారం కాదు). 10% కంటే తక్కువ భాగాన్ని లెక్కలోకి తీసుకోలేదు. సరిహద్దు గీతలు పబ్లిక్ మ్యాప్ డేటా నుంచి తీసుకున్నవి కాబట్టి సుమారుగా ఉంటాయి. ఎరుపు వరుస = విడిపోయిన సీటు.</p>
<div class=pb></div><img src='file:///tmp/w/er_s1.jpg'>
<div class=pb></div><img src='file:///tmp/w/er_s2.jpg'>
<div class=pb></div><img src='file:///tmp/w/er_s3.jpg'>
{pages}
<p class=g>మూలాలు: Delimitation Order 2008; ఓటర్ల సంఖ్యలు 2025 (en.wikipedia.org/wiki/List_of_constituencies_of_the_Telangana_Legislative_Assembly); అసెంబ్లీ సరిహద్దులు DataMeet; జిల్లా సరిహద్దులు మా మండల మ్యాప్.</p>
</body></html>"""
open('/tmp/w/er.html','w').write(html)
