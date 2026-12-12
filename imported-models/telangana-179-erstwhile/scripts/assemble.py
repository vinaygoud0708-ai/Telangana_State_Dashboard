import geopandas as gpd, numpy as np, json, pickle, glob, networkx as nx, random, itertools
from shapely.ops import unary_union
from collections import Counter
U=gpd.read_file('/tmp/w/units.gpkg'); E=json.load(open('/tmp/w/adj.json'))
POP=U['pop'].values; SCp=U.sc.values; STp=U.st.values; ND=U.nd.values; ED=U.ed.values
G=nx.Graph(); G.add_nodes_from(range(len(U)))
for a,b,l in E: G.add_edge(a,b,L=l/1000)
SEATS={'Adilabad':14,'Hyderabad':20,'Karimnagar':19,'Khammam':13,'Mahbubnagar':21,'Medak':16,'Nalgonda':18,'Nizamabad':13,'Rangareddy':27,'Warangal':18}
STATE=POP.sum()
def load(e):
    out=[]
    for f in glob.glob(f'/tmp/w/g_{e}_*.pkl'):
        for s,P in pickle.load(open(f,'rb')): out.append((s,P))
    return out
def pscore(e,s,k): return s['cut']/k+20*s['cross']+200*s['dev']
cands={}
for e in SEATS:
    if e in ('Adilabad','Rangareddy'): continue
    L=load(e); avg=POP[ED==e].sum()/SEATS[e]
    L=[(s,P) for s,P in L if max(abs(POP[S].sum()/avg-1) for S in P)<=0.10]
    L.sort(key=lambda t:pscore(e,t[0],SEATS[e])); cands[e]=[P for s,P in L]
    print(e,len(L))
# Rangareddy = combine blocks
A=load('RR-Vikarabad'); B=load('RR-rest'); avg=POP[ED=='Rangareddy'].sum()/27
A=[P for s,P in sorted(A,key=lambda t:pscore('',t[0],5)) if max(abs(POP[S].sum()/avg-1) for S in P)<=0.10]
B=[P for s,P in sorted(B,key=lambda t:pscore('',t[0],22)) if max(abs(POP[S].sum()/avg-1) for S in P)<=0.10]
print('RR blocks',len(A),len(B))
cands['Rangareddy']=[a+b for a in A[:5] for b in B[:5]]
# Adilabad fixed
ADB=json.load(open('/tmp/w/adb04.json'))
name2u={U.en[i]:i for i in range(len(U)) if ED[i]=='Adilabad'}
SPLITMAP={'NRWA':'Nirmal Rural','NRWR':'Nirmal Rural','NRE':'Nirmal Rural','SOA':'Soan','SOR':'Soan','ASH':'Mudhole','MUR':'Mudhole'}
pickle.dump(dict(cands=cands,ADB=ADB),open('/tmp/w/cands.pkl','wb'))
