import sys,os; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
from seatsC import *
import pickle, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from matplotlib.patches import Patch
from matplotlib.lines import Line2D
os.chdir('/tmp/w/n78')
R=pickle.load(open('/tmp/w/cmp/R.pkl','rb')); CODE=sys.argv[1]; PART={'ADB179-07':'Soan (NR-W side)','ADB179-07b':'Soan (AMR S7)','ADB179-07c':'Soan'}[CODE]; SEL={'ADB179-07':SOANW,'ADB179-07b':SOANW+['Madhapur','Pakpatla','Old Pochampad'],'ADB179-07c':'ALL'}[CODE]; S=R[CODE]['S'][:3]
halo=[pe.withStroke(linewidth=3,foreground='white')]
pts,cell=pickle.load(open('soancells.pkl','rb'))
view=unary_union([G[m] for m in ['Soan','Nirmal Rural W','Nirmal Rural E','Nirmal','Dilawarpur','Sarangapur','Laxmanchanda']]).buffer(1500)
f=plt.figure(figsize=(11.2,7.9),dpi=200); ax=f.add_axes([0,0,1,1]); ax.set_axis_off()
x0,y0,x1,y1=view.bounds; cx,cy=(x0+x1)/2,(y0+y1)/2; W=x1-x0; H=y1-y0
if W/H>11.2/7.9: H=W*7.9/11.2
else: W=H*11.2/7.9
ax.set_xlim(cx-W/2,cx+W/2); ax.set_ylim(cy-H/2,cy+H/2); ax.set_aspect('equal')
COL=['#ffb347','#a8d5ff','#b5e7a0']
for s,c in zip(S,COL): gpd.GeoSeries([s['geom']]).plot(ax=ax,color=c,edgecolor='none')
gpd.GeoSeries([G[PART]]).plot(ax=ax,facecolor='none',edgecolor='#b34700',hatch='///',linewidth=0)
for m in ['Soan','Nirmal Rural W','Nirmal Rural E','Nirmal','Dilawarpur','Sarangapur','Laxmanchanda','Mamda','Narsapur G','Lokeshwaram','Kuntala']:
    gpd.GeoSeries([G[m]]).boundary.plot(ax=ax,color='#1565c0',linewidth=1.2)
for s in S: gpd.GeoSeries([s['geom']]).boundary.plot(ax=ax,color='#111',linewidth=3)
LBL={'Nirmal Rural W':'NIRMAL RURAL\n(WEST piece)','Nirmal Rural E':'NIRMAL RURAL\n(EAST piece)','Nirmal':'NIRMAL TOWN','Dilawarpur':'DILAWARPUR','Sarangapur':'SARANGAPUR','Laxmanchanda':'LAXMANCHANDA','Mamda':'MAMDA','Narsapur G':'NARSAPUR G','Lokeshwaram':'LOKESHWARAM'}
for m,t in LBL.items():
    g=G[m].intersection(view)
    if g.is_empty: continue
    p=g.representative_point(); ax.text(p.x,p.y,t,fontsize=12,weight='bold',color='#0d2a5c',ha='center',va='center',path_effects=halo,zorder=8)
from shapely.geometry import Point
for n,p in pts.items():
    q=p if G['Soan'].buffer(200).contains(p) else cell[n].representative_point()
    w=(SEL=='ALL') or n in SEL
    ax.plot(q.x,q.y,'o',ms=8,color='#c62828' if w else '#333',zorder=9)
    OFF={'Jafrapur':(1300,-350),'Siddankunta (New)':(-600,-1300),'Kadthal':(600,0),'Shakari':(600,250),'New Velmal':(400,900),'New Bopparam':(600,-1500),'Sangampet':(-400,-1300),'Madhapur':(500,0),'Ganjal':(900,-300)}; dx,dy=OFF.get(n,(500,350)); ax.text(q.x+dx,q.y+dy,n,fontsize=11,weight='bold' if w else 'normal',color='#b71c1c' if w else '#222',path_effects=halo,zorder=10)
h=[Patch(color=COL[0],label='AMR side seat'),Patch(color=COL[2],label='Nirmal Town seat'),Patch(facecolor='white',edgecolor='#b34700',hatch='///',label='Soan villages in AMR seat'),Line2D([0],[0],color='#111',lw=3,label='Assembly boundary'),Line2D([0],[0],color='#1565c0',lw=1.2,label='Mandal boundary'),Line2D([0],[0],marker='o',color='w',markerfacecolor='#c62828',ms=9,label='Village (red = goes to AMR seat)')]
ax.legend(handles=h,loc='lower left',fontsize=10,framealpha=.95)
ax.text(cx-W/2+W*.01,cy+H/2-H*.02,CODE+': Soan villages',fontsize=17,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=4))
f.savefig('zoom_'+CODE+'.jpg',pil_kwargs={'quality':88}); print('ok')
