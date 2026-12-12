import sys,os; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from seatsC import *
os.chdir('/tmp/w/n4s')
import pickle, itertools
U=[m for m in L if DIST.get(m)=='Nirmal' and not m.startswith('Mudhole (') and not m.startswith('Soan (')]
TOT=sum(POP[m] for m in U); AV=TOT/4; LO,HI=AV*0.9,AV*1.1
A={m:set() for m in U}
for i,a in enumerate(U):
    for b in U[i+1:]:
        if {a,b}=={'Basar','Tanoor'}: continue
        if G[a].buffer(30).intersects(G[b].buffer(30)): A[a].add(b); A[b].add(a)
idx={m:i for i,m in enumerate(U)}
# enumerate connected subsets in band
seen=set(); good=[]
def grow(S,p):
    key=frozenset(S)
    if key in seen: return
    seen.add(key)
    if p>HI: return
    if p>=LO: good.append(key)
    nb=set().union(*[A[x] for x in S])-S
    for n in nb: grow(S|{n},p+POP[n])
for m in U: grow({m},POP[m])
print('subsets',len(good),'band',round(LO),round(HI))
good=[g for g in good if not (('Basar' in g)!=('Mudhole' in g))]
full=frozenset(U); parts=[]
gs=set(good)
first=sorted(U)[0]
def rec(rem,acc):
    if not rem:
        parts.append(acc); return
    f=min(rem,key=lambda x:idx[x])
    for g in good:
        if f in g and g<=rem: rec(rem-g,acc+[g])
rec(full,[])
print('partitions',len(parts))
pickle.dump((U,parts),open('parts.pkl','wb'))
