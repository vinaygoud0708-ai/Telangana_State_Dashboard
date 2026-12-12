import sys,os,io,contextlib; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    from mapsC import setup, fit, bestpt, halo, MB, AB, ACOL, SHORT
    exec(open('/tmp/w/n4s/d4.py').read().split("S=[('AMR")[0])
os.chdir('/tmp/w/n4s')
import pickle, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, geopandas as gpd
from matplotlib.lines import Line2D; from matplotlib.patches import Patch
d=pickle.load(open('d4.pkl','rb')); S=d['S']
NM=[m for m in L if DIST.get(m)=='Nirmal' and not G[m].is_empty and not m.startswith(('Mudhole (','Soan ('))]
COL=['#ffb347','#a8d5ff','#b5e7a0','#e3b5f0']
fig,ax=setup()
for k,s in enumerate(S): gpd.GeoSeries([s['geom']]).plot(ax=ax,color=COL[k],edgecolor='none')
for u in ['Kubeer (9 to Bhainsa)','Mamda (11 to Khanapur)']:
    gpd.GeoSeries([G[u]]).plot(ax=ax,facecolor='none',edgecolor='#555',hatch='///',linewidth=0)
gpd.GeoSeries([G[m] for m in NM]).boundary.plot(ax=ax,color=MB,linewidth=.8)
for u in ['Kubeer (9 to Bhainsa)','Mamda (11 to Khanapur)']: gpd.GeoSeries([G[u]]).boundary.plot(ax=ax,color=MB,linewidth=.8,linestyle='--')
for s in S: gpd.GeoSeries([s['geom'].buffer(80).buffer(-80)]).boundary.plot(ax=ax,color=AB,linewidth=2.6)
dist=unary_union([G[m].buffer(60) for m in NM]).buffer(-60)
gpd.GeoSeries([dist.buffer(-300)]).boundary.plot(ax=ax,color='#e600e6',linewidth=3.5,zorder=6)
pts=[]
for m in NM:
    p=G[m].representative_point(); pts.append(p)
    ax.text(p.x,p.y,SHORT.get(m,m),fontsize=9,ha='center',va='center',color='#0a2a66',path_effects=halo,zorder=8)
for u,t in (('Kubeer (9 to Bhainsa)','Kubeer 9 villages\n→ seat 2'),('Mamda (11 to Khanapur)','Mamda 11 villages\n→ seat 4')):
    p=G[u].representative_point(); ax.text(p.x,p.y-2500,t,fontsize=8.5,ha='center',color='#333',style='italic',path_effects=halo,zorder=8)
LAB=['1 AMR\n(General)','2 Bhainsa–Mudhole\n(General)','3 Nirmal Town\n(General)','4 Khanapur\n(SC)']
for k,s in enumerate(S):
    p=bestpt(s['geom'],pts)
    if k==0: q=G['Kuntala'].representative_point(); p=type(q)(q.x+3000,q.y+14000)
    if k==2: q=G['Mamda (rest)'].representative_point(); p=type(q)(q.x-2000,q.y+3000)
    if k==1: q=G['Mudhole'].representative_point(); p=type(q)(q.x,q.y+8000)
    ax.text(p.x,p.y,LAB[k],fontsize=13,weight='bold',ha='center',va='center',color='#7a0000',zorder=10,bbox=dict(boxstyle='round,pad=.3',fc='#fff3c4' if k==0 else 'white',ec='#c00000' if k in (0,3) else '#7a0000',lw=2))
h=[Line2D([0],[0],color=AB,lw=2.6,label='Assembly boundary'),Line2D([0],[0],color='#e600e6',lw=3.5,label='Nirmal district boundary'),Line2D([0],[0],color=MB,lw=1,label='Mandal boundary'),Line2D([0],[0],color=MB,lw=1,ls='--',label='Approx. village split line'),Patch(facecolor='white',edgecolor='#555',hatch='///',label='Villages moved to next seat')]
ax.legend(handles=h,loc='upper right',fontsize=10,framealpha=.95)
fit(ax,dist,pad=.02); X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim()
ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.015,'D33-04',fontsize=20,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=4),zorder=20)
ax.text(X0+(X1-X0)*.01,Y0+(Y1-Y0)*.02,'Nirmal district: 4 seats (179 basis, 33 districts). Village split lines are approximate.',fontsize=10,color='#333',path_effects=halo,zorder=20)
fig.savefig('map_D33-04.jpg',pil_kwargs={'quality':88}); plt.close()
