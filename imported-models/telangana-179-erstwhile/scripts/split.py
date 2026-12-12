import geopandas as gpd, pandas as pd, numpy as np, json
from shapely.geometry import box
from shapely.ops import unary_union
U=gpd.read_file('/tmp/w/units0.gpkg')
SEATS={'Adilabad':14,'Hyderabad':20,'Karimnagar':19,'Khammam':13,'Mahbubnagar':21,'Medak':16,'Nalgonda':18,'Nizamabad':13,'Rangareddy':27,'Warangal':18}
avg={e:U[U.ed==e]['pop'].sum()/k for e,k in SEATS.items()}
big=U[(U['pop']>125000)&(U.ed!='Adilabad')]
print(big[['en','ed','pop']])
def halves(g):
    x0,y0,x1,y1=g.bounds; best=None
    for ax in (0,1):
        lo,hi=(x0,x1) if ax==0 else (y0,y1)
        for _ in range(40):
            mid=(lo+hi)/2
            b=box(x0,y0,mid,y1) if ax==0 else box(x0,y0,x1,mid)
            a=g.intersection(b).area/g.area
            if a<0.5: lo=mid
            else: hi=mid
        A=g.intersection(b); B=g.difference(b)
        sc=A.length**2/A.area+B.length**2/B.area
        if best is None or sc<best[0]: best=(sc,A,B,ax)
    return best
rows=[]
m=gpd.read_file('/tmp/geo/m/M.shp').set_crs(32644,allow_override=True)
def strips(g,n):
    x0,y0,x1,y1=g.bounds; ax=0 if (x1-x0)>=(y1-y0) else 1
    lo0,hi0=(x0,x1) if ax==0 else (y0,y1); cuts=[]
    for q in range(1,n):
        lo,hi=lo0,hi0
        for _ in range(40):
            mid=(lo+hi)/2; bb=box(x0,y0,mid,y1) if ax==0 else box(x0,y0,x1,mid)
            if g.intersection(bb).area/g.area<q/n: lo=mid
            else: hi=mid
        cuts.append(mid)
    edges=[lo0-1]+cuts+[hi0+1]; out=[]
    for q in range(n):
        bb=box(edges[q],y0-1,edges[q+1],y1+1) if ax==0 else box(x0-1,edges[q],x1+1,edges[q+1])
        out.append(g.intersection(bb))
    lab=['పడమర','మధ్య-పడమర','మధ్య-తూర్పు','తూర్పు'] if ax==0 else ['దక్షిణం','మధ్య-దక్షిణం','మధ్య-ఉత్తరం','ఉత్తరం']
    le=['W','CW','CE','E'] if ax==0 else ['S','CS','CN','N']
    if n==2: lab,le=[lab[0],lab[3]],[le[0],le[3]]
    if n==3: lab,le=[lab[0],'మధ్య',lab[3]],[le[0],'C',le[3]]
    return list(zip(le,lab,out))
import math
for i,r in big.iterrows():
    n=max(2,math.ceil(r['pop']/85000))
    if r.en=='Nizamabad North':
        parts=[]
        for nm in ('Nizamabad North','Nizamabad South'):
            gg=m[m.Mandal==nm].geometry.iloc[0].buffer(0)
            parts+= [(nm+' '+le,nm+' '+lb,g,0.25) for le,lb,g in strips(gg,2)]
    else:
        parts=[(r.en+' '+le,r.en+' '+lb,g,1/n) for le,lb,g in strips(r.geometry,n)]
    for en,nm,g,f in parts:
        d=r.copy(); d['en']=en; d['name']=nm; d['kind']='part'; d['pop']=r['pop']*f; d['sc']=r.sc*f; d['st']=r.st*f; d['geometry']=g; rows.append(d)
U=pd.concat([U.drop(index=big.index),gpd.GeoDataFrame(rows,crs=U.crs)]).reset_index(drop=True)
U=gpd.GeoDataFrame(U,geometry='geometry',crs=32644)
U['geometry']=U.geometry.buffer(0)
U['uid']=range(len(U))
# adjacency
sidx=U.sindex; E={}
K=U.kind.values
for i,g in enumerate(U.geometry):
    urb_i=K[i] in ('ward','rest','part')
    for j in sidx.query(g.buffer(300),predicate='intersects'):
        if j<=i: continue
        urb=urb_i or K[j] in ('ward','rest','part')
        bf=250 if urb else 30
        if not g.buffer(bf).intersects(U.geometry[j]): continue
        L=g.boundary.intersection(U.geometry[j].buffer(bf)).length
        if L>150: E[(i,int(j))]=L
import itertools
nb={}
for (a,b) in E: nb.setdefault(a,set()).add(b); nb.setdefault(b,set()).add(a)
for z in [i for i in range(len(U)) if U['pop'][i]<1 and U.kind[i]=='rest' and U.ed[i]=='Hyderabad']:
    for a,b in itertools.combinations(sorted(nb.get(z,())),2):
        if U.ed[a]==U.ed[b] and (a,b) not in E: E[(a,b)]=200.0
print('units',len(U),'edges',len(E))
U.to_file('/tmp/w/units.gpkg'); json.dump([[a,b,l] for (a,b),l in E.items()],open('/tmp/w/adj.json','w'))
import networkx as nx
Gr=nx.Graph(); Gr.add_nodes_from(range(len(U))); Gr.add_edges_from(E)
for e in SEATS:
    sub=Gr.subgraph([i for i in range(len(U)) if U.ed[i]==e]); cc=list(nx.connected_components(sub))
    print(e,len(sub),'components',len(cc),[ [U.en[i] for i in c] for c in cc if len(c)<5])
