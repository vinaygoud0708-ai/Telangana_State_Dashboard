import sys; sys.path.insert(0,'/tmp/w/p21')
import geopandas as gpd, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from matplotlib.patches import Patch
from shapely.ops import unary_union
from data import CUR,SEATS
U=gpd.read_file('/tmp/w/out/units.gpkg'); A=U[U.District=='Nirmal'].copy()
G={r.label:r.geometry for r in A.itertuples()}
M=gpd.read_file('/tmp/w/data/M.shp')
OUT=M[((M.District=='Adilabad')&M.Mandal.isin(['Inderavelly','Sirikonda','Utnur']))|((M.District=='Mancherial')&(M.Mandal=='Jannaram'))]
DIST=gpd.read_file('/tmp/w/data/D.shp')
CC={'Nirmal':'#f4a259','Mudhole':'#6fa8b6','Khanapur (ST)':'#a98bd0','Nirmal + Mudhole':'#f4a259'}
SC={'Nirmal':'#e76f51','Bhainsa':'#2a9d8f','Mudhole':'#e9c46a','Khanapur':'#8ab17d'}
SM={n:[r['name'].split(' (')[0].replace('Waddyal గ్రామం','') for r in rs if not r['name'].startswith('Waddyal')] for n,rs in SEATS}
SM['Nirmal']=['Nirmal','Nirmal Rural','Sarangapur']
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
leg_new=[Patch(color=SC[n],label=f'New {n} AC') for n in SC]
def star(ax,dx=28000,dy=-24000):
    b=G['Laxmanchanda'].boundary.intersection(SG['Nirmal'].boundary)
    p=b.interpolate(.5,normalized=True) if not b.is_empty else G['Laxmanchanda'].centroid
    ax.plot(p.x,p.y,marker='*',ms=16,color='#c00000',mec='white'); ax.annotate('Waddyal village\n(from Laxmanchanda,\napprox. location)',(p.x,p.y),xytext=(p.x+dx,p.y+dy),fontsize=7,color='#c00000',arrowprops=dict(arrowstyle='->',color='#c00000'))
# Figure A
for fn,fun,ttl,leg in [('mapA1',lambda ax:cur(ax,8),'PRESENT: Assembly Constituencies (Delimitation 2008). Khanapur (ST) AC also covers 4 mandals outside Nirmal district',leg_cur),('mapA2',lambda ax:(new(ax,8),star(ax)),'PROPOSED: Districting Plan #21 (4 ACs, all inside Nirmal district)',leg_new)]:
    fig,ax=plt.subplots(figsize=(11,6.4),dpi=140); fun(ax); ax.set_title(ttl,fontsize=10.5,weight='bold')
    ax.legend(handles=leg,loc='upper center',bbox_to_anchor=(.25,0.04),ncol=2,fontsize=8,frameon=False)
    plt.tight_layout(); fig.savefig(f'/tmp/w/p21/{fn}.jpg',pil_kwargs={'quality':85}); plt.close()
fig,axs=plt.subplots(1,2,figsize=(18,6.4),dpi=130)
cur(axs[0],7); axs[0].set_title('PRESENT: ACs (Delimitation 2008); Khanapur (ST) also covers 4 mandals outside the district',fontsize=10,weight='bold'); axs[0].legend(handles=leg_cur,loc='upper center',bbox_to_anchor=(.5,0.03),ncol=2,fontsize=7.5,frameon=False)
new(axs[1],7); star(axs[1]); axs[1].set_title('PROPOSED: Districting Plan #21 (4 ACs inside Nirmal district)',fontsize=10,weight='bold'); axs[1].legend(handles=leg_new,loc='upper center',bbox_to_anchor=(.35,0.03),ncol=2,fontsize=7.5,frameon=False)
plt.tight_layout(); fig.savefig('/tmp/w/p21/mapAh.jpg',pil_kwargs={'quality':85}); plt.close()
# per-seat
for n in SG:
    fig,ax=plt.subplots(1,2,figsize=(17,6.2),dpi=130,gridspec_kw={'width_ratios':[1.35,1]})
    cur(ax[0],outside=(n=='Khanapur'),hl=SG[n]); ax[0].set_title(f'PRESENT ACs  (red dashed line = new {n} AC)',fontsize=10,weight='bold'); ax[0].legend(handles=leg_cur,loc='upper center',bbox_to_anchor=(.5,0.02),ncol=2,fontsize=7.5,frameon=False)
    ms=SM[n]
    for m in ms:
        gpd.GeoSeries([G[m]]).plot(ax=ax[1],color=CC[CUR[m]],edgecolor='white',linewidth=1,hatch='\\\\\\\\' if m=='Narsapur G' else None)
        p=G[m].representative_point(); ax[1].text(p.x,p.y,short(m).replace('\n',' ')+'\n(present '+CUR[m]+')',fontsize=8,ha='center',va='center',weight='bold',path_effects=[pe.withStroke(linewidth=2.5,foreground='white')])
    gpd.GeoSeries([SG[n]]).boundary.plot(ax=ax[1],color='#c00000',linewidth=2.5)
    if n=='Nirmal': star(ax[1],-30000,-8000)
    x0,y0,x1,y1=SG[n].bounds; pd=8000; ax[1].set_xlim(x0-pd-(30000 if n=='Nirmal' else 0),x1+pd); ax[1].set_ylim(y0-pd,y1+pd)
    if n=='Khanapur': ax[1].text(.02,.02,'Waddyal village of Laxmanchanda goes to new Nirmal AC',transform=ax[1].transAxes,fontsize=7.5,color='#c00000')
    ax[1].set_title(f'PROPOSED: New {n} AC – each mandal coloured by its PRESENT AC',fontsize=10,weight='bold'); ax[1].set_axis_off()
    plt.tight_layout(); fig.savefig(f'/tmp/w/p21/maph_{n}.jpg',pil_kwargs={'quality':85}); plt.close()
print('ok')
