import sys, pickle, json; sys.path.insert(0,'/mnt/project-files/adilabad-179-plan/d33/d33-04/state10'); from beam import *
F=json.load(open('/mnt/project-files/adilabad-computer-maps/f20units.json'))
FM={'Kaddam Peddur':'Kaddampeddur','Lokeswaram':'Lokeshwaram','Mamada':'Mamda','Nirmal U':'Nirmal'}
P=lambda S:sum(N[n]['pop'] for n in S); SCp=lambda S:sum(N[n]['sc'] for n in S)/max(1,P(S))
def cut(S,A,dst): return sum(1 for n in S for m in g[n] if m not in S and A[m]!=dst)
def votes(A,s):
    ns=[n for n in N if A[n]==s]; p=P(ns); out=[]
    for y in ('y23','y24'):
        f=lambda n:F[FM.get(N[n]['mandal'],N[n]['mandal'])][y]
        out.append(sum((f(n)[2]-max(f(n)[0],f(n)[1]))*N[n]['pop'] for n in ns)/p)
    return out
TK=float(sys.argv[1]); AB=float(sys.argv[2])
def run(var):
    A=dict((n,N[n]['seat0']) for n in N)
    R1=beam(A,'TWN','KHN',{'Soan','Nirmal Rural'},TK-161284,TK-161284+1500,key=lambda S:(-SCp(S)+0.004*cut(S,A,'KHN')),W=300)
    for n in R1[0]: A[n]='KHN'
    if var==1:
        for n in N:
            if N[n]['mandal']=='Dilawarpur': A[n]='TWN'
    pop,_,_=tot(A); need=TK-pop['TWN']
    R2=beam(A,'AMR','TWN',{'Sarangapur'} if var==1 else {'Sarangapur','Dilawarpur'},need,need+1500,key=lambda S:(-SCp(S)+0.006*cut(S,A,'TWN')),W=400,maxk=60)
    for n in R2[0]: A[n]='TWN'
    for n in N:
        if N[n]['mandal']=='Kubeer' and A[n]=='BHA': A[n]='AMR'
    pop,_,_=tot(A); need=AB-pop['AMR']; hi=pop['BHA']-AB
    R3=beam(A,'BHA','AMR',{'Bhainsa','Tanoor','Mudhole'},need,min(hi,need+1500),key=lambda S:(SCp(S)+0.006*cut(S,A,'AMR')),W=300)
    for n in R3[0]: A[n]='AMR'
    return A
out={}
for var in (1,2):
    A=run(var); pop,sc,st=tot(A); out[var]=A
    print('VAR',var,{s:(pop[s],round((pop[s]/ST-1)*100,2),round(sc[s]/pop[s]*100,2),round(st[s]/pop[s]*100,2)) for s in ['AMR','BHA','TWN','KHN']}, 'conn',all(nx.is_connected(g.subgraph([n for n in N if A[n]==s])) for s in ['AMR','BHA','TWN','KHN']))
    print('  AMR BJP lead approx 2023/2024',[round(x,1) for x in votes(A,'AMR')])
    mv=collections.defaultdict(list)
    for n in N:
        if A[n]!=N[n]['seat0']: mv[(N[n]['mandal'],N[n]['seat0'],A[n])].append(n[1])
    for k,v in mv.items(): print('  ',k,len(v),sum(N[(k[0],x)]['pop'] if (k[0],x) in N else 0 for x in v),sorted(v))
pickle.dump(out,open(f'/tmp/rc/var_{int(TK)}_{int(AB)}.pkl','wb'))
