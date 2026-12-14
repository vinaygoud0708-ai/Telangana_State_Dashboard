import pickle, sys, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe, geopandas as gpd
from matplotlib.lines import Line2D
from matplotlib.patches import Patch
from shapely.ops import unary_union
sys.path.insert(0,'/mnt/project-files/layout-counts/mandal-map'); import decor
F=pickle.load(open('final.pkl','rb')); units=F['units']
g=gpd.read_file('/mnt/project-files/adilabad-geography/data/units.gpkg').to_crs(decor._u.crs); GEO={r.name:r.geometry for r in g.itertuples()}
DCOL={'Adilabad':'#ff7f00','Asifabad':'#00a651','Mancherial':'#8b4513','Nirmal':'#e600e6'}
DGEO={d:unary_union([GEO[u['n']].buffer(40) for u in units if u['d']==d]).buffer(-40) for d in DCOL}
ALL=unary_union(list(DGEO.values()))
PAL=['#ffd59e','#b9dcff','#c4ecb3','#ecc8f5']
RESC={'SC':'#c62828','ST':'#1565c0','ST?':'#1565c0','GEN?':'#6a6a6a'}
SH={'Nirmal':'Nirmal T','Kaddampeddur':'Kaddam','Chintalamanepally':'Chintala-\nmanepally','Adilabad Urban':'Adilabad U','Adilabad Rural':'Adilabad R'}
H=[pe.withStroke(linewidth=2.5,foreground='white')]
def draw(m):
    fig=plt.figure(figsize=(16,8.6),dpi=110); ax=fig.add_axes([0.0,0.0,0.76,1])
    gpd.GeoSeries([ALL]).plot(ax=ax,color='none'); decor.pad(ax,0.05); decor.neighbours(ax,['Adilabad','Kumuram Bheem Asifabad','Mancherial','Nirmal'],fs=9); decor.states(ax,fs=12)
    for D in m['dists']:
        for k,s in enumerate(D['seats']):
            G=unary_union([GEO[n].buffer(30) for n in s['mandals']]).buffer(-30); s['_g']=G
            gpd.GeoSeries([G]).plot(ax=ax,color=PAL[k%4],edgecolor='none',zorder=1)
            r=s['res'][0]
            if r in ('SC','ST','ST?'): gpd.GeoSeries([G]).plot(ax=ax,facecolor='none',edgecolor=RESC[r],hatch='///' if r=='SC' else '...',linewidth=0,alpha=.45,zorder=1.5)
    for u in units:
        G=GEO[u['n']]; gpd.GeoSeries([G]).boundary.plot(ax=ax,color='#4a7bd0',linewidth=.45,zorder=2)
        p=G.representative_point(); ax.text(p.x,p.y-1800,SH.get(u['n'],u['n']),fontsize=6.3,ha='center',va='center',color='#0a2a66',path_effects=H,zorder=8,linespacing=.9)
    for D in m['dists']:
        for s in D['seats']: gpd.GeoSeries([s['_g']]).boundary.plot(ax=ax,color='#111',linewidth=1.8,zorder=5)
    for d,c in DCOL.items(): gpd.GeoSeries([DGEO[d].buffer(-300)]).boundary.plot(ax=ax,color=c,linewidth=3,zorder=6)
    for D in m['dists']:
        for s in D['seats']:
            p=s['_g'].representative_point(); r=s['res'][0]
            t=f"{D['d'][:3].upper()}-{s['no']}"+('' if r in('GEN','GEN?') else f" {r}")
            ax.text(p.x,p.y+2200,t,fontsize=10,weight='bold',ha='center',va='center',color=RESC.get(r,'#222') if r!='GEN?' else '#222',zorder=10,
                    bbox=dict(boxstyle='round,pad=.25',fc='white',ec=RESC.get(r,'#555'),lw=1.8 if r in('SC','ST') else .8))
    ax.set_aspect('equal'); ax.axis('off')
    X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim()
    ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.01,m['code'],fontsize=22,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=5),zorder=20)
    ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.075,f"Erstwhile Adilabad · 15 Assembly seats · 179 basis · whole mandals · likelihood {m['share']:.1f}%",fontsize=11,va='top',path_effects=H,zorder=20)
    decor.compass(fig,(0.80,0.74,0.16,0.22))
    lg=fig.add_axes([0.77,0.02,0.22,0.70]); lg.axis('off')
    h=[Line2D([0],[0],color='#111',lw=1.8,label='Assembly boundary'),Line2D([0],[0],color='#4a7bd0',lw=.8,label='Mandal boundary')]+\
      [Line2D([0],[0],color=c,lw=3,label=f'{d} district') for d,c in DCOL.items()]+\
      [Patch(fc='white',ec=RESC['SC'],hatch='///',label='SC seat'),Patch(fc='white',ec=RESC['ST'],hatch='...',label='ST seat (ST? = borderline)'),
       Patch(fc='#f4f4f4',ec='#aaa',label='Neighbour district')]
    lg.legend(handles=h,loc='upper left',fontsize=9,frameon=True,title='Legend',title_fontsize=10)
    y=0.50
    for D in m['dists']:
        for s in D['seats']:
            r=s['res'][0]; lab={'GEN':'General','GEN?':'General (ST borderline)','ST?':'ST borderline'}.get(r,r)
            lg.text(0.02,y,f"{D['d'][:3].upper()}-{s['no']}  {s['name']}  - {lab}",fontsize=8.6,va='top',color=RESC.get(r,'#222') if r in('SC','ST','ST?') else '#222',weight='bold' if r in('SC','ST') else 'normal'); y-=0.031
    lg.text(0.02,y-0.01,"Numbered north to south in each district\nSource: Census 2011 (V1 village file)",fontsize=8,va='top',color='#555')
    fn=f"map_{m['code']}.jpg"; fig.savefig(fn,pil_kwargs={'quality':82}); plt.close(); return fn
for m in F['models']: print(draw(m))
