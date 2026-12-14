import pickle, math, collections, geopandas as gpd
from shapely.ops import unary_union
X=pickle.load(open('enum.pkl','rb')); units=X['units']; EDGE=X['EDGE']; res=X['res']
g=gpd.read_file('/mnt/project-files/adilabad-geography/data/units.gpkg')
GEO={r.name:r.geometry for r in g.itertuples()}
assert all(u['n'] in GEO for u in units),[u['n'] for u in units if u['n'] not in GEO]
COST={3:0,2:.5,1:1.5,0:3}
PPc={}; MSTc={}
def pp(S):
    S=tuple(S)
    if S not in PPc:
        G=unary_union([GEO[units[x]['n']] for x in S]); PPc[S]=4*math.pi*G.area/G.length**2
    return PPc[S]
def mst(S):
    S=tuple(S)
    if S in MSTc: return MSTc[S]
    ins={S[0]}; c=0
    while len(ins)<len(S):
        best=None
        for (a,b),(l,r,bar) in EDGE.items():
            if (a in ins)!=(b in ins) and a in S and b in S:
                w=COST[r]
                if best is None or w<best: best=w
        c+=best
        ins|={y for (a,b) in EDGE for y in (a,b) if ((a in ins)!=(b in ins)) and a in S and b in S and COST[EDGE[(a,b)][1]]==best and y not in ins and True} and set([next(y for (a,b) in EDGE for y in (a,b) if ((a in ins)!=(b in ins)) and a in S and b in S and COST[EDGE[(a,b)][1]]==best and y not in ins)])
    MSTc[S]=c; return c
def keep(sol):
    tot=0
    for S in sol:
        o=collections.Counter()
        for x in S:
            u=units[x]; t=sum(u['old'].values())
            for a,b in u['old'].items(): o[a]+=u['p']*b/t
        tot+=max(o.values())
    return tot
for d,R in res.items():
    rows=[]
    for sol in R['sols']:
        P=[sum(units[x]['p'] for x in S) for S in sol]
        dev=sum(abs(p/R['avg']-1) for p in P)/len(P)*100
        rows.append(dict(dev=dev,pp=sum(pp(S) for S in sol)/len(sol),road=sum(mst(S) for S in sol),keep=keep(sol)/sum(P)*100))
    R['crit']=rows; print(d,len(rows))
pickle.dump(X,open('scored.pkl','wb'))
