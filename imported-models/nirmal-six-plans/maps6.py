import sys; sys.path.insert(0,'/mnt/project-files/nirmal-six-plans')
import geopandas as gpd, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from matplotlib.patches import Patch
from shapely.ops import unary_union
from data6 import PLANS,ORDER,VIL,seatof,POP
OUT='/tmp/w/six/'
M=gpd.read_file('/tmp/w/shp/M.shp'); M['geometry']=M.geometry.buffer(0)
A=M[M.District=='Nirmal'].copy(); A['label']=A.Mandal.str.replace('_',' ')
A=A.dissolve(by='label').reset_index()
G={r.label:r.geometry for r in A.itertuples()}
OUTS=M[((M.District=='Adilabad')&M.Mandal.isin(['Inderavelly','Sirikonda','Utnur']))|((M.District=='Mancherial')&(M.Mandal=='Jannaram'))]
CUR={'Nirmal':'N','Nirmal Rural':'N','Soan':'N','Laxmanchanda':'N','Dilawarpur':'N','Sarangapur':'N','Mamda':'N','Narsapur G':'NM',
'Basar':'M','Bhainsa':'M','Kubeer':'M','Kuntala':'M','Lokeshwaram':'M','Mudhole':'M','Tanoor':'M','Khanapur':'K','Pembi':'K','Kaddampeddur':'K','Dasturabad':'K'}
CC={'N':'#f6b26b','M':'#76a5af','K':'#b4a7d6'}
SC={'Nirmal':'#e06666','Bhainsa':'#45a589','Mudhole':'#f1c232','Khanapur':'#93c47d'}
NAME=lambda m:{'Kaddampeddur':'Kaddam','Nirmal':'Nirmal Town','Narsapur G':'Narsapur (G)'}.get(m,m)
OFF={'Nirmal':(-15000,-20000),'Nirmal Rural':(14000,16000)}
NUDGE={'Mamda':(-3500,0),'Khanapur':(2500,0)}
halo=[pe.withStroke(linewidth=3,foreground='white')]
def labels(ax,fs=10.5,extra=None):
    for m,g in G.items():
        p=g.representative_point(); t=NAME(m)
        if extra and m in extra: t+='\n'+extra[m]
        if m in OFF:
            dx,dy=OFF[m]; ax.annotate(t,(p.x,p.y),xytext=(p.x+dx,p.y+dy),fontsize=fs,ha='center',weight='bold',color='#111',
                arrowprops=dict(arrowstyle='-',color='#222',lw=1),path_effects=halo)
        else:
            dx,dy=NUDGE.get(m,(0,0)); ax.text(p.x+dx,p.y+dy,t,fontsize=fs,ha='center',va='center',weight='bold',color='#111',path_effects=halo)
def frame():
    fig,ax=plt.subplots(figsize=(11,5.6),dpi=170); ax.set_axis_off(); return fig,ax
def fit(ax,outside=False):
    g=A if not outside else gpd.GeoDataFrame(geometry=list(A.geometry)+list(OUTS.geometry))
    x0,y0,x1,y1=g.total_bounds; px=(x1-x0)*.03; ax.set_xlim(x0-px,x1+px); ax.set_ylim(y0-px,y1+px)
# ---- present map
fig,ax=frame()
for m,g in G.items():
    gpd.GeoSeries([g]).plot(ax=ax,color=CC['N'] if CUR[m]=='NM' else CC[CUR[m]],edgecolor='white',linewidth=1)
gpd.GeoSeries([G['Narsapur G']]).plot(ax=ax,facecolor='none',edgecolor=CC['M'],hatch='////',linewidth=0)
OUTS.plot(ax=ax,color=CC['K'],alpha=.45,edgecolor='white',linewidth=1)
for r in OUTS.itertuples():
    p=r.geometry.representative_point(); ax.text(p.x,p.y,r.Mandal+'\n('+r.District+' dist.)',fontsize=8.5,ha='center',va='center',color='#444',style='italic',path_effects=halo)
for k in 'NMK':
    ms=[m for m in CUR if CUR[m]==k or (CUR[m]=='NM' and k in 'NM')]
    gpd.GeoSeries([unary_union([G[m] for m in ms])]).boundary.plot(ax=ax,color='#222',linewidth=2)
gpd.GeoSeries([unary_union(list(OUTS.geometry))]).boundary.plot(ax=ax,color='#222',linewidth=2,linestyle='--')
labels(ax)
ax.legend(handles=[Patch(color=CC['N'],label='Nirmal AC (present)'),Patch(color=CC['M'],label='Mudhole AC (present)'),
 Patch(color=CC['K'],label='Khanapur (ST) AC (present)'),Patch(facecolor=CC['N'],edgecolor=CC['M'],hatch='////',label='Narsapur (G): split between Nirmal & Mudhole')],
 loc='upper center',bbox_to_anchor=(.5,-.01),ncol=2,fontsize=10,frameon=False)
fit(ax,True); plt.tight_layout(); fig.savefig(OUT+'present.jpg',bbox_inches='tight',pil_kwargs={'quality':88}); plt.close()
# ---- plan maps
for pl in ORDER:
    P=PLANS[pl]; fig,ax=frame()
    SG={s:unary_union([G[m] for m in ms]) for s,ms in P['seats'].items()}
    for s,g in SG.items(): gpd.GeoSeries([g]).plot(ax=ax,color=SC[s],edgecolor='none')
    A.boundary.plot(ax=ax,color='white',linewidth=1)
    for s,g in SG.items(): gpd.GeoSeries([g]).boundary.plot(ax=ax,color='#111',linewidth=2.4)
    labels(ax)
    # village moves
    seen={}
    for k,(v,to) in enumerate(P['moves']):
        m,pop=VIL[v]; b=G[m].boundary.intersection(SG[to].boundary) if seatof(pl,m)!=to else G[m].boundary.intersection(unary_union([SG[s] for s in SG if s!=to]).boundary)
        p=b.interpolate(.5,normalized=True) if not b.is_empty and b.length>0 else G[m].centroid
        if p.geom_type!='Point': p=p.centroid
        j=seen.get((m,to),0); seen[(m,to)]=j+1
        x,y=p.x+j*4500,p.y-j*3000
        ax.plot(x,y,marker='*',ms=19,color='#c00000',mec='white',mew=1.2,zorder=9)
        ax.text(x+2200,y+2200,str(k+1),fontsize=12,weight='bold',color='#c00000',path_effects=halo,zorder=10)
    ax.legend(handles=[Patch(color=SC[s],label=f'New {s} seat') for s in SC],loc='upper center',bbox_to_anchor=(.5,-.01),ncol=4,fontsize=10.5,frameon=False)
    fit(ax); plt.tight_layout(); fig.savefig(OUT+f'plan{pl}.jpg',bbox_inches='tight',pil_kwargs={'quality':88}); plt.close()
print('ok')
