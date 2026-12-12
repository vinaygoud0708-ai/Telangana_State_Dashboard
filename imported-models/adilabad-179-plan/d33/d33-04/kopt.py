import sys,os,io,contextlib; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    from seatsC import *
os.chdir('/tmp/w/n4s')
import pickle, networkx as nx
pts,cell,V=pickle.load(open('kubcells.pkl','rb'))
N=list(cell); Gc=nx.Graph(); Gc.add_nodes_from(N)
for i,a in enumerate(N):
    for b in N[i+1:]:
        if cell[a].buffer(60).intersects(cell[b]): Gc.add_edge(a,b)
tW={n for n in N if cell[n].buffer(100).intersects(G['Bhainsa']) or cell[n].buffer(100).intersects(G['Tanoor'])}
tK={n for n in N if cell[n].buffer(100).intersects(G['Kuntala'])}
pop=lambda S:sum(V[n][0] for n in S); scn=lambda S:sum(V[n][1] for n in S)
A0=['Dilawarpur','Sarangapur','Narsapur G','Kuntala','Lokeshwaram']; W0=['Bhainsa','Tanoor','Mudhole','Basar']
AP=sum(POP[m] for m in A0)+POP['Kubeer']; ASC=sum(SC[m] for m in A0)+SC['Kubeer']
WP=sum(POP[m] for m in W0); WSC=sum(SC[m] for m in W0)
HI=195089.9; LO=159619.5; KH=17.40
seen=set(); out=[]
def grow(S):
    k=frozenset(S)
    if k in seen: return
    seen.add(k); p=pop(S)
    if p>HI-WP: return
    if p>=AP-HI:
        R=set(N)-S
        if R&tK and nx.is_connected(Gc.subgraph(R)):
            a=(ASC-scn(S))/(AP-p)*100; w=(WSC+scn(S))/(WP+p)*100
            if WP+p<=HI: out.append((KH-max(a,w),p,round(a,2),round(w,2),sorted(S)))
    for n in set().union(*[set(Gc[x]) for x in S])-S: grow(S|{n})
for s in tW: grow({s})
out.sort(reverse=True)
for o in out[:10]: print(o)
pickle.dump(out[:20],open('kopt.pkl','wb'))
print(len(seen),len(tW),len(tK),sorted(tW),sorted(tK), nx.is_connected(Gc), Gc.number_of_edges())
