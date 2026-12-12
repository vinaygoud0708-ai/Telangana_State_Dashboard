import geopandas as g, json
u=g.read_file('/mnt/project-files/telangana-179-erstwhile/units.gpkg')
d=u.dissolve('nd',aggfunc={'pop':'sum','sc':'sum','st':'sum','ed':'first'}).reset_index()
d['geometry']=d.buffer(50)
A={}
for i,r in d.iterrows():
    A[r.nd]=[s.nd for j,s in d.iterrows() if j!=i and r.geometry.intersection(s.geometry).length>2000]
c=d.to_crs(4326).centroid
out={r.nd:{'pop':r['pop'],'sc':r.sc,'st':r.st,'ed':r.ed,'lat':c[i].y,'lon':c[i].x,'adj':A[r.nd]} for i,r in d.iterrows()}
json.dump(out,open('dist.json','w'),indent=0)
for k,v in sorted(out.items(),key=lambda x:-x[1]['lat']): print(k,round(v['lat'],2),round(v['lon'],2),int(v['pop']),v['adj'])
