import pickle,json,math,numpy as np,networkx as nx
from engine import U,G,POP,ND
import geopandas as gpd
exec(open('assign2.py').read().split("from collections import Counter")[0].split("C=pickle.load")[0])
C=pickle.load(open('C.pkl','rb')); SU=json.load(open('seatsU.json'))
src=open('assign2.py').read(); exec(src[src.index('PCS=['):src.index('from collections import Counter')])
def cscore(v): dev,cut,ms=v; return cut+15*ms+200*dev
choice={}
for t in 'NPSWLH': choice.update(pickle.load(open(f'sol_{t}.pkl','rb')))
for d in SU:
    if d not in choice:
        key,v=min(C[d][1].items(),key=lambda kv:cscore(kv[1]))
        pc=[i for i,(n,p) in enumerate(PCS) if d in p]; assert len(pc)==1
        choice[d]=([list(p) for p in key],[pc[0]]*len(key),v)
SC=U.sc.values; ST=U.st.values; CMn=U.cm.values; EN=U.en.values; KIND=U.kind.values
cen=U.to_crs(4326).geometry.centroid; LON=cen.x.values; LAT=cen.y.values
# district order
DO=[('Adilabad',532,['Kumuram Bheem Asifabad','Mancherial','Adilabad','Nirmal']),('Nizamabad',533,['Nizamabad','Kamareddy']),
('Karimnagar',534,['Jagitial','Peddapalli','Karimnagar','Rajanna Sircilla']),('Medak',535,['Siddipet','Medak','Sangareddy']),
('Hyderabad',536,['Hyderabad']),('Rangareddy',537,['Medchal Malkajgiri','Ranga Reddy','Vikarabad']),
('Mahbubnagar',538,['Narayanpet','Mahabubnagar','Wanaparthy','Jogulamba Gadwal','Nagarkurnool']),
('Nalgonda',539,['Yadadri Bhuvanagiri','Suryapet','Nalgonda']),
('Warangal',540,['Jayashankar Bhupalapally','Mulugu','Warangal','Hanumakonda','Jangoan']),
('Khammam',541,['Bhadradri Kothagudem','Mahabubabad','Khammam'])]
ACS=[];n=0
for par,code,L in DO:
    for d in L:
        P,lab,v=choice[d]; k=len(P)
        info=[]
        for j,p in enumerate(P):
            w=POP[p]; info.append(dict(units=p,pc=lab[j],lat=float((LAT[p]*w).sum()/w.sum()),lon=float((LON[p]*w).sum()/w.sum())))
        nr=max(1,round(math.sqrt(k))); info.sort(key=lambda a:-a['lat'])
        rows=[info[round(i*k/nr):round((i+1)*k/nr)] for i in range(nr)]
        seq=[]
        for i,r in enumerate(rows): seq+=sorted(r,key=lambda a:-a['lon'] if i%2==0 else a['lon'])
        avg=POP[[u for p in P for u in p]].sum()/k
        for a in seq:
            n+=1; p=a['units']; pop=POP[p].sum()
            big=max(p,key=lambda u:POP[u]); 
            ACS.append(dict(no=n,d=d,par=par,code=code,units=[int(u) for u in p],pc=a['pc'],pop=float(pop),sc=float(SC[p].sum()/pop*100),st=float(ST[p].sum()/pop*100),
               ddev=float(pop/avg-1)*100,sdev=float(pop/(POP.sum()/179)-1)*100,big=int(big),lat=a['lat'],lon=a['lon']))
assert n==179
# names
from collections import Counter
def nm(u): 
    e=EN[u]; return (CMn[u] if KIND[u] in('part','rest') else e).replace(' (outside GHMC)','').replace('(Urban)','Urban').strip()
for a in ACS: a['name']=nm(a['big'])
c=Counter(a['name'] for a in ACS)
for a in ACS:
    if c[a['name']]>1:
        others=sorted(a['units'],key=lambda u:-POP[u]); a['name']=EN[others[0]].replace(' (outside GHMC)','')
c=Counter(a['name'] for a in ACS)
for nme in [k for k,v in c.items() if v>1]:
    L=[a for a in ACS if a['name']==nme]
    for i,a in enumerate(L): a['name']=f"{nme}-{i+1}"
# reservations
P_=POP.sum(); scT=SC.sum(); stT=ST.sum()
nST=round(stT/P_*179); nSC=round(scT/P_*179)
stset=set(a['no'] for a in sorted(ACS,key=lambda a:-a['st'])[:nST])
# SC per district largest remainder on units SC
dsc={d:SC[ND==d].sum() for d in SU}; q=scT/nSC
b={d:int(dsc[d]//q) for d in SU}
for d in sorted(SU,key=lambda d:-(dsc[d]/q%1))[:nSC-sum(b.values())]: b[d]+=1
scset=set()
for d in SU:
    cands=sorted([a for a in ACS if a['d']==d and a['no'] not in stset],key=lambda a:-a['sc'])
    for a in cands[:b[d]]: scset.add(a['no'])
    if len(cands)<b[d]: print('SC shortfall',d)
for a in ACS: a['res']='ST' if a['no'] in stset else ('SC' if a['no'] in scset else 'GEN')
# PCs
PCo=[]
for i,(nme,parts) in enumerate(PCS):
    L=[a for a in ACS if a['pc']==i]; us=[u for a in L for u in a['units']]; pop=POP[us].sum()
    assert nx.is_connected(G.subgraph(us)),nme
    PCo.append(dict(i=i,name=nme,acs=[a['no'] for a in L],pop=float(pop),sc=float(SC[us].sum()/pop*100),st=float(ST[us].sum()/pop*100),first=min(a['no'] for a in L)))
PCo.sort(key=lambda p:p['first'])
for j,p in enumerate(PCo): p['no']=j+1
pst=set(p['no'] for p in sorted(PCo,key=lambda p:-p['st'])[:round(stT/P_*26)])
psc=set(p['no'] for p in sorted([p for p in PCo if p['no'] not in pst],key=lambda p:-p['sc'])[:round(scT/P_*26)])
for p in PCo: p['res']='ST' if p['no'] in pst else ('SC' if p['no'] in psc else 'GEN')
m={p['i']:p['no'] for p in PCo}
for a in ACS: a['pcno']=m[a['pc']]
print('ST',nST,'SC',nSC,sum(b.values()))
for p in PCo: print(p['no'],p['name'],p['res'],round(p['sc'],1),round(p['st'],1),p['acs'])
print(Counter(a['d'] for a in ACS if a['res']=='ST'))
print('maxdev', max(abs(a['ddev']) for a in ACS), [ (a['no'],a['d'],round(a['ddev'],1)) for a in ACS if abs(a['ddev'])>10])
json.dump(dict(ACS=ACS,PCO=PCo,b=b),open('final.json','w'),ensure_ascii=False)
