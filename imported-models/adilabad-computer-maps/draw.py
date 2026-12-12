import geopandas as gpd, pickle, json, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from shapely.ops import unary_union
u=gpd.read_file('out/units.gpkg'); df=pickle.load(open('out/metrics2.pkl','rb'))
dall=gpd.read_file('data/D.shp')
NAME={'Adilabad Urban':'Adilabad','Boath + Sonala':'Boath','Utnur':'Utnoor','Bhoraj + Jainad + Sathnala':'Jainad','Adilabad Rural':'Jainad',
 'Kagaznagar':'Kagaznagar','Asifabad':'Asifabad','Sirpur T':'Sirpur','Mancherial':'Mancherial','Mandamarri':'Chennur','Chennur':'Chennur',
 'Bellampalle':'Bellampalli','Dandepalle':'Luxettipet','Luxettipet':'Luxettipet','Nirmal':'Nirmal','Bhainsa':'Bhainsa','Khanapur':'Khanapur','Kubeer':'Kubeer','Mudhole':'Mudhole'}
PRI=['Adilabad Urban','Kagaznagar','Mancherial','Nirmal','Mudhole','Bhainsa','Utnur','Boath + Sonala','Asifabad','Bellampalle','Chennur','Sirpur T','Khanapur','Mudhole','Luxettipet','Dandepalle','Kubeer','Bhoraj + Jainad + Sathnala','Adilabad Rural','Mandamarri']
def seatname(s,used):
    for p in PRI:
        if p in s['names']:
            n=NAME[p]
            if n not in used: return n
    return max(s['names'],key=len)
def annotate(r):
    used=set(); d=r.dist
    sts=sorted(r.seats,key=lambda s:-s['st']); scs=sorted(r.seats,key=lambda s:-s['sc'])
    for s in r.seats:
        s['name']=seatname(s,used); used.add(s['name']); s['res']=''
    if d in('Adilabad','Kumurambheem Asifabad'): sts[0]['res']='ST'
    if d=='Mancherial': scs[0]['res']='SC'
    return r
BJP=['#f28c28','#f6a85a','#e8731a','#fbbf84']; INC=['#5b8fd6','#86acdf','#3f74bf','#a9c3e8']
def draw(rows,fn,title,figsize=(9,8),labels=True,mlabels=True):
    fig,ax=plt.subplots(figsize=figsize,dpi=110)
    dists=set()
    for r in rows:
        dists.add(r.dist); bi=ii=0
        for k,s in enumerate(r.seats):
            g=gpd.GeoSeries([unary_union(list(u.loc[s['units']].geometry))],crs=u.crs)
            lead=s['bjp']>s['inc']
            c=BJP[bi%4] if lead else INC[ii%4]; bi+=lead; ii+=(not lead)
            g.plot(ax=ax,color=c,edgecolor='#222',linewidth=2.2)
            s['_g']=g.iloc[0]
        u.loc[[x for s in r.seats for x in s['units']]].boundary.plot(ax=ax,color='white',linewidth=0.6)
        if mlabels:
            for x in [x for s in r.seats for x in s['units']]:
                p=u.geometry[x].representative_point()
                ax.text(p.x,p.y,u.label[x].replace(' + ','+\n'),fontsize=6.3,ha='center',va='center',color='#222')
    dd=dall[dall.DISTRICT_N.isin(dists)]
    dd.boundary.plot(ax=ax,color='black',linewidth=3.5)
    if labels:
        for r in rows:
            for s in r.seats:
                gg=s['_g'].buffer(-6000)
                if gg.is_empty: gg=s['_g']
                if gg.geom_type=='MultiPolygon': gg=max(gg.geoms,key=lambda q:q.area)
                p=gg.centroid if gg.contains(gg.centroid) else gg.representative_point()
                lead=s['bjp']-s['inc']
                t=f"{s['name']}{' ('+s['res']+')' if s['res'] else ''}\n{s['pop']/1e5:.2f} lakh\n{'BJP' if lead>0 else 'INC'} +{abs(lead):.1f}"
                ax.text(p.x,p.y-(5000 if mlabels else 0),t,fontsize=8.6 if mlabels else 8,ha='center',va='center',weight='bold',
                    color='#111',path_effects=[pe.withStroke(linewidth=3,foreground='white')])
    ax.set_title(title,fontsize=13,weight='bold'); ax.set_axis_off()
    ax.text(0,-0.02,'Orange = BJP ahead, Blue = Congress ahead (2024 Lok Sabha votes). Thick black line = district border.',fontsize=8,transform=ax.transAxes)
    plt.tight_layout(); fig.savefig(fn,dpi=110,bbox_inches='tight',pil_kwargs={'quality':78}); plt.close()
best={}
for d,g in df.groupby('dist'):
    best[d]=annotate(g.iloc[0].copy())
T={'Adilabad':'Adilabad district: map most likely from the Commission','Kumurambheem Asifabad':'Asifabad district: map most likely from the Commission',
   'Mancherial':'Mancherial district: map most likely from the Commission','Nirmal':'Nirmal district: map most likely from the Commission'}
F={'Adilabad':'adilabad','Kumurambheem Asifabad':'asifabad','Mancherial':'mancherial','Nirmal':'nirmal'}
for d,r in best.items(): draw([r],f'out/{F[d]}.jpg',T[d])
draw(list(best.values()),'out/region.jpg','Erstwhile Adilabad: 15 seats (most likely map in each district)',figsize=(10,10),mlabels=False)
# Adilabad danger map: best-ranked plan with only 3 BJP leads
g=df[df.dist=='Adilabad']; bad=annotate(g[g.bjplead==3].iloc[0].copy())
draw([bad],'out/adilabad_risk.jpg','Adilabad: risky map (Narnoor, Gadiguda join Jainad side)')
out={}
for d,r in list(best.items())+[('Adilabad_risk',bad)]:
    out[d]=dict(rank=int(r.crank),move=float(r.move),pp=float(r.pp),cont=float(r.cont),bjplead=int(r.bjplead),
       seats=[{k:v for k,v in s.items() if k not in('_g','old','units')} for s in r.seats])
summ={d:dict(n=int(len(g)),leads={int(k):int(v) for k,v in g.bjplead.value_counts().items()},move5k=int((g.move<=5000).sum())) for d,g in df.groupby('dist')}
json.dump(dict(best=out,summary=summ),open('out/results.json','w'),indent=1,default=float)
