import sys,os,io,contextlib; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    import seatsC
    from seatsC import *
    from mapsC import setup, fit, bestpt, halo, MB, AB, SHORT
os.chdir('/tmp/w/n5')
import pickle
from shapely.ops import unary_union
bp,bc,BV=pickle.load(open('bhcells.pkl','rb')); tp,tc,TV=pickle.load(open('tancells.pkl','rb'))
A=pickle.load(open('A_26000.pkl','rb'))
BA=[k for s,k in A if s=='B']; TA=[k for s,k in A if s=='T']
def add(name,parent,V,vs,cells):
    p=sum(V[v][0] for v in vs); s=sum(V[v][1] for v in vs); t=sum(V[v][2] for v in vs)
    POP[name]=p; SC[name]=s; ST[name]=t; MUS[name]=MUS[parent]*p/POP[parent]; DIST[name]='Nirmal'
    g=unary_union([cells[v] for v in vs]).intersection(G[parent]).buffer(0); G[name]=g
    r=parent+' (rest)'; POP[r]=POP[parent]-p; SC[r]=SC[parent]-s; ST[r]=ST[parent]-t; MUS[r]=MUS[parent]-MUS[name]; DIST[r]='Nirmal'; G[r]=G[parent].difference(g).buffer(0)
add('Bhainsa (north)','Bhainsa',BV,BA,bc); add('Tanoor (north)','Tanoor',TV,TA,tc)
_b=seatsC.base
seatsC.base=lambda m: m.split(' (')[0] if m.startswith(('Bhainsa (','Tanoor (')) else _b(m)
S=[('AMR',['Dilawarpur','Sarangapur','Narsapur G','Kuntala','Kubeer','Bhainsa (north)','Tanoor (north)']),
('Mudhole SC',['Bhainsa (rest)','Tanoor (rest)','Mudhole','Basar','Lokeshwaram']),
('Nirmal Town',['Nirmal','Nirmal Rural W','Soan','Laxmanchanda']),
('Khanapur',['Khanapur','Kaddampeddur','Dasturabad','Pembi','Mamda','Nirmal Rural E'])]
AV=709418/4; out=[]
for n,ms in S:
    p=sum(POP[m] for m in ms); s=dict(name=n,mandals=ms,pop=p,sc=sum(SC[m] for m in ms),st=sum(ST[m] for m in ms),mus=sum(MUS[m] for m in ms),v=seatsC.votes(ms),geom=unary_union([G[m].buffer(40) for m in ms]).buffer(-40))
    out.append(s); g=s['geom'].buffer(80).buffer(-80)
    print(n,p,f"{(p/AV-1)*100:+.1f}",round(s['sc']/p*100,2),round(s['st']/p*100,1),round(s['mus']/p*100,1),[round(x,1) for x in s['v']],[round(x.area/1e6) for x in getattr(g,'geoms',[g])])
pickle.dump(dict(S=out,AV=AV,BA=BA,TA=TA,BV=BV,TV=TV),open('d5.pkl','wb'))
# map
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, geopandas as gpd
from matplotlib.lines import Line2D; from matplotlib.patches import Patch
NM=[m for m in L if DIST.get(m)=='Nirmal' and not G[m].is_empty and not m.startswith(('Mudhole (','Soan (','Bhainsa (','Tanoor ('))]
COL=['#ffb347','#a8d5ff','#b5e7a0','#e3b5f0']
fig,ax=setup()
for k,s in enumerate(out): gpd.GeoSeries([s['geom']]).plot(ax=ax,color=COL[k],edgecolor='none')
for u in ['Bhainsa (north)','Tanoor (north)']: gpd.GeoSeries([G[u]]).plot(ax=ax,facecolor='none',edgecolor='#555',hatch='///',linewidth=0)
gpd.GeoSeries([G[m] for m in NM]).boundary.plot(ax=ax,color=MB,linewidth=.8)
for s in out: gpd.GeoSeries([s['geom'].buffer(80).buffer(-80)]).boundary.plot(ax=ax,color=AB,linewidth=2.6)
dist=unary_union([G[m].buffer(60) for m in NM]).buffer(-60)
gpd.GeoSeries([dist.buffer(-300)]).boundary.plot(ax=ax,color='#e600e6',linewidth=3.5,zorder=6)
pts=[]
for m in NM:
    p=G[m].representative_point(); pts.append(p)
    ax.text(p.x,p.y,SHORT.get(m,m),fontsize=9,ha='center',va='center',color='#0a2a66',path_effects=halo,zorder=8)
q=bp['Bhainsa (M)']; ax.plot(q.x,q.y,'o',ms=7,color='#7a0000',zorder=9); ax.text(q.x,q.y-2200,'Bhainsa town',fontsize=8.5,ha='center',color='#7a0000',path_effects=halo,zorder=9)
for u,t in (('Bhainsa (north)','Bhainsa north\n17 villages → AMR'),('Tanoor (north)','Tanoor north\n6 villages → AMR')):
    p=G[u].representative_point(); ax.text(p.x,p.y+1500,t,fontsize=8.5,ha='center',color='#333',style='italic',path_effects=halo,zorder=8)
LAB=['1 AMR\n(General)','2 Mudhole–Bhainsa\n(SC)','3 Nirmal Town\n(General)','4 Khanapur\n(General)']
POS=[('Kuntala',3000,14000),('Mudhole',0,-9000),('Soan',0,-12000),('Kaddampeddur',0,9000)]
for k,s in enumerate(out):
    m,dx,dy=POS[k]; q=G[m].representative_point()
    ax.text(q.x+dx,q.y+dy,LAB[k],fontsize=13,weight='bold',ha='center',va='center',color='#7a0000',zorder=10,bbox=dict(boxstyle='round,pad=.3',fc='#fff3c4' if k==0 else 'white',ec='#c00000' if k in (0,1) else '#7a0000',lw=2))
h=[Line2D([0],[0],color=AB,lw=2.6,label='Assembly boundary'),Line2D([0],[0],color='#e600e6',lw=3.5,label='Nirmal district boundary'),Line2D([0],[0],color=MB,lw=1,label='Mandal boundary'),Patch(facecolor='white',edgecolor='#555',hatch='///',label='Villages moved to AMR seat (approx.)')]
ax.legend(handles=h,loc='upper right',fontsize=10,framealpha=.95)
fit(ax,dist,pad=.04); X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim()
ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.015,'D33-05',fontsize=20,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=4),zorder=20)
ax.text(X0+(X1-X0)*.01,Y0+(Y1-Y0)*.02,'Nirmal district: 4 seats, horizontal (north / south) split in the west. Village split lines are approximate.',fontsize=10,color='#333',path_effects=halo,zorder=20)
fig.savefig('map_D33-05.jpg',pil_kwargs={'quality':88}); plt.close()
