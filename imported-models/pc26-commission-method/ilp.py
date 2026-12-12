import json, numpy as np
from scipy.optimize import milp, LinearConstraint, Bounds
D=json.load(open('dist.json')); s=json.load(open('seats.json'))
subs=[frozenset(x) for x in json.load(open('subs.json'))]
names=list(D)
A=np.array([[1 if n in S else 0 for S in subs] for n in names])
cons=[LinearConstraint(A,1,1)]
c=-np.ones(len(subs))
sols=[];best=None
for it in range(40):
    r=milp(c,constraints=cons,integrality=np.ones(len(subs)),bounds=Bounds(0,1))
    if r.x is None: break
    v=round(-r.fun)
    if best is None: best=v
    if v<best: break
    ch=[i for i in range(len(subs)) if r.x[i]>0.5]
    sols.append([sorted(subs[i]) for i in ch])
    row=np.zeros(len(subs)); row[ch]=1
    cons.append(LinearConstraint(row.reshape(1,-1),-np.inf,len(ch)-1))
print('max blocks',best,'solutions',len(sols))
json.dump(sols,open('sols.json','w'))
from collections import Counter
cnt=Counter(tuple(b) for sol in sols for b in sol)
for b,k in sorted(cnt.items(),key=lambda x:-x[1]): print(k,sum(s[n] for n in b),b)
