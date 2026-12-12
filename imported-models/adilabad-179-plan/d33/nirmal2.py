import sys; sys.path.insert(0,'/tmp/w/all'); import os; os.chdir('/tmp/w/all')
from plans import *
os.chdir('/tmp/w/d33')
import json, itertools, networkx as nx, pickle, math
E=json.load(open('/tmp/w/out/adj2.json'))['edges']
Gr=nx.Graph()
for i,j,*_ in E: Gr.add_edge(L[i],L[j])
Gr.remove_edge('Basar','Tanoor') if Gr.has_edge('Basar','Tanoor') else None
U=[l for l in L if DIST[l]=='Nirmal']; H=Gr.subgraph(U).copy()
tot=sum(POP[m] for m in U); avg=tot/4; LO,HI=avg*.9,avg*1.1
F=json.load(open('/mnt/project-files/adilabad-computer-maps/f20units.json'))
def fv(m): return F['Nirmal Rural' if m.startswith('Nirmal Rural') else m]
def votes(ms):
    p=sum(POP[m] for m in ms); y23=[sum(fv(m)['y23'][k]*POP[m] for m in ms)/p for k in range(4)]; y24=[sum(fv(m)['y24'][k]*POP[m] for m in ms)/p for k in range(4)]
    return round(y23[2]-max(y23[0],y23[1]),1), round(y24[2]-max(y24[0],y24[1]),1)
# link costs
import pandas as pd
b=pd.read_csv('/mnt/project-files/adilabad-geography/mandal_borders.csv'); RK={'none':3,'weak':1.5,'medium':.5,'strong':0}
LC={}
for r in b.itertuples(): LC[frozenset((r.a,r.b))]=min(LC.get(frozenset((r.a,r.b)),9),RK[r.link])
LC[frozenset(('Mudhole','Lokeshwaram'))]=1.5
def lc(a,c):
    a2='Nirmal Rural' if a.startswith('Nirmal Rural') else a; c2='Nirmal Rural' if c.startswith('Nirmal Rural') else c
    return LC.get(frozenset((a2,c2)),3)
def seatcost(s):
    S=H.subgraph(s)
    if not nx.is_connected(S): return 99
    W=nx.Graph()
    for x,y in S.edges: W.add_edge(x,y,w=lc(x,y))
    W.add_nodes_from(s)
    T=nx.minimum_spanning_tree(W,weight='w'); g=unary_union([G[m] for m in s]); pp=4*math.pi*g.area/g.length**2
    one=g.buffer(30).geom_type=='Polygon'
    return sum(d['w'] for *_,d in T.edges(data=True))+6*max(0,.22-pp)+(0 if one else 99)
plans=[]
def rec(avail,seats):
    if not avail: plans.append(seats); return
    root=min(avail)
    nodes=[root]
    # enumerate connected subsets containing root
    res=set()
    def grow(S,pop):
        fs=frozenset(S)
        if fs in res or pop>HI: return
        res.add(fs)
        for y in set().union(*[set(H[x]) for x in S])&avail-S:
            if pop+POP[y]<=HI: grow(S|{y},pop+POP[y])
    grow({root},POP[root])
    for S in res:
        if sum(POP[m] for m in S)<LO: continue
        if ('Basar' in S)!=('Mudhole' in S) and 'Basar' in avail and 'Mudhole' in avail: continue
        rem=avail-S
        ok=all(any(k*LO<=sum(POP[m] for m in c)<=k*HI for k in (1,2,3)) for c in nx.connected_components(H.subgraph(rem)))
        if ok: rec(rem,seats+[S])
rec(set(U),[])
print('plans',len(plans))
out=[]
for p in plans:
    a=[s for s in p if 'Nirmal Rural W' in s][0]
    if not ({'Dilawarpur','Narsapur G'}<=a) or 'Nirmal' in a: continue
    cs=[seatcost(s) for s in p]
    if max(cs)>=90: continue
    scr=sorted(p,key=lambda s:-sum(SC[m] for m in s)/sum(POP[m] for m in s))
    out.append((sum(cs),p,a,scr[0]==a))
out.sort(key=lambda r:r[0]); print('ok',len(out))
for c,p,a,amrsc in out:
    print(round(c,2),'AMR SC!' if amrsc else '')
    for s in sorted(p,key=lambda s:s!=a):
        P=sum(POP[m] for m in s); print('   ',P,round((P/avg-1)*100,1),'SC',round(sum(SC[m] for m in s)/P*100,1),'ST',round(sum(ST[m] for m in s)/P*100,1),votes(s),round(seatcost(s),2),sorted(s))
pickle.dump(out,open('nirmal2.pkl','wb'))
