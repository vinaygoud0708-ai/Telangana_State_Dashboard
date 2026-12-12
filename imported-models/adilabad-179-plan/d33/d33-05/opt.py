import sys,os,io,contextlib; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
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
print('tA',sorted(tA)); print('tS',sorted(tS))
pop=lambda S:sum(V[n][0] for n in S); scn=lambda S:sum(V[n][1] for n in S)
AP=sum(POP[m] for m in ['Dilawarpur','Sarangapur','Narsapur G','Kuntala','Kubeer']); ASC=sum(SC[m] for m in ['Dilawarpur','Sarangapur','Narsapur G','Kuntala','Kubeer'])
SP=sum(POP[m] for m in ['Tanoor','Mudhole','Basar','Lokeshwaram'])+POP['Bhainsa']; SSC=sum(SC[m] for m in ['Tanoor','Mudhole','Basar','Lokeshwaram'])+SC['Bhainsa']
HI=195089.9; LO=159619.5
seen=set(); out=[]
def grow(S):
    k=frozenset(S)
    if k in seen: return
    seen.add(k); p=pop(S)
    if AP+p>HI: return
    if AP+p>=LO and SP-p<=HI:
        R=set(N)-S
        if R&tS and nx.is_connected(Gc.subgraph(R)):
            out.append(((SSC-scn(S))/(SP-p)*100,(ASC+scn(S))/(AP+p)*100,p,sorted(S)))
    for n in set().union(*[set(Gc[x]) for x in S])-S-{'Bhainsa (M)'}: grow(S|{n})
for s in tA-{'Bhainsa (M)'}: grow({s})
out.sort(reverse=True); print(len(seen),len(out))
for o in out[:8]: print(round(o[0],2),round(o[1],2),o[2],o[3])
pickle.dump(out[:30],open('opt.pkl','wb'))
