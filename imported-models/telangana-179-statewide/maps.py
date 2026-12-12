import geopandas as gpd, json, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from matplotlib.patches import Patch
D=json.load(open('c1.json')); ac=json.load(open('ac179.json')); pcs=json.load(open('pc.json'))
ST=json.load(open('st.json')); SC=D['sc']
d=gpd.read_file('data/D.shp')
m={'Jangoan':'Jangaon','Jayashankar Bhupalpally':'Jayashankar','Kumurambheem Asifabad':'Kumuram Bheem','Medchal_Malkajgiri':'Medchal-Malkajgiri'}
d['n']=d.DISTRICT_N.map(lambda x:m.get(x,x))
short={'Bhadradri Kothagudem':'Bhadradri','Jogulamba Gadwal':'Gadwal','Yadadri Bhuvanagiri':'Yadadri','Medchal-Malkajgiri':'Medchal','Rajanna Sircilla':'Sircilla','Kumuram Bheem':'Asifabad','Jayashankar':'Bhupalpally'}
pt={k:(r.geometry.representative_point().x,r.geometry.representative_point().y) for k,r in zip(d.n,d.itertuples())}
fx={'Warangal':(-3000,-2000),'Mahabubabad':(4000,-24000),'Hanumakonda':(-6000,8000),'Narayanpet':(-14000,-12000),'Mahabubnagar':(8000,0),'Hyderabad':(0,-6000),'Medchal-Malkajgiri':(8000,22000),'Rangareddy':(-15000,-20000)}
def lab(ax,k,t,fs=6.3):
    x,y=pt[k]; dx,dy=fx.get(k,(0,0))
    ax.text(x+dx,y+dy,t,ha='center',va='center',fontsize=fs,fontweight='bold',path_effects=[pe.withStroke(linewidth=2.2,foreground='white')])
# Map 1: seats + reservation
def col(k):
    s=ST.get(k,0); c=SC.get(k,0)
    if s>=2: return '#4f9a5a'
    if s==1: return '#a9d6a0'
    if c>=1: return '#f2c38b'
    return '#e6e6e6'
fig,ax=plt.subplots(figsize=(7.4,7.4)); d['c']=d.n.map(col)
d.plot(ax=ax,color=d.c,edgecolor='#555',linewidth=.6)
for k in ac:
    t=f"{short.get(k,k)}\n{ac[k]} seats"
    extra=[]
    if SC.get(k): extra.append(f"SC {SC[k]}")
    if ST.get(k): extra.append(f"ST {ST[k]}")
    if extra: t+="\n"+" · ".join(extra)
    lab(ax,k,t)
ax.legend(handles=[Patch(color='#4f9a5a',label='ST 2+ seats'),Patch(color='#a9d6a0',label='ST 1 seat (+SC may be)'),Patch(color='#f2c38b',label='SC only'),Patch(color='#e6e6e6',label='no reserved seat')],loc='upper right',fontsize=7,frameon=True)
ax.set_axis_off(); ax.set_title('Telangana: 179 assembly seats by district (estimate)',fontsize=10)
plt.tight_layout(); plt.savefig('map1.jpg',dpi=170); plt.close()
# Map 2: PCs
pal=['#8dd3c7','#ffffb3','#bebada','#fb8072','#80b1d3','#fdb462','#b3de69','#fccde5','#d9d9d9','#bc80bd','#ccebc5','#ffed6f','#a6cee3','#b2df8a','#fdbf6f','#cab2d6','#ffff99','#e5c494','#66c2a5','#fc8d62','#8da0cb','#e78ac3','#a6d854','#ffd92f','#b3b3b3','#e5d8bd']
main={}
for i,p in enumerate(pcs):
    for k,v in p['g'].items():
        if k not in main or v>main[k][1]: main[k]=(i,v)
nsplit={k:sum(1 for p in pcs if k in p['g']) for k in ac}
fig,ax=plt.subplots(figsize=(7.4,7.4))
d['c2']=[pal[main[k][0]] for k in d.n]
d.plot(ax=ax,color=d.c2,edgecolor='#444',linewidth=.6)
sp=d[d.n.map(lambda k:nsplit[k]>1)]
sp.plot(ax=ax,facecolor='none',edgecolor='#333',hatch='////',linewidth=0)
d.plot(ax=ax,facecolor='none',edgecolor='#444',linewidth=.6)
for k in ac:
    parts=[(i+1,v) for i,p in enumerate(pcs) for kk,v in p['g'].items() if kk==k]
    if k=='Hyderabad': t='Hyderabad\nLS 10,11,12'
    else: t=short.get(k,k)+"\n"+" + ".join(f"LS{i}:{v}" for i,v in parts)
    lab(ax,k,t,6)
ax.set_axis_off(); ax.set_title('26 Lok Sabha seats (estimate). LSn:k = k assembly seats go to LS seat n\nHatched = district split between two LS seats',fontsize=9)
plt.tight_layout(); plt.savefig('map2.jpg',dpi=170); plt.close()
