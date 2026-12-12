s=open('/tmp/w/p21/gen/buildP_tmp.py').read()
def R(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
COMP={28:0.57,26:0.57,29:0.61,16:0.61,4:0.61,21:0.61}
helpers=r'''
_AR=dict(SEATS)['Nirmal']
def _dn(r):
    if r['village']: return f"{r['vname']} గ్రామం ({r['mandal']} నుండి)"
    b='నిర్మల్ పట్టణం' if r['mandal']=='Nirmal' else r['mandal']
    return b+(' ('+r['name'].split(' (',1)[1] if ' (' in r['name'] else '')
AMRD=' + '.join(_dn(r) for r in _AR)
_curs=sorted(set(r['cur'] for r in _AR))
if _curs==['Nirmal']: AMRSRC='మండలాలన్నీ ఇప్పటి నిర్మల్ నియోజకవర్గంలోనివే'
else: AMRSRC='ఎక్కువ భాగం ఇప్పటి నిర్మల్ నియోజకవర్గం నుండి; '+', '.join(f"{_dn(r)} ఇప్పటి {r['cur']} నుండి" for r in _AR if r['cur']!='Nirmal')
_TA=tot(_AR); AL23=_TA['y23'][2]-max(_TA['y23'][:2]); AL24=_TA['y24'][2]-max(_TA['y24'][:2])
Q={n:prob23(tot(rs),8) for n,rs in SEATS}
LEADS={n:(tot(rs)['y23'][2]-max(tot(rs)['y23'][:2]),tot(rs)['y24'][2]-max(tot(rs)['y24'][:2])) for n,rs in SEATS}
ALLWIN=all(a>0 and b>0 for a,b in LEADS.values())
_best=max(Q,key=Q.get)
SAFE='జిల్లాలో అత్యంత సురక్షిత సీటు' if _best=='Nirmal' or Q['Nirmal']>=Q[_best]-0.005 else f'{TE[_best]} ({pp(Q[_best])}) తో దాదాపు సమానంగా జిల్లాలో అత్యంత సురక్షిత సీట్లలో ఒకటి'
VN=[(v,m) for (t,m,v) in moves]
VNT=', '.join(v for v,m in VN)
NVT=('ఒక్క గ్రామం' if NV==1 else f'{NV} గ్రామాలు')
MARG=_TA['pop']-173095
OTH=[n for n,_ in SEATS if n!='Nirmal']
def _wintxt():
    if ALLWIN: return '2023, 2024 ఫలితాల ప్రకారం <b>నాలుగు సీట్లూ BJP వే</b>'
    lo=[TE[n] for n,(a,b) in LEADS.items() if a<=0 or b<=0]
    return f"2023, 2024 ఫలితాల ప్రకారం {', '.join(lo)} తప్ప మిగతా సీట్లు BJP వే"
def _simple():
    out=[]
    for ac,te in [('Nirmal','నిర్మల్'),('Mudhole','ముధోల్'),('Khanapur (ST)','ఖానాపూర్ (ST)')]:
        g={}
        for n,rs in SEATS:
            for r in rs:
                if r['cur']==ac: g.setdefault(n,[]).append(_dn(r))
        parts='; '.join(f"{', '.join(v)} → కొత్త {TE[n]} సీటు" for n,v in g.items())
        out.append(f"<b>ఇప్పటి {te}:</b> {parts}.")
    g={}
    for n,rs in SEATS:
        for r in rs:
            if r['cur']=='Nirmal + Mudhole': g.setdefault(n,[]).append(_dn(r))
    out.append("<b>Narsapur (G)</b> (ఇప్పుడు నిర్మల్, ముధోల్ మధ్య విడిపోయి ఉంది): "+'; '.join(f"{', '.join(v)} → కొత్త {TE[n]} సీటు" for n,v in g.items())+".")
    out.append("ఖానాపూర్ జిల్లా బయటి 4 మండలాలను (Inderavelly, Sirikonda, Utnur, Jannaram) వదులుకుంటుంది.")
    return '<br>'.join(out)
_NOTE={28:"గమనిక: ఈ కూర్పులో కొత్త ముధోల్ సీటు భైంసా సీటును ఉత్తరం, పడమర వైపు చుట్టుకుని ఉంటుంది (Kubeer, Tanoor మధ్య సన్నని కలయిక). ఆకారం ఒప్పుకోదగినదే కానీ కమిషన్ ముందు ఇది ఒక బలహీన అంశం.",
26:"గమనిక: AMR సీటు Plan #21 లో ఉన్నట్టే ఉంటుంది. తేడా మిగతా సీట్లలో: Lokeshwaram భైంసా సీటుకు, Kuntala, Narsapur (G) ముధోల్ సీటుకు వెళ్తాయి. కొత్త ముధోల్ సీటు భైంసా సీటును ఉత్తరం, పడమర వైపు చుట్టుకుని ఉంటుంది (Kubeer, Tanoor మధ్య సన్నని కలయిక). ఆకారం ఒప్పుకోదగినదే కానీ కమిషన్ ముందు ఇది ఒక బలహీన అంశం.",
29:"గమనిక: AMR సీటు Plan #21, #26 లో ఉన్నట్టే ఉంటుంది. మొత్తం 3 గ్రామాలు మారుతాయి. కొత్త ముధోల్ సీటు భైంసా సీటును ఉత్తరం, పడమర వైపు చుట్టుకుని ఉంటుంది (Kubeer, Tanoor మధ్య సన్నని కలయిక). ఆకారం ఒప్పుకోదగినదే కానీ కమిషన్ ముందు ఇది ఒక బలహీన అంశం.",
16:"గమనిక: టాప్ 5 లో AMR సీటులో ముస్లిం ఓటర్ల శాతం అతి తక్కువ (సుమారు 23%) ఈ కూర్పులోనే. కానీ 3 గ్రామాలు (Jam, Kowtla (Buzurg), Manjlapur (R)) AMR సీటు నుండి భైంసా సీటుకు వెళ్తాయి; గ్రామాలు ఎక్కువ మారడం కమిషన్ ముందు కొంత బలహీనం.",
4:"గమనిక: AMR సీటు ±10% కనీస పరిమితికి కేవలం 126 మంది పైన ఉంటుంది. 2027 Census తో సరిహద్దు మళ్ళీ సర్దాల్సి రావచ్చు. Sarangapur మండలం (Beervelli తప్ప) భైంసా సీటుకు వెళ్తుంది."}
PNOTE=_NOTE.get(PLAN,'')
'''
R("def seat_block(i,n,rs):",helpers+"\ndef seat_block(i,n,rs):")
R('"<li>గ్రామం (Waddyal) లేదా సగం మండలం వచ్చిన చోట, ఆ మండల శాతాన్నే వాడాం.</li>',
  'f"<li>గ్రామం ({VNT}) లేదా గ్రామాలు తీసిన మండలం వచ్చిన చోట, ఆ మండల శాతాన్నే వాడాం.</li>"\n        "')
R("<li><b>AMR సీటు</b> (నిర్మల్ పట్టణం + Nirmal Rural + Sarangapur + Waddyal) – మండలాలన్నీ ఇప్పటి నిర్మల్ నియోజకవర్గంలోనివే. BJP బలమైన గ్రామీణ మండలాలు పట్టణంతో కలుస్తాయి. 2023 లో 23 పాయింట్లు, 2024 లో 19 పాయింట్లు ఆధిక్యం.</li>",
  "<li><b>AMR సీటు</b> ({AMRD}) – {AMRSRC}. BJP బలమైన గ్రామీణ మండలాలు పట్టణంతో కలుస్తాయి. 2023 లో {AL23:.0f} పాయింట్లు, 2024 లో {AL24:.0f} పాయింట్లు ఆధిక్యం.</li>")
R("<b>AMR గెలుపు అవకాశం సుమారు 92%</b>; జిల్లాలో అత్యంత సురక్షిత సీటు.","<b>AMR గెలుపు అవకాశం సుమారు {pp(Q['Nirmal'])}</b>; {SAFE}.")
R("<li>2023, 2024 ఫలితాల ప్రకారం <b>నాలుగు సీట్లూ BJP వే</b>. ముస్లిం","<li>{_wintxt()}. ముస్లిం")
R("మండలాలు విడదీయకుండా, ఒక్క గ్రామం మాత్రమే మారుస్తూ,","మండలాలు విడదీయకుండా, {NVT} మాత్రమే మారుస్తూ,")
R("<li><b>జాగ్రత్తలు:</b> ఖానాపూర్ బలహీనం (BRS పుంజుకుంటే చేజారవచ్చు); ముధోల్ SC రిజర్వ్ అయ్యే అవకాశం; ఖానాపూర్ ST నుండి జనరల్ కావచ్చు.</li>",
  "<li><b>జాగ్రత్తలు:</b> ఖానాపూర్ బలహీనం (2023 ఆధారంగా గెలుపు అవకాశం {pp(Q['Khanapur'])}; BRS పుంజుకుంటే చేజారవచ్చు); {TE[SCSEAT]} SC రిజర్వ్ అయ్యే అవకాశం; ఖానాపూర్ ST నుండి జనరల్ కావచ్చు.</li>")
R("AMR కు అత్యంత అనుకూలమైన కూర్పు (Plan #{PLAN}) ఒక్కదాన్నే ఇందులో వివరించాం.","Plan #21 తర్వాత AMR కు అనుకూలమైన టాప్ 5 కూర్పుల్లో ఒకటైన Plan #{PLAN} ను ఇందులో వివరించాం.")
R("<b>కొత్త నిర్మల్ (AMR) సీటు = నిర్మల్ పట్టణం + Nirmal Rural + Sarangapur + Waddyal గ్రామం</b>. ఇవన్నీ ఇప్పటి నిర్మల్ నియోజకవర్గంలోనివే.</li>",
  "<b>కొత్త నిర్మల్ (AMR) సీటు = {AMRD}</b>. {AMRSRC}.</li>")
R("<li>2023, 2024 ఫలితాల ప్రకారం నాలుగు సీట్లూ BJP వే. త్రిముఖ","<li>{_wintxt()}. త్రిముఖ")
R("ఖానాపూర్ బలహీనమైన సీటు.</li></ul>","ఖానాపూర్ బలహీనమైన సీటు (2023 ఆధారంగా గెలుపు అవకాశం {pp(Q['Khanapur'])}).</li></ul>")
i=s.index("<h3>2.2 Districting Plan అంటే, #21 ఎందుకు</h3>"); j=s.index("<h3>2.3")
s=s[:i]+"""<h3>2.2 Districting Plan అంటే, ఈ కూర్పు ఎందుకు</h3>
<p>జిల్లాలోని 19 మండలాలను 4 గుంపులుగా చేసే, పై నియమాలు పాటించే అన్ని కూర్పులనూ (Districting Plans) వెతికాం. మొత్తం 90 కూర్పులు వచ్చాయి. ఉత్తమమైన Plan #21 ను విడిగా వివరించాం. మిగతా వాటిలో మూడు షరతులతో టాప్ 5 ఎంచుకున్నాం: <b>(1)</b> AMR సీటు 2023 ఆధారంగా, స్థానిక వ్యతిరేకత కలిపి కూడా 80% పైగా గెలుపు అవకాశం; <b>(2)</b> మిగతా సీట్లలో గెలిచే అవకాశం; <b>(3)</b> కమిషన్ ఒప్పుకునేలా: మండలాలు పూర్తిగా, 3 గ్రామాల కంటే ఎక్కువ మార్చకూడదు, ప్రతి సీటు నిజమైన మ్యాప్‌లో ఒకే ముక్కగా ఉండాలి, సీట్ల ఆకారం కుదురుగా (compactness 0.55 పైగా; 1 అంటే పూర్తిగా గుండ్రం). Plan #{PLAN} ఈ టాప్ 5 లో ఒకటి (compactness {COMPV}). {vtxt()}</p><p>{PNOTE}</p>
"""+s[j:]
s=s.replace("{vtxt()}</p><p>{PNOTE}","{vtxt()}</p><p>{PNOTE}").replace("{COMPV}",str(COMP.get(__import__('os').environ.get('PLAN') and int(__import__('os').environ['PLAN']),'')) if False else "{COMPV}")
R("from model import scen,prob,prob23","from model import scen,prob,prob23\nCOMPV="+repr(COMP)+".get(PLAN,'')")
i=s.index("<div class=how><b>సరళంగా:</b>"); j=s.index("</div>",i)
s=s[:i]+"<div class=how><b>సరళంగా:</b><br>{_simple()}"+s[j:]
R("Waddyal గ్రామానికి Laxmanchanda మండల శాతం వాడాం.","{'; '.join(f'{v} గ్రామానికి {m} మండల శాతం' for v,m in VN)} వాడాం.")
# subcaste analysis generic
a=s.index("పట్టణంలో Munnurukapu, Padmashali, Reddy;"); b=s.index("ఇది ప్రాథమిక అధ్యయనం; ఉప కులాల")
s=s[:a]+"\"+_scx(seat,al,cols,ix,C,mt,TS)+\" "+s[b:]
R("import json as _j","""def _scx(seat,al,cols,ix,C,mt,TS):
    nm=[k for k in C if k!='Muslim']
    tw=sorted(nm,key=lambda k:-C[k][ix['Nirmal']])[:3] if 'Nirmal' in cols else []
    rc=[m for m in cols if m!='Nirmal']
    ru=sorted(nm,key=lambda k:-sum(C[k][ix[m]] for m in rc))[:5]
    big=[k for k in nm if seat[k]>=0.01*TS and al[k]>0]
    hs=sorted(big,key=lambda k:-seat[k]/al[k])[:3]
    return f"పట్టణంలో {', '.join(tw)}; గ్రామీణంలో {', '.join(ru)} బలంగా ఉన్నారు. {', '.join(hs)} వంటి గుంపుల్లో ఎక్కువ భాగం ({', '.join(f'{seat[k]/al[k]*100:.0f}%' for k in hs)}) ఈ సీటులోకే వస్తుంది."
import json as _j""")
open('/tmp/w/p21/gen/buildP.py','w').write(s)
print('done')
