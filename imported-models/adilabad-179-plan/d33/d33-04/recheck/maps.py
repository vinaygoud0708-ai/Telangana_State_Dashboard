import geopandas as gpd, pickle, json, sys, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from matplotlib.lines import Line2D; from matplotlib.patches import Patch
from shapely.ops import unary_union
B='/mnt/project-files/adilabad-179-plan/d33/d33-04/'; GEO='/mnt/project-files/adilabad-geography/data/'; OUT=sys.argv[1]
u=gpd.read_file(GEO+'units.gpkg'); u=u[u.dist=='Nirmal']; G={r.name:r.geometry for r in u.itertuples()}
kp,kc,KV=pickle.load(open(B+'kubcells.pkl','rb')); mp,mc,MV=pickle.load(open(B+'mamcells.pkl','rb'))
D=json.load(open('/tmp/rc/out.json'))['out']
KUB9={'Antharni','Bakot','Chondi','Khasra','Kupti','Malegaon','Pangra','Rajura','Sowna'}
MAM11={'Ananthpet','Bandal Khanapur','Dimmadurthy','Kamal Kote','Koratikal','Kotha Lingampalle (R.C)','Kotha Timbareni (R.C)','Naldurthi','Ponkal','Potharam','Venkatapur'}
K9=unary_union([kc[v] for v in KUB9 if v in kc]).intersection(G['Kubeer']).buffer(0); KR=G['Kubeer'].difference(K9).buffer(0)
M11=unary_union([mc[v] for v in MAM11 if v in mc]).intersection(G['Mamda']).buffer(0); MR=G['Mamda'].difference(M11).buffer(0)
P={'Kubeer (rest)':KR,'Kubeer (9)':K9,'Mamda (11)':M11,'Mamda (rest)':MR}
for m in G:
    if m not in ('Kubeer','Mamda'): P[m]=G[m]
SEATS=[('AMR','1 AMR (Dilawarpur–Sarangapur)','General',['Dilawarpur','Sarangapur','Narsapur G','Kuntala','Lokeshwaram','Kubeer (rest)'],'#ffc56b'),
('BHA','2 Bhainsa–Mudhole','General',['Bhainsa','Tanoor','Mudhole','Basar','Kubeer (9)'],'#9fd0ff'),
('TWN','3 Nirmal Town','General',['Nirmal','Nirmal Rural','Soan','Mamda (rest)'],'#b9e6a3'),
('KHN','4 Khanapur','SC',['Khanapur','Kaddampeddur','Dasturabad','Pembi','Laxmanchanda','Mamda (11)'],'#e5b8f2')]
SG={k:unary_union([P[m].buffer(30) for m in ms]).buffer(-30) for k,_,_,ms,_ in SEATS}
DIST=unary_union([g.buffer(30) for g in G.values()]).buffer(-30)
riv=gpd.read_file(GEO+'rivers.gpkg'); rd=gpd.read_file(GEO+'mainroads.gpkg'); rd=rd[rd['class'].isin(['trunk','primary'])]; pa=gpd.read_file(GEO+'pa.gpkg')
H=[pe.withStroke(linewidth=3,foreground='white')]
def tot(k):
    d=D[k]; p=sum(x['pop'] for x in d.values()); return p,sum(x['sc'] for x in d.values())/p*100,sum(x['st'] for x in d.values())/p*100,sum(x['mus'] for x in d.values())/p*100
AV=709418/4
def base(ax,clip):
    pa.clip(clip.buffer(20000)).plot(ax=ax,color='#2e8b57',alpha=.10,zorder=1)
    riv.clip(clip.buffer(20000)).plot(ax=ax,color='#3a7bd5',linewidth=1.4,alpha=.7,zorder=3)
    rd.clip(clip.buffer(20000)).plot(ax=ax,color='#c0392b',linewidth=.9,alpha=.55,zorder=3)
def fit(ax,g,pad=.04):
    x0,y0,x1,y1=g.bounds; dx,dy=x1-x0,y1-y0; ax.set_xlim(x0-dx*pad,x1+dx*pad); ax.set_ylim(y0-dy*pad,y1+dy*pad); ax.set_aspect('equal'); ax.axis('off')
LEG=[Line2D([0],[0],color='#7a0000',lw=3,label='Assembly boundary'),Line2D([0],[0],color='#e600e6',lw=3,label='Nirmal district boundary'),
Line2D([0],[0],color='#333',lw=.9,label='Mandal boundary'),Line2D([0],[0],color='#333',lw=.9,ls='--',label='Approx. village split line'),
Patch(fc='white',ec='#555',hatch='///',label='Villages moved to next seat'),Line2D([0],[0],color='#3a7bd5',lw=1.4,label='River (Godavari etc.)'),
Line2D([0],[0],color='#c0392b',lw=.9,label='NH / State highway'),Patch(fc='#2e8b57',alpha=.2,label='Kawal tiger reserve')]
LBL={'Kubeer (rest)':'Kubeer\n(29 villages)','Kubeer (9)':'Kubeer\n9 villages','Mamda (11)':'Mamda\n11 villages','Mamda (rest)':'Mamda\n(22 villages)','Kaddampeddur':'Kaddam','Nirmal':'Nirmal\nTown','Lokeshwaram':'Lokeshwaram'}
# ---------- district map
x0,y0,x1,y1=DIST.bounds; W=x1-x0; Hh=y1-y0
fig,ax=plt.subplots(figsize=(16,16*(Hh*1.92)/(W*1.04)),dpi=130); fig.subplots_adjust(0,0,1,1)
for k,n,r,ms,c in SEATS: gpd.GeoSeries([SG[k]]).plot(ax=ax,color=c,zorder=2)
for g in (K9,M11): gpd.GeoSeries([g]).plot(ax=ax,facecolor='none',edgecolor='#555',hatch='///',linewidth=0,zorder=2.5)
base(ax,DIST)
gpd.GeoSeries(list(G.values())).boundary.plot(ax=ax,color='#333',linewidth=.9,zorder=4)
for g,mm in ((K9,'Kubeer'),(M11,'Mamda')):
    ln=g.boundary.difference(G[mm].boundary.buffer(50)); gpd.GeoSeries([ln]).plot(ax=ax,color='#333',linewidth=1.1,linestyle='--',zorder=4)
for k,*_ in SEATS: gpd.GeoSeries([SG[k]]).boundary.plot(ax=ax,color='#7a0000',linewidth=3,zorder=5)
gpd.GeoSeries([DIST.buffer(-250)]).boundary.plot(ax=ax,color='#e600e6',linewidth=3,zorder=6)
for m,g in P.items():
    q=g.representative_point(); ax.text(q.x,q.y,LBL.get(m,m),fontsize=10,ha='center',va='center',color='#0a2a66',path_effects=H,zorder=8)
# seat boxes outside the district: AMR & Town on top, Bhainsa & Khanapur at bottom
POS={'AMR':(x0+W*.30,y1+Hh*.24),'TWN':(x0+W*.62,y1+Hh*.24),'BHA':(x0+W*.12,y0-Hh*.22),'KHN':(x0+W*.80,y0-Hh*.22)}
for k,n,r,ms,c in SEATS:
    p,sc,st,mu=tot(k); q=SG[k].representative_point() if k!='AMR' else P['Kuntala'].representative_point()
    ax.annotate(f"{n}  ({r})\nPop {p:,} ({(p/AV-1)*100:+.1f}%)\nSC {sc:.2f}% · ST {st:.2f}% · Muslim {mu:.1f}%",xy=(q.x,q.y),xytext=POS[k],fontsize=11.5,weight='bold',ha='center',va='center',color='#7a0000',zorder=10,
        bbox=dict(boxstyle='round,pad=.4',fc=c,ec='#7a0000',lw=1.8),arrowprops=dict(arrowstyle='-|>',color='#7a0000',lw=1.8))
ax.legend(handles=LEG,loc='lower center',bbox_to_anchor=(.48,0.0),ncol=4,fontsize=10,framealpha=.95)
ax.set_xlim(x0-W*.02,x1+W*.02); ax.set_ylim(y0-Hh*.50,y1+Hh*.42); ax.set_aspect('equal'); ax.axis('off'); X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim()
ax.text(X0+(X1-X0)*.005,Y1-(Y1-Y0)*.01,'D33-04  Nirmal district – 4 Assembly seats',fontsize=17,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=5),zorder=20)
ax.text(X0+(X1-X0)*.005,Y0+(Y1-Y0)*.075,'Census 2011 · 179-seat basis · district average 1,77,354 (±10% = 1,59,619–1,95,090) · village split lines approximate',fontsize=9.5,color='#333',path_effects=H,zorder=20)
fig.savefig(OUT+'/map_district.jpg',pil_kwargs={'quality':88}); plt.close()
# ---------- per-seat maps
VIL={'AMR':[(kp,kc,set(kc)-KUB9,'Kubeer')],'BHA':[(kp,kc,KUB9,'Kubeer')],'TWN':[(mp,mc,set(mc)-MAM11,'Mamda')],'KHN':[(mp,mc,MAM11,'Mamda')]}
for k,n,r,ms,c in SEATS:
    g=SG[k]; bx=g.bounds; asp=(bx[3]-bx[1])*1.2/((bx[2]-bx[0])*1.2); fig,ax=plt.subplots(figsize=(13,max(7.5,min(14,13*asp+1.6))),dpi=130); fig.subplots_adjust(0,0,1,1)
    for k2,_,_,_,c2 in SEATS:
        gpd.GeoSeries([SG[k2]]).plot(ax=ax,color=c if k2==k else '#eeeeee',zorder=2)
    base(ax,g)
    gpd.GeoSeries(list(G.values())).boundary.plot(ax=ax,color='#333',linewidth=1,zorder=4)
    for pts,cells,vs,mand in VIL[k]:
        placed=[]
        for v in sorted(vs,key=lambda v:(pts[v].y if v in pts else 0)):
            if v in cells:
                cg=cells[v].intersection(G[mand]); gpd.GeoSeries([cg]).boundary.plot(ax=ax,color='#888',linewidth=.5,linestyle=':',zorder=4)
                ax.plot(pts[v].x,pts[v].y,'o',ms=3.5,color='#222',zorder=7)
                x,y=pts[v].x,pts[v].y; dy=700
                if any(abs(x-a)<3200 and abs(y+dy-b)<900 for a,b in placed): dy=-1100
                if any(abs(x-a)<3200 and abs(y+dy-b)<900 for a,b in placed): dy=1700
                placed.append((x,y+dy)); ax.text(x,y+dy,v.replace(' (R.C)',''),fontsize=8,ha='center',color='#222',path_effects=H,zorder=8)
    moved=K9 if k in('AMR','BHA') else M11
    gpd.GeoSeries([moved]).plot(ax=ax,facecolor='none',edgecolor='#555',hatch='///',linewidth=0,zorder=2.5)
    gpd.GeoSeries([DIST.buffer(-250)]).boundary.plot(ax=ax,color='#e600e6',linewidth=3,zorder=6)
    gpd.GeoSeries([g]).boundary.plot(ax=ax,color='#7a0000',linewidth=3.4,zorder=6)
    for m in ms:
        if '(' in m: continue
        q=P[m].representative_point(); ax.text(q.x,q.y-1500,LBL.get(m,m).replace('\n',' '),fontsize=12.5,weight='bold',ha='center',va='center',color='#0a2a66',path_effects=H,zorder=9)
    for k2,n2,*_ in SEATS:
        if k2!=k:
            q=SG[k2].representative_point(); ax.text(q.x,q.y,n2,fontsize=10,ha='center',color='#888',path_effects=H,zorder=8,clip_on=True)
    p,sc,st,mu=tot(k)
    ax.legend(handles=LEG,loc='lower right',fontsize=9.5,framealpha=.95)
    fit(ax,g,.10); X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim()
    ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.012,f'D33-04 · Seat {n} ({r})',fontsize=16,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=5),zorder=20)
    part=[m for m in ms if '(' in m][0]; pn={'Kubeer (rest)':'Kubeer: 29 villages','Kubeer (9)':'Kubeer: 9 villages','Mamda (rest)':'Mamda: 22 villages','Mamda (11)':'Mamda: 11 villages'}[part]
    ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.075,f"Population {p:,} ({(p/AV-1)*100:+.1f}% vs avg)\nSC {sc:.2f}%  ·  ST {st:.2f}%  ·  Muslim {mu:.1f}%\nWhole mandals: {', '.join(LBL.get(m,m).replace(chr(10),' ') for m in ms if '(' not in m)}\nPart mandal: {pn} (names on map)",fontsize=12,va='top',zorder=20,bbox=dict(fc='white',ec='#7a0000',lw=1.5,pad=5))
    fig.savefig(OUT+f'/map_{k}.jpg',pil_kwargs={'quality':88}); plt.close()
print('ok')
