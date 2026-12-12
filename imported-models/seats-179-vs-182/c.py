import json,math
d=json.load(open('/mnt/project-files/sc-seats-district/calc.json'))
R=d['R'];P=d['P'];SC=d['SC']
def lr(q,n):
    b={k:int(v) for k,v in q.items()}
    for k in sorted(q,key=lambda k:-(q[k]%1))[:n-sum(b.values())]: b[k]+=1
    return b
def hh(pops,n):
    s={k:1 for k in pops}
    while sum(s.values())<n:
        k=max(pops,key=lambda k:pops[k]/math.sqrt(s[k]*(s[k]+1))); s[k]+=1
    return s
pops={r[1]:r[2] for r in R}
out={}
for N in (182,179):
    avg=P/N; q={k:v/avg for k,v in pops.items()}
    a=lr(q,N); h=hh(pops,N)
    print(N,avg, 'diff LR vs HH',{k:(a[k],h[k],round(q[k],2)) for k in pops if a[k]!=h[k]})
    print(' half-rule total',sum(round(v) for v in q.values()), [ (k,round(v,2)) for k,v in q.items() if 0.45<v%1<0.55])
    out[N]=dict(avg=avg,q=q,lr=a,hh=h)
print(SC/P*182,SC/P*179)
json.dump(out,open('seats.json','w'))
