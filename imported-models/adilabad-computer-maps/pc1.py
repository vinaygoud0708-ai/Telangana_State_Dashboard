import geopandas as gpd, json, itertools
from shapely.ops import unary_union
u=gpd.read_file('out/units.gpkg'); R=json.load(open('out/results.json'))['best']
m=gpd.read_file('data/M.shp'); m['geometry']=m.geometry.buffer(0)
seats=[]
for d in ['Adilabad','Kumurambheem Asifabad','Mancherial','Nirmal']:
    for s in R[d]['seats']:
        idx=u.index[u.label.isin(s['names'])&(u.District==d)]
        s['geom']=unary_union(list(u.loc[idx].geometry)); s['dist']=d; seats.append(s)
out=m[~m.District.isin(['Adilabad','Kumurambheem Asifabad','Mancherial','Nirmal'])]
for i,s in enumerate(seats):
    g=s['geom'].buffer(300)
    nb=[j for j,t in enumerate(seats) if j!=i and g.intersection(t['geom'].buffer(300)).area>1e6]
    o=out[out.geometry.buffer(300).intersection(g).area>1e6]
    s['nb']=nb; s['outside']=sorted(set(o.District)); s['outm']=sorted(o.Mandal)
    print(i,s['name'],s['res'],s['pop'],[seats[j]['name'] for j in nb],s['outside'],s['outm'])
import pickle; pickle.dump([{k:v for k,v in s.items()} for s in seats],open('out/seats15.pkl','wb'))
