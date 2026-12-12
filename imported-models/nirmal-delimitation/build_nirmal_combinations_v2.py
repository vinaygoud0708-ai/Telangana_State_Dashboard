import itertools, math, json
exec(open('search.py').read().split('E=[')[0])   # U, R
exec(open('edges.py').read())
LIKELY=LIKELY+[('Mamda','Pembi')]
CHECK=[e for e in CHECK if e!=('Mamda','Pembi')]
names=list(U); n=len(names); idx={u:i for i,u in enumerate(names)}
def el(s): return sum(U[u][0]*R[U[u][3]] for u in s)
def mkconn(E):
    adj={u:set() for u in U}
    for a,b in E: adj[a].add(b); adj[b].add(a)
    def conn(s):
        s=set(s); st=[next(iter(s))]; seen={st[0]}
        while st:
            x=st.pop()
            for y in adj[x]&s:
                if y not in seen: seen.add(y); st.append(y)
        return seen==s
    return conn
LO,HI=175500,214500
def plans(E):
    conn=mkconn(E); good={}
    for m in range(1,1<<n):
        s=[names[i] for i in range(n) if m>>i&1]; e=el(s)
        if LO<=e<=HI and conn(s): good[m]=e
    K=1<<idx['Khanapur']; B=1<<idx['Bhainsa']; full=(1<<n)-1; out=set()
    for m in good:
        if not m&K or m&B: continue
        for m2 in good:
            if m2&m or not m2&B: continue
            if full^m^m2 in good: out.add((m,m2,full^m^m2))
    return out
base=plans(LIKELY); allp=plans(LIKELY+CHECK)
print(len(base),len(allp))
# which check edges each extra plan needs
need={}
for p in allp-base:
    req=[]
    for e in CHECK:
        if p not in plans_cache.get(e,set()) if False else False: pass
    need[p]=None
# per-plan: minimal check edges = edges internal to a seat that are check edges and needed for connectivity
def needed_edges(p):
    req=[]
    for q in p:
        s=[names[i] for i in range(n) if q>>i&1]
        if mkconn(LIKELY)(s): continue
        # find check edges inside s, test subsets
        inside=[e for e in CHECK if e[0] in s and e[1] in s]
        for k in range(1,len(inside)+1):
            done=False
            for c in itertools.combinations(inside,k):
                if mkconn(LIKELY+list(c))(s): req+=list(c); done=True; break
            if done: break
    return req
# centroids (map pixels, ~7.5 px per km)
C={'Kubeer':(155,195),'Tanoor':(60,375),'Bhainsa':(185,320),'Mudhole':(170,410),'Basar':(150,480),'Kuntala':(265,255),'Lokeswaram':(290,390),
'Narsapur(G)':(320,285),'Dilawarpur':(365,350),'Sarangapur':(400,240),'Nirmal(M)':(468,320),'Nirmal Rural':(470,290),'Soan':(455,385),
'Laxmanchanda':(555,370),'Mamda':(560,290),'Pembi':(640,195),'Khanapur':(690,265),'Kaddam':(800,270),'Dasturabad':(870,335)}
PX=7.5
# 2023 shares (candidate votes excl NOTA), ECI results pages
SH={'N':{'BJP':106400/195405,'BRS':55697/195405,'INC':28642/195405},
    'M':{'BJP':98252/200296,'BRS':74253/200296,'INC':15588/200296},
    'K':{'BJP':52398/172125,'BRS':54168/172125,'INC':58870/172125}}
OLD={'N':'Nirmal','M':'Mudhole','K':'Khanapur'}
def seatinfo(s):
    p=sum(U[u][0] for u in s); e=el(s); sc=sum(U[u][1] for u in s)/p; st=sum(U[u][2] for u in s)/p
    w={u:U[u][0]*R[U[u][3]] for u in s}; W=sum(w.values())
    cx=sum(C[u][0]*w[u] for u in s)/W; cy=sum(C[u][1]*w[u] for u in s)/W
    disp=math.sqrt(sum(w[u]*((C[u][0]-cx)**2+(C[u][1]-cy)**2) for u in s)/W)/PX
    span=max([math.dist(C[a],C[b]) for a in s for b in s]+[0])/PX
    sh={k:sum(SH[U[u][3]][k]*w[u] for u in s)/W for k in ('BJP','INC','BRS')}
    old={}
    for u in s: old[U[u][3]]=old.get(U[u][3],0)+w[u]
    keep=max(old.values())/W
    return dict(units=s,pop=p,el=e,sc=sc,st=st,disp=disp,span=span,sh=sh,keep=keep)
def pwin(lead): return 1/(1+math.exp(-lead/0.06))  # ~6pt scale uncertainty
rows=[]
for p in base|allp:
    seats=[seatinfo([names[i] for i in range(n) if q>>i&1]) for q in p]
    els=[x['el'] for x in seats]
    spread=(max(els)-min(els))/195000
    disp=sum(x['disp'] for x in seats)/3; span=max(x['span'] for x in seats)
    # admin coherence
    def same(a,b): return any(a in x['units'] and b in x['units'] for x in seats)
    coh=same('Nirmal(M)','Nirmal Rural')+same('Bhainsa','Mudhole')+same('Khanapur','Kaddam')
    keep=sum(x['keep']*x['el'] for x in seats)/sum(els)
    upward=all(195000<=e<=214500 for e in els)
    # Commission likelihood score 0-100
    score=100-4*disp-1.2*span/3-60*spread+8*coh+30*(keep-0.6)+(5 if upward else 0)
    for x in seats:
        b=x['sh']['BJP']; r=max(x['sh']['INC'],x['sh']['BRS']); x['lead']=b-r; x['pw']=pwin(b-r)
        x['rival']='INC' if x['sh']['INC']>x['sh']['BRS'] else 'BRS'
    expBJP=sum(x['pw'] for x in seats)
    rows.append(dict(p=p,seats=seats,spread=spread,disp=disp,span=span,coh=coh,keep=keep,upward=upward,score=score,expBJP=expBJP,
        tier='Map-confirmed borders' if p in base else 'Needs unconfirmed border: '+'; '.join(a+'–'+b for a,b in needed_edges(p))))
rows.sort(key=lambda r:-r['score'])
for k,r in enumerate(rows[:15],1):
    print(k,round(r['score'],1),round(r['expBJP'],2),r['tier'][:60],round(r['spread'],3),round(r['disp'],1),round(r['span']),r['coh'],round(r['keep'],2))
    for x in r['seats']: print('   ',round(x['el']),f"SC{x['sc']:.1%} ST{x['st']:.1%} BJP{x['sh']['BJP']:.1%} lead{x['lead']:+.1%}",sorted(x['units']))
import pickle; pickle.dump(rows,open('rows.pkl','wb'))
print('base',len(base))
import pickle, math, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter as L
_src=open('combos.py').read()
exec(_src.split('base=plans')[0])
exec('C='+_src.split('\nC=',1)[1].split('\nPX')[0])
exec('SH='+_src.split('\nSH=',1)[1].split('\nOLD')[0])
rows=pickle.load(open('rows.pkl','rb'))
def pwin(l): return 1/(1+math.exp(-l/0.06))
for r in rows:
    for x in r['seats']:
        sh=x['sh']; x['s2']={'BJP':sh['BJP'],'INC':sh['INC']+sh['BRS']}
        x['lead1']=x['lead']; x['lead2']=x['s2']['BJP']-x['s2']['INC']
        x['pw1']=pwin(x['lead1']); x['pw2']=pwin(x['lead2'])
        u=x['units']
        if 'Nirmal(M)' in u: x['name']='Nirmal' + ('–Khanapur' if 'Khanapur' in u else '')
        elif 'Bhainsa' in u: x['name']='Mudhole' if 'Mudhole' in u else 'Bhainsa'
        else: x['name']=max(u,key=lambda k:U[k][0]) if 'Khanapur' not in u else 'Khanapur'
    r['seats'].sort(key=lambda x:(0 if 'Bhainsa' in x['units'] else 1 if 'Nirmal(M)' in x['units'] else 2))
    r['exp1']=sum(x['pw1'] for x in r['seats']); r['exp2']=sum(x['pw2'] for x in r['seats'])
    r['min2']=min(x['lead2'] for x in r['seats'])
    scs=[x['sc'] for x in r['seats']]; top=scs.index(max(scs))
    for i,x in enumerate(r['seats']): x['res']='ST: no (below cut-off)' + ('; SC if district gets 1' if i==top else '')
    r['confirmed']=r['tier'].startswith('Map')
rows.sort(key=lambda r:(-r['confirmed'],-r['score']))
for k,r in enumerate(rows,1): r['id']=f'P{k:02d}'
for k,r in enumerate(sorted(rows,key=lambda r:-r['score']),1): r['crank']=k
for k,r in enumerate(sorted(rows,key=lambda r:(-r['exp2'],-r['min2'])),1): r['brank']=k
pickle.dump(rows,open('rows_final.pkl','wb'))

wb=openpyxl.Workbook()
H=Font(bold=True,color='FFFFFF'); HF=PatternFill('solid',fgColor='1F4E78'); GF=PatternFill('solid',fgColor='E2EFDA'); OF=PatternFill('solid',fgColor='FCE4D6')
def hdr(ws,row,vals):
    for j,v in enumerate(vals,1):
        c=ws.cell(row,j,v); c.font=H; c.fill=HF; c.alignment=Alignment(wrap_text=True,vertical='top')
def widths(ws,w):
    for j,x in enumerate(w,1): ws.column_dimensions[L(j)].width=x
wrap=Alignment(wrap_text=True,vertical='top')

# Summary
S=wb.active; S.title='Summary'
conf=[r for r in rows if r['confirmed']]
txt=[('Nirmal district: every valid 3-seat combination (v2, checked against the official mandal map)',True),
('Rules: 3 seats; each 1.755–2.145 lakh electors (1.95 lakh ±10%); whole present mandals; contiguous; inside Nirmal district.',False),
(f'Result: {len(rows)} combinations fit the band. {len(conf)} use only borders clearly visible on the map; {len(rows)-len(conf)} more depend on a border the map does not settle (listed per combination).',False),
('No village-level split is needed: whole-mandal combinations already fit the band.',False),
('Every combination keeps Bhainsa–Mudhole–Tanoor–Basar together (with Kubeer or Lokeswaram or Kuntala); the real choice is how Nirmal town and the Khanapur side share the middle and east.',False),
('Reservation: no seat in any combination reaches 20% ST, so no ST seat (Khanapur ST reservation lapses). Nirmal is entitled to 0.56 of an SC seat; if it gets one, it goes to the seat with the highest SC % (usually the Khanapur side, 16–18%).',False),
('Politics (ESTIMATE until Form 20): each mandal gets its old AC\'s 2023 vote shares. Scenario 1 = 2023 three-way contest. Scenario 2 = stress test where every BRS vote goes to INC. In Scenario 1 BJP leads all 3 seats in every combination; Scenario 2 separates them.',False),
('Read the Combinations sheet sorted by "Commission rank" (most likely to be adopted) or "BJP rank" (best for BJP under the stress test).',False)]
for i,(t,b) in enumerate(txt,1):
    c=S.cell(i,1,t); c.font=Font(bold=b,size=13 if b else 11); c.alignment=wrap
S.column_dimensions['A'].width=150
hdr(S,10,['Map-confirmed combinations','Commission rank (of all)','BJP rank (of all)','Seat 1 (Bhainsa side)','Seat 2 (Nirmal town)','Seat 3','Expected BJP seats, S1 / S2','Weakest BJP lead under S2'])
for i,r in enumerate(conf,11):
    vals=[r['id'],r['crank'],r['brank']]+[f"{x['name']}: {', '.join(sorted(x['units']))} ({x['el']/1e5:.2f}L)" for x in r['seats']]+[f"{r['exp1']:.2f} / {r['exp2']:.2f}",r['min2']]
    for j,v in enumerate(vals,1): S.cell(i,j,v).alignment=wrap
    S.cell(i,8).number_format='+0.0%;-0.0%'
    S.row_dimensions[i].height=60
for j,w in enumerate([14,12,10,45,45,55,16,14],1):
    if j>1: S.column_dimensions[L(j)].width=w

# Combinations
Cb=wb.create_sheet('Combinations')
cols=['ID','Borders','Commission rank','BJP rank','Seat','Mandals','Electors (est.)','Dev. vs 1.95L','Upward-only band?','SC %','ST %','Reservation','Spread radius km','Longest span km',
 'BJP % S1','INC % S1','BRS % S1','BJP lead S1','Leader S1','BJP % S2','INC % S2','BJP lead S2','Leader S2','Plan: equality spread','Plan: avg radius km','Plan: admin ties kept (of 3)','Plan: electors kept with old AC','Plan: expected BJP seats S1','Plan: expected BJP seats S2','Commission score']
hdr(Cb,1,cols); rr=2
for r in rows:
    fill=GF if r['confirmed'] else None
    for k,x in enumerate(r['seats']):
        sh=x['sh']; l1='BJP' if x['lead1']>0 else max(('INC','BRS'),key=lambda p:sh[p]); l2='BJP' if x['lead2']>0 else 'INC'
        vals=[r['id'],'map-confirmed' if r['confirmed'] else r['tier'].replace('Needs unconfirmed border: ','needs: '),r['crank'],r['brank'],x['name'],', '.join(sorted(x['units'])),round(x['el']),x['el']/195000-1,
              'yes' if 195000<=x['el']<=214500 else 'no',x['sc'],x['st'],x['res'],round(x['disp'],1),round(x['span']),
              sh['BJP'],sh['INC'],sh['BRS'],x['lead1'],l1,x['s2']['BJP'],x['s2']['INC'],x['lead2'],l2]
        if k==0: vals+= [r['spread'],round(r['disp'],1),r['coh'],r['keep'],round(r['exp1'],2),round(r['exp2'],2),round(r['score'],1)]
        for j,v in enumerate(vals,1):
            c=Cb.cell(rr,j,v)
            if fill: c.fill=fill
        for j in (8,10,11,15,16,17,18,20,21,22,24,27): Cb.cell(rr,j).number_format='0.0%'
        for j in (8,18,22): Cb.cell(rr,j).number_format='+0.0%;-0.0%'
        rr+=1
Cb.freeze_panes='C2'; Cb.auto_filter.ref=f'A1:{L(len(cols))}{rr-1}'
widths(Cb,[6,30,10,8,14,60,11,9,9,7,7,28,9,9,8,8,8,9,8,8,8,9,8,9,9,9,9,9,9,9])

# Method
M=wb.create_sheet('Method')
ms=[('Electors','2011 population × 2025 elector ratio of the old AC (Nirmal 0.859, Mudhole 0.889, Khanapur 0.819). ESTIMATE.'),
('Contiguity','Adjacency sheet. "Map-confirmed" = shared border visible on the official Nirmal mandal map you sent (13 old mandals) plus where the new mandals were carved from. Other pairs are marked "check".'),
('Compactness','Spread radius = elector-weighted average distance of a seat\'s mandal centres from the seat centre; span = farthest two mandal centres. Centres read off the map by eye (±3 km). Lower is more compact.'),
('Commission score','Heuristic: rewards compactness, small spread between seat sizes, keeping Nirmal town + Nirmal Rural, Bhainsa + Mudhole, Khanapur + Kaddam together, keeping electors with their old AC, and fitting the stricter upward-only band. A ranking aid, not a prediction.'),
('Votes S1','Each mandal gets its old AC\'s 2023 shares (ECI results pages): Nirmal BJP 54.5 / BRS 28.5 / INC 14.7; Mudhole BJP 49.1 / BRS 37.1 / INC 7.8; Khanapur (ST) INC 34.2 / BRS 31.5 / BJP 30.4. Uniform within each old AC: ESTIMATE until Form 20.'),
('Votes S2','Stress test: all BRS votes move to INC (anti-BJP consolidation). Nirmal BJP +11, Mudhole BJP +4, Khanapur BJP −35 under this test.'),
('Expected seats','Sum over seats of a win chance from the BJP lead (logistic, 6-point scale). Indicative only.'),
('Big caveat','Khanapur AC 2023 shares include Utnoor, Indervelly and Jannaram, which are outside Nirmal district. The Nirmal-district part (Khanapur, Kaddam, Pembi, Dasturabad) may vote differently. Form 20 settles this.'),
('Why v1 options changed','The map shows Sarangapur north-west of Nirmal (not on the SRSP), Tanoor in the far west bordering Kubeer, and Kuntala touching Lokeswaram and Sarangapur. v1 had guessed some of these wrong; v1 Options A, B and C each rely on a border the map does not confirm.'),
]
hdr(M,1,['Item','Detail'])
for i,(a,b) in enumerate(ms,2): M.cell(i,1,a); M.cell(i,2,b).alignment=wrap
widths(M,[22,140])

# Adjacency
A=wb.create_sheet('Adjacency')
hdr(A,1,['Mandal','Mandal','Status'])
for a,b in LIKELY: A.append([a,b,'map-confirmed'])
for a,b in CHECK: A.append([a,b,'check: not settled by the map'])
A.append([]); A.append(['Map pixel centres used for compactness (x,y; ~7.5 px per km):'])
for k,v in C.items(): A.append([k,str(v)])
widths(A,[30,30,32])

# Mandal units
Mu=wb.create_sheet('Mandal_Units')
hdr(Mu,1,['Mandal (present)','Old AC','Population 2011','SC','ST','SC %','ST %','Electors (est.)','2023 BJP %','2023 INC %','2023 BRS %'])
OLD={'N':'Nirmal','M':'Mudhole','K':'Khanapur (ST)'}
for i,u in enumerate(names,2):
    p,sc,st,a=U[u]
    Mu.append([u,OLD[a],p,sc,st,sc/p,st/p,round(p*R[a]),SH[a]['BJP'],SH[a]['INC'],SH[a]['BRS']])
    for j in (6,7,9,10,11): Mu.cell(i,j).number_format='0.0%'
widths(Mu,[16,14,12,9,9,8,8,12,9,9,9])

# Village assignment for map-confirmed plans + Form 20 input
wbv=openpyxl.load_workbook('/mnt/project-files/nirmal-census-review/Nirmal_District_2011_census_roundup_V2_corrected.xlsx',read_only=True,data_only=True)
MAP={'Kaddam (Peddur)':'Kaddam','Narsapur(G)*':'Narsapur(G)','Nirmal (M)':'Nirmal(M)'}
V=wb.create_sheet('Village_Assignment')
hdr(V,1,['2011 mandal','Present mandal','Village / town','Population','SC','ST','Key (Mandal|Village)']+[f"{r['id']} seat" for r in conf])
for row in wbv['Compleate Dist'].iter_rows(min_row=2,values_only=True):
    if row[0] is None or not row[3] or 'Nirmal' not in str(row[3]): continue
    pm=MAP.get(str(row[6]).strip(),str(row[6]).strip())
    V.append([str(row[2]).strip(),pm,row[7],row[9] or 0,row[10] or 0,row[13] or 0,f'{pm}|{row[7]}']+[next(x['name'] for x in r['seats'] if pm in x['units']) for r in conf])
V.freeze_panes='A2'; widths(V,[16,15,26,10,8,8,34]+[16]*len(conf))
F=wb.create_sheet('Form20_Input')
hdr(F,1,['Old AC','Year','PS no','PS name','Village key (from Village_Assignment col G)','Valid votes','BJP','INC','BRS','Others']+[f"{r['id']} seat" for r in conf])
for i in range(2,1202):
    for k,r in enumerate(conf):
        c=8+k
        F.cell(i,11+k,f'=IF(E{i}="","",IFERROR(INDEX(Village_Assignment!{L(c)}:{L(c)},MATCH(E{i},Village_Assignment!G:G,0)),"NO MATCH"))')
widths(F,[12,6,6,26,36,10,8,8,8,8]+[14]*len(conf))
FR=wb.create_sheet('Form20_Results')
FR['A1']='Fills in once booth rows are pasted into Form20_Input (map-confirmed combinations only).'
hdr(FR,2,['Combination','Seat','Valid votes','BJP','INC','BRS','BJP %','INC %','BRS %','BJP lead vs best rival'])
rr=3
for k,r in enumerate(conf):
    col=L(11+k)
    for x in r['seats']:
        FR.append([r['id'],x['name']]+[f'=SUMIFS(Form20_Input!{c}:{c},Form20_Input!{col}:{col},B{rr})' for c in 'FGHI']+[f'=IFERROR(D{rr}/C{rr},"-")',f'=IFERROR(E{rr}/C{rr},"-")',f'=IFERROR(F{rr}/C{rr},"-")',f'=IFERROR(G{rr}-MAX(H{rr},I{rr}),"-")'])
        for c in 'GHIJ': FR[f'{c}{rr}'].number_format='0.0%'
        rr+=1
widths(FR,[12,16,12,10,10,10,8,8,8,12])
wb.save('Nirmal_Delimitation_Combinations_v2.xlsx')
print(len(rows),len(conf))
for r in conf: print(r['id'],r['crank'],r['brank'],round(r['exp1'],2),round(r['exp2'],2),f"{r['min2']:+.1%}",[(x['name'],round(x['el']),f"{x['lead2']:+.1%}") for x in r['seats']])
print('top commission:'); 
for r in sorted(rows,key=lambda r:r['crank'])[:5]: print(r['id'],r['crank'],r['tier'][:60])
print('top BJP:')
for r in sorted(rows,key=lambda r:r['brank'])[:6]: print(r['id'],r['brank'],r['crank'],round(r['exp2'],2),f"{r['min2']:+.1%}",r['tier'][:70],[(x['name'],sorted(x['units']),f"{x['lead2']:+.1%}") for x in r['seats']])
