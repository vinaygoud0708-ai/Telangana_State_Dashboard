import pickle, random, numpy as np, networkx as nx, json
exec(open('/tmp/s/stage2.py').read().split("choice={e:0")[0])
D=pickle.load(open('/tmp/w/stage3.pkl','rb')); seats=D['seats']
n=len(seats); own={}
for j,s in enumerate(seats):
    for u in s['units']: own.setdefault(u,set()).add(j)
SG=nx.Graph(); SG.add_nodes_from(range(n))
for a,b,d in G.edges(data=True):
    for x in own.get(a,()):
        for y in own.get(b,()):
            if x!=y: SG.add_edge(x,y); SG[x][y]['L']=SG[x][y].get('L',0)+d['L']
for x,y in D['A']:
    if not SG.has_edge(x,y): SG.add_edge(x,y,L=1.0)
GROUPS=[(['Hyderabad'],[7,7,6]),(['Khammam'],[7,6]),(['Nizamabad'],[7,6]),(['Mahbubnagar'],[7,7,7]),(['Karimnagar','Medak'],[7]*5)]
def part(nodes,sizes,rng):
    if len(sizes)==1: return [set(nodes)]
    H=SG.subgraph(nodes)
    for _ in range(12):
        for x,y,d in H.edges(data=True): d['w']=rng.random()
        T=nx.minimum_spanning_tree(H,weight='w'); opts=[]
        for x,y in list(T.edges()):
            T.remove_edge(x,y); A=nx.node_connected_component(T,x); T.add_edge(x,y)
            for i in range(1,len(sizes)):
                if len(A)==sum(sizes[:i]) or len(set(nodes)-A)==sum(sizes[:i]): opts.append((A,i))
        rng.shuffle(opts)
        for A,i in opts:
            B=set(nodes)-A
            if len(A)!=sum(sizes[:i]): A,B=B,A
            a=part(A,sizes[:i],rng); 
            if a is None: continue
            b=part(B,sizes[i:],rng)
            if b is None: continue
            return a+b
    return None
def pstats(P):
    p=sum(seats[j]['pop'] for j in P); return p, sum(seats[j]['sc'] for j in P)/p, sum(seats[j]['st'] for j in P)/p
def pcost(P):
    cut=sum(SG[x][y]['L'] for x in P for y in SG[x] if y not in P)
    eds=len(set(seats[j]['ed'] for j in P))-1
    return cut+300*eds
rng=random.Random(7); RES={}
for eds,sizes in GROUPS:
    nodes=[j for j in range(n) if seats[j]['ed'] in eds]
    sols=[]
    for t in range(60 if len(sizes)>3 else 100):
        P=part(nodes,list(sizes),rng)
        if P: sols.append((sum(pcost(x) for x in P),[sorted(x) for x in P]))
    sols.sort(key=lambda t:t[0]); RES[tuple(eds)]=sols[:40]
    print(eds,len(sols),[round(s[0]) for s in sols[:3]],flush=True)
# Nalgonda+Warangal+RR via one bridge Nalgonda seat
RRn=[j for j in range(n) if seats[j]['ed']=='Rangareddy']; NL=[j for j in range(n) if seats[j]['ed']=='Nalgonda']; WG=[j for j in range(n) if seats[j]['ed']=='Warangal']
bridges=[j for j in NL if any(y in RRn for y in SG[j])]
print('bridges',bridges,flush=True); sols=[]
for bj in bridges:
    rest=[j for j in NL if j!=bj]+WG
    if not nx.is_connected(SG.subgraph(rest)): continue
    for t in range(6):
        P1=part(RRn+[bj],[7]*4,rng)
        if not P1: continue
        P2=part(rest,[7]*5,rng)
        if not P2: continue
        P=P1+P2; sols.append((sum(pcost(x) for x in P),[sorted(x) for x in P]))
    print('bridge',bj,len(sols),flush=True)
sols.sort(key=lambda t:t[0]); RES[('Nalgonda','Warangal','Rangareddy')]=sols[:40]
pickle.dump(dict(RES=RES,SGedges=[(x,y,d['L']) for x,y,d in SG.edges(data=True)]),open('/tmp/w/pcs.pkl','wb'))
