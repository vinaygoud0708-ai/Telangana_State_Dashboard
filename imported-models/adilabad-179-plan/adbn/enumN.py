from score import *
import sys
sys.setrecursionlimit(10000)
LO,HI=AVG*0.9,AVG*1.1
side=sys.argv[1]
DS={'A':('Adilabad','Nirmal'),'B':('Kumurambheem Asifabad','Mancherial')}[side]
U=[i for i in range(len(L)) if DI[i] in DS]
print(side,len(U),sum(POP[i] for i in U)/AVG)
MINL=int(sys.argv[2]) if len(sys.argv)>2 else 1
N={i:set() for i in U}
for k,v in LINK.items():
    if v>=MINL:
        a,b=tuple(k)
        if a in N and b in N: N[a].add(b); N[b].add(a)
def comps(rem):
    rem=set(rem); out=[]
    while rem:
        s=rem.pop(); st=[s]; c={s}
        while st:
            x=st.pop()
            for y in N[x]:
                if y in rem: rem.discard(y); c.add(y); st.append(y)
        out.append(c)
    return out
def feas(p): 
    k=max(1,round(p/AVG))
    return any(kk*LO<=p<=kk*HI for kk in (k-1,k,k+1) if kk>=1)
def subsets(root,avail):
    # enumerate connected subsets containing root within band, using ESU-like
    res=[]
    def ext(S,ext_set,pop,excl):
        if pop>HI: return
        if pop>=LO: res.append(frozenset(S))
        ext_set=set(ext_set)
        while ext_set:
            w=ext_set.pop()
            if pop+POP[w]>HI: excl=excl|{w}; continue
            newext=ext_set|{y for y in N[w] if y in avail and y not in S and y not in excl and y not in ext_set}
            ext(S|{w},newext,pop+POP[w],excl|{w}|ext_set)
            excl=excl|{w}
    ext({root},{y for y in N[root] if y in avail},POP[root],{root})
    return res
order={u:i for i,u in enumerate(sorted(U,key=lambda i:(GEO[i].centroid.x)))}
plans=[]
BA,MU=I['Basar'],I['Mudhole']
def rec(avail,seats):
    if not avail: plans.append(tuple(seats)); return
    root=min(avail,key=lambda i:order[i])
    for S in subsets(root,avail):
        if (BA in S)!=(MU in S) and (BA in avail and MU in avail): continue
        rem=avail-S
        if all(feas(sum(POP[i] for i in c)) for c in comps(rem)):
            rec(rem,seats+[S])
rec(set(U),[])
print('plans',len(plans))
pickle.dump(plans,open(f'N{side}{MINL}.pkl','wb'))
