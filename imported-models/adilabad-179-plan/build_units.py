import geopandas as gpd, pandas as pd, json, ast, math
from shapely.ops import unary_union
m=gpd.read_file('data/M.shp').set_crs(32644,allow_override=True)
D={'Adilabad':'Adilabad','Kumurambheem Asifabad':'Asifabad','Mancherial':'Mancherial','Nirmal':'Nirmal Dist'}
m=m[m.District.isin(D)].copy()
m['geometry']=m.geometry.buffer(0)
# shapefile name -> data unit name
MAP={'Adilabad Rural':'AIDILABAD (RURAL)','Bheempoor':'BHEEMPUR','Gadiguda':'GADIGUDA','Gudihathnur':'Gudihathnoor',
'Inderavelly':'INDERVELLY','Jainad':'Jainath','Bhoraj':'Jainath','Sathnala':'Jainath','Mavala':'MAVALA','Sirikonda':'SIRIKONDA',
'Sonala':'Boath','Utnur':'Utnoor','Rebbena':'Rebbana','Sirpur_T':'Sirpur (T)','Wankidi':'Wankdi','Mancherial':'Mancherial (M + OG)',
'Nennel':'Nennal','Kaddampeddur':'Kaddam (Peddur)','Lokeshwaram':'Lokeswaram','Narsapur_G':'Narsapur(G)*','Nirmal':'Nirmal (M)'}
m['unit']=m.Mandal.map(lambda x: MAP.get(x,x))
d=pd.read_csv('newmandal.csv')
d['key']=d.dist+'|'+d.mandal
m['key']=m.District.map(D)+'|'+m.unit
miss=set(m.key)-set(d.key); miss2=set(d.key)-set(m.key)
print('unmatched shp',miss,'unmatched data',miss2)
u=m.dissolve(by='key',aggfunc={'District':'first','unit':'first','Mandal':lambda s:' + '.join(sorted(s))}).reset_index()
u=u.merge(d,on='key')
# old-AC split; assign town (None) parts to old AC
TOWN={'Adilabad Urban':'Adilabad','MAVALA':'Adilabad','Ichoda':'Boath (ST)','Utnoor':'Khanapur (ST)','Asifabad':'Asifabad (ST)',
'Jainoor':'Asifabad (ST)','Kagaznagar':'Sirpur','Bellampalle':'Bellampalli (SC)','Chennur':'Chennur (SC)','Kasipet':'Bellampalli (SC)',
'Luxettipet':'Mancherial','Mancherial (M + OG)':'Mancherial','Mandamarri':'Chennur (SC)','Naspur':'Mancherial','Bhainsa':'Mudhole',
'Khanapur':'Khanapur (ST)','Nirmal (M)':'Nirmal'}
def oldac(r):
    dd=ast.literal_eval(r.oldAC.replace('None',"'NONE'")); out={}
    for k,v in dd.items():
        k=TOWN[r.mandal] if k=='NONE' else k
        k=k.split(' (')[0]
        out[k]=out.get(k,0)+v
    return out
u['old']=u.apply(oldac,axis=1)
u['label']=u.Mandal.str.replace('_',' ')
u=u.sort_values(['District','label']).reset_index(drop=True)
u['area']=u.area; u['perim']=u.length
# adjacency by shared boundary length
adj={}
for i,a in u.iterrows():
    for j,b in u.iterrows():
        if j<=i: continue
        L=a.geometry.boundary.intersection(b.geometry.buffer(5)).length
        if L>200: adj[(i,j)]=L
print('edges',len(adj))
u[['key','District','label','pop','sc','st','area','perim','old','geometry']].to_file('out/units.gpkg')
json.dump({'edges':[[i,j,L] for (i,j),L in adj.items()]},open('out/adj.json','w'))
for dist in D:
    s=u[u.District==dist]; print(dist,len(s),s['pop'].sum(),s.sc.sum(),s.st.sum())
