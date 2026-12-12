import sys,os,io,contextlib; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    from seatsC import *
os.chdir('/tmp/w/n4s')
import pickle
U0=[m for m in L if DIST.get(m)=='Nirmal' and not m.startswith('Mudhole (') and not m.startswith('Soan (')]
TOT=sum(POP[m] for m in U0); AV=TOT/4; LO,HI=AV*0.9,AV*1.1
adj0={}
for i,a in enumerate(U0):
    for b in U0[i+1:]:
        if {a,b}=={'Basar','Tanoor'}: continue
        if G[a].buffer(30).intersects(G[b].buffer(30)): adj0.setdefault(a,set()).add(b); adj0.setdefault(b,set()).add(a)
OUT=[]
for X in U0:
    U=[m for m in U0 if m!=X]+[X+'#1',X+'#2']
    base=lambda u:u.split('#')[0]
    A={u:set() for u in U}
    for u in U:
        for v in U:
            if u!=v and base(v) in adj0.get(base(u),set()): A[u].add(v)
    A[X+'#1'].discard(X+'#2'); A[X+'#2'].discard(X+'#1')
    PX=POP[X]
    def rng(S):
        f=sum(POP[base(u)] for u in S if '#' not in u); h=any('#' in u for u in S)
        return f,f+(PX if h else 0)
    seen=set(); good=[]
    def grow(S):
        k=frozenset(S)
        if k in seen: return
        seen.add(k)
        if X+'#1' in S and X+'#2' in S: return
        lo,hi=rng(S)
        if lo>HI: return
        if hi>=LO and not (('Basar' in S)!=('Mudhole' in S)): good.append(k)
        for n in set().union(*[A[x] for x in S])-S: grow(S|{n})
    for u in U: grow({u})
    idx={u:i for i,u in enumerate(U)}; full=frozenset(U)
    def rec(rem,acc):
        if not rem: OUT.append((X,acc)); return
        f=min(rem,key=lambda x:idx[x])
        for g in good:
            if f in g and g<=rem: rec(rem-g,acc+[g])
    n0=len(OUT); rec(full,[])
    # feasibility of f
    keep=[]
    for x,P in OUT[n0:]:
        sa=[s for s in P if X+'#1' in s][0]; sb=[s for s in P if X+'#2' in s][0]
        fa=rng(sa)[0]; fb=rng(sb)[0]
        if any(not ('#' in ''.join(s)) and not (LO<=rng(s)[0]<=HI) for s in P): continue
        lo=max(LO-fa,PX-(HI-fb),0); hi=min(HI-fa,PX-(LO-fb),PX)
        if lo<=hi: keep.append((x,P,lo,hi))
    del OUT[n0:]; OUT.extend(keep)
    print(X,len(keep))
pickle.dump((OUT,LO,HI),open('split.pkl','wb'))
