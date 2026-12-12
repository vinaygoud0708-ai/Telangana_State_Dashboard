import os; os.environ['IA']='4084'; os.environ['IB']='5596'
import pickle, json, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe, geopandas as gpd
from shapely.ops import unary_union
exec("\n".join(l for l in open('pair.py').read().split("res=[]")[0].splitlines() if not l.startswith("print(")))
S=FA[1292]['S']+FB[5596]['S']
NAMES=['Nirmal Rural-Sarangapur','Adilabad','Boath','Indervelly-Narnoor','Khanapur','Bhainsa-Kubeer','Nirmal Town-Mudhole',
'Asifabad-Bellampalli','Sirpur','Jainoor-Kerameri','Kagaznagar','Chennur','Luxettipet','Mancherial']
RES={3:'ST',9:'ST',4:'ST*',11:'SC',7:'SC',12:'SC*'}
COL=['#e8a33d','#9fc5e8','#b6d7a8','#c27ba0','#d5a6bd','#ffe599','#f9cb9c','#e06666','#6fa8dc','#8e7cc3','#93c47d','#cc4125','#e69138','#76a5af']
GEO=u.geometry
halo=[pe.withStroke(linewidth=3,foreground='white')]
SG=[unary_union([GEO[n] for n in x['s']]) for x in S]
json.dump([dict(name=NAMES[k],mandals=[LAB[n] for n in sorted(x['s'],key=lambda n:-POP[n])],pop=int(x['pop']),dev=(x['pop']/AVG-1)*100,
  sc=x['sc'],st=x['st'],b24=x['b24'],i24=x['i24'],b23=x['b23'],r23=x['r23'],c23=x['c23'],res=RES.get(k,''),
  mpop={LAB[n]:POP[n] for n in x['s']},mdist={LAB[n]:DIST[n] for n in x['s']}) for k,x in enumerate(S)],open('doc2/seats.json','w'),indent=1)
DB=u.dissolve(by='District').geometry
def draw(fn,idx,mlabels,fs,size):
    fig,ax=plt.subplots(figsize=size,dpi=160); ax.set_axis_off()
    for k in range(14):
        a=1 if k in idx else .25
        gpd.GeoSeries([SG[k]]).plot(ax=ax,color=COL[k],alpha=a,edgecolor='none')
    u.boundary.plot(ax=ax,color='white',linewidth=.6)
    gpd.GeoSeries(list(DB)).boundary.plot(ax=ax,color='#555',linewidth=1,linestyle=(0,(4,3)))
    for k in range(14): gpd.GeoSeries([SG[k]]).boundary.plot(ax=ax,color='#111',linewidth=1.6)
    pcA=unary_union(SG[:7]); gpd.GeoSeries([pcA.boundary.intersection(unary_union(SG[7:]).buffer(50))]).plot(ax=ax,color='#c00',linewidth=4.5)
    for k in idx:
        p=SG[k].representative_point()
        t=f'{k+1}'+(f' ({RES[k]})' if k in RES else '')
        if not mlabels: t+='\n'+NAMES[k]
        ax.text(p.x,p.y,t,fontsize=fs+3 if mlabels else fs,ha='center',va='center',weight='bold',color='#000',path_effects=halo,zorder=9)
    if mlabels:
        for k in idx:
            for n in S[k]['s']:
                p=GEO[n].representative_point(); ax.text(p.x,p.y-4500,{'Nirmal':'Nirmal Town','Sirpur U':'Sirpur U  '}.get(LAB[n],LAB[n]).replace('Bhoraj + Jainad + Sathnala','Jainad'),fontsize=fs-1.5,ha='center',va='center',color='#222',style='italic',path_effects=halo,zorder=8)
    g=unary_union([SG[k] for k in idx]); x0,y0,x1,y1=g.bounds; px=(x1-x0)*.03; ax.set_xlim(x0-px,x1+px); ax.set_ylim(y0-px,y1+px)
    plt.tight_layout(); fig.savefig('doc2/'+fn,bbox_inches='tight',pil_kwargs={'quality':85}); plt.close()
draw('all.jpg',range(14),False,8.5,(10,8))
draw('west.jpg',range(7),True,9,(10,8.5))
draw('east.jpg',range(7,14),True,9,(10,8.5))
