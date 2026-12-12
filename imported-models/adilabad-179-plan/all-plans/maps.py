import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe, geopandas as gpd
from shapely.ops import unary_union
from plans import *
NM={'Bhoraj + Jainad + Sathnala':'Jainad','Boath + Sonala':'Boath','Kaddampeddur':'Kaddam','Nirmal':'NIRMAL TOWN','Nirmal Rural W':'Nirmal Rural\n(W piece)','Nirmal Rural E':'Nirmal Rural\n(E piece)','Adilabad Urban':'Adilabad Urban','Chintalamanepally':'Chintala-\nmanepally'}
EN={'AMR: నిర్మల్ రూరల్–సారంగాపూర్':'Nirmal Rural–Sarangapur (AMR)'}
HATCH=[]
def draw_hatch(ax,fs):
    for h in HATCH:
        g,col,txt=h[:3]; dx,dy=(h[3] if len(h)>3 else (0,-4200))
        gpd.GeoSeries([g]).plot(ax=ax,facecolor='none',edgecolor=col,hatch='////',linewidth=0,zorder=3)
        gpd.GeoSeries([g]).boundary.plot(ax=ax,color='#c00000',linewidth=1.6,linestyle=(0,(3,2)),zorder=4)
        p=g.representative_point()
        if len(h)>3: ax.annotate(txt,xy=(p.x,p.y),xytext=(p.x+dx,p.y+dy),fontsize=fs,ha='center',color='#7a0000',style='italic',weight='bold',path_effects=[pe.withStroke(linewidth=2.6,foreground='white')],zorder=9,arrowprops=dict(arrowstyle='->',color='#7a0000',lw=1.5))
        else: ax.text(p.x+dx,p.y+dy,txt,fontsize=fs,ha='center',color='#7a0000',style='italic',weight='bold',path_effects=[pe.withStroke(linewidth=2.6,foreground='white')],zorder=9)
halo=[pe.withStroke(linewidth=2.6,foreground='white')]
MB='#0b6bff'   # mandal boundary: bright blue
AB='#111111'   # assembly boundary: black thick
PCB='#e00000'  # parliament boundary: red
DIST_G=gpd.GeoSeries([unary_union([G[l] for l in L if DIST[l]==d]) for d in set(DIST.values())])
ACOL=['#ffb347','#a8d5ff','#b5e7a0','#e3b5f0','#ffd6e0','#fff09a','#ffcf9e','#ff9e9e','#9ec5ff','#c9b8ff','#a8e6cf','#f7a6a6','#f5c77e','#b0e0e6']
def resl(P,S):
    st3,sc3=reserve(S,3,3); st2,sc2=reserve(S,2,2); R={}
    for k in st2: R[k]='ST'
    for k in sc2: R[k]='SC'
    for k in st3:
        if k not in R: R[k]='ST*'
    for k in sc3:
        if k not in R: R[k]='SC*'
    return R
import numpy as np
from shapely.geometry import Point
def bestpt(geom,avoid,step=1500,bw=1.0):
    x0,y0,x1,y1=geom.bounds; best=None; bs=-1
    for x in np.arange(x0,x1,step):
        for y in np.arange(y0,y1,step):
            p=Point(x,y)
            if not geom.contains(p): continue
            d=min([p.distance(q)*(1.0 if abs(p.y-q.y)<abs(p.x-q.x)*0.6+2500 else 1.6) for q in avoid]+[1e9]); b=geom.boundary.distance(p)*bw
            sc=min(d,b)
            if sc>bs: bs=sc; best=p
    return best or geom.representative_point()
OFF={'Nirmal Rural W':(0,-3000),'Nirmal Rural E':(0,2500)}
def setup(figsize=(11.69,8.27)):
    fig=plt.figure(figsize=figsize,dpi=200); ax=fig.add_axes([0,0,1,1]); ax.set_axis_off(); return fig,ax
def fit(ax,geom,aspect=11.69/8.27,pad=.02):
    x0,y0,x1,y1=geom.bounds; w=x1-x0; h=y1-y0; cx=(x0+x1)/2; cy=(y0+y1)/2
    if w/h<aspect: w=h*aspect
    else: h=w/aspect
    w*=1+pad*2; h*=1+pad*2; ax.set_xlim(cx-w/2,cx+w/2); ax.set_ylim(cy-h/2,cy+h/2)
SHORT={'Nirmal':'Nirmal T','Nirmal Rural W':'NR-W','Nirmal Rural E':'NR-E'}
def mlabels(ax,within,fs,short=False):
    pts=[]
    for l in L:
        g=G[l]; p=g.representative_point()
        if not within.contains(p): continue
        pts.append(p)
        ax.text(p.x,p.y,(SHORT.get(l) if short and l in SHORT else NM.get(l,l)),fontsize=fs,ha='center',va='center',color='#0a2a66',weight='bold' if l=='Nirmal' else 'normal',path_effects=halo,zorder=8,linespacing=.9)
    return pts
def pcmap(P,S,fn):
    R=resl(P,S); fig,ax=setup()
    allg=unary_union([s['geom'] for s in S])
    for k,s in enumerate(S): gpd.GeoSeries([s['geom']]).plot(ax=ax,color=ACOL[k],edgecolor='none')
    gpd.GeoSeries(list(G.values())).boundary.plot(ax=ax,color=MB,linewidth=.7)
    for s in S: gpd.GeoSeries([s['geom']]).boundary.plot(ax=ax,color=AB,linewidth=2.2)
    A=unary_union([S[k]['geom'] for k in range(7)]); B=unary_union([S[k]['geom'] for k in range(7,14)])
    gpd.GeoSeries([A.boundary.intersection(B.buffer(60))]).plot(ax=ax,color=PCB,linewidth=5)
    draw_hatch(ax,5.5)
    pts=mlabels(ax,allg,6.3,True)
    for k,s in enumerate(S):
        p=bestpt(s['geom'],pts)
        t=f"{k+1}"+(f" {R[k]}" if k in R else '')
        ax.text(p.x,p.y,t,fontsize=12,weight='bold',ha='center',va='center',color='#7a0000',zorder=10,bbox=dict(boxstyle='round,pad=.25',fc='white',ec='#7a0000',lw=1.2))
    x0,y0,x1,y1=allg.bounds
    ax.text(x0+(x1-x0)*.24,y1-(y1-y0)*.05,'PARLIAMENT 1\nAdilabad–Nirmal side\n(seats 1–7)',fontsize=12,weight='bold',color='#8a6d00',ha='center',path_effects=halo)
    ax.text(x1-(x1-x0)*.13,y1-(y1-y0)*.07,'PARLIAMENT 2\nAsifabad–Mancherial side\n(seats 8–14)',fontsize=12,weight='bold',color='#1d6b2a',ha='center',path_effects=halo)
    from matplotlib.lines import Line2D
    h=[Line2D([0],[0],color=PCB,lw=5,label='Parliament boundary'),Line2D([0],[0],color=AB,lw=2.2,label='Assembly boundary'),Line2D([0],[0],color=MB,lw=1,label='Mandal boundary')]
    ax.legend(handles=h,loc='lower left',fontsize=9,framealpha=.95)
    xa,xb=ax.get_xlim() if False else (0,0)
    fit(ax,allg,pad=.01); X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim(); ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.015,P['code'],fontsize=16,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=4),zorder=20); fig.savefig(fn,pil_kwargs={'quality':88}); plt.close()
def acmap(P,S,fn):
    R=resl(P,S); fig,ax=setup()
    focus=unary_union([S[k]['geom'] for k in (0,5,6)])
    view=focus.buffer(4000)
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
        t=f"{k+1}. {nm}"+(f" ({R[k]})" if k in R else '')
        ax.text(p.x,p.y,t,fontsize=14 if k==0 else 12,weight='bold',ha='center',va='center',color='#7a0000' if k==0 else '#222',zorder=10,bbox=dict(boxstyle='round,pad=.3',fc='white',ec='#c00000' if k==0 else '#444',lw=1.5))
    from matplotlib.lines import Line2D
    h=[Line2D([0],[0],color='#c00000',lw=4.5,label='AMR seat boundary'),Line2D([0],[0],color=AB,lw=3,label='Assembly boundary'),Line2D([0],[0],color=MB,lw=1.2,label='Mandal boundary')]
    ax.legend(handles=h,loc='lower right',fontsize=10,framealpha=.95)
    ax.text(xb-(xb-xa)*.01,yb-(yb-ya)*.015,P['code'],fontsize=16,weight='bold',va='top',ha='right',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=4),zorder=20)
    fig.savefig(fn,pil_kwargs={'quality':88}); plt.close()
if __name__=='__main__':
    for P in PLANS:
        S=seats(P); pcmap(P,S,f"img/pc{P['id']}.jpg"); acmap(P,S,f"img/ac{P['id']}.jpg")
