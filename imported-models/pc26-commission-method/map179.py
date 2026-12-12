import json, geopandas as g, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
from matplotlib.patches import FancyArrowPatch
u=g.read_file('/mnt/project-files/telangana-179-erstwhile/units.gpkg')
d=u.dissolve('nd').reset_index()
dr=json.load(open('draft179.json'))['out']; s=json.load(open('draft179.json'))['seats']
cols=['#8dd3c7','#ffffb3','#bebada','#fb8072','#80b1d3','#fdb462','#b3de69','#fccde5','#d9d9d9','#bc80bd','#ccebc5','#ffed6f','#a6cee3','#fdbf6f','#cab2d6','#b2df8a','#fb9a99','#e5d8bd','#c7e9c0','#9ecae1','#fdd0a2','#dadaeb','#f4cae4','#e6f5c9','#fff2ae','#cbd5e8']
SCN={'Mancherial–Peddapalli','Khammam','Karimnagar–Bhupalpally','Nagarkurnool–Wanaparthy'};STN={'Adilabad–Asifabad','Bhadrachalam–Kothagudem'}
main={}; 
for o in dr:
    for k,v in o['parts'].items():
        if v>main.get(k,(0,0))[0]: main[k]=(v,o['no'])
fig,ax=plt.subplots(figsize=(11,11.5))
for i,r in d.iterrows():
    n=r.nd; no=main[n][1]; split=any(n in o['split'] for o in dr)
    g.GeoSeries([r.geometry]).plot(ax=ax,color=cols[(no-1)%len(cols)],edgecolor='#555',linewidth=0.6,hatch='///' if split else None)
# PC boundaries approx: outline districts heavier where main PC differs
c=d.set_index('nd').geometry.representative_point()
cent={}
for o in dr:
    xs=sum(c[k].x*v for k,v in o['parts'].items())/sum(o['parts'].values()); ys=sum(c[k].y*v for k,v in o['parts'].items())/sum(o['parts'].values())
    cent[o['no']]=(xs,ys)
# nudge Hyderabad trio
hx,hy=c['Hyderabad'].x,c['Hyderabad'].y
cent[11]=(hx-9000,hy+9000);cent[12]=(hx+9000,hy+4000);cent[13]=(hx,hy-12000)
pts=[cent[i] for i in range(1,27)]
ax.plot([p[0] for p in pts],[p[1] for p in pts],color='#c00000',lw=1.3,alpha=.55,zorder=4)
for i in range(25):
    a=FancyArrowPatch(pts[i],pts[i+1],arrowstyle='-|>',mutation_scale=11,color='#c00000',alpha=.6,lw=0,zorder=5); ax.add_patch(a)
for no,(x,y) in cent.items():
    o=dr[no-1]; tag='SC' if o['name'] in SCN else ('ST' if o['name'] in STN else '')
    ax.text(x,y,str(no),ha='center',va='center',fontsize=11,fontweight='bold',color='white',zorder=6,
            bbox=dict(boxstyle='circle,pad=0.25',fc={'SC':'#1f4e79','ST':'#2e7d32'}.get(tag,'#7a2e0e'),ec='white'))
for n,p in c.items():
    if n=='Hyderabad': continue
    ax.text(p.x,p.y-9000,f"{n.replace(' Bhupalapally','').replace(' Kothagudem','').replace('Kumuram Bheem ','').replace(' Malkajgiri','').replace('Jogulamba ','').replace('Yadadri ','')}\n{s[n]} AC",ha='center',va='top',fontsize=6.8,color='#222',zorder=3)
ax.set_axis_off()
ax.set_title('TSPC179-01  ·  179 ACs · 26 Lok Sabha seats (23 of 7, 3 of 6) · numbered in 2011 Census district order',fontsize=12)
ax.text(0.01,0.01,'Circle = PC number (brown general, blue SC, green ST)\nHatched district = split between two PCs\nRed arrows = numbering order (2011 Census district order)',transform=ax.transAxes,fontsize=8.5,va='bottom',bbox=dict(fc='white',ec='#999'))
plt.savefig('map_TSPC179-01.png',dpi=170,bbox_inches='tight'); print('ok')
