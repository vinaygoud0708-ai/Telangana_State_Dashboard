from seats import *
import base64, pickle, json, collections
sys.path.insert(0,'/tmp/w/all'); from maps import NM
S=seatsD(); R=reserve(S)
f=lambda n:f'{n:,.0f}'
img=lambda fn:'data:image/jpeg;base64,'+base64.b64encode(open(fn,'rb').read()).decode()
CSS=open('/tmp/w/all/build04.py').read().split("CSS='''")[1].split("'''")[0]
TN=['నిర్మల్ రూరల్–నర్సాపూర్ (AMR సీటు)','ముధోల్–భైంసా','ఖానాపూర్','నిర్మల్ టౌన్','ఆదిలాబాద్','బోథ్','జైనథ్–బేల','ఉట్నూర్','ఆసిఫాబాద్','కాగజ్‌నగర్','సిర్పూర్','లక్సెట్టిపేట','బెల్లంపల్లి','మంచిర్యాల','చెన్నూర్']
DT={'Nirmal':'నిర్మల్','Adilabad':'ఆదిలాబాద్','Kumurambheem Asifabad':'ఆసిఫాబాద్','Mancherial':'మంచిర్యాల'}
PCT={2:'నిర్మల్–ఆదిలాబాద్ పార్లమెంట్ (AMR)',1:'ఆసిఫాబాద్ పార్లమెంట్',3:'పెద్దపల్లి పార్లమెంట్'}
MN=dict(NM); MN.update({'Sarangapur (AMR part)':'Sarangapur (8 గ్రామాలు)','Sarangapur (rest)':'Sarangapur (మిగతా 19 గ్రామాలు)','Nirmal':'Nirmal Town','Nirmal Rural W':'Nirmal Rural (పడమటి ముక్క, 14 గ్రామాలు)','Nirmal Rural E':'Nirmal Rural (తూర్పు ముక్క)','Bhoraj + Jainad + Sathnala':'Jainad (+Bhoraj, Sathnala)','Boath + Sonala':'Boath (+Sonala)','Kaddampeddur':'Kaddam'})
def pct(a,b): return f"{f(a)}<div class=sm>{a/b*100:.1f}%</div>"
# ---------- PC numbers (statewide) ----------
D=json.load(open('/mnt/project-files/telangana-179-statewide/c1.json')); RR={r[1]:r for r in D['R']}
PJ=json.load(open('/mnt/project-files/telangana-179-statewide/pc.json'))
def dist(k,x): r=RR[k]; return (r[2]*x,r[5]*x,r[9]*x)
def add(*xs): return tuple(sum(x[i] for x in xs) for i in range(3))
def st_(ks): return tuple(sum(S[k][x] for k in ks) for x in ('pop','sc','st'))
K={pc:[k for k,s in enumerate(S) if s['pc']==pc] for pc in (1,2,3)}
PED=add(dist('Peddapalli',1),dist('Jayashankar',.5),st_(K[3])); WAR=add(dist('Hanumakonda',1),dist('Warangal',.25),dist('Jayashankar',.5))
pcs=[(o['n'],o['s'],o['p'],o['sc'],o['st']) for o in PJ if o['n'] not in ('ఆదిలాబాద్','నిర్మల్','పెద్దపల్లి','వరంగల్')]
pcs+=[('వరంగల్ (హనుమకొండ 5 + వరంగల్ 1 + భూపాలపల్లి 1)',7)+WAR,('పెద్దపల్లి (పెద్దపల్లి 4 + మంచిర్యాల 2 + భూపాలపల్లి 1)',7)+PED,(PCT[2],6)+st_(K[2]),(PCT[1],7)+st_(K[1])]
assert sum(p[1] for p in pcs)==179 and len(pcs)==26
stl=sorted(pcs,key=lambda x:-x[4]/x[2]); STP=[x[0] for x in stl[:2]]
scl=sorted([x for x in pcs if x[0] not in STP],key=lambda x:-x[3]/x[2]); SCP=[x[0] for x in scl[:4]]
def hl(n): return ' class=amr' if n in (PCT[2],PCT[1]) else ''
sttab=''.join(f"<tr{hl(x[0])}><td>{i+1}</td><td>{x[0]}</td><td class=n>{x[4]/x[2]*100:.2f}%</td><td class=c>{'ST' if i<2 else ''}</td></tr>" for i,x in enumerate(stl[:4]))
sctab=''.join(f"<tr{hl(x[0])}><td>{i+1}</td><td>{x[0]}</td><td class=n>{x[3]/x[2]*100:.2f}%</td><td class=c>{'SC' if i<4 else ''}</td></tr>" for i,x in enumerate(scl[:8]))
ia=[i for i,x in enumerate(scl) if x[0]==PCT[2]][0]
sctab+=f"<tr><td>…</td><td>…</td><td></td><td></td></tr><tr class=amr><td>{ia+1}</td><td>{PCT[2]}</td><td class=n>{scl[ia][3]/scl[ia][2]*100:.2f}%</td><td></td></tr>"
AP=st_(K[2]); OP=st_(K[1])
def pv(ks): p=sum(S[k]['pop'] for k in ks); return [sum(S[k]['v'][i]*S[k]['pop'] for k in ks)/p for i in (0,1)]
AV=pv(K[2]); OV=pv(K[1])
# ---------- PC option table (from enumeration, old numbering) ----------
OLDN={1:'AMR',2:'ముధోల్–భైంసా',3:'ఖానాపూర్',4:'టౌన్',5:'ఆదిలాబాద్',6:'జైనథ్–బేల',7:'బోథ్',8:'ఉట్నూర్',9:'ఆసిఫాబాద్',10:'కాగజ్‌నగర్',11:'సిర్పూర్',12:'లక్సెట్టిపేట',13:'బెల్లంపల్లి',14:'మంచిర్యాల',15:'చెన్నూర్'}
res=pickle.load(open('pcres.pkl','rb')); g=collections.defaultdict(list)
for r in res: g[r['amr']].append(r)
RES={'GEN':'జనరల్','SC':'SC','ST':'ST'}
opt=''
for a,rs in sorted(g.items(),key=lambda x:x[1][0]['amr_sc']):
    best=[r for r in rs if r['ped']==(13,14)] or rs; r=best[0]
    ch=set(a)=={0,1,2,3,4,6}
    nm=('నిర్మల్ 4' if 2 in a else 'నిర్మల్ 3 (ఖానాపూర్ లేకుండా)')+''.join(' + '+OLDN[k+1] for k in a if k>3)
    opt+=f"<tr{' class=amr' if ch else ''}><td>{nm}{' (<b>ఎంచుకున్నది</b>)' if ch else ''}</td><td class=c>{len(a)}</td><td class=n>{r['amr_sc']:.1f}</td><td class=n>{r['amr_st']:.1f}</td><td class=c>జనరల్</td><td class=n>{r['amr_v'][0]:+.1f} / {r['amr_v'][1]:+.1f}</td><td class=c>{RES[r['adb_res']]} <span class=sm>(SC {r['adb_sc']:.1f}, ST {r['adb_st']:.1f})</span></td></tr>"
# ---------- seat table ----------
rows=''; last=None
for k,s in enumerate(S):
    if s['pc']!=last:
        rows+=f"<tr class=dt><td colspan=9>{PCT[s['pc']]}{' – 6 సీట్లు' if s['pc']==2 else ' – 7 సీట్లు' if s['pc']==1 else ' – ఈ 2 సీట్లు (+ పెద్దపల్లి 4, భూపాలపల్లి 1)'}</td></tr>"; last=s['pc']
    da=DPOP[s['dist']]/NSEAT[s['dist']]; p=s['pop']
    rows+=f"<tr class={'amr' if k==0 else ''}><td><b>{k+1}. {TN[k]}</b> <span class=sm>({DT[s['dist']]} జిల్లా)</span><div class=ms>{', '.join(MN.get(m,m) for m in s['mandals'])}</div></td><td class=n>{f(p)}<div class=sm>జిల్లా సగటుతో {(p/da-1)*100:+.1f}%<br>రాష్ట్ర సగటుతో {(p/AVG-1)*100:+.1f}%</div></td><td class=n>{pct(s['sc'],p)}</td><td class=n>{pct(s['st'],p)}</td><td class=n>{pct(p-s['sc']-s['st'],p)}</td><td class=n>{pct(s['mus'],p)}</td><td class=n>{s['v'][0]:+.1f}</td><td class=n>{s['v'][1]:+.1f}</td><td class=c>{R.get(k,'జనరల్')}</td></tr>"
AMR=S[0]; MB_=S[1]; KH=S[2]
H=[]
H.append(f'''<div class="pg txt"><h1>D33-03 · ఉమ్మడి ఆదిలాబాద్ – 179 సీట్లు, 33 జిల్లాల ఆధారంగా (AMR సీటులో నిర్మల్ రూరల్, సారంగాపూర్, దిలావర్‌పూర్, నర్సాపూర్ G; 6 + 7 పార్లమెంట్లు, రెండూ జనరల్)</h1>
<div class=sub>ప్రాథమిక అధ్యయనం · 7 డిసెంబర్ 2026 · ఆధారం: జనాభా లెక్కలు 2011, ఫారం 20 (2023 అసెంబ్లీ, 2024 లోక్‌సభ)</div>
<div class=box><b>ఈ కూర్పు నియమాలు:</b> (1) ఏ అసెంబ్లీ సీటూ ఇప్పటి జిల్లా సరిహద్దు దాటదు. (2) ప్రతి సీటు జనాభా ఆ జిల్లా సగటుకు ±10% లోపు. (3) మండలాలు మొత్తంగా; రెండు మినహాయింపులు: నిర్మల్ రూరల్ రెండు ముక్కలు (పడమటి ముక్క AMR సీటులో, తూర్పు ముక్క టౌన్ సీటులో), సారంగాపూర్ గ్రామాలవారీగా విభజన (8 గ్రామాలు AMR సీటుకు). (4) AMR సీటులో <b>నిర్మల్ రూరల్, సారంగాపూర్, దిలావర్‌పూర్, నర్సాపూర్ (G)</b>; భైంసా ఉండకూడదు; SC కాకూడదు. (5) SC సీట్లు ఆనుకోకూడదు. (6) బాసర ముధోల్‌తోనే. (7) <b>ఒక పార్లమెంట్‌లో 6, ఇంకోదానిలో 7 సీట్లు; రెండు పార్లమెంట్లూ జనరల్</b>.</div>
<b>దశ 1. ఏ జిల్లాకు ఎన్ని సీట్లు?</b> (D33-01 లాగే) రాష్ట్ర సగటు = 3,50,03,674 ÷ 179 = 1,95,551.
<table style="font-size:9.6pt;margin:3px 0"><tr><th>జిల్లా</th><th>జనాభా</th><th>÷ 1,95,551</th><th>సీట్లు</th><th>జిల్లా సగటు</th><th>రాష్ట్ర సగటుతో తేడా</th></tr>
{''.join(f"<tr><td>{DT[d]}</td><td class=n>{f(DPOP[d])}</td><td class=n>{DPOP[d]/AVG:.2f}</td><td class=c>{NSEAT[d]}</td><td class=n>{f(DPOP[d]/NSEAT[d])}</td><td class=n>{(DPOP[d]/NSEAT[d]/AVG-1)*100:+.1f}%</td></tr>" for d in ['Adilabad','Kumurambheem Asifabad','Mancherial','Nirmal'])}
<tr class=dt><td>మొత్తం</td><td class=n>27,41,239</td><td class=n>14.02</td><td class=c>15</td><td></td><td></td></tr></table>
<div class=box style="margin-top:6px"><b>ఫలితం క్లుప్తంగా:</b><br>
• <b>AMR సీటు</b> = నిర్మల్ రూరల్ (పడమటి ముక్క), <b>సారంగాపూర్ 8 గ్రామాలు</b>, దిలావర్‌పూర్, నర్సాపూర్ (G), కుంటాల, కుబీర్, తానూర్. జనాభా {f(AMR['pop'])} (జిల్లా సగటుకు {(AMR['pop']/(DPOP['Nirmal']/4)-1)*100:+.1f}%), SC {AMR['sc']/AMR['pop']*100:.1f}% → <b>SC కాదు</b>. BJP ఆధిక్యం 2023 {AMR['v'][0]:+.1f}, 2024 {AMR['v'][1]:+.1f}.<br>
• <b>సారంగాపూర్ మొత్తం మండలం AMR సీటులో పట్టదు</b> (లెక్క 5వ పేజీలో). 27 గ్రామాల్లో నర్సాపూర్ వైపు ఉన్న 8 గ్రామాలు (14,626) AMR సీటుకు, మిగతా 33,367 టౌన్ సీటుకు. లేకపోతే టౌన్ సీటు జనాభా సరిపోదు.<br>
• నిర్మల్ జిల్లా SC సీటు = <b>ముధోల్–భైంసా</b> ({MB_['sc']/MB_['pop']*100:.1f}%).<br>
• <b>నిర్మల్–ఆదిలాబాద్ పార్లమెంట్ (6 సీట్లు, AMR) = జనరల్</b>: SC {AP[1]/AP[0]*100:.1f}%, ST {AP[2]/AP[0]*100:.1f}% – రెండూ రిజర్వేషన్ గీతకు చాలా దూరం. BJP 2024 {AV[1]:+.1f}.<br>
• <b>ఆసిఫాబాద్ పార్లమెంట్ (7 సీట్లు) = జనరల్</b> (ST {OP[2]/OP[0]*100:.1f}%, ST కావాలంటే 28.1% పైన కావాలి). మంచిర్యాల, చెన్నూర్ సీట్లు పెద్దపల్లి పార్లమెంట్‌లోకి.</div></div>''')
H.append(f'''<div class="pg map"><img src="{img('pc.jpg')}"><div class=t style="left:6mm;right:auto;bottom:5mm;max-width:110mm">D33-03 · పార్లమెంట్, అసెంబ్లీ కూర్పు<span>ఆకుపచ్చ అంచు = నిర్మల్–ఆదిలాబాద్ పార్లమెంట్ (సీట్లు 1–6, AMR) · పసుపు = ఆసిఫాబాద్ పార్లమెంట్ (సీట్లు 7–13) · ఊదా = సీట్లు 14, 15 పెద్దపల్లి పార్లమెంట్‌లోకి. ఎరుపు = పార్లమెంట్ సరిహద్దు, జిల్లా సరిహద్దు ఒక్కో జిల్లాకు ఒక్కో రంగు (కింద గుర్తులు); అసెంబ్లీ సరిహద్దులన్నీ నల్ల గీత.</span></div></div>''')
H.append(f'''<div class="pg map"><img src="{img('ac.jpg')}"><div class=t>D33-03 · AMR అసెంబ్లీ సీటు<span>నిర్మల్ రూరల్ (పడమటి ముక్క), సారంగాపూర్ (8 గ్రామాలు), దిలావర్‌పూర్, నర్సాపూర్ (G), కుంటాల, కుబీర్, తానూర్ · {f(AMR['pop'])} · SC {AMR['sc']/AMR['pop']*100:.1f}% · ముస్లిం {AMR['mus']/AMR['pop']*100:.1f}%</span></div></div>''')
H.append(f'''<div class="pg txt" style="padding:5mm 8mm"><style>.tt td{{padding:1.2px 4px}}</style><h2>D33-03: 15 అసెంబ్లీ సీట్లు – SC, ST, OBC+OC, ముస్లిం, BJP ఆధిక్యం</h2>
<table class=tt style="font-size:7.1pt;line-height:1.12"><tr><th style="width:36%">సీటు / మండలాలు</th><th>జనాభా</th><th>SC</th><th>ST</th><th>OBC+OC</th><th>ముస్లిం</th><th>BJP 2023</th><th>BJP 2024</th><th>రిజర్వేషన్</th></tr>{rows}</table>
<div class=sm>OBC + OC = జనాభా − SC − ST (ముస్లింలు ఇందులోనే, ఎక్కువమంది BC-E). BJP ఆధిక్యం = BJP % − ముందున్న ఇతర పార్టీ %. నిర్మల్ జిల్లా మండలాల వారీ ఫారం 20; మిగతా జిల్లాలు ఇప్పటి అసెంబ్లీ ఫలితం ఆ మండలానికి వర్తింపజేశాం (అంచనా).</div></div>''')
H.append(f'''<div class="pg txt" style="padding:6mm 10mm;font-size:9.4pt;line-height:1.42"><h2>D33-03: అసెంబ్లీ రిజర్వేషన్లు, సారంగాపూర్ లెక్క</h2>
<div style="display:flex;gap:6mm"><div style="flex:1">
<b>దశ 2. అసెంబ్లీ SC సీట్లు (జిల్లా వారీ కోటా)</b><br>రాష్ట్రంలో SC 54,08,800 (15.45%) → 179 × 15.45% = 27.66 → <b>28 SC సీట్లు</b>. ఒక్కో SC సీటుకు 54,08,800 ÷ 28 = 1,93,171 SC జనాభా. జిల్లా SC ÷ 1,93,171:<br>
• మంచిర్యాల 1,98,198 → 1.03 → <b>1</b> · నిర్మల్ 1,08,085 → 0.56 → <b>1</b> · ఆదిలాబాద్ → 0.52 → <b>0</b> · ఆసిఫాబాద్ → 0.42 → <b>0</b>.<br>
జిల్లాలో SC శాతం ఎక్కువ ఉన్న సీటు SC అవుతుంది:<br>• నిర్మల్: ముధోల్–భైంసా {MB_['sc']/MB_['pop']*100:.2f}% > ఖానాపూర్ {KH['sc']/KH['pop']*100:.2f}% > AMR {AMR['sc']/AMR['pop']*100:.2f}% > టౌన్ {S[3]['sc']/S[3]['pop']*100:.2f}% → <b>ముధోల్–భైంసా SC</b>. AMR సీటు SC గీతకు {(MB_['sc']/MB_['pop']-AMR['sc']/AMR['pop'])*100:.1f} పాయింట్లు కింద, మధ్యలో ఖానాపూర్ కూడా ఉంది – సురక్షితం.<br>• మంచిర్యాల: చెన్నూర్ 29.3% > బెల్లంపల్లి 25.7% → <b>చెన్నూర్ SC</b>. ముధోల్–భైంసా, చెన్నూర్ చాలా దూరం – ఆనుకోవు.<br><br>
<b>దశ 3. అసెంబ్లీ ST సీట్లు</b><br>రాష్ట్రంలో 16 ST సీట్లు; ST ఎక్కువగా ఉన్న చోటికి: <b>ఆదిలాబాద్ 2, ఆసిఫాబాద్ 1, నిర్మల్ 0, మంచిర్యాల 0</b>.<br>• ఆదిలాబాద్: ఉట్నూర్ 51.6%, బోథ్ 36.2% → ST (జైనథ్–బేల 33.0% జనరల్).<br>• ఆసిఫాబాద్: ఆసిఫాబాద్ 42.8% → ST. • ఖానాపూర్ జనరల్.
</div><div style="flex:1">
<b>సారంగాపూర్ మొత్తం ఎందుకు పట్టదు? (జనాభా లెక్క)</b><br>
నిర్మల్ జిల్లా సగటు 1,77,354; సీటు పరిమితి 1,59,619 – 1,95,090.<br>
<b>1.</b> పడమటి మండలాలు (భైంసా 89,417, కుబీర్ 47,984, తానూర్ 39,752, ముధోల్ 36,569, లోకేశ్వరం 34,253, కుంటాల 23,388, బాసర 19,354 = 2,90,717) + దిలావర్‌పూర్ 23,908 + నర్సాపూర్ 21,616 = <b>3,36,241</b>. ఇవి టౌన్, ఖానాపూర్ సీట్లను తాకవు; AMR లేదా భైంసా సీటులోనే ఉండాలి.<br>
<b>2.</b> ఆ రెండు సీట్లకు గరిష్ఠం 2 × 1,95,090 = 3,90,180. అంటే AMR సీటులో నిర్మల్ రూరల్ + సారంగాపూర్‌కు మిగిలే చోటు 3,90,180 − 3,36,241 = <b>53,939</b> మాత్రమే. నిర్మల్ రూరల్ 32,034 + సారంగాపూర్ 47,993 = 80,027 – పట్టదు.<br>
<b>3.</b> టౌన్ సీటు: నిర్మల్ 88,433 + NR తూర్పు ముక్క 12,880 + సోన్ 25,901 = 1,27,214. కనీసం 1,59,619 కావాలి → ఇంకా <b>32,405</b> కావాలి. లక్ష్మణచాంద, మామడ ఖానాపూర్‌కు తప్పనిసరి (ఖానాపూర్, కడెం, దస్తురాబాద్, పెంబి 1,14,687 + మామడ 32,303 = 1,46,990, ఇంకా తక్కువే). కాబట్టి ఆ 32,405 సారంగాపూర్ నుంచే రావాలి → AMR సీటుకు సారంగాపూర్ గరిష్ఠం 47,993 − 32,405 = <b>15,588</b>.
<table style="font-size:8.3pt;margin-top:4px"><tr><th>AMR సీటులో</th><th>AMR జనాభా</th><th>టౌన్ జనాభా</th><th>ఫలితం</th></tr>
<tr class=amr><td>NR పడమటి ముక్క + సారంగాపూర్ 8 గ్రామాలు (ఎంచుకున్నది)</td><td class=n>1,90,428 (+7.4%)</td><td class=n>1,60,581 (−9.5%)</td><td>✔ రెండూ పరిమితిలో</td></tr>
<tr><td>NR పడమటి ముక్క + సారంగాపూర్ మొత్తం</td><td class=n>2,23,795 (+26.2%)</td><td class=n>1,27,214 (−28.3%)</td><td style="color:#c00">✘</td></tr>
<tr><td>సారంగాపూర్ మొత్తం, NR లేకుండా</td><td class=n>2,04,641 (+15.4%)</td><td class=n>1,46,368 (−17.5%)</td><td style="color:#c00">✘</td></tr>
<tr><td>NR రెండు ముక్కలూ + సారంగాపూర్ గ్రామాలు</td><td colspan=2>సారంగాపూర్ నుంచి గరిష్ఠం 2,708 మాత్రమే పడుతుంది</td><td>దాదాపు సారంగాపూర్ లేనట్టే</td></tr></table>
<div class=box style="margin-top:5px"><b>AMR సీటుకు సారంగాపూర్ 8 గ్రామాలు</b> (నర్సాపూర్ G పక్కన, ఉత్తర–పడమర వైపు): కౌట్ల (B) 3,942 · పొంకూర్ 2,575 · పోటియా 2,210 · చించోలి (M) 2,002 · జేవ్లీ 1,432 · కంకటి 1,341 · కుప్టి 851 · పెండల్‌ధరి 273 = <b>14,626</b> (SC 1,912, ST 4,908). మిగతా 19 గ్రామాలు (33,367; సారంగాపూర్, జామ్, ఆలూర్, బీర్వెల్లి, చించోలి (B) మొదలైనవి) టౌన్ సీటుకు.<br><span class=sm>గ్రామాల ఎంపిక మా అంచనా (నర్సాపూర్ దగ్గరి గ్రామాలు). గ్రామ సరిహద్దు మ్యాపులు లేవు కాబట్టి మ్యాప్‌లో గీత సుమారుగా గీశాం. 15,588 లోపు ఏ గ్రామాల జాబితా అయినా పనిచేస్తుంది (రెండు భాగాలు ఒకే ముక్కగా ఉండాలి). మీకు తెలిసిన బలహీన/బలమైన గ్రామాలతో మార్చవచ్చు. ఓట్లు మండల సగటుతో లెక్కించాం. కుంటాల–కుబీర్ మధ్య రోడ్డు లేదు (D33-02 లాగే).</span></div>
</div></div></div>''')
H.append(f'''<div class="pg txt" style="padding:5mm 9mm;font-size:8.8pt;line-height:1.33"><h2>D33-03: పార్లమెంట్లు – 6 + 7 ఎలా, ఏది రిజర్వ్</h2>
<div style="display:flex;gap:6mm"><div style="flex:1">
<b>దశ 4. 6 + 7 లెక్క</b><br>179 సీట్లు, 26 పార్లమెంట్లు → 179 = 23 × 7 + 3 × 6. అంటే రాష్ట్రం మొత్తంలో <b>3 పార్లమెంట్లు మాత్రమే 6 సీట్లవి</b>. మా రాష్ట్ర అంచనాలో ఆ మూడు: హైదరాబాద్-3, వరంగల్, గద్వాల–నారాయణపేట.<br>
ఇక్కడ ఒక పార్లమెంట్ 6 అయితే, వేరే ఒక 6-పార్లమెంట్ 7 కావాలి. కాబట్టి:<br>
• ఉమ్మడి ఆదిలాబాద్ 15 సీట్లు = <b>6 (నిర్మల్–ఆదిలాబాద్) + 7 (ఆసిఫాబాద్) + 2 (పెద్దపల్లికి)</b>.<br>
• పెద్దపల్లి = పెద్దపల్లి 4 + మంచిర్యాల 2 (మంచిర్యాల, చెన్నూర్) + భూపాలపల్లి 1 = 7 (ఇంతకు ముందు మంచిర్యాల 1 + భూపాలపల్లి 2).<br>
• భూపాలపల్లి రెండో సీటు వరంగల్‌కు: హనుమకొండ 5 + వరంగల్ 1 + భూపాలపల్లి 1 = 7.<br>
• 6-పార్లమెంట్లు ఇప్పుడు: హైదరాబాద్-3, గద్వాల–నారాయణపేట, <b>నిర్మల్–ఆదిలాబాద్</b>. మొత్తం ఇంకా 179 = 23×7 + 3×6. ✔<br>
పెద్దపల్లి జిల్లాను మంచిర్యాల జిల్లాలో తాకే మండలాలు: మంచిర్యాల, నస్పూర్, జైపూర్, చెన్నూర్, హాజీపూర్ – అందుకే మంచిర్యాల, చెన్నూర్ సీట్లు అటు వెళ్తాయి.<br><br>
<b>దశ 5. ఏ పార్లమెంట్ రిజర్వ్?</b> 26 పార్లమెంట్లలో SC 4 (15.45% × 26 = 4.02), ST 2 (9.08% × 26 = 2.36). ముందు ST శాతం ఎక్కువ ఉన్న 2 ST; మిగతా వాటిలో SC శాతం ఎక్కువ ఉన్న 4 SC.
<table style="font-size:8.6pt;margin-top:3px"><tr><th>#</th><th>ST ర్యాంకు</th><th>ST %</th><th></th></tr>{sttab}</table>
</div><div style="flex:1">
<table style="font-size:8pt"><tr><th>#</th><th>SC ర్యాంకు (ST కాని వాటిలో)</th><th>SC %</th><th></th></tr>{sctab}</table>
<div style="margin-top:4px">• <b>నిర్మల్–ఆదిలాబాద్ (AMR) = జనరల్</b>: SC {AP[1]/AP[0]*100:.1f}% (SC గీత {scl[3][3]/scl[3][2]*100:.1f}% కు {scl[3][3]/scl[3][2]*100-AP[1]/AP[0]*100:.1f} పాయింట్లు కింద), ST {AP[2]/AP[0]*100:.1f}% (ST గీత {stl[1][4]/stl[1][2]*100:.1f}% కు చాలా కింద). జనాభా {f(AP[0])}, BJP 2023 {AV[0]:+.1f}, 2024 {AV[1]:+.1f}.<br>
• <b>ఆసిఫాబాద్ = జనరల్</b>: ST {OP[2]/OP[0]*100:.1f}% (3వ స్థానం, మహబూబాబాద్ 28.1% కంటే తక్కువ), SC {OP[1]/OP[0]*100:.1f}%. BJP 2024 {OV[1]:+.1f}.<br>
• పెద్దపల్లి SC {PED[1]/PED[0]*100:.1f}% → SC. వరంగల్ (7 సీట్లు అయ్యాక) {WAR[1]/WAR[0]*100:.1f}% → SC; భువనగిరి 19.02% బయటకు.</div>
<b style="display:block;margin-top:5px">AMR పార్లమెంట్ కూర్పు – అన్ని సాధ్యమైనవి (నిర్మల్ 4 సీట్లు + పక్క సీట్లు)</b>
<table style="font-size:7.3pt"><tr><th>AMR పార్లమెంట్</th><th>సీట్లు</th><th>SC%</th><th>ST%</th><th>ఫలితం</th><th>BJP 23/24</th><th>రెండో పార్లమెంట్</th></tr>{opt}</table>
<div class=sm>అన్నింటిలోనూ AMR పార్లమెంట్ జనరల్ వస్తుంది, కానీ మంచిర్యాల సీట్లు (బెల్లంపల్లి, లక్సెట్టిపేట) కలిపితే SC 16–19%కు పెరిగి BJP ఆధిక్యం తగ్గుతుంది, రెండో పార్లమెంట్ ST అవుతుంది. నిర్మల్ 4 + ఆదిలాబాద్ + బోథ్ కూర్పులో BJP ఆధిక్యం ఎక్కువ, SC/ST రెండూ సురక్షిత దూరం, రెండో పార్లమెంట్ కూడా జనరల్ – అందుకే అది ఎంచుకున్నాం.</div>
</div></div></div>''')
open('/tmp/d33c.html','w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>'+''.join(H)+'</body></html>')
print('ok', [x[0] for x in scl[:5]], STP)
