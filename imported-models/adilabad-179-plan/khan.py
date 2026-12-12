import geopandas as gpd, json, itertools, networkx as nx
u=gpd.read_file('/tmp/w/out/units2.gpkg'); E=json.load(open('/tmp/w/out/adj2.json'))['edges']
I={l:i for i,l in enumerate(u.label)}; POP=u['pop'].tolist(); SC=u.sc.tolist(); ST=u.st.tolist(); L=u.label.tolist()
G=nx.Graph(); G.add_nodes_from(range(len(u))); G.add_edges_from((a,b) for a,b,_ in E)
AVG=35003674/179; lo,hi=AVG*.9,AVG*1.1; PLO,PHI=7*lo,7*hi
T=sum(POP); TSC=sum(SC)
ADB=set(u.index[u.District=='Adilabad']); ASF=set(u.index[u.District=='Kumurambheem Asifabad'])
optK=['Utnur','Sirpur U','Lingapur','Inderavelly','Sirikonda','Jainoor','Narnoor','Tiryani']
optKN=['Kaddampeddur','Dasturabad','Pembi','Mamda','Jannaram']
Mopt=['Kasipet','Tandur','Bellampalle','Bheemini','Kannepalli','Dandepalle','Vemanpalle','Nennel']
out=[]
for k1 in range(0,4):
  for K in itertools.combinations(optK,k1):
    for k2 in range(0,6):
      for KN in itertools.combinations(optKN,k2):
        seat={I['Khanapur']}|{I[m] for m in K+KN}
        p=sum(POP[n] for n in seat)
        if not lo<=p<=hi: continue
        if not nx.is_connected(G.subgraph(seat)): continue
        sst=sum(ST[n] for n in seat)/p*100
        if sst<30: continue
        for k3 in range(0,4):
          for M in itertools.combinations(Mopt,k3):
            R1=(ADB|ASF|{I[m] for m in M})-seat
            p1=sum(POP[n] for n in R1)
            if not (PLO<=p1<=PHI and PLO<=T-p1<=PHI): continue
            if not nx.is_connected(G.subgraph(R1)): continue
            R2=set(range(len(u)))-R1
            if not nx.is_connected(G.subgraph(R2)): continue
            st1=sum(ST[n] for n in R1)/p1*100; sc2=(TSC-sum(SC[n] for n in R1))/(T-p1)*100
            out.append((st1,sc2,sst,p,K+KN,M,p1))
print(len(out))
out.sort(key=lambda r:-r[0])
seen=set()
for r in out[:400]:
    key=(round(r[0],1),round(r[1],1))
    if key in seen: continue
    seen.add(key)
    if len(seen)>15: break
    print(f"ST-PC {r[0]:.1f}% | gen-PC SC {r[1]:.1f}% | Khanapur seat ST {r[2]:.1f}% pop {r[3]:,} = Khanapur+{list(r[4])} | Mancherial to ST PC {list(r[5])}")
