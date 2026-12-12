from score import *
P=pickle.load(open('NA1.pkl','rb'))
NR,SA,NT=I['Nirmal Rural'],I['Sarangapur'],I['Nirmal']
res=[]
for p in P:
    inf=[seatinfo(tuple(sorted(s))) for s in p]
    if not all(x['one'] for x in inf): continue
    amr=[k for k,s in enumerate(p) if NR in s][0]
    s=p[amr]
    if SA not in s or NT in s: continue
    nr=sum(not x['road'] for x in inf); nd=sum(x['nd']>1 for x in inf); mp=sum(x['pp'] for x in inf)/7
    res.append(((nr,nd,-mp),p,inf,amr))
res.sort(key=lambda r:r[0]); print(len(res))
for k,(sc_,p,inf,amr) in enumerate(res[:12]):
    print(k,sc_)
    for j,(s,x) in enumerate(zip(p,inf)): print('   ','*' if j==amr else ' ',round(x['pop']/AVG*100-100,1),round(x['sc']*100,1),round(x['st']*100,1),'R' if x['road'] else 'r-',round(x['pp'],2),x['nd'],' + '.join(L[i] for i in sorted(s,key=lambda i:-POP[i])))
pickle.dump(res,open('scA.pkl','wb'))
