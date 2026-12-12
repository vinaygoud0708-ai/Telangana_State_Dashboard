import json, sys, openpyxl
D=json.load(open(sys.argv[1])); out=D['out']; rate=D['rate']; MT=D['MT']; mrate=D['mrate']; NS=D['NS']
V1=sys.argv[2]
ws=openpyxl.load_workbook(V1,read_only=True)['Sheet1']; it=ws.iter_rows(values_only=True); h=next(it)
R=[dict(zip(h,r)) for r in it if r[0] is not None and r[3]=='Nirmal']
def inr(n):
    n=int(round(n)); s=str(abs(n))
    if len(s)>3:
        a,b=s[:-3],s[-3:]; p=[]
        while len(a)>2: p.insert(0,a[-2:]); a=a[:-2]
        if a: p.insert(0,a)
        s=','.join(p)+','+b
    return ('-' if n<0 else '')+s
TE={'Basar':'బాసర','Bhainsa':'భైంసా','Mudhole':'ముధోల్','Tanoor':'తానూర్','Kubeer (9 villages)':'కుభీర్ – 9 గ్రామాలు','Kubeer (rest)':'కుభీర్ – మిగతా 29 గ్రామాలు',
'Dasturabad':'దస్తురాబాద్','Kaddam Peddur':'కడెం','Khanapur':'ఖానాపూర్','Laxmanchanda':'లక్ష్మణచాంద','Mamada (11 villages)':'మామడ – 11 గ్రామాలు','Mamada (rest)':'మామడ – మిగతా 22 గ్రామాలు','Pembi':'పెంబి',
'Dilawarpur':'దిలావర్‌పూర్','Kuntala':'కుంటాల','Lokeswaram':'లోకేశ్వరం','Narsapur G':'నర్సాపూర్ (జి)','Sarangapur':'సారంగాపూర్',
'Nirmal Rural':'నిర్మల్ రూరల్','Nirmal U':'నిర్మల్ పట్టణం','Soan':'సోన్'}
# Nirmal town census Muslim (35.76%) - redistribute within Nirmal tahsil for display; seat total unchanged
TOWNM=31624; nirm_rest_rate=(MT['Nirmal'][1]-TOWNM)/(NS['Nirmal']-(88433-6282-1315))
def mus_disp(part,u):
    if part=='Nirmal U': return TOWNM
    return sum(n*(nirm_rest_rate if t=='Nirmal' else mrate[t]) for t,n in u['ns'].items())
NAME={'AMR':'1. AMR సీటు (దిలావర్‌పూర్–సారంగాపూర్)','BHA':'2. భైంసా–ముధోల్ సీటు','TWN':'3. నిర్మల్ టౌన్ సీటు','KHN':'4. ఖానాపూర్ సీటు'}
ORDER=['AMR','BHA','TWN','KHN']
TOT=sum(u['pop'] for d in out.values() for u in d.values()); AV=TOT/4
def tot(s):
    d=out[s]; P=sum(u['pop'] for u in d.values()); S=sum(u['sc'] for u in d.values()); T=sum(u['st'] for u in d.values()); M=sum(u['mus'] for u in d.values()); E=sum(u['mus_est_part'] for u in d.values())
    return dict(P=P,S=S,T=T,M=M,E=E,HH=sum(u['hh'] for u in d.values()),V=sum(u['vill'] for u in d.values()),UR=sum(u['urb'] for u in d.values()))
TT={s:tot(s) for s in ORDER}
OLD={'AMR':(193126,16.35),'BHA':(191108,16.35),'TWN':(162463,10.4),'KHN':(162721,17.40)}
RES={'KHN':'SC','AMR':'జనరల్','BHA':'జనరల్','TWN':'జనరల్'}
summ=''
for s in ORDER:
    t=TT[s]; P=t['P']
    summ+=f"<tr><td class=l><b>{NAME[s][3:]}</b></td><td><b>{inr(P)}</b><br><span class=g>{(P/AV-1)*100:+.1f}%</span></td><td>{inr(t['S'])}<br><b>{t['S']/P*100:.2f}%</b></td><td>{inr(t['T'])}<br><b>{t['T']/P*100:.2f}%</b></td><td>{inr(t['M'])}<br><b>{t['M']/P*100:.1f}%</b></td><td>{inr(P-t['S']-t['T']-t['M'])}<br><b>{100-(t['S']+t['T']+t['M'])/P*100:.1f}%</b></td><td><b>{RES[s]}</b></td></tr>"
S_=sum(TT[s]['S'] for s in ORDER); T_=sum(TT[s]['T'] for s in ORDER); M_=sum(TT[s]['M'] for s in ORDER)
summ+=f"<tr class=tot><td class=l>జిల్లా మొత్తం</td><td>{inr(TOT)}</td><td>{inr(S_)}<br>{S_/TOT*100:.2f}%</td><td>{inr(T_)}<br>{T_/TOT*100:.2f}%</td><td>{inr(M_)}<br>{M_/TOT*100:.1f}%</td><td>{inr(TOT-S_-T_-M_)}<br>{100-(S_+T_+M_)/TOT*100:.1f}%</td><td></td></tr>"
seatpages=''
for s in ORDER:
    t=TT[s]; P=t['P']; rows=''
    for part,u in sorted(out[s].items(),key=lambda x:-x[1]['pop']):
        m=mus_disp(part,u); p=u['pop']
        rows+=f"<tr><td class=l>{TE[part]}</td><td>{inr(u['vill'])}</td><td>{inr(p)}</td><td>{inr(u['sc'])}</td><td>{u['sc']/p*100:.1f}</td><td>{inr(u['st'])}</td><td>{u['st']/p*100:.1f}</td><td>{inr(m)}</td><td>{m/p*100:.1f}</td></tr>"
    rows+=f"<tr class=tot><td class=l>సీటు మొత్తం</td><td>{t['V']}</td><td>{inr(P)}</td><td>{inr(t['S'])}</td><td>{t['S']/P*100:.2f}</td><td>{inr(t['T'])}</td><td>{t['T']/P*100:.2f}</td><td>{inr(t['M'])}</td><td>{t['M']/P*100:.1f}</td></tr>"
    ex=t['M']-t['E']
    seatpages+=f"""<h2>{NAME[s]} — {RES[s]}</h2>
<p>జనాభా <b>{inr(P)}</b> · జిల్లా సగటు {inr(AV)} కంటే <b>{(P/AV-1)*100:+.2f}%</b> ({'ఎక్కువ' if P>AV else 'తక్కువ'} {inr(abs(P-AV))}) · ఇళ్ళు {inr(t['HH'])} · పట్టణ జనాభా {inr(t['UR'])}</p>
<table><tr><th class=l>మండలం / భాగం</th><th>గ్రామాలు</th><th>జనాభా</th><th>SC</th><th>SC%</th><th>ST</th><th>ST%</th><th>ముస్లిం</th><th>ము%</th></tr>{rows}</table>
<p class=sm>ముస్లిం: ఈ సీటులో {inr(ex)} మంది లెక్క పూర్తి తహసీల్ అంకెల నుండి (ఖచ్చితం); {inr(t['E'])} మంది మాత్రమే విడిపోయిన తహసీల్ భాగాల శాతం నుండి అంచనా.</p>"""
# village tables
def vt(m,names,rt,keep=False):
    rr=[r for r in R if r['new_mandal']==m and ((r['village_name_2011'].strip() in names)!=keep)]
    P=S=T=0; t=''
    for r in sorted(rr,key=lambda r:-r['TOT_P']):
        p,sc,st=r['TOT_P'],r['P_SC'],r['P_ST']; mu=(p-sc-st)*rt; P+=p;S+=sc;T+=st
        f=lambda x:(x/p*100 if p else 0)
        t+=f"<tr><td class=l>{r['village_name_2011']}</td><td>{inr(p)}</td><td>{inr(sc)}</td><td>{f(sc):.1f}</td><td>{inr(st)}</td><td>{f(st):.1f}</td><td>{inr(mu)}</td><td>{inr(p-sc-st-mu)}</td><td>{(100-f(sc)-f(st)-f(mu)) if p else 0:.1f}</td></tr>"
    mu=(P-S-T)*rt
    return f"<table><tr><th class=l>గ్రామం</th><th>జనాభా</th><th>SC</th><th>SC%</th><th>ST</th><th>ST%</th><th>ముస్లిం*</th><th>మిగతా OBC+OC</th><th>మిగతా %</th></tr>{t}<tr class=tot><td class=l>మొత్తం ({len(rr)})</td><td>{inr(P)}</td><td>{inr(S)}</td><td>{S/P*100:.1f}</td><td>{inr(T)}</td><td>{T/P*100:.1f}</td><td>{inr(mu)}</td><td>{inr(P-S-T-mu)}</td><td>{100-(S+T+mu)/P*100:.1f}</td></tr></table>"
KUB9=['Antharni','Bakot','Chondi','Khasra','Kupti','Malegaon','Pangra','Rajura','Sowna']
MAM11=['Ananthpet','Bandal Khanapur','Dimmadurthy','Kamal Kote','Koratikal','Kotha Lingampalle (R.C)','Kotha Timbareni (R.C)','Naldurthi','Ponkal','Potharam','Venkatapur']
sc_rank=sorted(ORDER,key=lambda s:-TT[s]['S']/TT[s]['P'])
rk=''.join(f"<tr><td>{i+1}</td><td class=l>{NAME[s][3:]}</td><td>{TT[s]['S']/TT[s]['P']*100:.3f}%</td><td>{TT[s]['T']/TT[s]['P']*100:.2f}%</td></tr>" for i,s in enumerate(sc_rank))
mt=''.join(f"<tr><td class=l>{k}</td><td>{inr(v[0])}</td><td>{inr(v[1])}</td><td>{v[1]/v[0]*100:.2f}</td><td>{'అవును' if k in D['split'] else 'లేదు – ఒకే సీటులో'}</td></tr>" for k,v in sorted(MT.items(),key=lambda x:-x[1][0]))
CSS="""@font-face{font-family:L;src:url(file:///root/.fonts/noto-sans-telugu-latin-400-normal.woff2);font-weight:400}
@font-face{font-family:L;src:url(file:///root/.fonts/noto-sans-telugu-latin-700-normal.woff2);font-weight:700}
@font-face{font-family:T;src:url(file:///root/.fonts/noto-sans-telugu-telugu-400-normal.woff2);font-weight:400}
@font-face{font-family:T;src:url(file:///root/.fonts/noto-sans-telugu-telugu-700-normal.woff2);font-weight:700}
body{font-family:L,T,sans-serif;font-size:10.5pt;line-height:1.5;margin:0;color:#111}
.pg{padding:10mm 11mm;page-break-after:always}
h1{font-size:16pt;margin:0 0 2px;color:#123a7a}h2{font-size:12.5pt;margin:14px 0 4px;color:#123a7a;border-bottom:2px solid #123a7a}
table{border-collapse:collapse;width:100%;margin:4px 0}th,td{border:1px solid #bbb;padding:3px 5px;text-align:right;font-size:9.6pt}th{background:#e6ecf7}
.l{text-align:left}.tot td{font-weight:bold;background:#f1f4fa}.sm{font-size:8.8pt;color:#444}.g{color:#555;font-size:8.6pt}
.box{border:1px solid #c9a227;background:#fff8e0;padding:6px 9px;margin:6px 0;border-radius:4px}
@page land{size:A4 landscape;margin:0}.land{page:land;padding:6mm 10mm}
.ok{border:1px solid #4a9a4a;background:#eef8ee;padding:6px 9px;margin:6px 0;border-radius:4px}"""
k=TT['KHN']; tw=TT['TWN']
COMMSEC='''<div class=pg><h1>ఇలాంటి సందర్భంలో ఇతర డీలిమిటేషన్ కమిషన్లు ఏం చేశాయి</h1>
<p>ప్రశ్న: ఒక జిల్లాకు వచ్చిన సీట్ల సగటు రాష్ట్ర సగటు కంటే చాలా తక్కువగా ఉంటే (నిర్మల్: −9.3%), కమిషన్ ±10% ను రాష్ట్ర సగటుతో చూస్తుందా, జిల్లా సగటుతోనా?</p>
<table><tr><th class=l style="width:22%">కమిషన్</th><th class=l>ఏం చేసింది</th><th class=l style="width:30%">ఆధారం (రిఫరెన్స్)</th></tr>
<tr><td class=l><b>1. డీలిమిటేషన్ కమిషన్ 2002 (దేశమంతా, 2008 లో అమలు)</b></td><td class=l>ముందు జిల్లా జనాభా ÷ రాష్ట్ర సగటు = ఆ జిల్లాకు ఎన్ని సీట్లు (½ పైన భిన్నం = 1 సీటు, ½ కింద వదిలేయాలి). తర్వాత <b>జిల్లా లోపల</b> సీట్లు గీసేటప్పుడు ప్రతి సీటు "రాష్ట్ర/జిల్లా సగటు" కి ±10% లోపల ఉండాలి. సీటు జిల్లా దాటకూడదు (వీలైనంత వరకు). కాబట్టి జిల్లా సగటే ఆచరణలో ప్రమాణం.</td><td class=l>ECI, "Guidelines and Methodology for Delimitation", లేఖ నం. 282/DEL/2004, 5 జూలై 2004 — పేరాలు III(iv), V(ii), V(iv). eci.gov.in → delimitation → Procedure (English)</td></tr>
<tr><td class=l><b>2. ఉమ్మడి ఆంధ్రప్రదేశ్ ముసాయిదా 2007</b></td><td class=l>ముసాయిదా పత్రాల్లో ప్రతి జిల్లాకు "Accepted Range (− or + 10%)" ను <b>ఆ జిల్లా సగటు</b> ఆధారంగానే చూపించారు (రాష్ట్ర సగటు కాదు). తుది ఉత్తర్వు 19 ఫిబ్రవరి 2008 నుండి అమలు.</td><td class=l>ECI ముసాయిదా ఉత్తర్వు నం. 37 / నోటిఫికేషన్ 282/AP/2007, 22 జనవరి 2007; అసోసియేట్ సభ్యుల అసమ్మతి పత్రాల పట్టికలు (ఉదా: ప్రకాశం జిల్లా పట్టిక)</td></tr>
<tr><td class=l><b>3. అస్సాం 2023 (ఎన్నికల సంఘం)</b></td><td class=l>జిల్లాలను జనసాంద్రత ఆధారంగా 3 గుంపులుగా విభజించి ఒక్కో గుంపుకు వేరే సగటు పెట్టారు (A 1,90,397 / B 2,11,552 / C 2,32,707). సీట్లు జిల్లా లోపలే. తుది సీట్లు జిల్లా సగటుతో పోలిస్తే 27/126 సీట్లు ±10% దాటాయి (బజాలి −25.6%, దల్‌గావ్ +22.6%); రాష్ట్ర సగటుతో పోలిస్తే −50% నుండి +45% వరకు. అయినా సుప్రీంకోర్టు స్టే ఇవ్వలేదు (24 జూలై 2023).</td><td class=l>ECI, Assam Delimitation Final Order, 11 ఆగస్టు 2023; Working Paper 1 & 5; PIB పత్రికా ప్రకటన 1933736. (శాతాలు: మా లెక్క, Paper 5 అంకెల నుండి)</td></tr>
<tr><td class=l><b>4. జమ్మూ-కాశ్మీర్ 2022</b></td><td class=l>భూభాగం ఆధారంగా 3 రకాల సగటులు (కొండ ప్రాంతం −10%, మైదానం +10%). నియమం ±20% "UT మరియు జిల్లా సగటు". కానీ 90 లో 20 సీట్లు ±20% దాటాయి (గురేజ్ −71%, బందిపోరా +37%, కథువా +35%). కష్టమైన భూభాగం, రవాణా కారణంగా అంగీకరించారు. రిమోట్‌నెస్ కోసం 4 అదనపు సీట్లు కూడా ఇచ్చారు.</td><td class=l>J&amp;K Delimitation Commission (జస్టిస్ రంజనా దేశాయ్), ముసాయిదా ఉత్తర్వు నం.1, 14 మార్చి 2022; తుది ఉత్తర్వు 5 మే 2022 ("Delimited Landscape of UT of J&amp;K"). (శాతాలు: మా లెక్క)</td></tr></table>
<div class=box><b>నిర్మల్‌కు అర్థం:</b><br>• అన్ని కమిషన్లూ ముందు జిల్లాకు సీట్ల సంఖ్య నిర్ణయించి, తర్వాత <b>జిల్లా సగటుతో</b> ±10% చూశాయి.<br>
• నిర్మల్: 7,09,418 ÷ 1,95,551 (రాష్ట్ర సగటు, 179 సీట్లు) = 3.63 → <b>4 సీట్లు</b>. జిల్లా సగటు 7,09,418 ÷ 4 = <b>1,77,354</b>; ±10% పరిధి <b>1,59,619 – 1,95,090</b>.<br>
• D33-04 లో నాలుగు సీట్లూ ఈ పరిధిలోనే ఉన్నాయి (AMR +8.9%, భైంసా–ముధోల్ +7.8%, టౌన్ −7.6%, ఖానాపూర్ −9.1%). కాబట్టి కమిషన్ విధానం ప్రకారం D33-04 సరిపోతుంది.<br>
• జిల్లా సగటు రాష్ట్ర సగటు కంటే 9.3% తక్కువ ఉండటం సమస్య కాదు — 2008 లో కూడా జిల్లాల మధ్య ఇలాంటి తేడాలను కమిషన్ అంగీకరించింది (సీట్లు జిల్లా దాటకూడదు కాబట్టి).<br>
• SC సీటు: 2004 మార్గదర్శకాల ప్రకారం జిల్లాలో SC శాతం ఎక్కువ ఉన్న సీటు SC అవుతుంది → ఖానాపూర్ (17.41%).</div>
<p class=sm>గమనిక: 2004 మార్గదర్శకాలు, AP 2007 ముసాయిదా, అస్సాం, J&amp;K వివరాలు ఈ అధ్యయనంలో భాగంగా ఆ అధికారిక పత్రాల నుండి చదివినవి. అస్సాం, J&amp;K లో సీటు వారీ శాతాలు ఆ పత్రాల అంకెలపై మా లెక్కలు.</p></div>'''
MD='file:///mnt/project-files/adilabad-179-plan/d33/d33-04/recheck/maps/'
CAP={'AMR':'దిలావర్‌పూర్, సారంగాపూర్, నర్సాపూర్ (జి), కుంటాల, లోకేశ్వరం మొత్తం మండలాలు + కుభీర్ మండలంలో 29 గ్రామాలు (గ్రామాల పేర్లు మ్యాప్‌పై). గీతలతో ఉన్న భాగం = భైంసా సీటుకు వెళ్ళిన కుభీర్ 9 గ్రామాలు.',
'BHA':'భైంసా, తానూర్, ముధోల్, బాసర మొత్తం మండలాలు + కుభీర్ మండలంలోని 9 గ్రామాలు (మాలేగావ్, చొండి, ఖస్రా, కుప్టి, సౌనా, అంతర్ని, పాంగ్రా, రాజురా, బాకోట్ — గీతల భాగం).',
'TWN':'నిర్మల్ పట్టణం, నిర్మల్ రూరల్, సోన్ మొత్తం మండలాలు + మామడ మండలంలో 22 గ్రామాలు (పేర్లు మ్యాప్‌పై; ఆదర్శనగర్, రాంపూర్ స్థానం మ్యాప్‌లో దొరకలేదు). గీతల భాగం = ఖానాపూర్ సీటుకు వెళ్ళిన మామడ 11 గ్రామాలు.',
'KHN':'ఖానాపూర్, కడెం, దస్తురాబాద్, పెంబి, లక్ష్మణచాంద మొత్తం మండలాలు + మామడ మండలంలోని 11 గ్రామాలు (గీతల భాగం, పేర్లు మ్యాప్‌పై).'}
mapsec=f'<div class="pg land"><h1>జిల్లా మ్యాప్ — 4 అసెంబ్లీ సీట్ల కూర్పు</h1><img src="{MD}map_district.jpg" style="height:165mm;display:block;margin:auto;border:1px solid #ccc"><p class=sm>ముదురు ఎరుపు గీత = అసెంబ్లీ సరిహద్దు; గులాబీ గీత = నిర్మల్ జిల్లా సరిహద్దు; సన్నని నల్ల గీత = మండల సరిహద్దు; గీతలతో ఉన్న భాగాలు = పక్క సీటుకు వెళ్ళిన గ్రామాలు. గ్రామాల మధ్య గీత సుమారు (గ్రామ స్థానాల ఆధారంగా).</p></div>'
for s_ in ORDER:
    mapsec+=f'<div class=pg><h1>{NAME[s_]} — {RES[s_]}</h1><p>{CAP[s_]}</p><img src="{MD}map_{s_}.jpg" style="width:100%;max-height:235mm;object-fit:contain;border:1px solid #ccc"></div>'
html=f"""<!DOCTYPE html><html><head><meta charset=utf-8><style>{CSS}</style></head><body>
<div class=pg><h1>D33-04 నిర్మల్ ప్రాధాన్య ప్లాన్ — 4 సీట్లు (జిల్లా సగటు లెక్క)</h1>
<div class=sm>ప్రాథమిక అధ్యయనం · 9 డిసెంబర్ 2026 · 2011 జనగణన · 179 సీట్ల లెక్క · నిర్మల్ జిల్లా = 4 సీట్లు</div>
<h2>సారాంశం</h2>
<table><tr><th class=l>సీటు</th><th>మొత్తం జనాభా<br><span class=g>సగటు కంటే</span></th><th>SC</th><th>ST</th><th>ముస్లిం</th><th>మిగతా (OBC+OC)</th><th>రిజర్వేషన్</th></tr>{summ}</table>
<p class=sm>జిల్లా సగటు = {inr(TOT)} ÷ 4 = <b>{inr(AV)}</b>. అనుమతి పరిధి ±10% = <b>{inr(AV*0.9)} – {inr(AV*1.1)}</b>. 4 సీట్లూ ఈ పరిధిలోనే ఉన్నాయి. “మిగతా” = మొత్తం − SC − ST − ముస్లిం (OBC, OC, క్రైస్తవులు మొదలైనవి కలిపి).</p>
<div class=box><b>నిన్నటి (8 డిసెంబర్) అంకెలతో తేడా — ఒకే ఒక్కటి:</b> కూచన్‌పల్లె గ్రామం (జనాభా 1,437; SC 234; ST 92). పాత ఫైల్‌లో ఇది లక్ష్మణచాంద మండలంలో ఉంది; మీ ప్రధాన జనగణన ఫైల్ (Telangana_2011_Census V1) లో ఇది <b>సోన్ మండలం</b>లో ఉంది (villageinfo.in కూడా సోన్ అనే చూపిస్తుంది). సోన్ టౌన్ సీటులో, లక్ష్మణచాంద ఖానాపూర్ సీటులో ఉన్నందున:<br>
• ఖానాపూర్ సీటు: 1,62,721 → <b>{inr(k['P'])}</b> (సగటు కంటే {(k['P']/AV-1)*100:+.2f}%; కింది అంచు {inr(AV*0.9)} కంటే {inr(k['P']-AV*0.9)} ఎక్కువ మాత్రమే). SC 17.40% → <b>{k['S']/k['P']*100:.2f}%</b>.<br>
• నిర్మల్ టౌన్ సీటు: 1,62,463 → <b>{inr(tw['P'])}</b>.<br>
• AMR సీటు, భైంసా–ముధోల్ సీటు: <b>ఏ మార్పూ లేదు</b> (ప్రతి గ్రామం మళ్ళీ సరిచూశాం).</div>
<h2>SC సీటు ఏది? (జిల్లాకు 1 SC సీటు — SC శాతం ఎక్కువ ఉన్న సీటు)</h2>
<table><tr><th>#</th><th class=l>సీటు</th><th>SC %</th><th>ST %</th></tr>{rk}</table>
<p>ఖానాపూర్ {k['S']/k['P']*100:.2f}% తో మొదటి స్థానం → <b>ఖానాపూర్ SC</b>. రెండో స్థానానికి తేడా <b>{k['S']/k['P']*100-TT['BHA']['S']/TT['BHA']['P']*100:.2f} పాయింట్లు</b>. AMR (16.354%), భైంసా–ముధోల్ (16.354%) దాదాపు సమానం — రెండూ జనరల్. AMR సీటు జనరల్‌గానే ఉంటుంది.</p>
<div class=box><b>గమనిక – ST:</b> AMR సీటులో ST {TT['AMR']['T']/TT['AMR']['P']*100:.2f}% — నిర్మల్‌లో ST శాతం ఎక్కువ ఉన్న సీటు ఇదే (ఖానాపూర్ {k['T']/k['P']*100:.2f}%). నిర్మల్‌కు ST సీటు రాదు (జిల్లా వాటా సరిపోదు), కానీ ఎప్పుడైనా ST సీటు వస్తే AMR సీటు మీదే పడే ప్రమాదం ఉంది.</div>
</div>
{COMMSEC}{mapsec}<div class=pg><h1>సీటు వారీగా మండలాల వివరాలు</h1>{seatpages}</div>
<div class=pg><h1>మండలం నుండి తీసి పక్క సీటుకు కలిపిన గ్రామాలు — పూర్తి లిస్ట్</h1>
<div class=box><b>మొత్తం 2 మండలాలు మాత్రమే విడదీశాం, 20 గ్రామాలు మాత్రమే కదిలాయి.</b> మిగతా 17 మండలాలు పూర్తిగా ఒకే సీటులో ఉన్నాయి.<br>
• <b>కుభీర్ మండలం</b> (మొత్తం 38 గ్రామాలు, 47,984): 29 గ్రామాలు (41,968) → AMR సీటు; <b>9 గ్రామాలు (6,016) → భైంసా–ముధోల్ సీటు</b>.<br>
• <b>మామడ మండలం</b> (మొత్తం 33 గ్రామాలు, 32,303): 22 గ్రామాలు (16,095) → నిర్మల్ టౌన్ సీటు; <b>11 గ్రామాలు (16,208) → ఖానాపూర్ సీటు</b>.<br>
(కూచన్‌పల్లె మేం కదిలించలేదు — 2016 మండలాల విభజనలోనే సోన్ మండలంలో ఉంది; పాత ఫైల్ తప్పు మాత్రమే.)</div>
<h2>A. కుభీర్ మండలం → భైంసా–ముధోల్ సీటుకు వెళ్ళిన 9 గ్రామాలు</h2>{vt('Kubeer',KUB9,mrate['Kubeer'])}
<h2>B. మామడ మండలం → ఖానాపూర్ సీటుకు వెళ్ళిన 11 గ్రామాలు</h2>{vt('Mamada',MAM11,mrate['Mamda'])}
<p class=sm>* ముస్లిం గ్రామ స్థాయి జనగణనలో లేదు: ముస్లింలు SC/ST కాదు కాబట్టి — గ్రామంలో SC, ST కాని జనాభా × తహసీల్‌లో SC/ST కాని వారిలో ముస్లిం శాతం (కుభీర్ 10.51%, మామడ 11.53%) = అంచనా. (ఆదివాసీ గ్రామాల్లో ముస్లింలు దాదాపు 0 గా వస్తారు.) SC, ST జనగణన అంకెలే. OBC, OC విడివిడిగా జనగణనలో లేవు. జనాభా 0 = నిర్జన గ్రామాలు.</p></div>
<div class=pg><h1>మండలంలోనే ఉండిపోయిన గ్రామాలు (పోలిక కోసం)</h1>
<h2>C. కుభీర్ మండలం — AMR సీటులో ఉండే 29 గ్రామాలు</h2>{vt('Kubeer',KUB9,mrate['Kubeer'],True)}
<h2>D. మామడ మండలం — నిర్మల్ టౌన్ సీటులో ఉండే 22 గ్రామాలు</h2>{vt('Mamada',MAM11,mrate['Mamda'],True)}
<p class=sm>మామడ, కుభీర్ గ్రామాల మధ్య గీత సుమారు (గ్రామ స్థానాల ఆధారంగా) — స్థానికంగా సరిచూడాలి.</p></div>
<div class=pg><h1>లెక్క ఎలా చేశాం, ఏం సరిచూశాం</h1>
<h2>1. మొత్తం జనాభా, SC, ST</h2>
<p>మీ ప్రధాన జనగణన ఫైల్ “Telangana_2011_Census V1” లో నిర్మల్ జిల్లా 426 గ్రామాలు/పట్టణాల వరుసలు ఉన్నాయి. ప్రతి వరుసను దాని కొత్త మండలం ఆధారంగా సీటుకు కేటాయించి, జనాభా (TOT_P), SC (P_SC), ST (P_ST) నేరుగా కూడాం. శాతం = SC ÷ సీటు జనాభా × 100. ఇవి అంచనాలు కావు — జనగణన అంకెల కూడికలు.</p>
<div class=ok><b>సరిచూసినవి:</b><br>• 4 సీట్ల మొత్తం = {inr(TOT)} = నిర్మల్ జిల్లా 2011 జనాభా. SC {inr(S_)}, ST {inr(T_)} కూడా జిల్లా మొత్తాలకు సమానం.<br>
• కుభీర్ 9, మామడ 11 గ్రామాల పేర్లు ఫైల్‌లో ఒక్కొక్కటిగా దొరికాయి — ఏ గ్రామమూ రెండు సీట్లలో లేదు, ఏదీ వదల్లేదు.<br>
• ప్రతి పాత తహసీల్ జనాభా (గ్రామాల కూడిక) ముస్లిం ఫైల్‌లోని తహసీల్ మొత్తంతో 13కి 13 సరిగ్గా సరిపోయింది.<br>
• నిన్నటి ప్లాన్ ఫైల్ అంకెలతో పోల్చాం — కూచన్‌పల్లె తప్ప అన్నీ ఒకటే.</div>
<h2>2. ముస్లిం జనాభా</h2>
<p>జనగణన మతం వివరాలను గ్రామ స్థాయిలో ఇవ్వదు — 2011 పాత తహసీల్ (మండలం) స్థాయిలో మాత్రమే ఇస్తుంది. అందుకే:</p>
<p>• ఒక పాత తహసీల్ మొత్తం ఒకే సీటులో ఉంటే — ఆ తహసీల్ ముస్లిం సంఖ్య నేరుగా (ఖచ్చితం).<br>
• తహసీల్ రెండు సీట్లలోకి విడిపోతే — తహసీల్ ముస్లిం సంఖ్యను SC/ST కాని జనాభా ప్రకారం పంచాం (ముస్లింలు SC/ST లెక్కల్లో ఉండరు). ఉదా: కుభీర్ 9 గ్రామాల్లో SC/ST కాని వారు 4,023 × 10.51% = 423.<br>
• నిర్మల్ పట్టణం: జనగణన పట్టణ లెక్క 35.76% (31,624). నిర్మల్ తహసీల్‌లో మిగతా గ్రామాల్లో SC/ST కాని వారిలో 7.16%. ఇవన్నీ టౌన్ సీటులోనే ఉన్నందున సీటు మొత్తం మారదు.</p>
<table><tr><th class=l>2011 తహసీల్</th><th>జనాభా</th><th>ముస్లిం</th><th>%</th><th>సీట్ల మధ్య విడిపోయిందా?</th></tr>{mt}</table>
<p class=sm>ఫలితం: సారంగాపూర్ (98%), దిలావర్‌పూర్ (97%), లక్ష్మణచాంద (83%) తహసీల్‌లు దాదాపు మొత్తం ఒకే సీటులో ఉన్నాయి, కాబట్టి వాటి అంచనా దాదాపు ఖచ్చితమే. నిజంగా అనిశ్చితి ఉన్నది కుభీర్, మామడ గ్రామాల ముస్లిం సంఖ్యలో మాత్రమే (ఇవి తక్కువ: 6-7%). కాబట్టి సీటు ముస్లిం శాతంలో తేడా ±0.5 పాయింట్ కంటే ఎక్కువ రాదు.</p>
<h2>3. పరిమితులు, ఇంకా చేయాల్సినవి</h2>
<p>• అన్ని అంకెలు 2011 జనగణన; 2027 జనగణన వస్తే మారతాయి.<br>
• ఖానాపూర్ సీటు ±10% కింది అంచుకు దగ్గరగా ఉంది ({inr(k['P']-AV*0.9)} మాత్రమే ఎక్కువ). మామడలో 1-2 గ్రామాలు అటూఇటూ మారితే పరిధి దాటొచ్చు.<br>
• SC తేడా 1.05 పాయింట్లు — సురక్షితం కానీ పెద్దది కాదు.<br>
• OBC, OC విడివిడిగా జనగణనలో లేవు; కుల వారీ వివరాలకు ఓటర్ల జాబితా విశ్లేషణ కావాలి.<br>
• V1 ఫైల్ తుది వెర్షన్ వచ్చాక మళ్ళీ లెక్క వేస్తాం.</p>
</div></body></html>"""
open(sys.argv[3],'w').write(html)
