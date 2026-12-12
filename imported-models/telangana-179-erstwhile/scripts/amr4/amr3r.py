import pickle,csv,sys,networkx as nx
FIX={'Gudihatnoor':'Gudihathnur','Jainath':'Jainad','Bheempur':'Bheempoor','Bazarhatnoor':'Bazarhathnoor','Utnoor':'Utnur','Mamada':'Mamda','Nirmal U':'Nirmal','Kaddam Peddur':'Kaddampeddur','Dandepally':'Dandepalle','Dahegoan':'Dahegaon','Penchicalpet':'Penchikalpet','Sirpur (T)':'Sirpur T','Koutala':'Kouthala','Vemanpally':'Vemanpalle','Kannepally':'Kannepalli','Kotapally':'Kotapalle','Bellampally':'Bellampalle','Lokeswaram':'Lokeshwaram'}
MEM={'AMRcore':['Nirmal Rural','Dilawarpur','Sarangapur','Narsapur G'],'Mudhole+Basar':['Mudhole','Basar']}
C={'strong':0,'medium':.5,'weak':1.5,'none':3}
L={}
for r in csv.DictReader(open('/mnt/project-files/adilabad-geography/mandal_borders.csv')): L[frozenset((r['a'],r['b']))]=C.get(r['link'],3)
L[frozenset(('Mudhole','Lokeshwaram'))]=1.5
def g(n): return MEM.get(n,[FIX.get(n,n)])
def ec(a,b): return min([L.get(frozenset((x,y)),9) for x in g(a) for y in g(b)])
K=pickle.load(open('/tmp/w/a2_units.pkl','rb')); H=nx.Graph(K['edges'])
out=pickle.load(open(f'/tmp/w/a3_out_{sys.argv[1]}.pkl','rb'))
for o in out:
    tot=0;nn=0
    for s in o['seats']:
        S=H.subgraph(s['u']).copy()
        for a,b,d in S.edges(data=True): d['w']=ec(a,b)
        T=nx.minimum_spanning_tree(S,weight='w'); w=[d['w'] for a,b,d in T.edges(data=True)]
        s['road']=sum(w); s['nor']=sum(1 for x in w if x>=3); tot+=sum(w); nn+=s['nor']
    o['road']=tot; o['nor']=nn
out.sort(key=lambda o:(o['radj'],o['nor'],o['road'],-o['margin']))
pickle.dump(out,open(f'/tmp/w/a3_rank_{sys.argv[1]}.pkl','wb'))
from collections import Counter
print(sys.argv[1],'valid',len(out),'radj',sorted(Counter(o['radj'] for o in out).items()))
for o in out[:int(sys.argv[2])]:
    print('=== radj',o['radj'],'noroad',o['nor'],'road %.1f'%o['road'],'AMR PC ST %.1f SC %.1f'%o['a'],'other ST %.1f SC %.1f'%o['b'],o['bres'],'margin %.2f'%o['margin'])
    for i,s in enumerate(o['seats']):
        tag='ST' if i in o['st'] else 'SC' if i in o['sc'] else '--'
        print('  ',tag,'A' if i in o['PA'] else 'B',int(s['pop']),'%+.1f'%(s['pop']/195802.8*100-100),round(s['scp'],1),round(s['stp'],1),s['nor'],sorted(s['u']))
