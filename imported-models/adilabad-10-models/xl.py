import pickle
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
F=pickle.load(open('final.pkl','rb')); M=F['models']; NS=F['NS']
DT={'Adilabad':'ఆదిలాబాద్','Asifabad':'కొమురం భీం ఆసిఫాబాద్','Mancherial':'మంచిర్యాల','Nirmal':'నిర్మల్'}
RT={'SC':'SC','ST':'ST','ST?':'ST (సరిహద్దు)','GEN':'జనరల్','GEN?':'జనరల్ (ST సరిహద్దు)'}
B=Font(bold=True); H1=Font(bold=True,size=14,color='7A2E00'); WH=Font(bold=True,color='FFFFFF')
FILL={'head':PatternFill('solid',fgColor='7A2E00'),'seat':PatternFill('solid',fgColor='FFF2CC'),'SC':PatternFill('solid',fgColor='F8D7DA'),'ST':PatternFill('solid',fgColor='D6E4FF'),'dist':PatternFill('solid',fgColor='E2EFDA')}
WR=Alignment(wrap_text=True,vertical='top'); thin=Side(style='thin',color='BBBBBB'); BD=Border(top=thin,bottom=thin,left=thin,right=thin)
wb=Workbook()
def ind(n):
    s=str(int(round(n)))
    if len(s)<=3: return s
    h,t=s[:-3],s[-3:]; p=[]
    while len(h)>2: p.insert(0,h[-2:]); h=h[:-2]
    if h: p.insert(0,h)
    return ','.join(p)+','+t
def hdr(ws,row,vals):
    for j,v in enumerate(vals,1):
        c=ws.cell(row,j,v); c.font=WH; c.fill=FILL['head']; c.alignment=WR; c.border=BD
def widths(ws,ws_):
    for k,w in ws_.items(): ws.column_dimensions[k].width=w
# ---------- Index
ws=wb.active; ws.title='సూచిక'
ws['A1']='ఉమ్మడి ఆదిలాబాద్: కమిషన్ గీసే అవకాశం ఎక్కువ ఉన్న 10 అసెంబ్లీ మోడల్స్ (179 సీట్ల లెక్క)'; ws['A1'].font=H1
ws['A2']='ప్రాథమిక అధ్యయనం · 13 డిసెంబర్ 2026 · ఆధారం: Telangana_2011_Census V1.xlsx (గ్రామ వారీ 2011 జనాభా లెక్కలు)'
ws['A3']=f"ప్రతి మోడల్ కోడ్ ADBM-01 … ADBM-10. ప్రతి మోడల్‌కు ఒక షీట్ ఉంది. 'అవకాశం %' = కమిషన్ ప్రాధాన్యతల {NS} రకాల్లో ఈ మోడల్ మొదటి స్థానంలో ఎన్నిసార్లు వచ్చిందో ఆ శాతం ('పద్ధతి' షీట్ చూడండి)."
for r in (2,3): ws.cell(r,1).alignment=Alignment(wrap_text=True); ws.merge_cells(start_row=r,start_column=1,end_row=r,end_column=9)
ws.row_dimensions[3].height=45
hdr(ws,5,['మోడల్ కోడ్','అవకాశం %','ఎన్ని సార్లు (455 లో)','ఆదిలాబాద్ కూర్పు (జిల్లా అవకాశం %)','ఆసిఫాబాద్ కూర్పు','మంచిర్యాల కూర్పు','నిర్మల్ కూర్పు','SC సీట్లు','ST సీట్లు (? = సరిహద్దు)'])
r=6; cum=0
for m in M:
    cum+=m['share']
    sc=', '.join(f"{s['name']} ({s['scp']:.1f}%)" for D in m['dists'] for s in D['seats'] if s['res'][0]=='SC')
    st=', '.join(f"{s['name']}{'?' if s['res'][0]=='ST?' else ''} ({s['stp']:.1f}%)" for D in m['dists'] for s in D['seats'] if s['res'][0] in('ST','ST?'))
    vals=[m['code'],round(m['share'],1),m['count']]+[f"{D['lcode']} ({D['pd']:.1f}%)" for D in m['dists']]+[sc,st]
    for j,v in enumerate(vals,1): c=ws.cell(r,j,v); c.alignment=WR; c.border=BD
    r+=1
ws.cell(r,1,'మొత్తం 10').font=B; ws.cell(r,2,round(cum,1)).font=B
ws.cell(r,3,f"మిగతా {100-cum:.1f}% మరో {F['ncombo']-10} మోడల్స్‌లో పంచుకుంది").alignment=WR
r+=2
notes=['ఎలా చదవాలి:',
 '• "ఆదిలాబాద్ కూర్పు ADI-L013 (39.3%)" అంటే: ఆదిలాబాద్ జిల్లాలో సాధ్యమైన 290 కూర్పుల్లో నం. 13; 455 ప్రాధాన్యత రకాల్లో 39.3% సార్లు ఈ జిల్లాకు ఇదే మొదటిది.',
 '• జిల్లా కూర్పుల సంఖ్య (మండలాలు పూర్తిగా, ఆనుకుని, జిల్లా సగటుకి ±10%): ఆదిలాబాద్ 290, ఆసిఫాబాద్ 5, మంచిర్యాల 65, నిర్మల్ 30. మొత్తం కలిపితే 290×5×65×30 = 28,27,500 మోడల్స్.',
 f"• ఇందులో కేవలం {F['ncombo']} మోడల్స్ మాత్రమే ఏదో ఒక ప్రాధాన్యతలో మొదటి స్థానం పొందాయి. టాప్ 10 కలిపి {cum:.1f}%.",
 '• నిర్మల్‌లో 30 కూర్పుల్లో 3 మాత్రమే (L025, L009, L027) మొదటి స్థానం పొందాయి; మూడింటికీ దాదాపు సమాన అవకాశం (~33% చొప్పున).',
 '• ముధోల్, లోకేశ్వరం, బాసర మండలాలు ఈ 455 అన్నింట్లో SC సీటులోనే ఉన్నాయి. దిలావర్‌పూర్, నిర్మల్ రూరల్, ఖానాపూర్ వైపు మండలాలు ఎప్పుడూ జనరల్ ("మండల రిజర్వేషన్" షీట్).',
 '• ఆదిలాబాద్ లోక్‌సభ (ఆదిలాబాద్ 4 + ఆసిఫాబాద్ 3 సీట్లు) ST 29.25%: ఏ మోడల్‌లోనైనా ఇదే, ST అవుతుంది. నిర్మల్ 4 + మంచిర్యాల 3 లోక్‌సభ SC 18.8–19.2%: SC కట్‌ఆఫ్ (~19.0–19.2%) అంచున ("లోక్‌సభ" షీట్).']
for t in notes:
    c=ws.cell(r,1,t); c.alignment=Alignment(wrap_text=True,vertical='top'); ws.merge_cells(start_row=r,start_column=1,end_row=r,end_column=9); ws.row_dimensions[r].height=32 if len(t)>60 else 18; r+=1
ws.cell(r-len(notes),1).font=B
widths(ws,{'A':12,'B':10,'C':11,'D':20,'E':16,'F':16,'G':16,'H':30,'I':36}); ws.freeze_panes='A6'
# ---------- Method
ws=wb.create_sheet('పద్ధతి'); ws.column_dimensions['A'].width=120
L=['ఈ 10 మోడల్స్ ఎలా వచ్చాయి (దశల వారీగా)','',
'దశ 1 – సీట్ల సంఖ్య: 179 సీట్ల లెక్క, 33 జిల్లాల సరిహద్దులు దాటకుండా. ఆదిలాబాద్ 4, ఆసిఫాబాద్ 3, మంచిర్యాల 4, నిర్మల్ 4 = 15.',
'   జిల్లా సగటు = జిల్లా జనాభా ÷ సీట్లు: ఆదిలాబాద్ 7,08,972÷4 = 1,77,243; ఆసిఫాబాద్ 5,15,812÷3 = 1,71,937; మంచిర్యాల 8,07,037÷4 = 2,01,759; నిర్మల్ 7,09,418÷4 = 1,77,354.',
'   ప్రతి సీటు జిల్లా సగటుకి ±10% లోపు (కమిషన్ పద్ధతి: 2004 మార్గదర్శకాలు, 2007 AP ముసాయిదా).',
'దశ 2 – అన్ని కూర్పులు: మండలాలు పూర్తిగా (విడగొట్టకుండా), ఒకే సీటులోని మండలాలు ఒకదానికొకటి ఆనుకుని ఉండాలి. ఇలా సాధ్యమైన ప్రతి కూర్పును లెక్కించాం (నమూనా కాదు, మొత్తం):',
'   ఆదిలాబాద్ 290, ఆసిఫాబాద్ 5, మంచిర్యాల 65, నిర్మల్ 30.',
'దశ 3 – కమిషన్ పద్ధతి మార్కులు (ప్రతి కూర్పుకు 4 కొలతలు):',
'   (1) జనాభా సమతుల్యం: ప్రతి సీటు జిల్లా సగటు నుంచి ఎంత % దూరం; 4 సీట్ల సగటు. తక్కువైతే మంచిది.',
'   (2) ఆకారం (కాంపాక్ట్‌నెస్): ప్రతి సీటుకు 4π × వైశాల్యం ÷ (చుట్టుకొలత)². గుండ్రంగా ఉంటే 1కి దగ్గర, పొడవుగా/వంకరగా ఉంటే 0కి దగ్గర. సీట్ల సగటు, ఎక్కువైతే మంచిది.',
'   (3) రోడ్డు కలయిక: సీటులోని మండలాలను కలిపే మండల సరిహద్దుల రోడ్లు: బలమైన రోడ్డు 0, మధ్యస్థ 0.5, బలహీన 1.5, రోడ్డు లేదు 3 పాయింట్లు. అన్ని మండలాలను కలపడానికి కావాల్సిన కనీస పాయింట్లు. తక్కువైతే మంచిది.',
'   (4) పాత (2008) సీట్లతో కొనసాగింపు: ప్రతి కొత్త సీటులో ఎక్కువ భాగం ఏ పాత అసెంబ్లీ నుంచి వచ్చిందో, ఆ జనాభా జిల్లా జనాభాలో ఎంత %. ఎక్కువైతే మంచిది.',
'   ప్రతి కొలతలో జిల్లాలోని అన్ని కూర్పులకు ర్యాంక్ ఇచ్చి 0 (ఉత్తమం) నుంచి 1 (చివరిది) వరకు మార్చాం.',
'దశ 4 – ప్రాధాన్యత రకాలు: కమిషన్ ఈ 4 కొలతలకు ఎంత బరువు ఇస్తుందో మనకు తెలియదు. కాబట్టి ప్రతి కొలతకు కనీసం 10%, 5% అడుగులతో, మొత్తం 100% అయ్యే అన్ని కలయికలు = 455 రకాలు ప్రయత్నించాం.',
'   ప్రతి రకంలో ప్రతి జిల్లాలో మొత్తం మార్కు తక్కువ వచ్చిన కూర్పు "కమిషన్ ఎంపిక". 4 జిల్లాల ఎంపికలు కలిపితే ఒక మోడల్.',
'దశ 5 – అవకాశం %: ఒక మోడల్ 455 రకాల్లో ఎన్నిసార్లు వచ్చిందో ÷ 455 × 100. ఉదా: ADBM-01 39 సార్లు → 39÷455 = 8.6%.',
'   జిల్లా అవకాశం % అదే విధంగా, ఆ జిల్లా కూర్పు ఒక్కటే ఎన్నిసార్లు ఎంపికైందో.',
'దశ 6 – రిజర్వేషన్:',
'   SC: రాష్ట్రంలో 28 SC సీట్లు; ఒక SC సీటుకు 1,93,171 SC జనాభా. జిల్లా SC జనాభా ÷ 1,93,171: నిర్మల్ 0.56 → 1, మంచిర్యాల 1.03 → 1, ఆదిలాబాద్ 0.51 (కట్‌ఆఫ్ 0.53 కి కింద) → 0, ఆసిఫాబాద్ 0.42 → 0.',
'       జిల్లాలో ST సీట్లు తీసేశాక SC శాతం ఎక్కువ ఉన్న సీటు SC. రెండో సీటుతో తేడా 2 పాయింట్లు పైన = "నిశ్చయం", 0.5–2 = "ఎక్కువ అవకాశం", 0.5 కంటే తక్కువ = "సరిహద్దు".',
'   ST: రాష్ట్రంలో 16 ST సీట్లు; ST శాతం ఎక్కువ ఉన్న సీట్లకు. ఆదిలాబాద్‌లో ST శాతం ఎక్కువ 2 సీట్లు, ఆసిఫాబాద్‌లో 1 సీటు ఖచ్చితంగా ST.',
'       ఇతర సీట్లు: మా రాష్ట్రవ్యాప్త 179 అంచనాలో 16వ ST సీటు ~26% ST. 30% పైన = ST ఎక్కువ అవకాశం, 26–30% = సరిహద్దు (ST వైపు), 23–26% = సరిహద్దు (జనరల్ వైపు).',
'   SC% = సీటు మండలాల SC జనాభా మొత్తం ÷ సీటు జనాభా × 100. ST% అలాగే.',
'దశ 7 – లోక్‌సభ: జిల్లాలు దాటకుండా ఆదిలాబాద్ 4 + ఆసిఫాబాద్ 3 = ఒక PC; నిర్మల్ 4 + మంచిర్యాల 3 = ఒక PC; చెన్నూర్ ఉన్న మంచిర్యాల సీటు పెద్దపల్లి PCకి.','',
'డేటా, పరిమితులు:',
'• జనాభా, SC, ST: Telangana_2011_Census V1.xlsx (గ్రామ వారీ). నస్పూర్ మండలం V1లో 3,024 మాత్రమే ఉంది (పొరపాటు); నస్పూర్ 73,617 (SC 16,104, ST 2,272) గా సరిచేసి మిగతాది మంచిర్యాల మండలంలో ఉంచాం. మీ సరిచేసిన ఫైనల్ ఫైల్ వస్తే మళ్ళీ లెక్కిస్తాం.',
'• బోరజ్, సాత్నాల, సోనాల వేరు మండలాలుగా తీసుకున్నాం. నిర్మల్ రూరల్ (రెండు ముక్కలు) ఒకే మండలంగా, ఒకే సీటులో ఉంచాం.',
'• "అవకాశం %" అనేది ఒక సూచిక మాత్రమే: కమిషన్ ఈ 4 కొలతలకే పరిమితం కాదు; స్థానిక అభ్యంతరాలు, అధికారుల ఎంపిక, గ్రామ స్థాయి విభజనలు ఫలితాన్ని మార్చవచ్చు.',
'• రోడ్డు కలయిక మండల సరిహద్దులపై రోడ్ల మ్యాప్ డేటా ఆధారంగా (సుమారు). 2008 పాత సీట్ల కొనసాగింపు మండల వారీ పాత అసెంబ్లీ జనాభా ఆధారంగా.',
'• ST కట్‌ఆఫ్ ~26%, SC కట్‌ఆఫ్ 0.53 మా రాష్ట్రవ్యాప్త అంచనా నుంచి; ఇతర జిల్లాల కూర్పుతో కొంచెం మారవచ్చు.',
'• ఇంకా చేయాల్సింది: గ్రామ స్థాయి విభజనలతో మోడల్స్, ఫారం 20 ఓట్ల విశ్లేషణ, సరిచేసిన జనాభా ఫైల్‌తో మళ్ళీ లెక్క.']
for i,t in enumerate(L,1):
    c=ws.cell(i,1,t); c.alignment=Alignment(wrap_text=True,vertical='top')
    if t and (t.startswith('దశ') or i==1 or t.startswith('డేటా')): c.font=B
ws['A1'].font=H1
# ---------- model sheets
for m in M:
    ws=wb.create_sheet(m['code'])
    ws['A1']=f"{m['code']} · అవకాశం {m['share']:.1f}% ({m['count']} / {NS} ప్రాధాన్యత రకాలు)"; ws['A1'].font=H1
    aw=m['avgw']
    ws['A2']=(f"జిల్లా కూర్పులు: "+'; '.join(f"{DT[D['d']]} {D['lcode']} ({D['n']} లో, జిల్లా అవకాశం {D['pd']:.1f}%)" for D in m['dists'])); ws['A2'].alignment=WR
    ws['A3']=f"ఈ మోడల్ గెలిచిన రకాల్లో సగటు ప్రాధాన్యత: జనాభా సమతుల్యం {aw[0]:.0f}%, ఆకారం {aw[1]:.0f}%, రోడ్డు కలయిక {aw[2]:.0f}%, పాత సీట్ల కొనసాగింపు {aw[3]:.0f}%."; ws['A3'].alignment=WR
    pc=m['pc']
    ws['A4']=f"లోక్‌సభ: ఆదిలాబాద్ 4 + ఆసిఫాబాద్ 3 = ST 29.25% (ST). నిర్మల్ 4 + మంచిర్యాల 3 (చెన్నూర్ సీటు '{pc['out']}' పెద్దపల్లికి): SC {pc['scp']:.2f}%, ST {pc['stp']:.2f}%."; ws['A4'].alignment=WR
    for r_ in (2,3,4): ws.merge_cells(start_row=r_,start_column=1,end_row=r_,end_column=10); ws.row_dimensions[r_].height=32
    hdr(ws,6,['జిల్లా','సీటు','సీటు పేరు (సూచన)','మండలం','మొత్తం జనాభా','SC జనాభా','SC %','ST జనాభా','ST %','రిజర్వేషన్ / అవకాశం / కారణం'])
    r=7
    for D in m['dists']:
        c=ws.cell(r,1,f"{DT[D['d']]} జిల్లా · కూర్పు {D['lcode']} · జిల్లా సగటు {D['avg']:,.0f}, ±10% = {D['avg']*.9:,.0f} – {D['avg']*1.1:,.0f}"); c.font=B
        for j in range(1,11): ws.cell(r,j).fill=FILL['dist']
        r+=1
        for s in D['seats']:
            rr=s['res']; key='SC' if rr[0]=='SC' else ('ST' if rr[0] in('ST','ST?') else 'seat')
            vals=[DT[D['d']],f"{D['d'][:3].upper()}-{s['no']}",s['name'],f"సీటు మొత్తం ({len(s['mandals'])} మండలాలు) · సగటు నుంచి {s['dev']:+.1f}%",s['p'],s['sc'],round(s['scp'],2),s['st'],round(s['stp'],2),f"{RT[rr[0]]} · {rr[1]}"+(f" · {rr[2]}" if rr[2] else '')]
            for j,v in enumerate(vals,1):
                c=ws.cell(r,j,v); c.font=B; c.fill=FILL[key]; c.border=BD; c.alignment=WR
            r+=1
            for x in s['ids']:
                u=F['units'][x]
                vals=['',f"{D['d'][:3].upper()}-{s['no']}",'',u['n'],u['p'],u['sc'],round(u['sc']/u['p']*100,2),u['st'],round(u['st']/u['p']*100,2),'']
                for j,v in enumerate(vals,1): c=ws.cell(r,j,v); c.border=BD
                r+=1
    for row in ws.iter_rows(min_row=7,min_col=5,max_col=9):
        for c in row:
            if isinstance(c.value,(int,float)): c.number_format='#,##,##0' if c.column in(5,6,8) else '0.00'
    widths(ws,{'A':12,'B':8,'C':15,'D':26,'E':12,'F':10,'G':7,'H':10,'I':7,'J':60}); ws.freeze_panes='A7'
# ---------- mandal reservation
ws=wb.create_sheet('మండల రిజర్వేషన్')
ws['A1']=f"ప్రతి మండలం ఉన్న సీటు SC / ST / జనరల్ అయ్యే అవకాశం (455 ప్రాధాన్యత రకాల్లో ఎన్ని % సార్లు)"; ws['A1'].font=H1
ws['A2']='ST లో "ST సరిహద్దు (26–30%)" కూడా కలిపాం. SC/ST/జనరల్ కలిపి 100%.'
hdr(ws,4,['జిల్లా','మండలం','మొత్తం జనాభా','SC %','ST %','సీటు SC అయ్యే అవకాశం %','సీటు ST అయ్యే అవకాశం %','సీటు జనరల్ అయ్యే అవకాశం %'])
r=5
for d in ['Adilabad','Asifabad','Mancherial','Nirmal']:
    for x in sorted([x for x in F['mandal'] if x['d']==d],key=lambda x:x['n']):
        vals=[DT[d],x['n'],x['p'],round(x['sc']/x['p']*100,2),round(x['st']/x['p']*100,2),round(x['SC'],1),round(x['ST'],1),round(x['GEN'],1)]
        for j,v in enumerate(vals,1):
            c=ws.cell(r,j,v); c.border=BD
            if j==3: c.number_format='#,##,##0'
        if x['SC']>=50: ws.cell(r,6).fill=FILL['SC']
        if x['ST']>=50: ws.cell(r,7).fill=FILL['ST']
        r+=1
widths(ws,{'A':20,'B':18,'C':12,'D':8,'E':8,'F':14,'G':14,'H':14}); ws.freeze_panes='C5'
# ---------- PC
ws=wb.create_sheet('లోక్‌సభ')
ws['A1']='లోక్‌సభ (PC) పై ప్రభావం – ప్రతి మోడల్‌లో'; ws['A1'].font=H1
ws['A2']=f"ఆదిలాబాద్ PC = ఆదిలాబాద్ జిల్లా 4 + ఆసిఫాబాద్ జిల్లా 3 సీట్లు: జనాభా {F['adbpc']['p']:,}, ST {F['adbpc']['st']/F['adbpc']['p']*100:.2f}%, SC {F['adbpc']['sc']/F['adbpc']['p']*100:.2f}%. జిల్లా మొత్తాలే కాబట్టి ఏ మోడల్‌లోనైనా ఇదే → ST అవుతుంది (రాష్ట్రంలో ST శాతంలో 2వ స్థానం, మా అంచనా)."
ws['A3']='నిర్మల్ PC = నిర్మల్ 4 + మంచిర్యాల 3 (చెన్నూర్ ఉన్న సీటు పెద్దపల్లికి). రాష్ట్రంలో 4 SC PCలు; 4వ/5వ స్థానం సుమారు 19.2 / 19.05% (నాగర్‌కర్నూల్, వరంగల్, మా అంచనా). కాబట్టి 19.0% పైన = SC ప్రమాదం.'
for r_ in (2,3): ws.cell(r_,1).alignment=WR; ws.merge_cells(start_row=r_,start_column=1,end_row=r_,end_column=6); ws.row_dimensions[r_].height=45
hdr(ws,5,['మోడల్','పెద్దపల్లికి వెళ్ళే సీటు (మండలాలు)','నిర్మల్ PC జనాభా','నిర్మల్ PC SC %','నిర్మల్ PC ST %','నిర్మల్ PC స్థితి'])
r=6
for m in M:
    pc=m['pc']; stt='SC ప్రమాదం (కట్‌ఆఫ్ పైన)' if pc['scp']>=19.15 else ('సరిహద్దు' if pc['scp']>=18.9 else 'జనరల్ వైపు')
    vals=[m['code'],f"{pc['out']} ({', '.join(pc['out_m'])})",pc['p'],round(pc['scp'],2),round(pc['stp'],2),stt]
    for j,v in enumerate(vals,1): c=ws.cell(r,j,v); c.border=BD; c.alignment=WR
    ws.cell(r,3).number_format='#,##,##0'; r+=1
widths(ws,{'A':11,'B':48,'C':14,'D':12,'E':12,'F':24})

# ---------- comparison sheet
ws=wb.create_sheet('పోలిక (10 మోడల్స్)',1)
ws['A1']='10 మోడల్స్ పక్కపక్కనే పోలిక'; ws['A1'].font=H1
ws['A2']='ప్రతి గడిలో: సీటు పేరు (రిజర్వేషన్) / మండలాలు / జనాభా · SC% · ST%. ఎరుపు = SC, నీలం = ST. సీటు నంబర్ జిల్లాలో ఉత్తరం నుంచి దక్షిణం. కింద రెండో పట్టిక: అన్ని సీట్లు వరుసగా (ఫిల్టర్ చేసుకోవచ్చు).'
ws['A2'].alignment=WR; ws.merge_cells('A2:K2'); ws.row_dimensions[2].height=32
hdr(ws,4,['వివరం']+[m['code'] for m in M])
summ=[('అవకాశం %',lambda m:f"{m['share']:.1f}%"),('ఎన్ని సార్లు (455 లో)',lambda m:m['count'])]
for d in ['Adilabad','Asifabad','Mancherial','Nirmal']:
    summ.append((f'{DT[d]} కూర్పు (జిల్లా అవకాశం)',lambda m,d=d:[f"{D['lcode']} ({D['pd']:.1f}%)" for D in m['dists'] if D['d']==d][0]))
summ+= [('SC సీట్లు',lambda m:', '.join(s['name'] for D in m['dists'] for s in D['seats'] if s['res'][0]=='SC')),
 ('ST సీట్లు (? = సరిహద్దు)',lambda m:', '.join(s['name']+('?' if s['res'][0]=='ST?' else '') for D in m['dists'] for s in D['seats'] if s['res'][0] in('ST','ST?'))),
 ('నిర్మల్ SC సీటు తేడా (2వ సీటుతో)',lambda m:[s['res'][1] for D in m['dists'] if D['d']=='Nirmal' for s in D['seats'] if s['res'][0]=='SC'][0]),
 ('నిర్మల్+మంచిర్యాల PC SC %',lambda m:round(m['pc']['scp'],2)),
 ('ఆదిలాబాద్+ఆసిఫాబాద్ PC ST %',lambda m:29.25)]
r=5
for lab,fn in summ:
    c=ws.cell(r,1,lab); c.font=B; c.fill=FILL['seat']; c.border=BD; c.alignment=WR
    for j,m in enumerate(M,2): c=ws.cell(r,j,fn(m)); c.border=BD; c.alignment=WR
    r+=1
r+=1
for d in ['Adilabad','Asifabad','Mancherial','Nirmal']:
    k=len(M[0]['dists'][[D['d'] for D in M[0]['dists']].index(d)]['seats'])
    c=ws.cell(r,1,f"{DT[d]} జిల్లా"); c.font=B
    for j in range(1,12): ws.cell(r,j).fill=FILL['dist']
    r+=1
    for no in range(1,k+1):
        c=ws.cell(r,1,f"{d[:3].upper()}-{no}"); c.font=B; c.border=BD; c.alignment=WR
        for j,m in enumerate(M,2):
            D=[D for D in m['dists'] if D['d']==d][0]; s=D['seats'][no-1]; rr=s['res'][0]
            t=f"{s['name']} ({RT[rr]})\n{', '.join(s['mandals'])}\n{ind(s['p'])} · SC {s['scp']:.1f} · ST {s['stp']:.1f}"
            c=ws.cell(r,j,t); c.border=BD; c.alignment=WR
            if rr=='SC': c.fill=FILL['SC']
            elif rr in('ST','ST?'): c.fill=FILL['ST']
        ws.row_dimensions[r].height=95; r+=1
r+=2
ws.cell(r,1,'అన్ని సీట్లు వరుసగా (ఫిల్టర్ / సార్ట్ చేసుకోవచ్చు)').font=H1; r+=1
h0=r; hdr(ws,r,['మోడల్','అవకాశం %','జిల్లా','సీటు','సీటు పేరు','మండలాలు','జనాభా','సగటు నుంచి %','SC %','ST %','రిజర్వేషన్ · అవకాశం']); r+=1
for m in M:
    for D in m['dists']:
        for s in D['seats']:
            rr=s['res']
            vals=[m['code'],round(m['share'],1),DT[D['d']],f"{D['d'][:3].upper()}-{s['no']}",s['name'],', '.join(s['mandals']),s['p'],round(s['dev'],1),round(s['scp'],2),round(s['stp'],2),f"{RT[rr[0]]} · {rr[1]}"]
            for j,v in enumerate(vals,1):
                c=ws.cell(r,j,v); c.border=BD; c.alignment=WR
                if j==7: c.number_format='#,##,##0'
            if rr[0]=='SC': ws.cell(r,11).fill=FILL['SC']
            elif rr[0] in('ST','ST?'): ws.cell(r,11).fill=FILL['ST']
            r+=1
ws.auto_filter.ref=f"A{h0}:K{r-1}"
widths(ws,{'A':16,**{chr(66+i):24 for i in range(10)}}); ws.freeze_panes='B5'

wb.save('ADBM_Adilabad_10_Models.xlsx'); print('saved')
