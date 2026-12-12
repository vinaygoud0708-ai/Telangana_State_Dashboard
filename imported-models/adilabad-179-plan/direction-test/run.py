from core import *
import pickle,time
DS=['Asifabad','Mancherial','Adilabad','Nirmal']; NS={'Adilabad':4,'Asifabad':3,'Mancherial':4,'Nirmal':4}
RES={}
for c in CORN:
    plan=[]
    for d in DS:
        us=[i for i in range(len(N)) if DI[i]==d]; avg=sum(POP[i] for i in us)/NS[d]
        t=time.time(); S=sweep(us,NS[d],c,avg)
        for s in S: plan.append((d,s))
        print(c,d,round(time.time()-t,1),[(N[s[0]],sum(POP[m] for m in s)) for s in S],flush=True)
    RES[c]=plan
pickle.dump(RES,open('res33.pkl','wb'))
