# Builds adbm.json: the 10 ADBM models (erstwhile Adilabad, 179 basis) as SVG-ready geometry for the dashboard's "10 models" view.
# Inputs: adilabad-10-models/final.pkl, adilabad-geography/data/units.gpkg, telangana-179-erstwhile/units.gpkg (neighbours, state)
import pickle, json, sys
import geopandas as gpd
from shapely.geometry import box, Point
from shapely.ops import unary_union
P='/mnt/project-files/'
F=pickle.load(open(P+'adilabad-10-models/final.pkl','rb'))
g=gpd.read_file(P+'adilabad-geography/data/units.gpkg'); GEO={r.name:r.geometry for r in g.itertuples()}
ts=gpd.read_file(P+'telangana-179-erstwhile/units.gpkg')
INSIDE=['Adilabad','Kumuram Bheem Asifabad','Mancherial','Nirmal']
ALL=unary_union([x.buffer(30) for x in GEO.values()]).buffer(-30)
x0,y0,x1,y1=ALL.bounds; dx=(x1-x0)*0.05; dy=(y1-y0)*0.07
x0-=dx;x1+=dx;y0-=dy;y1+=dy; B=box(x0,y0,x1,y1)
W=1000; S=W/(x1-x0); H=round((y1-y0)*S)
def pt(x,y): return f'{(x-x0)*S:.0f},{(y1-y)*S:.0f}'
def path(geom,tol=120):
    geom=geom.simplify(tol)
    out=''
    for poly in getattr(geom,'geoms',[geom]):
        if poly.geom_type!='Polygon': continue
        for ring in [poly.exterior,*poly.interiors]:
            out+='M'+'L'.join(pt(x,y) for x,y in ring.coords)+'Z'
    return out
def xy(p): return [round((p.x-x0)*S,1),round((y1-p.y)*S,1)]
units=[]
for u in F['units']:
    G=GEO[u['n']]; units.append(dict(n=u['n'],d=u['d'],p=u['p'],sc=u['sc'],st=u['st'],path=path(G,80),c=xy(G.representative_point())))
DCOL={'Adilabad':'#ff7f00','Asifabad':'#00a651','Mancherial':'#8b4513','Nirmal':'#e600e6'}
dists={d:path(unary_union([GEO[u['n']].buffer(40) for u in F['units'] if u['d']==d]).buffer(-40),150) for d in DCOL}
# neighbours (grey) + state outline
ts['k']=1; DIS=ts.dissolve('nd').reset_index()
nb=[]
for r in DIS[~DIS.nd.isin(INSIDE)].itertuples():
    gg=r.geometry.intersection(B)
    if gg.is_empty or gg.area<B.area*0.004: continue
    nb.append(dict(n=r.nd,path=path(gg,200),c=xy(gg.representative_point())))
TS=ts.dissolve().geometry.iloc[0]
tsb=TS.boundary.intersection(B.buffer(-1))
def lpath(geom):
    out=''
    for ln in getattr(geom,'geoms',[geom]):
        if ln.geom_type=='LineString': out+='M'+'L'.join(pt(x,y) for x,y in ln.simplify(200).coords)
    return out
PTS=[('MAHARASHTRA',78.45,20.0),('MAHARASHTRA',79.4,19.85),('MAHARASHTRA',77.55,19.25),('MAHARASHTRA',77.3,18.45),('CHHATTISGARH',80.75,18.8)]
sp=gpd.GeoSeries([Point(x,y) for _,x,y in PTS],crs=4326).to_crs(ts.crs)
states=[]
for (n,_,_),p in zip(PTS,sp):
    if TS.contains(p): continue
    if x0+(x1-x0)*.08<=p.x<=x1-(x1-x0)*.08 and y0+(y1-y0)*.04<=p.y<=y1-(y1-y0)*.04: states.append(dict(n=n,c=xy(p)))
models=[]
for m in F['models']:
    seats=[]
    for D in m['dists']:
        for s in D['seats']:
            G=unary_union([GEO[n].buffer(30) for n in s['mandals']]).buffer(-30)
            r=s['res']
            seats.append(dict(d=D['d'],no=s['no'],name=s['name'],mandals=s['mandals'],p=s['p'],sc=s['sc'],st=s['st'],scp=round(s['scp'],2),stp=round(s['stp'],2),
                dev=round(s['dev'],1),area=round(G.area/1e6),pp=round(4*3.14159265*G.area/G.length**2,3),res=r[0],how=r[1],why=r[2],path=path(G,100),c=xy(G.representative_point())))
    pc=m['pc']
    models.append(dict(code=m['code'],share=round(m['share'],1),count=m['count'],dsh={D['d']:round(D['pd'],1) for D in m['dists']},
        lcode={D['d']:D['lcode'] for D in m['dists']},avg={D['d']:round(D['avg']) for D in m['dists']},seats=seats,
        pc=dict(out=pc['out'],out_m=pc['out_m'],p=pc['p'],scp=round(pc['scp'],2),stp=round(pc['stp'],2),names=pc['names'])))
out=dict(W=W,H=H,mpu=round(1/S,3),units=units,dists=dists,dcol=DCOL,nb=nb,ts=lpath(tsb),states=states,models=models,
    ncombo=F['ncombo'],nsols=F['nsols'],adbpc=F['adbpc'],top=round(sum(m['share'] for m in F['models']),1))
json.dump(out,open(sys.argv[1] if len(sys.argv)>1 else 'adbm.json','w'),ensure_ascii=False,separators=(',',':'))
print(W,H,len(nb),[s['n'] for s in states],len(json.dumps(out)))
