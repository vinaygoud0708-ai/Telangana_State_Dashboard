exec(open('/tmp/w/ppt/mapsS.py').read().split("if __name__=='__main__':")[0])
from shapely.geometry import Point
A=pickle.load(open('/tmp/w/ppt/ashta.pkl','rb'))
print('check', G['Basar'].contains(A['B']), G['Mudhole'].contains(A['A']), G['Basar'].bounds)
AP=A['A']
def m_ashta():
    S=R['ADBN-03']['S']; amr=S[0]['geom']
    view=unary_union([G[m] for m in ['Basar','Mudhole','Lokeshwaram']]).buffer(1500)
    f,ax=fig(8.6,5.85,view,.02)
    nb=['Basar','Mudhole','Lokeshwaram','Bhainsa','Tanoor','Dilawarpur','Narsapur G','Kuntala','Kubeer']
    gpd.GeoSeries([G[m] for m in ORIG if G[m].intersects(view.buffer(8000))]).plot(ax=ax,color='#f2f2f2',edgecolor='none')
    gpd.GeoSeries([amr]).plot(ax=ax,color='#ffe082',edgecolor='none',zorder=1)
    gpd.GeoSeries([G['Mudhole']]).plot(ax=ax,color='#c5e1a5',edgecolor='none',zorder=1)
    ash=AP.buffer(1300)  # approx village area marker
    gpd.GeoSeries([G[m] for m in ORIG if G[m].intersects(view.buffer(8000))]).boundary.plot(ax=ax,color=MB,linewidth=1.3,zorder=3)
    gpd.GeoSeries([amr]).boundary.plot(ax=ax,color='#111',linewidth=3,zorder=4)
    gpd.GeoSeries([A['r1']]).plot(ax=ax,color='#d50000',linewidth=4.5,zorder=6)
    gpd.GeoSeries([A['r2']]).plot(ax=ax,color='#6a1b9a',linewidth=4.5,zorder=6,linestyle=(0,(3,1.5)))
    gpd.GeoSeries([ash]).plot(ax=ax,color='#ff6f00',alpha=.45,edgecolor='#e65100',linewidth=2.5,zorder=5)
    ax.plot(AP.x,AP.y,marker='*',ms=30,color='#e65100',mec='#111',mew=1.5,zorder=9)
    ax.text(AP.x+1700,AP.y-300,'ASHTA',fontsize=20,weight='bold',color='#b71c1c',path_effects=halo,zorder=10,va='center')
    for m,t in [('Basar','BASAR'),('Mudhole','MUDHOLE (rest)'),('Lokeshwaram','LOKESHWARAM'),('Bhainsa','BHAINSA'),('Tanoor','TANOOR'),('Dilawarpur','DILAWARPUR'),('Narsapur G','NARSAPUR G'),('Kuntala','KUNTALA')]:
        p=G[m].intersection(view).representative_point() if G[m].intersects(view) else None
        if p is None or p.is_empty: continue
        if m=='Mudhole': p=Point(p.x-4000,p.y+2500)
        ax.text(p.x,p.y,t,fontsize=15 if m in('Basar','Mudhole','Lokeshwaram') else 11,weight='bold',color='#0d2a5c',ha='center',va='center',path_effects=halo,zorder=8)
    for n,dx,dy,ha in [('Voni',-700,0,'right'),('Kowtha',700,-200,'left'),('Wadthala',-700,500,'right'),('Joharpur',-500,-700,'right'),('Dharmara',600,-700,'left'),('Watoli',0,900,'center')]:
        g=A['places'].get(n)
        if g is None: continue
        ax.plot(g.x,g.y,'o',ms=8,color='#111',zorder=9); ax.text(g.x+dx,g.y+dy,n,fontsize=13,color='#111',ha=ha,va='center',path_effects=halo,zorder=10)
    b=A['B']; ax.plot(b.x,b.y,'o',ms=10,color='#111',zorder=9)
    e=A['ent']; ax.plot(e.x,e.y,'s',ms=11,color='#6a1b9a',mec='white',zorder=9)
    f.savefig('m_ashta.png'); plt.close(f)
m_ashta()
# re-render ADBN-03 with true Ashta position
src=open('/tmp/w/ppt/mapsS.py').read()
