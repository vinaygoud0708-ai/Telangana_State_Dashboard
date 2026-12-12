import pickle, networkx as nx, random, math, sys, collections
N,g=pickle.load(open('/tmp/rc/graph.pkl','rb'))
ST=35003674/179; LO=ST*0.9; HI=ST*1.1
TGT={'TWN':float(sys.argv[2]),'KHN':float(sys.argv[2]),'AMR':LO+float(sys.argv[3]),'BHA':LO+float(sys.argv[3])}
MINM=float(sys.argv[4]) if len(sys.argv)>4 else 1.0
S=['AMR','BHA','TWN','KHN']
def score(A,detail=False):
    pop=collections.Counter(); sc=collections.Counter()
    for n,s in A.items(): pop[s]+=N[n]['pop']; sc[s]+=N[n]['sc']
    pen=0
    for s in S:
        p=pop[s]
        if p<TGT[s]: pen+=(TGT[s]-p)/50
        if p>HI: pen+=(p-HI)/50
    pc={s:sc[s]/pop[s]*100 for s in S}
    mg=pc['KHN']-max(pc[s] for s in S if s!='KHN')
    pen+=max(0,MINM-mg)*300
    moved=sum(1 for n,s in A.items() if s!=N[n]['seat0'])
    split=len({(N[n]['mandal'],s) for n,s in A.items()})-len({N[n]['mandal'] for n in A})
    # mandal moved whole counts as 0 split
    obj=pen+moved*1.0+split*8
    if detail: return obj,dict(pop=dict(pop),pc={s:round(v,2) for s,v in pc.items()},mg=round(mg,2),moved=moved,split=split,pen=round(pen,1))
    return obj
def conn(A,s,without):
    ns=[n for n,x in A.items() if x==s and n!=without]
    return nx.is_connected(g.subgraph(ns))
random.seed(int(sys.argv[1]))
A={n:N[n]['seat0'] for n in N}; cur=score(A); best=(cur,dict(A))
T0=30; steps=60000
for it in range(steps):
    T=T0*(1-it/steps)+0.05
    n=random.choice(list(N))
    if N[n]['pinned']: continue
    s=A[n]; nb={A[m] for m in g[n]}-{s}
    if not nb: continue
    t=random.choice(list(nb))
    if not conn(A,s,n): continue
    A[n]=t; new=score(A)
    if new<=cur or random.random()<math.exp((cur-new)/T): cur=new
    else: A[n]=s
    if cur<best[0]: best=(cur,dict(A))
o,d=score(best[1],True); print(sys.argv[1:],round(o,1),d)
pickle.dump(best[1],open(f'/tmp/rc/sa_{sys.argv[1]}_{sys.argv[2]}_{sys.argv[3]}.pkl','wb'))
