import geopandas as gpd, json, pickle, sys
from collections import defaultdict
u=gpd.read_file('out/units.gpkg'); E=json.load(open('out/adj.json'))['edges']
S=35003674/182
LO,HI=0.80*S,1.20*S
K={'Adilabad':4,'Kumurambheem Asifabad':3,'Mancherial':4,'Nirmal':4}
nb=defaultdict(set)
for i,j,L in E: nb[i].add(j); nb[j].add(i)
pop=u['pop'].to_dict()
def comps(nodes):
    nodes=set(nodes); out=[]
    while nodes:
        s=nodes.pop(); st=[s]; c={s}
        while st:
            x=st.pop()
            for y in nb[x]:
                if y in nodes: nodes.remove(y); c.add(y); st.append(y)
        out.append(c)
    return out
def feasible(rem,k):
    # each component must hold integer seats
    tot=0
    for c in comps(rem):
        p=sum(pop[x] for x in c)
        kk=round(p/S)
        ok=False
        for kc in range(max(1,int(p//HI)),int(p//LO)+1):
            if kc*LO<=p<=kc*HI: ok=True;break
        if not ok: return False
    return True
def connected_subsets(root,allowed,cap):
    # enumerate connected sets containing root within allowed, pop<=cap
    res=[]
    def rec(cur,p,frontier,excluded):
        res.append((frozenset(cur),p))
        fr=sorted(frontier)
        ex=set(excluded)
        for idx,v in enumerate(fr):
            if p+pop[v]<=cap:
                nf=(set(fr[idx+1:])|{w for w in nb[v] if w in allowed and w not in cur and w not in ex})-{v}
                nf-=ex
                rec(cur|{v},p+pop[v],nf,ex|set(fr[:idx])|{v})
            ex.add(v)
    rec({root},pop[root],{w for w in nb[root] if w in allowed},set())
    return res
def partitions(nodes,k):
    if k==1:
        p=sum(pop[x] for x in nodes)
        if LO<=p<=HI and len(comps(nodes))==1: yield [frozenset(nodes)]
        return
    r=min(nodes)
    for s,p in connected_subsets(r,nodes,HI):
        if p<LO: continue
        rem=nodes-s
        if not feasible(rem,k-1): continue
        for rest in partitions(rem,k-1): yield [s]+rest
res={}
for d,k in K.items():
    nodes=set(u.index[u.District==d])
    P=list(partitions(nodes,k))
    # dedupe
    P=list({frozenset(p):p for p in P}.values())
    print(d,len(P)); res[d]=P
pickle.dump(res,open('out/plans.pkl','wb'))
