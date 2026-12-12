from seats import *
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from shapely.geometry import Point, box
sys.path.insert(0,'/tmp/w/all'); import maps
from maps import setup, fit, bestpt, halo, MB, AB, PCB
ACOL=['#ffb347','#a8d5ff','#b5e7a0','#e3b5f0','#ffd6e0','#fff09a','#ffcf9e','#ff9e9e','#9ec5ff','#c9b8ff','#a8e6cf','#f7a6a6','#f5c77e','#b0e0e6','#d9c2a7']
DB='#c000c0'
PCC={1:'#c99700',2:'#1f8a4c',3:'#7b3fa0'}
PCN={1:'PARLIAMENT: Asifabad (7 seats)',2:'PARLIAMENT: Nirmal–Adilabad (6 seats, AMR)',3:'to Peddapalli PC'}
SHORT={'Nirmal':'NIRMAL T','Nirmal Rural W':'NR-W','Nirmal Rural E':'NR-E','Bhoraj + Jainad + Sathnala':'Jainad','Boath + Sonala':'Boath','Kaddampeddur':'Kaddam','Chintalamanepally':'Chintala-\nmanepally'}
def pcmap(S,R,fn,code):
    fig,ax=setup(); allg=unary_union([s['geom'] for s in S])
    for k,s in enumerate(S): gpd.GeoSeries([s['geom']]).plot(ax=ax,color=ACOL[k],edgecolor='none')
    for pc in (1,2,3):
        g=unary_union([s['geom'] for s in S if s['pc']==pc]); band=g.difference(g.buffer(-1800))
        gpd.GeoSeries([band]).plot(ax=ax,color=PCC[pc],alpha=.55,edgecolor='none')
    gpd.GeoSeries(list(G.values())).boundary.plot(ax=ax,color=MB,linewidth=.6)
    dist=gpd.GeoSeries([unary_union([G[m] for m in L if DIST[m]==d]) for d in NSEAT])
    for s in S: gpd.GeoSeries([s['geom']]).boundary.plot(ax=ax,color=AB,linewidth=2.2)
    dist.boundary.plot(ax=ax,color=DB,linewidth=3.4,zorder=6)
    P={pc:unary_union([s['geom'] for s in S if s['pc']==pc]) for pc in (1,2,3)}
    for a,b in ((1,2),(2,3),(1,3)):
        x=P[a].boundary.intersection(P[b].buffer(60))
        if not x.is_empty: gpd.GeoSeries([x]).plot(ax=ax,color=PCB,linewidth=5,zorder=7)
    pts=[]
    for m in L:
        p=G[m].representative_point(); pts.append(p)
        ax.text(p.x,p.y,SHORT.get(m,m),fontsize=6,ha='center',va='center',color='#0a2a66',path_effects=halo,zorder=8,linespacing=.9)
    for k,s in enumerate(S):
        p=bestpt(s['geom'],pts)
        if k==0: q=G['Kuntala'].representative_point(); p=Point(q.x-1500,q.y+5500)
        t=f"{k+1}"+(f" {R[k]}" if k in R else '')
        ax.text(p.x,p.y,t,fontsize=12,weight='bold',ha='center',va='center',color='#7a0000',zorder=10,bbox=dict(boxstyle='round,pad=.25',fc='white',ec='#7a0000',lw=1.2))
    x0,y0,x1,y1=allg.bounds
    ax.text(x0+(x1-x0)*.74,y1-(y1-y0)*.17,PCN[1]+'\n(seats 7–13)',fontsize=11,weight='bold',color='#8a6d00',ha='center',path_effects=halo,zorder=12)
    ax.text(x0+(x1-x0)*.22,y0+(y1-y0)*.03,PCN[2]+'\n(seats 1–6)',fontsize=11,weight='bold',color='#1d6b2a',ha='center',path_effects=halo,zorder=12)
    c=P[3].centroid; ax.text(c.x-26000,c.y-24000,'Seats 14, 15\n'+PCN[3],fontsize=10,weight='bold',color='#5a2a80',ha='center',path_effects=halo,zorder=12)
    from matplotlib.lines import Line2D
    from matplotlib.patches import Patch
    h=[Line2D([0],[0],color=PCB,lw=5,label='Parliament boundary'),Line2D([0],[0],color=AB,lw=2.2,label='Assembly boundary'),Line2D([0],[0],color=DB,lw=3.4,label='District boundary'),Line2D([0],[0],color=MB,lw=1,label='Mandal boundary')]+[Patch(color=PCC[i],alpha=.6,label=['','Asifabad PC band','Nirmal–Adilabad PC band (AMR)','Peddapalli PC band'][i]) for i in (1,2,3)]
    ax.legend(handles=h,loc='upper right',fontsize=8.5,framealpha=.95)
    fit(ax,allg,pad=.01); X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim()
    ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.015,code,fontsize=16,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=4),zorder=20)
    fig.savefig(fn,pil_kwargs={'quality':88}); plt.close()
def acmap(S,R,fn,code):
    fig,ax=setup(); ks=[k for k,s in enumerate(S) if s['dist']=='Nirmal']
    view=unary_union([S[k]['geom'] for k in ks]).buffer(3000)
    for k,s in enumerate(S): gpd.GeoSeries([s['geom']]).plot(ax=ax,color=ACOL[k],edgecolor='none')
    gpd.GeoSeries([S[0]['geom']]).plot(ax=ax,color='#ff9f1c',edgecolor='none')
    gpd.GeoSeries(list(G.values())).boundary.plot(ax=ax,color=MB,linewidth=1.1)
    for s in S: gpd.GeoSeries([s['geom']]).boundary.plot(ax=ax,color=AB,linewidth=3)
    gpd.GeoSeries([unary_union([G[m] for m in L if DIST[m]==d]) for d in NSEAT]).boundary.plot(ax=ax,color=DB,linewidth=4,zorder=6)
    gpd.GeoSeries([S[0]['geom']]).boundary.plot(ax=ax,color='#c00000',linewidth=4.5,zorder=7)
    fit(ax,view,pad=0); xa,xb=ax.get_xlim(); ya,yb=ax.get_ylim(); vb=box(xa,ya,xb,yb); pts=[]
    for m in L:
        g=G[m].intersection(vb)
        if g.is_empty or g.area<G[m].area*.35: continue
        p=g.representative_point(); pts.append(p)
        ax.text(p.x,p.y,{'Nirmal Rural W':'NR (W piece)','Nirmal Rural E':'NR (E piece)','Nirmal':'NIRMAL TOWN'}.get(m,SHORT.get(m,m)),fontsize=11,ha='center',va='center',color='#0a2a66',path_effects=halo,zorder=8)
    for k in ks:
        g=S[k]['geom'].intersection(vb); p=bestpt(g,pts,step=1200,bw=1.3)
        if k==0: q=G['Kubeer'].representative_point(); p=Point(q.x-2000,S[0]['geom'].bounds[3]+3500)
        if k==1: q=G['Bhainsa'].representative_point(); p=Point(q.x,q.y-7000)
        t=f"{k+1}. {S[k]['name']}"+(f" ({R[k]})" if k in R else '')
        ax.text(p.x,p.y,t,fontsize=13 if k==0 else 12,weight='bold',ha='center',va='center',color='#7a0000' if k==0 else '#222',zorder=10,bbox=dict(boxstyle='round,pad=.3',fc='white',ec='#c00000' if k==0 else '#444',lw=1.5))
    from matplotlib.lines import Line2D
    ax.legend(handles=[Line2D([0],[0],color='#c00000',lw=4.5,label='AMR seat boundary'),Line2D([0],[0],color=AB,lw=3,label='Assembly boundary'),Line2D([0],[0],color=DB,lw=4,label='District boundary'),Line2D([0],[0],color=MB,lw=1.2,label='Mandal boundary')],loc='lower right',fontsize=10,framealpha=.95)
    ax.text(xa+(xb-xa)*.01,yb-(yb-ya)*.015,code,fontsize=16,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=4),zorder=20)
    fig.savefig(fn,pil_kwargs={'quality':88}); plt.close()
if __name__=='__main__':
    S=seatsD(); R=reserve(S); pcmap(S,R,'pc.jpg','D33-02'); acmap(S,R,'ac.jpg','D33-02'); print('ok')
