from score import *
A=pickle.load(open('A_ok.pkl','rb')); B=pickle.load(open('B_ok.pkl','rb'))
NR=I['Nirmal Rural']
from collections import Counter
amrs=Counter()
best={}
for pa,ia in A:
    k=[k for k,s in enumerate(pa) if NR in s][0]; x=ia[k]
    key=tuple(sorted(L[i] for i in pa[k]))
    nw=sum(not y['weak'] for y in ia); nr=sum(not y['road'] for y in ia)
    if key not in best or (nw,nr)<best[key][:2]: best[key]=(nw,nr,x['weak'],x['road'],round(x['pp'],2),round(x['pop']/AVG*100-100,1),round(x['sc']*100,1))
for k,v in sorted(best.items(),key=lambda kv:kv[1][:2]): print(v,k)
print('B overall nw/nr distribution')
c=Counter((sum(not y['weak'] for y in ib),sum(not y['road'] for y in ib)) for pb,ib in B); print(sorted(c.items())[:10])
# show pair links for Nirmal west mandals
for a in ['Lokeshwaram','Narsapur G','Kuntala','Dilawarpur','Sarangapur','Nirmal Rural','Mudhole','Basar','Kubeer','Tanoor','Bhainsa','Soan','Nirmal','Mamda','Laxmanchanda']:
    print(a,{L[j]:v for k,v in LINK.items() if I[a] in k for j in k if j!=I[a]})
