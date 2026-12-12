import geopandas as gpd, json, ast, random, math, pickle, itertools, sys
import networkx as nx, pandas as pd
from shapely.ops import unary_union
random.seed(int(sys.argv[1]) if len(sys.argv)>1 else 1)
u=gpd.read_file('/tmp/w/out/units.gpkg'); u['old']=u.old.apply(ast.literal_eval)
E=json.load(open('/tmp/w/out/adj.json'))['edges']
G=nx.Graph(); G.add_nodes_from(range(len(u)))
for i,j,L in E: G.add_edge(i,j)
POP=u['pop'].tolist(); SC=u.sc.tolist(); ST=u.st.tolist(); LAB=u.label.tolist(); DIST=u.District.tolist()
IDX={l:i for i,l in enumerate(LAB)}
AVG=35003674/179; LO,HI=AVG*0.9,AVG*1.1
K=14
# ---- votes per unit: 2024 (BJP,INC) and 2023 (BJP,BRS,INC)
F=json.load(open('/mnt/project-files/adilabad-computer-maps/f20units.json'))
V24={r.segment:(r.bjp24,r.inc24) for r in pd.read_csv('/mnt/project-files/adilabad-pc/ls2024_segments.csv').itertuples()}
V23={r.ac:(r.bjp,r.brs,r.inc) for r in pd.read_csv('/mnt/project-files/adilabad-computer-maps/v2023.csv').itertuples()}
FN={'Narsapur G':'Narsapur G','Kaddampeddur':'Kaddampeddur','Lokeshwaram':'Lokeshwaram'}
def unitvotes(i):
    if DIST[i]=='Nirmal':
        f=F[LAB[i]]; a,b=f['y23'],f['y24']   # BRS INC BJP OTH
        return (b[2],b[1]),(a[2],a[0],a[1])
    p=POP[i]; v24=[0,0]; v23=[0,0,0]
    for ac,x in u.old[i].items():
        for k in range(2): v24[k]+=V24[ac][k]*x/p
        for k in range(3): v23[k]+=V23[ac][k]*x/p
    return tuple(v24),tuple(v23)
UV=[unitvotes(i) for i in range(len(u))]
# ---- spanning-tree splitting
def split(nodes,k):
    """split connected node set into k seats in band; returns list of frozensets or None"""
    if k==1:
        p=sum(POP[n] for n in nodes); return [frozenset(nodes)] if LO<=p<=HI else None
    tot=sum(POP[n] for n in nodes)
    if not (LO*k<=tot<=HI*k): return None
    H=G.subgraph(nodes)
    for _ in range(3 if k>2 else 20):
        for a,b in H.edges: H[a][b]['w']=random.random()
        T=nx.minimum_spanning_tree(H)
        root=next(iter(nodes)); par={root:None}; order=[root]
        for x in order:
            for y in T[x]:
                if y not in par: par[y]=x; order.append(y)
        sub={}
        for x in reversed(order): sub[x]=POP[x]+sum(sub[y] for y in T[x] if par.get(y)==x)
        cands=[x for x in order[1:] if LO<=sub[x]<=HI and LO*(k-1)<=tot-sub[x]<=HI*(k-1)]
        cands+= [x for x in order[1:] if LO<=tot-sub[x]<=HI and LO*(k-1)<=sub[x]<=HI*(k-1)]
        random.shuffle(cands)
        for x in cands[:2]:
            # collect subtree of x
            st=set(); stack=[x]
            while stack:
                z=stack.pop(); st.add(z); stack+=[y for y in T[z] if par.get(y)==z]
            rest=set(nodes)-st
            one,many=(st,rest) if LO<=sum(POP[n] for n in st)<=HI and k>1 and LO*(k-1)<=sum(POP[n] for n in rest)<=HI*(k-1) else (rest,st)
            r=split(many,k-1)
            if r: return [frozenset(one)]+r
    return None
NR,SA,NT,MU=IDX['Nirmal Rural'],IDX['Sarangapur'],IDX['Nirmal'],IDX['Mudhole']
ALL=set(range(len(u)))
# ---- AMR seat candidates: connected sets containing NR+SA, not town, in band, inside Nirmal or neighbours
def amr_cands():
    out=set(); frontier=[frozenset([NR,SA])]
    seen=set(frontier)
    while frontier:
        nf=[]
        for s in frontier:
            p=sum(POP[n] for n in s)
            if LO<=p<=HI: out.add(s)
            if p>=HI or len(s)>8: continue
            for n in set().union(*[G[x] for x in s])-s:
                if n==NT: continue
                t=s|{n}
                if t not in seen and sum(POP[m] for m in t)<=HI: seen.add(t); nf.append(t)
        frontier=nf
    return [s for s in out if nx.is_connected(G.subgraph(ALL-s))]
def evalplan(seats):
    seats=sorted(seats,key=lambda s:min(s))
    info=[]
    for s in seats:
        p=sum(POP[n] for n in s)
        b24=sum(UV[n][0][0]*POP[n] for n in s)/p; i24=sum(UV[n][0][1]*POP[n] for n in s)/p
        b23=sum(UV[n][1][0]*POP[n] for n in s)/p; r23=sum(UV[n][1][1]*POP[n] for n in s)/p; c23=sum(UV[n][1][2]*POP[n] for n in s)/p
        info.append(dict(s=s,pop=p,sc=sum(SC[n] for n in s)/p*100,st=sum(ST[n] for n in s)/p*100,b24=b24,i24=i24,b23=b23,r23=r23,c23=c23,
                         dists=set(DIST[n] for n in s)))
    adj=[[any(G.has_edge(a,b) for a in seats[i] for b in seats[j]) for j in range(len(seats))] for i in range(len(seats))]
    amr=[i for i,s in enumerate(seats) if NR in s][0]; mud=[i for i,s in enumerate(seats) if MU in s][0]
    res={}
    ok=True
    for nst in (2,3):
        sts=sorted(range(K),key=lambda i:-info[i]['st'])[:nst]
        for nsc in (2,3):
            scs=sorted([i for i in range(K) if i not in sts],key=lambda i:-info[i]['sc'])[:nsc]
            bad= amr in sts or amr in scs or mud in scs or any(adj[a][b] for a,b in itertools.combinations(scs,2))
            res[(nst,nsc)]=(sts,scs,not bad)
    return seats,info,adj,amr,mud,res
def pcsplits(seats,info,adj):
    best=[]
    for A in itertools.combinations(range(1,K),6):
        A=(0,)+A; B=tuple(i for i in range(K) if i not in A)
        gA=nx.Graph(); gA.add_nodes_from(A); gB=nx.Graph(); gB.add_nodes_from(B)
        for i in range(K):
            for j in range(i+1,K):
                if adj[i][j]:
                    if i in A and j in A: gA.add_edge(i,j)
                    if i in B and j in B: gB.add_edge(i,j)
        if not (nx.is_connected(gA) and nx.is_connected(gB)): continue
        def agg(g):
            p=sum(info[i]['pop'] for i in g)
            return dict(seats=g,pop=p,st=sum(info[i]['st']*info[i]['pop'] for i in g)/p,sc=sum(info[i]['sc']*info[i]['pop'] for i in g)/p,
                        b24=sum(info[i]['b24']*info[i]['pop'] for i in g)/p,i24=sum(info[i]['i24']*info[i]['pop'] for i in g)/p)
        best.append((agg(A),agg(B)))
    return best
if __name__=='__main__':
    C=amr_cands(); print('AMR candidates',len(C))
    found={}
    N=int(sys.argv[2]) if len(sys.argv)>2 else 4000
    for t in range(N):
        a=random.choice(C)
        r=split(ALL-a,13)
        if not r: continue
        plan=frozenset([a]+r)
        if plan in found: continue
        seats,info,adj,amr,mud,res=evalplan(list(plan))
        if not all(v[2] for v in res.values()):
            found[plan]=None; continue
        pcs=pcsplits(seats,info,adj)
        if not pcs: found[plan]=None; continue
        mx=min(max(a['st'],b['st']) for a,b in pcs)
        found[plan]=dict(mx=mx)
    good={k:v for k,v in found.items() if v}
    print('unique plans',len(found),'all-constraint ok',len(good))
    pickle.dump(good,open(f'/tmp/w/a179/good_{sys.argv[1] if len(sys.argv)>1 else 1}.pkl','wb'))
