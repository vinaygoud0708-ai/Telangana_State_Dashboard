from score import *
import pickle, itertools
P=pickle.load(open('NB0.pkl','rb'))
KAG=frozenset(I[m] for m in ['Kouthala','Sirpur T','Chintalamanepally','Kagaznagar'])
MNC=frozenset(I[m] for m in ['Hajipur','Mancherial','Naspur'])
# west seats SC/ST of other-13 west for ranking (SC% max 16.9, ST max 41.4,33.3,33.3)
WSC=[15.6,16.9,11.7,15.4,15.7,14.0,12.8]; WST=[9.3,11.9,7.9,33.3,33.3,10.7,41.4]
def ev(pl):
    S=[seatinfo(s) for s in pl]
    if not all(x['one'] for x in S): return None
    sc=[x['sc']*100 for x in S]; st=[x['st']*100 for x in S]
    allsc=WSC+sc; allst=WST+st
    o=sorted(range(14),key=lambda i:-allsc[i]); sc2,sc3=o[:2],o[:3]
    if any(i<7 for i in sc3): return None
    adj=lambda i,j:S[i-7]['geom'].buffer(50).intersects(S[j-7]['geom'])
    if any(adj(i,j) for i,j in itertools.combinations(sc3,2)): return None
    o2=sorted(range(14),key=lambda i:-allst[i])
    noroad=sum(not x['road'] for x in S); noweak=sum(not x['weak'] for x in S)
    cross=sum(x['nd']>1 for x in S); dev=max(abs(x['pop']/AVG-1) for x in S)
    cost=noweak*3+noroad*1+cross*1+sum(1-x['pp'] for x in S)*2
    return dict(cost=cost,noroad=noroad,noweak=noweak,cross=cross,sc=sc,st=st,sc3=sc3,st3=o2[:3],dev=dev,margin=allsc[o[2]]-allsc[o[3]])
R1=[];R2=[]
for pl in P:
    e=ev(pl)
    if e is None: continue
    if KAG in pl and MNC in pl: R1.append((e['cost'],pl,e))
    R2.append((e['cost'],pl,e))
R1.sort(key=lambda x:x[0]); R2.sort(key=lambda x:x[0])
print('with Kag+Mnc & SC rule',len(R1),' any',len(R2))
for c,pl,e in R1[:6]+[None]+R2[:6]:
    if c is None and pl is None: print('---'); continue
    if pl is None: continue
    print(round(c,2),{k:e[k] for k in ['noroad','noweak','cross','dev','margin']})
    for s,x,y in zip(pl,e['sc'],e['st']): print('   ',[L[i] for i in s], seatinfo(s)['pop'], round(x,1), round(y,1))
pickle.dump((R1,R2),open('east5.pkl','wb'))
