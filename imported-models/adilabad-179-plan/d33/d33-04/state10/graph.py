import pickle, networkx as nx, collections
D=pickle.load(open('/tmp/rc/cells.pkl','rb')); V,P,C,G=D['V'],D['P'],D['C'],D['G']
MAPN={'Kaddam Peddur':'Kaddampeddur','Lokeswaram':'Lokeshwaram','Mamada':'Mamda','Nirmal U':'Nirmal'}
KUB9={'Antharni','Bakot','Chondi','Khasra','Kupti','Malegaon','Pangra','Rajura','Sowna'}
MAM11={'Ananthpet','Bandal Khanapur','Dimmadurthy','Kamal Kote','Koratikal','Kotha Lingampalle (R.C)','Kotha Timbareni (R.C)','Naldurthi','Ponkal','Potharam','Venkatapur'}
SEAT={'Dilawarpur':'AMR','Sarangapur':'AMR','Narsapur G':'AMR','Kuntala':'AMR','Lokeswaram':'AMR','Kubeer':'AMR','Bhainsa':'BHA','Tanoor':'BHA','Mudhole':'BHA','Basar':'BHA',
'Nirmal U':'TWN','Nirmal Rural':'TWN','Soan':'TWN','Mamada':'TWN','Khanapur':'KHN','Kaddam Peddur':'KHN','Dasturabad':'KHN','Pembi':'KHN','Laxmanchanda':'KHN'}
def seat0(k):
    m,v=k
    if m=='Kubeer' and v in KUB9: return 'BHA'
    if m=='Mamada' and v in MAM11: return 'KHN'
    return SEAT[m]
N={}  # node -> dict(pop,sc,st,mandal,geom,pinned,seat0,vills)
for k,r in V.items():
    m=k[0]
    if m=='Nirmal U':
        n=('Nirmal U','TOWN'); d=N.setdefault(n,dict(pop=0,sc=0,st=0,mandal=m,geom=G['Nirmal'],pinned=True,seat0='TWN',vills=[]))
    elif k in C:
        n=k; d=N.setdefault(n,dict(pop=0,sc=0,st=0,mandal=m,geom=C[k],pinned=False,seat0=seat0(k),vills=[]))
    else: continue
    d['pop']+=r['TOT_P'] or 0; d['sc']+=r['P_SC'] or 0; d['st']+=r['P_ST'] or 0; d['vills'].append(k[1])
# unmatched -> HQ node of mandal in same seat (largest matched village with same seat0)
for k,r in V.items():
    if k in C or k[0]=='Nirmal U': continue
    s=seat0(k); cand=[n for n in N if N[n]['mandal']==k[0] and N[n]['seat0']==s]
    hq=max(cand,key=lambda n:N[n]['pop']); d=N[hq]; d['pop']+=r['TOT_P'] or 0; d['sc']+=r['P_SC'] or 0; d['st']+=r['P_ST'] or 0; d['vills'].append(k[1]+' *'); d['pinned']=True
# pin each mandal's largest node
for m in set(d['mandal'] for d in N.values()):
    for s in set(N[n]['seat0'] for n in N if N[n]['mandal']==m):
        hq=max([n for n in N if N[n]['mandal']==m and N[n]['seat0']==s],key=lambda n:N[n]['pop']); N[hq]['pinned']=True
g=nx.Graph(); g.add_nodes_from(N)
L=list(N)
for i,a in enumerate(L):
    ga=N[a]['geom'].buffer(60)
    for b in L[i+1:]:
        if ga.intersects(N[b]['geom']): g.add_edge(a,b)
tot=collections.Counter(); sc=collections.Counter()
for n,d in N.items(): tot[d['seat0']]+=d['pop']; sc[d['seat0']]+=d['sc']
print({s:(tot[s],round(sc[s]/tot[s]*100,2)) for s in tot}, len(N), g.number_of_edges(), nx.is_connected(g))
pickle.dump((N,g),open('/tmp/rc/graph.pkl','wb'))
