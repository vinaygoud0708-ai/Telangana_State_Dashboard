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
pickle.dump(N,open('out/nirmal_deep.pkl','wb'))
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
# thumbnails
per=12
for pg in range(0,len(N),per):
    fig,axs=plt.subplots(4,3,figsize=(10,11.5),dpi=95)
    for k,ax in enumerate(axs.flat):
        if pg+k>=len(N): ax.set_axis_off(); continue
        o=N[pg+k]
        drawplan(ax,o,labels=True,fs=5.6,mand=False)
        fx='1 village' if o['fixable'] and sum(f['fix']['n'] for f in o['fixes'])==1 else (f"{sum(f['fix']['n'] for f in o['fixes'])} villages" if o['fixable'] else 'not fixable')
        ax.set_title(f"Plan #{o['rank']}   BJP seats: 2023 = {o['b_L23']}, 2024 = {o['b_L24']}\nIf all BRS votes go to INC = {o['b_LS1']}, if half go = {o['b_LS2']}\n{fx}",fontsize=6.8)
    plt.tight_layout(); fig.savefig(f'nd/thumb_{pg//per+1}.jpg',dpi=95,pil_kwargs={'quality':75}); plt.close()
# big maps
def big(o,fn,title,key='LS1'):
    fig,ax=plt.subplots(figsize=(8.5,5.2),dpi=110); drawplan(ax,o,key=key,fs=8.5,mfs=6)
    ax.set_title(title,fontsize=11,weight='bold')
    ax.text(0,-0.03,'Orange = BJP ahead, Blue = Congress ahead (if all 2023 BRS votes go to Congress)' if key=='LS1' else 'Orange = BJP ahead',fontsize=7,transform=ax.transAxes)
    plt.tight_layout(); fig.savefig(fn,dpi=110,bbox_inches='tight',pil_kwargs={'quality':80}); plt.close()
R={o['rank']:o for o in N}
sel={'p1':1,'p2':2,'p3':3,'p4':4,'p11':11,'p44':44,'p70':70,'p87':87,'p3b':3}
for k,v in sel.items(): big(R[v],f'nd/{k}.jpg',f'Plan #{v}')
# family reps by Khanapur seat type
fams={}
for o in N:
    kh=tuple(sorted([s for s in o['seats'] if 'Khanapur' in s['names']][0]['names']))
    fams.setdefault(kh,[]).append(o)
json.dump({'|'.join(k):[o['rank'] for o in v] for k,v in fams.items()},open('nd/fams.json','w'),indent=1)
for i,(k,v) in enumerate(sorted(fams.items(),key=lambda x:-len(x[1]))):
    big(v[0],f'nd/fam{i+1}.jpg',f'Family {i+1}: best plan #{v[0]["rank"]} ({len(v)} plans)')
# choropleths
fig,axs=plt.subplots(2,3,figsize=(11,5.8),dpi=100)
U['bjp23']=U.label.map(lambda m:FU[m]['y23'][2]); U['brs23']=U.label.map(lambda m:FU[m]['y23'][0]); U['inc23']=U.label.map(lambda m:FU[m]['y23'][1])
U['inc24']=U.label.map(lambda m:FU[m]['y24'][1])
MU=pickle.load(open('out/nirmal20.pkl','rb'))
import collections
mus=json.load(open('out/musl.json')); rate={k:v[1]/v[0] for k,v in mus['M'].items()}; rate['Nirmal (M)']=rate['Nirmal']
mm=collections.defaultdict(float)
for a,b,p in mus['pairs']: mm[b]+=p*rate[a]
L2D={'Kaddampeddur':'Kaddam (Peddur)','Lokeshwaram':'Lokeswaram','Narsapur G':'Narsapur(G)*','Nirmal':'Nirmal (M)'}
U['mus']=U.apply(lambda r:mm[L2D.get(r.label,r.label)]/r['pop']*100,axis=1)
U['scp']=U.sc/U['pop']*100; U['stp']=U.st/U['pop']*100
for ax,(col,t,cm) in zip(axs.flat,[('bjp23','BJP 2023 %','Oranges'),('brs23','BRS 2023 %','RdPu'),('inc23','Congress 2023 %','Blues'),('mus','Muslim % (est.)','Greens'),('scp','SC %','Purples'),('stp','ST %','YlOrBr')]):
    U.plot(column=col,ax=ax,cmap=cm,edgecolor='white',linewidth=0.5,legend=True,legend_kwds={'shrink':0.6})
    for r in U.itertuples():
        p=r.geometry.representative_point(); ax.text(p.x,p.y,f"{getattr(r,col):.0f}",fontsize=6,ha='center',va='center')
    ax.set_title(t,fontsize=10); ax.set_axis_off()
plt.tight_layout(); fig.savefig('nd/choro.jpg',dpi=100,pil_kwargs={'quality':80}); plt.close()
U[['label','pop','bjp23','brs23','inc23','inc24','mus','scp','stp']].to_csv('nd/mandal_stats.csv',index=False)
print(open('nd/fams.json').read()[:800])
