from seats import *
import os
import maps
from maps import *
from shapely.geometry import Point
maps.HATCH[:]=[]
if os.environ.get('PLAN')=='03': maps.HATCH[:]=[(G['Mudhole'],'#ff9f1c','Mudhole split:\nAshta village -> AMR seat')]
maps.EN.update({'AMR: నిర్మల్ రూరల్–సారంగాపూర్':'Nirmal Rural–Sarangapur (AMR)'})
PC1='#c99700'; PC2='#1f8a4c'
_orig_pc=maps.pcmap
def pcmapN(P,S,fn):
    # draw with PC colour bands: patch GeoSeries plotting by wrapping fit
    import matplotlib.pyplot as plt
    orig_fit=maps.fit
    def fit2(ax,geom,**kw):
        A=unary_union([S[k]['geom'] for k in range(7)]); B=unary_union([S[k]['geom'] for k in range(7,14)])
        for g,c in ((A,PC1),(B,PC2)):
            inner=g.buffer(-1800)
            band=g.difference(inner)
            gpd.GeoSeries([band]).plot(ax=ax,color=c,alpha=.55,edgecolor='none',zorder=1.5)
        orig_fit(ax,geom,**kw)
        from matplotlib.patches import Patch
        leg=ax.get_legend(); hs=leg.legend_handles if hasattr(leg,'legend_handles') else leg.legendHandles
        hs=list(hs)+[Patch(color=PC1,alpha=.6,label='Parliament 1 colour band'),Patch(color=PC2,alpha=.6,label='Parliament 2 colour band')]
        ax.legend(handles=hs,loc='lower left',fontsize=9,framealpha=.95)
    maps.fit=fit2
    try: _orig_pc(P,S,fn)
    finally: maps.fit=orig_fit
def natmap(P,S,fn):
    rv=gpd.read_file('/mnt/project-files/adilabad-geography/data/rivers.gpkg'); pa=gpd.read_file('/mnt/project-files/adilabad-geography/data/pa.gpkg'); rd=gpd.read_file('/mnt/project-files/adilabad-geography/data/mainroads.gpkg')
    R=resl(P,S); fig,ax=setup(); allg=unary_union([s['geom'] for s in S])
    for k,s in enumerate(S): gpd.GeoSeries([s['geom']]).plot(ax=ax,color=ACOL[k],edgecolor='none',alpha=.75)
    pa.plot(ax=ax,facecolor='none',edgecolor='#1b6e1b',hatch='///',linewidth=.8,zorder=2)
    clip=allg.buffer(6000)
    rv=rv[rv.intersects(clip)].copy(); rv['geometry']=rv.geometry.intersection(clip)
    rd=rd[rd.intersects(clip)].copy(); rd['geometry']=rd.geometry.intersection(clip)
    pa=pa[pa.intersects(clip)].copy(); pa['geometry']=pa.geometry.intersection(clip)
    rv.plot(ax=ax,color='#1e5bd6',linewidth=1.6,zorder=3)
    nh=rd[(rd.subtype=='road')&rd.ref.fillna('').str.contains('NH')]
    nh.plot(ax=ax,color='#6a1b9a',linewidth=1.8,zorder=4)
    rd[rd.subtype=='rail'].plot(ax=ax,color='#333',linewidth=1.2,linestyle='--',zorder=4)
    for s in S: gpd.GeoSeries([s['geom']]).boundary.plot(ax=ax,color=AB,linewidth=2.4,zorder=5)
    A=unary_union([S[k]['geom'] for k in range(7)]); B=unary_union([S[k]['geom'] for k in range(7,14)])
    gpd.GeoSeries([A.boundary.intersection(B.buffer(60))]).plot(ax=ax,color=PCB,linewidth=5,zorder=6)
    pts=[]
    for k,s in enumerate(S):
        p=bestpt(s['geom'],pts); pts.append(p)
        t=f"{k+1}"+(f" {R[k]}" if k in R else '')
        ax.text(p.x,p.y,t,fontsize=12,weight='bold',ha='center',va='center',color='#7a0000',zorder=10,bbox=dict(boxstyle='round,pad=.25',fc='white',ec='#7a0000',lw=1.2))
    for nm,xy in (('Godavari',None),('Penganga',None),('Pranahita',None),('Wardha',None),('Kadem',None)):
        g=rv[rv.rn==nm]
        if len(g)==0: continue
        geom=unary_union(g.geometry.tolist()).intersection(allg.buffer(3000))
        if geom.is_empty: continue
        p=geom.representative_point() if geom.geom_type!='MultiLineString' else max(geom.geoms,key=lambda x:x.length).interpolate(.5,normalized=True)
        ax.text(p.x,p.y,nm+' river',fontsize=10,color='#1e5bd6',style='italic',weight='bold',path_effects=halo,zorder=9)
    kw=pa[pa.nm.str.contains('Kawal')]
    if len(kw):
        p=kw.geometry.iloc[0].representative_point(); ax.text(p.x,p.y-6000,'Kawal Tiger Reserve\n(forest)',fontsize=10,color='#1b6e1b',weight='bold',ha='center',path_effects=halo,zorder=9)
    from matplotlib.lines import Line2D
    from matplotlib.patches import Patch
    h=[Line2D([0],[0],color=PCB,lw=5,label='Parliament boundary'),Line2D([0],[0],color=AB,lw=2.4,label='Assembly boundary'),Line2D([0],[0],color='#1e5bd6',lw=1.6,label='River / reservoir'),
       Line2D([0],[0],color='#6a1b9a',lw=1.8,label='National highway'),Line2D([0],[0],color='#333',lw=1.2,ls='--',label='Railway'),Patch(facecolor='none',edgecolor='#1b6e1b',hatch='///',label='Wildlife sanctuary / Tiger reserve')]
    ax.legend(handles=h,loc='lower left',fontsize=9,framealpha=.95)
    fit(ax,allg,pad=.01); X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim()
    ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.015,P['code']+' · natural features',fontsize=16,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=4),zorder=20)
    fig.savefig(fn,pil_kwargs={'quality':88}); plt.close()
def acmapN(P,S,fn):
    R=resl(P,S); fig,ax=setup()
    focus=unary_union([S[k]['geom'] for k in (0,5,6)])
    view=focus.buffer(4000).union(Point(focus.bounds[0]+20000,focus.bounds[1]-6000).buffer(100))
    for k,s in enumerate(S): gpd.GeoSeries([s['geom']]).plot(ax=ax,color=ACOL[k],edgecolor='none')
    gpd.GeoSeries([S[0]['geom']]).plot(ax=ax,color='#ff9f1c',edgecolor='none')
    gpd.GeoSeries(list(G.values())).boundary.plot(ax=ax,color=MB,linewidth=1.1)
    for s in S: gpd.GeoSeries([s['geom']]).boundary.plot(ax=ax,color=AB,linewidth=3)
    gpd.GeoSeries([S[0]['geom']]).boundary.plot(ax=ax,color='#c00000',linewidth=4.5)
    draw_hatch(ax,9.5)
    x0,y0,x1,y1=view.bounds; 
    from shapely.geometry import box
    fit(ax,view,pad=0); xa,xb=ax.get_xlim(); ya,yb=ax.get_ylim(); vb=box(xa,ya,xb,yb)
    ACPTS=[]
    for l in L:
        g=G[l].intersection(vb)
        if g.is_empty or g.area<G[l].area*.35: continue
        p=g.representative_point(); dx,dy=OFF.get(l,(0,0)); p=Point(p.x+dx,p.y+dy); ACPTS.append(p)
        ax.text(p.x,p.y,{'Nirmal Rural W':'NR (W piece)','Nirmal Rural E':'NR (E piece)'}.get(l,NM.get(l,l)),fontsize=11,ha='center',va='center',color='#0a2a66',weight='bold' if l=='Nirmal' else 'normal',path_effects=halo,zorder=8,linespacing=.9)
    for k,s in enumerate(S):
        g=s['geom'].intersection(vb)
        if g.is_empty or g.area<4e7: continue
        p=bestpt(g,ACPTS,step=1200,bw=1.3); nm=EN.get(s['name'],s['name'])
        if k==0:
            bx=G['Basar'].bounds; p=Point((bx[0]+bx[2])/2+9000,bx[1]-2500)
        if p.x>xb-(xb-xa)*.2 and p.y>yb-(yb-ya)*.15: p=Point(p.x-(xb-xa)*.06,p.y-(yb-ya)*.08)
        t=f"{k+1}. {nm}"+(f" ({R[k]})" if k in R else '')
        ax.text(p.x,p.y,t,fontsize=14 if k==0 else 12,weight='bold',ha='center',va='center',color='#7a0000' if k==0 else '#222',zorder=10,bbox=dict(boxstyle='round,pad=.3',fc='white',ec='#c00000' if k==0 else '#444',lw=1.5))
    from matplotlib.lines import Line2D
    h=[Line2D([0],[0],color='#c00000',lw=4.5,label='AMR seat boundary'),Line2D([0],[0],color=AB,lw=3,label='Assembly boundary'),Line2D([0],[0],color=MB,lw=1.2,label='Mandal boundary')]
    ax.legend(handles=h,loc='lower right',fontsize=10,framealpha=.95)
    ax.text(xa+(xb-xa)*.01,yb-(yb-ya)*.015,P['code'],fontsize=16,weight='bold',va='top',ha='left',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=4),zorder=20)
    fig.savefig(fn,pil_kwargs={'quality':88}); plt.close()

if __name__=='__main__':
    import os; os.makedirs('img',exist_ok=True)
    S=seatsN(); c=P['code']; pcmapN(P,S,f'img/pc{c}.jpg'); natmap(P,S,f'img/nat{c}.jpg'); acmapN(P,S,f'img/ac{c}.jpg'); print('ok')
