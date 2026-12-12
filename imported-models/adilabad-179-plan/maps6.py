import json, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe, geopandas as gpd
from shapely.ops import unary_union
exec(open("idea2.py").read().split("for wf in (0.0")[0])
WF=19154/32034
WSC,WST=3004,1660
_TSC,_TST=SC[IDX['Nirmal Rural']],ST[IDX['Nirmal Rural']]
def seat(parts):
    p=0;sc=0;st=0;v24=[0,0];v23=[0,0,0]
    for m,f in parts:
        i=IDX[m]; pp=POP[i]*f
        if m=='Nirmal Rural':
            a=_TSC*f if f==1 else (WSC if abs(f-WF)<1e-9 else _TSC-WSC); b=_TST*f if f==1 else (WST if abs(f-WF)<1e-9 else _TST-WST)
        else: a=SC[i]*f; b=ST[i]*f
        p+=pp; sc+=a; st+=b
        for k in range(2): v24[k]+=UV[i][0][k]*pp
        for k in range(3): v23[k]+=UV[i][1][k]*pp
    return dict(pop=p,dev=(p/AVG-1)*100,sc=sc/p*100,st=st/p*100,b24=v24[0]/p,i24=v24[1]/p,b23=v23[0]/p,r23=v23[1]/p,c23=v23[2]/p)
NRi=IDX['Nirmal Rural']; parts=sorted(u.geometry[NRi].geoms,key=lambda p:-p.area); EAST,WEST=parts
base=[('Nirmal Rural',1),('Sarangapur',1),('Narsapur G',1),('Kuntala',1),('Lokeshwaram',1),('Mudhole',1)]
town=[('Nirmal',1),('Dilawarpur',1),('Soan',1),('Laxmanchanda',1),('Mamda',1)]
bh=[('Bhainsa',1),('Kubeer',1),('Tanoor',1),('Basar',1)]
def geo(ps,piece):
    return unary_union([(piece if piece is not None else u.geometry[IDX[m]]) if m=='Nirmal Rural' else u.geometry[IDX[m]] for m,f in ps])
def lab(m,f): return {'Nirmal Rural':'Nirmal Rural (full mandal)' if f==1 else 'Nirmal Rural (west piece)' if f==WF else 'Nirmal Rural (east piece)','Nirmal':'Nirmal Town'}.get(m,m)
# A seats order: AMR, Adilabad, Boath, Indervelly, Khanapur, Bhainsa, Town ; keep order from 4084 for non-Nirmal
import pickle as _pk
_rows=_pk.load(open('adb_rows.pkl','rb')); _A=_rows[7][4]
kmap={}
for x in _A:
    names=[LAB[n] for n in x['s']]
    k='Adilabad' if 'Adilabad Urban' in names else 'Khanapur' if 'Khanapur' in names else 'Boath' if 'Boath + Sonala' in names else 'Jainad-Talamadugu'
    x.update(i24=x['i24']); kmap[k]=x
SEATS=[]
def addps(name,ps,piece):
    s=seat(ps); s.update(name=name,geom=geo(ps,piece),mandals=[lab(m,f) for m,f in sorted(ps,key=lambda t:-POP[IDX[t[0]]]*t[1])],
       mdist={lab(m,f):DIST[IDX[m]] for m,f in ps}); SEATS.append(s)
def addx(name,x):
    SEATS.append(dict(name=name,geom=unary_union([u.geometry[n] for n in x['s']]),mandals=[LAB[n] for n in sorted(x['s'],key=lambda n:-POP[n])],
      mdist={LAB[n]:DIST[n] for n in x['s']},pop=x['pop'],dev=(x['pop']/AVG-1)*100,sc=x['sc'],st=x['st'],b24=x['b24'],i24=x['i24'],b23=x['b23'],r23=x['r23'],c23=x['c23']))
addps('Nirmal Rural-Sarangapur',base,None)
for k in ['Adilabad','Jainad-Talamadugu','Boath','Khanapur']: addx(k,kmap[k])
addps('Bhainsa-Kubeer',bh,None); addps('Nirmal Town',town,None)
for nm,x in zip(['Asifabad-Bellampalli','Sirpur','Jainoor-Kerameri','Kagaznagar','Chennur','Luxettipet','Mancherial'],fb['S']): addx(nm,x)
RES={4:'ST',9:'ST',2:'ST*',11:'SC',7:'SC',12:'SC*'}
for k,s in enumerate(SEATS): s['res']=RES.get(k,'')
json.dump([{k:v for k,v in s.items() if k!='geom'} for s in SEATS],open('doc6/seats.json','w'),indent=1,default=float)
for k,s in enumerate(SEATS): print(k+1,s['name'],round(s['pop']),round(s['dev'],1),round(s['sc'],1),round(s['st'],1),s['res'],'|',', '.join(s['mandals']))
COL=['#e8a33d','#9fc5e8','#b6d7a8','#c27ba0','#d5a6bd','#ffe599','#f9cb9c','#e06666','#6fa8dc','#8e7cc3','#93c47d','#cc4125','#e69138','#76a5af']
SG=[s['geom'] for s in SEATS]; halo=[pe.withStroke(linewidth=3,foreground='white')]
DB=u.dissolve(by='District').geometry
LABS=[(LAB[n],u.geometry[n]) for n in range(len(u)) if n!=NRi]+[('Nirmal Rural',WEST),('Nirmal Rural ',EAST)]
def draw(fn,idx,ml,fs,size):
    fig,ax=plt.subplots(figsize=size,dpi=160); ax.set_axis_off()
    for k in range(14): gpd.GeoSeries([SG[k]]).plot(ax=ax,color=COL[k],alpha=1 if k in idx else .25,edgecolor='none')
    gpd.GeoSeries([g for _,g in LABS]).boundary.plot(ax=ax,color='white',linewidth=.6)
    gpd.GeoSeries(list(DB)).boundary.plot(ax=ax,color='#555',linewidth=1,linestyle=(0,(4,3)))
    for k in range(14): gpd.GeoSeries([SG[k]]).boundary.plot(ax=ax,color='#111',linewidth=1.6)
    gpd.GeoSeries([unary_union(SG[:7]).boundary.intersection(unary_union(SG[7:]).buffer(50))]).plot(ax=ax,color='#c00',linewidth=4.5)
    for k in idx:
        p=SG[k].representative_point(); t=f'{k+1}'+(f' ({RES[k]})' if k in RES else '')
        if not ml: t+='\n'+SEATS[k]['name']
        ax.text(p.x,p.y,t,fontsize=fs+3 if ml else fs,ha='center',va='center',weight='bold',path_effects=halo,zorder=9)
    if ml:
        g=unary_union([SG[k] for k in idx]).buffer(10)
        for nm,gg in LABS:
            if not g.contains(gg.representative_point()): continue
            p=gg.representative_point(); ax.text(p.x,p.y-4500,{'Nirmal':'Nirmal Town','Bhoraj + Jainad + Sathnala':'Jainad'}.get(nm,nm),fontsize=fs-1.5,ha='center',va='center',color='#222',style='italic',path_effects=halo,zorder=8)
    g=unary_union([SG[k] for k in idx]); x0,y0,x1,y1=g.bounds; px=(x1-x0)*.03; ax.set_xlim(x0-px,x1+px); ax.set_ylim(y0-px,y1+px)
    plt.tight_layout(); fig.savefig('doc6/'+fn,bbox_inches='tight',pil_kwargs={'quality':85}); plt.close()
draw('all.jpg',range(14),False,8.5,(10,8)); draw('west.jpg',range(7),True,9,(10,8.5)); draw('nirmal.jpg',[0,5,6],True,11,(10,8.5))
