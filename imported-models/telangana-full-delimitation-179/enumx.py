import sys,pickle,json
sys.argv=[sys.argv[0]]+sys.argv[1:]
from engine import *
SU=json.load(open('/tmp/fd/seatsU.json'))
def enum(d,cap=50000):
    nodes=[i for i in range(len(U)) if ND[i]==d]; k=SU[d]; H=G.subgraph(nodes)
    avg=POP[nodes].sum()/k; B=float(__import__("os").environ.get("BAND","0.10")); lo,hi=(1-B)*avg,(1+B)*avg
    idx={n:j for j,n in enumerate(nodes)}
    subs=set()
    def ext(S,ext_set,v,p):
        if lo<=p<=hi: subs.add(frozenset(S))
        ext_set=set(ext_set)
        while ext_set:
            w=ext_set.pop()
            if p+POP[w]>hi: continue
            new=ext_set|{x for x in H[w] if idx[x]>idx[v] and x not in S and all(x not in H[s] for s in S) }
            ext(S|{w},new,v,p+POP[w])
    for v in nodes:
        ext({v},{x for x in H[v] if idx[x]>idx[v]},v,POP[v])
    subs=list(subs)
    by={n:[s for s in subs if n in s] for n in nodes}
    res={}
    def dfs(cov,chosen):
        if len(res)>=cap: return
        if len(chosen)==k:
            if len(cov)==len(nodes):
                P=[sorted(s) for s in chosen]; res[tuple(sorted(tuple(p) for p in P))]=score(P,avg,H)
            return
        rem=[n for n in nodes if n not in cov]
        if not rem: return
        n=min(rem,key=lambda n:len(by[n]))
        for s in by[n]:
            if s.isdisjoint(cov): dfs(cov|s,chosen+[s])
    dfs(frozenset(),[])
    return res,len(subs)
d=sys.argv[1]; res,ns=enum(d)
pickle.dump(res,open(f'/tmp/fd/e_{d.replace(" ","_")}.pkl','wb'))
print(d,SU[d],'subs',ns,'parts',len(res))
