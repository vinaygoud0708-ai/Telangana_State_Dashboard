import sys; sys.path.insert(0,'/tmp/w/nat')
from nat2 import *
UA.discard((I['Basar'],I['Tanoor'])); UA.discard((I['Tanoor'],I['Basar']))
K={'Adilabad':4,'Kumurambheem Asifabad':3,'Mancherial':4,'Nirmal':4}
def enum(d):
    U=[i for i in range(len(L)) if DI[i]==d]; k=K[d]; tot=sum(POP[i] for i in U); avg=tot/k; LO,HI=avg*.9,avg*1.1
    N={i:{j for j in U if (i,j) in UA} for i in U}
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
    def feas(p): return any(kk*LO<=p<=kk*HI for kk in range(1,k+1))
    def subsets(root,avail):
        res=[]
        def ext(S,es,pop,excl):
            if pop>HI: return
            if pop>=LO: res.append(frozenset(S))
            es=set(es)
            while es:
                w=es.pop()
                if pop+POP[w]>HI: excl=excl|{w}; continue
                ne=es|{y for y in N[w] if y in avail and y not in S and y not in excl and y not in es}
                ext(S|{w},ne,pop+POP[w],excl|{w}|es); excl=excl|{w}
        ext({root},{y for y in N[root] if y in avail},POP[root],{root}); return res
    order={u:i for i,u in enumerate(sorted(U,key=lambda i:GEO[i].centroid.x))}
    plans=[]; BA,MU=I['Basar'],I['Mudhole']
    def rec(avail,seats):
        if not avail: plans.append(tuple(seats)); return
        root=min(avail,key=lambda i:order[i])
        for S in subsets(root,avail):
            if BA in avail and MU in avail and (BA in S)!=(MU in S): continue
            rem=avail-S
            if all(feas(sum(POP[i] for i in c)) for c in comps(rem)): rec(rem,seats+[S])
    rec(set(U),[])
    return plans,avg
R={}
for d in K:
    P,avg=enum(d); sc=[]
    for p in P:
        c,inf=score(p)
        if c<90: sc.append((c,[tuple(sorted(s)) for s in p],inf))
    sc.sort(key=lambda r:r[0]); R[d]=(sc,avg); print(d,len(P),len(sc),round(avg),round((avg/AVG-1)*100,1))
pickle.dump(R,open('R.pkl','wb'))
