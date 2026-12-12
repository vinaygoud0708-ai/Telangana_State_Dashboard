import pickle, itertools, math, sys
sys.argv=['x','1']
exec(open('search.py').read().split("# ---- spanning-tree")[0])
from shapely.ops import unary_union
A=pickle.load(open('plans_A.pkl','rb')); B=pickle.load(open('plans_B.pkl','rb'))
GEO=u.geometry.tolist()
cache={}
def seat(s):
    if s in cache: return cache[s]
    p=sum(POP[n] for n in s)
    d=dict(s=s,pop=p,sc=sum(SC[n] for n in s)/p*100,st=sum(ST[n] for n in s)/p*100,
      b24=sum(UV[n][0][0]*POP[n] for n in s)/p,i24=sum(UV[n][0][1]*POP[n] for n in s)/p,
      b23=sum(UV[n][1][0]*POP[n] for n in s)/p,r23=sum(UV[n][1][1]*POP[n] for n in s)/p,c23=sum(UV[n][1][2]*POP[n] for n in s)/p,
      nd=len(set(DIST[n] for n in s)))
    g=unary_union([GEO[n] for n in s]); d['pp']=4*math.pi*g.area/g.length**2
    old={}
    for n in s:
        for k,v in u.old[n].items(): old[k]=old.get(k,0)+v
    d['core']=max(old.values()); d['coreac']=max(old,key=old.get)
    cache[s]=d; return d
def sadj(a,b): return any(G.has_edge(x,y) for x in a for y in b)
NR,MU=IDX['Nirmal Rural'],IDX['Mudhole']
def feats(plan):
    S=[seat(s) for s in plan]
    return dict(S=S,bjp24=sum(x['b24']>x['i24'] for x in S),bjp23=sum(x['b23']>max(x['r23'],x['c23']) for x in S),
      pp=sum(x['pp'] for x in S)/len(S),cross=sum(x['nd']>1 for x in S),core=sum(x['core'] for x in S)/sum(x['pop'] for x in S),
      dev=max(abs(x['pop']/AVG-1) for x in S))
FA=[feats(p) for p in A]; FB=[feats(p) for p in B]
pickle.dump((FA,FB),open('feats.pkl','wb'))
print('A amr seat ST/SC max', max(min(x['st'] for x in f['S'] if NR in x['s']) for f in FA))
