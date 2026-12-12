import os
import sys; sys.path.insert(0,'/tmp/w/p21/gen'); sys.path.insert(0,'/tmp/w/p21')
from dataP import SEATS as _S3,tot,CUR,V,MUS,FU,FS,PLAN,moves,P as PL,amr_mv
from model import scen,prob,prob23
COMPV={28: 0.57, 26: 0.57, 29: 0.61, 16: 0.61, 4: 0.61, 21: 0.61}.get(PLAN,'')
import model as _m
SEATS=[(n,rs) for n,rs,_ in _S3]; NAMES={n:nm for n,rs,nm in _S3}
_amv=amr_mv(NAMES['Nirmal'])
def mv(n,T): return _amv if (n=='Nirmal' and _amv) else T['mus']/T['pop']*100
OUTD=f'/tmp/w/p21/gen/p{PLAN}/'
import geopandas as gpd
AVG=192328
TE={'Nirmal':'నిర్మల్','Bhainsa':'భైంసా','Mudhole':'ముధోల్','Khanapur':'ఖానాపూర్','Kubeer':'కుభీర్'}
f=lambda x:f"{x:,.0f}"
def pc(a,b): return f"{a/b*100:.1f}%"
def pp(p): return '99% పైగా' if p>=0.995 else f'{p*100:.0f}%'
def S(x): return ('+' if x>=0 else '−')+f"{abs(x):.1f}"
def win(m): return "<b class=bj>BJP</b>" if m>0 else "<b class=in>ప్రత్యర్థి</b>"
# ---- present ACs
U=gpd.read_file('/tmp/w/out/units.gpkg')
def up(d,l): r=U[(U.District==d)&(U.label==l)].iloc[0]; return r['pop'],r['sc'],r['st']
nirm=[m for m in CUR if CUR[m]=='Nirmal']; mud=[m for m in CUR if CUR[m]=='Mudhole']; kh=[m for m in CUR if CUR[m]=='Khanapur (ST)']
NG=V['Narsapur G']
def agg(ms,extra=()):
    p=sum(V[m]['pop'] for m in ms); sc=sum(V[m]['sc'] for m in ms); st=sum(V[m]['st'] for m in ms)
    for e in extra: p+=e[0]; sc+=e[1]; st+=e[2]
    return p,sc,st
half=(NG['pop']/2,NG['sc']/2,NG['st']/2)
outk=[up('Adilabad','Inderavelly'),up('Adilabad','Sirikonda'),up('Adilabad','Utnur'),up('Mancherial','Jannaram')]
PRES=[('Nirmal',agg(nirm,[half]),', '.join(nirm)+', Narsapur (G) లో సగం'),('Mudhole',agg(mud,[half]),', '.join(mud)+', Narsapur (G) లో సగం'),('Khanapur (ST)',agg(kh,outk),', '.join(kh)+' + జిల్లా బయట: Inderavelly, Sirikonda, Utnur (Adilabad జిల్లా), Jannaram (Mancherial జిల్లా)')]
prow=''.join(f"<tr><td><b>{n}</b></td><td>{ms}</td><td class=n>{f(p)}</td><td class=n>{S((p/AVG-1)*100)}%</td><td class=n>{pc(sc,p)}</td><td class=n>{pc(st,p)}</td></tr>" for n,(p,sc,st),ms in PRES)
# transition table
NEWOF={}
for n,rs in SEATS:
    for r in rs: NEWOF.setdefault(r['name'].split(' (')[0],n)
trow=''
for n,rs in SEATS:
    for r in rs:
        nm=r['name']; trow+=f"<tr><td>{nm}</td><td>{r['cur']}</td><td><b>{n}</b></td><td class=n>{f(r['pop'])}</td></tr>"
# seat sections
STAT={}
for _n,_rs in SEATS:
    _T=tot(_rs); STAT[_n]=dict(sc=_T['sc']/_T['pop']*100,st=_T['st']/_T['pop']*100)
SCSEAT=max(STAT,key=lambda k:STAT[k]['sc']); STSEAT=max(STAT,key=lambda k:STAT[k]['st'])
SCRANK=sorted(STAT,key=lambda k:-STAT[k]['sc'])
VILL=[(m,v,NAMEOFS) for (t,m,v) in moves for NAMEOFS in [PL['seats'][t]['nm']]]
def vtxt():
    out=[]
    for f_ in PL['fixes']:
        to=PL['seats'][f_['seat']]['nm']
        vs=', '.join(f"{v[1]} ({v[0]} మండలం, {v[2]:,} మంది)" for v in f_['fix']['villages'])
        out.append(f"కొత్త {TE[to]} సీటుకు ±10% కంటే {f_['need']:,} మంది తక్కువ. అందుకే {vs} గ్రామం/గ్రామాలు పక్క సీటు నుండి {TE[to]} సీటుకు మారుతాయి")
    return '. '.join(out)+'.'
NV=sum(f_['fix']['n'] for f_ in PL['fixes'])
SCN=[('2023 అసెంబ్లీ అసలు ఫలితం (BRS బలంగా ఉన్న త్రిముఖ పోటీ)',lambda T,M:scen(T,M,0,0,'y23') if False else None),]
REFP="<p class=small>* మహిళ/పురుష మొత్తం అంచనా, ** ముస్లిం గ్రామీణ అంచనా. ఎలా తయారు చేశామో 4.2 లో చూడండి.</p>"
REFF="<p class=small>ఎలా లెక్కించామో 4.3 లో చూడండి (Population-weighted aggregation).</p>"
REFS="<p class=small>ఎలా లెక్కించామో 4.4 లో చూడండి.</p>"
REFA="<p class=small>కొత్త ఆధిక్యం = ఆధిక్యం − 2 × మార్పు. వివరణ 4.4 లో.</p>"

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

def seat_block(i,n,rs):
    T=tot(rs); M=mv(n,T); P=T['pop']
    h=f"<h2 class=pb>{i}. కొత్త {TE[n]} నియోజకవర్గం ({n} AC){' – AMR సీటు' if n=='Nirmal' else ''}</h2>"
    h+=f"<h3>{i}.1 పాత మ్యాప్ vs కొత్త మ్యాప్</h3><img class=seat src='{OUTD}map_{n}.jpg'>"
    src={}
    for r in rs: src.setdefault(r['cur'],[]).append(r['name'])
    h+="<p><b>ఏ మండలం ఎక్కడి నుండి:</b> "+'; '.join(f"ప్రస్తుత <b>{k}</b> నియోజకవర్గం నుండి: {', '.join(v)}" for k,v in src.items())+".</p>"
    # population
    tr=''.join(f"<tr><td>{r['name']}</td><td class=n>{f(r['pop'])}</td><td class=n>{f(r['male'])}</td><td class=n>{f(r['fem'])}</td><td class=n>{f(r['sc'])}<br><span class=small>{pc(r['sc'],r['pop'])}</span></td><td class=n>{f(r['scm'])} / {f(r['scf'])}</td><td class=n>{f(r['st'])}<br><span class=small>{pc(r['st'],r['pop'])}</span></td><td class=n>{f(r['stm'])} / {f(r['stf'])}</td><td class=n>{f(r['mus'])}<br><span class=small>{pc(r['mus'],r['pop'])}</span></td></tr>" for r in rs)
    tr+=f"<tr style='background:#fff4ea'><td><b>మొత్తం సీటు</b></td><td class=n><b>{f(P)}</b></td><td class=n><b>{f(T['male'])}</b></td><td class=n><b>{f(T['fem'])}</b></td><td class=n><b>{f(T['sc'])}<br>{pc(T['sc'],P)}</b></td><td class=n>{f(T['scm'])} / {f(T['scf'])}</td><td class=n><b>{f(T['st'])}<br>{pc(T['st'],P)}</b></td><td class=n>{f(T['stm'])} / {f(T['stf'])}</td><td class=n><b>{f(T['mus'])}<br>{pc(T['mus'],P)}</b></td></tr>"
    dev=(P/AVG-1)*100
    h+=(f"<h3>{i}.2 జనాభా: మండలాల వారీగా (2011 Census)</h3><table><tr><th>మండలం</th><th>మొత్తం జనాభా</th><th>పురుషులు*</th><th>మహిళలు*</th><th>SC</th><th>SC పురుష / మహిళ</th><th>ST</th><th>ST పురుష / మహిళ</th><th>ముస్లింలు**</th></tr>{tr}</table>"
        f"<p>సీటు జనాభా {f(P)}. రాష్ట్ర సగటు 1,92,328 కంటే {abs(dev):.1f}% {'తక్కువ' if dev<0 else 'ఎక్కువ'}. ఇది ±10% పరిధిలోనే ఉంది (1,73,095 నుండి 2,11,561).</p>"
        +(REFP if (n!="Nirmal" or os.environ.get("NOHOW")) else "<div class=how><b>ఈ పట్టిక ఎలా తయారు చేశాం:</b><ul><li>మొత్తం జనాభా, SC, ST, SC/ST పురుష-మహిళ సంఖ్యలు: మీరు ఇచ్చిన గ్రామాల వారీ Census 2011 ఫైల్ నుండి, ప్రతి మండలంలోని గ్రామాలను కూడి తీసుకున్నాం. ఇవి ఖచ్చితమైన సంఖ్యలు.</li>"
        "<li>* మొత్తం పురుష, మహిళ సంఖ్యలు మండల స్థాయిలో మా దగ్గర లేవు. అందుకే నిర్మల్ జిల్లా మొత్తం నిష్పత్తి (జిల్లాలో 7,09,418 మందిలో మహిళలు 3,62,697, అంటే 51.1%) ప్రతి మండలానికి వర్తింపజేశాం. ఇది అంచనా. మండల వారీ పురుష/మహిళ Census సంఖ్యలు అందిస్తే సరిచేస్తాం.</li>"
        "<li>** ముస్లిం జనాభా: 2011 Census మతాల వారీ సంఖ్యలు పాత తహసీల్/పట్టణ స్థాయిలో ఉన్నాయి. నిర్మల్ పట్టణం ఖచ్చితం (31,624, అంటే 35.8%). మిగతా మండలాలకు పాత తహసీల్ గ్రామీణ శాతాన్ని పంచి అంచనా వేశాం.</li></ul></div>"))
    # form 20
    def fr(name,p,y): return "".join(f"<td class=n>{v:.1f}</td>" for v in y)
    tr=''.join(f"<tr><td>{r['name']}</td><td class=n>{f(r['pop'])}</td>"+''.join(f"<td class=n>{v:.1f}</td>" for v in (r['y23'][2],r['y23'][1],r['y23'][0],r['y23'][3]))+''.join(f"<td class=n>{v:.1f}</td>" for v in (r['y24'][2],r['y24'][1],r['y24'][0],r['y24'][3]))+"</tr>" for r in rs)
    y3,y4=T['y23'],T['y24']
    tr+=f"<tr style='background:#fff4ea'><td><b>కొత్త సీటు మొత్తం</b></td><td class=n><b>{f(P)}</b></td>"+''.join(f"<td class=n><b>{v:.1f}</b></td>" for v in (y3[2],y3[1],y3[0],y3[3],y4[2],y4[1],y4[0],y4[3]))+"</tr>"
    r0=rs[0]
    l3=y3[2]-max(y3[0],y3[1]); l4=y4[2]-max(y4[0],y4[1])
    h+=(f"<h3>{i}.3 Form 20 ఫలితాలు: మండలాల వారీ, కొత్త సీటు మొత్తం (ప్రతి 100 ఓట్లలో)</h3><table><tr><th rowspan=2>మండలం</th><th rowspan=2>జనాభా</th><th colspan=4>2023 అసెంబ్లీ</th><th colspan=4>2024 లోక్‌సభ</th></tr><tr><th>BJP</th><th>కాంగ్రెస్</th><th>BRS</th><th>ఇతరులు</th><th>BJP</th><th>కాంగ్రెస్</th><th>BRS</th><th>ఇతరులు</th></tr>{tr}</table>"
        f"<p>కొత్త సీటులో 2023 లో BJP తర్వాతి పార్టీ కంటే <b>{l3:.1f} పాయింట్లు ముందు</b>, 2024 లో <b>{l4:.1f} పాయింట్లు ముందు</b>.</p>"
        +(REFF if (n!="Nirmal" or os.environ.get("NOHOW")) else "<div class=how><b>ఎలా లెక్కించాం (Population-weighted aggregation):</b><ul><li>మండల శాతాలు: మీరు ఇచ్చిన Form 20 ఎక్సెల్ (బూత్ ఫలితాలను మండల వారీగా కూడినవి). ముధోల్ 2023/2024 తారుమారు సరిచేశాం.</li>"
        +f"<li>కొత్త సీటు శాతం = ప్రతి మండల శాతం × ఆ మండల జనాభా, అన్నీ కూడి, సీటు మొత్తం జనాభాతో భాగించడం. పెద్ద మండలానికి ఎక్కువ weight వస్తుంది. ఉదా (2023 BJP): ({f(r0['pop'])} × {r0['y23'][2]:.1f} + ... ) ÷ {f(P)} = {y3[2]:.1f}.</li>"
        f"<li>గ్రామం ({VNT}) లేదా గ్రామాలు తీసిన మండలం వచ్చిన చోట, ఆ మండల శాతాన్నే వాడాం.</li>"
        "<li>ఈ పద్ధతిని ప్రస్తుత నియోజకవర్గాలకు వాడి చూస్తే అధికారిక ఫలితానికి 1–2 పాయింట్ల తేడాలోనే వచ్చింది.</li></ul></div>"))
    # scenarios
    r,c,b,o=y3
    def s23(k): return dict(b=b,inc=(1-k)*c,brs=r+k*c,m=b-max((1-k)*c,r+k*c,o))
    rows=[('<b>[2023 అసెంబ్లీ ఆధారం]</b> 2023 అసలు ఫలితం (త్రిముఖ పోటీ)',dict(b=b,inc=c,brs=r,m=l3)),
          ('<b>[2023]</b> కాంగ్రెస్ ఓట్లలో 50% BRS కు (BRS పుంజుకుంటే)',s23(.5)),
          ('<b>[2023]</b> కాంగ్రెస్ ఓట్లలో 70% BRS కు (BRS బాగా పుంజుకుంటే)',s23(.7)),
          ('<b>[2023]</b> ప్రతిపక్ష ఓట్లన్నీ ఒకే పార్టీ వెనుక (BRS + కాంగ్రెస్)',dict(b=b,inc=0,brs=r+c,m=b-r-c)),
          ('<b>[2024 లోక్‌సభ ఆధారం]</b> 2024 అసలు ఫలితం (ముస్లిం ఓట్లు దాదాపు పూర్తిగా కాంగ్రెస్‌కు)',dict(b=y4[2],inc=y4[1],brs=y4[0],m=l4)),
          ('<b>[2024]</b> BRS పుంజుకుంటే (ముస్లిమేతర కాంగ్రెస్ 50% BRS కు), ముస్లిం ఓట్లు పూర్తిగా కాంగ్రెస్‌కే',scen(T,M,.5,0)),
          ('<b>[2024]</b> BRS పుంజుకుని (50%), ముస్లిం చీలిక కాంగ్రెస్ 70 : BRS 30',scen(T,M,.5,.3)),
          ('<b>[2024]</b> BRS పుంజుకుని (50%), ముస్లిం 50:50',scen(T,M,.5,.5)),
          ('<b>[2024]</b> BRS పుంజుకుని (50%), ముస్లిం ఓట్లు పూర్తిగా BRS కు',scen(T,M,.5,1)),
          ('<b>[2024]</b> BRS బాగా పుంజుకుంటే (70%), ముస్లిం 50:50',scen(T,M,.7,.5)),
          ('<b>[2024]</b> BRS బాగా పుంజుకుంటే (70%), ముస్లిం ఓట్లు పూర్తిగా BRS కు',scen(T,M,.7,1))]
    tr=''.join(f"<tr><td>{a}</td><td class=n>{d['b']:.1f}</td><td class=n>{d['inc']:.1f}</td><td class=n>{d['brs']:.1f}</td><td class=n><b>{S(d['m'])}</b></td><td>{win(d['m'])}</td></tr>" for a,d in rows)
    ar=''.join(f"<tr><td>{a}</td><td class=n>{S(d['m'])}</td>"+''.join(f"<td class=n>{S(d['m']-2*X)} {'✔' if d['m']-2*X>0 else '✘'}</td>" for X in (3,5,8,10))+f"<td class=n><b>{max(d['m'],0)/2:.1f}%</b></td></tr>" for a,d in rows)
    p8=prob(T,M,8); p12=prob(T,M,12); q8=prob23(T,8); q12=prob23(T,12)
    E=scen(T,M,.5,.5)
    h+=(f"<h3>{i}.4 ప్రస్తుత రాజకీయ పరిస్థితుల్లో BJP కి ఎంత అనుకూలం</h3>"
        f"<p>ఈ సీటులో ముస్లిం ఓటర్లు సుమారు <b>{M:.1f}%</b>{' (మీరు ఇచ్చిన ఓటర్ల కుల ఫైల్ నుండి)' if n=='Nirmal' else ' (జనాభా శాతం నుండి అంచనా)'}. 2024 లో వీరిలో సుమారు 90% కాంగ్రెస్‌కు వేశారని భావించాం. అంటే కాంగ్రెస్ 2024 ఓట్లలో {E['M']:.1f} పాయింట్లు ముస్లిం ఓట్లు, {E['nm']:.1f} పాయింట్లు ముస్లిమేతర ఓట్లు.</p>"
        f"<table><tr><th>పరిస్థితి (Scenario)</th><th>BJP</th><th>కాంగ్రెస్</th><th>BRS</th><th>BJP ఆధిక్యం</th><th>గెలుపు</th></tr>{tr}</table>"
        +(REFS if (n!="Nirmal" or os.environ.get("NOHOW")) else "<div class=how><b>ఎలా లెక్కించాం:</b> [2023] వరుసల్లో 2023 ఫలితం మొదలు, కాంగ్రెస్ ఓట్లలో చెప్పిన శాతం BRS కు కలిపాం. [2024] వరుసల్లో 2024 ఫలితం మొదలు. కాంగ్రెస్ ఓట్లను “ముస్లిం భాగం”, “ముస్లిమేతర భాగం” గా విడదీశాం. ముస్లిమేతర భాగంలో చెప్పిన శాతం (50% లేదా 70%) BRS కు కలిపాం. ముస్లిం భాగాన్ని చెప్పిన నిష్పత్తిలో కాంగ్రెస్, BRS కు పంచాం. BJP శాతం మార్చలేదు. ఆధిక్యం = BJP − బలమైన ప్రత్యర్థి.</div>")
        +f"<p><b>స్థానికంగా BJP పై వ్యతిరేకత (Anti-incumbency) వస్తే:</b> BJP కి పడే ఓట్లలో 3, 5, 8, 10 శాతం బలమైన ప్రత్యర్థికి వెళ్తే:</p>"
        f"<table><tr><th>పరిస్థితి</th><th>వ్యతిరేకత లేకుండా</th><th>3% పోతే</th><th>5% పోతే</th><th>8% పోతే</th><th>10% పోతే</th><th>తట్టుకోగల గరిష్ఠ మార్పు (Break-even)</th></tr>{ar}</table>"
        +(REFA if (n!="Nirmal" or os.environ.get("NOHOW")) else "<div class=how><b>ఎలా లెక్కించాం:</b> ఒక శాతం ఓటు BJP నుండి ప్రత్యర్థికి వెళ్తే BJP కి ఒకటి తగ్గి, ప్రత్యర్థికి ఒకటి పెరుగుతుంది. ఆధిక్యం రెండు పాయింట్లు తగ్గుతుంది. కొత్త ఆధిక్యం = ఆధిక్యం − 2 × మార్పు. Break-even = ఆధిక్యం ÷ 2. 2023 అసెంబ్లీ వరుసలకు కూడా ఇదే వ్యతిరేకత వర్తింపజేశాం, ఎందుకంటే అసెంబ్లీ ఎన్నిక స్థానిక అభ్యర్థి మీద ఆధారపడుతుంది.</div>")
        +f"<div class=box><b>గెలుపు అవకాశం (Scenario probability):</b><br>• <b>2023 అసెంబ్లీ ఆధారంగా (అభ్యర్థి, స్థానిక వ్యతిరేకతతో): {pp(q8)}</b> (వ్యతిరేకత 0–8%), వ్యతిరేకత 12% వరకు అయితే {pp(q12)}.<br>• 2023–2024 మధ్య స్థాయి ఆధారంగా: {pp(p8)} (వ్యతిరేకత 0–8%), 12% వరకు అయితే {pp(p12)}.<br><span class=small>అసెంబ్లీ ఎన్నికకు మొదటి అంచనా ఎక్కువ నమ్మదగినది. ఇది సర్వే కాదు; వివరాలు విభాగం 2.5 లో.</span></div>")
    h+=interp(n,T,rows,p8)
    h+=resv(i,n,T)
    if n=='Nirmal': h+=subcaste_page(i)
    return h

def _scx(seat,al,cols,ix,C,mt,TS):
    nm=[k for k in C if k!='Muslim']
    tw=sorted(nm,key=lambda k:-C[k][ix['Nirmal']])[:3] if 'Nirmal' in cols else []
    rc=[m for m in cols if m!='Nirmal']
    ru=sorted(nm,key=lambda k:-sum(C[k][ix[m]] for m in rc))[:5]
    big=[k for k in nm if seat[k]>=0.01*TS and al[k]>0]
    hs=sorted(big,key=lambda k:-seat[k]/al[k])[:3]
    return f"పట్టణంలో {', '.join(tw)}; గ్రామీణంలో {', '.join(ru)} బలంగా ఉన్నారు. {', '.join(hs)} వంటి గుంపుల్లో ఎక్కువ భాగం ({', '.join(f'{seat[k]/al[k]*100:.0f}%' for k in hs)}) ఈ సీటులోకే వస్తుంది."
import json as _j
_SC=_j.load(open('/tmp/w/p21/subcaste.json'))
def subcaste_page(i):
    H=_SC['H']; C=_SC['C']; ix={m:H.index(m) for m in H}
    _map={'Narsapur G':'Narsapur_G','Nirmal Rural':'Nirmal_Rural'}
    cols=[_map.get(m,m) for m in NAMES['Nirmal'] if _map.get(m,m) in H]
    mt={m:sum(v[ix[m]] for v in C.values()) for m in cols}
    seat={k:sum(v[ix[m]] for m in cols) for k,v in C.items()}; al={k:sum(v) for k,v in C.items()}
    TS=sum(seat.values()); TA=sum(al.values())
    ks=sorted(C,key=lambda k:-seat[k]); top=ks[:22]; rest=ks[22:]
    tr=''
    for k in top:
        tr+=f"<tr><td>{k}</td>"+''.join(f"<td class=n>{C[k][ix[m]]/mt[m]*100:.1f}</td>" for m in cols)+f"<td class=n><b>{f(seat[k])}</b></td><td class=n><b>{seat[k]/TS*100:.1f}%</b></td><td class=n>{al[k]/TA*100:.1f}%</td><td class=n>{seat[k]/al[k]*100:.0f}%</td></tr>"
    rs=sum(seat[k] for k in rest); ra=sum(al[k] for k in rest)
    tr+=f"<tr><td>మిగతా {len(rest)} ఉప కులాలు</td>"+''.join(f"<td class=n>{sum(C[k][ix[m]] for k in rest)/mt[m]*100:.1f}</td>" for m in cols)+f"<td class=n>{f(rs)}</td><td class=n>{rs/TS*100:.1f}%</td><td class=n>{ra/TA*100:.1f}%</td><td class=n>{rs/ra*100:.0f}%</td></tr>"
    tr+=f"<tr style='background:#fff4ea'><td><b>మొత్తం ఓటర్లు</b></td>"+''.join(f"<td class=n><b>{f(mt[m])}</b></td>" for m in cols)+f"<td class=n><b>{f(TS)}</b></td><td class=n><b>100%</b></td><td class=n>{f(TA)}</td><td class=n>{TS/TA*100:.0f}%</td></tr>"
    hindu=[k for k in top if k!='Muslim'][:6]; h6=sum(seat[k] for k in hindu)/TS*100
    return (f"<h3 class=pb>{i}.6 ఉప కులాల విశ్లేషణ: కొత్త నిర్మల్ (AMR) సీటు</h3>"
      f"<table><tr><th rowspan=2>ఉప కులం</th><th colspan={len(cols)}>మండలంలో ఓటర్లలో %</th><th rowspan=2>కొత్త సీటులో ఓటర్లు</th><th rowspan=2>కొత్త సీటులో %</th><th rowspan=2>ఇప్పటి నిర్మల్ నియోజకవర్గంలో %</th><th rowspan=2>ఈ ఉప కులంలో కొత్త సీటులోకి వచ్చే భాగం</th></tr><tr>"+''.join(f"<th>{'నిర్మల్ పట్టణం' if m=='Nirmal' else m.replace('_',' ')}</th>" for m in cols)+f"</tr>{tr}</table>"
      "<div class=how><b>ఈ పట్టిక ఎలా తయారు చేశాం:</b><ul><li>మీరు ఇచ్చిన ఓటర్ల కుల ఫైల్ (Sub Caste షీట్) లో ప్రతి ఉప కులం 8 మండలాల్లో ఎలా పంచబడిందో శాతాలుగా ఉంది. ఆ శాతాలు అసలు సంఖ్యల నిష్పత్తులు కాబట్టి (ఉదా: 17 ÷ 24 = 70.83%), ప్రతి వరుసలో అన్ని శాతాలను పూర్ణ సంఖ్యలుగా మార్చే అతి చిన్న మొత్తాన్ని కనుగొని, ప్రతి మండలంలో ప్రతి ఉప కులం <b>అసలు ఓటర్ల సంఖ్య</b> తిరిగి పొందాం.</li>"
      f"<li><b>సరిచూసుకున్నాం:</b> ఇలా వచ్చిన మండల మొత్తాలు అదే ఫైల్‌లోని మండల ఓటర్ల మొత్తాలతో 99% సరిపోయాయి (ఉదా: నిర్మల్ పట్టణం {f(mt['Nirmal'])} vs ఫైల్‌లో 60,382). </li>"
      f"<li>కొత్త సీటు = {' + '.join('నిర్మల్ పట్టణం' if m=='Nirmal' else m.replace('_',' ') for m in cols)}."+(f" {', '.join(r['vname'] for r in dict(SEATS)['Nirmal'] if r['village'])} గ్రామం ఉప కులాల వివరాలు ఫైల్‌లో విడిగా లేవు, అందుకే చేర్చలేదు." if any(r['village'] for r in dict(SEATS)['Nirmal']) else "")+(" సీటు నుండి బయటకు వెళ్ళే గ్రామాలు కూడా ఫైల్‌లో విడిగా లేవు; మండలం మొత్తం లెక్కించాం." if any('తప్ప' in r['name'] for r in dict(SEATS)['Nirmal']) else "")+"</li>"
      "<li>చివరి కాలమ్: ఇప్పటి నిర్మల్ నియోజకవర్గంలోని ఆ ఉప కులం మొత్తం ఓటర్లలో ఎంత భాగం కొత్త సీటులోకి వస్తుందో.</li></ul></div>"
      f"<p><b>విశ్లేషణ:</b> కొత్త సీటులో ముస్లిం ఓటర్లు {seat['Muslim']/TS*100:.1f}% (ఇప్పటి నియోజకవర్గంలో {al['Muslim']/TA*100:.1f}%), ఎందుకంటే నిర్మల్ పట్టణంలోని ముస్లిం ఓటర్లలో దాదాపు అందరూ ఈ సీటులోకే వస్తారు. హిందూ ఉప కులాల్లో ఏ ఒక్కటీ 8% మించదు. పెద్ద ఆరు గుంపులు ({', '.join(hindu)}) కలిపి {h6:.1f}%. కాబట్టి ఈ సీటులో గెలుపు ఒక్క కులం మీద కాకుండా <b>పలు BC, OC, SC, ST ఉప కులాల కూటమి</b> మీద ఆధారపడుతుంది. "+_scx(seat,al,cols,ix,C,mt,TS)+" ఇది ప్రాథమిక అధ్యయనం; ఉప కులాల వారీ ఓటింగ్ సరళి క్షేత్ర స్థాయిలో ఇంకా లోతుగా పరిశీలించాలి.</p>")
def interp(n,T,rows,p8):
    rs=dict(SEATS)[n]; wm=[r for r in rs if not r['village']]
    hi=sorted(wm,key=lambda r:-r['y23'][2]); lo=hi[-1]
    y3=T['y23']; sec='BRS' if y3[0]>y3[1] else 'కాంగ్రెస్'
    t=f"ఈ సీటులో SC {T['sc']/T['pop']*100:.1f}%, ST {T['st']/T['pop']*100:.1f}%, ముస్లింలు సుమారు {mv(n,T):.1f}%. 2023 లో BJP కి బలమైన మండలాలు: "+', '.join(f"{r['name'].split(' (')[0]} ({r['y23'][2]:.0f}%)" for r in hi[:2])+f"; బలహీనమైనది: {lo['name'].split(' (')[0]} ({lo['y23'][2]:.0f}%). 2023 లో రెండో స్థానంలో {sec} ({max(y3[0],y3[1]):.1f}%)."
    if n=='Nirmal': t="నిర్మల్ పట్టణంలో ఓటర్లలో 45% ముస్లింలు; 2024 లో పట్టణంలో BJP 49.2, కాంగ్రెస్ 47.9: పోటీ దాదాపు సమానం. పట్టణంతో కలిసే గ్రామీణ మండలాల్లో BJP ఆధిక్యమే AMR ను ముందు ఉంచుతుంది. "+t
    if n=='Khanapur': t+=" జిల్లాలో BJP కి బలహీనమైన సీటు ఇదే; BRS పుంజుకుంటే చేజారే ప్రమాదం, ప్రత్యేక వ్యూహం అవసరం."
    m=rows[2][1]['m']
    t+=f" <b>అసెంబ్లీ (2023) ఆధారంగా:</b> కాంగ్రెస్ ఓట్లలో 70% BRS కు వెళ్తే BJP ఆధిక్యం {S(m)} పాయింట్లు"+(f", అంటే {m/2:.1f}% స్థానిక వ్యతిరేకత వరకు తట్టుకుంటుంది." if m>0 else ", అంటే వ్యతిరేకత లేకపోయినా ఓటమి.")
    return f"<p><b>విశ్లేషణ:</b> {t}</p>"
def resv(i,n,T):
    sc=T['sc']/T['pop']*100; st=T['st']/T['pop']*100
    k=SCRANK.index(n)+1; o2=SCRANK[1] if n==SCSEAT else SCSEAT
    if n==SCSEAT:
        tx=f"SC {sc:.1f}% – జిల్లాలో అత్యధికం. జిల్లాకు వచ్చే ఒక SC సీటు <b>ఇదే అయ్యే అవకాశం ఎక్కువ</b>. రెండో స్థానం {TE[o2]} ({STAT[o2]['sc']:.1f}%) తో తేడా {sc-STAT[o2]['sc']:.1f} పాయింట్లు, కాబట్టి 2027 Census తో మారవచ్చు."+(" SC అయితే ప్రస్తుత ఎమ్మెల్యే వేరే సీటు చూసుకోవాల్సి వస్తుంది." if n=='Mudhole' else "")
    elif n=='Nirmal': tx=f"SC {sc:.1f}% – జిల్లాలో {k}వ స్థానం (అత్యధికం {TE[SCSEAT]} {STAT[SCSEAT]['sc']:.1f}%). కాబట్టి <b>ఈ సీటు SC అయ్యే అవకాశం దాదాపు లేదు</b>."
    else: tx=f"SC {sc:.1f}% – జిల్లాలో {k}వ స్థానం. SC అయ్యే అవకాశం తక్కువ."
    if n==STSEAT: tx+=f" ST {st:.1f}% – జిల్లాలో అత్యధికం. "+("<b>ఇప్పుడు ఖానాపూర్ ST సీటు. కొత్త లెక్కలో నిర్మల్ జిల్లాకు ST సీటు రాకపోవచ్చు</b> (వాటా 0.43, కట్ ఆఫ్ 0.46); అప్పుడు ఈ సీటు జనరల్ అవుతుంది. జిల్లాకు ST సీటు వస్తే ఇదే ST అవుతుంది." if n=='Khanapur' else "జిల్లాకు ST సీటు వస్తే ఇదే ST అవుతుంది (మా లెక్కలో రాకపోవచ్చు).")
    else: tx+=f" ST {st:.1f}% – ST అవకాశం లేదు."
    return (f"<h3>{i}.5 రిజర్వేషన్ అవకాశం: SC, ST, మహిళ</h3><p>{tx}</p>"
            f"<p><b>మహిళా రిజర్వేషన్:</b> మూడో వంతు సీట్లు మహిళలకు (106వ రాజ్యాంగ సవరణ, 2023). ఏ సీటు అనే పద్ధతి ఇంకా ప్రకటించలేదు. ప్రతి సీటుకు సుమారు <b>33% అవకాశం</b> (మూడింటిలో ఒకటి). ఈ సీటులో మహిళలు సుమారు {f(T['fem'])} (అంచనా), SC మహిళలు {f(T['scf'])}, ST మహిళలు {f(T['stf'])} (ఖచ్చితం).</p>")
body=''.join(seat_block(i,n,rs) for i,(n,rs) in enumerate(SEATS,4))
# summary
srow=''
for n,rs in SEATS:
    T=tot(rs); M=mv(n,T)
    srow+=f"<tr><td><b>{TE[n]}</b>{' (AMR)' if n=='Nirmal' else ''}</td><td class=n>{f(T['pop'])}</td><td class=n>{S(T['y23'][2]-max(T['y23'][:2]))}</td><td class=n>{S(T['y24'][2]-max(T['y24'][:2]))}</td><td class=n>{S(scen(T,M,.5,.5)['m'])}</td><td class=n>{S(T['y23'][2]-T['y23'][0]-T['y23'][1])}</td><td class=n><b>{pp(prob23(T,8))}</b></td><td class=n>{pp(prob(T,M,8))}</td><td>{'SC అయ్యే అవకాశం' if n==SCSEAT else ('ST నుండి జనరల్ అయ్యే అవకాశం' if n=='Khanapur' else 'జనరల్')}</td></tr>"
CSS=open('/tmp/w/nd/build_nd.py').read(); css=CSS[CSS.index('<style>'):CSS.index('</style>')+8].replace('{{','{').replace('}}','}')
html=f"""<!doctype html><html><head><meta charset=utf-8>{css}<style>body{{font-size:9.6pt;line-height:1.5}} h2{{margin:4mm 0 2mm}} h3{{margin:3mm 0 1mm}} img.seat{{width:72%;display:block;margin:1mm auto}} img{{margin:1mm 0}} table{{font-size:8pt;margin:1.5mm 0}} th,td{{padding:0.8mm 1.2mm}} .how{{margin:1.5mm 0 2.5mm}} .cover{{height:auto;min-height:0;page-break-after:auto;display:block}}</style></head><body>
<div class=cover><h1>నిర్మల్ జిల్లా పునర్విభజన<br>Districting Plan #{PLAN}: వివరణాత్మక అధ్యయనం</h1>
<p class=sub>పార్టీ పెద్దలు, శ్రీ అల్లేటి మహేశ్వర్ రెడ్డి (AMR) గారి కోసం · డిసెంబర్ 2026</p>
<div class=box style="margin-top:8mm"><b>Plan #{PLAN} వల్ల లాభం: హైలైట్స్</b><ul>
<li>నిర్మల్ జిల్లాకు ఇప్పుడు 2½ సీట్లు; కొత్త పునర్విభజనతో <b>4 సీట్లు</b>. ఒక కొత్త సీటు (భైంసా) వస్తుంది.</li>
<li><b>AMR సీటు</b> ({AMRD}) – {AMRSRC}. BJP బలమైన గ్రామీణ మండలాలు పట్టణంతో కలుస్తాయి. 2023 లో {AL23:.0f} పాయింట్లు, 2024 లో {AL24:.0f} పాయింట్లు ఆధిక్యం.</li>
<li>2023 అసెంబ్లీ ఆధారంగా, స్థానిక వ్యతిరేకత కలిపి కూడా <b>AMR గెలుపు అవకాశం సుమారు {pp(Q['Nirmal'])}</b>; {SAFE}.</li>
<li>{_wintxt()}. ముస్లిం ఓట్లు కాంగ్రెస్, BRS మధ్య చీలితే BJP కి ఇంకా లాభం.</li>
<li>మండలాలు విడదీయకుండా, {NVT} మాత్రమే మారుస్తూ, ±10% జనాభా నియమం, జిల్లా సరిహద్దు నియమం పాటించే కూర్పు – కమిషన్ ముందు బలంగా నిలుస్తుంది.</li>
<li><b>జాగ్రత్తలు:</b> ఖానాపూర్ బలహీనం (2023 ఆధారంగా గెలుపు అవకాశం {pp(Q['Khanapur'])}; BRS పుంజుకుంటే చేజారవచ్చు); {TE[SCSEAT]} SC రిజర్వ్ అయ్యే అవకాశం; ఖానాపూర్ ST నుండి జనరల్ కావచ్చు.</li></ul></div>
<p class=small style="margin-top:4mm">ఇది ప్రాథమిక అధ్యయనం. జిల్లాకు 4 అసెంబ్లీ సీట్లు వస్తాయనే అంచనాతో, Plan #21 తర్వాత AMR కు అనుకూలమైన టాప్ 5 కూర్పుల్లో ఒకటైన Plan #{PLAN} ను ఇందులో వివరించాం. క్షేత్ర స్థాయి పరిశీలనతో ఇంకా లోతుగా విశ్లేషించాల్సి ఉంది.</p></div>
<h2>1. సారాంశం</h2>
<ul><li>రాష్ట్రంలో 182 అసెంబ్లీ సీట్లు అయితే, నిర్మల్ జిల్లాకు <b>4 సీట్లు</b> (ఇప్పుడు 2 పూర్తి + ఖానాపూర్ లో భాగం). కొత్త నియమం: నియోజకవర్గం జిల్లా సరిహద్దు దాటకూడదు.</li>
<li>Plan #{PLAN} లో <b>కొత్త నిర్మల్ (AMR) సీటు = {AMRD}</b>. {AMRSRC}.</li>
<li>మిగతా మూడు: <b>భైంసా</b> (కొత్త సీటు), <b>ముధోల్</b>, <b>ఖానాపూర్</b> (ఇప్పుడు జిల్లా బయట ఉన్న 4 మండలాలు లేకుండా).</li>
<li>{_wintxt()}. త్రిముఖ పోటీలో (BRS పుంజుకుని, ముస్లిం ఓట్లు చీలితే) BJP కి ఇంకా అనుకూలం. ప్రమాదం: ప్రతిపక్షం ఏకమవడం, BJP సొంత ఓటు తగ్గడం. ఖానాపూర్ బలహీనమైన సీటు (2023 ఆధారంగా గెలుపు అవకాశం {pp(Q['Khanapur'])}).</li></ul>
<table><tr><th>కొత్త సీటు</th><th>జనాభా</th><th>BJP ఆధిక్యం 2023</th><th>2024</th><th>త్రిముఖ (BRS 50%, ముస్లిం 50:50)</th><th>ప్రతిపక్షం ఏకమైతే</th><th>గెలుపు అవకాశం (2023 అసెంబ్లీ ఆధారం)</th><th>గెలుపు అవకాశం (2023–24 మధ్య)</th><th>రిజర్వేషన్</th></tr>{srow}</table>
<p class=small>ఆధిక్యం = BJP శాతం − బలమైన ప్రత్యర్థి శాతం (పాయింట్లలో). గెలుపు అవకాశం ఎలా లెక్కించామో విభాగం 2.5 లో.</p>

<h2>2. Methodology: ఎలా చేశాం</h2>
<h3>2.1 నియమాలు (Delimitation rules)</h3>
<ul><li><b>సీట్ల సంఖ్య:</b> తెలంగాణ 182 సీట్లు, 2011 జనాభా ఆధారం. రాష్ట్ర జనాభా 3,50,03,674 ÷ 182 = ఒక్కో సీటుకు సగటు <b>1,92,328</b>.</li>
<li><b>±10% పరిధి:</b> ప్రతి సీటు 1,73,095 నుండి 2,11,561 మధ్య ఉండాలి. 2007-08 ఉమ్మడి AP పునర్విభజన పత్రాల్లో ఇదే పరిధి వాడారు.</li>
<li><b>జిల్లా సరిహద్దు:</b> నియోజకవర్గం జిల్లా దాటకూడదు. నిర్మల్ జిల్లా జనాభా 7,09,418 ÷ 1,92,328 = 3.69, అంటే <b>4 సీట్లు</b>.</li>
<li><b>Delimitation Act 2002, సెక్షన్ 9:</b> నియోజకవర్గం ఒకే ముక్కగా (contiguous, compact) ఉండాలి; మండలాలు వీలైనంత వరకు విడదీయకూడదు; SC సీటు SC శాతం ఎక్కువ ఉన్నచోట, ST సీటు ST శాతం ఎక్కువ ఉన్నచోట.</li></ul>
<h3>2.2 Districting Plan అంటే, ఈ కూర్పు ఎందుకు</h3>
<p>జిల్లాలోని 19 మండలాలను 4 గుంపులుగా చేసే, పై నియమాలు పాటించే అన్ని కూర్పులనూ (Districting Plans) వెతికాం. మొత్తం 90 కూర్పులు వచ్చాయి. ఉత్తమమైన Plan #21 ను విడిగా వివరించాం. మిగతా వాటిలో మూడు షరతులతో టాప్ 5 ఎంచుకున్నాం: <b>(1)</b> AMR సీటు 2023 ఆధారంగా, స్థానిక వ్యతిరేకత కలిపి కూడా 80% పైగా గెలుపు అవకాశం; <b>(2)</b> మిగతా సీట్లలో గెలిచే అవకాశం; <b>(3)</b> కమిషన్ ఒప్పుకునేలా: మండలాలు పూర్తిగా, 3 గ్రామాల కంటే ఎక్కువ మార్చకూడదు, ప్రతి సీటు నిజమైన మ్యాప్‌లో ఒకే ముక్కగా ఉండాలి, సీట్ల ఆకారం కుదురుగా (compactness 0.55 పైగా; 1 అంటే పూర్తిగా గుండ్రం). Plan #{PLAN} ఈ టాప్ 5 లో ఒకటి (compactness {COMPV}). {vtxt()}</p><p>{PNOTE}</p>
<h3>2.3 డేటా ఎక్కడి నుండి</h3>
<ul><li><b>జనాభా, SC, ST (పురుష/మహిళతో):</b> Census 2011 గ్రామాల వారీ డేటా (మీరు ఇచ్చిన ఫైల్).</li><li><b>ముస్లిం:</b> Census 2011 మతాల వారీ (పట్టణం ఖచ్చితం, గ్రామీణ అంచనా); AMR సీటుకు మీరు ఇచ్చిన ఓటర్ల కుల ఫైల్.</li><li><b>ఓట్లు:</b> Form 20 (2023 అసెంబ్లీ, 2024 లోక్‌సభ), మండలాల వారీగా.</li><li><b>మ్యాప్‌లు:</b> తెలంగాణ మండల సరిహద్దుల మ్యాప్.</li></ul>
<h3>2.4 కొత్త సీటు ఓటు శాతం ఎలా (Population-weighted aggregation)</h3>
<p>కొత్త సీటుకు ఇంకా ఎన్నిక జరగలేదు. అందుకే సీటులో కలిసే ప్రతి మండల శాతాన్ని దాని జనాభాతో గుణించి, కూడి, సీటు జనాభాతో భాగించాం. పెద్ద మండలానికి ఎక్కువ weight. ప్రస్తుత నియోజకవర్గాలపై పరీక్షిస్తే అధికారిక ఫలితానికి 1–2 పాయింట్ల తేడాలోనే (ఉదా: 2023 నిర్మల్ మా లెక్క BJP 53.6, అధికారికం 54.0).</p>
<h3>2.5 రాజకీయ పరిస్థితుల Model, గెలుపు అవకాశం</h3>
<p><b>Model పేరు:</b> Vote-transfer scenario model + Monte Carlo simulation. సరళంగా: “ఓట్లు ఒక పార్టీ నుండి మరో పార్టీకి ఇంత మారితే ఫలితం ఏమవుతుంది” అని లెక్కించడం.</p>
<p><b>రెండు ఆధారాలు ఎందుకు:</b> 2024 లోక్‌సభ ఎన్నికలో జాతీయ అంశాలు, మోదీ ప్రభావం ఎక్కువ; అభ్యర్థి పాత్ర తక్కువ. 2023 అసెంబ్లీ ఎన్నిక స్థానిక అభ్యర్థి, స్థానిక సమస్యల మీద ఆధారపడుతుంది. రాబోయేది అసెంబ్లీ ఎన్నిక కాబట్టి <b>2023 ఆధారిత లెక్కే ప్రధాన అంచనా</b>; 2024 ఆధారిత లెక్క అనుకూల పరిస్థితిని చూపుతుంది. Anti-incumbency రెండింటికీ వర్తింపజేశాం.</p><ol><li><b>మొదలు 2023 లేదా 2024 ఫలితం.</b> BJP శాతం అలాగే ఉంచాం.</li>
<li><b>BRS పుంజుకోవడం:</b> ముస్లిమేతర కాంగ్రెస్ ఓటర్లలో 50% లేదా 70% BRS కు. (ఇప్పుడు కాంగ్రెస్ ప్రభుత్వంపై వ్యతిరేకత ఉంది.)</li>
<li><b>ముస్లిం ఓట్లు:</b> సీటులో ముస్లిం ఓటర్ల శాతంలో 90% 2024 లో కాంగ్రెస్‌కు పడ్డాయని భావించాం. ఆ ఓట్లను కాంగ్రెస్:BRS = 100:0 (పూర్తిగా కాంగ్రెస్), 70:30, 50:50, 0:100 (పూర్తిగా BRS) గా పంచి చూశాం.</li>
<li><b>Anti-incumbency:</b> BJP ఓట్లలో 3, 5, 8, 10% బలమైన ప్రత్యర్థికి.</li>
<li><b>కఠిన పరీక్ష:</b> ప్రతిపక్షం మొత్తం ఏకమైతే.</li></ol>
<p><b>గెలుపు అవకాశం (Scenario probability) ఎలా:</b> పై అంశాలు ఏ స్థాయిలో ఉంటాయో ముందే తెలియదు. అందుకే ప్రతి అంశానికి ఒక పరిధి పెట్టి, ఆ పరిధిలో యాదృచ్ఛికంగా (random) విలువలు తీసుకుని 40,000 సార్లు లెక్కించాం. <b>(1) 2023 అసెంబ్లీ ఆధారం (ప్రధానం):</b> 2023 ఫలితం మొదలు; కాంగ్రెస్ ఓట్లలో 0–80% BRS కు; anti-incumbency 0–8% (రెండో లెక్కలో 12%); మా లెక్క తప్పు ±2 పాయింట్లు. <b>(2) 2023–2024 మధ్య:</b></p>
<ul><li>BJP ఓటు: 2024 స్థాయి నుండి 2023 స్థాయి మధ్య ఎక్కడైనా (తగ్గిన ఓటు BRS కు).</li><li>కాంగ్రెస్ ముస్లిమేతర ఓట్లు BRS కు: 30% నుండి 80% మధ్య.</li><li>ముస్లిం ఓట్లు BRS కు: 0% నుండి 100% మధ్య.</li><li>Anti-incumbency: 0 నుండి 8% (రెండో లెక్కలో 12%).</li><li>మా లెక్కలోని తప్పు: సుమారు ±2 పాయింట్లు (Form 20 పరీక్షలో వచ్చిన తేడా).</li></ul>
<p>40,000 లెక్కల్లో BJP ఎన్నిసార్లు ముందు ఉందో ఆ శాతమే “గెలుపు అవకాశం”. <b>ఇది సర్వే లేదా అభిప్రాయ సేకరణ కాదు.</b> మేము పెట్టిన పరిధులు సరైనవైతేనే ఈ శాతం అర్థవంతం. అభ్యర్థి, పొత్తులు, ప్రచారం వంటివి ఇందులో లేవు.</p>
<h3>2.6 SC, ST, మహిళా రిజర్వేషన్ ఎలా</h3>
<ul><li><b>SC:</b> రాష్ట్రంలో SC లు 15.45% → 182 లో 28 సీట్లు. ఒక SC సీటుకు 1,93,171 SC జనాభా. నిర్మల్ జిల్లా SC 1,08,085 ÷ 1,93,171 = 0.56. కట్ ఆఫ్ 0.53 కాబట్టి <b>జిల్లాకు 1 SC సీటు</b> (2008 పద్ధతి: Largest remainder). జిల్లాలో SC శాతం ఎక్కువ ఉన్న సీటు SC అవుతుంది.</li>
<li><b>ST:</b> రాష్ట్రంలో ST లు 9.08% → 17 సీట్లు. ఒక ST సీటుకు 1,86,938 ST జనాభా. నిర్మల్ ST 80,576 ÷ 1,86,938 = 0.43. చివరి ST సీటు 0.46 (ములుగు, సంగారెడ్డి) వద్ద ఆగుతుంది. కాబట్టి <b>జిల్లాకు ST సీటు రాకపోవచ్చు</b>; తేడా చాలా స్వల్పం.</li>
<li><b>మహిళ:</b> 182 లో మూడో వంతు (60 లేదా 61) సీట్లు మహిళలకు, SC/ST సీట్లలో కూడా మూడో వంతు. ఏ సీటు అనే పద్ధతి పార్లమెంట్ చట్టం ద్వారా ఇంకా నిర్ణయించాల్సి ఉంది; ప్రతి పునర్విభజన తర్వాత మారుతుంది (rotation). కాబట్టి ఏ సీటుకైనా సుమారు 33% అవకాశం.</li></ul>

<h2 class=pb>3. జిల్లా మ్యాప్: ఇప్పుడు ఎలా ఉంది, Plan #{PLAN} తో ఎలా మారుతుంది</h2>
<img style='width:90%;display:block;margin:1mm auto' src='{OUTD}mapA1.jpg'>
<table><tr><th>ప్రస్తుత నియోజకవర్గం</th><th>మండలాలు</th><th>జనాభా</th><th>కొత్త సగటు 1,92,328 కంటే</th><th>SC</th><th>ST</th></tr>{prow}</table>
<p class=small>ఇప్పటి నియోజకవర్గాలు 2,87,000 నుండి 3,01,000 మంది (2011 లెక్క). 182 సీట్లు వస్తే ఒక్కో సీటు సగటు 1,92,328 మాత్రమే; అందుకే జిల్లాలో సీట్లు పెరుగుతాయి. ప్రస్తుత ఖానాపూర్ (ST) నియోజకవర్గం జిల్లా బయట ఉన్న 4 మండలాలను కూడా కలుపుకుంది. కొత్త నియమంతో అవి విడిపోయి ఆదిలాబాద్, మంచిర్యాల జిల్లాల సీట్లలోకి వెళ్తాయి.</p>
<img style='width:90%;display:block;margin:1mm auto' src='{OUTD}mapA2.jpg'>
<h3>ఏ మండలం ఏ సీటుకు</h3><div class=how><b>సరళంగా:</b><br>{_simple()}</div>
<table><tr><th>మండలం / గ్రామం</th><th>ఇప్పటి నియోజకవర్గం</th><th>కొత్త నియోజకవర్గం (Plan #{PLAN})</th><th>జనాభా</th></tr>{trow}</table>

{body}
<h2>8. పరిమితులు (Limitations)</h2>
<ul><li>2011 జనాభా వాడాం. 2027 Census తో సీట్ల సంఖ్య, సరిహద్దులు, SC/ST వాటాలు మారవచ్చు.</li>
<li>ఓట్లు మండల స్థాయిలోనే. ఒకే మండలంలో గ్రామం గ్రామానికీ తేడా ఉంటుంది. {'; '.join(f'{v} గ్రామానికి {m} మండల శాతం' for v,m in VN)} వాడాం.</li>
<li>మండల వారీ మొత్తం పురుష/మహిళ సంఖ్యలు జిల్లా నిష్పత్తితో అంచనా. ముస్లిం గ్రామీణ సంఖ్యలు అంచనా.</li>
<li>ముస్లిం ఓటర్లు 2024 లో 90% కాంగ్రెస్‌కు వేశారని, ఇతరులంత శాతం ఓటేస్తారని భావించాం.</li>
<li>2024 లోక్‌సభ ఓటు అసెంబ్లీ ఓటుకు సమానం కాదు. అందుకే 2023 స్థాయి కఠిన పరీక్ష కూడా చూపాం.</li>
<li>గెలుపు అవకాశం ఒక scenario లెక్క, సర్వే కాదు. అభ్యర్థి, పొత్తులు, కొత్త పార్టీలు, ప్రచారం ఇందులో లేవు.</li>
<li>కమిషన్ ఈ కూర్పునే తీసుకుంటుందనే హామీ లేదు. ఇది మనం కమిషన్ ముందు సూచించగల ఒక బలమైన, నియమాలకు లోబడిన కూర్పు మాత్రమే. ఇంకా లోతుగా విశ్లేషించాలి.</li></ul>
</body></html>"""
open(OUTD+'report.html','w').write(html); print('ok')
