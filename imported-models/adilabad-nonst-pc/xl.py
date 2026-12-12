import json, geopandas as g
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
F=json.load(open('/mnt/project-files/telangana-full-delimitation-179/final.json'));A={a['no']:a for a in F['ACS']}
u=g.read_file('/mnt/project-files/telangana-179-erstwhile/units.gpkg').set_index('uid')
N=json.load(open('new.json')); rows=N['rows']; pcmap={int(k):v for k,v in N['pc'].items()}
old={p['no']:p for p in F['PCO']}; oldpc={a['no']:a['pcno'] for a in A.values()}
PN={r['no']:r for r in rows}
avg=sum(r['pop'] for r in rows)/26
COL={'ST':'A8D5A2','SC':'9EC3E6','GEN':'F5EBDD'}; TE={'ST':'ఎస్టీ','SC':'ఎస్సీ','GEN':'జనరల్'}
th=Side(style='thin',color='999999'); B=Border(left=th,right=th,top=th,bottom=th)
H=PatternFill('solid',fgColor='1F3864'); HF=Font(bold=True,color='FFFFFF')
def head(ws,r,cols,widths):
    for i,(c,w) in enumerate(zip(cols,widths),1):
        x=ws.cell(r,i,c); x.fill=H; x.font=HF; x.alignment=Alignment(wrap_text=True,vertical='center',horizontal='center'); x.border=B
        ws.column_dimensions[get_column_letter(i)].width=w
    ws.row_dimensions[r].height=32
def put(ws,r,vals,res=None,rescol=None,bold=False):
    for i,v in enumerate(vals,1):
        x=ws.cell(r,i,v); x.border=B; x.alignment=Alignment(wrap_text=True,vertical='top')
        if bold: x.font=Font(bold=True)
        if isinstance(v,float): x.number_format='0.00'
        if isinstance(v,int) and v>9999: x.number_format='#,##0'
    if res: ws.cell(r,rescol).fill=PatternFill('solid',fgColor=COL[res])
NORTH=[1,2,3,6,7]
wb=Workbook()
# Sheet 1 summary
ws=wb.active; ws.title='1 సారాంశం'
L=[('ADBNST-01: ఆదిలాబాద్ పార్లమెంట్ ఎస్టీ కాకుండా కూర్పు (179 అసెంబ్లీ / 26 పార్లమెంట్, 2011 జనగణన)',True),
('',False),
('ఏం మార్చాం: అసెంబ్లీ సీట్లు (TSFD179-01) ఏమీ మారలేదు. ఉత్తర తెలంగాణలోని 5 పార్లమెంట్ సీట్ల గుంపు మాత్రమే మార్చాం. మిగతా 21 పార్లమెంట్ సీట్లు అలాగే ఉన్నాయి.',False),
('ఆదిలాబాద్–నిర్మల్ = ఆదిలాబాద్ రూరల్, ఆదిలాబాద్ అర్బన్, ఇచ్చోడ + నిర్మల్ జిల్లా 4 సీట్లు. ఎస్టీ 16.68%, రాష్ట్రంలో 4వ స్థానం, అందుకే జనరల్.',False),
('ఆసిఫాబాద్–మంచిర్యాల = ఆసిఫాబాద్ జిల్లా 3 + ఉట్నూర్ + బెల్లంపల్లి, జన్నారం, మంచిర్యాల. ఎస్టీ 21.51%, 2వ స్థానం, అందుకే ఎస్టీ.',False),
('',False),
('నియమం ఎలా లెక్కించాం:',True),
('ఎస్టీ సీట్లు = 26 × 9.09% = 2.36, అంటే 2. ఎస్టీ శాతం ఎక్కువ ఉన్న 2 పార్లమెంట్ సీట్లు ఎస్టీ.',False),
('ఎస్సీ సీట్లు = 26 × 15.45% = 4.02, అంటే 4. ఎస్టీ కానివాటిలో ఎస్సీ శాతం ఎక్కువ ఉన్న 4 సీట్లు ఎస్సీ.',False),
('పార్లమెంట్ ఎస్సీ/ఎస్టీ % = దానిలోని అసెంబ్లీ సీట్ల జనాభా బరువుతో సగటు (మండల 2011 జనగణన లెక్కలు).',False),
(f'పార్లమెంట్ సగటు జనాభా = {avg:,.0f}. తేడా % = (సీటు జనాభా − సగటు) ÷ సగటు × 100.',False),
('',False),
('ముఖ్య ఫలితాలు:',True),
('ఎస్టీ: భద్రాచలం–కొత్తగూడెం 39.29%, ఆసిఫాబాద్–మంచిర్యాల 21.51% (3వది మహబూబాబాద్–వరంగల్ 21.22%, తేడా 0.29 మాత్రమే).',False),
('ఎస్సీ: పెద్దపల్లి–రామగుండం 22.00%, ఖమ్మం 19.93%, సూర్యాపేట 19.61%, నాగర్‌కర్నూల్–వనపర్తి 19.24%. (5వది జనగాం–భువనగిరి 19.02%)',False),
('పక్క ప్రభావం: కరీంనగర్ ఎస్సీ నుండి జనరల్ అవుతుంది, నాగర్‌కర్నూల్–వనపర్తి ఎస్సీ అవుతుంది.',False),
('ఆదిలాబాద్ పార్లమెంట్ చరిత్ర: 1952–2004 జనరల్. 2008 డీలిమిటేషన్ నుండి ఎస్టీ (2009, 2014, 2019, 2024 = 4 ఎన్నికలు).',False),
('',False),
('షీట్లు: 2 = 26 పార్లమెంట్ సీట్లు (కొత్త vs పాత), 3 = మార్చిన 5 సీట్ల అసెంబ్లీలు + మండలాలు, 4 = ఎస్టీ/ఎస్సీ ర్యాంకింగ్, 5 = 179 అసెంబ్లీలు పూర్తి జాబితా.',False),
('ఆధారం: 2011 జనగణన మండల లెక్కలు; అసెంబ్లీ కూర్పు TSFD179-01 ప్రాథమిక అధ్యయనం.',False)]
ws.column_dimensions['A'].width=120
for i,(t,b) in enumerate(L,1):
    c=ws.cell(i,1,t); c.alignment=Alignment(wrap_text=True); c.font=Font(bold=b,size=13 if i==1 else 11)
# Sheet 2: 26 PCs
ws=wb.create_sheet('2 పార్లమెంట్ 26')
cols=['నం.','పార్లమెంట్ సీటు (కొత్త)','అసెంబ్లీలు','అసెంబ్లీ నంబర్లు','జనాభా 2011','తేడా %','ఎస్సీ %','ఎస్టీ %','కొత్త రిజర్వేషన్','మారిందా?','పాత (TSFD179-01) పేరు','పాత రిజర్వేషన్']
head(ws,1,cols,[5,28,8,26,12,8,8,8,11,10,26,11])
for i,r in enumerate(rows,2):
    o=old[r['no']]; ch='అవును' if r['no'] in NORTH else ''
    put(ws,i,[r['no'],r['name'],r['n'],', '.join(map(str,r['acs'])),int(r['pop']),round((r['pop']-avg)/avg*100,1),round(r['sc'],2),round(r['st'],2),TE[r['res']],ch,o['name'],TE[o['res']]],r['res'],9,bold=r['no'] in NORTH)
    ws.cell(i,12).fill=PatternFill('solid',fgColor=COL[o['res']])
ws.freeze_panes='C2'
# Sheet 3: north AC detail
ws=wb.create_sheet('3 మార్చిన 5 సీట్లు')
head(ws,1,['పార్లమెంట్','రిజర్వేషన్','అసెంబ్లీ నం.','అసెంబ్లీ పేరు','జిల్లా','జనాభా 2011','ఎస్సీ %','ఎస్టీ %','అసెంబ్లీ రిజర్వేషన్','మండలాలు / యూనిట్లు','పాత పార్లమెంట్'],[26,10,9,18,20,12,8,8,10,60,24])
r0=2
for p in NORTH:
    R=PN[p]
    for a in R['acs']:
        x=A[a]; mand=', '.join(u.loc[k,'en'] for k in x['units'])
        put(ws,r0,[R['name'],TE[R['res']],a,x['name'],x['d'],int(x['pop']),round(x['sc'],2),round(x['st'],2),TE[x['res']],mand,old[oldpc[a]]['name']],R['res'],2)
        r0+=1
    put(ws,r0,[R['name']+' మొత్తం',TE[R['res']],'','','',int(R['pop']),round(R['sc'],2),round(R['st'],2),'','',''],R['res'],2,bold=True); r0+=2
ws.freeze_panes='D2'
# Sheet 4: ranking
ws=wb.create_sheet('4 ర్యాంకింగ్')
head(ws,1,['ఎస్టీ ర్యాంక్','పార్లమెంట్','ఎస్టీ %','ఫలితం','','ఎస్సీ ర్యాంక్ (ఎస్టీ కానివి)','పార్లమెంట్','ఎస్సీ %','ఫలితం'],[8,28,8,10,3,10,28,8,10])
st=sorted(rows,key=lambda r:-r['st']); sc=sorted([r for r in rows if r['res']!='ST'],key=lambda r:-r['sc'])
for i in range(10):
    a=st[i]; b=sc[i]
    put(ws,i+2,[i+1,a['name'],round(a['st'],2),'ఎస్టీ' if a['res']=='ST' else 'జనరల్/'+TE[a['res']],'',i+1,b['name'],round(b['sc'],2),TE[b['res']]])
    ws.cell(i+2,4).fill=PatternFill('solid',fgColor=COL[a['res']]); ws.cell(i+2,9).fill=PatternFill('solid',fgColor=COL[b['res']]); ws.cell(i+2,5).border=Border()
# Sheet 5: all ACs
ws=wb.create_sheet('5 అసెంబ్లీ 179')
head(ws,1,['అసెంబ్లీ నం.','పేరు','జిల్లా','ఉమ్మడి జిల్లా','జనాభా 2011','జిల్లా సగటు తేడా %','ఎస్సీ %','ఎస్టీ %','అసెంబ్లీ రిజర్వేషన్','పార్లమెంట్ నం. (కొత్త)','పార్లమెంట్ (కొత్త)','మండలాలు / యూనిట్లు'],[8,18,20,12,12,10,8,8,10,9,26,60])
for a in sorted(A):
    x=A[a]; p=pcmap[a]
    put(ws,a+1,[a,x['name'],x['d'],x['par'],int(x['pop']),round(x['ddev'],1),round(x['sc'],2),round(x['st'],2),TE[x['res']],p,PN[p]['name'],', '.join(u.loc[k,'en'] for k in x['units'])],x['res'],9)
ws.freeze_panes='C2'
wb.save('x/ADBNST-01_Adilabad_NonST.xlsx'); print('ok')
