import json,openpyxl,collections,pickle,os
PLAN=int(os.environ.get('PLAN','21'))
FU=json.load(open('/tmp/w/out/f20units.json'))
MUS=json.load(open('/tmp/w/nd/mus_fix.json'))
NM={'Basar':'Basar','Dasturabad':'Dasturabad','Kaddam (Peddur)':'Kaddampeddur','Lokeswaram':'Lokeshwaram','Narsapur(G)*':'Narsapur G','Nirmal (M)':'Nirmal'}
wb=openpyxl.load_workbook('/tmp/w/up/a.xlsx',read_only=True,data_only=True)
V=collections.defaultdict(lambda:collections.Counter()); VIL={}
for r in wb['Villege Wise data'].iter_rows(min_row=2,values_only=True):
    if r[3]!='Nirmal Dist': continue
    m=NM.get(r[6].strip(),r[6].strip())
    c=V[m]; c['pop']+=r[9] or 0; c['sc']+=r[10] or 0; c['scm']+=r[11] or 0; c['scf']+=r[12] or 0; c['st']+=r[13] or 0; c['stm']+=r[14] or 0; c['stf']+=r[15] or 0
    VIL[(m,r[7])]=dict(pop=r[9],sc=r[10],scm=r[11],scf=r[12],st=r[13],stm=r[14],stf=r[15])
FS=362697/709418
CUR={'Nirmal':'Nirmal','Nirmal Rural':'Nirmal','Soan':'Nirmal','Laxmanchanda':'Nirmal','Dilawarpur':'Nirmal','Sarangapur':'Nirmal','Mamda':'Nirmal',
     'Narsapur G':'Nirmal + Mudhole','Basar':'Mudhole','Bhainsa':'Mudhole','Kubeer':'Mudhole','Kuntala':'Mudhole','Lokeshwaram':'Mudhole','Mudhole':'Mudhole','Tanoor':'Mudhole',
     'Khanapur':'Khanapur (ST)','Pembi':'Khanapur (ST)','Kaddampeddur':'Khanapur (ST)','Dasturabad':'Khanapur (ST)'}
KEYS=('pop','sc','scm','scf','st','stm','stf')
def fin(d,m):
    d['mus']=MUS[m][0]/MUS[m][1]*d['pop']; d['fem']=d['pop']*FS; d['male']=d['pop']-d['fem']; return d
def row(m,minus=()):
    c=dict(V[m]); d=dict(name=m,mandal=m,cur=CUR[m],y23=FU[m]['y23'],y24=FU[m]['y24'],village=False,**{k:c[k] for k in KEYS})
    for vn in minus:
        for k in KEYS: d[k]-=VIL[(m,vn)][k]
    if minus: d['name']=m+' ('+', '.join(minus)+' తప్ప)'
    return fin(d,m)
def vrow(m,vn,cur):
    d=dict(name=f'{vn} గ్రామం ({m} నుండి)',mandal=m,cur=cur,y23=FU[m]['y23'],y24=FU[m]['y24'],village=True,vname=vn,**VIL[(m,vn)])
    return fin(d,m)
D={p['rank']:p for p in pickle.load(open('/tmp/w/out/nirmal_deep.pkl','rb'))}
P=D[PLAN]
moves=[]  # (to_seat_idx, mandal, village)
for f in P['fixes']:
    for v in f['fix']['villages']: moves.append((f['seat'],v[0],v[1]))
def curac(m):
    c=CUR[m]; return c
SEATS=[]
for i,x in enumerate(P['seats']):
    rs=[]
    for m in x['names']:
        out=[v for (t,mm,v) in moves if mm==m and t!=i]
        rs.append(row(m,out))
    for (t,mm,v) in moves:
        if t==i: rs.append(vrow(mm,v,CUR[mm] if CUR[mm]!='Nirmal + Mudhole' else 'Nirmal + Mudhole'))
    rs.sort(key=lambda r:(r['village'],-r['pop']))
    SEATS.append((x['nm'],rs,x['names']))
order={'Nirmal':0,'Bhainsa':1,'Mudhole':2,'Khanapur':3}
SEATS.sort(key=lambda s:order.get(s[0],1.5))
def tot(rows):
    T={k:sum(r[k] for r in rows) for k in ('pop','sc','scm','scf','st','stm','stf','mus','fem','male')}
    for y in ('y23','y24'): T[y]=[sum(r['pop']*r[y][i] for r in rows)/T['pop'] for i in range(4)]
    return T
# Muslim voter share for AMR seat from user's voter caste file
_c=openpyxl.load_workbook('/tmp/w/up2/caste.xlsx',data_only=True).worksheets[0]
CV={}
for r in _c.iter_rows(values_only=True):
    if r[0] and r[3] is not None and isinstance(r[4],(int,float)) and r[0] not in ('Row Labels','Grand Total'): CV.setdefault(r[0],(r[3],r[4]))
CVN={'Narsapur_G':'Narsapur G','Nirmal_Rural':'Nirmal Rural'}
CV={CVN.get(k,k):v for k,v in CV.items()}
def amr_mv(names):
    if all(m in CV for m in names): return sum(CV[m][0] for m in names)/sum(CV[m][1] for m in names)*100
    return None
if __name__=='__main__':
    for n,rs,names in SEATS:
        T=tot(rs); print(n,T['pop'],round((T['pop']/192328-1)*100,1),[r['name'] for r in rs],round(T['sc']/T['pop']*100,1),round(T['st']/T['pop']*100,1),amr_mv(names))
