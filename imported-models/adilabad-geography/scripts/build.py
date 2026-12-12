import geopandas as gpd, pandas as pd, numpy as np, pyarrow.parquet as pq, shapely, json
from shapely import wkb
from shapely.ops import unary_union
import rasterio
from rasterio.transform import from_origin
from rasterio.features import rasterize
U='EPSG:32644'
m=gpd.read_file('data/adb.gpkg').to_crs(U)
m['name']=m.Mandal.str.replace('_',' ')
m['dist']=m.District.replace({'Kumurambheem Asifabad':'Asifabad'})
m=m.dissolve(by=['dist','name']).reset_index()[['dist','name','geometry']]
m['area']=m.area/1e6
m['parts']=m.geometry.map(lambda g: len(g.geoms) if g.geom_type=='MultiPolygon' else 1)
def load(k):
    t=pq.read_table(f'data/ov_{k}.parquet').to_pandas()
    t['nm']=t.names.map(lambda n: n['primary'] if n is not None else None)
    t['geometry']=t.geometry.map(lambda b: wkb.loads(bytes(b)))
    return gpd.GeoDataFrame(t,geometry='geometry',crs=4326).to_crs(U)
W=load('water'); R=load('roads'); L=load('landuse')
def refs(x):
    if x is None: return ''
    return ','.join(sorted(set(str(e.get('ref')) for e in x if e.get('ref'))))
R['ref']=R.routes.map(refs)
def nh(r):
    out=[]
    for p in r.split(','):
        if not p: continue
        if p.startswith('SH'): out.append(p)
        elif p[0].isdigit(): out.append('NH'+p)
    return ','.join(out)
R['ref']=R.ref.map(nh)
# rivers
MAJOR={'godhavari':'Godavari','Godavari':'Godavari','Penganga':'Penganga','Pranhita':'Pranahita','Wardha':'Wardha','Wardha River':'Wardha','Kaddam':'Kadem','Wainganga':'Wainganga','Pedda Vagu':'Pedda Vagu','Sirpur Vagu':'Sirpur Vagu','Swarna':'Swarna','Mathadi Vagu':'Mathadi Vagu','Gundi':'Gundi','Raja Vagu':'Raja Vagu','Hussain Miya Vagu':'Hussain Miya Vagu','Erai River':'Erai','Satnala':'Satnala'}
riv=W[W.subtype.isin(['river','stream'])].copy()
riv['rn']=riv.nm.map(lambda x: MAJOR.get(x) if x else None)
named=riv[riv.rn.notna()]
# big unnamed river polygons and reservoirs -> name by nearest named line
poly=W[(W.geometry.geom_type.isin(['Polygon','MultiPolygon']))&(W.area>2e5)&(W.subtype.isin(['river','reservoir','lake','water']))].copy()
nl=named[named.geometry.geom_type.isin(['LineString','MultiLineString'])]
def nearest(g):
    d=nl.distance(g); i=d.idxmin(); return nl.loc[i,'rn'] if d.min()<1500 else None
poly['rn']=[r.nm if r.subtype=='reservoir' and r.nm else nearest(r.geometry) for r in poly.itertuples()]
rivers=pd.concat([named[['rn','geometry']],poly[poly.rn.notna()][['rn','geometry']]])
rivers=gpd.GeoDataFrame(rivers,crs=U)
riv_union={k:unary_union(g.geometry.values) for k,g in rivers.groupby('rn')}
BIG={'Godavari','Penganga','Pranahita','Wardha','Kadem','Wainganga','Sriram Sagar','Yellampalli Reservoir','Sri Komarambhim Project','Swarna Project Reservoir','Annaram Reservoir'}
# protected areas
PA=L[L.subtype=='protected'][['nm','geometry']].copy(); PA['geometry']=PA.buffer(0)
pa_union={r.nm:r.geometry for r in PA.dissolve(by='nm').reset_index().itertuples()}
# rasters: DEM mosaic (3 arcsec) and worldcover (1/3000)
dem=np.zeros((2*1200,3*1200),dtype=np.float32)
for i,la in enumerate(['N19','N18']):
    for j,lo in enumerate(['E077','E078','E079']):
        a=np.fromfile(f'dem/{la}{lo}.hgt','>i2').reshape(3601,3601)[:-1,:-1][::3,::3]
        dem[i*1200:(i+1)*1200,j*1200:(j+1)*1200]=a
dem[dem<-100]=np.nan
dem_t=from_origin(77,20,1/1200,1/1200)
wc=np.concatenate([np.load('dem/wc_N18E075.npy'),np.load('dem/wc_N18E078.npy')],axis=1)
wc_t=from_origin(77.7,20.0,1/3000,1/3000)
def zstats(g):
    g4=gpd.GeoSeries([g],crs=U).to_crs(4326).iloc[0]
    minx,miny,maxx,maxy=g4.bounds
    # dem
    c0=int((minx-77)*1200); c1=int((maxx-77)*1200)+1; r0=int((20-maxy)*1200); r1=int((20-miny)*1200)+1
    sub=dem[r0:r1,c0:c1]; t=from_origin(77+c0/1200,20-r0/1200,1/1200,1/1200)
    mk=rasterize([g4],out_shape=sub.shape,transform=t).astype(bool); e=sub[mk]; e=e[~np.isnan(e)]
    c0=int((minx-77.7)*3000); c1=int((maxx-77.7)*3000)+1; r0=int((20-maxy)*3000); r1=int((20-miny)*3000)+1
    sub2=wc[r0:r1,c0:c1]; t2=from_origin(77.7+c0/3000,20-r0/3000,1/3000,1/3000)
    mk2=rasterize([g4],out_shape=sub2.shape,transform=t2).astype(bool); v=sub2[mk2]
    n=max(len(v),1)
    return dict(emean=float(np.mean(e)) if len(e) else np.nan, emin=float(np.percentile(e,2)) if len(e) else np.nan,
        emax=float(np.percentile(e,99)) if len(e) else np.nan, tree=100*float((v==10).sum())/n, crop=100*float((v==40).sum())/n,
        built=100*float((v==50).sum())/n, water=100*float((v==80).sum())/n, scrub=100*float(((v==20)|(v==30)).sum())/n)
rows=[]
for r in m.itertuples():
    z=zstats(r.geometry)
    g=r.geometry
    pa={k:round(100*v.intersection(g).area/g.area,1) for k,v in pa_union.items() if v.intersects(g)}
    pa={k:v for k,v in pa.items() if v>=1}
    rr=R[R.intersects(g)]
    hw=sorted(set(p for s in rr.ref for p in s.split(',') if p))
    rail=rr[rr.subtype=='rail'].intersection(g).length.sum()/1000
    bd=g.boundary
    rv={k:round(v.buffer(400).intersection(bd).length/1000,1) for k,v in riv_union.items() if k in BIG and v.distance(g)<400}
    rv={k:v for k,v in rv.items() if v>=1}
    rows.append(dict(dist=r.dist,name=r.name,area=round(r.area),parts=r.parts,**{k:round(v,1) for k,v in z.items()},protected=pa,highways=hw,rail_km=round(rail,1),river_border_km=rv))
M=pd.DataFrame(rows)
# adjacency across all of erstwhile Adilabad
E=[]
gs=m.geometry.values
for i in range(len(m)):
    for j in range(i+1,len(m)):
        a,b=gs[i],gs[j]
        if a.distance(b)>20: continue
        line=a.boundary.intersection(b.buffer(30))
        Lk=line.length
        if Lk<200: continue
        # rivers along border
        rv={}
        for k,v in riv_union.items():
            if v.distance(line)>400: continue
            x=v.buffer(400).intersection(line).length
            if x/Lk>0.1 and x>500: rv[k]=round(100*x/Lk)
        band=line.buffer(1000)
        z=zstats(band)
        ridge=z['emean']-(M.loc[i,'emean']+M.loc[j,'emean'])/2
        pa={k:round(100*v.intersection(band).area/band.area) for k,v in pa_union.items() if v.intersects(band)}
        pa={k:v for k,v in pa.items() if v>=20}
        cr=R[R.intersects(line.buffer(15))]
        roads={}
        for c in ['trunk','primary','secondary','tertiary']:
            s=cr[(cr.subtype=='road')&(cr['class']==c)]
            if len(s):
                # count distinct crossing points
                pts=unary_union(s.geometry.values).intersection(line.buffer(15))
                n=len(pts.geoms) if hasattr(pts,'geoms') else 1
                roads[c]=dict(n=n,refs=sorted(set(p for q in s.ref for p in q.split(',') if p)))
        railx=int((cr.subtype=='rail').any())
        E.append(dict(a=m.name[i],da=m.dist[i],b=m.name[j],db=m.dist[j],border_km=round(Lk/1000,1),rivers=rv,
            band_tree=round(z['tree']),band_emean=round(z['emean']),ridge_m=round(ridge),band_emax=round(z['emax']),protected=pa,roads=roads,rail=railx))
E=pd.DataFrame(E)
def verdict(e):
    bars=[]
    for k,v in e.rivers.items():
        if k in BIG and v>=30: bars.append(f'{k} river ({v}% of border)')
        elif v>=50: bars.append(f'{k} stream ({v}%)')
    if e.band_tree>=45 and e.ridge_m>=25: bars.append(f'forested ridge (+{e.ridge_m} m, {e.band_tree}% trees)')
    elif e.band_tree>=55: bars.append(f'dense forest ({e.band_tree}% trees)')
    elif e.ridge_m>=50: bars.append(f'hill ridge (+{e.ridge_m} m)')
    for k,v in e.protected.items(): bars.append(f'{k} ({v}% of border belt)')
    rd=e.roads
    if 'trunk' in rd or 'primary' in rd: link='strong'
    elif 'secondary' in rd: link='medium'
    elif 'tertiary' in rd: link='weak'
    else: link='none'
    return '; '.join(bars) if bars else 'open', link
E[['barrier','link']]=E.apply(lambda e: pd.Series(verdict(e)),axis=1)
M.to_json('out_mandals.json',orient='records',indent=1); E.to_json('out_edges.json',orient='records',indent=1)
m.to_file('data/units.gpkg'); rivers.to_file('data/rivers.gpkg'); PA.to_file('data/pa.gpkg')
R[R['class'].isin(['trunk','primary'])|(R.subtype=='rail')][['class','subtype','ref','nm','geometry']].to_file('data/mainroads.gpkg')
print(len(M),len(E)); print(E.link.value_counts()); print((E.barrier!='open').sum())
