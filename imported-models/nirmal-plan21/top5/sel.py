import os,sys,importlib,warnings;warnings.filterwarnings('ignore')
sys.path.insert(0,'/tmp/w/p21/gen');sys.path.insert(0,'/tmp/w/p21')
import geopandas as gpd
from shapely.ops import unary_union
from model import prob23
A=gpd.read_file('/tmp/w/out/units.gpkg'); A=A[A.District=='Nirmal']
G={r.label:r.geometry for r in A.itertuples()}
os.environ['PLAN']='21'; import dataP
res=[]
for p in sorted(dataP.D):
    os.environ['PLAN']=str(p)
    try: importlib.reload(dataP)
    except Exception as e: continue
    if not dataP.P.get('fixable',True) and dataP.P['fixes']==[]: pass
    nv=sum(f['fix']['n'] for f in dataP.P['fixes'])
    out={'p':p,'nv':nv}
    ok=True; cm=1
    for n,rs,names in dataP.SEATS:
        u=unary_union([G[m].buffer(1) for m in names]); k=len(u.geoms) if u.geom_type=='MultiPolygon' else 1
        if k>1: ok=False
        cm=min(cm,u.area/u.convex_hull.area)
        T=dataP.tot(rs); out[n]=round(prob23(T,8)*100); out[n+'_pop']=T['pop']
        if not (173095<=T['pop']<=211561): ok=False
    out['cont']=ok; out['comp']=round(cm,2)
    out['nr']=any('Nirmal Rural' in names and 'Nirmal' in names for n,rs,names in dataP.SEATS)
    res.append(out)
import json; json.dump(res,open('sel.json','w'))
for o in sorted(res,key=lambda o:-o.get('Nirmal',0)):
    if o['cont'] and o['nv']<=2: print(o['p'],o['nv'],o['comp'],o['Nirmal'],o.get('Bhainsa'),o.get('Mudhole'),o.get('Khanapur'),o['nr'],o['Nirmal_pop'])
