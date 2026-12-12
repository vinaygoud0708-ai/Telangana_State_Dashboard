import itertools
from plans import *
R=['Nirmal Rural W','Nirmal Rural E','Sarangapur','Dilawarpur','Narsapur G','Kuntala','Lokeshwaram','Mudhole','Basar','Nirmal','Soan','Laxmanchanda','Mamda','Bhainsa','Kubeer','Tanoor']
LO,HI=AVG*.9,AVG*1.1
# strong adjacency: shared border >= 3 km
import networkx as nx
def blen(a,b):
    i=G[a].buffer(30).intersection(G[b].buffer(30)); return 0 if i.is_empty else i.length/2
SG=nx.Graph()
for a,b in itertools.combinations(R,2):
    l=blen(a,b)
    if l>0: SG.add_edge(a,b,l=l)
    elif l>0: print('weak link',a,b,round(l))
def ok(ms): 
    return LO<=sum(POP[m] for m in ms)<=HI and nx.is_connected(SG.subgraph(ms)) and len(ms)>0
def rest_splits(rest):
    rest=list(rest)
    for j in range(1,len(rest)):
        for T in itertools.combinations(rest,j):
            if 'Nirmal' not in T: continue
            Bs=[m for m in rest if m not in T]
            if ok(T) and ok(Bs): yield list(T),Bs
if False:
    for nm,A in [('p2/3',['Nirmal Rural W','Dilawarpur','Lokeshwaram','Sarangapur','Narsapur G','Kuntala','Mudhole']),('p4',['Nirmal Rural W','Nirmal Rural E','Sarangapur','Mudhole','Lokeshwaram','Kuntala','Narsapur G']),('p1',['Nirmal Rural W','Nirmal Rural E','Sarangapur','Narsapur G','Kuntala','Laxmanchanda','Mamda'])]:
        print(nm,'AMR',sum(POP[m] for m in A),ok(A))

SG.remove_edge('Basar','Tanoor')
F=json.load(open('/mnt/project-files/adilabad-computer-maps/f20units.json'))
def fv(m): return F['Nirmal Rural' if m.startswith('Nirmal Rural') else m]
def votes(ms):
    p=sum(POP[m] for m in ms)
    y23=[sum(fv(m)['y23'][k]*POP[m] for m in ms)/p for k in range(4)]; y24=[sum(fv(m)['y24'][k]*POP[m] for m in ms)/p for k in range(4)]
    return y23[2]-max(y23[0],y23[1]), y24[2]-y24[1]
def allparts():
    out=[]
    for j in range(3,len(R)-1):
        for A in itertools.combinations(R,j):
            if 'Nirmal' in A or 'Sarangapur' not in A or not ok(A): continue
            rest=[m for m in R if m not in A]
            for T,B in rest_splits(rest): out.append((list(A),T,B))
    return out
P=allparts(); print('total',len(P))
rules={'p2/3':lambda A:{'Nirmal Rural W','Dilawarpur','Lokeshwaram','Sarangapur','Narsapur G'}<=set(A) and 'Nirmal Rural E' not in A,
'p4':lambda A:{'Nirmal Rural W','Nirmal Rural E','Sarangapur','Mudhole'}<=set(A),
'p1':lambda A:{'Nirmal Rural W','Nirmal Rural E','Sarangapur'}<=set(A) and 'Kubeer' not in A}
for nm,r in rules.items():
    c=[p for p in P if r(p[0])]; c.sort(key=lambda p:-votes(p[0])[0]); print(nm,len(c))
    for A,T,B in c[:6]:
        v=votes(A); print('  %.1f %.1f'%(v[0],v[1]),sum(POP[m] for m in A),A,'| T',T,sum(POP[m] for m in T),'| B',B,sum(POP[m] for m in B))
