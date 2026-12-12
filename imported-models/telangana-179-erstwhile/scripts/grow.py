import geopandas as gpd, numpy as np, json, random, networkx as nx, pickle, sys, math
U=gpd.read_file('/tmp/w/units.gpkg'); E=json.load(open('/tmp/w/adj.json'))
SEATS={'Adilabad':14,'Hyderabad':20,'Karimnagar':19,'Khammam':13,'Mahbubnagar':21,'Medak':16,'Nalgonda':18,'Nizamabad':13,'Rangareddy':27,'Warangal':18}
POP=U['pop'].values; ND=U.nd.values; ED=U.ed.values.copy()
ED[(ED=='Rangareddy')&((ND=='Vikarabad')|U.en.isin(['Gandeed','Mohammadabad','Chevella','Shabad']).values)]='RR-Vikarabad'; ED[(ED=='Rangareddy')]='RR-rest'
SEATS.update({'RR-Vikarabad':5,'RR-rest':22})
C=np.c_[U.geometry.centroid.x,U.geometry.centroid.y]/1000
G=nx.Graph(); G.add_nodes_from(range(len(U)))
for a,b,l in E: G.add_edge(a,b,L=l/1000)
def run(e,rng,iters=40000):
    nodes=[i for i in range(len(U)) if ED[i]==e]; k=SEATS[e]; avg=POP[nodes].sum()/k
    H=G.subgraph(nodes)
    # seeds: farthest point sampling weighted
    seeds=[rng.choice(nodes)]
    while len(seeds)<k:
        d=[min(np.hypot(*(C[i]-C[s])) for s in seeds) for i in nodes]
        p=np.array(d)**2; p/=p.sum(); seeds.append(nodes[np.searchsorted(np.cumsum(p),rng.random())])
    lab={s:j for j,s in enumerate(seeds)}; pop=[POP[s] for s in seeds]
    cent=[C[s].copy() for s in seeds]
    un=set(nodes)-set(seeds)
    while un:
        order=np.argsort(pop); grown=False
        for j in order:
            fr=[v for u in [x for x,l in lab.items() if l==j] for v in H[u] if v in un]
            if fr:
                v=min(fr,key=lambda v: np.hypot(*(C[v]-cent[j]))); lab[v]=j; pop[j]+=POP[v]; un.discard(v); grown=True; break
        if not grown: return None
    pop=np.array(pop,float)
    members=[set(x for x,l in lab.items() if l==j) for j in range(k)]
    from collections import Counter
    def maj(j): return Counter(ND[list(members[j])]).most_common(1)[0][0]
    MJ=[maj(j) for j in range(k)]
    AP=[set(nx.articulation_points(H.subgraph(members[j]))) for j in range(k)]
    W=1000.0
    for outer in range(4000):
     for step in (range(4000) if outer%50==0 else range(0)):
         best=None
         for u in nodes:
             a=lab[u]
             if len(members[a])==1 or u in AP[a]: continue
             for b in set(lab[v] for v in H[u] if lab[v]!=a):
                 pa,pb=pop[a]-POP[u],pop[b]+POP[u]
                 dd=((pa/avg-1)**2+(pb/avg-1)**2)-((pop[a]/avg-1)**2+(pop[b]/avg-1)**2)
                 La=sum(H[u][v]['L'] for v in H[u] if lab[v]==a); Lb=sum(H[u][v]['L'] for v in H[u] if lab[v]==b)
                 dn=(ND[u]!=MJ[b])-(ND[u]!=MJ[a])
                 delta=W*dd+0.03*(La-Lb)+1.0*dn+rng.random()*0.05
                 if best is None or delta<best[0]: best=(delta,u,a,b,pa,pb)
         if best is None or best[0]>=0: break
         _,u,a,b,pa,pb=best
         members[a].discard(u); members[b].add(u); lab[u]=b; pop[a]=pa; pop[b]=pb
         for j in (a,b): AP[j]=set(nx.articulation_points(H.subgraph(members[j]))); MJ[j]=maj(j)
     dv=pop/avg-1
     if np.abs(dv).max()<=0.085: break
     j=int(np.argmax(np.abs(dv))) if rng.random()<0.5 else rng.randrange(k)
     nbs=list(set(lab[v] for u in members[j] for v in H[u] if lab[v]!=j))
     if not nbs: break
     b2=rng.choice(nbs); S=members[j]|members[b2]
     bestc=None
     old=dv[j]**2+dv[b2]**2
     for _ in range(8):
        Hs=H.subgraph(S)
        for x,y,dd_ in Hs.edges(data=True): dd_['w']=rng.random()
        T=nx.minimum_spanning_tree(Hs,weight='w')
        for x,y in list(T.edges()):
            T.remove_edge(x,y); A=nx.node_connected_component(T,x); T.add_edge(x,y)
            pA=POP[list(A)].sum(); pB=POP[list(S)].sum()-pA
            c=(pA/avg-1)**2+(pB/avg-1)**2
            if bestc is None or c<bestc[0]: bestc=(c,set(A))
     if bestc[0]>old+1e-9: continue
     A=bestc[1]; B=S-A
     members[j]=A; members[b2]=B
     for x in A: lab[x]=j
     for x in B: lab[x]=b2
     pop[j]=POP[list(A)].sum(); pop[b2]=POP[list(B)].sum()
     for q in (j,b2): AP[q]=set(nx.articulation_points(H.subgraph(members[q]))); MJ[q]=maj(q)
    dev=pop/avg-1
    return [sorted(int(x) for x in m) for m in members], float(np.abs(dev).max())
def score(e,P):
    nodes=[i for S in P for i in S]; k=SEATS[e]; avg=POP[nodes].sum()/k
    dev=[POP[list(S)].sum()/avg-1 for S in P]
    lab={i:j for j,S in enumerate(P) for i in S}
    cut=sum(d['L'] for a,b,d in G.edges(data=True) if a in lab and b in lab and lab[a]!=lab[b])
    cross=sum(len(set(ND[list(S)]))-1 for S in P)
    return dict(cut=cut,cross=cross,dev=float(np.sqrt(np.mean(np.square(dev)))),maxdev=float(max(abs(x) for x in dev)))
if __name__=='__main__':
    e=sys.argv[1]; n=int(sys.argv[2]); rng=random.Random(int(sys.argv[3]))
    res=[]
    for t in range(n):
        r=run(e,rng)
        if r is None: continue
        P,md=r; s=score(e,P)
        print(t,round(md,3),s,flush=True)
        if md<=0.10:
            res.append((s,P)); pickle.dump(res,open(f'/tmp/w/g_{e}_{sys.argv[3]}.pkl','wb'))
    pickle.dump(res,open(f'/tmp/w/g_{e}_{sys.argv[3]}.pkl','wb')); print('valid',len(res))
