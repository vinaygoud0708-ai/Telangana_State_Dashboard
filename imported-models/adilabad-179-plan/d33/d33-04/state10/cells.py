# village points (Overture) -> Voronoi cells per mandal for all Nirmal villages (V1 census)
import pandas as pd, geopandas as gpd, shapely.wkb as wkb, pickle, difflib, collections, sys
from shapely.ops import voronoi_diagram, unary_union
from shapely.geometry import MultiPoint
rows=pickle.load(open('/tmp/rc/rows.pkl','rb')); R=[r for r in rows if r['new_district']=='Nirmal']
u=gpd.read_file('/mnt/project-files/adilabad-geography/data/units.gpkg'); u=u[u.dist=='Nirmal']; G={r.name:r.geometry for r in u.itertuples()}
MAPN={'Kaddam Peddur':'Kaddampeddur','Lokeswaram':'Lokeshwaram','Mamada':'Mamda','Nirmal U':'Nirmal'}
t=pd.read_parquet('/tmp/rc/div_nirmal.parquet'); t['name']=t.names.apply(lambda n:n['primary'] if n is not None else None)
t['geometry']=t.geometry.apply(lambda b:wkb.loads(bytes(b))); g=gpd.GeoDataFrame(t,geometry='geometry',crs=4326).to_crs(32644)
g=g[g.geometry.geom_type=='Point']
def norm(s): return s.lower().replace('(r.c)','').replace('(new)','').replace('(old)','').replace(' ','').replace('-','').replace('.','')
V={}; P={}; miss=[]
for m in sorted(set(r['new_mandal'] for r in R)):
    gm=MAPN.get(m,m); M=G[gm]; inn=g[g.geometry.within(M.buffer(300))]
    names=list(inn.name.dropna()); nn=[norm(x) for x in names]
    rs=[r for r in R if r['new_mandal']==m]
    for r in rs:
        key=(m,r['village_name_2011'].strip()); V[key]=r
        if m=='Nirmal U': continue
        q=norm(r['village_name_2011'].split('@')[0])
        b=difflib.get_close_matches(q,nn,n=1,cutoff=0.78)
        if b:
            n=names[nn.index(b[0])]; P[key]=inn[inn.name==n].geometry.iloc[0]
        else: miss.append((m,r['village_name_2011'],r['TOT_P']))
print('missing',len(miss),sum(x[2] for x in miss)); print(miss)
C={}
for m in sorted(set(k[0] for k in P)):
    gm=MAPN.get(m,m); M=G[gm]; ks=[k for k in P if k[0]==m]
    # de-duplicate identical points
    pts=MultiPoint([P[k] for k in ks]); vd=voronoi_diagram(pts,envelope=M.buffer(10000))
    for c in vd.geoms:
        for k in ks:
            if c.contains(P[k]) and k not in C: C[k]=c.intersection(M)
    got=unary_union([C[k] for k in ks if k in C])
    print(m,len(ks),'cells',sum(1 for k in ks if k in C), round(got.area/M.area,3))
pickle.dump(dict(V=V,P=P,C=C,G=G,miss=miss),open('/tmp/rc/cells.pkl','wb'))
