import itertools
U={ # pop, sc, st, oldAC
'Dasturabad':(15814,4220,2364,'K'),'Kaddam':(36889,6863,7758,'K'),'Khanapur':(48081,7699,4742,'K'),'Pembi':(13903,990,7805,'K'),
'Dilawarpur':(23908,3827,3424,'N'),'Laxmanchanda':(31826,5733,1433,'N'),'Mamda':(32303,4111,8861,'N'),'Narsapur(G)':(21616,3724,2932,'N'),
'Nirmal(M)':(88433,6282,1315,'N'),'Nirmal Rural':(32034,5533,2974,'N'),'Sarangapur':(47993,7240,9021,'N'),'Soan':(25901,3816,1840,'N'),
'Basar':(19354,3821,668,'M'),'Bhainsa':(89417,12518,2153,'M'),'Kubeer':(47984,7049,11352,'M'),'Kuntala':(23388,3270,2864,'M'),
'Lokeswaram':(34253,7903,2906,'M'),'Mudhole':(36569,6341,3030,'M'),'Tanoor':(39752,7145,3134,'M')}
R={'N':261087/304014,'M':258406/290717,'K':228151/278541}
E=[('Basar','Mudhole'),('Basar','Lokeswaram'),('Mudhole','Tanoor'),('Mudhole','Bhainsa'),('Mudhole','Lokeswaram'),('Tanoor','Bhainsa'),
('Bhainsa','Lokeswaram'),('Bhainsa','Kubeer'),('Bhainsa','Kuntala'),('Bhainsa','Dilawarpur'),('Kubeer','Kuntala'),('Kuntala','Narsapur(G)'),
('Lokeswaram','Dilawarpur'),('Dilawarpur','Narsapur(G)'),('Dilawarpur','Sarangapur'),('Dilawarpur','Nirmal Rural'),('Narsapur(G)','Nirmal Rural'),
('Sarangapur','Nirmal Rural'),('Sarangapur','Soan'),('Nirmal(M)','Nirmal Rural'),('Nirmal(M)','Soan'),('Nirmal Rural','Soan'),('Nirmal Rural','Laxmanchanda'),
('Nirmal Rural','Mamda'),('Soan','Laxmanchanda'),('Laxmanchanda','Mamda'),('Laxmanchanda','Khanapur'),('Mamda','Khanapur'),('Mamda','Pembi'),
('Khanapur','Pembi'),('Khanapur','Kaddam'),('Pembi','Kaddam'),('Kaddam','Dasturabad')]
adj={u:set() for u in U}
for a,b in E: adj[a].add(b); adj[b].add(a)
names=list(U)
def el(s): return sum(U[u][0]*R[U[u][3]] for u in s)
def conn(s):
    s=set(s); 
    if not s: return False
    st=[next(iter(s))]; seen={st[0]}
    while st:
        x=st.pop()
        for y in adj[x]&s:
            if y not in seen: seen.add(y); st.append(y)
    return seen==s
LO,HI=175500,214500
res=[]
n=len(names)
# assign each unit to 0,1,2 ; fix Khanapur->0, Bhainsa->1 to break symmetry partially; then dedupe
import sys
for mask in itertools.product(range(3),repeat=n):
    pass
idx={u:i for i,u in enumerate(names)}
good=[]
for m in range(1,1<<n):
    s=[names[i] for i in range(n) if m>>i&1]
    e=el(s)
    if LO<=e<=HI and conn(s): good.append((m,e))
gm={m:e for m,e in good}
K=1<<idx['Khanapur']; B=1<<idx['Bhainsa']; full=(1<<n)-1
parts=set()
for m,e in good:
    if not m&K or m&B: continue
    for m2,e2 in good:
        if m2&m or not m2&B: continue
        m3=full^m^m2
        if m3 in gm: parts.add((m,m2,m3))
print(len(good),len(parts))
out=[]
for p in parts:
    seats=[[names[i] for i in range(n) if q>>i&1] for p_ in [0] for q in p]
    els=[el(s) for s in seats]
    dev=max(abs(x/195000-1) for x in els)
    spread=max(els)-min(els)
    cut=sum(1 for a,b in E if any((1<<idx[a])&q and not (1<<idx[b])&q for q in p))
    # continuity: units kept with their 2008 AC majority
    out.append((spread,cut,dev,seats,els))
out.sort(key=lambda x:(x[0]))
import json
for o in out[:60]:
    print(round(o[0]),o[1],round(o[2],3),[ (sorted(s),round(e)) for s,e in zip(o[3],o[4])])
import openpyxl, itertools, collections
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter as L
exec(open('search.py').read().split('idx={u:i')[0])  # U, R, E, adj, el, conn
idx={u:i for i,u in enumerate(names)}
OPT={
'A':{'A1 Mudhole':['Basar','Bhainsa','Kubeer','Mudhole','Tanoor'],
     'A2 Nirmal':['Nirmal(M)','Nirmal Rural','Dilawarpur','Narsapur(G)','Kuntala','Lokeswaram'],
     'A3 Khanapur':['Dasturabad','Kaddam','Khanapur','Pembi','Mamda','Laxmanchanda','Soan','Sarangapur']},
'B':{'B1 Bhainsa':['Bhainsa','Kubeer','Kuntala','Mudhole','Tanoor'],
     'B2 Nirmal-Basar':['Nirmal(M)','Soan','Sarangapur','Dilawarpur','Lokeswaram','Basar'],
     'B3 Khanapur':['Dasturabad','Kaddam','Khanapur','Pembi','Mamda','Laxmanchanda','Narsapur(G)','Nirmal Rural']},
'C':{'C1 Mudhole':['Basar','Bhainsa','Kubeer','Mudhole','Tanoor'],
     'C2 Nirmal-Khanapur':['Nirmal(M)','Soan','Laxmanchanda','Khanapur','Kaddam','Dasturabad'],
     'C3 Sarangapur-Mamda':['Dilawarpur','Kuntala','Lokeswaram','Mamda','Narsapur(G)','Nirmal Rural','Pembi','Sarangapur']}}
OLDAC={'K':'Khanapur (ST)','N':'Nirmal','M':'Mudhole'}
for o,seats in OPT.items():
    allu=sum(seats.values(),[]); assert sorted(allu)==sorted(names),o
    for s,us in seats.items():
        assert conn(us),s
        p=sum(U[u][0] for u in us); sc=sum(U[u][1] for u in us); st=sum(U[u][2] for u in us)
        print(o,s,p,round(el(us)),f'SC {sc/p:.1%} ST {st/p:.1%}')
# village rows
MAP={'Kaddam (Peddur)':'Kaddam','Narsapur(G)*':'Narsapur(G)','Nirmal (M)':'Nirmal(M)'}
wbv=openpyxl.load_workbook('/mnt/project-files/nirmal-census-review/Nirmal_District_2011_census_roundup_V2_corrected.xlsx',read_only=True,data_only=True)
vill=[]
for r in wbv['Compleate Dist'].iter_rows(min_row=2,values_only=True):
    if r[0] is None or not r[3] or 'Nirmal' not in str(r[3]): continue
    pm=str(r[6]).strip(); pm=MAP.get(pm,pm)
    vill.append((r[0],r[1],str(r[2]).strip(),pm,r[7],r[8],r[9] or 0,r[10] or 0,r[13] or 0))
print(len(vill))

wb=openpyxl.Workbook()
H=Font(bold=True,color='FFFFFF'); HF=PatternFill('solid',fgColor='1F4E78'); Y=PatternFill('solid',fgColor='FFF2CC'); G=PatternFill('solid',fgColor='FCE4D6')
def hdr(ws,row,vals):
    for j,v in enumerate(vals,1):
        c=ws.cell(row,j,v); c.font=H; c.fill=HF; c.alignment=Alignment(wrap_text=True,vertical='top')
def widths(ws,w):
    for j,x in enumerate(w,1): ws.column_dimensions[L(j)].width=x

# ---------- Parameters
P=wb.active; P.title='Parameters'
P['A1']='Parameters (yellow cells are inputs; all sheets recalculate)'; P['A1'].font=Font(bold=True,size=13)
rows=[('Target electors per AC',195000,'User planning basis, 3 Dec 2026'),
('Tolerance (±)',0.1,'User: ±10% (main reading)'),
('Lower bound (±10%)','=B3*(1-B4)',''),('Upper bound','=B3*(1+B4)',''),
('Lower bound, upward-only reading','=B3','Alternative reading of "may +10%"'),
('Seats for Nirmal district',3,'Baseline v4 Scenario_182: only feasible count (6.13 lakh electors ÷ 3 = 2.04 lakh)'),
('Electors per person, old Nirmal AC','=261087/304014','SSR-2025 final electors ÷ 2011 population of the 2008 AC'),
('Electors per person, old Mudhole AC','=258406/290717','same'),
('Electors per person, old Khanapur (ST) AC','=228151/278541','same; AC spans 3 districts, ratio applied to its Nirmal-district mandals'),
('Telangana population 2011',35003674,'Baseline v4'),('Telangana SC 2011',5408800,'Baseline v4'),('Telangana ST 2011',3177940,'Baseline v4'),
('State ACs',182,'User'),('SC ACs at 182','=ROUND(B13/B12*B15,0)','Art. 332 proportionality'),('ST ACs at 182','=ROUND(B14/B12*B15,0)',''),
('Nirmal district SC 2011',108085,'Village PCA'),('Nirmal district SC seat entitlement (exact)','=B18/B13*B16','Share of the state SC pool × SC seats'),
('Assumed statewide ST cut-off for reservation (17th-highest ST %)',0.30,'GUESS. Lowest current ST ACs nearby (Khanapur, Boath) are ~33% ST. Replace when statewide map exists.'),
]
hdr(P,2,['Parameter','Value','Source / note'])
for i,(a,b,c) in enumerate(rows,3):
    P.cell(i,1,a); P.cell(i,2,b); P.cell(i,3,c)
    if not str(b).startswith('='): P.cell(i,2).fill=Y
for r in (4,9,10,11,20): P.cell(r,2).number_format='0.0%' if r in (4,20) else '0.0000'
widths(P,[52,14,90])

# ---------- Mandal_Units
M=wb.create_sheet('Mandal_Units')
M['A1']='Building blocks: 19 present (post-2016) mandals of Nirmal district, Census 2011. Electors are estimates (2011 pop × elector ratio of the 2008 AC).'
hdr(M,2,['Mandal (present)','2008 AC','Population 2011','SC','ST','SC %','ST %','Elector ratio','Electors (est.)','Option A seat','Option B seat','Option C seat'])
rr={'N':'Parameters!$B$9','M':'Parameters!$B$10','K':'Parameters!$B$11'}
seat_of={o:{u:s for s,us in OPT[o].items() for u in us} for o in OPT}
order=['Basar','Mudhole','Tanoor','Bhainsa','Kubeer','Kuntala','Lokeswaram','Narsapur(G)','Dilawarpur','Sarangapur','Nirmal(M)','Nirmal Rural','Soan','Laxmanchanda','Mamda','Pembi','Khanapur','Kaddam','Dasturabad']
for i,u in enumerate(order,3):
    p,sc,st,a=U[u]
    M.append([u,OLDAC[a],p,sc,st,f'=D{i}/C{i}',f'=E{i}/C{i}',f'={rr[a]}',f'=ROUND(C{i}*H{i},0)',seat_of['A'][u],seat_of['B'][u],seat_of['C'][u]])
    for c in 'FG': M[f'{c}{i}'].number_format='0.0%'
    M[f'H{i}'].number_format='0.0000'
t=3+len(order)
M.append(['District total','',f'=SUM(C3:C{t-1})',f'=SUM(D3:D{t-1})',f'=SUM(E3:E{t-1})',f'=D{t}/C{t}',f'=E{t}/C{t}','',f'=SUM(I3:I{t-1})'])
for c in 'FG': M[f'{c}{t}'].number_format='0.0%'
for c in range(1,13): M.cell(t,c).font=Font(bold=True)
M.cell(t+2,1,'Narsapur (G) is kept whole as one unit (includes the 12 villages, 10,802 people, that Census 2011 lists under Kuntala). Under new seats this only matters for continuity with the old ACs; see Assumptions_Questions #3.')
widths(M,[18,15,12,9,9,8,8,10,12,22,22,22])

# ---------- Seats
S=wb.create_sheet('Seats')
S['A1']='Three alternative 3-seat maps for Nirmal district (whole mandals, contiguous, inside the district)'; S['A1'].font=Font(bold=True,size=13)
hdr(S,2,['Option','Seat','Mandals','Population 2011','Electors (est.)','Deviation vs 1.95 lakh','In ±10% band?','In upward-only band?','SC','SC %','ST','ST %','Likely reservation','Old ACs it draws from','Shape / compactness note'])
notes={
'A1 Mudhole':('Mudhole (5 of 7 mandals)','Compact western block on the Maharashtra border; Bhainsa town anchors it.'),
'A2 Nirmal':('Nirmal (4) + Mudhole (2)','Nirmal town with its rural ring, plus Kuntala and Lokeswaram from the north and west. Compact.'),
'A3 Khanapur':('Khanapur (4) + Nirmal (4)','Long east–west belt along the Godavari from Sarangapur to Dasturabad (~100 km). Least compact seat in A.'),
'B1 Bhainsa':('Mudhole (5)','Compact northern block: Bhainsa, Mudhole, Tanoor, Kubeer, Kuntala.'),
'B2 Nirmal-Basar':('Nirmal (4) + Mudhole (2)','Nirmal town plus the SRSP backwater belt west to Basar. Elongated but follows the reservoir.'),
'B3 Khanapur':('Khanapur (4) + Nirmal (4)','Wraps around Nirmal town on the north and east via Nirmal Rural and Narsapur (G). Horseshoe shape.'),
'C1 Mudhole':('Mudhole (5)','Same as A1.'),
'C2 Nirmal-Khanapur':('Nirmal (3) + Khanapur (3)','Nirmal town joined to Khanapur along the Godavari; leaves Nirmal town without its rural hinterland.'),
'C3 Sarangapur-Mamda':('Nirmal (5) + Mudhole (2) + Khanapur (1)','Ring around Nirmal town from Lokeswaram to Pembi. Poor compactness; this is the shape a Commission would avoid.'),
}
r=3; seatrows={}
for o in OPT:
    a0=r
    for s,us in OPT[o].items():
        col={'A':'J','B':'K','C':'L'}[o]
        rng=f'Mandal_Units!${col}$3:${col}$21'
        S.append([o,s,', '.join(us),f'=SUMIFS(Mandal_Units!$C$3:$C$21,{rng},B{r})',f'=SUMIFS(Mandal_Units!$I$3:$I$21,{rng},B{r})',
          f'=E{r}/Parameters!$B$3-1',f'=IF(AND(E{r}>=Parameters!$B$5,E{r}<=Parameters!$B$6),"yes","NO")',
          f'=IF(AND(E{r}>=Parameters!$B$7,E{r}<=Parameters!$B$6),"yes","NO")',
          f'=SUMIFS(Mandal_Units!$D$3:$D$21,{rng},B{r})',f'=I{r}/D{r}',f'=SUMIFS(Mandal_Units!$E$3:$E$21,{rng},B{r})',f'=K{r}/D{r}',
          f'=IF(L{r}>=Parameters!$B$20,"ST likely",IF(J{r}=MAX(J{a0}:J{a0+2}),"SC if Nirmal gets 1 SC seat","General"))',
          notes[s][0],notes[s][1]])
        for c in 'FJL': S[f'{c}{r}'].number_format='0.0%'
        S[f'C{r}'].alignment=Alignment(wrap_text=True,vertical='top'); S[f'O{r}'].alignment=Alignment(wrap_text=True,vertical='top')
        r+=1
    # option summary row
    a=r-3
    S.append([o,'Option summary','',f'=SUM(D{a}:D{r-1})',f'=SUM(E{a}:E{r-1})',f'=(MAX(E{a}:E{r-1})-MIN(E{a}:E{r-1}))/Parameters!$B$3',
       f'=IF(COUNTIF(G{a}:G{r-1},"yes")=3,"all 3 in band","FAILS")',f'=IF(COUNTIF(H{a}:H{r-1},"yes")=3,"all 3 in band","FAILS")'])
    S[f'F{r}'].number_format='0.0%'
    for c in range(1,16): S.cell(r,c).font=Font(bold=True); S.cell(r,c).fill=G
    S.cell(r,6).comment=None
    r+=1
S.cell(r+1,1,'Row "Option summary": column F = spread between largest and smallest seat as % of 1.95 lakh (smaller = more equal).')
S.cell(r+2,1,'Electors are estimates (2011 population × 2025 elector ratio of the old AC). Replace with polling-station electors per village for exact seat sizes.')
S.cell(r+3,1,'Reservation column: ST if ST % ≥ the assumed statewide cut-off (Parameters B20). SC: Nirmal district is entitled to 0.56 of an SC seat, so it may get 0 or 1; if 1, it goes to the seat with the highest SC %.')
widths(S,[7,20,46,12,12,11,10,11,9,8,9,8,24,24,60])
for i in range(3,r): S.row_dimensions[i].height=45

# ---------- Reservation
Rv=wb.create_sheet('Reservation')
Rv['A1']='Reservation test (Art. 330/332, Delimitation Act 2002 s.9 method)'; Rv['A1'].font=Font(bold=True,size=13)
lines=[('State SC seats at 182','=Parameters!B16'),('State ST seats at 182','=Parameters!B17'),
('Nirmal district SC share of state SC','=Parameters!B18/Parameters!B13'),('Nirmal SC seat entitlement (exact)','=Parameters!B19'),
('Reading','0.56 of a seat. Whether it rounds to 1 depends on how the other 32 districts\' remainders rank (largest-remainder). District-wise SC data for all 33 districts is needed to settle it; it was not reachable online (indiastat is paywalled).'),
('Highest seat ST % in any option','=MAX(Seats!L3:L5,Seats!L7:L9,Seats!L11:L13)'),
('Assumed ST cut-off','=Parameters!B20'),
('ST verdict','=IF(B8>=B9,"An ST seat is possible","No Nirmal-district seat reaches the ST cut-off in any option: the Khanapur (ST) reservation does not carry over")'),
('Why','Khanapur (ST) is reserved today because of Utnoor and Indervelly (52–57% ST), which are in Adilabad district. Under the no-district-crossing rule they leave, and the Nirmal-district part of Khanapur is only 13–16% ST.'),
]
for i,(a,b) in enumerate(lines,3):
    Rv.cell(i,1,a); Rv.cell(i,2,b); Rv.cell(i,2).alignment=Alignment(wrap_text=True)
for rr_ in (5,6,8,9): Rv.cell(rr_,2).number_format='0.0%' if rr_!=6 else '0.00'
widths(Rv,[40,110])

# ---------- BJP_Analysis + Form20 input
B=wb.create_sheet('BJP_Analysis')
B['A1']='BJP impact: qualitative read now, Form 20 aggregation ready below'; B['A1'].font=Font(bold=True,size=13)
B['A2']='STATUS: Form 20 booth data is NOT in the project yet, so vote estimates are PENDING. Paste booth rows into Form20_Input and the table in rows 20+ fills itself.'; B['A2'].font=Font(bold=True,color='C00000')
hdr(B,4,['Old AC','2023 winner','Party','Margin 2023','Read'])
for i,row in enumerate([('Nirmal','Alleti Maheshwar Reddy','BJP',50703,'BJP stronghold; Nirmal town is the core.'),
 ('Mudhole','Rama Rao Pawar (Patel)','BJP',23999,'BJP base in Bhainsa town and Mudhole/Tanoor; Basar temple belt.'),
 ('Khanapur (ST)','Vedma Bojju','INC',4702,'INC seat; its tribal core (Utnoor, Indervelly) moves to Adilabad district under the new rule.')],5):
    for j,v in enumerate(row,1): B.cell(i,j,v)
hdr(B,9,['Option','Hypothesis for BJP (to be tested with Form 20)','Risk'])
hyp=[('A','Two BJP anchor seats kept intact: Mudhole (Bhainsa town) and Nirmal (Nirmal town + rural ring). Khanapur seat becomes a General, mostly rural Godavari belt where BJP must compete with INC/BRS. Best "hold 2, fight 1" map.','Nirmal seat at 1.94 lakh is just under 1.95 lakh: fails the upward-only reading.'),
('B','Bhainsa seat likely the safest BJP seat (Bhainsa + Kubeer + Kuntala). Nirmal town paired with the SRSP belt and Basar; BJP still favoured. Khanapur takes Nirmal Rural and Narsapur (G), adding BJP-leaning rural votes to the contest seat.','Horseshoe Khanapur seat; Basar split from Mudhole breaks continuity.'),
('C','Nirmal town (BJP core) placed with Khanapur: could make the new Khanapur seat winnable for BJP, but leaves the ring seat (Sarangapur–Mamda) without any town and BJP may be weaker there. A "spread the base" map: higher ceiling (3 seats), higher risk (could be 1).','Poor compactness; Commission unlikely to adopt; open to challenge as gerrymandering.')]
for i,row in enumerate(hyp,10):
    for j,v in enumerate(row,1): B.cell(i,j,v).alignment=Alignment(wrap_text=True,vertical='top')
    B.row_dimensions[i].height=75
B.cell(14,1,'All three readings are hypotheses from 2023 AC-level results, not booth data. Mark: GUESS.').font=Font(italic=True)
hdr(B,19,['Option','Seat','Total valid votes','BJP','INC','BRS','Others','BJP %','INC %','BRS %','BJP lead vs best rival (votes)','Booths matched'])
r=20
for o in OPT:
    col={'A':'L','B':'M','C':'N'}[o]
    for s in OPT[o]:
        rng=f'Form20_Input!${col}:${col}'
        B.append([o,s]+[f'=SUMIFS(Form20_Input!{c}:{c},{rng},B{r})' for c in 'FGHIJ']+[f'=IFERROR(D{r}/C{r},"-")',f'=IFERROR(E{r}/C{r},"-")',f'=IFERROR(F{r}/C{r},"-")',f'=D{r}-MAX(E{r},F{r},G{r})',f'=COUNTIF({rng},B{r})'])
        for c in 'HIJ': B[f'{c}{r}'].number_format='0.0%'
        r+=1
widths(B,[16,70,55,12,10,10,10,8,8,8,14,10])

F=wb.create_sheet('Form20_Input')
hdr(F,1,['Old AC','Year','PS no','PS name','Village key (Mandal|Village, from Village_Assignment col J)','Total valid votes','BJP','INC','BRS','Others','Matched?','Option A seat','Option B seat','Option C seat'])
for r in range(2,1202):
    F.cell(r,11,f'=IF(E{r}="","",IF(COUNTIF(Village_Assignment!$J:$J,E{r})>0,"yes","NO MATCH"))')
    for k,c in zip('LMN','KLM'):
        F.cell(r,ord(k)-64,f'=IF(E{r}="","",IFERROR(INDEX(Village_Assignment!${c}:${c},MATCH(E{r},Village_Assignment!$J:$J,0)),""))')
widths(F,[14,7,7,30,40,12,10,10,10,10,11,20,20,20])

# ---------- Village_Assignment
V=wb.create_sheet('Village_Assignment')
hdr(V,1,['Sno (source)','2008 AC','2011 census mandal','Present mandal','Village / town','Area','Population','SC','ST','Key (Mandal|Village)','Option A seat','Option B seat','Option C seat','Electors (est.)'])
ratio_col={'N':'Parameters!$B$9','M':'Parameters!$B$10','K':'Parameters!$B$11'}
for i,v in enumerate(vill,2):
    sno,ac,m11,pm,name,area,p,sc,st=v
    a=U[pm][3]
    V.append([sno,ac,m11,pm,name,area,p,sc,st,f'{pm}|{name}',seat_of['A'][pm],seat_of['B'][pm],seat_of['C'][pm],f'=ROUND(G{i}*{ratio_col[a]},0)'])
widths(V,[8,14,16,15,26,8,10,8,8,34,20,20,20,12])
V.freeze_panes='A2'; V.auto_filter.ref=f'A1:N{len(vill)+1}'

# ---------- Adjacency
A=wb.create_sheet('Adjacency')
A['A1']='Mandal adjacency used for the contiguity check. GUESS from district geography, not from a boundary shapefile. Please correct any wrong pair; the option list can change.'
A['A1'].font=Font(bold=True,color='C00000')
hdr(A,2,['Mandal','Mandal','Confidence'])
low={('Bhainsa','Dilawarpur'),('Basar','Lokeswaram'),('Mamda','Pembi'),('Nirmal(M)','Soan'),('Sarangapur','Soan'),('Nirmal Rural','Laxmanchanda')}
for a,b in E: A.append([a,b,'check' if (a,b) in low else 'likely'])
A.append([]); A.append(['Not assumed adjacent (would add options if true):','Nirmal(M)–Sarangapur, Nirmal(M)–Dilawarpur, Kuntala–Dilawarpur, Narsapur(G)–Mamda'])
widths(A,[40,60,12])

# ---------- All_Valid_Plans
AV=wb.create_sheet('All_Valid_Plans')
AV['A1']='Every whole-mandal 3-seat split that is contiguous (on the adjacency sheet) and keeps all 3 seats inside 1.755–2.145 lakh electors. 16 found.'
hdr(AV,2,['#','Spread (electors)','Seat with Khanapur','Electors','Seat with Bhainsa','Electors','Third seat','Electors','Used as'])
lines=open('plans.txt').read().strip().splitlines()
import ast
used={}
for k,ln in enumerate(lines,1):
    spread,seats=ln.split('\t',1); seats=ast.literal_eval(seats)
    tag=''
    for o in OPT:
        if sorted(sorted(x) for x in OPT[o].values())==sorted(sorted(s) for s,_ in seats): tag='Option '+o
    AV.append([k,int(float(spread))]+sum([[', '.join(s),e] for s,e in seats],[])+[tag])
widths(AV,[4,10,60,10,60,10,60,10,10])

# ---------- Assumptions_Questions
Q=wb.create_sheet('Assumptions_Questions')
hdr(Q,1,['#','Type','Item','Impact'])
qs=[('Assumption','3 seats for Nirmal district at 1.95 lakh electors ±10% with no district crossing (baseline v4: the only feasible count).','High; fixed by the user rules.'),
('GUESS','Electors per mandal = 2011 population × the 2025 elector ratio of the old AC (Nirmal 0.859, Mudhole 0.889, Khanapur 0.819).','Medium. Seat sizes can move ±2–3%. Option A2 Nirmal (1.94 lakh) is closest to a threshold.'),
('Decision handled','Narsapur (G) kept whole, with its 12 ex-Kuntala villages. In new seats it is one block: with Nirmal in A, with Khanapur in B, with the ring seat in C. Test: moving the 12 villages (~9,300 electors) to the Mudhole/Bhainsa seat pushes that seat over 2.145 lakh in all three options (A1/C1 to ~2.16 lakh, B1 to ~2.20 lakh). So the band itself favours keeping Narsapur (G) whole and away from the Mudhole seat.','Low; the band settles it.'),
('GUESS','Mandal adjacency (Adjacency sheet) is from geography knowledge, not a boundary map.','Medium: a wrong pair could remove or add options.'),
('GUESS','ST cut-off of 30% for the 17th ST seat statewide.','Low for Nirmal: no option exceeds 17% ST.'),
('Gap','SC entitlement of Nirmal district is 0.56 seat; needs district SC figures for all 33 districts to rank remainders.','Decides whether one Nirmal seat becomes SC.'),
('Gap','Form 20 booth results for Nirmal, Mudhole and Khanapur (2018, 2023 AC; 2024 PC) are needed to score options for BJP.','The BJP read is a hypothesis until then.'),
('Note','The 2011 mandals and post-2016 mandals differ (Soan, Nirmal Rural, Basar, Pembi, Dasturabad, Narsapur (G)). Units here are present mandals; village keys let you regroup.','—'),
('Note','Mandals created after 2016 (Ponkal, Beeravalli, etc.) are not split out in the census data.','Low.')]
for i,(a,b,c) in enumerate(qs,1):
    Q.append([i,a,b,c])
    for j in (3,4): Q.cell(i+1,j).alignment=Alignment(wrap_text=True,vertical='top')
widths(Q,[4,16,100,50])

wb.move_sheet('Seats',offset=-1)
wb.save('Nirmal_Delimitation_Options_v1.xlsx')
print('saved')
