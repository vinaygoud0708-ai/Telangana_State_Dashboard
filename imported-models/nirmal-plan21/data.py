import json,openpyxl,collections,pickle,geopandas as gpd
FU=json.load(open('/tmp/w/out/f20units.json'))
MUS=json.load(open('/tmp/w/nd/mus_fix.json'))
U=gpd.read_file('/tmp/w/out/units.gpkg')
NM={'Basar':'Basar','Dasturabad':'Dasturabad','Kaddam (Peddur)':'Kaddampeddur','Lokeswaram':'Lokeshwaram','Narsapur(G)*':'Narsapur G','Nirmal (M)':'Nirmal'}
wb=openpyxl.load_workbook('/tmp/w/up/a.xlsx',read_only=True,data_only=True)
V=collections.defaultdict(lambda:collections.Counter())
WAD=None
for r in wb['Villege Wise data'].iter_rows(min_row=2,values_only=True):
    if r[3]!='Nirmal Dist': continue
    m=r[6].strip(); m=NM.get(m,m)
    c=V[m]; c['pop']+=r[9] or 0; c['sc']+=r[10] or 0; c['scm']+=r[11] or 0; c['scf']+=r[12] or 0; c['st']+=r[13] or 0; c['stm']+=r[14] or 0; c['stf']+=r[15] or 0
    if r[7]=='Waddyal': WAD=dict(pop=r[9],sc=r[10],scm=r[11],scf=r[12],st=r[13],stm=r[14],stf=r[15])
FS=362697/709418
CUR={'Nirmal':'Nirmal','Nirmal Rural':'Nirmal','Soan':'Nirmal','Laxmanchanda':'Nirmal','Dilawarpur':'Nirmal','Sarangapur':'Nirmal','Mamda':'Nirmal',
     'Narsapur G':'Nirmal + Mudhole','Basar':'Mudhole','Bhainsa':'Mudhole','Kubeer':'Mudhole','Kuntala':'Mudhole','Lokeshwaram':'Mudhole','Mudhole':'Mudhole','Tanoor':'Mudhole',
     'Khanapur':'Khanapur (ST)','Pembi':'Khanapur (ST)','Kaddampeddur':'Khanapur (ST)','Dasturabad':'Khanapur (ST)'}
def row(m,part=None):
    c=dict(V[m]); y=FU[m]
    d=dict(name=m,cur=CUR[m],pop=c['pop'],sc=c['sc'],scm=c['scm'],scf=c['scf'],st=c['st'],stm=c['stm'],stf=c['stf'],mus=MUS[m][0]/MUS[m][1]*c['pop'],y23=y['y23'],y24=y['y24'])
    if part=='minus':
        for k in ('pop','sc','scm','scf','st','stm','stf'): d[k]-=WAD[k]
        d['mus']=MUS[m][0]/MUS[m][1]*d['pop']; d['name']=m+' (Waddyal తప్ప)'
    if part=='wad':
        d.update({k:WAD[k] for k in WAD}); d['mus']=MUS[m][0]/MUS[m][1]*WAD['pop']; d['name']='Waddyal గ్రామం (Laxmanchanda నుండి)'; d['cur']='Nirmal'
    d['fem']=d['pop']*FS; d['male']=d['pop']-d['fem']
    return d
SEATS=[('Nirmal',[row('Nirmal'),row('Nirmal Rural'),row('Sarangapur'),row('Laxmanchanda','wad')]),
       ('Bhainsa',[row(m) for m in ['Bhainsa','Kuntala','Narsapur G','Dilawarpur','Soan']]),
       ('Mudhole',[row(m) for m in ['Mudhole','Basar','Kubeer','Lokeshwaram','Tanoor']]),
       ('Khanapur',[row(m) for m in ['Khanapur','Kaddampeddur','Dasturabad','Pembi','Mamda']]+[row('Laxmanchanda','minus')])]
def tot(rows):
    T={k:sum(r[k] for r in rows) for k in ('pop','sc','scm','scf','st','stm','stf','mus','fem','male')}
    for y in ('y23','y24'): T[y]=[sum(r['pop']*r[y][i] for r in rows)/T['pop'] for i in range(4)]
    return T
if __name__=='__main__':
    for n,rs in SEATS:
        T=tot(rs);print(n,T['pop'],round((T['pop']/192328-1)*100,1),round(T['sc']/T['pop']*100,1),round(T['st']/T['pop']*100,1),round(T['mus']/T['pop']*100,1),[round(v,1) for v in T['y23']],[round(v,1) for v in T['y24']])
    print(sum(V[m]['pop'] for m in V), {m:(V[m]['pop'],int(U[(U.District=='Nirmal')&(U.label==m)]['pop'].iloc[0])) for m in V if V[m]['pop']!=int(U[(U.District=='Nirmal')&(U.label==m)]['pop'].iloc[0])})
    # ST allotment
    ws=openpyxl.load_workbook('/tmp/w/up2/scst.xlsx',read_only=True,data_only=True).worksheets[0]
    R=[r for r in list(ws.iter_rows(values_only=True))[1:] if r[1]]
    P=sum(r[2] for r in R); ST=sum(r[9] for r in R); n=round(ST/P*182); q=ST/n
    L=sorted(((r[1],r[9]/q,r[9]/r[2]*100) for r in R),key=lambda t:-t[1])
    base=sum(int(x[1]) for x in L); o=sorted(L,key=lambda t:-(t[1]-int(t[1])))
    ex={o[i][0] for i in range(n-base)}
    print('ST',ST,ST/P*182,n,q,base)
    for a,b,c in L: print(a,round(b,2),round(c,1),int(b)+(a in ex))
