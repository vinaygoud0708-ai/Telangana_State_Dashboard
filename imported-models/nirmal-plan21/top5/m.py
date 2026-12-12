import geopandas as gpd, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from shapely.ops import unary_union
from matplotlib.patches import Patch
A=gpd.read_file('/tmp/w/out/units.gpkg'); A=A[A.District=='Nirmal']; G={r.label:r.geometry for r in A.itertuples()}
C={'Nirmal':'#e8735a','Bhainsa':'#2a9d8f','Mudhole':'#e9c46a','Khanapur':'#8ab17d'}
SH={'Kaddampeddur':'Kaddam','Narsapur G':'Narsapur (G)','Nirmal':'Nirmal\nTown','Nirmal Rural':'','Lokeshwaram':'Lokeswaram'}
D={'Khanapur':['Khanapur','Pembi','Kaddampeddur','Dasturabad','Laxmanchanda','Mamda'],'Nirmal':['Nirmal','Nirmal Rural','Soan','Dilawarpur','Narsapur G'],
   'Mudhole':['Sarangapur','Kuntala','Lokeshwaram','Mudhole','Basar'],'Bhainsa':['Tanoor','Bhainsa','Kubeer']}
P21={'Nirmal':['Nirmal','Nirmal Rural','Sarangapur'],'Bhainsa':['Bhainsa','Kuntala','Narsapur G','Dilawarpur','Soan'],'Mudhole':['Mudhole','Basar','Kubeer','Lokeshwaram','Tanoor'],'Khanapur':['Khanapur','Kaddampeddur','Dasturabad','Pembi','Mamda','Laxmanchanda']}
def draw(S,fn,title,labels,draft=False):
    fig,ax=plt.subplots(figsize=(11,5.2),dpi=170)
    for n,ms in S.items():
        for m in ms: gpd.GeoSeries([G[m]]).plot(ax=ax,color=C[n],edgecolor='white',linewidth=.8)
        u=unary_union([G[m].buffer(1) for m in ms]); gpd.GeoSeries([u]).boundary.plot(ax=ax,color='#222',linewidth=1.8)
    for m,g in G.items():
        p=g.representative_point(); t=SH.get(m,m)
        if t: ax.text(p.x,p.y,t,ha='center',va='center',fontsize=7.5,path_effects=[pe.withStroke(linewidth=2.5,foreground='white')])
    if draft:
        for m in ['Sarangapur','Kuntala']:
            gpd.GeoSeries([G[m]]).plot(ax=ax,facecolor='none',edgecolor='#c00000',hatch='////',linewidth=0)
            gpd.GeoSeries([G[m]]).boundary.plot(ax=ax,color='#c00000',linewidth=2.5,linestyle='--')
        x0,y0,x1,y1=A.total_bounds
        ax.annotate('Mudhole (SC) seat is in 3 separate pieces:\nSarangapur | Kuntala | Lokeswaram-Mudhole-Basar\n(Narsapur G, given to Nirmal, cuts them apart)',xy=G['Kuntala'].representative_point().coords[0],xytext=(x0+(x1-x0)*0.42,y0-14000),fontsize=8.5,color='#c00000',weight='bold',arrowprops=dict(arrowstyle='->',color='#c00000'))
        ax.annotate('',xy=G['Sarangapur'].representative_point().coords[0],xytext=(x0+(x1-x0)*0.55,y0-6000),arrowprops=dict(arrowstyle='->',color='#c00000'))
    else:
        p=G['Laxmanchanda'].boundary.intersection(G['Nirmal Rural'].boundary).centroid
        ax.plot(p.x,p.y,'*',ms=14,color='#c00000',mec='white'); ax.annotate('Waddyal village -> Nirmal',(p.x,p.y),xytext=(p.x-10000,p.y-34000),fontsize=8,color='#c00000',weight='bold',arrowprops=dict(arrowstyle='->',color='#c00000'))
    ax.legend(handles=[Patch(color=C[n],label=l) for n,l in labels],loc='lower right',fontsize=8,frameon=False,ncol=2)
    ax.set_title(title,fontsize=11,weight='bold'); ax.set_axis_off(); plt.tight_layout(); fig.savefig(fn,bbox_inches='tight',pad_inches=.05,pil_kwargs={'quality':88}); plt.close()
draw(D,'d.jpg','DRAFT v8 (outside draft)',[('Nirmal','Nirmal (GEN)'),('Bhainsa','Bhainsa (GEN-W)'),('Mudhole','Mudhole (SC)'),('Khanapur','Khanapur (ST)')],True)
draw(P21,'p.jpg','OUR PLAN #21',[('Nirmal','Nirmal - AMR (GEN)'),('Bhainsa','Bhainsa (GEN)'),('Mudhole','Mudhole (likely SC)'),('Khanapur','Khanapur (likely GEN)')])
print('ok')
