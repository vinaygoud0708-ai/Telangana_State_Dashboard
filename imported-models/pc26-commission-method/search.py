import json, itertools
D=json.load(open('dist.json'))
P=sum(v['pop'] for v in D.values()); avg=P/182
q={k:v['pop']/avg for k,v in D.items()}

s=json.load(open("seats.json"))
print(P, round(avg))
for k in sorted(q,key=lambda k:-D[k]['lat']): print(f"{k:26s}{q[k]:6.2f}{s[k]:3d}")

# enumerate connected subsets with sum multiple of 7 (<=28)
names=list(D); idx={n:i for i,n in enumerate(names)}
adj={n:set(D[n]['adj']) for n in names}
subs=set(); BIG={"Hyderabad","Medchal Malkajgiri","Ranga Reddy"}
def grow(cur,tot,front):
    if tot%7==0: subs.add(frozenset(cur))
    if tot>=56 or len(cur)>=7 or (tot>=28 and not cur & BIG): return
    for n in list(front):
        if n in cur: continue
        if min(idx[x] for x in cur) > idx[n]: continue  # canonical: start = min idx
        nc=cur|{n}; grow(nc,tot+s[n],(front|adj[n])-nc)
for n in names: grow(frozenset([n]),s[n],adj[n])
subs=[x for x in subs]
print(len(subs))
json.dump([sorted(x) for x in subs],open('subs.json','w'))
