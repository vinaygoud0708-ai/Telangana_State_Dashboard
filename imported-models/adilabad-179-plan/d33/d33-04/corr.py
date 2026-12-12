import sys,os,io,contextlib; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    from seatsC import *
os.chdir('/tmp/w/n4s')
import pickle, networkx as nx
pts,cell,V=pickle.load(open('mamcells.pkl','rb'))
# assign missing villages (Adarsanagar, Rampur, zero-pop) — attach Adarsanagar & Rampur to Mamda town cell (unknown location)
N=list(cell)
Gc=nx.Graph(); Gc.add_nodes_from(N)
for i,a in enumerate(N):
    for b in N[i+1:]:
        if cell[a].buffer(60).intersects(cell[b]): Gc.add_edge(a,b)
K=G['Khanapur']; X=G['Laxmanchanda']; E=G['Nirmal Rural E']
tK={n for n in N if cell[n].buffer(100).intersects(K)}; tX={n for n in N if cell[n].buffer(100).intersects(X)}; tE={n for n in N if cell[n].buffer(100).intersects(E)}
pop=lambda S:sum(V[n][0] for n in S); scn=lambda S:sum(V[n][1] for n in S)
BASEP=sum(POP[m] for m in ['Khanapur','Kaddampeddur','Dasturabad','Pembi','Laxmanchanda']); BASESC=sum(SC[m] for m in ['Khanapur','Kaddampeddur','Dasturabad','Pembi','Laxmanchanda'])
LO,HI=159619.5,195089.9
TOWNP=sum(POP[m] for m in ['Nirmal','Nirmal Rural W','Nirmal Rural E','Soan'])
MP=POP['Mamda']; extra=MP-pop(N)  # unplaced pop (Adarsanagar, Rampur) -> town side
print('unplaced',extra)
seen=set(); best=[]
def grow(S):
    k=frozenset(S)
    if k in seen: return
    seen.add(k); p=pop(S)
    if p>19052: return
    if p>=13106 and S&tK and S&tX:
        R=set(N)-S
        if R and R&tE and nx.is_connected(Gc.subgraph(R)):
            pp=BASEP+p; tp=TOWNP+MP-p
            if LO<=pp<=HI and LO<=tp<=HI: best.append(((BASESC+scn(S))/pp*100,p,sorted(S)))
    for n in set().union(*[set(Gc[x]) for x in S])-S: grow(S|{n})
for s in tK: grow({s})
best.sort(reverse=True); print(len(best))
for b in best[:8]: print(round(b[0],2),b[1],b[2])
pickle.dump(best[:50],open('corr.pkl','wb'))
