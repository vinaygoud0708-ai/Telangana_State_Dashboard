import pickle, base64, sys
sys.path.insert(0,'/tmp/w/cmp')
R=pickle.load(open('R.pkl','rb'))
AVG=35003674/179
f=lambda n:f'{n:,.0f}'
CSS=open('/tmp/w/all/build04.py').read().split("CSS='''")[1].split("'''")[0]
img=lambda fn:'data:image/jpeg;base64,'+base64.b64encode(open(fn,'rb').read()).decode()
C=['ADB179-01','ADB179-02','ADBN-01','ADBN-02','ADBN-03']
TN={'AMR':'AMR సీటు','Adilabad':'ఆదిలాబాద్','Talamadugu–Indervelly':'తలమడుగు–ఇంద్రవెల్లి','Utnoor':'ఉట్నూర్','Boath–Khanapur':'బోథ్–ఖానాపూర్','Jainad–Talamadugu':'జైనథ్–తలమడుగు','Boath':'బోథ్','Khanapur':'ఖానాపూర్','Jainad–Narnoor':'జైనథ్–నార్నూర్','Utnoor–Indervelly':'ఉట్నూర్–ఇంద్రవెల్లి','Bhainsa–Kubeer':'భైంసా–కుబీర్','Bhainsa–Mudhole':'భైంసా–ముధోల్','Nirmal Town':'నిర్మల్ టౌన్','Asifabad–Bellampalli':'ఆసిఫాబాద్–బెల్లంపల్లి','Sirpur':'సిర్పూర్','Jainoor–Kerameri':'జైనూర్–కెరమెరి','Kagaznagar':'కాగజ్‌నగర్','Chennur':'చెన్నూర్','Luxettipet':'లక్సెట్టిపేట','Mancherial':'మంచిర్యాల','Asifabad–Jainoor':'ఆసిఫాబాద్–జైనూర్','Kotapalle–Bejjur':'కోటపల్లి–బెజ్జూర్','Sirpur–Kagaznagar':'సిర్పూర్–కాగజ్‌నగర్','Bellampalli–Rebbena':'బెల్లంపల్లి–రెబ్బెన'}
MT={'Nirmal Rural W':'నిర్మల్ రూరల్ (పడమటి ముక్క)','Nirmal Rural E':'నిర్మల్ రూరల్ (తూర్పు ముక్క)','Sarangapur':'సారంగాపూర్','Dilawarpur':'దిలావర్‌పూర్','Narsapur G':'నర్సాపూర్ (G)','Lokeshwaram':'లోకేశ్వరం','Mudhole':'ముధోల్','Basar':'బాసర','Kuntala':'కుంటాల','Mudhole (Ashta)':'అష్ట గ్రామం (ముధోల్)','Mudhole (rest)':'ముధోల్ (అష్ట తప్ప)','Bhainsa':'భైంసా','Kubeer':'కుబీర్','Tanoor':'తానూర్','Nirmal':'నిర్మల్ టౌన్','Soan':'సోన్','Laxmanchanda':'లక్ష్మణచాంద','Mamda':'మామడ'}
def nm(k): return TN.get(k,k)
MN2={'Bhoraj + Jainad + Sathnala':'Jainad','Boath + Sonala':'Boath','Kaddampeddur':'Kaddam','Adilabad Urban':'Adilabad Urban'}
def res(r,k):
    if k in r['st2']: return 'ST'
    if k in r['sc2']: return 'SC'
    if k in r['st3']: return 'ST*'
    if k in r['sc3']: return 'SC*'
    return ''
def lst(r,key2,key3): 
    a=[nm(r['S'][k]['name']) for k in r[key2]]; b=[nm(r['S'][k]['name']) for k in r[key3] if k not in r[key2]]
    return ', '.join(a)+(f"<div class=sm>3 అయితే + {', '.join(b)}</div>" if b else '')
ONE={'ADB179-01':'AMR = నిర్మల్ రూరల్ పడమటి ముక్క + ముధోల్ + బాసర; ఆదిలాబాద్ వైపు "V3" కూర్పు',
'ADB179-02':'AMR అదే (179-01 లాగే); ఆదిలాబాద్ వైపు మార్చి <b>ఖానాపూర్ ST</b>',
'ADBN-01':'సహజ సరిహద్దులు (రోడ్లు, నదులు); AMR = నిర్మల్ రూరల్ మొత్తం + ముధోల్ + బాసర',
'ADBN-02':'ADBN-01 పడమర 7 సీట్లు + 179 తూర్పు 7 సీట్లు (SC సీట్లు ఆనుకోకుండా)',
'ADBN-03':'ADBN-02 పై AMR మార్పు: దిలావర్‌పూర్ + బాసర + అష్ట గ్రామం, ముధోల్ మండలం లేకుండా'}
def amr_ms(r): return ', '.join(MT.get(m,m) for m in r['S'][0]['mandals'])
rows=[]
def row(t,vals,best=None,bad=None):
    cells=''
    for c,v in zip(C,vals):
        cls=' class=g' if best and c in best else (' class=b' if bad and c in bad else '')
        cells+=f'<td{cls}>{v}</td>'
    rows.append(f'<tr><th class=rh>{t}</th>{cells}</tr>')
row('ఒక్క మాటలో',[ONE[c] for c in C])
row('AMR సీటు మండలాలు',[amr_ms(R[c]) for c in C])
row('AMR జనాభా (సగటుతో తేడా)',[f"{f(R[c]['S'][0]['pop'])}<div class=sm>{(R[c]['S'][0]['pop']/AVG-1)*100:+.1f}%</div>" for c in C])
row('AMR SC % (14 సీట్లలో ర్యాంకు)',[f"{R[c]['S'][0]['sc']/R[c]['S'][0]['pop']*100:.1f}% <div class=sm>{R[c]['amr_scrank']}వ స్థానం → SC కాదు</div>" for c in C])
row('AMR సీటు BJP ఆధిక్యం 2023 / 2024 (నిర్మల్ మండలాల ఫారం 20 మొత్తాలతో అంచనా)',[f"{R[c]['S'][0]['v'][0]:+.1f} / {R[c]['S'][0]['v'][1]:+.1f}" for c in C],best=['ADBN-03'])
row('ముధోల్ మండలం',['AMR సీటులో (SC కాదు)']*4+['చాలా భాగం భైంసా సీటులో; అష్ట గ్రామం మాత్రమే AMRలో'])
row('బాసర ముధోల్‌తో కలిసి ఉందా? (అష్ట వివరాలు 12వ పేజీ)',['అవును']*4+['లేదు – అష్ట గ్రామం ద్వారా లోకేశ్వరానికి (గ్రామ రోడ్డు)'],bad=['ADBN-03'])
row('ఖానాపూర్',[nm(R['ADB179-01']['S'][4]['name'])+' సీటులో, జనరల్','<b>ఖానాపూర్ ST</b> (ST 35.5%)','బోథ్–ఖానాపూర్ సీటులో, జనరల్','బోథ్–ఖానాపూర్, జనరల్','బోథ్–ఖానాపూర్, జనరల్'],best=['ADB179-02'])
row('ST సీట్లు',[lst(R[c],'st2','st3') for c in C])
row('SC సీట్లు',[lst(R[c],'sc2','sc3') for c in C])
row('SC సీట్లు ఆనుకోకూడదు (మీ నియమం)',['✔ దూరంగా']*2+['✘ కోటపల్లి–బెజ్జూర్, చెన్నూర్ పక్కపక్కనే']+['✔ దూరంగా']*2,bad=['ADBN-01'])
row('కొత్త (33) జిల్లాల సరిహద్దు దాటే సీట్లు (వివరాలు 4వ పేజీ)',[f"{R[c]['cross']}" for c in C],best=['ADBN-01'])
row('రోడ్డు లేని మండల కలయికలు (సీట్లలోపల; వివరాలు 6వ పేజీ)',[f"{R[c]['noroad']}" for c in C],best=['ADBN-01'])
row('అన్ని సీట్లు ±10% లోపు?',['✔']*5)
T1=''.join(rows)
# zone tables
def seats_tbl(c,ks):
    r=R[c]; o=''
    for k in ks:
        s=r['S'][k]; rr=res(r,k)
        o+=f"<div class=st><b>{k+1}. {nm(s['name'])}</b>{(' <span class=tag>'+rr+'</span>') if rr else ''}<div class=ms style='font-size:7.8pt;color:#444'>{', '.join(MT.get(m,MN2.get(m,m)) for m in s['mandals'])}</div><div class=sm>{f(s['pop'])} · SC {s['sc']/s['pop']*100:.1f}% · ST {s['st']/s['pop']*100:.1f}%</div></div>"
    return o
def ztab(title,ks,groups):
    h=''.join(f"<th>{g}</th>" for g in groups); b=''.join(f"<td>{seats_tbl(groups[g],ks)}</td>" for g in groups)
    return f"<h3>{title}</h3><table class=z><tr>{h}</tr><tr style='vertical-align:top'>{b}</tr></table>"
Z1=ztab('నిర్మల్ వైపు 3 సీట్లు (AMR, భైంసా, టౌన్)',[0,5,6],{'ADB179-01, 179-02':'ADB179-01','ADBN-01, ADBN-02':'ADBN-01','ADBN-03':'ADBN-03'})
Z2=ztab('ఆదిలాబాద్ వైపు 4 సీట్లు',[1,2,3,4],{'ADB179-01':'ADB179-01','ADB179-02 (ఖానాపూర్ ST)':'ADB179-02','ADBN-01, 02, 03':'ADBN-01'})
Z3=ztab('తూర్పు 7 సీట్లు (ఆసిఫాబాద్ + మంచిర్యాల)',[7,8,9,10,11,12,13],{'ADB179-01, 02, ADBN-02, 03':'ADB179-01','ADBN-01':'ADBN-01'})
pc=R['ADB179-01']['pcs']
X='''<style>
table.cmp{font-size:8.1pt;border-collapse:collapse;width:100%} table.cmp td,table.cmp th{border:1px solid #ccc;padding:2.5px 4px;vertical-align:top}
th.rh{background:#f3eee6;color:#3a2a10;text-align:left;width:14%} td.g{background:#dff3df} td.b{background:#fde0e0}
table.z{font-size:8.6pt;width:100%;border-collapse:collapse;margin-bottom:4px} table.z td,table.z th{border:1px solid #ccc;padding:3px 5px}
.st{margin-bottom:3px} .tag{background:#7a0000;color:#fff;border-radius:3px;padding:0 3px;font-size:7pt} h3{margin:4px 0 2px;font-size:10pt;color:#7a2e00}
</style>'''
H=[]
H.append(f'''<div class="pg txt" style="padding:5mm 7mm">{X}<h1 style="font-size:15pt">5 కూర్పుల పోలిక: ADB179-01, ADB179-02, ADBN-01, ADBN-02, ADBN-03</h1>
<div class=sub>ప్రాథమిక అధ్యయనం · 7 డిసెంబర్ 2026 · ఉమ్మడి ఆదిలాబాద్ ఒకే యూనిట్‌గా, 179 సీట్ల లెక్క (14 సీట్లు, రాష్ట్ర సగటు 1,95,551) · ఆకుపచ్చ = మంచిది, ఎరుపు = సమస్య</div>
<table class=cmp><tr><th></th>{''.join(f'<th>{c}</th>' for c in C)}</tr>{T1}</table>
<div class=sm>ST* / SC* = 3 సీట్లు వస్తే మాత్రమే రిజర్వ్. AMR సీటు BJP ఆధిక్యం = BJP % − ముందున్న ఇతర పార్టీ %, నిర్మల్ జిల్లా మండలాల ఫారం 20 మొత్తాల నుంచి (బూత్ స్థాయి పూర్తి ఫారం 20 విశ్లేషణ ఇంకా చేయలేదు, కాబట్టి ఇది సుమారు అంచనా మాత్రమే; మిగతా సీట్లకు ఓట్ల అంచనా ఇవ్వలేదు). "రోడ్డు లేని కలయికలు" = సీటు లోపల రెండు మండలాల మధ్య మ్యాప్‌లో పెద్ద రోడ్డు లేని చోట్లు (తక్కువ ఉంటే సహజ సరిహద్దులకు దగ్గర).</div></div>''')
H.append(f'''<div class="pg txt" style="padding:5mm 7mm;font-size:9pt">{X}<h2>ఏది ఒకటే, ఏది వేరు</h2>
<div class=box style="margin:2px 0 5px"><b>ఐదింటిలో ఒకటే:</b> (1) 14 సీట్లు, అన్నీ ±10% లోపు. (2) పార్లమెంట్ విభజన ఒకటే: <b>PC-1</b> = ఆదిలాబాద్ + నిర్మల్ వైపు 7 సీట్లు (SC {pc[1][1]:.1f}%, ST {pc[1][2]:.1f}% → జనరల్); <b>PC-2</b> = ఆసిఫాబాద్ + మంచిర్యాల 7 సీట్లు (SC {pc[2][1]:.1f}% → SC అయ్యే అవకాశం). కాబట్టి <b>ఏ కూర్పులోనూ ST పార్లమెంట్ లేదు</b>, AMR పార్లమెంట్ జనరల్. (3) AMR సీటు ఎప్పుడూ SC కాదు (14 సీట్లలో SC శాతంలో 6–7వ స్థానం; 3వ SC సీటు 23% దగ్గర). (4) నిర్మల్ టౌన్ AMR సీటులో లేదు.<br>
<b>తేడా మూడు చోట్లే:</b> నిర్మల్ వైపు 3 సీట్లు · ఆదిలాబాద్ వైపు 4 సీట్లు · తూర్పు 7 సీట్లు (ADBN-01 మాత్రమే వేరు).</div>
{Z1}{Z2}</div>''')
H.append(f'''<div class="pg txt" style="padding:5mm 7mm;font-size:9pt">{X}{Z3}<div class=sm>ADBN-01 తూర్పు భాగం రోడ్లు/నదుల ప్రకారం సహజంగా ఉంటుంది, కానీ కోటపల్లి–బెజ్జూర్ (SC), చెన్నూర్ (SC) ఆనుకుని ఉంటాయి. అందుకే మిగతా నాలుగు కూర్పుల్లో 179 తూర్పు కూర్పు వాడాం – అందులో కాసిపేట–తిర్యాణి మధ్య అడవి (రోడ్డు లేదు), కాగజ్‌నగర్ సీటు కోటపల్లి వరకు సాగుతుంది.</div></div>''')
CAP={'ADB179-01':'AMR = నిర్మల్ రూరల్ పడమటి ముక్క, సారంగాపూర్, దిలావర్‌పూర్, నర్సాపూర్, లోకేశ్వరం, ముధోల్, బాసర',
'ADB179-02':'AMR అదే · ఖానాపూర్ సీటు ST (ఉట్నూర్, నార్నూర్ కలిపి)',
'ADBN-01':'సహజ సరిహద్దులకు దగ్గర (రోడ్డు లేని కలయికలు 2 మాత్రమే) · కానీ SC సీట్లు 9, 12 ఆనుకుని ఉన్నాయి – మీ నియమానికి విరుద్ధం',
'ADBN-02':'ADBN-01 పడమర + 179 తూర్పు · SC సీట్లు దూరంగా',
'ADBN-03':'AMR = నిర్మల్ రూరల్ మొత్తం, సారంగాపూర్, దిలావర్‌పూర్, నర్సాపూర్, లోకేశ్వరం, కుంటాల, బాసర + అష్ట గ్రామం · AMR ఆధిక్యం అత్యధికం'}
for c in C:
    H.append(f'''<div class="pg map"><img src="{img('map_'+c+'.jpg')}"><div class=t style="left:6mm;right:auto;bottom:16mm;max-width:120mm">{c}<span>{CAP[c]}</span></div></div>''')
H.append(f'''<div class="pg txt" style="padding:6mm 8mm;font-size:11pt;line-height:1.55">{X}<h2>ADBN-03: అష్ట గ్రామం – బాసర, లోకేశ్వరం కలయిక</h2>
<div style="display:flex;gap:6mm"><img src="{img('map_ashta.jpg')}" style="width:185mm;border:1px solid #ccc">
<div><div class=box style="margin-bottom:4mm"><b>బాసర, లోకేశ్వరం మండలాలకు ఉమ్మడి సరిహద్దు లేదు.</b> మధ్యలో సుమారు 3 కి.మీ. ముధోల్ మండల భూమి ఉంది.</div>
<p>★ <b>అష్ట గ్రామం</b> (ముధోల్ మండలం, జనాభా 2,492) ఆ మధ్యలో ఉంది: బాసర సరిహద్దుకు 1.6 కి.మీ., లోకేశ్వరం సరిహద్దుకు 1.6 కి.మీ.</p>
<p><span style="color:#d50000;font-weight:bold">ఎరుపు గీత:</span> బాసర → అష్ట 10.9 కి.మీ. గ్రామ రోడ్డు (వోని, కౌఠా మీదుగా; బాసర, ముధోల్ మండలాల లోపలే).</p>
<p><span style="color:#6a1b9a;font-weight:bold">ఊదా చుక్కల గీత:</span> అష్ట → జోహర్‌పూర్ మీదుగా ఉత్తరానికి, 3.1 కి.మీ.లో లోకేశ్వరం మండలంలోకి (■ గుర్తు), ఆపై వాటోలి, ధర్మోర వైపు.</p>
<p>అష్టను AMR సీటులో కలిపితేనే బాసర, లోకేశ్వరం ఒకే సీటులో ఒక ముక్కగా ఉంటాయి. మిగతా ముధోల్ మండలం భైంసా సీటులో.</p>
<div class=box style="background:#fde0e0;border-color:#c62828"><b>జాగ్రత్త:</b> ఈ మార్గంలో పెద్ద (తారు/రాష్ట్ర) రోడ్డు లేదు; గ్రామ, పొలం రోడ్లే (OpenStreetMap). వర్షాకాలంలో వాడకం తెలియదు – స్థానికంగా నిర్ధారించాలి.</div>
<div class=sm style="margin-top:3mm">పసుపు = AMR సీటు · ఆకుపచ్చ = ముధోల్ (మిగతా) · నీలం గీత = మండల సరిహద్దు · నల్ల గీత = AMR సీటు హద్దు</div></div></div></div>''')
H.append(f'''<div class="pg txt" style="padding:7mm 10mm;font-size:10pt;line-height:1.5">{X}<h2>ఏ అవసరానికి ఏది</h2>
<table class=cmp style="font-size:9.5pt"><tr><th>మీ అవసరం</th><th>సరిపోయే కూర్పు</th><th>ఎందుకు</th></tr>
<tr><td>AMR సీటు అత్యంత బలంగా</td><td><b>ADBN-03</b></td><td>2023 {R['ADBN-03']['S'][0]['v'][0]:+.1f}, 2024 {R['ADBN-03']['S'][0]['v'][1]:+.1f} – ఐదింటిలో ఎక్కువ. కానీ ముధోల్ మండలం విడిపోతుంది, బాసర–లోకేశ్వరం కలయిక అష్ట గ్రామ రోడ్డు మీదే (బలహీనం).</td></tr>
<tr><td>ఖానాపూర్ ST కావాలి</td><td><b>ADB179-02</b></td><td>ఖానాపూర్ సీటు ST 35.5% – 2 ST సీట్లే వచ్చినా ST.</td></tr>
<tr><td>కమిషన్ "సహజ సరిహద్దులు" వాదనకు బలం</td><td><b>ADBN-02</b> (ADBN-01 వద్దు)</td><td>ADBN-01 అత్యంత సహజం కానీ SC సీట్లు ఆనుకుంటాయి. ADBN-02 పడమర భాగం సహజ సరిహద్దులే, తూర్పు భాగం SC నియమం కోసం 179 కూర్పు.</td></tr>
<tr><td>జిల్లా సరిహద్దులు తక్కువ దాటాలి</td><td>ADBN-01 (4), ADB179-02 (5)</td><td>మిగతావి 6 సీట్లు దాటుతాయి.</td></tr></table>
<div class=box style="margin-top:6px">AMR సీటు ఐదింటిలోనూ SC కాదు, పార్లమెంట్ ఐదింటిలోనూ ఒకటే. కాబట్టి ఎంపిక ప్రధానంగా: (1) AMR ఓట్ల బలం, (2) ఖానాపూర్ ST కావాలా, (3) కమిషన్ ముందు సహజ సరిహద్దుల వాదన – ఈ మూడింటి మీద ఆధారపడి ఉంటుంది.</div></div>''')

import os as _os; _c=_os.getcwd()
from seatsC import DIST as _D, base as _base
_os.chdir(_c)
DTN={'Adilabad':'ఆదిలాబాద్','Kumurambheem Asifabad':'ఆసిఫాబాద్','Mancherial':'మంచిర్యాల','Nirmal':'నిర్మల్'}
def _mn(m): return MT.get(m,MN2.get(m,m))
xr=''
for c in C:
    r=R[c]; ks=[k for k,s in enumerate(r['S']) if len(s['dists'])>1]
    items=''
    for k in ks:
        s=r['S'][k]; parts=' + '.join(DTN[d]+' జిల్లా ('+', '.join(_mn(m) for m in s['mandals'] if _D[m]==d)+')' for d in s['dists'])
        items+=f"<div style='margin-bottom:2px'><b>{k+1}. {nm(s['name'])}</b>: {parts}</div>"
    xr+=f"<tr><td><b>{c}</b><div class=sm>{len(ks)} సీట్లు</div></td><td>{items}</td></tr>"
H.insert(3,f'''<div class="pg txt" style="padding:5mm 8mm;font-size:9pt;line-height:1.4">{X}<h2>కొత్త జిల్లాల సరిహద్దు దాటే సీట్లు – ఎందుకు, ఏవి</h2>
<div class=box style="margin:2px 0 6px"><b>ఎందుకు దాటుతాయి:</b> ఈ 5 కూర్పుల్లో ఉమ్మడి ఆదిలాబాద్ జిల్లాను <b>ఒకే యూనిట్‌గా</b> తీసుకున్నాం (14 సీట్లు). అందుకే కొన్ని సీట్లు ఇప్పటి 4 కొత్త జిల్లాల (ఆదిలాబాద్, ఆసిఫాబాద్, మంచిర్యాల, నిర్మల్) మధ్య గీతను దాటుతాయి. <b>ఉమ్మడి జిల్లా బయటకు మాత్రం ఏ సీటూ వెళ్లదు.</b><br>
<b>ఇది ఎలా సాధ్యం:</b> 2011 జనాభా లెక్కలు పాత 10 జిల్లాల ప్రకారమే ఉన్నాయి. 2008లో కమిషన్ కూడా జనాభా లెక్కల నాటి జిల్లాలనే యూనిట్‌గా తీసుకుంది. "జిల్లా గీత దాటకూడదు" అనేది డీలిమిటేషన్ చట్టంలో నేరుగా రాసిన నియమం కాదు. చట్టం "ఇప్పటి పాలనా యూనిట్ల సరిహద్దులను పరిగణించాలి" అని మాత్రమే చెబుతుంది. జిల్లా దాటకూడదు అనేది కమిషన్ మార్గదర్శకం. కొత్త కమిషన్ పాత 10 జిల్లాలు తీసుకుంటుందా, కొత్త 33 జిల్లాలు తీసుకుంటుందా అనేది ఇంకా తెలియదు.<br>
<b>అందుకే రెండు రకాలూ చూశాం:</b> (1) ఉమ్మడి జిల్లా యూనిట్ → ADB179, ADBN సిరీస్ (14 సీట్లు; ఈ పత్రం). (2) కొత్త 33 జిల్లాల గీత దాటని కూర్పులు → <b>D33 సిరీస్</b> (D33-01, 02, 03; 15 సీట్లు).</div>
<table class=cmp style="font-size:8.8pt"><tr><th style="width:13%">కూర్పు</th><th>కొత్త జిల్లా గీత దాటే సీట్లు (ఏ జిల్లా నుంచి ఏ మండలాలు)</th></tr>{xr}</table>
<div class=sm style="margin-top:4px">గమనిక: ADBN-02, ADBN-03, ADB179-01లో తూర్పు 4 సీట్లు ఒకటే (ఆసిఫాబాద్–మంచిర్యాల గీత దాటుతాయి). ADBN-01 తూర్పు భాగం సహజ సరిహద్దుల కూర్పు కాబట్టి 2 సీట్లే దాటుతాయి.</div></div>''')

PCP=7*35003674/179
def eb(bp,bs,rate): need=PCP-bp; st=bs+need*rate; return need,st,st/PCP*100
n1,s1,r1=eb(1069261,392034,.1422); n2,s2,r2=eb(1069220,379130,.1450)
same=all(abs(R[c]['pcs'][k][i]-pc[k][i])<1e-9 for c in C for k in (1,2) for i in (0,1,2))
pr=''.join(f"<tr><td>{c}</td><td class=n>{R[c]['pcs'][1][1]:.1f}%</td><td class=n>{R[c]['pcs'][1][2]:.1f}%</td><td class=c>జనరల్</td><td class=n>{R[c]['pcs'][2][1]:.1f}%</td><td class=n>{R[c]['pcs'][2][2]:.1f}%</td><td class=c>SC (అవకాశం ఎక్కువ)</td></tr>" for c in C)
H.insert(4,f"""<div class="pg txt" style="padding:6mm 10mm;font-size:9.6pt;line-height:1.45">{X}<h2>పార్లమెంట్ సీట్లు – ఏ రిజర్వేషన్, ఎందుకు (5 కూర్పులకూ)</h2>
<div style="display:flex;gap:7mm"><div style="flex:1">
<b>దశ 1. రాష్ట్రానికి ఎన్ని రిజర్వ్ పార్లమెంట్ సీట్లు?</b><br>తెలంగాణ జనాభా 3,50,03,674; SC 54,08,800 (15.45%), ST 31,77,940 (9.08%); పార్లమెంట్ సీట్లు 26.<br>
• SC: 26 × 15.45% = 4.02 → <b>4 SC</b> · ST: 26 × 9.08% = 2.36 → <b>2 ST</b><br>
నియమం: ముందు ST శాతం ఎక్కువ ఉన్న 2 పార్లమెంట్లు ST; మిగతా వాటిలో SC శాతం ఎక్కువ ఉన్న 4 SC.<br><br>
<b>దశ 2. మన రెండు పార్లమెంట్లు (5 కూర్పుల్లోనూ ఒకే సంఖ్యలు)</b>
<table class=cmp style="font-size:8.6pt;margin:3px 0"><tr><th rowspan=2>కూర్పు</th><th colspan=3>PC-1: ఆదిలాబాద్ + నిర్మల్ వైపు (సీట్లు 1–7, AMR ఇక్కడ)</th><th colspan=3>PC-2: ఆసిఫాబాద్ + మంచిర్యాల (సీట్లు 8–14)</th></tr><tr><th>SC</th><th>ST</th><th>ఫలితం</th><th>SC</th><th>ST</th><th>ఫలితం</th></tr>{pr}</table>
<span class=sm>ఎందుకు ఒకటే: 5 కూర్పుల్లోనూ PC-1 = ఆదిలాబాద్ + నిర్మల్ జిల్లాల మండలాలే, PC-2 = ఆసిఫాబాద్ + మంచిర్యాల మండలాలే. సీట్ల లోపల గీతలు మారినా పార్లమెంట్ మొత్తం మారదు.</span><br><br>
<b>దశ 3. ST అవుతుందా? → రెండూ కావు</b><br>ఒక పార్లమెంట్ జనాభా సుమారు 7 × 1,95,551 = {f(PCP)}. రాష్ట్రంలో ST ఎక్కువ ఉన్న రెండు ప్రాంతాలు:<br>
• భద్రాద్రి కొత్తగూడెం + ఖమ్మం భాగం: ST {f(s1)} → <b>{r1:.1f}%</b><br>• మహబూబాబాద్ + ములుగు + వరంగల్ భాగం: ST {f(s2)} → <b>{r2:.1f}%</b><br>
మన PC-1 ST {pc[1][2]:.1f}%, PC-2 {pc[2][2]:.1f}% – పై రెండింటి కంటే 9–17 పాయింట్లు తక్కువ. <b>ఈ 2 ST సీట్లు తూర్పు జిల్లాలకే.</b><br>
(ఇప్పటి ఆదిలాబాద్ ST పార్లమెంట్‌లో ఆదిలాబాద్ + ఆసిఫాబాద్ ST ప్రాంతం ఒకేచోట ఉంది – ST సుమారు 29%. ఈ కూర్పుల్లో ఆ ST ప్రాంతం రెండు పార్లమెంట్లలో పంచబడింది.)
</div><div style="flex:1">
<b>దశ 4. SC అవుతుందా?</b><br>రాష్ట్రంలో SC ఎక్కువ ఉన్న ఇతర పార్లమెంట్ ప్రాంతాలు (జిల్లా లెక్కలతో అంచనా):<br>
• నాగర్‌కర్నూల్ + గద్వాల: 20.7%<br>• పెద్దపల్లి + జయశంకర్: 20.4%<br>• జనగాం + హనుమకొండ: 20.1%<br>• ఖమ్మం (ST భాగం పోగా): సుమారు 20%<br>
• <b>మన PC-2 (ఆసిఫాబాద్ + మంచిర్యాల): {pc[2][1]:.1f}%</b> → పై అన్నింటి కంటే ఎక్కువ → <b>రాష్ట్రంలో SC శాతంలో మొదటి స్థానం, SC అయ్యే అవకాశం చాలా ఎక్కువ</b>. కారణం: మంచిర్యాల జిల్లా SC 24.7% (రాష్ట్రంలో అత్యధికం), సింగరేణి బెల్ట్.<br>
• <b>మన PC-1 (ఆదిలాబాద్ + నిర్మల్): {pc[1][1]:.1f}%</b> → రాష్ట్ర సగటు 15.45% కంటే తక్కువ, SC గీత (~20%) కి 5 పాయింట్లు కింద → <b>జనరల్</b>.<br><br>
<div class=box style="font-size:10.2pt"><b>ఫలితం (5 కూర్పులకూ):</b><br>• <b>PC-1 ఆదిలాబాద్–నిర్మల్ = జనరల్</b> (AMR సీటు ఇందులో).<br>• <b>PC-2 ఆసిఫాబాద్–మంచిర్యాల = SC</b> (అవకాశం ఎక్కువ).<br>• ఏదీ ST కాదు. ఇప్పుడు ఆదిలాబాద్ ST, పెద్దపల్లి SC – కొత్తగా ఆదిలాబాద్ ST పోయి జనరల్ అవుతుంది.</div>
<div class=sm style="margin-top:4px">గమనిక: మిగతా జిల్లాల పార్లమెంట్ గీతలు ఇంకా అంచనాలే. పోలిక సంఖ్యలు జిల్లా జనాభా లెక్కలతో.</div>
</div></div></div>""")

WHY={('Kasipet','Tiryani'):'అడవి గుట్ట (70% అడవి, 40 మీ. ఎత్తు); 40 కి.మీ. సరిహద్దులో రోడ్డు లేదు',
('Bazarhathnoor','Mavala'):'అడవి గుట్ట (123 మీ. ఎత్తు, 58% అడవి)',
('Kotapalle','Nennel'):'దట్టమైన అడవి (84%)',
('Bazarhathnoor','Talamadugu'):'అడవి గుట్ట (99 మీ. ఎత్తు, 64% అడవి)',
('Dahegaon','Vemanpalle'):'అడవి (89%)',
('Dahegaon','Penchikalpet'):'పెద్దవాగు – సరిహద్దు మొత్తం వాగే',
('Bheempoor','Bhoraj + Jainad + Sathnala'):'అడ్డంకి లేదు (మైదానం), కానీ పెద్ద రోడ్డు మ్యాప్‌లో లేదు',
('Kerameri','Wankidi'):'మైదానం, కానీ సరిహద్దు 2.2 కి.మీ. మాత్రమే, రోడ్డు లేదు',
('Bheemini','Kagaznagar'):'మైదానం, కానీ రోడ్డు లేదు'}
MTe={'Bhoraj + Jainad + Sathnala':'జైనథ్ (భోరజ్)','Bheempoor':'భీంపూర్','Kasipet':'కాసిపేట','Tiryani':'తిర్యాణి','Bazarhathnoor':'బజార్‌హత్నూర్','Mavala':'మావల','Kotapalle':'కోటపల్లి','Nennel':'నెన్నెల','Talamadugu':'తలమడుగు','Dahegaon':'దహెగాం','Vemanpalle':'వేమనపల్లి','Penchikalpet':'పెంచికల్‌పేట','Kerameri':'కెరమెరి','Wankidi':'వాంకిడి','Bheemini':'భీమిని','Kagaznagar':'కాగజ్‌నగర్'}
nr=''
for c in C:
    r=R[c]; items=''
    for k,s_ in enumerate(r['S']):
        for a_,b_ in s_['noroad']:
            key=tuple(sorted((a_,b_))); items+=f"<div style='margin-bottom:2px'><b>{k+1}. {nm(s_['name'])}</b>: {MTe.get(a_,a_)} – {MTe.get(b_,b_)} <span class=sm>({WHY.get(key,'')})</span></div>"
    nr+=f"<tr><td><b>{c}</b><div class=sm>{r['noroad']} చోట్లు</div></td><td>{items}</td></tr>"
H.insert(5,f"""<div class="pg txt" style="padding:6mm 9mm;font-size:9.4pt;line-height:1.4">{X}<h2>రోడ్డు లేని మండలాల కలయికలు – ఏవేవి</h2>
<div class=box style="margin:2px 0 6px"><b>అర్థం:</b> సీటులోని ఈ రెండు మండలాల మధ్య సరిహద్దు మీద మ్యాప్‌లో పెద్ద రోడ్డు (గ్రామ రోడ్డు కంటే పెద్దది) లేదు. ఆ సీటు లోపల వేరే రోడ్డు దారి కూడా లేదు; ఒక భాగం నుంచి ఇంకో భాగానికి వెళ్లాలంటే <b>సీటు బయటి మండలం మీదుగా</b> వెళ్లాలి. కమిషన్ ముందు "రాకపోకల సౌలభ్యం" అభ్యంతరానికి ఇవే బలహీన చోట్లు.<br>
<b>ఆధారం:</b> OpenStreetMap/Overture రోడ్లు (నవంబర్ 2026), SRTM ఎత్తు, ESA అడవి మ్యాప్. మారుమూల గ్రామ రోడ్లు మ్యాప్‌లో లేకపోవచ్చు – స్థానికంగా సరిచూడాలి.</div>
<table class=cmp style="font-size:9pt"><tr><th style="width:13%">కూర్పు</th><th>సీటు: రోడ్డు లేని మండలాల జంట (ఎందుకు)</th></tr>{nr}</table>
<div class=sm style="margin-top:4px">తూర్పు 179 కూర్పులోని 5 చోట్లు (సిర్పూర్, జైనూర్–కెరమెరి, కాగజ్‌నగర్ సీట్లు) ADB179-01, 02, ADBN-02, 03 నాలుగింటిలో ఒకటే – SC సీట్లు ఆనుకోకుండా చేయడానికి వచ్చిన ఖర్చు. ADBN-01 తూర్పు సహజ కూర్పులో ఇవి లేవు, కానీ SC సీట్లు ఆనుకుంటాయి.</div></div>""")

open('/tmp/cmp.html','w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>'+''.join(H)+'</body></html>')
print('ok')
