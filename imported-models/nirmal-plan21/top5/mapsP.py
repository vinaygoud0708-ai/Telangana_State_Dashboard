import sys; sys.path.insert(0,'/tmp/w/p21/gen')
import geopandas as gpd, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from matplotlib.patches import Patch
from shapely.ops import unary_union
from dataP import CUR,SEATS,moves,P,PLAN
OUTD=f'/tmp/w/p21/gen/p{PLAN}/'
import os; os.makedirs(OUTD,exist_ok=True)
U=gpd.read_file('/tmp/w/out/units.gpkg'); A=U[U.District=='Nirmal'].copy()
G={r.label:r.geometry for r in A.itertuples()}
M=gpd.read_file('/tmp/w/data/M.shp')
OUT=M[((M.District=='Adilabad')&M.Mandal.isin(['Inderavelly','Sirikonda','Utnur']))|((M.District=='Mancherial')&(M.Mandal=='Jannaram'))]
DIST=gpd.read_file('/tmp/w/data/D.shp')
CC={'Nirmal':'#f4a259','Mudhole':'#6fa8b6','Khanapur (ST)':'#a98bd0','Nirmal + Mudhole':'#f4a259'}
SC={'Nirmal':'#e76f51','Bhainsa':'#2a9d8f','Mudhole':'#e9c46a','Khanapur':'#8ab17d','Kubeer':'#2a9d8f'}
SM={n:names for n,rs,names in SEATS}
SG={n:unary_union([G[m] for m in ms]) for n,ms in SM.items()}
short=lambda m:m.replace('Kaddampeddur','Kaddam').replace('Lokeshwaram','Lokeswaram').replace('Nirmal','Nirmal\nTown') if m=='Nirmal' else m.replace('Kaddampeddur','Kaddam').replace('Lokeshwaram','Lokeswaram')
OFF={'Nirmal':(-16000,-22000),'Nirmal Rural':(12000,17000)}
def lab(ax,fs=7,only=None):
    for r in A.itertuples():
        if only is not None and r.label not in only: continue
        p=r.geometry.representative_point()
        t=short(r.label).replace('\n',' ')
        if r.label in OFF:
            dx,dy=OFF[r.label]; ax.annotate(t,(p.x,p.y),xytext=(p.x+dx,p.y+dy),fontsize=fs,ha='center',color='#111',weight='bold',arrowprops=dict(arrowstyle='-',color='#333',lw=.8),path_effects=[pe.withStroke(linewidth=2,foreground='white')])
        else: ax.text(p.x,p.y,t,fontsize=fs,ha='center',va='center',color='#111',path_effects=[pe.withStroke(linewidth=2,foreground='white')])
def cur(ax,fs=7,outside=True,hl=None):
    for r in A.itertuples():
        c=CC[CUR[r.label]]
        gpd.GeoSeries([r.geometry]).plot(ax=ax,color=c,edgecolor='white',linewidth=.6,hatch='////' if r.label=='Narsapur G' else None)
    if r is not None and 'Narsapur G' in G:
        gpd.GeoSeries([G['Narsapur G']]).plot(ax=ax,facecolor='none',edgecolor='#6fa8b6',hatch='\\\\\\\\',linewidth=0)
    for ac,ms in [('Nirmal',[m for m in CUR if CUR[m]=='Nirmal']),('Mudhole',[m for m in CUR if CUR[m]=='Mudhole']),('Khanapur (ST)',[m for m in CUR if CUR[m]=='Khanapur (ST)'])]:
        gpd.GeoSeries([unary_union([G[m] for m in ms])]).boundary.plot(ax=ax,color='#222',linewidth=1.6)
    if outside:
        OUT.plot(ax=ax,color='#d9c9ef',edgecolor='white',linewidth=.6,alpha=.8)
        for r in OUT.itertuples():
            p=r.geometry.representative_point(); ax.text(p.x,p.y,r.Mandal+'\n('+r.District+')',fontsize=fs-1,ha='center',va='center',color='#555',style='italic')
    if hl is not None:
        gpd.GeoSeries([hl]).boundary.plot(ax=ax,color='#c00000',linewidth=3,linestyle='--')
    lab(ax,fs); ax.set_axis_off()
def new(ax,fs=7,only=None):
    for n,g in SG.items():
        gpd.GeoSeries([g]).plot(ax=ax,color=SC[n],edgecolor='#111',linewidth=1.8,alpha=1 if (only is None or only==n) else .25)
    A.boundary.plot(ax=ax,color='white',linewidth=.5)
    lab(ax,fs); ax.set_axis_off()
leg_cur=[Patch(color=CC['Nirmal'],label='Present Nirmal AC'),Patch(color=CC['Mudhole'],label='Present Mudhole AC'),Patch(color=CC['Khanapur (ST)'],label='Present Khanapur (ST) AC'),Patch(facecolor=CC['Nirmal'],hatch='\\\\\\\\',edgecolor=CC['Mudhole'],label='Narsapur (G): split between Nirmal & Mudhole ACs')]
leg_new=[Patch(color=SC[n],label=f'New {n} AC') for n in SC if n in SG]
NAMEOF={i:x['nm'] for i,x in enumerate(P['seats'])}
def star(ax,dx=28000,dy=-24000,only=None):
    k=0
    for (t,m,v) in moves:
        tn=NAMEOF[t]
        if only is not None and only not in (tn,) and m not in SM.get(only,[]): continue
        b=G[m].boundary.intersection(SG[tn].boundary)
        p=b.interpolate(.5,normalized=True) if not b.is_empty else G[m].centroid
        p=p if p.geom_type=='Point' else p.centroid
        ax.plot(p.x,p.y,marker='*',ms=15,color='#c00000',mec='white')
        if only is None:
            X0,Y0,X1,Y1=A.total_bounds; xt,yt=(X0+(X1-X0)*0.66,Y0+(Y1-Y0)*0.26-k*(Y1-Y0)*0.09)
        else:
            bx0,by0,bx1,by1=SG[only].bounds; xt,yt=(bx1+6000,by1-6000-k*16000)
        ax.annotate(f'{v} village (approx.)\n{m} -> new {tn} AC',(p.x,p.y),xytext=(xt,yt),fontsize=8,color='#c00000',weight='bold',arrowprops=dict(arrowstyle='->',color='#c00000'),path_effects=[pe.withStroke(linewidth=2,foreground='white')])
        k+=1
# Figure A
for fn,fun,ttl,leg in [('mapA1',lambda ax:cur(ax,8),'PRESENT: Assembly Constituencies (Delimitation 2008). Khanapur (ST) AC also covers 4 mandals outside Nirmal district',leg_cur),('mapA2',lambda ax:(new(ax,8),star(ax)),f'PROPOSED: Districting Plan #{PLAN} (4 ACs, all inside Nirmal district)',leg_new)]:
    fig,ax=plt.subplots(figsize=(11,6.4),dpi=140); fun(ax); ax.set_title(ttl,fontsize=10.5,weight='bold')
    ax.legend(handles=leg,loc='upper center',bbox_to_anchor=(.25,0.04),ncol=2,fontsize=8,frameon=False)
    plt.tight_layout(); fig.savefig(OUTD+f'{fn}.jpg',pil_kwargs={'quality':85}); plt.close()
# per-seat
for n in SG:
    fig,ax=plt.subplots(2,1,figsize=(10,11),dpi=130,gridspec_kw={'height_ratios':[1,1]})
    cur(ax[0],outside=(n=='Khanapur'),hl=SG[n]); ax[0].set_title(f'PRESENT ACs  (red dashed line = new {n} AC)',fontsize=10,weight='bold'); ax[0].legend(handles=leg_cur,loc='upper center',bbox_to_anchor=(.5,0.02),ncol=2,fontsize=7.5,frameon=False)
    ms=SM[n]
    for m in ms:
        gpd.GeoSeries([G[m]]).plot(ax=ax[1],color=CC[CUR[m]],edgecolor='white',linewidth=1,hatch='\\\\\\\\' if m=='Narsapur G' else None)
        p=G[m].representative_point(); ax[1].text(p.x,p.y,short(m).replace('\n',' ')+'\n(present '+CUR[m]+')',fontsize=8,ha='center',va='center',weight='bold',path_effects=[pe.withStroke(linewidth=2.5,foreground='white')])
    gpd.GeoSeries([SG[n]]).boundary.plot(ax=ax[1],color='#c00000',linewidth=2.5)
    star(ax[1],-30000,-8000,only=n)
    x0,y0,x1,y1=SG[n].bounds; pd=8000; ax[1].set_xlim(x0-pd-(0 if any(t==ti or m in SM[n] for (t,m,v) in moves for ti in [k for k,x in NAMEOF.items() if x==n]) else 0),x1+pd+(42000 if any((NAMEOF[t]==n or m in SM[n]) for (t,m,v) in moves) else 0)); ax[1].set_ylim(y0-pd,y1+pd)
    ax[1].set_title(f'PROPOSED: New {n} AC – each mandal coloured by its PRESENT AC',fontsize=10,weight='bold'); ax[1].set_axis_off()
    plt.tight_layout(); fig.savefig(OUTD+f'map_{n}.jpg',pil_kwargs={'quality':85}); plt.close()
print('ok')
