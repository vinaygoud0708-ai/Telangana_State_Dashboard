import pickle, itertools, collections
X=pickle.load(open('scored.pkl','rb')); res=X['res']
K=['dev','pp','road','keep']; SIGN={'dev':1,'pp':-1,'road':1,'keep':-1}  # lower better after sign
def pct(vals):
    # rank percentile 0 best .. 1 worst, ties share average rank
    n=len(vals); order=sorted(range(n),key=lambda i:vals[i]); r=[0]*n; i=0
    while i<n:
        j=i
        while j+1<n and abs(vals[order[j+1]]-vals[order[i]])<1e-9: j+=1
        for t in range(i,j+1): r[order[t]]=((i+j)/2)/(n-1) if n>1 else 0
        i=j+1
    return r
for d,R in res.items():
    R['norm']={k:pct([SIGN[k]*c[k] for c in R['crit']]) for k in K}
# weight scenarios: each >=0.10, step 0.05, sum 1
W=[]
for a in itertools.product(range(13),repeat=3):
    if sum(a)<=12:
        w=[.1+.05*x for x in a]+[.1+.05*(12-sum(a))]; W.append(w)
print('scenarios',len(W))
picks=[]; best=collections.Counter(); per={d:collections.Counter() for d in res}
for w in W:
    pick=[]
    for d in ['Adilabad','Asifabad','Mancherial','Nirmal']:
        R=res[d]; n=len(R['sols'])
        sc=[sum(w[t]*R['norm'][k][i] for t,k in enumerate(K)) for i in range(n)]
        b=min(range(n),key=lambda i:sc[i]); pick.append(b); per[d][b]+=1
    best[tuple(pick)]+=1; picks.append(tuple(pick))
print(len(best)); 
for k,v in best.most_common(15): print(k,v,round(v/len(W)*100,1))
for d in per: print(d,per[d].most_common(8))
pickle.dump(dict(W=W,best=best,per=per,picks=picks,norm={d:res[d]["norm"] for d in res}),open('prob.pkl','wb'))
