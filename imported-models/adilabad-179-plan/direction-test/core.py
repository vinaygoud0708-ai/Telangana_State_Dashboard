import json, geopandas as gpd, pandas as pd, math, sys
from shapely.ops import unary_union
D=json.load(open('/mnt/project-files/adilabad-dashboard/data.json'))
U=D['units']; N=[u['n'] for u in U]; IX={n:i for i,n in enumerate(N)}
POP=[u['p'] for u in U]; SC=[u['sc'] for u in U]; ST=[u['st'] for u in U]; MU=[u['mu'] for u in U]; DI=[u['d'] for u in U]
i=N.index('Naspur'); j=N.index('Mancherial'); tp,ts,tt,tm=POP[i]+POP[j],SC[i]+SC[j],ST[i]+ST[j],MU[i]+MU[j]
POP[i],SC[i],ST[i]=73617,16104,2272; POP[j],SC[j],ST[j]=tp-73617,ts-16104,tt-2272; MU[i]=tm*73617/tp; MU[j]=tm-MU[i]
U[i]['p']=POP[i]; U[j]['p']=POP[j]
ADJ={i:set() for i in range(len(U))}; ROAD={}
for e in D['adj']:
    a,b=e[0],e[1]; ADJ[a].add(b); ADJ[b].add(a); ROAD[(a,b)]=ROAD[(b,a)]=e[3]
# geometry
g=gpd.read_file('/mnt/project-files/adilabad-geography/data/units.gpkg')
MERGE={}
g['u']=g.name.map(lambda x:MERGE.get(x,x)); g=g.dissolve(by='u',aggfunc={'dist':'first'}).reset_index()
i=g.index[g.u=='Nirmal Rural'][0]; w,e=sorted(g.geometry[i].geoms,key=lambda p:p.area)
GEO={r.u:r.geometry for r in g.itertuples() if r.u!='Nirmal Rural'}; GEO['Nirmal Rural W']=w; GEO['Nirmal Rural E']=e
assert set(GEO)==set(N)
GM=[GEO[n] for n in N]; PT=[GEO[n].representative_point() for n in N]
def vote(ms):
    p=sum(POP[m] for m in ms)
    a=[sum(U[m]['v23'][k]*POP[m] for m in ms)/p for k in range(3)]; b=[sum(U[m]['v24'][k]*POP[m] for m in ms)/p for k in range(2)]
    return a[0]-max(a[1],a[2]), b[0]-b[1]
def conn(S):
    S=set(S); 
    if not S: return []
    comps=[]; S2=set(S)
    while S2:
        s=S2.pop(); st=[s]; c={s}
        while st:
            x=st.pop()
            for y in ADJ[x]:
                if y in S2: S2.remove(y); c.add(y); st.append(y)
        comps.append(c)
    return comps
def feasible_counts(rem,k,lo,hi):
    # quick necessary check: each component's pop must fit some integer number of seats summing to k
    cs=conn(rem); need_lo=0; need_hi=0
    for c in cs:
        p=sum(POP[m] for m in c); nmin=math.ceil(p/hi); nmax=math.floor(p/lo)
        if nmin>nmax: return False
        need_lo+=nmin; need_hi+=nmax
    return need_lo<=k<=need_hi
def seats_with(start,rem,lo,hi):
    # all connected subsets of rem containing start with pop in [lo,hi]
    out=set(); seen=set()
    def rec(S,p,front):
        key=frozenset(S)
        if key in seen: return
        seen.add(key)
        if p>=lo: out.add(key)
        for y in list(front):
            if y in S: continue
            q=p+POP[y]
            if q>hi: continue
            rec(S|{y},q,(front|ADJ[y])&rem-S-{y})
    rec({start},POP[start],ADJ[start]&rem)
    return out
MEMO={}
def can(rem,k,lo,hi):
    rem=frozenset(rem); key=(rem,k,lo,hi)
    if key in MEMO: return MEMO[key]
    if k==0: r= not rem
    elif not feasible_counts(rem,k,lo,hi): r=False
    elif k==1: r= lo<=sum(POP[m] for m in rem)<=hi and len(conn(rem))==1
    else:
        s=min(rem); r=False
        for S in sorted(seats_with(s,rem,lo,hi),key=len):
            if can(rem-S,k-1,lo,hi): r=True; break
    MEMO[key]=r; return r
CORN={'NE':(1,1),'NW':(0,1),'SW':(0,0),'SE':(1,0)}
def sweep(units,k,corner,avg,band=.10,dist_order=None):
    lo,hi=avg*(1-band),avg*(1+band)
    xs=[PT[m].x for m in units]; ys=[PT[m].y for m in units]
    cx=(max(xs) if CORN[corner][0] else min(xs)); cy=(max(ys) if CORN[corner][1] else min(ys))
    dc=lambda m:math.hypot(PT[m].x-cx,PT[m].y-cy)
    rem=frozenset(units); out=[]
    while len(out)<k:
        start=min(rem,key=dc)
        if len(out)==k-1:
            S=rem
        else:
            cand=[S for S in seats_with(start,rem,lo,hi) if can(rem-S,k-len(out)-1,lo,hi)]
            assert cand,(corner,len(out))
            S=min(cand,key=lambda S:(sum(dc(m) for m in S)/len(S), abs(sum(POP[m] for m in S)-avg)))
        out.append(sorted(S,key=dc)); rem=rem-S
    return out
def stats(ms):
    p=sum(POP[m] for m in ms); return dict(pop=p,sc=sum(SC[m] for m in ms)/p*100,st=sum(ST[m] for m in ms)/p*100,mu=sum(MU[m] for m in ms)/p*100,v=vote(ms))
