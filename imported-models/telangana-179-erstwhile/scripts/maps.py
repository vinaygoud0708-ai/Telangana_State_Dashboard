import geopandas as gpd, json, numpy as np, matplotlib, networkx as nx
matplotlib.use('Agg'); import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from matplotlib.patches import Patch
from matplotlib.lines import Line2D
A=gpd.read_file('/tmp/w/acs.gpkg'); F=json.load(open('/tmp/w/final.json')); U=gpd.read_file('/tmp/w/units.gpkg')
ac={o['no']:o for o in F['acs']}; pc={p['no']:p for p in F['pcs']}
A['geometry']=A.geometry.buffer(0)
CODE='TS179-01'
EDC={'Adilabad':'#1f77b4','Nizamabad':'#9467bd','Karimnagar':'#2ca02c','Medak':'#8c564b','Hyderabad':'#e377c2','Rangareddy':'#17becf','Mahbubnagar':'#bcbd22','Nalgonda':'#ff7f0e','Warangal':'#7f7f7f','Khammam':'#d62728'}
PAL=['#fde2e4','#e2ece9','#cddafd','#fff1e6','#dfe7fd','#f0efeb','#d8f3dc','#ffe5ec','#e9edc9','#caf0f8','#f8edeb','#e4c1f9']
# graph colouring
Gc=nx.Graph(); Gc.add_nodes_from(A.no)
sidx=A.sindex
for i,g in zip(A.no,A.geometry):
    for j in sidx.query(g.buffer(200),predicate='intersects'):
        if A.no[j]!=i: Gc.add_edge(i,A.no[j])
col=nx.greedy_color(Gc,strategy='largest_first'); A['fill']=A.no.map(lambda n:PAL[col[n]%len(PAL)])
from shapely.ops import unary_union
def clean(gs): return unary_union([g.buffer(120) for g in gs]).buffer(-120)
ED=gpd.GeoDataFrame({'ed':list(EDC)},geometry=[clean(A[A.ed==e].geometry) for e in EDC],crs=A.crs).set_index('ed')
PC=gpd.GeoDataFrame({'pc':sorted(A.pc.unique())},geometry=[clean(A[A.pc==p].geometry) for p in sorted(A.pc.unique())],crs=A.crs).set_index('pc')
STATE=clean(A.geometry)
A['geometry']=[g.buffer(60).buffer(-60) for g in A.geometry]
PCB=gpd.GeoSeries([PC.boundary.unary_union.intersection(STATE.buffer(-300))],crs=A.crs)
def base(ax,sub=None,lw=0.35,fs=4.5,label=True,fill='fill'):
    X=A if sub is None else A[A.no.isin(sub)]
    X.plot(ax=ax,color=X[fill],edgecolor='black',linewidth=lw)
    PCB.plot(ax=ax,color='red',linewidth=1.3 if sub is None else 2.0)
    for e,r in ED.iterrows(): gpd.GeoSeries([r.geometry]).boundary.plot(ax=ax,color=EDC[e],linewidth=2.2 if sub is None else 3,alpha=0.85)
    if label:
        for n,g in zip(X.no,X.geometry):
            p=g.representative_point(); ax.text(p.x,p.y,str(n),fontsize=fs,ha='center',va='center',fontweight='bold',path_effects=[pe.withStroke(linewidth=1.6,foreground='white')])
def legend_ed(ax,loc='lower left'):
    h=[Line2D([0],[0],color=EDC[e],lw=3,label=e) for e in EDC]+[Line2D([0],[0],color='red',lw=1.5,label='Parliament (PC) line'),Line2D([0],[0],color='black',lw=.6,label='Assembly (AC) line')]
    ax.legend(handles=h,loc='upper left',bbox_to_anchor=(1.0,1.0),fontsize=7,frameon=True,title='Erstwhile districts',title_fontsize=7.5)
def save(fig,fn): fig.savefig(fn,dpi=170,bbox_inches='tight'); plt.close(fig)
# M1
fig,ax=plt.subplots(figsize=(11,8.6)); base(ax); legend_ed(ax); ax.set_axis_off(); ax.set_title(f'{CODE}  |  Telangana 179 assembly seats (numbers = AC no.)',fontsize=11); save(fig,'/tmp/w/m_state_ac.jpg')
# M2 reservation
RC={'SC':'#f4a259','ST':'#5b8e7d','GEN':'#eeeeee'}
A['rf']=A.res.map(RC); A.loc[A.no==1,'rf']='#ffd166'
fig,ax=plt.subplots(figsize=(11,8.6)); base(ax,fill='rf',fs=4.2)
for n,r in PC.iterrows():
    p=r.geometry.representative_point(); ax.text(p.x,p.y,f'PC{n}',fontsize=7,color='darkred',ha='center',fontweight='bold',path_effects=[pe.withStroke(linewidth=2,foreground='white')])
ax.legend(handles=[Patch(color=RC['SC'],label='SC assembly seat (28)'),Patch(color=RC['ST'],label='ST assembly seat (16)'),Patch(color=RC['GEN'],label='General seat'),Patch(color='#ffd166',label='AMR seat (No.1, general)')],loc='upper left',bbox_to_anchor=(1.0,1.0),fontsize=7.5)
ax.set_axis_off(); ax.set_title(f'{CODE}  |  Reserved assembly seats (SC 28, ST 16)',fontsize=11); save(fig,'/tmp/w/m_state_res.jpg')
# M3 PCs
PP=['#8dd3c7','#ffffb3','#bebada','#fb8072','#80b1d3','#fdb462','#b3de69','#fccde5','#d9d9d9','#bc80bd','#ccebc5','#ffed6f','#a6cee3','#b2df8a','#fdbf6f','#cab2d6','#ffff99','#e5c494','#66c2a5','#fc8d62','#8da0cb','#e78ac3','#a6d854','#ffd92f','#b3b3b3','#e5d8bd']
A['pf']=A.pc.map(lambda n:PP[n-1])
fig,ax=plt.subplots(figsize=(11,8.6)); A.plot(ax=ax,color=A.pf,edgecolor='#555',linewidth=.25); PCB.plot(ax=ax,color='red',linewidth=1.4)
for e,r in ED.iterrows(): gpd.GeoSeries([r.geometry]).boundary.plot(ax=ax,color=EDC[e],linewidth=2,alpha=.6)
for n,r in PC.iterrows():
    p=r.geometry.representative_point(); t=pc[n]; tag='' if t['res']=='GEN' else f" ({t['res']})"
    ax.text(p.x,p.y,f"{n}. {t['name']}{tag}",fontsize=6.5,ha='center',fontweight='bold',path_effects=[pe.withStroke(linewidth=2,foreground='white')])
legend_ed(ax); ax.set_axis_off(); ax.set_title(f'{CODE}  |  26 parliament seats (23 x 7 ACs + 3 x 6 ACs)',fontsize=11); save(fig,'/tmp/w/m_state_pc.jpg')
# district maps
for e in EDC:
    sub=[o['no'] for o in F['acs'] if o['ed']==e]
    X=A[A.no.isin(sub)]
    fig,ax=plt.subplots(figsize=(11,8.2))
    X.plot(ax=ax,color=X.fill,edgecolor='none')
    uu=U[U.ed==e]; uu.boundary.plot(ax=ax,color='#4a7bd0',linewidth=.3)
    X.boundary.plot(ax=ax,color='black',linewidth=1.0)
    gpd.GeoSeries([PCB.iloc[0].intersection(ED.loc[e].geometry.buffer(-150))]).plot(ax=ax,color='red',linewidth=2.4)
    gpd.GeoSeries([ED.loc[e].geometry]).boundary.plot(ax=ax,color=EDC[e],linewidth=3.2)
    small=e in ('Hyderabad',)
    for n,g in zip(X.no,X.geometry):
        p=g.representative_point(); o=ac[n]; tag='' if o['res']=='GEN' else f" ({o['res']})"
        nm=o['name'] if len(o['name'])<26 else o['name'][:24]+'…'
        ax.text(p.x,p.y,f"{n}{tag}\n{nm}",fontsize=5.6 if small else 6.2,ha='center',va='center',fontweight='bold',path_effects=[pe.withStroke(linewidth=1.8,foreground='white')])
    ax.legend(handles=[Line2D([0],[0],color=EDC[e],lw=3,label=f'{e} (erstwhile district) line'),Line2D([0],[0],color='red',lw=2,label='Parliament (PC) line'),Line2D([0],[0],color='black',lw=1,label='Assembly (AC) line'),Line2D([0],[0],color='#4a7bd0',lw=.6,label='Mandal / ward line')],loc='upper left',bbox_to_anchor=(1.0,1.0),fontsize=7)
    ax.set_axis_off(); ax.set_title(f'{CODE}  |  {e}: {len(sub)} assembly seats',fontsize=11); save(fig,f'/tmp/w/m_{e}.jpg')
print('ok')
