import geopandas as gpd, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from shapely.ops import unary_union
M=gpd.read_file('/tmp/w/shp/M.shp'); M['geometry']=M.geometry.buffer(0)
A=M[M.District=='Nirmal'].copy(); A['label']=A.Mandal.str.replace('_',' ')
A=A.dissolve(by='label').reset_index(); G={r.label:r.geometry for r in A.itertuples()}
S=['Basar','Lokeshwaram','Sarangapur','Kuntala','Narsapur G','Nirmal Rural','Dilawarpur']
fig,ax=plt.subplots(figsize=(11,5.6),dpi=150); ax.set_axis_off()
for m,g in G.items(): gpd.GeoSeries([g]).plot(ax=ax,color='#f1c232' if m in S else '#e6e6e6',edgecolor='white',linewidth=1)
gpd.GeoSeries([unary_union([G[m] for m in S])]).boundary.plot(ax=ax,color='#111',linewidth=2.2)
halo=[pe.withStroke(linewidth=3,foreground='white')]
NAME=lambda m:{'Kaddampeddur':'Kaddam','Nirmal':'Nirmal Town','Narsapur G':'Narsapur (G)'}.get(m,m)
OFF={'Nirmal':(-15000,-20000),'Nirmal Rural':(14000,16000)}
for m,g in G.items():
    p=g.representative_point()
    if m in OFF: dx,dy=OFF[m]; ax.annotate(NAME(m),(p.x,p.y),xytext=(p.x+dx,p.y+dy),fontsize=11,ha='center',weight='bold',arrowprops=dict(arrowstyle='-',color='#222'),path_effects=halo)
    else: ax.text(p.x,p.y,NAME(m),fontsize=11,ha='center',va='center',weight='bold',path_effects=halo)
gb=G['Basar'].centroid; gm=G['Mudhole'].representative_point()
ax.annotate('Mudhole mandal lies between\nBasar and Lokeshwaram (gap ~2 km)\n-> seat breaks into 2 pieces',(gb.x,gb.y),xytext=(gb.x+52000,gb.y-14000),fontsize=10.5,color='#c00000',weight='bold',arrowprops=dict(arrowstyle='->',color='#c00000',lw=1.5),path_effects=halo)
ax.set_title('Your seat + Dilawarpur (yellow): 2,02,546 people, but Basar is cut off',fontsize=11,weight='bold')
plt.tight_layout(); fig.savefig('/tmp/w/t15/user7.jpg',bbox_inches='tight',pil_kwargs={'quality':85})
