from nat2 import *
RA,RB=pickle.load(open('nat2.pkl','rb'))
NR,MU=I['Nirmal Rural'],I['Mudhole']
def sadj(s1,s2): return any((i,j) in UA for i in s1 for j in s2)
best={True:[],False:[]}
for ca,pa,ia in RA[:150]:
    amr=[k for k,s in enumerate(pa) if NR in s][0]; mud=[k for k,s in enumerate(pa) if MU in s][0]
    got={True:0,False:0}
    for cb,pb,ib in RB:
        if got[True]>=2 and got[False]>=2: break
        inf=ia+ib; ok=True; scset=set()
        for nst in (2,3):
            for nsc in (2,3):
                st=sorted(range(14),key=lambda k:-inf[k]['st'])[:nst]
                scs=[k for k in sorted(range(14),key=lambda k:-inf[k]['sc']) if k not in st][:nsc]
                if amr in scs or amr in st or mud in scs: ok=False;break
                scset|=set(scs)
            if not ok: break
        if not ok: continue
        S14=pa+pb
        na=not any(sadj(S14[x],S14[y]) for x,y in itertools.combinations(sorted(scset),2))
        for flag in ((True,False) if na else (False,)):
            if got[flag]<2: best[flag].append((ca+cb,pa,pb,ia,ib,sorted(scset))); got[flag]+=1
for f in (False,True):
    best[f].sort(key=lambda r:r[0]); print('NONADJ' if f else 'ANY',len(best[f]))
    for r in best[f][:3]:
        print(round(r[0],2),'SC set',r[5])
        for k,(s,x) in enumerate(zip(r[1]+r[2],r[3]+r[4])): print('  ',k,round(x['pop']/AVG*100-100,1),round(x['sc']*100,1),round(x['st']*100,1),round(cost(s)[0],2),round(x['pp'],2),' + '.join(L[i] for i in sorted(s,key=lambda i:-POP[i])))
pickle.dump(best,open('comb3.pkl','wb'))
