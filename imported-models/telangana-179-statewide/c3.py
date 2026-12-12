import json,math
D=json.load(open('c1.json')); R={r[1]:r for r in D['R']}; P=D['P']; N=179; avg=P/N
exec(open('c2.py').read().split("hh=")[0].split("pop=")[0])
pop={k:R[k][2] for k in R}
def divisor(f):
    s={k:1 for k in pop}
    while sum(s.values())<N:
        k=max(pop,key=lambda k:pop[k]/f(s[k])); s[k]+=1
    return s
ac=divisor(lambda n:math.sqrt(n*(n+1)))
for share in (0.4,0.5):
  cand=[]
  for k in R:
    st=R[k][9]; p=R[k][2]
    for j in range(ac[k]):
        rem_st=st-j*share*avg; rem_p=p-j*avg
        if rem_st<=0 or rem_p<=0: break
        cand.append((rem_st/rem_p,k,j+1))
  cand.sort(reverse=True)
  sel={}
  for sc,k,j in cand[:16]: sel[k]=sel.get(k,0)+1
  print(share,sel); print('  next:',[(k,j,round(s,3)) for s,k,j in cand[14:22]])
json.dump(ac,open('ac179.json','w'))
