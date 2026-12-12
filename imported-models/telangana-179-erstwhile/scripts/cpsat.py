import geopandas as gpd, numpy as np, json, networkx as nx, pickle, sys
from ortools.sat.python import cp_model
U=gpd.read_file('/tmp/w/units.gpkg'); E=json.load(open('/tmp/w/adj.json'))
SEATS={'Adilabad':14,'Hyderabad':20,'Karimnagar':19,'Khammam':13,'Mahbubnagar':21,'Medak':16,'Nalgonda':18,'Nizamabad':13,'Rangareddy':27,'Warangal':18}
POP=U['pop'].values; ND=U.nd.values; ED=U.ed.values
C=np.c_[U.geometry.centroid.x,U.geometry.centroid.y]/1000
G=nx.Graph(); G.add_nodes_from(range(len(U)))
for a,b,l in E: G.add_edge(a,b,L=l/1000)
def solve(e,tol=0.095,R=None,tlim=240,seed=0,ndpen=8.0):
    N=[i for i in range(len(U)) if ED[i]==e]; k=SEATS[e]; avg=POP[N].sum()/k
    H=G.subgraph(N)
    hop=dict(nx.all_pairs_shortest_path_length(H))
    D={(i,j):np.hypot(*(C[i]-C[j])) for i in N for j in N}
    if R is None:
        area=U.geometry[N].area.sum()/1e6; R=2.2*np.sqrt(area/k)  # km
    m=cp_model.CpModel()
    J=N
    x={}
    for i in N:
        for j in J:
            if D[i,j]<=R: x[i,j]=m.NewBoolVar('')
    y={j:x[j,j] for j in J}
    m.Add(sum(y.values())==k)
    for i in N: m.AddExactlyOne([x[i,j] for j in J if (i,j) in x])
    P={i:int(round(POP[i]/10)) for i in N}; A=avg/10
    for j in J:
        mem=[i for i in N if (i,j) in x]
        m.Add(sum(P[i]*x[i,j] for i in mem)>=int(A*(1-tol))*y[j])
        m.Add(sum(P[i]*x[i,j] for i in mem)<=int(A*(1+tol))*y[j]+ int(A*3)*(1-y[j]))
        for i in mem:
            if i!=j: m.AddImplication(x[i,j],y[j])
        # contiguity: flow
        Nj=set(mem); n=len(Nj)
        f={}
        for a,b in H.edges():
            if a in Nj and b in Nj:
                for (u,v) in ((a,b),(b,a)):
                    f[u,v]=m.NewIntVar(0,n,'')
                    m.Add(f[u,v]<=n*x[v,j]); m.Add(f[u,v]<=n*x[u,j])
        for i in Nj:
            if i==j: continue
            inn=[f[u,i] for u in H[i] if (u,i) in f]; out=[f[i,v] for v in H[i] if (i,v) in f]
            m.Add(sum(inn)-sum(out)==x[i,j])
    obj=[]
    for (i,j),v in x.items():
        c=POP[i]/1000*(D[i,j]**2/10)+ (ndpen*POP[i]/1000 if ND[i]!=ND[j] else 0)
        obj.append(int(c)*v)
    m.Minimize(sum(obj))
    s=cp_model.CpSolver(); s.parameters.max_time_in_seconds=tlim; s.parameters.num_workers=4; s.parameters.random_seed=seed
    st=s.Solve(m)
    print(e,s.StatusName(st),s.ObjectiveValue() if st in (cp_model.OPTIMAL,cp_model.FEASIBLE) else None, 'R',round(R,1),flush=True)
    if st not in (cp_model.OPTIMAL,cp_model.FEASIBLE): return None
    seats={}
    for (i,j),v in x.items():
        if s.Value(v): seats.setdefault(j,[]).append(i)
    return list(seats.values())
if __name__=='__main__':
    e=sys.argv[1]; tl=int(sys.argv[2]) if len(sys.argv)>2 else 240
    P=solve(e,tlim=tl)
    if P:
        avg=POP[ED==e].sum()/SEATS[e]
        for S in P: print(round(POP[S].sum()/avg-1,3), [U.en[i] for i in S])
        pickle.dump(P,open(f'/tmp/w/cp_{e}.pkl','wb'))
