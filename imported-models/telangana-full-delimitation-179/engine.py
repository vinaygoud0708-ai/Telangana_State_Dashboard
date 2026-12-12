import geopandas as gpd, numpy as np, json, random, networkx as nx, itertools, pickle, sys
from collections import defaultdict
U=gpd.read_file('/mnt/project-files/telangana-179-erstwhile/units.gpkg')
E=json.load(open('/mnt/project-files/telangana-179-erstwhile/adj.json'))
EPS=float(__import__("os").environ.get("EPS","0.06"))
POP=U['pop'].values; ND=U.nd.values; CM=U.cm.values; KIND=U.kind.values
G=nx.Graph(); G.add_nodes_from(range(len(U)))
for a,b,l in E: G.add_edge(a,b,L=l/1000)
S=json.load(open('/tmp/pc/draft179.json')); SEATS=S['seats']; PCS=S['out']
def bisect(H,nodes,k,avg,rng,eps=EPS,tries=60):
    k1=k//2
    for _ in range(tries):
        Hs=H.subgraph(nodes)
        for x,y,d in Hs.edges(data=True): d['w']=rng.random()
        T=nx.minimum_spanning_tree(Hs,weight='w')
        # subtree pops
        root=nodes[0]; par={root:None}; order=[root]; 
        for u in order:
            for v in T[u]:
                if v not in par: par[v]=u; order.append(v)
        sub={u:POP[u] for u in order}
        for u in reversed(order):
            if par[u] is not None: sub[par[u]]+=sub[u]
        tot=sub[root]; cands=[]
        for u in order[1:]:
            for kk in {k1,k-k1}:
                if abs(sub[u]-kk*avg)<=eps*avg*max(1,kk**0.5) and abs((tot-sub[u])-(k-kk)*avg)<=eps*avg*max(1,(k-kk)**0.5):
                    cands.append((u,kk))
        if cands:
            u,kk=rng.choice(cands)
            # collect subtree of u
            A=set(); st=[u]
            while st:
                x=st.pop(); A.add(x); st.extend(v for v in T[x] if par.get(v)==x)
            return [(sorted(A),kk),(sorted(set(nodes)-A),k-kk)]
    return None
def partition(H,nodes,k,avg,rng):
    if k==1: return [nodes]
    r=bisect(H,nodes,k,avg,rng)
    if r is None: return None
    out=[]
    for ns,kk in r:
        p=partition(H,ns,kk,avg,rng)
        if p is None: return None
        out+=p
    return out
def score(P,avg,H):
    dev=max(abs(POP[p].sum()/avg-1) for p in P)
    lab={u:i for i,p in enumerate(P) for u in p}
    cut=sum(d['L'] for x,y,d in H.edges(data=True) if lab[x]!=lab[y])
    sp=defaultdict(set)
    for u,i in lab.items():
        if KIND[u]!='ward': sp[CM[u]].add(i)
    msplit=sum(len(v)-1 for v in sp.values())
    return dev,cut,msplit
def sample(d,n=3000,seed=1):
    rng=random.Random(seed); nodes=[i for i in range(len(U)) if ND[i]==d]; k=SEATS[d]
    H=G.subgraph(nodes); assert nx.is_connected(H),d
    avg=POP[nodes].sum()/k; res={}
    for t in range(n):
        P=partition(H,nodes,k,avg,rng)
        if P is None: continue
        dev,cut,ms=score(P,avg,H)
        if dev>0.10: continue
        key=tuple(sorted(tuple(p) for p in P))
        res[key]=(dev,cut,ms)
    return res,avg
if __name__=='__main__':
    d=sys.argv[1]; n=int(sys.argv[2]) if len(sys.argv)>2 else 3000
    sd=int(sys.argv[3]) if len(sys.argv)>3 else 1
    res,avg=sample(d,n,sd)
    pickle.dump(res,open(f"/tmp/fd/s_{d.replace(' ','_')}{'' if sd==1 else sd}.pkl","wb"))
    print(d,SEATS[d],len(res), min((v[1]+20*v[2] for v in res.values()),default=None))
