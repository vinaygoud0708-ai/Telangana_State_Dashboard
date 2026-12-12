import geopandas as gpd, pandas as pd, pickle, json, math, itertools, networkx as nx
from shapely.ops import unary_union
u=gpd.read_file('/tmp/w/out/units.gpkg'); L=u.label.tolist(); I={l:i for i,l in enumerate(L)}
POP=u['pop'].tolist(); SC=u.sc.tolist(); ST=u.st.tolist(); DI=u.District.tolist(); GEO=u.geometry.tolist()
AVG=35003674/179
b=pd.read_csv('/mnt/project-files/adilabad-geography/mandal_borders.csv')
G2U={'Bhoraj':'Bhoraj + Jainad + Sathnala','Jainad':'Bhoraj + Jainad + Sathnala','Sathnala':'Bhoraj + Jainad + Sathnala','Boath':'Boath + Sonala','Sonala':'Boath + Sonala'}
RK={'none':0,'weak':1,'medium':2,'strong':3}
LINK={}
for r in b.itertuples():
    a=G2U.get(r.a,r.a); c=G2U.get(r.b,r.b)
    if a==c: continue
    k=frozenset((I[a],I[c])); LINK[k]=max(LINK.get(k,0),RK[r.link])
LINK[frozenset((I["Basar"],I["Tanoor"]))]=-1
LINK[frozenset((I["Mudhole"],I["Lokeshwaram"]))]=1  # user: Ashta village links
def pp(g): return 4*math.pi*g.area/g.length**2
CACHE={}
def seatinfo(s):
    if s in CACHE: return CACHE[s]
    g=unary_union([GEO[i] for i in s]); one=g.buffer(30).geom_type=='Polygon'
    H=nx.Graph(); H.add_nodes_from(s)
    for x,y in itertools.combinations(s,2):
        if LINK.get(frozenset((x,y)),-9)>=2: H.add_edge(x,y)
    road=nx.is_connected(H)
    H1=nx.Graph(); H1.add_nodes_from(s)
    for x,y in itertools.combinations(s,2):
        if LINK.get(frozenset((x,y)),-9)>=1: H1.add_edge(x,y)
    weak=nx.is_connected(H1)
    p=sum(POP[i] for i in s)
    d=len(set(DI[i] for i in s))
    r=dict(one=one,road=road,weak=weak,pp=pp(g),pop=p,sc=sum(SC[i] for i in s)/p,st=sum(ST[i] for i in s)/p,nd=d,geom=g)
    CACHE[s]=r; return r
