# approximate Sarangapur village split: Voronoi of Overture village points clipped to mandal
import pandas as pd, geopandas as gpd, shapely.wkb as wkb, openpyxl, json
from shapely.ops import voronoi_diagram, unary_union
from shapely.geometry import MultiPoint
def build(G):
    t=pd.read_parquet('/tmp/sar/division.parquet'); t['name']=t.names.apply(lambda n:n['primary'] if n is not None else None)
    t['geometry']=t.geometry.apply(lambda b:wkb.loads(bytes(b))); g=gpd.GeoDataFrame(t,geometry='geometry',crs=4326).to_crs(32644)
    NAMEMAP={'Kowtla B':'Kowtla (Buzurg)','Chincholi (M)':'Chincholi (Malak)','Chincholi (B)':'Chincholi (Buzurg)','Kankati':'Kamkati'}
    sar=G['Sarangapur']; pts={}
    for r in g.itertuples():
        n=NAMEMAP.get(r.name,r.name)
        if n in V and r.geometry.within(sar.buffer(500)): pts[n]=r.geometry
    vd=voronoi_diagram(MultiPoint(list(pts.values())),envelope=sar.buffer(5000))
    cell={}
    for c in vd.geoms:
        for n,p in pts.items():
            if c.contains(p): cell[n]=c.intersection(sar)
    return pts,cell
wb=openpyxl.load_workbook('/tmp/x/ec2f0d4e-f275-40ee-9a2c-b71ee65e2cac.xlsx',read_only=True); ws=wb['Compleate Dist']
V={r[7]:(r[9],r[10],r[13]) for r in ws.iter_rows(values_only=True) if r[6]=='Sarangapur'}
AMRV=['Potia','Kupti','Pendaldhari','Ponkur','Kowtla (Buzurg)','Jewly','Kamkati','Chincholi (Malak)']
