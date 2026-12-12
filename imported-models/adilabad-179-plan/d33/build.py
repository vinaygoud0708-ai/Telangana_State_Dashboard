from seats import *
import base64
sys.path.insert(0,'/tmp/w/all'); from maps import NM
S=seatsD(); R=reserve(S)
f=lambda n:f'{n:,.0f}'
img=lambda fn:'data:image/jpeg;base64,'+base64.b64encode(open(fn,'rb').read()).decode()
CSS=open('/tmp/w/all/build04.py').read().split("CSS='''")[1].split("'''")[0]
TN=['నిర్మల్ రూరల్–నర్సాపూర్ (AMR సీటు)','ముధోల్','ఖానాపూర్','నిర్మల్ టౌన్','ఆదిలాబాద్','జైనథ్–బేల','బోథ్','ఉట్నూర్','ఆసిఫాబాద్','కాగజ్‌నగర్','సిర్పూర్','లక్సెట్టిపేట','బెల్లంపల్లి','మంచిర్యాల','చెన్నూర్']
DT={'Nirmal':'నిర్మల్','Adilabad':'ఆదిలాబాద్','Kumurambheem Asifabad':'ఆసిఫాబాద్','Mancherial':'మంచిర్యాల'}
PCT={1:'ఆదిలాబాద్ పార్లమెంట్',2:'నిర్మల్ పార్లమెంట్',3:'పెద్దపల్లి పార్లమెంట్'}
MN=dict(NM); MN.update({'Nirmal':'Nirmal Town','Nirmal Rural W':'Nirmal Rural (పడమటి ముక్క, 14 గ్రామాలు)','Nirmal Rural E':'Nirmal Rural (తూర్పు ముక్క)','Bhoraj + Jainad + Sathnala':'Jainad (+Bhoraj, Sathnala)','Boath + Sonala':'Boath (+Sonala)','Kaddampeddur':'Kaddam'})
def pct(a,b): return f"{f(a)}<div class=sm>{a/b*100:.1f}%</div>"
rows=''; last=None
for k,s in enumerate(S):
    if s['dist']!=last:
        d=s['dist']; rows+=f"<tr class=dt><td colspan=9>{DT[d]} జిల్లా – {NSEAT[d]} సీట్లు · జిల్లా సగటు {f(DPOP[d]/NSEAT[d])}</td></tr>"; last=d
    da=DPOP[s['dist']]/NSEAT[s['dist']]; p=s['pop']
    rows+=f"<tr class={'amr' if k==0 else ''}><td><b>{k+1}. {TN[k]}</b><div class=ms>{', '.join(MN.get(m,m) for m in s['mandals'])}</div><div class=sm>{PCT[s['pc']]}</div></td><td class=n>{f(p)}<div class=sm>జిల్లా సగటుతో {(p/da-1)*100:+.1f}%<br>రాష్ట్ర సగటుతో {(p/AVG-1)*100:+.1f}%</div></td><td class=n>{pct(s['sc'],p)}</td><td class=n>{pct(s['st'],p)}</td><td class=n>{pct(p-s['sc']-s['st'],p)}</td><td class=n>{pct(s['mus'],p)}</td><td class=n>{s['v'][0]:+.1f}</td><td class=n>{s['v'][1]:+.1f}</td><td class=c>{R.get(k,'జనరల్')}</td></tr>"
pcrow=''
for pc in (1,2,3):
    ks=[k for k,s in enumerate(S) if s['pc']==pc]; p=sum(S[k]['pop'] for k in ks); sc=sum(S[k]['sc'] for k in ks); st=sum(S[k]['st'] for k in ks)
    pcrow+=f"<tr><td>{PCT[pc]}</td><td>{', '.join(str(k+1) for k in ks)}{' (+ పెద్దపల్లి 4, భూపాలపల్లి 2)' if pc==3 else ''}</td><td class=n>{f(p)}</td><td class=n>{sc/p*100:.1f}%</td><td class=n>{st/p*100:.1f}%</td></tr>"
AMR=S[0]
H=[]
H.append(f'''<div class="pg txt"><h1>D33-01 · ఉమ్మడి ఆదిలాబాద్ – 179 సీట్లు, 33 కొత్త జిల్లాల ఆధారంగా కూర్పు</h1>
<div class=sub>ప్రాథమిక అధ్యయనం · 7 డిసెంబర్ 2026 · ఆధారం: జనాభా లెక్కలు 2011, ఫారం 20 (2023 అసెంబ్లీ, 2024 లోక్‌సభ)</div>
<div class=box><b>నియమాలు:</b> (1) ఏ అసెంబ్లీ సీటూ ఇప్పటి జిల్లా సరిహద్దు దాటదు. (2) ప్రతి సీటు జనాభా ఆ జిల్లా సగటుకు ±10% లోపు (2007 ఆంధ్రప్రదేశ్ డీలిమిటేషన్ ముసాయిదాలో వాడిన పద్ధతి). (3) మండలాలు మొత్తంగా; ఒకే మినహాయింపు: నిర్మల్ రూరల్ మండలం రెండు ముక్కలు (పడమటి ముక్క AMR సీటులో, తూర్పు ముక్క టౌన్ సీటులో). (4) AMR సీటులో నిర్మల్ రూరల్, దిలావర్‌పూర్, నర్సాపూర్ (G) ఉండాలి; SC కాకూడదు. (5) SC సీట్లు ఆనుకోకూడదు. (6) బాసర ముధోల్‌తోనే. (7) సహజ సరిహద్దులు, రోడ్డు కలయిక.</div>
<b>దశ 1. ఏ జిల్లాకు ఎన్ని సీట్లు?</b> రాష్ట్ర సగటు = 3,50,03,674 ÷ 179 = 1,95,551.
<table style="font-size:9.6pt;margin:3px 0"><tr><th>జిల్లా</th><th>జనాభా</th><th>÷ 1,95,551</th><th>సీట్లు</th><th>జిల్లా సగటు</th><th>రాష్ట్ర సగటుతో తేడా</th></tr>
{''.join(f"<tr><td>{DT[d]}</td><td class=n>{f(DPOP[d])}</td><td class=n>{DPOP[d]/AVG:.2f}</td><td class=c>{NSEAT[d]}</td><td class=n>{f(DPOP[d]/NSEAT[d])}</td><td class=n>{(DPOP[d]/NSEAT[d]/AVG-1)*100:+.1f}%</td></tr>" for d in ['Adilabad','Kumurambheem Asifabad','Mancherial','Nirmal'])}
<tr class=dt><td>మొత్తం</td><td class=n>27,41,239</td><td class=n>14.02</td><td class=c>15</td><td></td><td></td></tr></table>
<span style="font-size:10pt">రాష్ట్ర 179 సీట్లను 33 జిల్లాలకు పంచినప్పుడు (మా రాష్ట్రవ్యాప్త అంచనా, సమాన నిష్పత్తి పద్ధతి) ఈ 4 జిల్లాలకు 4+3+4+4 = <b>15 సీట్లు</b>. ఉమ్మడి జిల్లాగా అయితే 14 (14.02). జిల్లాల వారీగా పెంచడం వల్ల 1 సీటు ఎక్కువ. ఆసిఫాబాద్ 3 సీట్లకు సగటు 1,71,937 (రాష్ట్ర సగటుకు −12.1%) – జనాభా తక్కువ అయినా 2 సీట్లు అయితే +32% అవుతుంది, అందుకే 3.</span>
<div class=box style="margin-top:6px"><b>ఫలితం క్లుప్తంగా:</b> AMR సీటు = నిర్మల్ రూరల్ (పడమటి ముక్క), దిలావర్‌పూర్, నర్సాపూర్ (G), కుంటాల, భైంసా. జనాభా {f(AMR['pop'])}, SC {AMR['sc']/AMR['pop']*100:.1f}% → <b>SC కాదు</b>. BJP ఆధిక్యం 2023 {AMR['v'][0]:+.1f}, 2024 {AMR['v'][1]:+.1f}. నిర్మల్ జిల్లా SC సీటు ముధోల్‌కు వెళ్తుంది (SC 18.1%). <b>ఆదిలాబాద్ పార్లమెంట్ ST</b>, నిర్మల్ పార్లమెంట్ జనరల్ అయ్యే అవకాశం (SC 18.8%, చాలా స్వల్ప తేడా).</div></div>''')
H.append(f'''<div class="pg map"><img src="{img('pc.jpg')}"><div class=t style="left:6mm;right:auto;bottom:5mm;max-width:110mm">D33-01 · పార్లమెంట్, అసెంబ్లీ కూర్పు<span>పసుపు అంచు = ఆదిలాబాద్ పార్లమెంట్ (ఆదిలాబాద్ 4 + ఆసిఫాబాద్ 3) · ఆకుపచ్చ = నిర్మల్ పార్లమెంట్ (నిర్మల్ 4 + మంచిర్యాల 3) · ఊదా = చెన్నూర్ సీటు పెద్దపల్లి పార్లమెంట్‌లోకి. బూడిద చుక్కల గీత = జిల్లా సరిహద్దు.</span></div></div>''')
H.append(f'''<div class="pg map"><img src="{img('ac.jpg')}"><div class=t>D33-01 · AMR అసెంబ్లీ సీటు<span>నిర్మల్ రూరల్ (పడమటి ముక్క), దిలావర్‌పూర్, నర్సాపూర్ (G), కుంటాల, భైంసా · {f(AMR['pop'])} · SC {AMR['sc']/AMR['pop']*100:.1f}% · ముస్లిం {AMR['mus']/AMR['pop']*100:.1f}%</span></div></div>''')
H.append(f'''<div class="pg txt" style="padding:5mm 8mm"><h2>D33-01: 15 అసెంబ్లీ సీట్లు – SC, ST, OBC+OC, ముస్లిం, BJP ఆధిక్యం</h2>
<table style="font-size:7.9pt"><tr><th style="width:33%">సీటు / మండలాలు / పార్లమెంట్</th><th>జనాభా</th><th>SC</th><th>ST</th><th>OBC+OC</th><th>ముస్లిం</th><th>BJP 2023</th><th>BJP 2024</th><th>రిజర్వేషన్</th></tr>{rows}</table>
<div class=sm>OBC + OC = జనాభా − SC − ST (ముస్లింలు ఇందులోనే). BJP ఆధిక్యం = BJP % − ముందున్న ఇతర పార్టీ %. నిర్మల్ జిల్లా మండలాల వారీ ఫారం 20; మిగతా జిల్లాలు ఇప్పటి అసెంబ్లీ ఫలితం ఆ మండలానికి వర్తింపజేశాం (అంచనా).</div></div>''')
H.append(f'''<div class="pg txt" style="padding:6mm 10mm;font-size:9.6pt;line-height:1.45"><h2>D33-01: రిజర్వేషన్లు ఎలా వచ్చాయి</h2>
<div style="display:flex;gap:6mm"><div style="flex:1">
<b>దశ 2. అసెంబ్లీ SC సీట్లు (జిల్లా వారీ కోటా)</b><br>రాష్ట్రంలో SC 54,08,800 (15.45%) → 179 × 15.45% = 27.66 → <b>28 SC సీట్లు</b>. ఒక్కో SC సీటుకు 54,08,800 ÷ 28 = 1,93,171 SC జనాభా. జిల్లా SC ÷ 1,93,171:<br>
• మంచిర్యాల 1,98,198 → 1.03 → <b>1</b> · నిర్మల్ 1,08,085 → 0.56 → <b>1</b> (మిగులు 0.56 రాష్ట్ర కట్ఆఫ్ 0.53 కంటే ఎక్కువ) · ఆదిలాబాద్ 1,00,717 → 0.52 → <b>0</b> (కట్ఆఫ్ కంటే కొంచెం తక్కువ) · ఆసిఫాబాద్ 81,596 → 0.42 → <b>0</b>.<br>
జిల్లాలో SC శాతం ఎక్కువ ఉన్న సీటు SC:<br>• నిర్మల్: ముధోల్ 18.1% > ఖానాపూర్ 16.6% > AMR 14.8% > టౌన్ 11.3% → <b>ముధోల్ SC</b> (తేడా 1.5 పాయింట్).<br>• మంచిర్యాల: చెన్నూర్ 29.3% > బెల్లంపల్లి 25.7% → <b>చెన్నూర్ SC</b>. రెండూ దూరంగా ఉన్నాయి, ఆనుకోవు.<br><br>
<b>దశ 3. అసెంబ్లీ ST సీట్లు</b><br>రాష్ట్ర ST 31,77,940 (9.08%) → 16 ST సీట్లు, ఒక్కోదానికి 1,98,621. జిల్లా కోటా: ఆదిలాబాద్ 1.14, ఆసిఫాబాద్ 0.67, నిర్మల్ 0.41, మంచిర్యాల 0.28. 2008 కమిషన్ లాగే ST సీట్లు ST ఎక్కువగా కేంద్రీకృతమైన చోటికి (మా రాష్ట్ర అంచనా): <b>ఆదిలాబాద్ 2, ఆసిఫాబాద్ 1, నిర్మల్ 0, మంచిర్యాల 0</b>.<br>• ఆదిలాబాద్: ఉట్నూర్ 51.6%, బోథ్ 36.2% → ST (జైనథ్–బేల 33.0% జనరల్).<br>• ఆసిఫాబాద్: ఆసిఫాబాద్ 42.8% → ST.<br>• నిర్మల్‌కు ST లేదు కాబట్టి <b>ఖానాపూర్ జనరల్</b> అవుతుంది.
</div><div style="flex:1">
<b>దశ 4. పార్లమెంట్లు</b> (26 పార్లమెంట్లు: SC 4, ST 2)
<table style="font-size:9pt;margin:3px 0"><tr><th>పార్లమెంట్</th><th>సీట్లు</th><th>జనాభా</th><th>SC</th><th>ST</th></tr>{pcrow}</table>
• <b>ఆదిలాబాద్ పార్లమెంట్ = ST</b>: ST 29.2%. రాష్ట్రంలో భద్రాచలం–కొత్తగూడెం (35.1%) తర్వాత రెండో స్థానం; మహబూబాబాద్ (28.1%) కంటే ఎక్కువ. జిల్లాలు దాటకూడదు అంటే ఆదిలాబాద్ 4 + ఆసిఫాబాద్ 3 కలవక తప్పదు.<br>
• <b>నిర్మల్ పార్లమెంట్ = జనరల్ అయ్యే అవకాశం</b>: SC 18.8%. SC పోటీ: పెద్దపల్లి 21.0, ఖమ్మం 19.9, నాగర్‌కర్నూల్ 19.2, వరంగల్ 19.05, భువనగిరి 19.02. నిర్మల్ ఆరో స్థానం, 4 SC సీట్లలో రాదు. కానీ తేడా 0.2 పాయింట్ మాత్రమే. ఎక్కువ SC ఉన్న చెన్నూర్ సీటు పెద్దపల్లికి వెళ్లడం వల్ల నిర్మల్ పార్లమెంట్ SC తగ్గింది. చెన్నూర్ బదులు బెల్లంపల్లి వెళ్తే నిర్మల్ SC 19.5%, మంచిర్యాల సీటు వెళ్తే 20.2% అవుతుంది – అప్పుడు నిర్మల్ పార్లమెంట్ SC అవుతుంది.<br>
• <b>పెద్దపల్లి = SC</b> (21.0%).<br><br>
<b>AMR సీటుకు ఇతర దారులు (నిర్మల్ 4 సీట్లు, అన్ని సాధ్యమైన కూర్పులు చూశాం):</b>
<table style="font-size:8.6pt;margin-top:3px"><tr><th>AMR సీటు</th><th>SC%</th><th>BJP 23/24</th><th>ఫలితం</th></tr>
<tr class=amr><td>NR-W, దిలావర్‌పూర్, నర్సాపూర్, కుంటాల, భైంసా (<b>ఎంచుకున్నది</b>)</td><td>14.8</td><td>+14.6 / +17.5</td><td>SC కాదు; ముధోల్ SC (1.5 పా.); అన్నీ మంచి రోడ్లు</td></tr>
<tr><td>NR-W, దిలావర్‌పూర్, నర్సాపూర్, కుంటాల, కుబీర్, తానూర్</td><td>15.9</td><td>+17.7 / +28.9</td><td>SC కాదు, ఓట్లు బలం; కానీ కుంటాల–కుబీర్ రోడ్డు లేదు; భైంసా–ముధోల్ SC (ఖానాపూర్‌తో 0.4 పా. తేడా)</td></tr>
<tr><td>NR-W, దిలావర్‌పూర్, నర్సాపూర్, లోకేశ్వరం, భైంసా</td><td>16.4</td><td>+15.3 / +17.9</td><td>SC కాదు; ఖానాపూర్ SC 16.6 vs ముధోల్ 16.5 – 0.1 పా. మాత్రమే</td></tr>
<tr><td>లోకేశ్వరం / ముధోల్ / బాసర కలిపినవి</td><td>16.9–18.4</td><td>+18 – +20 / +26 – +30</td><td><b style="color:#c00">AMR సీటే SC</b> – వద్దు</td></tr></table>
<div class=sm>గమనిక: ఏ కూర్పులోనూ సారంగాపూర్ AMR సీటులోకి రాదు – అది లేకపోతే టౌన్ సీటు జనాభా సరిపోదు.</div>
</div></div></div>''')
DTN={'Adilabad':'ఆదిలాబాద్ జిల్లా','Nirmal':'నిర్మల్ జిల్లా','Kumurambheem Asifabad':'కుమురం భీం ఆసిఫాబాద్ జిల్లా','Mancherial':'మంచిర్యాల జిల్లా'}
def row(nm,p,sc,st,mu,cls=''):
    o=p-sc-st; return f"<tr class='{cls}'><td>{nm}</td><td class=n>{f(p)}</td><td class=n>{f(sc)}</td><td class=n>{sc/p*100:.1f}%</td><td class=n>{f(st)}</td><td class=n>{st/p*100:.1f}%</td><td class=n>{f(o)}</td><td class=n>{o/p*100:.1f}%</td><td class=n>{f(mu)}</td><td class=n>{mu/p*100:.1f}%</td></tr>"
ar=[]
for d in ['Adilabad','Nirmal','Kumurambheem Asifabad','Mancherial']:
    ms=sorted([l for l in L if DIST[l]==d],key=lambda m:MN.get(m,m))
    ar.append(row(f"{DTN[d]}",sum(POP[m] for m in ms),sum(SC[m] for m in ms),sum(ST[m] for m in ms),sum(MUS[m] for m in ms),'dt'))
    for m in ms: ar.append(row(MN.get(m,m),POP[m],SC[m],ST[m],MUS[m]))
tot=row('ఉమ్మడి ఆదిలాబాద్ మొత్తం',sum(POP.values()),sum(SC.values()),sum(ST.values()),sum(MUS.values()),'dt')
hdr="<tr><th>మండలం</th><th>జనాభా</th><th>SC</th><th>SC %</th><th>ST</th><th>ST %</th><th>OBC+OC</th><th>OBC+OC %</th><th>ముస్లిం</th><th>ముస్లిం %</th></tr>"
H.append(f'''<div class="pg txt" style="padding:6mm 9mm"><h2>మండలాల జాబితా – SC, ST, OBC+OC, ముస్లిం (2011)</h2><table class=ml style="font-size:8.2pt">{hdr}{''.join(ar[:39])}</table></div>''')
H.append(f'''<div class="pg txt" style="padding:6mm 9mm"><h2>మండలాల జాబితా (కొనసాగింపు)</h2><table class=ml style="font-size:8.2pt">{hdr}{''.join(ar[39:])}{tot}</table></div>''')
open('/tmp/d33.html','w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>'+''.join(H)+'</body></html>')
