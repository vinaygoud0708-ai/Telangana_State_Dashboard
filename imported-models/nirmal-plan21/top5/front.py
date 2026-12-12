import sys,os;sys.path.insert(0,'/tmp/w/p21/gen');os.environ['PLAN']='21'
import geopandas as gpd, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
import matplotlib.patheffects as pe
from dataP import V
O='/tmp/w/p21/gen/comb/'
m=gpd.read_file('/tmp/w/data/M.shp'); n=m[m.District=='Nirmal'].copy()
d=gpd.read_file('/tmp/w/data/D.shp')
NMx={'Narsapur_G':'Narsapur G','Kaddampeddur':'Kaddampeddur'}
LBL={'Narsapur_G':'Narsapur (G)','Kaddampeddur':'Kaddam (Peddur)','Nirmal':'Nirmal (Town)'}
pal=['#8dd3c7','#ffffb3','#bebada','#fb8072','#80b1d3','#fdb462','#b3de69','#fccde5','#d9d9d9','#bc80bd','#ccebc5','#ffed6f','#a6cee3','#b2df8a','#fdbf6f','#cab2d6','#f4a582','#92c5de','#e5c494']
n=n.sort_values('Mandal').reset_index(drop=True)
fig,ax=plt.subplots(figsize=(11,7.2),dpi=170)
P7=['#8dd3c7','#fdb462','#bebada','#fb8072','#80b1d3','#b3de69','#fccde5','#ffed6f']
col={}
order=sorted(range(len(n)),key=lambda i:-sum(n.geometry[i].buffer(50).intersects(n.geometry[j]) for j in range(len(n))))
for i in order:
    used={col[j] for j in col if n.geometry[i].buffer(50).intersects(n.geometry[j])}
    col[i]=next(c for c in P7 if c not in used)
for i,r in n.iterrows():
    gpd.GeoSeries([r.geometry]).plot(ax=ax,color=col[i],edgecolor='white',linewidth=1.4)
gpd.GeoSeries([n.unary_union]).boundary.plot(ax=ax,color='#3a3a3a',linewidth=2.2)
OFF={'Nirmal':(0,-26000),'Nirmal Rural':(9000,24000)}
for i,r in n.iterrows():
    p=r.geometry.representative_point(); k=NMx.get(r.Mandal,r.Mandal)
    pop=V[k]['pop'] if k in V else None
    t=LBL.get(r.Mandal,r.Mandal)+(f"\n{pop:,.0f}" if pop else '')
    if r.Mandal in OFF:
        dx,dy=OFF[r.Mandal]; ax.annotate(t,(p.x,p.y),xytext=(p.x+dx,p.y+dy),ha='center',fontsize=9,weight='bold',color='#1d1d1d',arrowprops=dict(arrowstyle='-',color='#444',lw=.9),path_effects=[pe.withStroke(linewidth=3,foreground='white')])
    else: ax.text(p.x,p.y,t,ha='center',va='center',fontsize=9,weight='bold',color='#1d1d1d',path_effects=[pe.withStroke(linewidth=3,foreground='white')])
ax.set_axis_off()
x0,y0,x1,y1=n.total_bounds; L=20000; ax.plot([x1-L-5000,x1-5000],[y0+3000]*2,color='#333',lw=3); ax.text(x1-L/2-5000,y0+5500,'20 km',ha='center',fontsize=8)
ax.annotate('N',xy=(x0+8000,y1-2000),xytext=(x0+8000,y1-16000),ha='center',fontsize=12,weight='bold',arrowprops=dict(arrowstyle='-|>',color='#333',lw=2))
ax.text(x0,y0-2000,'Mandal name + population (Census 2011). Source: Census 2011; Telangana mandal boundaries.',fontsize=7.5,color='#555')
plt.tight_layout(); fig.savefig(O+'front_nirmal.jpg',bbox_inches='tight',pad_inches=0.1,pil_kwargs={'quality':90}); plt.close()
# Telangana
EA={'Adilabad','Kumurambheem Asifabad','Mancherial'}
fig,ax=plt.subplots(figsize=(10,10),dpi=170)
for r in d.itertuples():
    c='#c55a11' if r.DISTRICT_N=='Nirmal' else ('#f6c9a3' if r.DISTRICT_N in EA else '#e7e9ee')
    gpd.GeoSeries([r.geometry]).plot(ax=ax,color=c,edgecolor='white',linewidth=1.2)
gpd.GeoSeries([d.unary_union]).boundary.plot(ax=ax,color='#3a3a3a',linewidth=1.8)
SH={'Bhadradri Kothagudem':'Bhadradri\nKothagudem','Jayashankar Bhupalpally':'Jayashankar\nBhupalpally','Kumurambheem Asifabad':'Komaram Bheem\nAsifabad','Medchal_Malkajgiri':'Medchal-\nMalkajgiri','Yadadri Bhuvanagiri':'Yadadri\nBhuvanagiri','Jogulamba Gadwal':'Jogulamba\nGadwal','Rajanna Sircilla':'Rajanna\nSircilla'}
for r in d.itertuples():
    p=r.geometry.representative_point(); nm=r.DISTRICT_N
    if nm=='Hyderabad': ax.annotate('Hyderabad',(p.x,p.y),xytext=(p.x-60000,p.y+25000),fontsize=7.5,arrowprops=dict(arrowstyle='-',lw=.8),path_effects=[pe.withStroke(linewidth=2.5,foreground='white')]); continue
    ax.text(p.x,p.y,SH.get(nm,nm),ha='center',va='center',fontsize=10 if nm=='Nirmal' else 7.5,weight='bold' if nm in EA|{'Nirmal'} else 'normal',color='white' if nm=='Nirmal' else '#222',path_effects=[pe.withStroke(linewidth=2.5,foreground='#c55a11' if nm=='Nirmal' else 'white')])
from matplotlib.patches import Patch
ax.legend(handles=[Patch(color='#c55a11',label='Nirmal district (this study)'),Patch(color='#f6c9a3',label='Other districts of erstwhile Adilabad'),Patch(color='#e7e9ee',label='Other districts of Telangana')],loc='upper right',fontsize=9,frameon=False)
ax.set_axis_off(); plt.tight_layout(); fig.savefig(O+'front_ts.jpg',pil_kwargs={'quality':90}); plt.close()
print('ok')
