from vt import *
RA,RB=pickle.load(open('nat2.pkl','rb'))
NR=I['Nirmal Rural']; seen=set()
for c,p,inf in RA[:80]:
    a=[s for s in p if NR in s][0]
    if a in seen: continue
    seen.add(a); x=seatinfo(a)
    print(round(c,2),votes(a),round(x['pop']/AVG*100-100,1),round(x['sc']*100,1),round(cost(a)[0],2),round(x['pp'],2),'A-side BJP24 wins',sum(votes(s)[1]>0 for s in p),' + '.join(L[i] for i in a))
