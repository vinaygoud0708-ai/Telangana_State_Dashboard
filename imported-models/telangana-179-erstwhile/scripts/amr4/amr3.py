import pickle,json,random,sys,networkx as nx
u=pickle.load(open('/tmp/w/a2_units.pkl','rb'));P=u['POPU'];H=nx.Graph(u['edges'])
avg=2741239/14;lo,hi=avg*.9,avg*1.1
opt=sys.argv[1]; seed=int(sys.argv[2]); N=int(sys.argv[3]); rng=random.Random(seed)
TOWN=['Nirmal U','Soan','Laxmanchanda','Mamada']
if opt=='a': W=[['AMRcore','Bhainsa'],['Kuntala','Lokeswaram','Kubeer','Tanoor','Mudhole+Basar'],TOWN]
else: W=[['AMRcore','Lokeswaram','Mudhole+Basar'],['Kuntala','Kubeer','Bhainsa','Tanoor'],TOWN]
d=json.load(open('/tmp/w/adb04.json'))
E=[set(s['units']) for s in d[3:]]
assert set().union(*E)|set().union(*map(set,W))==set(P), set(P)-set().union(*E)-set().union(*map(set,W))
Pl=E; k=len(Pl); seen=set()
def nbs(j): 
    Sj=Pl[j]; return [x for x in range(k) if x!=j and any(v in Pl[x] for a in Sj for v in H[a])]
for it in range(N):
    j=rng.randrange(k); nb=nbs(j); x=rng.choice(nb); Sx=Pl[j]|Pl[x]; HS=H.subgraph(Sx).copy()
    for p,q,dd in HS.edges(data=True): dd['w']=rng.random()
    T=nx.minimum_spanning_tree(HS,weight='w'); opts=[]; tot=sum(P[v] for v in Sx)
    for p,q in list(T.edges()):
        T.remove_edge(p,q); A=nx.node_connected_component(T,p); T.add_edge(p,q)
        pa=sum(P[v] for v in A)
        if lo<=pa<=hi and lo<=tot-pa<=hi: opts.append(set(A))
    if not opts: continue
    A=rng.choice(opts); Pl[j]=A; Pl[x]=Sx-A
    seen.add(frozenset(frozenset(s) for s in Pl))
out=[[sorted(s) for s in W]+[sorted(s) for s in pl] for pl in seen]
pickle.dump(out,open(f'/tmp/w/a3_{opt}_{seed}.pkl','wb')); print(opt,seed,'distinct',len(seen))
