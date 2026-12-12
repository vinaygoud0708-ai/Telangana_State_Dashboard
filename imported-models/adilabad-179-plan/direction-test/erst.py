from core import *
import pickle,time,sys
sys.setrecursionlimit(10000)
us=list(range(len(N))); avg=sum(POP)/14; lo,hi=avg*.9,avg*1.1
F={'NE':(1,1),'NW':(0,1),'N':(.5,1),'SW':(0,0),'SE':(1,0)}
c=sys.argv[1]; xs=[PT[m].x for m in us]; ys=[PT[m].y for m in us]
cx=min(xs)+F[c][0]*(max(xs)-min(xs)); cy=min(ys)+F[c][1]*(max(ys)-min(ys)); dc=lambda m:math.hypot(PT[m].x-cx,PT[m].y-cy)
T0=time.time(); nodes=[0]
def dfs(rem,out):
    nodes[0]+=1
    if time.time()-T0>600: raise TimeoutError
    k=14-len(out)
    if k==1:
        return out+[sorted(rem,key=dc)] if lo<=sum(POP[m] for m in rem)<=hi and len(conn(rem))==1 else None
    start=min(rem,key=dc)
    cs=sorted(seats_with(start,rem,lo,hi),key=lambda S:(sum(dc(m) for m in S)/len(S),abs(sum(POP[m] for m in S)-avg)))
    for S in cs[:60]:
        if feasible_counts(rem-S,k-1,lo,hi):
            r=dfs(rem-S,out+[sorted(S,key=dc)])
            if r: return r
    return None
S=dfs(frozenset(us),[]); print(c,time.time()-T0,nodes)
for s in S: print(sum(POP[m] for m in s),', '.join(N[m] for m in s))
pickle.dump(S,open(f'erst_{c}.pkl','wb'))
