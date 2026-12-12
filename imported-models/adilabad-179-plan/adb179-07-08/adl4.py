from score import *
import sys, pickle, itertools, collections
LO,HI=AVG*0.9,AVG*1.1
NAMES=[l for l,d in zip(L,DI) if d=='Adilabad']+['Khanapur','Pembi','Kaddampeddur','Dasturabad']
U=[I[n] for n in NAMES]; print(len(U), sum(POP[i] for i in U))
N={i:set() for i in U}
for i,j in itertools.combinations(U,2):
    if GEO[i].buffer(30).intersects(GEO[j]): N[i].add(j); N[j].add(i)
exec(open('enumN.py').read().split('def comps')[1].join(['def comps','']) if False else '')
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
    k=max(1,round(p/AVG)); return any(kk*LO<=p<=kk*HI for kk in (k-1,k,k+1) if kk>=1)
def subsets(root,avail):
    res=[]
    def ext(S,ext_set,pop,excl):
        if pop>HI: return
        if pop>=LO: res.append(frozenset(S))
        ext_set=set(ext_set)
        while ext_set:
            w=ext_set.pop()
            if pop+POP[w]>HI: excl=excl|{w}; continue
            newext=ext_set|{y for y in N[w] if y in avail and y not in S and y not in excl and y not in ext_set}
            ext(S|{w},newext,pop+POP[w],excl|{w}|ext_set); excl=excl|{w}
    ext({root},{y for y in N[root] if y in avail},POP[root],{root}); return res
order={u:i for i,u in enumerate(sorted(U,key=lambda i:GEO[i].centroid.x))}
plans=[]
def rec(avail,seats):
    if not avail: plans.append(tuple(seats)); return
    root=min(avail,key=lambda i:order[i])
    for S in subsets(root,avail):
        rem=avail-S
        if all(feas(sum(POP[i] for i in c)) for c in comps(rem)): rec(rem,seats+[S])
rec(set(U),[]); print('plans',len(plans))
out=[]
for pl in plans:
    S=[seatinfo(s) for s in pl]
    if not all(x['one'] for x in S): continue
    cross=sum(x['nd']>1 for x in S); noroad=sum(not x['road'] for x in S); noweak=sum(not x['weak'] for x in S)
    out.append((noweak*3+noroad+cross+sum(1-x['pp'] for x in S)*2,cross,noweak,noroad,pl))
out.sort(key=lambda x:x[0]); print(len(out), collections.Counter(o[1] for o in out))
for o in out[:6]:
    print(round(o[0],2),'cross',o[1],'noweak',o[2],'noroad',o[3])
    for s in o[4]:
        x=seatinfo(s); print('   ',[L[i] for i in s],x['pop'],round(x['sc']*100,1),round(x['st']*100,1),x['road'],x['weak'])
pickle.dump(out,open('adl4.pkl','wb'))
