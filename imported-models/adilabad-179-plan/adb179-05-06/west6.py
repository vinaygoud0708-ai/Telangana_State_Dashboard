from score import *
import pickle, itertools
P=pickle.load(open('NA0.pkl','rb'))
NR,SAR,TOWN=I['Nirmal Rural'],I['Sarangapur'],I['Nirmal']
out=[]
for pl in P:
    amr=[s for s in pl if NR in s]
    if not amr or SAR not in amr[0] or TOWN in amr[0]: continue
    S=[seatinfo(s) for s in pl]
    if not all(x['one'] for x in S): continue
    cross=sum(x['nd']>1 for x in S); noroad=sum(not x['road'] for x in S); noweak=sum(not x['weak'] for x in S)
    cost=noweak*3+noroad+cross+sum(1-x['pp'] for x in S)*2
    out.append((cost,cross,noweak,noroad,pl))
out.sort(key=lambda x:x[0])
print(len(out)); import collections; print(collections.Counter(o[1] for o in out))
for o in out[:8]:
    print(round(o[0],2),'cross',o[1],'noweak',o[2],'noroad',o[3])
    for s in o[4]:
        x=seatinfo(s); print('   ',[L[i] for i in s],x['pop'],round(x['sc']*100,1),round(x['st']*100,1),x['nd'])
pickle.dump(out,open('west6.pkl','wb'))
