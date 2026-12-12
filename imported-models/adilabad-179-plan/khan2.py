import geopandas as gpd, json, itertools, networkx as nx, pickle, sys, time
from shapely.ops import unary_union
exec(open('khan.py').read().split("out=[]")[0])
sys.setrecursionlimit(10000)
nbs={i:set(G[i]) for i in G}
def comps(nodes):
    return [set(c) for c in nx.connected_components(G.subgraph(nodes))]
def feasible(rem):
    for c in comps(rem):
        p=sum(POP[x] for x in c)
        if not any(kc*lo<=p<=kc*hi for kc in range(max(1,int(p//hi)),int(p//lo)+1)): return False
    return True
def connected_subsets(root,allowed,cap):
    res=[]
    def rec(cur,p,frontier,excluded):
        res.append((frozenset(cur),p))
        fr=sorted(frontier); ex=set(excluded)
        for idx,v in enumerate(fr):
            if p+POP[v]<=cap:
                nf=(set(fr[idx+1:])|{w for w in nbs[v] if w in allowed and w not in cur and w not in ex})-{v}
                nf-=ex
                rec(cur|{v},p+POP[v],nf,ex|set(fr[:idx])|{v})
            ex.add(v)
    rec({root},POP[root],{w for w in nbs[root] if w in allowed},set())
    return res
def partitions(nodes,k):
    if k==1:
        p=sum(POP[x] for x in nodes)
        if lo<=p<=hi and nx.is_connected(G.subgraph(nodes)): yield [frozenset(nodes)]
        return
    r=min(nodes)
    for s,p in connected_subsets(r,nodes,hi):
        if p<lo: continue
        rem=nodes-s
        if not feasible(rem): continue
        for rest in partitions(rem,k-1): yield [s]+rest
GEO=u.geometry
def onepiece(s): return unary_union([GEO[n].buffer(30) for n in s]).geom_type=='Polygon'
