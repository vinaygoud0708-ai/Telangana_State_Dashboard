from seatsC import *
import networkx as nx, pandas as pd, pickle, math
b=pd.read_csv('/mnt/project-files/adilabad-geography/mandal_borders.csv'); RK={'none':3,'weak':1.5,'medium':.5,'strong':0}
LC={}
for r in b.itertuples(): LC[frozenset((r.a,r.b))]=min(LC.get(frozenset((r.a,r.b)),9),RK[r.link])
LC[frozenset(('Mudhole','Lokeshwaram'))]=1.5
NMAP={'Bhoraj + Jainad + Sathnala':'Jainad','Boath + Sonala':'Boath','Kaddampeddur':'Kaddam'}
bn=set(b.a)|set(b.b)
def nm(m):
    m=base(m); 
    if m in bn: return m
    for k,v in NMAP.items():
        if m==k and v in bn: return v
    return m
def mem(m):
    m=base(m)
    if m=='Bhoraj + Jainad + Sathnala': return ['Bhoraj','Jainad','Sathnala']
    if m=='Boath + Sonala': return ['Boath','Sonala']
    return [m]
def roadcost(ms):
    ms=[m for m in ms if not G[m].is_empty]
    W=nx.Graph(); W.add_nodes_from(ms)
    for i,x in enumerate(ms):
        for y in ms[i+1:]:
            if G[x].buffer(30).intersects(G[y]) and not {base(x),base(y)}=={'Basar','Tanoor'}:
                W.add_edge(x,y,w=min(LC.get(frozenset((p,q)),3) for p in mem(x) for q in mem(y)))
    if 'Mudhole (Ashta)' in [*ms, *[]] or False: pass
    if 'Basar' in ms and 'Lokeshwaram' in ms and 'Mudhole' not in ms: W.add_edge('Basar','Lokeshwaram',w=1.5)
    if not nx.is_connected(W): return 99,[]
    T=nx.minimum_spanning_tree(W,weight='w'); bad=[(a,c) for a,c,d in T.edges(data=True) if d['w']>=3]
    return sum(d['w'] for *_,d in T.edges(data=True)),bad
R={}
for c in PLANS:
    S=seatsP(c)
    st3,sc3=reserve(S,3,3); st2,sc2=reserve(S,2,2)
    A=nx.Graph()
    for i in range(14):
        for j in range(i+1,14):
            if S[i]['geom'].buffer(50).intersects(S[j]['geom']): A.add_edge(i,j)
    adj3=[(i,j) for i in sc3 for j in sc3 if i<j and A.has_edge(i,j)]
    adj2=[(i,j) for i in sc2 for j in sc2 if i<j and A.has_edge(i,j)]
    for s in S: s['road'],s['noroad']=roadcost(s['mandals'])
    rk=sorted(range(14),key=lambda k:-S[k]['sc']/S[k]['pop'])
    pcs={}
    for pc in (1,2):
        ks=[k for k in range(14) if S[k]['pc']==pc]; p=sum(S[k]['pop'] for k in ks)
        pcs[pc]=(p,sum(S[k]['sc'] for k in ks)/p*100,sum(S[k]['st'] for k in ks)/p*100,[sum(S[k]['v'][i]*S[k]['pop'] for k in ks)/p for i in (0,1)])
    R[c]=dict(S=S,st3=st3,sc3=sc3,st2=st2,sc2=sc2,adj3=adj3,adj2=adj2,amr_scrank=rk.index(0)+1,cross=sum(len(s['dists'])>1 for s in S),
              b23=sum(s['v'][0]>0 for s in S),b24=sum(s['v'][1]>0 for s in S),road=sum(s['road'] for s in S),noroad=sum(len(s['noroad']) for s in S),pcs=pcs,
              maxdev=max(abs(s['pop']/AVG-1)*100 for s in S))
    print(c,'AMR',S[0]['pop'],round(S[0]['sc']/S[0]['pop']*100,2),'rank',rk.index(0)+1,[round(x,1) for x in S[0]['v']],'ST3',[S[k]['name'] for k in st3],'SC3',[S[k]['name'] for k in sc3],'SC2',[S[k]['name'] for k in sc2],'ST2',[S[k]['name'] for k in st2],
      'adj3',[(S[i]['name'],S[j]['name']) for i,j in adj3],'adj2',adj2,'cross',R[c]['cross'],'bjp',R[c]['b23'],R[c]['b24'],'road',round(R[c]['road'],1),'noroad',[(S[k]['name'],S[k]['noroad']) for k in range(14) if S[k]['noroad']],'maxdev',round(R[c]['maxdev'],1),{k:(round(v[1],1),round(v[2],1),[round(x,1) for x in v[3]]) for k,v in pcs.items()})
    print('  3rd/4th SC', [(S[k]['name'],round(S[k]['sc']/S[k]['pop']*100,2)) for k in rk[:5]])
pickle.dump({c:{k:v for k,v in r.items()} for c,r in R.items()},open('R.pkl','wb'))
