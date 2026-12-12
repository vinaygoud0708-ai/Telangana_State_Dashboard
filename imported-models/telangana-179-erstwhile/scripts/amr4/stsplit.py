import pickle,json,itertools,networkx as nx
K=pickle.load(open('/tmp/w/a2_units.pkl','rb'));H=nx.Graph(K['edges'])
F=json.load(open('/tmp/w/final.json')); opcs=[(p['st'],p['sc']) for p in F['pcs'] if p['no']>2]
for o in 'ab':
  R=pickle.load(open(f'/tmp/w/a3_rank_{o}.pkl','rb')); best=[]
  for ri,r in enumerate(R):
    S=r['seats'];n=14;amr=r['amr']
    A=nx.Graph();A.add_nodes_from(range(n))
    for i,j in itertools.combinations(range(n),2):
      if any(H.has_edge(a,b) for a in S[i]['u'] for b in S[j]['u']):A.add_edge(i,j)
    for comb in itertools.combinations([i for i in range(n) if i!=amr],6):
      PA=[amr,*comb];PB=[i for i in range(n) if i not in PA]
      if not(nx.is_connected(A.subgraph(PA)) and nx.is_connected(A.subgraph(PB))):continue
      ps=lambda L:(sum(S[i]['st'] for i in L)/sum(S[i]['pop'] for i in L)*100,sum(S[i]['sc'] for i in L)/sum(S[i]['pop'] for i in L)*100)
      a,b=ps(PA),ps(PB);allp=opcs+[a,b];stp=sorted(allp,key=lambda t:-t[0])[:2]
      if a in stp:continue
      rest=[t for t in allp if t not in stp];scp=sorted(rest,key=lambda t:-t[1])[:4]
      if a in scp:continue
      stA=sum(1 for i in r['st'] if i in PA)
      best.append((stA,ri,r['radj'],r['nor'],round(a[0],1),round(a[1],1),round(b[0],1),round(b[1],1),'ST' if b in stp else 'SC' if b in scp else 'GEN'))
  from collections import Counter
  print(o,Counter(x[0] for x in best)); print(sorted(best)[:5])
