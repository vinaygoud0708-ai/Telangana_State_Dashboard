import sys,os; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
from mapsC import *
os.chdir('/tmp/w/fin')
P=[('Bhainsa',['Bhainsa','Kubeer','Tanoor','Mudhole (rest)']),
('AMR side',['Kuntala','Sarangapur','Narsapur G','Dilawarpur','Lokeshwaram','Basar','Soan','Mudhole (Ashta)']),
('Town',['Nirmal','Nirmal Rural E','Nirmal Rural W','Laxmanchanda','Mamda']),
('Khanapur',['Utnur','Pembi','Kaddampeddur','Khanapur','Dasturabad','Sirikonda']),
('Boath',['Talamadugu','Gudihathnur','Bazarhathnoor','Boath + Sonala','Ichoda','Neradigonda']),
('Adilabad',['Bheempoor','Tamsi','Adilabad Urban','Mavala']),
('Jainad',['Bhoraj + Jainad + Sathnala','Bela','Adilabad Rural','Gadiguda','Narnoor','Inderavelly']),
('Asifabad',['Jainoor','Sirpur U','Kerameri','Wankidi','Asifabad','Rebbena']),
('Luxettipet',['Lingapur','Tiryani','Jannaram','Kasipet','Dandepalle','Luxettipet']),
('Kagaznagar',['Kouthala','Sirpur T','Chintalamanepally','Kagaznagar']),
('Bellampalli',['Bejjur','Penchikalpet','Dahegaon','Bheemini','Kannepalli','Tandur','Bellampalle']),
('Chennur',['Vemanpalle','Nennel','Kotapalle','Mandamarri','Bheemaram','Chennur','Jaipur']),
('Mancherial',['Hajipur','Mancherial','Naspur'])]
MARK={3:'ST',6:'ST',9:'SC',10:'SC',11:'SC'}
DEV={4:'+10.4%',8:'+13.2%',10:'+12.2%',11:'+42.9%'}
geo=[unary_union([G[m].buffer(40) for m in ms]).buffer(-40) for _,ms in P]
fig,ax=setup(); allg=unary_union(geo)
for k,g in enumerate(geo): gpd.GeoSeries([g]).plot(ax=ax,color=ACOL[k],edgecolor='none')
for k in DEV: gpd.GeoSeries([geo[k]]).plot(ax=ax,facecolor='none',edgecolor='#d00000',hatch='////',linewidth=0,alpha=.5)
gpd.GeoSeries([G[m] for m in L if not G[m].is_empty]).boundary.plot(ax=ax,color=MB,linewidth=.6)
for g in geo: gpd.GeoSeries([g]).boundary.plot(ax=ax,color=AB,linewidth=2.2)
for d,c in DCOL.items():
    g=unary_union([G[m].buffer(60) for m in L if DIST.get(m)==d and not G[m].is_empty]).buffer(-60)
    gpd.GeoSeries([g.buffer(-450)]).boundary.plot(ax=ax,color=c,linewidth=3,zorder=6)
pts=[]
for m in L:
    if G[m].is_empty or m.startswith('Mudhole (A'): continue
    p=G[m].representative_point(); pts.append(p)
    ax.text(p.x,p.y,SHORT.get(m,m),fontsize=6,ha='center',va='center',color='#0a2a66',path_effects=halo,zorder=8,linespacing=.9)
for k,g in enumerate(geo):
    p=bestpt(g,pts); t=f"{k+1}"+(f" {MARK[k]}" if k in MARK else '')+(f"\n{DEV[k]}" if k in DEV else '')
    if k==1: t='2 AMR side'
    ax.text(p.x,p.y,t,fontsize=12,weight='bold',ha='center',va='center',color='#c00000' if k in DEV else '#7a0000',zorder=10,bbox=dict(boxstyle='round,pad=.25',fc='#fff3c4' if k==1 else 'white',ec='#c00000',lw=2 if k in (1,) or k in DEV else 1.2))
# Mavala enclave
mv=G['Mavala']; parts=sorted(mv.geoms,key=lambda x:x.area) if mv.geom_type=='MultiPolygon' else [mv]
if len(parts)>1:
    q=parts[0].centroid; gpd.GeoSeries([q.buffer(5000)]).boundary.plot(ax=ax,color='#c00000',linewidth=2.5,zorder=11)
    ax.annotate('Mavala piece cut off\n(seat 6 in 2 pieces)',xy=(q.x+4000,q.y),xytext=(q.x+30000,q.y+22000),fontsize=10,color='#b71c1c',weight='bold',path_effects=halo,zorder=11,arrowprops=dict(arrowstyle='->',color='#b71c1c',lw=1.6))
h=[Line2D([0],[0],color=AB,lw=2.2,label='Assembly boundary')]+[Line2D([0],[0],color=c,lw=3,label=DNAME[d]+' boundary') for d,c in DCOL.items()]+[Line2D([0],[0],color=MB,lw=1,label='Mandal boundary'),Patch(facecolor='white',edgecolor='#d00000',hatch='////',label='Outside ±10% band')]
ax.legend(handles=h,loc='upper right',fontsize=8.5,framealpha=.95)
fit(ax,allg,pad=.01); X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim()
ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.015,'ADB13-01',fontsize=18,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=4),zorder=20)
ax.text(X0+(X1-X0)*.01,Y0+(Y1-Y0)*.02,'SC / ST marks as given in the image (13 seats; 14 needed)',fontsize=9,color='#333',path_effects=halo,zorder=20)
fig.savefig('/tmp/w/fin/map_ADB13-01.jpg',pil_kwargs={'quality':85}); plt.close()
import pickle
rows=[]
for (n,ms),g in zip(P,geo):
    rows.append(dict(name=n,mandals=ms,pop=sum(POP[m] for m in ms),sc=sum(SC[m] for m in ms),st=sum(ST[m] for m in ms),mus=sum(MUS[m] for m in ms),dists=sorted(set(DIST[m] for m in ms)),v=votes(ms)))
pickle.dump(rows,open('/tmp/w/fin/adb13.pkl','wb'))
for r in rows: print(r['name'],r['pop'],round(r['sc']/r['pop']*100,1),round(r['st']/r['pop']*100,1),round(r['mus']/r['pop']*100,1),r['dists'])
