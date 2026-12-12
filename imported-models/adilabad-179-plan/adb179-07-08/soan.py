import sys,os; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
from seatsC import *
os.chdir('/tmp/w/n78')
import pandas as pd, geopandas as gpd, shapely.wkb as wkb, openpyxl
from shapely.ops import voronoi_diagram
from shapely.geometry import MultiPoint
wb=openpyxl.load_workbook('/tmp/x/ec2f0d4e-f275-40ee-9a2c-b71ee65e2cac.xlsx',read_only=True); ws=wb['Compleate Dist']
V={r[7]:(r[9],r[10],r[13]) for r in ws.iter_rows(values_only=True) if r[6]=='Soan'}
print(len(V), V)
t=pd.read_parquet('/tmp/soan/division.parquet'); t['name']=t.names.apply(lambda n:n['primary'] if n is not None else None)
t['geometry']=t.geometry.apply(lambda b:wkb.loads(bytes(b))); g=gpd.GeoDataFrame(t,geometry='geometry',crs=4326).to_crs(32644)
soan=G['Soan']; inn=g[g.geometry.within(soan.buffer(800))]
print(inn.name.tolist())
print(sorted(inn.name.dropna().tolist()))
NM={}
pts={}
for r in inn.itertuples():
    n=r.name
    for k in V:
        if n and (n.lower().replace(' ','')==k.lower().replace(' ','').replace('(new)','new') or n.lower()==k.lower()): pts[k]=r.geometry
print('matched',sorted(pts), 'missing',[k for k in V if k not in pts])
ALIAS={'Siddankunta':'Siddankunta (New)','Sahakari':'Shakari','Left Pochampad':'Old Pochampad'}
for r in inn.itertuples():
    if r.name in ALIAS: pts[ALIAS[r.name]]=r.geometry
nrw=G['Nirmal Rural W']; nre=G['Nirmal Rural E']
for k,p in sorted(pts.items(),key=lambda x:x[1].distance(nrw)):
    print(f"{k:20s} dNRW {p.distance(nrw)/1000:5.1f} km  dNRE {p.distance(nre)/1000:5.1f}  pop {V[k][0]}  inSoan {soan.contains(p)}")
vd=voronoi_diagram(MultiPoint(list(pts.values())),envelope=soan.buffer(5000))
cell={}
for c in vd.geoms:
    for n,p in pts.items():
        if c.contains(p): cell[n]=c.intersection(soan)
touch=[n for n,c in cell.items() if c.buffer(100).intersects(nrw)]
print('cells touching NR-W',touch, sum(V[n][0] for n in touch))
print('NR-W touches Soan?', nrw.buffer(100).intersects(soan), round(nrw.buffer(100).intersection(soan.boundary).length/1000,1),'km')
import pickle; pickle.dump((pts,cell),open('soancells.pkl','wb'))
