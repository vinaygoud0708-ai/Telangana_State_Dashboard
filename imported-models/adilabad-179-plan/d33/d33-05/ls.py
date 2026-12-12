import sys,os,io,contextlib,random; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    from seatsC import *
os.chdir('/tmp/w/n5')
import pickle, networkx as nx
pts,cell,V=pickle.load(open('bhcells.pkl','rb'))
N=list(cell); Gc=nx.Graph(); Gc.add_nodes_from(N)
for i,a in enumerate(N):
    for b in N[i+1:]:
        if cell[a].buffer(60).intersects(cell[b]): Gc.add_edge(a,b)
tA={n for n in N if any(cell[n].buffer(100).intersects(G[m]) for m in ['Kubeer','Kuntala','Narsapur G'])}
tS={n for n in N if any(cell[n].buffer(100).intersects(G[m]) for m in ['Tanoor','Mudhole','Lokeshwaram'])}
AM=['Dilawarpur','Sarangapur','Narsapur G','Kuntala','Kubeer']; SM=['Tanoor','Mudhole','Basar','Lokeshwaram']
AP=sum(POP[m] for m in AM); SP=sum(POP[m] for m in SM)+POP['Bhainsa']; SSC=sum(SC[m] for m in SM)+SC['Bhainsa']
lo,hi=24255.2,30200.8
YMIN=float(sys.argv[1])
pop=lambda S:sum(V[n][0] for n in S); scn=lambda S:sum(V[n][1] for n in S)
def ok(S):
    if not S or 'Bhainsa (M)' in S or any(cell[n].centroid.y<YMIN for n in S): return False
    p=pop(S)
    if not lo<=p<=hi: return False
    R=set(N)-S
    return bool(S&tA) and bool(R&tS) and nx.is_connected(Gc.subgraph(S)) and nx.is_connected(Gc.subgraph(R))
f=lambda S:(SSC-scn(S))/(SP-pop(S))*100
best=(0,None); random.seed(1)
for rs in range(300):
    S={random.choice(sorted(tA-{'Bhainsa (M)'}))}
    while pop(S)<lo:
        nb=list(set().union(*[set(Gc[x]) for x in S])-S-{'Bhainsa (M)'})
        if not nb: break
        S.add(random.choice(nb))
        if any(cell[n].centroid.y<YMIN for n in S): break
    if not ok(S): continue
    cur=f(S); improved=True
    while improved:
        improved=False
        nb=list(set().union(*[set(Gc[x]) for x in S])-S-{'Bhainsa (M)'})
        moves=[S|{n} for n in nb]+[S-{n} for n in S]+[(S-{a})|{b} for a in S for b in nb]
        random.shuffle(moves)
        for T in moves:
            if ok(T) and f(T)>cur+1e-9: S,cur,improved=T,f(T),True; break
    if cur>best[0]: best=(cur,set(S))
S=best[1]
print('SW SC',round(best[0],2),'A pop',pop(S),'A SC',round(scn(S)/pop(S)*100,1),'AMR SC',round((sum(SC[m] for m in AM)+scn(S))/(AP+pop(S))*100,2),sorted(S))
pickle.dump(sorted(S),open('bhA.pkl','wb'))
