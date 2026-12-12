import geopandas as gpd, pandas as pd, json, ast, openpyxl
from shapely.ops import unary_union
from shapely.geometry import MultiPolygon
g=gpd.read_file('/mnt/project-files/adilabad-geography/data/units.gpkg')
MERGE={}
g['u']=g.name.map(lambda x:MERGE.get(x,x))
g=g.dissolve(by='u',aggfunc={'dist':'first'}).reset_index()
# split Nirmal Rural
i=g.index[g.u=='Nirmal Rural'][0]; geom=g.geometry[i]
parts=sorted(geom.geoms,key=lambda p:p.area)
w,e=parts[0],parts[1]
print('NR parts km2',w.area/1e6,e.area/1e6)
g=pd.concat([g.drop(index=i),gpd.GeoDataFrame([{'u':'Nirmal Rural W','dist':'Nirmal','geometry':w},{'u':'Nirmal Rural E','dist':'Nirmal','geometry':e}],crs=g.crs)]).reset_index(drop=True)
g=gpd.GeoDataFrame(g,geometry='geometry',crs=g.crs)
import sys
CENSUS=sys.argv[1] if len(sys.argv)>1 else '/tmp/up/c.xlsx'
d=pd.read_csv('/tmp/d/newmandal.csv')
MAP={'AIDILABAD (RURAL)':'Adilabad Rural','BHEEMPUR':'Bheempoor','GADIGUDA':'Gadiguda','Gudihathnoor':'Gudihathnur','INDERVELLY':'Inderavelly','Jainath':'Jainad','MAVALA':'Mavala','SIRIKONDA':'Sirikonda','Utnoor':'Utnur','Rebbana':'Rebbena','Sirpur (T)':'Sirpur T','Sirpur_U':'Sirpur U','Wankdi':'Wankidi','Mancherial (M + OG)':'Mancherial','Nennal':'Nennel','Kaddam (Peddur)':'Kaddampeddur','Lokeswaram':'Lokeshwaram','Narsapur(G)*':'Narsapur G','Nirmal (M)':'Nirmal'}
TOWN={'Adilabad Urban':'Adilabad','Mavala':'Adilabad','Ichoda':'Boath','Utnur':'Khanapur','Asifabad':'Asifabad','Jainoor':'Asifabad','Kagaznagar':'Sirpur','Bellampalle':'Bellampalli','Chennur':'Chennur','Kasipet':'Bellampalli','Luxettipet':'Mancherial','Mancherial':'Mancherial','Mandamarri':'Chennur','Naspur':'Mancherial','Bhainsa':'Mudhole','Khanapur':'Khanapur','Nirmal':'Nirmal'}
OLD={}; OLDMUS={}
vo=json.load(open('/mnt/project-files/adilabad-179-plan/all-plans/vill_old.json'))['agg']
for r in d.itertuples():
    n=MAP.get(r.mandal,r.mandal); old={}
    for k,v in ast.literal_eval(r.oldAC.replace('None',"'NONE'")).items():
        k=TOWN[n] if k=='NONE' else k.split(' (')[0]; old[k]=old.get(k,0)+v
    OLD[n]=(old,f'{r.dist}|{r.mandal}',r.pop)
for a_,b_ in (('Bhoraj','Jainad'),('Sathnala','Jainad'),('Sonala','Boath')): OLD[a_]=OLD[b_]
# primary census: user's statewide village workbook
NN={'Bazarhatnoor':'Bazarhathnoor','Bheempur':'Bheempoor','Gudihatnoor':'Gudihathnur','Jainath':'Jainad','Utnoor':'Utnur','Dahegoan':'Dahegaon','Koutala':'Kouthala','Penchicalpet':'Penchikalpet','Sirpur (T)':'Sirpur T','Bellampally':'Bellampalle','Dandepally':'Dandepalle','Kannepally':'Kannepalli','Kotapally':'Kotapalle','Vemanpally':'Vemanpalle','Kaddam Peddur':'Kaddampeddur','Lokeswaram':'Lokeshwaram','Mamada':'Mamda','Nirmal U':'Nirmal'}
DD={'Adilabad':'Adilabad','Kumuram Bheem Asifabad':'Asifabad','Mancherial':'Mancherial','Nirmal':'Nirmal'}
wb=openpyxl.load_workbook(CENSUS,read_only=True); ws=wb.worksheets[0]
R={}
for i,r in enumerate(ws.iter_rows(values_only=True)):
    if i==0 or r[3] not in DD: continue
    n=NN.get(r[4],r[4]); x=R.setdefault(n,dict(pop=0,sc=0,st=0))
    x['pop']+=r[8] or 0; x['sc']+=r[14] or 0; x['st']+=r[17] or 0
for n,x in R.items():
    x['old'],x['vkey'],x['oldpop']=OLD[n]
nr=R.pop('Nirmal Rural')
R['Nirmal Rural W']=dict(pop=19154,sc=3004,st=1660,old={'Nirmal':19154},vkey=None,oldpop=1)
R['Nirmal Rural E']=dict(pop=nr['pop']-19154,sc=nr['sc']-3004,st=nr['st']-1660,old={'Nirmal':nr['pop']-19154},vkey=None,oldpop=1)
assert set(R)==set(g.u), (set(R)^set(g.u))
# Muslim
wb=openpyxl.load_workbook('/tmp/x/mus.xlsx',read_only=True)['State Muslim Data']
RATE={}
for r in wb.iter_rows(values_only=True):
    if r[0] in ('Adilabad','Komaram Bheem','Mancherial','Nirmal'): RATE[r[1]]=r[3]/r[2]
ALIAS={'Jainath':'Jainad','Sirpur_U':'Sirpur','Bellampalle Urban':'Bellampalle','Chennur Urban':'Chennur','Nirmal (M)':'Nirmal'}
MF=json.load(open('/mnt/project-files/nirmal-deep-study/mus_fix.json'))
for n,x in R.items():
    if n.startswith('Nirmal Rural'):
        m,p=MF['Nirmal Rural']; x['mus']=m*x['pop']/p
    elif n in MF: m,p=MF[n]; x['mus']=m*x['pop']/p
    else:
        a=vo.get(x['vkey']) or vo.get(x['vkey']+' '); tot=sum(a.values())
        x['mus']=sum(RATE[ALIAS.get(t,t)]*v for t,v in a.items())*x['pop']/tot
print('mus',round(sum(x['mus'] for x in R.values())),'pop',sum(x['pop'] for x in R.values()))
# votes  [bjp, best other] 2023 ; [bjp, inc] 2024
F=json.load(open('/mnt/project-files/adilabad-computer-maps/f20units.json'))
V24={r.segment:(r.bjp24,r.inc24) for r in pd.read_csv('/mnt/project-files/adilabad-pc/ls2024_segments.csv').itertuples()}
V23={r.ac:(r.bjp,r.brs,r.inc) for r in pd.read_csv('/mnt/project-files/adilabad-computer-maps/v2023.csv').itertuples()}
for n,x in R.items():
    if x.get('dist')=='Nirmal' or n in F or n.startswith('Nirmal Rural'):
        f=F['Nirmal Rural' if n.startswith('Nirmal Rural') else n]; a,b=f['y23'],f['y24']
        x['v23']=[a[2],a[0],a[1]]; x['v24']=[b[2],b[1]]
    else:
        o=x['old']; p=sum(o.values())
        x['v24']=[sum(V24[ac][k]*v for ac,v in o.items())/p for k in range(2)]
        x['v23']=[sum(V23[ac][k]*v for ac,v in o.items())/p for k in range(3)]
for n,x in R.items(): x['dist']=g.loc[g.u==n,'dist'].iloc[0]
# adjacency + road links
link={'none':0,'weak':1,'medium':2,'strong':3}
b=pd.read_csv('/mnt/project-files/adilabad-geography/mandal_borders.csv')
L={}
for r in b.itertuples():
    a=MERGE.get(r.a,r.a); c=MERGE.get(r.b,r.b)
    if a==c: continue
    k=tuple(sorted((a,c))); 
    v=(link[r.link],r.barrier if isinstance(r.barrier,str) else '',r.roads_txt if isinstance(r.roads_txt,str) else '',r.rivers if isinstance(r.rivers,str) else '')
    if k not in L or v[0]>L[k][0]: L[k]=v
names=sorted(R); idx={n:i for i,n in enumerate(names)}
G=g.set_index('u').geometry
adj=[]
for i,a in enumerate(names):
    for j in range(i+1,len(names)):
        c=names[j]; ln=G[a].boundary.intersection(G[c].buffer(5)).length
        if ln>200:
            k=tuple(sorted((a,c)))
            if 'Nirmal Rural' in a or 'Nirmal Rural' in c:
                kk=tuple(sorted((a.replace(' W','').replace(' E',''),c.replace(' W','').replace(' E',''))))
                lv=L.get(kk,(2,'','',''))
            else: lv=L.get(k,(0,'','',''))
            adj.append([i,j,round(ln/1000,1),lv[0],lv[1],lv[2]])
adj=[e for e in adj if {names[e[0]],names[e[1]]}!={'Basar','Tanoor'}]
if not any({names[e[0]],names[e[1]]}=={'Mudhole','Lokeshwaram'} for e in adj):
    adj.append([idx['Lokeshwaram'],idx['Mudhole'],0,1,'','Ashta village link (user)'])
print('edges',len(adj))
# geometry for svg
from shapely.geometry import mapping
gg=G.simplify(250)
minx,miny,maxx,maxy=unary_union(list(G)).bounds
S=1000/(maxx-minx)
def path(geom):
    out=''
    polys=geom.geoms if hasattr(geom,'geoms') else [geom]
    for p in polys:
        cs=list(p.exterior.coords)
        out+='M'+'L'.join(f'{(x-minx)*S:.0f},{(maxy-y)*S:.0f}' for x,y in cs)+'Z'
    return out
U=[]
for n in names:
    x=R[n]; c=G[n].representative_point()
    U.append(dict(n=n,d=x['dist'],p=int(x['pop']),sc=int(x['sc']),st=int(x['st']),mu=round(x['mus']),v23=[round(v,2) for v in x['v23']],v24=[round(v,2) for v in x['v24']],old=x['old'],path=path(gg[n]),cx=round((c.x-minx)*S),cy=round((maxy-c.y)*S),area=round(G[n].area/1e6)))
# district outlines
dd=g.dissolve(by='dist').geometry.simplify(250)
DO={k:path(v) for k,v in dd.items()}
json.dump(dict(units=U,adj=adj,dist=DO,W=1000,H=round((maxy-miny)*S)),open('/tmp/d/data.json','w'))
print(len(U),'H',round((maxy-miny)*S))
for n in names: print(n,R[n]['dist'],R[n]['pop'],[round(v,1) for v in R[n]['v23']],[round(v,1) for v in R[n]['v24']],round(R[n]['mus']))
# ---- extras
D=json.load(open('/tmp/d/data.json'))
D['source']='Telangana_2011_Census V1 (village file, user)'
def lpath(geom):
    if geom.is_empty: return ''
    gs=geom.geoms if hasattr(geom,'geoms') else [geom]
    out=''
    for s in gs:
        if s.geom_type=='LineString':
            cs=list(s.coords); out+='M'+'L'.join(f'{(x-minx)*S:.0f},{(maxy-y)*S:.0f}' for x,y in cs)
        elif hasattr(s,'geoms'): out+=lpath(s)
    return out
from shapely.ops import linemerge
for e in D['adj']:
    a,c=names[e[0]],names[e[1]]
    ln=G[a].boundary.intersection(G[c].buffer(20))
    try: ln=linemerge(ln) if ln.geom_type=='MultiLineString' else ln
    except Exception: pass
    e.append(lpath(ln.simplify(250)))
for k,n in enumerate(names):
    D['units'][k]['per']=round(G[n].length/1000,1)
    D['units'][k]['area']=round(G[n].area/1e6,1)
    parts=list(G[n].geoms) if hasattr(G[n],'geoms') else [G[n]]
    D['units'][k]['np']=len(parts)
# part adjacency for multi-part units: for each adj edge, which part of each touches
def partof(n,other):
    parts=list(G[n].geoms) if hasattr(G[n],'geoms') else [G[n]]
    return [pi for pi,p in enumerate(parts) if p.boundary.intersection(G[other].buffer(5)).length>200]
for e in D['adj']:
    a,c=names[e[0]],names[e[1]]
    e.append([partof(a,c),partof(c,a)])
D['outline']=path(unary_union(list(G)).simplify(250))
json.dump(D,open('/tmp/d/data.json','w'))
print([ (u['n'],u['np']) for u in D['units'] if u['np']>1])
print(len(json.dumps(D)))
