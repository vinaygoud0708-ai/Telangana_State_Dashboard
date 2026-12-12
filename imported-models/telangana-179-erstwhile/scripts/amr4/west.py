import pickle,itertools,networkx as nx
u=pickle.load(open('/tmp/w/a2_units.pkl','rb'));P=u['POPU'];H=nx.Graph(u['edges'])
avg=2741239/14;lo,hi=avg*.9,avg*1.1
B=['Kuntala','Lokeswaram','Kubeer','Bhainsa','Tanoor','Mudhole+Basar']
for r in range(0,7):
  for S in itertools.combinations(B,r):
    a=P['AMRcore']+sum(P[x] for x in S); rest=[x for x in B if x not in S]
    if not nx.is_connected(H.subgraph(['AMRcore',*S])): continue
    pr=sum(P[x] for x in rest)
    ok=lambda p:lo<=p<=hi
    if rest and nx.is_connected(H.subgraph(rest)) and abs(a/avg-1)<.12 and abs(pr/avg-1)<.12:
      print(S,a,round(a/avg*100-100,2),rest,pr,round(pr/avg*100-100,2))
