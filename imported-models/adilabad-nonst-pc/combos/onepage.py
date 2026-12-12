import json
C=json.load(open('combos.json'))
order=[('N-A/E-A','1','ఉత్తరం-1','తూర్పు-1'),('N-A/E-B','2','ఉత్తరం-1','తూర్పు-2'),('N-A/E-C','3','ఉత్తరం-1','తూర్పు-3'),('N-B/E-A','4','ఉత్తరం-2','తూర్పు-1'),('N-B/E-B','5','ఉత్తరం-2','తూర్పు-2'),('N-B/E-C','6','ఉత్తరం-2','తూర్పు-3')]
TN={'Bhadrachalam':'భద్రాచలం','Adilabad–Asifabad':'ఆదిలాబాద్–ఆసిఫాబాద్','Mahabubabad–Warangal':'మహబూబాబాద్–వరంగల్','Mahabubabad–Mulugu':'మహబూబాబాద్–ములుగు','Asifabad–Mancherial':'ఆసిఫాబాద్–మంచిర్యాల','Mancherial–Peddapalli':'మంచిర్యాల–పెద్దపల్లి','Peddapalli':'పెద్దపల్లి','Khammam':'ఖమ్మం','Suryapet':'సూర్యాపేట','Karimnagar–Bhupalpally':'కరీంనగర్–భూపాలపల్లి','Karimnagar':'కరీంనగర్','Nagarkurnool–Wanaparthy':'నాగర్‌కర్నూల్','Warangal–Hanumakonda':'వరంగల్–హనుమకొండ','Jangaon–Bhuvanagiri':'జనగాం–భువనగిరి','Hanumakonda–Mulugu':'హనుమకొండ–ములుగు'}
def t(x): return TN.get(x,x)
def cell(k,want):
    c=C[k]; st=[n for n,_ in c['ST']]; sc=[n for n,_ in c['SC']]
    for n in want:
        if n in st: return "<td class=st>ఎస్టీ</td>"
        if n in sc: return "<td class=sc>ఎస్సీ</td>"
    return "<td class=gn>జనరల్</td>"
cols=[('ఆదిలాబాద్ సీటు',['Adilabad–Asifabad','Adilabad–Nirmal']),('ఆసిఫాబాద్ వైపు',['Asifabad–Mancherial','Adilabad–Asifabad']),('మహబూబాబాద్',['Mahabubabad–Warangal','Mahabubabad–Mulugu']),('భద్రాచలం',['Bhadrachalam']),('వరంగల్ నగరం',['Mahabubabad–Warangal','Warangal–Hanumakonda']),('పెద్దపల్లి',['Mancherial–Peddapalli','Peddapalli']),('కరీంనగర్',['Karimnagar–Bhupalpally','Karimnagar']),('నాగర్‌కర్నూల్',['Nagarkurnool–Wanaparthy'])]
note={'1':'కమిషన్‌కు సులభమైన కూర్పు. <b>ఆదిలాబాద్ మళ్లీ ఎస్టీ.</b>','2':'ఆదిలాబాద్+ఆసిఫాబాద్ పూర్తి జిల్లాలు ఉన్నా జనరల్ (3వ స్థానం, 2.2 పాయింట్లు తేడా). వరంగల్ జనరల్. <b>మీరు కోరినవన్నీ ఇందులో వస్తాయి.</b>','3':'కాంబినేషన్ 2 లాంటిదే. ఎస్టీ తేడా 1.9 పాయింట్లు.','4':'ఆదిలాబాద్ జనరల్. కానీ ఆసిఫాబాద్–మంచిర్యాల ఎస్టీ (మహబూబాబాద్ కంటే 0.3 పాయింట్లు ఎక్కువ).','5':'ADBNST-02. ఆదిలాబాద్, ఆసిఫాబాద్ జనరల్ (10 పాయింట్లు తేడా). వరంగల్ ఎస్సీ.','6':'ADBNST-02 + నర్సంపేట↔గీసుగొండ. వరంగల్ జనరల్. ఆసిఫాబాద్–మంచిర్యాల ఎస్సీ ప్రమాదం (0.18).'}
rows=''
for k,n,a,b in order:
    c=C[k]
    rows+=f"<tr><td><b>{n}</b></td><td class=l>{a} + {b}</td>"+''.join(cell(k,w) for _,w in cols)+f"<td class=l>ఎస్టీ: {', '.join(f'{t(x)} {v}' for x,v in c['ST'])}<br>ఎస్సీ: {', '.join(f'{t(x)} {v}' for x,v in c['SC'])}</td><td class=l>{note[n]}</td></tr>"
CSS="""@page{size:A4 landscape;margin:7mm}
body{font-family:'Noto Sans','Noto Sans Telugu',sans-serif;font-size:9pt;line-height:1.35;color:#111;margin:0}
h1{font-size:13pt;color:#123a7a;margin:0 0 3px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #aaa;padding:2px 4px;text-align:center;font-size:8.4pt;vertical-align:middle}th{background:#e6ecf7}
.l{text-align:left}.st{background:#7bc67e;font-weight:bold}.sc{background:#8fb8e0;font-weight:bold}.gn{background:#f3ead8}
.two{display:flex;gap:8px;margin-top:5px}.two>div{flex:1;border:1px solid #bbb;border-radius:5px;padding:4px 7px;font-size:8.4pt}.code{float:right;background:#123a7a;color:#fff;padding:1px 7px;border-radius:4px;font-weight:bold;font-size:9pt}b.k{color:#7a2e0e}"""
html=f"""<!DOCTYPE html><html><head><meta charset=utf-8><style>{CSS}</style></head><body>
<span class=code>RES-COMBO-01</span><h1>26 పార్లమెంట్ సీట్లు: ఏ కూర్పులో ఏవి ఎస్సీ, ఏవి ఎస్టీ (2011 జనగణన, 179/26)</h1>
<div class=two><div><b>నియమం:</b> ఎస్టీ సీట్లు 2 (26 × 9.09% = 2.36), ఎస్టీ శాతం ఎక్కువ ఉన్న 2 సీట్లకు ఇస్తారు. ఎస్సీ సీట్లు 4 (26 × 15.45% = 4.02), మిగిలిన సీట్లలో ఎస్సీ శాతం ఎక్కువ ఉన్న 4 సీట్లకు ఇస్తారు.</div>
<div><b>ఉత్తరం-1:</b> ఆదిలాబాద్+ఆసిఫాబాద్ జిల్లాలు; మంచిర్యాల+పెద్దపల్లి; నిర్మల్+ఆర్మూర్; జగిత్యాల; కరీంనగర్+భూపాలపల్లి.<br><b>ఉత్తరం-2 (ADBNST):</b> ఆదిలాబాద్+నిర్మల్; ఆసిఫాబాద్+ఉట్నూర్+మంచిర్యాల; పెద్దపల్లి; ఆర్మూర్–జగిత్యాల; కరీంనగర్.</div>
<div><b>తూర్పు-1:</b> హనుమకొండ+ములుగు; మహబూబాబాద్+వరంగల్ నగరం; భద్రాచలం (భద్రాద్రి+గూడూరు).<br><b>తూర్పు-2:</b> వరంగల్+హనుమకొండ; మహబూబాబాద్+ములుగు+నర్సంపేట+నెక్కొండ; భద్రాచలం+మంగపేట.<br><b>తూర్పు-3:</b> తూర్పు-2 + నర్సంపేట, గీసుగొండ మార్పిడి.</div></div>
<table style="margin-top:6px"><tr><th>నం.</th><th>కూర్పు</th>{''.join(f'<th>{h}</th>' for h,_ in cols)}<th>రిజర్వ్ సీట్లు (శాతం)</th><th>సారాంశం</th></tr>{rows}</table>
<div class=two><div><b class=k>ముఖ్యమైన విషయం 1:</b> ఆదిలాబాద్ ఎస్టీ కాకూడదంటే <b>తూర్పులో మహబూబాబాద్–ములుగు సీటు చేయడమే అసలు తాళం</b> (తూర్పు-2 లేదా 3). దీంతో ఆదిలాబాద్+ఆసిఫాబాద్ పూర్తి జిల్లాల కూర్పు (కమిషన్ సులభ దారి) అయినా జనరల్ అవుతుంది (కాంబినేషన్ 2, 3). ఆదిలాబాద్–నిర్మల్ కూర్పు (5, 6)తో ఆదిలాబాద్, ఆసిఫాబాద్ రెండూ 10 పాయింట్ల తేడాతో సురక్షితం.</div>
<div><b class=k>ముఖ్యమైన విషయం 2:</b> 4వ ఎస్సీ సీటు ఎప్పుడూ <b>చాలా దగ్గర పోటీ</b>. కరీంనగర్ (19.6), సూర్యాపేట (19.6), వరంగల్ (19.4), నాగర్‌కర్నూల్ (19.2), ఆసిఫాబాద్–మంచిర్యాల (19.1), జనగాం (19.0) సీట్ల మధ్య తేడా 0.2 నుంచి 0.4 పాయింట్లు మాత్రమే. చిన్న మండల మార్పుతోనే ఎస్సీ ఒక సీటు నుంచి ఇంకో సీటుకు మారుతుంది. పెద్దపల్లి/మంచిర్యాల (22%), ఖమ్మం (19.9%) మాత్రం దాదాపు ఎప్పుడూ ఎస్సీనే.</div>
<div><b class=k>మా సూచన:</b> ఆదిలాబాద్, ఆసిఫాబాద్ జనరల్, మహబూబాబాద్, భద్రాద్రి ఎస్టీ, వరంగల్ జనరల్ అన్నీ కావాలంటే <b>కాంబినేషన్ 2</b> (కమిషన్‌కు సులభం, ఎస్టీ తేడా 2.2) లేదా <b>కాంబినేషన్ 6</b> (ఎస్టీ తేడా 9.7, కానీ ఆసిఫాబాద్–మంచిర్యాల ఎస్సీ ప్రమాదం) తీసుకోవచ్చు. ఆదిలాబాద్ ఎస్టీ రాకూడదన్నదే ముఖ్యమైతే కాంబినేషన్ 5 అత్యంత సురక్షితం.</div></div>
</body></html>"""
open('/tmp/w/one.html','w').write(html)
