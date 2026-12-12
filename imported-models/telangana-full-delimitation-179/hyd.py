import pickle,glob,sys
sys.argv=['x','400','[\"Hyderabad\"]','X','1','1']
src=open('assign3.py').read()
exec(src.split("CL=json.loads")[0])
C=pickle.load(open('C.pkl','rb'))
allr=dict(C['Hyderabad'][1])
for f in glob.glob('s_Hyderabad[2-9].pkl'): allr.update(pickle.load(open(f,'rb')))
print('hyd partitions',len(allr))
RRu=set(i for i in range(len(U)) if ND[i]=='Ranga Reddy')
best=[]
for key,v in allr.items():
    P=[list(p) for p in key]
    al={u:j for j,p in enumerate(P) for u in p}
    pair={}; touchRR=set()
    for u,j in al.items():
        for w,dd in G[u].items():
            if w in al and al[w]>j: pair[(j,al[w])]=pair.get((j,al[w]),0)+dd['L']
            if w in RRu: touchRR.add(j)
    for L in labellings(P,'Hyderabad',lim=3000):
        if not any(L[j]==12 for j in touchRR): continue
        cut=sum(l for (a,b),l in pair.items() if L[a]!=L[b])
        best.append((cscore(v)+2*cut,key,L))
best.sort(key=lambda t:t[0]); print(len(best),[round(b[0]) for b in best[:5]])
pickle.dump(best[:30],open('hydbest.pkl','wb'))
