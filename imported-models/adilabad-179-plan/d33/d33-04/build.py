import sys,os,io,contextlib; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    from seatsC import *
    ns={}; exec(open('/tmp/w/n78/build.py').read().split("r7,r8=")[0],ns)
os.chdir('/tmp/w/k4')
import pickle, openpyxl
from PIL import Image
X,CSS,inr,TE,img=ns['X'],ns['CSS'],ns['inr'],ns['TE'],ns['img']
d=pickle.load(open('/tmp/w/n4s/d4.pkl','rb')); a=d['S'][3]; AV=d['AV']; MK=d['MK']; U=d['units']
ws=openpyxl.load_workbook('/tmp/x/ec2f0d4e-f275-40ee-9a2c-b71ee65e2cac.xlsx',read_only=True)['Compleate Dist']
MALL={r[7]:(r[9] or 0,r[10] or 0,r[13] or 0) for r in ws.iter_rows(values_only=True) if r[6]=='Mamda'}
rest=[k for k in MALL if k not in MK]
rows=''
for m in a['mandals']:
    if m in U: p,sc,st,mu=U[m]
    else: p,sc,st,mu=POP[m],SC[m],ST[m],MUS[m]
    s1,s2,s3=sc/p*100,st/p*100,mu/p*100
    nm={'Mamda (11 to Khanapur)':'మామడ – 11 గ్రామాలు'}.get(m,TE.get(m,m))
    rows+=f"<tr><td{' style=\"background:#fff3c4\"' if '(' in m else ''}>{nm}</td><td>నిర్మల్</td><td>{inr(p)}</td><td>{inr(sc)}</td><td>{s1:.1f}</td><td>{inr(st)}</td><td>{s2:.1f}</td><td>{inr(mu)}</td><td>{s3:.1f}</td><td>{100-s1-s2-s3:.1f}</td></tr>"
s1,s2,s3=a['sc']/a['pop']*100,a['st']/a['pop']*100,a['mus']/a['pop']*100
rows+=f"<tr style='font-weight:bold;background:#e9eef7'><td>ఖానాపూర్ సీటు మొత్తం</td><td></td><td>{inr(a['pop'])}</td><td>{inr(a['sc'])}</td><td>{s1:.2f}</td><td>{inr(a['st'])}</td><td>{s2:.1f}</td><td>{inr(a['mus'])}</td><td>{s3:.1f}</td><td>{100-s1-s2-s3:.1f}</td></tr>"
im=Image.open('/tmp/w/n4s/map_D33-04.jpg'); w,h=im.size; im.crop((int(w*.42),int(h*.2),w,int(h*.8))).save('crop.jpg',quality=90)
ss=sorted(d['S'],key=lambda s:-s['sc']/s['pop'])
NMS={'AMR (Dilawarpur–Sarangapur)':'AMR సీటు','Bhainsa–Mudhole':'భైంసా–ముధోల్','Nirmal Town':'నిర్మల్ టౌన్','Khanapur':'ఖానాపూర్'}
rk=''.join(f"<tr{' style=\"background:#fff3c4\"' if s is a else ''}><td>{i+1}</td><td>{NMS[s['name']]}</td><td>{s['sc']/s['pop']*100:.2f}%</td><td>{s['st']/s['pop']*100:.1f}%</td><td>{'SC' if i==0 else 'జనరల్'}</td></tr>" for i,s in enumerate(ss))
def vt(names):
    t='<table class=cmp style="font-size:8.2pt"><tr><th>గ్రామం</th><th>జనాభా</th><th>SC</th><th>SC %</th><th>ST</th></tr>'
    P=S_=T=0
    for n in sorted(names):
        p,s,st=MALL[n]; P+=p;S_+=s;T+=st
        t+=f"<tr><td>{n}</td><td>{inr(p)}</td><td>{inr(s)}</td><td>{(s/p*100 if p else 0):.1f}</td><td>{inr(st)}</td></tr>"
    return t+f"<tr style='font-weight:bold'><td>మొత్తం ({len(names)})</td><td>{inr(P)}</td><td>{inr(S_)}</td><td>{S_/P*100:.1f}</td><td>{inr(T)}</td></tr></table>"
H=[f'''<div class="pg txt" style="padding:6mm 9mm;font-size:9.4pt;line-height:1.45">{X}<h1 style="font-size:15pt">D33-04: ఖానాపూర్ (SC) సీటు – పూర్తి వివరాలు</h1>
<div class=sub>ప్రాథమిక అధ్యయనం · 8 డిసెంబర్ 2026 · 179 సీట్ల లెక్క, 33 జిల్లాలు · నిర్మల్ జిల్లా 4 సీట్లు, సగటు 1,77,354 (±10% = 1,59,619–1,95,090)</div>
<div class=box style="margin:4px 0"><b>ఖానాపూర్ సీటు:</b> ఖానాపూర్, కడెం, దస్తురాబాద్, పెంబి, లక్ష్మణచాంద మొత్తం మండలాలు + మామడ మండలంలోని 11 గ్రామాలు. జనాభా <b>{inr(a['pop'])}</b> (జిల్లా సగటు కంటే {(a['pop']/AV-1)*100:+.1f}%; పరిధి కింది అంచు 1,59,619 కంటే 3,102 ఎక్కువ). SC <b>{s1:.2f}%</b> – నిర్మల్ జిల్లాలో అత్యధికం, కాబట్టి జిల్లాకు వచ్చే 1 SC సీటు ఇదే (<b>SC</b>). రెండో స్థానం AMR, భైంసా సీట్లు 16.35% – తేడా 1.05 పాయింట్లు.</div>
<table class=cmp style="font-size:9pt"><tr><th>మండలం</th><th>జిల్లా</th><th>జనాభా</th><th>SC</th><th>SC %</th><th>ST</th><th>ST %</th><th>ముస్లిం (అంచనా)</th><th>ముస్లిం %</th><th>మిగతా OBC+OC %</th></tr>{rows}</table>
<div class=sm>SC + ST + ముస్లిం + మిగతా OBC+OC = 100%. ముస్లిం = పాత తహసీల్ శాతం × గ్రామ జనాభా (అంచనా). మామడ భాగం గ్రామాల 2011 జనగణన అంకెల నుండి. ఓట్ల అంచనా AMR సీటుకు మాత్రమే ఇస్తున్నాం (బూత్ స్థాయి విశ్లేషణ ఇంకా చేయలేదు).</div>
<div style="display:flex;gap:5mm;margin-top:5px"><div style="flex:1"><b>నిర్మల్ జిల్లాలో SC శాతం వరుస</b><table class=cmp style="font-size:9pt"><tr><th>#</th><th>సీటు</th><th>SC %</th><th>ST %</th><th>రిజర్వేషన్</th></tr>{rk}</table></div>
<div style="flex:1" class=box><b>ఎందుకు ఈ సీటు SC:</b> దస్తురాబాద్ (26.7%), కడెం (18.6%), లక్ష్మణచాంద (18.0%) SC ఎక్కువ ఉన్న మండలాలు. మామడ మండలం మొత్తం SC 12.7% మాత్రమే – అందుకే మామడ మొత్తం కాకుండా SC ఎక్కువ ఉన్న కోరటికల్ (24.4%), కమల్‌కోట్ (30.6%), దిమ్మదుర్తి (21.6%), బండల్ ఖానాపూర్ (28.5%) వంటి 11 గ్రామాలే ఈ సీటులో. ఈ గ్రామాలు ఖానాపూర్, లక్ష్మణచాంద మండలాలను కలుపుతాయి (ఖానాపూర్, లక్ష్మణచాంద నేరుగా ఆనుకోవు).</div></div></div>''',
f'''<div class="pg txt" style="padding:5mm 8mm;font-size:9pt;line-height:1.4">{X}<h2>ఖానాపూర్ సీటు మ్యాప్, మామడ గ్రామాలు, జాగ్రత్తలు</h2><div style="display:flex;gap:5mm"><img src="{img('/tmp/w/k4/crop.jpg')}" style="width:150mm;border:1px solid #ccc;align-self:flex-start"><div style="flex:1;display:flex;gap:3mm"><div style="flex:1">
<b style="color:#b00">మామడ – ఖానాపూర్ సీటులో 11 గ్రామాలు</b>{vt(MK)}
<div class=box style="margin-top:3mm;font-size:8.4pt"><b>గమనించాల్సినవి:</b><br>
1. SC తేడా 1.05 పాయింట్లే – కొత్త జనగణన లేదా గ్రామాల మార్పుతో మారొచ్చు.<br>
2. ST 15.8% (పెంబి 56%). నిర్మల్‌కు ST సీటు రాదు (వాటా 0.43).<br>
3. మామడ–పెంబి మధ్య రోడ్డు లేదు; కలయిక ఖానాపూర్, లక్ష్మణచాంద రోడ్ల ద్వారా.<br>
4. కడెం, పెంబి, దస్తురాబాద్‌లో కవ్వాల్ టైగర్ రిజర్వ్ అడవి.<br>
5. గ్రామాల గీత సుమారు (గ్రామ స్థానాల ఆధారంగా) – స్థానికంగా సరిచూడాలి.</div></div>
<div style="flex:1"><b>మామడ – టౌన్ సీటులో ఉండే మిగతా {len(rest)} గ్రామాలు</b>{vt(rest)}<div class=sm>అదర్శనగర్ (415), రాంపూర్ (286) స్థానం మ్యాప్‌లో దొరకలేదు – టౌన్ వైపు లెక్కించాను. జనాభా 0 = నిర్జన గ్రామాలు.</div></div></div></div></div>''']
open('/tmp/k4.html','w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>'+''.join(H)+'</body></html>')
print('ok',inr(a['pop']),round(s1,2))
