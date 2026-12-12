from seatsC import *
import pickle, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from shapely.geometry import Point
sys.path.insert(0,'/tmp/w/all'); import maps
from maps import setup, fit, bestpt, halo, MB, AB, PCB
from matplotlib.lines import Line2D
from matplotlib.patches import Patch
ACOL=['#ffb347','#a8d5ff','#b5e7a0','#e3b5f0','#ffd6e0','#fff09a','#ffcf9e','#ff9e9e','#9ec5ff','#c9b8ff','#a8e6cf','#f7a6a6','#f5c77e','#b0e0e6']
PCC={1:'#c99700',2:'#1f8a4c'}
DCOL={'Adilabad':'#ff7f00','Kumurambheem Asifabad':'#00a651','Mancherial':'#8b4513','Nirmal':'#e600e6'}
DNAME={'Adilabad':'Adilabad district','Kumurambheem Asifabad':'Asifabad district','Mancherial':'Mancherial district','Nirmal':'Nirmal district'}
SHORT={'Nirmal':'NIRMAL T','Nirmal Rural W':'NR-W','Nirmal Rural E':'NR-E','Bhoraj + Jainad + Sathnala':'Jainad','Boath + Sonala':'Boath','Kaddampeddur':'Kaddam','Chintalamanepally':'Chintala-\nmanepally','Mudhole (rest)':'Mudhole'}
R=pickle.load(open('R.pkl','rb'))
def draw(code,fn,title):
    r=R[code]; S=r['S']; fig,ax=setup(); allg=unary_union([s['geom'] for s in S])
    RES={k:'ST' for k in r['st2']}; RES.update({k:'SC' for k in r['sc2']})
    for k in r['st3']: RES.setdefault(k,'ST*')
    for k in r['sc3']: RES.setdefault(k,'SC*')
    for k,s in enumerate(S): gpd.GeoSeries([s['geom']]).plot(ax=ax,color=ACOL[k],edgecolor='none')
    for pc in (1,2):
        g=unary_union([s['geom'].buffer(150) for s in S if s['pc']==pc]).buffer(-150); band=g.difference(g.buffer(-1800))
        gpd.GeoSeries([band]).plot(ax=ax,color=PCC[pc],alpha=.55,edgecolor='none')
    gpd.GeoSeries([G[m] for m in L if not G[m].is_empty]).boundary.plot(ax=ax,color=MB,linewidth=.6)
    for s in S: gpd.GeoSeries([s['geom']]).boundary.plot(ax=ax,color=AB,linewidth=2.2)
    for d,c in DCOL.items():
        g=unary_union([G[m].buffer(60) for m in L if DIST.get(m)==d and not G[m].is_empty]).buffer(-60)
        gpd.GeoSeries([g.buffer(-450)]).boundary.plot(ax=ax,color=c,linewidth=3,zorder=6)
    P={pc:unary_union([s['geom'].buffer(80) for s in S if s['pc']==pc]).buffer(-80) for pc in (1,2)}
    x=P[1].boundary.intersection(P[2].buffer(200))
    if not x.is_empty: gpd.GeoSeries([x]).plot(ax=ax,color=PCB,linewidth=5,zorder=7)
    pts=[]
    for m in L:
        if G[m].is_empty or m.startswith('Mudhole (A'): continue
        p=G[m].representative_point(); pts.append(p)
        ax.text(p.x,p.y,SHORT.get(m,m),fontsize=6,ha='center',va='center',color='#0a2a66',path_effects=halo,zorder=8,linespacing=.9)
    for k,s in enumerate(S):
        p=bestpt(s['geom'],pts); t=f"{k+1}"+(f" {RES[k]}" if k in RES else '')
        if k==0: t='1 AMR'
        ax.text(p.x,p.y,t,fontsize=12,weight='bold',ha='center',va='center',color='#7a0000',zorder=10,bbox=dict(boxstyle='round,pad=.25',fc='#fff3c4' if k==0 else 'white',ec='#c00000' if k==0 else '#7a0000',lw=2 if k==0 else 1.2))
    if code in ('ADBN-03','ADB179-05','ADB179-07','ADB179-08','ADB179-07b','ADB179-07c'):
        import pickle as _p; q=_p.load(open('/tmp/w/ppt/ashta.pkl','rb'))['A']
        gpd.GeoSeries([q.buffer(1300)]).plot(ax=ax,color='#ff6f00',alpha=.5,edgecolor='#e65100',linewidth=2,zorder=9)
        ax.plot(q.x,q.y,marker='*',ms=15,color='#e65100',mec='#111',mew=1.2,zorder=11)
        ax.annotate('ASHTA village (Mudhole) in AMR seat\nlinks Basar and Lokeshwaram',xy=(q.x,q.y-1200),xytext=(q.x+52000,q.y-11000),fontsize=11,color='#b71c1c',weight='bold',ha='center',path_effects=halo,zorder=11,arrowprops=dict(arrowstyle='->',color='#b71c1c',lw=1.8))
    h=[Line2D([0],[0],color=PCB,lw=5,label='Parliament boundary'),Line2D([0],[0],color=AB,lw=2.2,label='Assembly boundary')]+[Line2D([0],[0],color=c,lw=3,label=DNAME[d]+' boundary') for d,c in DCOL.items()]+[Line2D([0],[0],color=MB,lw=1,label='Mandal boundary'),Patch(color=PCC[1],alpha=.6,label='PC 1 (seats 1–7): GENERAL'),Patch(color=PCC[2],alpha=.6,label='PC 2 (seats 8–14): likely SC')]
    ax.legend(handles=h,loc='upper right',fontsize=8.5,framealpha=.95)
    fit(ax,allg,pad=.01); X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim()
    ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.015,code,fontsize=18,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=4),zorder=20)
    ax.text(X0+(X1-X0)*.01,Y0+(Y1-Y0)*.02,'SC / ST = reserved in both cases (2 or 3 seats);  SC* / ST* = reserved only if 3 seats',fontsize=9,color='#333',path_effects=halo,zorder=20)
    fig.savefig(fn,pil_kwargs={'quality':85}); plt.close()
if __name__=='__main__':
    for c in R: draw(c,f'map_{c}.jpg',c); print(c)
