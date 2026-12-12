import json, geopandas as gpd
U=gpd.read_file('/mnt/project-files/telangana-179-erstwhile/units.gpkg')
F=json.load(open('/mnt/project-files/telangana-full-delimitation-179/final.json')); A={a['no']:a for a in F['ACS']}
N=json.load(open('new2.json')); R={r['no']:r for r in N['rows']}
def inr(n):
    n=int(round(n)); s=str(n)
    if len(s)>3:
        a,b=s[:-3],s[-3:]; p=[]
        while len(a)>2: p.insert(0,a[-2:]); a=a[:-2]
        if a: p.insert(0,a)
        s=','.join(p)+','+b
    return s
TN={1:'ఆదిలాబాద్–నిర్మల్',2:'ఆసిఫాబాద్–మంచిర్యాల',3:'పెద్దపల్లి',6:'ఆర్మూర్–జగిత్యాల',7:'కరీంనగర్',23:'వరంగల్–హనుమకొండ',24:'మహబూబాబాద్–ములుగు',25:'భద్రాచలం–కొత్తగూడెం'}
RT={'ST':'<b style="color:#2e7d32">ఎస్టీ</b>','SC':'<b style="color:#1f4e79">ఎస్సీ</b>','GEN':'<b>జనరల్</b>'}
pcrows=''
for p in [1,2,3,6,7,24,25,23]:
    r=R[p]
    pcrows+=f"<tr class='pc'><td class=l colspan=2><b>{TN[p]}</b> ({r['n']} సీట్లు)</td><td>{inr(r['pop'])}</td><td>{r['sc']:.1f}</td><td>{r['st']:.1f}</td><td>{RT[r['res']]}</td></tr>"
    for a in r['acs']:
        x=A[a]; m=', '.join(U.en[u] for u in x['units'])
        pcrows+=f"<tr><td class=l>{x['name']}<br><span class=g>{x['d'].replace('Kumuram Bheem Asifabad','KB Asifabad').replace('Jayashankar Bhupalapally','Bhupalpally').replace('Bhadradri Kothagudem','Bhadradri')}</span></td><td class='l g'>{m}</td><td>{inr(x['pop'])}</td><td>{x['sc']:.1f}</td><td>{x['st']:.1f}</td><td></td></tr>"
rk=sorted(N['rows'],key=lambda r:-r['st'])[:6]
NM={'Bhadrachalam–Kothagudem':'భద్రాచలం–కొత్తగూడెం','Asifabad–Mancherial':'ఆసిఫాబాద్–మంచిర్యాల','Mahabubabad–Mulugu':'మహబూబాబాద్–ములుగు','Adilabad–Nirmal':'ఆదిలాబాద్–నిర్మల్','Nalgonda':'నల్గొండ','Khammam':'ఖమ్మం','Peddapalli–Ramagundam':'పెద్దపల్లి','Suryapet':'సూర్యాపేట','Warangal–Hanumakonda':'వరంగల్–హనుమకొండ','Nagarkurnool–Wanaparthy':'నాగర్‌కర్నూల్–వనపర్తి','Jangaon–Bhuvanagiri':'జనగాం–భువనగిరి','Karimnagar–Vemulawada':'కరీంనగర్'}
rkrows=''.join(f"<tr{' class=hi' if r['no'] in (1,2) else ''}><td>{i+1}</td><td class=l>{NM.get(r['name'],r['name'])}</td><td>{r['st']:.2f}%</td><td>{'ఎస్టీ' if i<2 else 'జనరల్ (ఎస్టీ రాదు)'}</td></tr>" for i,r in enumerate(rk))
st2=[r['no'] for r in rk[:2]]
sk=sorted([r for r in N['rows'] if r['no'] not in st2],key=lambda r:-r['sc'])[:7]
skrows=''.join(f"<tr{' class=hi' if r['no']==2 else ''}><td>{i+1}</td><td class=l>{NM.get(r['name'],r['name'])}</td><td>{r['sc']:.2f}%</td><td>{'ఎస్సీ' if i<4 else 'జనరల్'}</td></tr>" for i,r in enumerate(sk))
CSS="""@page{size:A4;margin:12mm 11mm}
body{font-family:'Noto Sans','Noto Sans Telugu',sans-serif;font-size:10.6pt;line-height:1.55;color:#111}
h1{font-size:16pt;color:#123a7a;margin:0 0 2px}h2{font-size:12.6pt;color:#123a7a;border-bottom:2px solid #123a7a;margin:14px 0 5px}
table{border-collapse:collapse;width:100%;margin:5px 0}th,td{border:1px solid #bbb;padding:3px 5px;text-align:right;font-size:9.4pt;vertical-align:top}
th{background:#e6ecf7}.l{text-align:left}.g{color:#555;font-size:8.4pt}tr.pc td{background:#f6efe3}tr.hi td{background:#fde2e2;font-weight:bold}
.box{border:2px solid #2e7d32;background:#eef7ee;padding:7px 10px;border-radius:6px;margin:6px 0}.warn{border:2px solid #b8860b;background:#fff8e6;padding:7px 10px;border-radius:6px}
.code{float:right;background:#123a7a;color:#fff;padding:2px 8px;border-radius:4px;font-weight:bold}.pb{page-break-before:always}img{width:100%}
ul{margin:3px 0 3px 18px;padding:0}li{margin:2px 0}"""
html=f"""<!DOCTYPE html><html><head><meta charset=utf-8><style>{CSS}</style></head><body>
<span class=code>ADBNST-02</span>
<h1>ఆదిలాబాద్, ఆసిఫాబాద్ జనరల్; మహబూబాబాద్, భద్రాచలం ఎస్టీ: కూర్పు</h1>
<div class=g>ప్రాథమిక అధ్యయనం · 10 డిసెంబర్ 2026 · ఆధారం: 2011 జనగణన (మండల స్థాయి), 179 అసెంబ్లీ / 26 పార్లమెంట్ · ADBNST-01కి కొనసాగింపు</div>
<h2>1. ఇది ఎందుకు</h2>
<ul><li>ఆదిలాబాద్ 2009 నుంచి (4 ఎన్నికలు, సుమారు 17½ సంవత్సరాలు) ఎస్టీ సీటుగా ఉంది. 1952 నుంచి 2008 వరకు జనరల్ సీటు.</li>
<li>26 సీట్లలో ఎస్టీ సీట్లు 2 మాత్రమే (26 × 9.09% = 2.36). చట్టం సెక్షన్ 9(1)(d) ప్రకారం ఎస్టీ శాతం ఎక్కువ ఉన్న 2 సీట్లకు అవి వెళ్తాయి.</li>
<li>ADBNST-01లో ఆదిలాబాద్–నిర్మల్ జనరల్ అయింది. కానీ ఆసిఫాబాద్–మంచిర్యాల (21.5%) మహబూబాబాద్–వరంగల్ (21.2%) కంటే 0.3 పాయింట్లు ఎక్కువ, కాబట్టి అది ఎస్టీ అవుతోంది.</li>
<li><b>ADBNST-02:</b> తూర్పులో 3 పార్లమెంట్ సీట్ల కూర్పు మారుస్తాం. దాంతో రెండు ఎస్టీ సీట్లూ తూర్పులోకి (మహబూబాబాద్, భద్రాచలం) వెళ్తాయి. ఉమ్మడి ఆదిలాబాద్‌లో ఒక్క ఎస్టీ పార్లమెంట్ సీటు కూడా ఉండదు.</li></ul>
<h2>2. ఫలితం</h2>
<table><tr><th>వరుస</th><th class=l>పార్లమెంట్ (ఎస్టీ శాతం వరుస)</th><th>ఎస్టీ %</th><th>ఫలితం</th></tr>{rkrows}</table>
<div class=box><b>మహబూబాబాద్–ములుగు 31.4%, భద్రాచలం–కొత్తగూడెం 36.2%: ఈ రెండూ ఎస్టీ.</b> ఆసిఫాబాద్–మంచిర్యాల (21.5%), ఆదిలాబాద్–నిర్మల్ (16.7%) జనరల్. తేడా 10 పాయింట్లు, కాబట్టి ఫలితం సురక్షితం. కమిషన్ ఆదిలాబాద్ + ఆసిఫాబాద్ పూర్తి జిల్లాలు కలిపినా (29.2%), అది కూడా 3వ స్థానమే అవుతుంది, కాబట్టి జనరల్.</div>
<table><tr><th>వరుస</th><th class=l>పార్లమెంట్ (ఎస్సీ శాతం వరుస, ఎస్టీ 2 కాకుండా)</th><th>ఎస్సీ %</th><th>ఫలితం</th></tr>{skrows}</table>
<p class=g>ఎస్సీ 4 సీట్లు: పెద్దపల్లి, ఖమ్మం, సూర్యాపేట, వరంగల్–హనుమకొండ. ఆసిఫాబాద్–మంచిర్యాల 6వ స్థానం (19.06%), కాబట్టి జనరల్. కానీ 5వ స్థానంలో ఉన్న నాగర్‌కర్నూల్‌తో తేడా తక్కువ, దీన్ని గమనించాలి.</p>
<h2>3. కూర్పు: మారిన 8 పార్లమెంట్ సీట్లు (మిగతా 18 మా రాష్ట్ర ప్లాన్‌లాగే)</h2>
<table><tr><th class=l>అసెంబ్లీ సీటు</th><th class=l>మండలాలు</th><th>జనాభా 2011</th><th>ఎస్సీ %</th><th>ఎస్టీ %</th><th>పార్లమెంట్ రిజ.</th></tr>{pcrows}</table>
<p class=g>లెక్క: ఎస్టీ % = ఆ సీటులోని అన్ని మండలాల ఎస్టీ జనాభా మొత్తం ÷ మొత్తం జనాభా × 100. పార్లమెంట్ సగటు జనాభా 13,43,671. భద్రాచలం–కొత్తగూడెం 6 సీట్ల పార్లమెంట్ (−9.5%), మిగతావన్నీ ±6% లోపే. ఖమ్మం పార్లమెంట్ ఏ మార్పూ లేదు (ఎస్సీ 19.9%).</p>
<div class=pb></div>
<h2>4. కమిషన్‌ను ఒప్పించే వాదనలు</h2>
<ol><li><b>మహబూబాబాద్ జిల్లా మొత్తం ఒకే సీటులో:</b> గూడూరు, మహబూబాబాద్, తొర్రూర్, మరిపెడ అన్నీ కలిసి ఉంటాయి. ములుగు, నర్సంపేట, నెక్కొండ ఆ జిల్లాకు ఆనుకొని ఉన్న ఏజెన్సీ ప్రాంతాలు.</li>
<li><b>వరంగల్–హనుమకొండ నగరం ఒకే సీటు:</b> ఇప్పుడు వరంగల్ నగరం మహబూబాబాద్ సీటుతో కలిసి ఉంది. నగరాన్ని ఒకే సీటుగా చేయడం సహజం, ప్రజలకు సౌకర్యం (సెక్షన్ 9(1)(a)).</li>
<li><b>భద్రాచలం ఏజెన్సీ కలిసి:</b> వెంకటాపురం, వాజేడు, ఏటూరునాగారం (మంగపేట సీటు) ఒకప్పుడు భద్రాచలం ప్రాంతమే. గోదావరి ఏజెన్సీ మొత్తం ఒకే సీటులోకి వస్తుంది.</li>
<li><b>ఆదివాసీలకు నష్టం లేదు:</b> ఎస్టీ సీట్లు 2 అలాగే ఉంటాయి. ఆదివాసీలు ఎక్కువగా ఉన్న ప్రాంతాలకే (36%, 31%) వెళ్తాయి. 21% ఉన్న ఆసిఫాబాద్ కంటే ఇది చట్టానికి ఇంకా దగ్గరగా ఉంటుంది.</li>
<li><b>ఉత్తరంలో ADBNST-01 వాదనలు అలాగే:</b> ఆదిలాబాద్–నిర్మల్ NH-44, నిర్మల్ జిల్లా మొత్తం ఆదిలాబాద్‌లో. ఇప్పటి ఆదిలాబాద్ సీటులోని 5 ప్రాంతాలు అలాగే ఉంటాయి. పెద్దపల్లి దాదాపు ఇప్పటి సీటులాగే ఉంటుంది.</li></ol>
<h2>5. బలహీనతలు</h2>
<ul><li>ఆసిఫాబాద్–మంచిర్యాల ఎస్సీ శాతం (19.06%) 4వ ఎస్సీ సీటు (19.41%) కంటే కొద్దిగా తక్కువే. దక్షిణంలో కూర్పులు మారితే ఇది ఎస్సీ కావచ్చు.</li>
<li>భద్రాచలం–కొత్తగూడెం 6 సీట్లతో, సగటు కంటే 9.5% తక్కువ జనాభాతో ఉంటుంది. అయినా ఇది అనుమతి పరిధిలోనే.</li>
<li>మంగపేట సీటు ములుగు జిల్లాది, అది భద్రాచలం పార్లమెంట్‌లోకి వెళ్తుంది (జిల్లా దాటుతుంది).</li>
<li>ఆధారం 2011 జనగణన, 179 సీట్ల లెక్క. 2027 జనగణన లేదా 182 సీట్ల లెక్కలో మళ్లీ చెక్ చేయాలి. నిర్మల్ జిల్లా మొత్తం ఆదిలాబాద్ సీటులోనే ఉంటుంది కాబట్టి, D33-04 AMR సీటుతో కూడా ఫలితం మారదు.</li></ul>
<div class=pb></div><h2>మ్యాప్ 1: ఉత్తర తెలంగాణ</h2><img src="file:///tmp/w/map2_north.jpg">
<div class=pb></div><h2>మ్యాప్ 2: తూర్పు తెలంగాణ, రెండు ఎస్టీ సీట్లు</h2><img src="file:///tmp/w/map2_east.jpg">
<div class=pb></div><h2>మ్యాప్ 3: 26 పార్లమెంట్ సీట్ల రిజర్వేషన్</h2><img src="file:///tmp/w/map2_state.jpg" style="width:88%">
</body></html>"""
open('/tmp/w/doc2.html','w').write(html)
