import sys,base64; sys.path.insert(0,'/mnt/project-files/nirmal-six-plans')
from data6 import PLANS,ORDER,VIL,parts,shares,F,POP
D='/tmp/w/six/'
TE={'Nirmal':'నిర్మల్','Bhainsa':'భైంసా','Mudhole':'ముధోల్','Khanapur':'ఖానాపూర్'}
NM=lambda m:{'Kaddampeddur':'Kaddam','Nirmal':'Nirmal Town','Narsapur G':'Narsapur (G)'}.get(m,m)
def img(f): return 'data:image/jpeg;base64,'+base64.b64encode(open(D+f,'rb').read()).decode()
def fmt(n): 
    s=str(int(round(n))); 
    if len(s)<=3: return s
    h,t=s[:-3],s[-3:]; out=''
    while len(h)>2: out=','+h[-2:]+out; h=h[:-2]
    return h+out+','+t
def lead(v): 
    l=v[2]-max(v[0],v[1]); who='కాంగ్రెస్' if v[1]>v[0] else 'BRS'
    return l,who
def mandal_text(pl,s,rows):
    P=PLANS[pl]; out=[]
    for lab,m,p,isv in rows:
        if isv: out.append(f"{lab.split(' village')[0]} గ్రామం ({NM(m)} నుండి)")
        else:
            gone=[v for v,to in P['moves'] if VIL[v][0]==m and to!=s]
            out.append(NM(m)+(f" ({', '.join(gone)} గ్రామం తప్ప)" if gone else ''))
    return ', '.join(out)
CSS='''@font-face{font-family:T;src:url(file:///root/.fonts/NotoSansTelugu-Regular.ttf);font-weight:400}
@font-face{font-family:T;src:url(file:///root/.fonts/NotoSansTelugu-Bold.ttf);font-weight:700}
body{font-family:T,sans-serif;font-size:10.5pt;line-height:1.5;color:#1a1a1a;margin:0}
h1{font-size:17pt;margin:0 0 1mm}h2{font-size:14pt;margin:0 0 1.5mm;color:#7a2e0e;border-bottom:2px solid #c55a11;padding-bottom:1mm}
h3{font-size:11pt;margin:2.5mm 0 1mm}
.page{page-break-after:always}.page:last-child{page-break-after:auto}
img{width:100%;display:block;margin:1mm 0}
table{border-collapse:collapse;width:100%;font-size:10pt;margin:1mm 0}
th,td{border:1px solid #bbb;padding:1.2mm 1.6mm;vertical-align:top}th{background:#f3e3d6;text-align:center}
td.n{text-align:right;white-space:nowrap}td.b{font-weight:700;white-space:nowrap}
.tight td,.tight th{padding:.5mm 1.4mm;font-size:9pt}
.bjp{background:#fde9d9}.box{background:#f7f7f7;border-left:4px solid #c55a11;padding:2mm 3mm;margin:2mm 0;font-size:9.8pt}
.mv{color:#c00000;font-weight:700}.small{font-size:9pt;color:#444}
.sw{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:middle}
'''
SW={'Nirmal':'#e06666','Bhainsa':'#45a589','Mudhole':'#f1c232','Khanapur':'#93c47d'}
H=[f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>']
# page 1
H.append(f'''<div class="page"><h1>నిర్మల్ జిల్లా: ప్రస్తుత నియోజకవర్గాలు, 6 కొత్త కూర్పులు</h1>
<div class="small">మ్యాప్స్, Form 20 ఓట్ల విశ్లేషణ · ప్రాథమిక అధ్యయనం · డిసెంబర్ 2026</div>
<h2 style="margin-top:4mm">1. ప్రస్తుత నియోజకవర్గాల మ్యాప్ (2008 పునర్విభజన)</h2>
<img src="{img('present.jpg')}">
<table><tr><th>ప్రస్తుత నియోజకవర్గం</th><th>మండలాలు</th></tr>
<tr><td class=b>నిర్మల్</td><td>Nirmal Town, Nirmal Rural, Sarangapur, Soan, Dilawarpur, Laxmanchanda, Mamda + Narsapur (G) లో కొంత భాగం</td></tr>
<tr><td class=b>ముధోల్</td><td>Mudhole, Basar, Bhainsa, Kubeer, Kuntala, Lokeshwaram, Tanoor + Narsapur (G) లో కొంత భాగం</td></tr>
<tr><td class=b>ఖానాపూర్ (ST)</td><td>నిర్మల్ జిల్లా నుండి: Khanapur, Kaddam, Pembi, Dasturabad. జిల్లా బయట నుండి: Inderavelly, Sirikonda, Utnur (ఆదిలాబాద్ జిల్లా), Jannaram (మంచిర్యాల జిల్లా)</td></tr></table>
<div class="box"><b>కొత్త సీట్ల ఓటు శాతం ఎలా లెక్కించాం:</b> కొత్త సీట్లకు ఇంకా ఎన్నిక జరగలేదు. అందుకే Form 20 (2023 అసెంబ్లీ, 2024 లోక్‌సభ) నుండి ప్రతి మండలంలో ఒక్కో పార్టీకి వచ్చిన ఓటు శాతం తీసుకున్నాం. కొత్త సీటులో కలిసే ప్రతి మండల శాతాన్ని ఆ మండల జనాభాతో గుణించి, అన్నీ కూడి, సీటు మొత్తం జనాభాతో భాగించాం (population-weighted సగటు). పెద్ద మండలానికి ఎక్కువ weight వస్తుంది. ఒక గ్రామం మారితే, ఆ గ్రామానికి దాని మండల శాతమే వాడాం. ఇదే పద్ధతిని ప్రస్తుత నియోజకవర్గాలపై పరీక్షిస్తే అధికారిక ఫలితానికి 1–2 పాయింట్ల తేడాలోనే వచ్చింది.<br>
<b>BJP ఆధిక్యం</b> = BJP శాతం − బలమైన ప్రత్యర్థి శాతం (పాయింట్లలో). జనాభా: Census 2011.</div></div>''')
SUM=[]
for idx,pl in enumerate(ORDER):
    pr=parts(pl); P=PLANS[pl]
    mv=''
    if P['moves']:
        items=[]
        for k,(v,to) in enumerate(P['moves']):
            m,p=VIL[v]; items.append(f'<span class=mv>★{k+1}</span> {v} గ్రామం ({fmt(p)} మంది) – {NM(m)} మండలం నుండి కొత్త {TE[to]} సీటుకు')
        mv='<div class="small"><b>మారే గ్రామాలు (మ్యాప్‌లో ఎర్ర నక్షత్రం, సుమారు స్థానం):</b> '+' · '.join(items)+'</div>'
    t1=['<table><tr><th>కొత్త సీటు</th><th>మండలాలు</th><th>జనాభా</th></tr>']
    t2=['<table><tr><th rowspan=2>కొత్త సీటు</th><th colspan=5>2023 అసెంబ్లీ (ఓటు %)</th><th colspan=5>2024 లోక్‌సభ (ఓటు %)</th></tr><tr>'+'<th>BJP</th><th>కాంగ్రెస్</th><th>BRS</th><th>ఇతరులు</th><th>BJP ఆధిక్యం</th>'*2+'</tr>']
    srow={}
    for s,rows in pr.items():
        a,T=shares(rows,'y23'); b,_=shares(rows,'y24')
        t1.append(f'<tr><td class=b><span class=sw style="background:{SW[s]}"></span>{TE[s]}</td><td>{mandal_text(pl,s,rows)}</td><td class=n>{fmt(T)}</td></tr>')
        cells=''
        for v in (a,b):
            l,w=lead(v)
            cells+=f'<td class="n bjp b">{v[2]:.1f}</td><td class=n>{v[1]:.1f}</td><td class=n>{v[0]:.1f}</td><td class=n>{v[3]:.1f}</td><td class="n b">{l:+.1f}</td>'
        t2.append(f'<tr><td class=b>{TE[s]}</td>{cells}</tr>')
        srow[s]=(lead(a)[0],lead(b)[0],lead(a)[1])
    t1.append('</table>'); t2.append('</table>')
    SUM.append((pl,srow))
    # who is second
    sec=[f"{TE[s]} లో {w}" for s,(x,y,w) in srow.items()]
    H.append(f'''<div class="page"><h2>{idx+2}. కూర్పు #{pl}</h2>
<img src="{img(f'plan{pl}.jpg')}">{mv}
<h3>సీట్లు, మండలాలు</h3>{''.join(t1)}
<h3>Form 20 విశ్లేషణ: కొత్త సీట్లలో పార్టీల ఓటు శాతం</h3>{''.join(t2)}
<div class="small">2023 లో రెండో స్థానం: {', '.join(sec)}. 2024 లో అన్ని సీట్లలో రెండో స్థానం కాంగ్రెస్.</div></div>''')
# comparison page
n=len(ORDER)+2
rows=''.join(f"<tr><td class=b>{TE[s]}</td>"+''.join(f"<td class=n>{dict(srow)[s][0]:+.1f}</td>" for pl,srow in SUM)+"</tr>" for s in TE)
rows2=''.join(f"<tr><td class=b>{TE[s]}</td>"+''.join(f"<td class=n>{dict(srow)[s][1]:+.1f}</td>" for pl,srow in SUM)+"</tr>" for s in TE)
hdr='<tr><th>కొత్త సీటు</th>'+''.join(f'<th>#{pl}</th>' for pl,_ in SUM)+'</tr>'
mrows=''.join(f"<tr><td>{NM(m)}</td><td class=n>{fmt(POP[m])}</td><td class='n bjp b'>{F[m]['y23'][2]:.1f}</td><td class=n>{F[m]['y23'][1]:.1f}</td><td class=n>{F[m]['y23'][0]:.1f}</td><td class='n bjp b'>{F[m]['y24'][2]:.1f}</td><td class=n>{F[m]['y24'][1]:.1f}</td><td class=n>{F[m]['y24'][0]:.1f}</td></tr>" for m in sorted(POP,key=lambda m:NM(m)))
H.append(f'''<div class="page"><h2>{n}. ఆరు కూర్పుల పోలిక: BJP ఆధిక్యం (పాయింట్లలో)</h2>
<h3>2023 అసెంబ్లీ ఆధారంగా</h3><table>{hdr}{rows}</table>
<h3>2024 లోక్‌సభ ఆధారంగా</h3><table>{hdr}{rows2}</table>
<h3>ఆధారం: మండలాల వారీ Form 20 ఓటు శాతం</h3>
<table class=tight><tr><th rowspan=2>మండలం</th><th rowspan=2>జనాభా (2011)</th><th colspan=3>2023 అసెంబ్లీ</th><th colspan=3>2024 లోక్‌సభ</th></tr>
<tr><th>BJP</th><th>కాంగ్రెస్</th><th>BRS</th><th>BJP</th><th>కాంగ్రెస్</th><th>BRS</th></tr>{mrows}</table>
<div class="small">Narsapur (G) రెండు నియోజకవర్గాల్లో ఉన్నందున, దాని శాతం రెండు భాగాల Form 20 కలిపి లెక్కించాం.</div></div></body></html>''')
open(D+'report.html','w').write(''.join(H))
print('ok')
