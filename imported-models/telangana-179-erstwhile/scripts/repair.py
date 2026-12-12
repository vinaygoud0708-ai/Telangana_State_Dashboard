import sys, pickle, random, numpy as np, networkx as nx
exec(open('/tmp/s/stage2.py').read().split("choice={e:0")[0])
S2=pickle.load(open('/tmp/w/stage2.pkl','rb')); base=S2['seats']; st=S2['st']
THR=min(base[j]['st']/base[j]['pop'] for j in st)
e=sys.argv[1]; rng=random.Random(int(sys.argv[2])); ITER=int(sys.argv[3])
avg=POP[ED==e].sum()/SEATS[e]; k=SEATS[e]
def evalp(P):
    seats=mk(e,[sorted(S) for S in P]); A=seat_adj(seats)
    js=[j for j in range(k) if seats[j]['st']/seats[j]['pop']<THR]
    js.sort(key=lambda j:-seats[j]['sc']/seats[j]['pop']); top=js[:SCQ[e]]
    v=sum((min(a,b),max(a,b)) in A for a in top for b in top if a<b)
    lab={i:j for j,S in enumerate(P) for i in S}
    cut=sum(d['L'] for a,b,d in G.edges(data=True) if a in lab and b in lab and lab[a]!=lab[b])
    cross=sum(len(set(ND[list(S)]))-1 for S in P)
    return v,cut,cross
best=None
for start in range(min(3,len(cands[e]))):
    P=[set(S) for S in cands[e][start]]
    v,cut,cross=evalp(P); cost=lambda v,cut,cross: 1000*v+cut/k+20*cross
    cur=cost(v,cut,cross)
    for it in range(ITER):
        j=rng.randrange(k); nb=list({x for u in P[j] for w in G[u] for x in range(k) if w in P[x] and x!=j})
        if not nb: continue
        b=rng.choice(nb); S=P[j]|P[b]; H=G.subgraph(S)
        for x,y,d in H.edges(data=True): d['w']=rng.random()
        T=nx.minimum_spanning_tree(H,weight='w'); opts=[]
        for x,y in list(T.edges()):
            T.remove_edge(x,y); A_=nx.node_connected_component(T,x); T.add_edge(x,y)
            pa=POP[list(A_)].sum(); pb=POP[list(S)].sum()-pa
            if abs(pa/avg-1)<=0.095 and abs(pb/avg-1)<=0.095: opts.append(set(A_))
        if not opts: continue
        A_=rng.choice(opts); Q=list(P); Q[j]=A_; Q[b]=S-A_
        v2,c2,x2=evalp(Q); new=cost(v2,c2,x2)
        T0=max(0.5,20*(1-it/ITER))
        if new<=cur or rng.random()<math.exp(-(new-cur)/T0):
            P=Q; cur=new; v,cut,cross=v2,c2,x2
        if best is None or (cost(v,cut,cross)<best[0]): best=(cost(v,cut,cross),[sorted(int(i) for i in S) for S in P],v,cut,cross)
    print(e,'start',start,'best',best[0],best[2:],flush=True)
pickle.dump(best,open(f'/tmp/w/rep_{e}_{sys.argv[2]}.pkl','wb'))
