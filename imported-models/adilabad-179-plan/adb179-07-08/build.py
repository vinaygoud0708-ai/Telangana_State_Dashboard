import sys,os,io,contextlib; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    from seatsC import *
    ns={}; exec(open('/tmp/w/n78/build.py').read().split("r7,r8=")[0],ns)
os.chdir('/tmp/w/m8')
import pickle, openpyxl
X,CSS,inr,TE,SN,DT=ns['X'],ns['CSS'],ns['inr'],ns['TE'],ns['SN'],ns['DT']
R=pickle.load(open('/tmp/w/cmp/R.pkl','rb'))['ADB179-08']; AVG=35003674/179
TE.update({'Soan (NR-W side)':'సోన్ – 4 గ్రామాలు','Soan (rest07)':'సోన్ – మిగతా 9 గ్రామాలు','Mudhole (Ashta)':'ముధోల్ – అష్ట గ్రామం','Mudhole (rest)':'ముధోల్ – అష్ట తప్ప 22 గ్రామాలు','Nirmal Rural W':'నిర్మల్ రూరల్ – పడమర 14 గ్రామాలు','Nirmal Rural E':'నిర్మల్ రూరల్ – తూర్పు 15 గ్రామాలు'})
RES=lambda k:('ST' if k in R['st2'] else 'SC' if k in R['sc2'] else 'ST*' if k in R['st3'] else 'SC*' if k in R['sc3'] else 'జనరల్')
SPLIT={'Soan (NR-W side)','Soan (rest07)','Mudhole (Ashta)','Mudhole (rest)','Nirmal Rural W','Nirmal Rural E'}
H=[]; rows=''
for k,s in enumerate(R['S']):
    n=len(s['mandals']); d=(s['pop']/AVG-1)*100
    for i,m in enumerate(s['mandals']):
        p=POP[m]; sc,st,mu=SC[m]/p*100,ST[m]/p*100,MUS[m]/p*100
        lead=''
        if i==0: lead=f"<td rowspan={n+1} style='background:#f7f3ea'><b>{k+1}. {SN.get(s['name'],s['name'])}</b><br><span class=sm>PC-{1 if k<7 else 2} · {RES(k)}</span></td>"
        rows+=f"<tr>{lead}<td{' style=\"background:#fff3c4\"' if m in SPLIT else ''}>{TE.get(m,m)}</td><td>{DT[DIST[m]]}</td><td>{inr(p)}</td><td>{sc:.1f}</td><td>{st:.1f}</td><td>{mu:.1f}</td><td>{100-sc-st-mu:.1f}</td></tr>"
    sc,st,mu=s['sc']/s['pop']*100,s['st']/s['pop']*100,s['mus']/s['pop']*100
    rows+=f"<tr style='background:#e9eef7;font-weight:bold'><td>సీటు మొత్తం ({d:+.1f}%)</td><td></td><td>{inr(s['pop'])}</td><td>{sc:.1f}</td><td>{st:.1f}</td><td>{mu:.1f}</td><td>{100-sc-st-mu:.1f}</td></tr>"
TH='<tr><th style="width:17%">సీటు</th><th>మండలం</th><th>జిల్లా</th><th>జనాభా</th><th>SC %</th><th>ST %</th><th>ముస్లిం % (అంచనా)</th><th>మిగతా OBC+OC %</th></tr>'
# split into pages: seats 1-7 and 8-14
allr=rows.split("<tr style='background:#e9eef7;font-weight:bold'>")
def page(title,body):
    return f'<div class="pg txt" style="padding:5mm 8mm;font-size:8.6pt;line-height:1.3">{X}<h2>{title}</h2><table class=cmp style="font-size:8.3pt">{TH}{body}</table><div class=sm style="margin-top:3px">పసుపు గడి = గ్రామాల స్థాయిలో విడగొట్టిన మండలం (వివరాలు చివరి పేజీ). SC / ST = 2 వచ్చినా 3 వచ్చినా రిజర్వ్; SC* / ST* = 3 వస్తేనే. SC + ST + ముస్లిం + మిగతా OBC+OC = 100%. సీటు మొత్తం పక్కన = 179 సీట్ల సగటు 1,95,551 తో తేడా.</div></div>'
parts=[]; cur=''
seatrows=[]; buf=''
for chunk in rows.split("</tr>"):
    if not chunk: continue
    buf+=chunk+'</tr>'
    if "సీటు మొత్తం" in chunk: seatrows.append(buf); buf=''
H.append(page('ADB179-08: సీట్ల వారీగా మండలాలు – PC-1 (జనరల్): సీట్లు 1–4',''.join(seatrows[:4])))
H.append(page('ADB179-08: సీట్ల వారీగా మండలాలు – PC-1 (జనరల్): సీట్లు 5–7',''.join(seatrows[4:7])))
H.append(page('ADB179-08: సీట్ల వారీగా మండలాలు – PC-2 (SC అయ్యే అవకాశం): సీట్లు 8–11',''.join(seatrows[7:11])))
H.append(page('ADB179-08: సీట్ల వారీగా మండలాలు – PC-2 (SC అయ్యే అవకాశం): సీట్లు 12–14',''.join(seatrows[11:])))
ws=openpyxl.load_workbook('/tmp/x/ec2f0d4e-f275-40ee-9a2c-b71ee65e2cac.xlsx',read_only=True)['Compleate Dist']
VV={}
for r in ws.iter_rows(values_only=True):
    if r[6] in ('Nirmal Rural','Soan','Mudhole'): VV[(r[6],r[7])]=(r[9] or 0,r[10] or 0,r[13] or 0)
NRW=['Akkapur','Koutla (K)','New Mujgi','Kondapur','Chityal','Thamsa','Talwada','Thimmapur','Dyangapur','Manjlapur (R)','Mambapur','Ranapur','Langdapur','Vengvapet']
SW=['Siddankunta (New)','Jafrapur','Shakari','Kadthal']
def vt(md,names,title,col):
    t=f'<div style="flex:1"><b style="color:{col}">{title}</b><table class="cmp vv" style="font-size:7.6pt"><tr><th>గ్రామం</th><th>జనాభా</th><th>SC</th><th>ST</th></tr>'
    P=S_=T=0
    for n in names:
        p,s,st=VV[(md,n)]; P+=p;S_+=s;T+=st
        t+=f"<tr><td>{n}</td><td>{inr(p)}</td><td>{inr(s)}</td><td>{inr(st)}</td></tr>"
    return t+f"<tr style='font-weight:bold'><td>మొత్తం ({len(names)})</td><td>{inr(P)}</td><td>{inr(S_)}</td><td>{inr(T)}</td></tr></table></div>"
nr=[k[1] for k in VV if k[0]=='Nirmal Rural']; so=[k[1] for k in VV if k[0]=='Soan']; mu=[k[1] for k in VV if k[0]=='Mudhole']
H.append(f'''<div class="pg txt" style="padding:4mm 8mm;font-size:8pt;line-height:1.2">{X}<style>.vv td,.vv th{{padding:1px 4px!important}}</style><h2 style="margin:0 0 2mm">ADB179-08: విడగొట్టిన 3 మండలాలు – ఏ గ్రామం ఏ సీటుకు</h2>
<div style="display:flex;gap:4mm">
{vt('Nirmal Rural',NRW,'నిర్మల్ రూరల్ పడమర → 1. AMR సీటు','#b00')}
{vt('Nirmal Rural',[n for n in nr if n not in NRW],'నిర్మల్ రూరల్ తూర్పు → 3. నిర్మల్ టౌన్','#333')}
{vt('Soan',SW,'సోన్ 4 గ్రామాలు → 1. AMR సీటు','#b00')}
{vt('Soan',[n for n in so if n not in SW],'సోన్ మిగతా 9 → 3. నిర్మల్ టౌన్','#333')}
</div><div style="display:flex;gap:4mm;margin-top:3mm">
{vt('Mudhole',['Ashta'],'ముధోల్ – అష్ట → 1. AMR సీటు','#b00')}
<div style="flex:1">{vt('Mudhole',[n for n in mu if n!='Ashta'],'ముధోల్ మిగతా 22 → 2. భైంసా సీటు','#333')}</div>
<div style="flex:1.6" class=box><b>ఎందుకు:</b><br>• <b>నిర్మల్ రూరల్</b> మండలం మ్యాప్‌లో రెండు ముక్కలు. పడమర ముక్క (14 గ్రామాలు) దిలావర్‌పూర్, సారంగాపూర్ వైపు – AMR సీటులో; తూర్పు ముక్క (15) మామడ, లక్ష్మణచాంద వైపు – టౌన్ సీటులో. (గ్రామాల జాబితా మీరు ఇచ్చినదే.)<br>
• <b>సోన్</b>: నిర్మల్ రూరల్ పడమర ముక్కను ఆనుకున్న 4 గ్రామాలు మాత్రమే AMR సీటులో (కోరిన విధంగా). గ్రామ సరిహద్దు మ్యాప్ లేదు, గ్రామ స్థానాల ఆధారంగా సుమారు – స్థానికంగా సరిచూడాలి.<br>
• <b>ముధోల్</b>: అష్ట గ్రామం బాసర, లోకేశ్వరం మధ్య ఉంది – రెండింటినీ కలపడానికి AMR సీటులో. మిగతా ముధోల్ (ముధోల్ పట్టణం సహా) భైంసా సీటులో.<br>
• మిగతా అన్ని మండలాలు మొత్తంగా ఒకే సీటులో ఉన్నాయి – గ్రామాలు జరపలేదు.<br>
<span class=sm>జనాభా ఉన్న గ్రామాలు 0 అయితే అవి నిర్జన గ్రామాలు (2011 జనగణనలో జనాభా లేదు).</span></div></div></div>''')
open('/tmp/m8.html','w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>'+''.join(H)+'</body></html>')
print('ok')
