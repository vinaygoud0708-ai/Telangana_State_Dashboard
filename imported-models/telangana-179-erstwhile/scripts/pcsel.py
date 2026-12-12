import pickle, itertools, numpy as np
D=pickle.load(open('/tmp/w/stage3.pkl','rb')); seats=D['seats']; R=pickle.load(open('/tmp/w/pcs.pkl','rb'))['RES']
def st(P):
    p=sum(seats[j]['pop'] for j in P); return p,sum(seats[j]['sc'] for j in P)/p*100,sum(seats[j]['st'] for j in P)/p*100
ADBA=list(range(7)); ADBB=list(range(7,14))
best=[R[k][0][1] for k in R]
PCs=[ADBA,ADBB]+[P for L in best for P in L]
print(len(PCs), sorted(len(P) for P in PCs))
S=[(i,)+st(P) for i,P in enumerate(PCs)]
stp=sorted(S,key=lambda t:-t[3])[:2]; rest=[t for t in S if t[0] not in [x[0] for x in stp]]
scp=sorted(rest,key=lambda t:-t[2])[:4]
print('ST PCs',[(t[0],round(t[3],1),[seats[j]['ed'] for j in PCs[t[0]]][0]) for t in stp])
print('next ST',sorted([round(t[3],1) for t in rest])[-3:])
print('SC PCs',[(t[0],round(t[2],1),set(seats[j]['ed'] for j in PCs[t[0]])) for t in scp])
print('next SC',sorted([round(t[2],1) for t in rest if t not in scp])[-3:])
print('AMR PC',[round(x,1) for x in st(ADBA)], 'East',[round(x,1) for x in st(ADBB)])
for k in R: print(k,[len(R[k])])
