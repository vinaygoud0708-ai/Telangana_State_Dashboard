import json, math, pickle, itertools
D=json.load(open('/mnt/project-files/adilabad-dashboard/data.json'))
U=D['units']
# fix V1 Naspur error (same fix as DIR study)
nm=[u['n'] for u in U]; i=nm.index('Naspur'); j=nm.index('Mancherial')
for k,v in (('p',73617),('sc',16104),('st',2272)):
    t=U[i][k]+U[j][k]; U[i][k]=v; U[j][k]=t-v
# merge Nirmal Rural W/E into one unit
units=[]; idx={}
for u in U:
    n='Nirmal Rural' if u['n'].startswith('Nirmal Rural') else u['n']
    if n in idx:
        x=units[idx[n]]
        for k in ('p','sc','st','mu'): x[k]+=u[k]
        for a,b in u['old'].items(): x['old'][a]=x['old'].get(a,0)+b
        x['src'].append(nm.index(u['n']))
    else:
        idx[n]=len(units); units.append(dict(n=n,d=u['d'],p=u['p'],sc=u['sc'],st=u['st'],mu=u['mu'],old=dict(u['old']),src=[nm.index(u['n'])]))
src2={s:k for k,x in enumerate(units) for s in x['src']}
EDGE={}
for e in D['adj']:
    a,b=src2[e[0]],src2[e[1]]
    if a==b: continue
    key=(min(a,b),max(a,b))
    if key in EDGE:
        EDGE[key]=(EDGE[key][0]+e[2],max(EDGE[key][1],e[3]),EDGE[key][2])
    else: EDGE[key]=(e[2],e[3],e[4])
ADJ={k:set() for k in range(len(units))}
for a,b in EDGE: ADJ[a].add(b); ADJ[b].add(a)
SEATS={'Adilabad':4,'Asifabad':3,'Mancherial':4,'Nirmal':4}
res={}
for d,k in SEATS.items():
    ids=[x for x in range(len(units)) if units[x]['d']==d]
    P={x:units[x]['p'] for x in ids}; avg=sum(P.values())/k; lo,hi=.9*avg,1.1*avg
    loc=set(ids)
    def subsets(v,rem):
        out=[]; seen=set()
        st=[(frozenset([v]),P[v])]
        while st:
            S,p=st.pop()
            if S in seen: continue
            seen.add(S)
            if p>=lo: out.append(S)
            fr=set().union(*(ADJ[x] for x in S))&rem-S
            for y in fr:
                if p+P[y]<=hi: st.append((S|{y},p+P[y]))
        return out
    sols=[]
    def rec(rem,parts):
        if not rem:
            if len(parts)==k: sols.append(list(parts))
            return
        if len(parts)>=k: return
        v=min(rem)
        for S in subsets(v,rem):
            rec(rem-S,parts+[S])
    rec(frozenset(ids),[])
    print(d,k,round(avg),len(sols))
    res[d]=dict(k=k,avg=avg,sols=[[sorted(s) for s in sol] for sol in sols])
pickle.dump(dict(units=units,EDGE=EDGE,res=res),open('enum.pkl','wb'))
