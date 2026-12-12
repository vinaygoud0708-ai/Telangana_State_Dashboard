from score import *
A=pickle.load(open('/tmp/w/a179/plans_A.pkl','rb')); B=pickle.load(open('/tmp/w/a179/plans_B.pkl','rb'))
BA,MU,NR=I['Basar'],I['Mudhole'],I['Nirmal Rural']
res=[]
for p in A:
    if any((BA in s)!=(MU in s) for s in p): continue
    inf=[seatinfo(s) for s in p]
    if not all(x['one'] for x in inf): continue
    res.append((p,inf))
print('A after Basar+onepiece',len(res))
def sc(inf): return (sum(not x['road'] for x in inf), sum(not x['weak'] for x in inf), -min(x['pp'] for x in inf), sum(x['nd']>1 for x in inf), -sum(x['pp'] for x in inf)/len(inf))
res.sort(key=lambda r:sc(r[1]))
for p,inf in res[:8]:
    print(sc(inf), [ ' + '.join(L[i] for i in sorted(s,key=lambda i:-POP[i])) for s in p])
pickle.dump(res,open('A_ok.pkl','wb'))
resB=[]
for p in B:
    inf=[seatinfo(s) for s in p]
    if not all(x['one'] for x in inf): continue
    resB.append((p,inf))
print('B onepiece',len(resB))
resB.sort(key=lambda r:sc(r[1]))
for p,inf in resB[:5]:
    print(sc(inf), [ ' + '.join(L[i] for i in sorted(s,key=lambda i:-POP[i])) for s in p])
pickle.dump(resB,open('B_ok.pkl','wb'))
