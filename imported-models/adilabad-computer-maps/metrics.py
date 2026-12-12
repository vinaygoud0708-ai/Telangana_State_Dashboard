import geopandas as gpd, pickle, json, math, pandas as pd, ast
from shapely.ops import unary_union
u=gpd.read_file('out/units.gpkg'); plans=pickle.load(open('out/plans.pkl','rb'))
u['old']=u['old'].apply(ast.literal_eval)
S=35003674/182
V={r.segment:(r.bjp24,r.inc24) for r in pd.read_csv('/mnt/project-files/adilabad-pc/ls2024_segments.csv').itertuples()}
K={'Adilabad':4,'Kumurambheem Asifabad':3,'Mancherial':4,'Nirmal':4}
rows=[]
for d,P in plans.items():
    ideal=u[u.District==d]['pop'].sum()/K[d]
    for pid,p in enumerate(P):
        seats=[]
        for s in p:
            s=sorted(s); sub=u.loc[s]
            g=unary_union(list(sub.geometry)); pp=4*math.pi*g.area/g.length**2
            pop=sub['pop'].sum(); old={}
            for o in sub.old:
                for k,v in o.items(): old[k]=old.get(k,0)+v
            bjp=sum(V[k][0]*v for k,v in old.items())/pop; inc=sum(V[k][1]*v for k,v in old.items())/pop
            core=max(old.items(),key=lambda x:x[1])
            seats.append(dict(units=s,names=list(sub.label),pop=int(pop),sc=sub.sc.sum()/pop*100,st=sub.st.sum()/pop*100,
              pp=pp,bjp=bjp,inc=inc,core=core[0],corepop=core[1],old=old,devS=(pop/S-1)*100,devD=(pop/ideal-1)*100))
        seats.sort(key=lambda x:-x['pop'])
        rows.append(dict(dist=d,pid=pid,seats=seats,maxdevS=max(abs(x['devS']) for x in seats),
           maxdevD=max(abs(x['devD']) for x in seats),pp=sum(x['pp'] for x in seats)/len(seats),
           cont=sum(x['corepop'] for x in seats)/sum(x['pop'] for x in seats),
           bjplead=sum(x['bjp']>x['inc'] for x in seats),
           maxst=max(x['st'] for x in seats),maxsc=max(x['sc'] for x in seats)))
df=pd.DataFrame(rows)
def score(g):
    g=g.copy()
    g['inband']=(g.maxdevS<=10) if g.dist.iloc[0]!='Kumurambheem Asifabad' else (g.maxdevD<=10)
    g['r']=(g.maxdevD.rank()+g.pp.rank(ascending=False)+g.cont.rank(ascending=False))/3
    g=g.sort_values(['inband','r'],ascending=[False,True]); g['crank']=range(1,len(g)+1)
    return g
df=pd.concat([score(g) for _,g in df.groupby('dist')])
pickle.dump(df,open('out/metrics.pkl','wb'))
for d,g in df.groupby('dist'):
    print('=====',d,len(g),'in band',g.inband.sum(),'| BJP leads dist:',g.bjplead.value_counts().sort_index().to_dict(),
     '| in-band BJP leads:',g[g.inband].bjplead.value_counts().sort_index().to_dict())
    for _,r in g.head(4).iterrows():
        print(f" #{r.crank} maxdevS {r.maxdevS:.1f} devD {r.maxdevD:.1f} pp {r.pp:.2f} cont {r.cont:.2f} bjp {r.bjplead}")
        for s in r.seats: print(f"    {s['pop']:>7} {s['devS']:+5.1f}% SC{s['sc']:4.1f} ST{s['st']:4.1f} B{s['bjp']:.1f}/I{s['inc']:.1f} core={s['core']} | {', '.join(s['names'])}")
