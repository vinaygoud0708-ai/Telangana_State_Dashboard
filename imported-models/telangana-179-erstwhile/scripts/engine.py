import geopandas as gpd, numpy as np, json, random, networkx as nx, pickle, sys
U=gpd.read_file('/tmp/w/units.gpkg'); E=json.load(open('/tmp/w/adj.json'))
SEATS={'Adilabad':14,'Hyderabad':20,'Karimnagar':19,'Khammam':13,'Mahbubnagar':21,'Medak':16,'Nalgonda':18,'Nizamabad':13,'Rangareddy':27,'Warangal':18}
POP=U['pop'].values; ND=U.nd.values; ED=U.ed.values
G=nx.Graph(); G.add_nodes_from(range(len(U)))
for a,b,l in E: G.add_edge(a,b,L=l/1000)
def spanning(nodes,rng):
    H=G.subgraph(nodes)
    for a,b,d in H.edges(data=True):
        d['w']=rng.random()+(1.5 if ND[a]!=ND[b] else 0)
    return nx.minimum_spanning_tree(H,weight='w')
def bisect(nodes,k,avg,rng,tries=150):
    k1=k//2; k2=k-k1
    for _ in range(tries):
        T=spanning(nodes,rng)
        if not nx.is_connected(T): return None
        root=next(iter(nodes)); order=list(nx.dfs_preorder_nodes(T,root)); par={root:None}
        for u,v in nx.dfs_edges(T,root): par[v]=u
        sub={u:POP[u] for u in order}
        for u in reversed(order):
            if par[u] is not None: sub[par[u]]+=sub[u]
        tot=sub[root]; cands=[]
        for u in order:
            if par[u] is None: continue
            s=sub[u]
            for kk in range(1,k):
                ko=k-kk
                t1=0.095*avg if kk==1 else 0.05*avg*kk
                t2=0.095*avg if ko==1 else 0.05*avg*ko
                if abs(s-kk*avg)<=t1 and abs(tot-s-ko*avg)<=t2:
                    cands.append((u,kk))
        if cands:
            u,kk=rng.choice(cands)
            A=set(nx.dfs_preorder_nodes(T.subgraph(set(order)),u) ) if False else None
            T2=T.copy(); T2.remove_edge(u,par[u]); A=nx.node_connected_component(T2,u); B=set(nodes)-A
            return (A,kk),(B,k-kk)
    return None
def solve(S,kk,avg,rng,R=6):
    if kk==1: return [S]
    for _ in range(R):
        r=bisect(S,kk,avg,rng,tries=40)
        if r is None: continue
        a=solve(r[0][0],r[0][1],avg,rng,R); 
        if a is None: continue
        b=solve(r[1][0],r[1][1],avg,rng,R)
        if b is None: continue
        return a+b
    return None
def plan(e,rng):
    nodes=[i for i in range(len(U)) if ED[i]==e]; k=SEATS[e]; avg=POP[nodes].sum()/k
    return solve(set(nodes),k,avg,rng)
def score(e,P):
    k=SEATS[e]; avg=POP[[i for S in P for i in S]].sum()/k
    dev=[POP[list(S)].sum()/avg-1 for S in P]
    if max(abs(x) for x in dev)>0.10: return None
    lab={i:j for j,S in enumerate(P) for i in S}
    cut=sum(d['L'] for a,b,d in G.edges(data=True) if a in lab and b in lab and lab[a]!=lab[b])
    cross=sum(len(set(ND[list(S)]))-1 for S in P)
    return dict(cut=cut,cross=cross,dev=float(np.sqrt(np.mean(np.square(dev)))))
if __name__=='__main__':
    e=sys.argv[1]; n=int(sys.argv[2]); rng=random.Random(int(sys.argv[3]) if len(sys.argv)>3 else 1)
    res=[]
    for it in range(n):
        P=plan(e,rng)
        if P is None: continue
        s=score(e,P)
        if s: res.append((s,[sorted(S) for S in P]))
    print(e,'valid',len(res))
    pickle.dump(res,open(f'/tmp/w/plans_{e}.pkl','wb'))
