import geopandas as gpd, pickle, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from shapely.ops import unary_union
S=pickle.load(open('out/seats15.pkl','rb')); res=pickle.load(open('out/pcplans.pkl','rb'))
D=gpd.read_file('data/D.shp'); NM={s['name']:s for s in S}
REG=['Adilabad','Kumurambheem Asifabad','Mancherial','Nirmal']
NBD={'Nizamabad':'Nizamabad','Jagtial':'Jagtial','Peddapalli':'Peddapalli'}
def find(sets):
    want=[frozenset(x[0]) for x in sets]; outs={frozenset(x[0]):x[1] for x in sets}
    for r in res:
        got=[frozenset(p['seats']) for p in r['pcs']]
        if set(got)==set(want) and all(p['out']==outs[frozenset(p['seats'])] for p in r['pcs']): return r
A4=['Adilabad','Boath','Utnoor','Jainad']; F3=['Asifabad','Kagaznagar','Sirpur']; M4=['Luxettipet','Chennur','Mancherial','Bellampalli']; N4=['Kubeer','Mudhole','Khanapur','Nirmal']
P={'pc1':find([(A4+F3,None),(M4,'Peddapalli'),(N4,'Nizamabad')]),
   'pc2':find([(A4+F3,None),(N4+['Luxettipet','Mancherial','Bellampalli'],None),(['Chennur'],'Peddapalli')]),
   'pc2b':find([(A4+F3,None),(M4+['Kubeer','Khanapur','Nirmal'],None),(['Mudhole'],'Nizamabad')]),
   'pc3':find([(A4+['Kubeer','Mudhole','Khanapur'],None),(F3+M4,None),(['Nirmal'],'Nizamabad')])}
COL=['#f28c28','#5b8fd6','#8bc34a','#b39ddb']
for k,r in P.items():
    fig,ax=plt.subplots(figsize=(9,7.5),dpi=110)
    xmin,ymin,xmax,ymax=unary_union([s['geom'] for s in S]).bounds
    D[~D.DISTRICT_N.isin(REG)].plot(ax=ax,color='#f1f1f1',edgecolor='#bbb',linewidth=0.8)
    for _,d in D[D.DISTRICT_N.isin(NBD)].iterrows():
        p=d.geometry.representative_point(); ax.text(p.x,p.y,d.DISTRICT_N,fontsize=8,color='#777',ha='center')
    for gi,p in enumerate(r['pcs']):
        g=unary_union([NM[n]['geom'] for n in p['seats']])
        gpd.GeoSeries([g]).plot(ax=ax,color=COL[gi],edgecolor='#111',linewidth=2.5,alpha=0.9)
        for n in p['seats']:
            c=NM[n]['geom'].representative_point(); ax.text(c.x,c.y,n,fontsize=7.5,ha='center',color='#111',path_effects=[pe.withStroke(linewidth=2,foreground='white')])
        for n in p['seats']: gpd.GeoSeries([NM[n]['geom']]).boundary.plot(ax=ax,color='white',linewidth=0.7)
    D[D.DISTRICT_N.isin(REG)].boundary.plot(ax=ax,color='#333',linewidth=1.2,linestyle='--')
    ax.set_xlim(xmin-50000,xmax+15000); ax.set_ylim(ymin-60000,ymax+10000); ax.set_axis_off()
    ax.text(0,-0.02,'Each colour = one Lok Sabha seat. Grey = neighbouring districts. Dashed line = district border.',fontsize=8,transform=ax.transAxes)
    plt.tight_layout(); fig.savefig(f'out/{k}.jpg',dpi=110,bbox_inches='tight',pil_kwargs={'quality':78}); plt.close()
    print(k)
    for gi,p in enumerate(r['pcs']): print(f"  {COL[gi]} {p['pop']/1e5:.2f}L {p['dev']:+.1f}% SC{p['sc']:.1f} ST{p['st']:.1f} B{p['bjp']:.1f}/I{p['inc']:.1f} {p['seats']} + {p['out']} {p['outseg']}")
pickle.dump(P,open('out/pcsel.pkl','wb'))
