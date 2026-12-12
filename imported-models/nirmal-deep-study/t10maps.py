import pickle, geopandas as gpd, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe, json
from shapely.ops import unary_union
N=pickle.load(open('out/nirmal_deep.pkl','rb'))
U=gpd.read_file('out/units.gpkg'); U=U[U.District=='Nirmal'].copy()
G={r.label:r.geometry for r in U.itertuples()}
FU=json.load(open('out/f20units.json'))
def name(o):
    used={}
    for i,s in enumerate(o['seats']):
        n=s['names']
        if 'Nirmal' in n: used[i]='Nirmal'
        elif 'Khanapur' in n: used[i]='Khanapur'
    for i,s in enumerate(o['seats']):
        if i in used: continue
        if 'Mudhole' in s['names']: used[i]='Mudhole'
    for i,s in enumerate(o['seats']):
        if i in used: continue
        if 'Bhainsa' in s['names'] and 'Bhainsa' not in used.values(): used[i]='Bhainsa'
        else:
            big=max(s['names'],key=lambda m:U[U.label==m]['pop'].iloc[0]); used[i]=big
    for i,s in enumerate(o['seats']): s['nm']=used[i]
for o in N: name(o)
ORG=['#e8731a','#f6a85a','#c95c00','#fbbf84']; BLU=['#3f74bf','#86acdf','#5b8fd6','#a9c3e8']
def drawplan(ax,o,key='LS1',labels=True,fs=7,mfs=5.5,mand=True):
    bi=ii=0
    for s in o['seats']:
        g=unary_union([G[m] for m in s['names']]); s['_g']=g
        if s[key]>0: c=ORG[bi%4]; bi+=1
        else: c=BLU[ii%4]; ii+=1
        gpd.GeoSeries([g]).plot(ax=ax,color=c,edgecolor='#111',linewidth=1.6)
    U.boundary.plot(ax=ax,color='white',linewidth=0.4)
    if mand:
        for r in U.itertuples():
            p=r.geometry.representative_point(); ax.text(p.x,p.y,r.label.replace('Kaddampeddur','Kaddam').replace('Lokeshwaram','Lokeswaram'),fontsize=mfs,ha='center',va='center',color='#222')
    if labels:
        for s in o['seats']:
            g=s['_g'].buffer(-3000)
            if g.is_empty: g=s['_g']
            if g.geom_type=='MultiPolygon': g=max(g.geoms,key=lambda q:q.area)
            p=g.centroid if g.contains(g.centroid) else g.representative_point()
            ax.text(p.x,p.y-4000,f"{s['nm']}\n{s['pop']/1e5:.2f}L",fontsize=fs,ha='center',va='center',weight='bold',path_effects=[pe.withStroke(linewidth=2.5,foreground='white')])
    ax.set_axis_off()
def big(o,fn,title,key='LS1'):
    fig,ax=plt.subplots(figsize=(8.5,5.2),dpi=110); drawplan(ax,o,key=key,fs=8.5,mfs=6)
    ax.set_title(title,fontsize=11,weight='bold')
    ax.text(0,-0.03,'Orange = BJP ahead, Blue = Congress ahead (if all 2023 BRS votes go to Congress)' if key=='LS1' else 'Orange = BJP ahead',fontsize=7,transform=ax.transAxes)
    plt.tight_layout(); fig.savefig(fn,dpi=110,bbox_inches='tight',pil_kwargs={'quality':80}); plt.close()
R={o['rank']:o for o in N}
for r in [21,26,33,4,28,54,14,22,1,11]: big(R[r],f'nd/t10_{r}.jpg',f'Plan #{r}')
