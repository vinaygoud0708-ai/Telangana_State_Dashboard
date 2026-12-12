import geopandas as gpd, json, pandas as pd
u=gpd.read_file('/tmp/w/out/units.gpkg')
i=u.index[u.label=='Nirmal Rural'][0]; r=u.loc[i]
east,west=sorted(r.geometry.geoms,key=lambda p:-p.area)
rows=[]
for nm,g,p,sc,st in (('Nirmal Rural W',west,19154,3004,1660),('Nirmal Rural E',east,12880,r.sc-3004,r.st-1660)):
    d=r.copy(); d['label']=nm; d['geometry']=g; d['pop']=p; d['sc']=sc; d['st']=st; d['old']=str({'Nirmal':p}); rows.append(d)
u=pd.concat([u.drop(index=i),gpd.GeoDataFrame(rows,crs=u.crs)]).reset_index(drop=True)
u=gpd.GeoDataFrame(u,geometry='geometry',crs=u.crs)
adj=[]
for a in range(len(u)):
    for b in range(a+1,len(u)):
        L=u.geometry[a].boundary.intersection(u.geometry[b].geometry.buffer(5) if False else u.geometry[b].buffer(5)).length
        if L>200: adj.append([a,b,L])
u.to_file('/tmp/w/out/units2.gpkg'); json.dump({'edges':adj},open('/tmp/w/out/adj2.json','w'))
print(len(u),len(adj)); print(u[u.label.str.startswith('Nirmal')][['label','pop','sc','st']])
