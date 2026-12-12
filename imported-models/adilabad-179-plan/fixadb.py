import pickle, json, math, itertools, sys
from shapely.ops import unary_union
exec(open('/mnt/project-files/adilabad-computer-maps/enumerate_plans.py').read().split('res={}')[0].replace("out/","/tmp/w/out/").replace("S=35003674/182","S=35003674/179").replace("0.80*S,1.20*S","0.90*S,1.10*S"))
lab=u.label.tolist(); I={l:i for i,l in enumerate(lab)}
nodes=set(u.index[u.District=='Adilabad'])|{I[m] for m in ['Khanapur','Kaddampeddur','Dasturabad','Pembi']}
P=list(partitions(nodes,4)); P=list({frozenset(p):p for p in P}.values()); print('plans',len(P))
G=u.geometry
def onepiece(s):
    g=unary_union([G[n].buffer(30) for n in s]); return g.geom_type=='Polygon'
ok=[p for p in P if all(onepiece(s) for s in p)]; print('one-piece plans',len(ok))
pickle.dump(ok,open('adb_ok.pkl','wb'))
