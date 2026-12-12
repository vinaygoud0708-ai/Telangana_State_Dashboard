import json,math,heapq
D=json.load(open('c1.json')); R={r[1]:r for r in D['R']}; P=D['P']; N=179; avg=P/N
pop={k:R[k][2] for k in R}
def divisor(f):
    s={k:1 for k in pop}
    while sum(s.values())<N:
        k=max(pop,key=lambda k:pop[k]/f(s[k])); s[k]+=1
    return s
hh=divisor(lambda n:math.sqrt(n*(n+1)))
web=divisor(lambda n:n+0.5)
lr=D['ac']
for name,s in [('LR',lr),('HH',hh),('Web',web)]:
    devs={k:pop[k]/s[k]/avg-1 for k in pop}
    out=[(k,s[k],f"{devs[k]:+.1%}") for k in pop if abs(devs[k])>0.10]
    print(name,sum(s.values()),'max',max(abs(v) for v in devs.values()),out)
print('diffs HH vs LR',[(k,lr[k],hh[k]) for k in pop if lr[k]!=hh[k]])
print('diffs Web vs LR',[(k,lr[k],web[k]) for k in pop if lr[k]!=web[k]])
half={k:int(pop[k]/avg)+(pop[k]/avg%1>=0.5) for k in pop}; print('half',sum(half.values()))
