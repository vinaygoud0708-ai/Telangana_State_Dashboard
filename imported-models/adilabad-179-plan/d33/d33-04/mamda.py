import sys,os,io,contextlib; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    from seatsC import *
os.chdir('/tmp/w/n4s')
import pandas as pd, geopandas as gpd, shapely.wkb as wkb, openpyxl, difflib, pickle
from shapely.ops import voronoi_diagram
from shapely.geometry import MultiPoint
ws=openpyxl.load_workbook('/tmp/x/ec2f0d4e-f275-40ee-9a2c-b71ee65e2cac.xlsx',read_only=True)['Compleate Dist']
V={r[7]:(r[9],r[10],r[13]) for r in ws.iter_rows(values_only=True) if r[6]=='Mamda'}
t=pd.read_parquet('/tmp/mav/div_mam.parquet'); t['name']=t.names.apply(lambda n:n['primary'] if n is not None else None)
t['geometry']=t.geometry.apply(lambda b:wkb.loads(bytes(b))); g=gpd.GeoDataFrame(t,geometry='geometry',crs=4326).to_crs(32644)
M=G['Mamda']; inn=g[g.geometry.within(M.buffer(500))]
names=[n for n in inn.name if n]
print(sorted(names))
pts={}
def norm(s): return s.lower().replace('(r.c)','').replace(' ','').replace('-','')
for k in V:
    best=difflib.get_close_matches(norm(k.split('@')[0].split('Kothur')[0] if k.startswith('Adarsa') else k),[norm(n) for n in names],n=1,cutoff=0.75)
    if best:
        n=[x for x in names if norm(x)==best[0]][0]; pts[k]=inn[inn.name==n].geometry.iloc[0]
print('missing',[(k,V[k][0]) for k in V if k not in pts and V[k][0]>0])
vd=voronoi_diagram(MultiPoint(list(pts.values())),envelope=M.buffer(8000))
cell={}
for c in vd.geoms:
    for n,p in pts.items():
        if c.contains(p): cell[n]=c.intersection(M)
K=G['Khanapur']; X=G['Laxmanchanda']; E=G['Nirmal Rural E']; P=G['Pembi']
for n,c in sorted(cell.items(),key=lambda x:x[1].centroid.x):
    print(f"{n:38s} pop {V[n][0]:5d} SC {V[n][1]/max(V[n][0],1)*100:5.1f} touchK {c.buffer(100).intersects(K)} touchLax {c.buffer(100).intersects(X)} touchNRE {c.buffer(100).intersects(E)} x {c.centroid.x:.0f} y {c.centroid.y:.0f}")
pickle.dump((pts,cell,V),open('mamcells.pkl','wb'))
