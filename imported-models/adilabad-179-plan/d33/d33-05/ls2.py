import sys,os,io,contextlib,random; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    from seatsC import *
os.chdir('/tmp/w/n5')
import pickle, networkx as nx
bp,bc,BV=pickle.load(open('bhcells.pkl','rb')); tp,tc,TV=pickle.load(open('tancells.pkl','rb'))
cell={('B',k):v for k,v in bc.items()}; cell.update({('T',k):v for k,v in tc.items()})
V={('B',k):v for k,v in BV.items()}; V.update({('T',k):v for k,v in TV.items()})
N=[n for n in cell]
Gc=nx.Graph(); Gc.add_nodes_from(N+['AMR','SW'])
for i,a in enumerate(N):
    for b in N[i+1:]:
        if cell[a].buffer(80).intersects(cell[b]): Gc.add_edge(a,b)
for n in N:
    if any(cell[n].buffer(100).intersects(G[m]) for m in ['Kubeer','Kuntala','Narsapur G']): Gc.add_edge(n,'AMR')
    if any(cell[n].buffer(100).intersects(G[m]) for m in ['Mudhole','Lokeshwaram']): Gc.add_edge(n,'SW')
AM=['Dilawarpur','Sarangapur','Narsapur G','Kuntala','Kubeer']; SM=['Tanoor','Mudhole','Basar','Lokeshwaram','Bhainsa']
AP=sum(POP[m] for m in AM); ASC=sum(SC[m] for m in AM); SP=sum(POP[m] for m in SM); SSC=sum(SC[m] for m in SM)
lo,hi=float(sys.argv[1]),float(sys.argv[2]); YMIN=float(sys.argv[3])
FIX={('B','Bhainsa (M)')}
pop=lambda S:sum(V[n][0] for n in S); scn=lambda S:sum(V[n][1] for n in S)
def ok(S):
    if not S or S&FIX or any(cell[n].centroid.y<YMIN for n in S): return False
    if not lo<=pop(S)<=hi: return False
    R=set(N)-S
    return nx.is_connected(Gc.subgraph(S|{'AMR'})) and nx.is_connected(Gc.subgraph(R|{'SW'}))
f=lambda S:(SSC-scn(S))/(SP-pop(S))*100
cand=[n for n in N if cell[n].centroid.y>=YMIN and n not in FIX]
best=(0,None); random.seed(2)
for rs in range(400):
    S=set()
    start=[n for n in cand if Gc.has_edge(n,'AMR')]; S={random.choice(start)}
    while pop(S)<lo:
        nb=[n for n in set().union(*[set(Gc[x]) for x in S])-S if n in cand]
        if not nb: break
        S.add(random.choice(nb))
    if not ok(S): continue
    cur=f(S); imp=True
    while imp:
        imp=False
        nb=[n for n in set().union(*[set(Gc[x]) for x in S])-S if n in cand]
        moves=[S|{n} for n in nb]+[S-{n} for n in S]+[(S-{a})|{b} for a in S for b in nb]
        random.shuffle(moves)
        for T in moves:
            if ok(T) and f(T)>cur+1e-9: S,cur,imp=T,f(T),True; break
    if cur>best[0]: best=(cur,set(S))
S=best[1]; p=pop(S)
print('SW SC',round(best[0],2),'SW pop',SP-p,'A pop',p,'AMR pop',AP+p,'AMR SC',round((ASC+scn(S))/(AP+p)*100,2))
print(sorted(S))
pickle.dump(sorted(S),open(f'A_{int(lo)}.pkl','wb'))
