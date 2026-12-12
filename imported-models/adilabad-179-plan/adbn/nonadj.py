from nat2 import *
RA,RB=pickle.load(open('nat2.pkl','rb'))
NR,MU=I['Nirmal Rural'],I['Mudhole']
def sadj(s1,s2): return any((i,j) in UA for i in s1 for j in s2)
out=[]
for ca,pa,ia in RA[:6]:
    amr=[k for k,s in enumerate(pa) if NR in s][0]; mud=[k for k,s in enumerate(pa) if MU in s][0]
    for cb,pb,ib in RB:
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
        if any(sadj(S14[x],S14[y]) for x,y in itertools.combinations(sorted(scset),2)): continue
        out.append((ca+cb,ca,cb,pa,pb,ia,ib,sorted(scset)))
out.sort(key=lambda r:r[0]); print(len(out))
seen=set()
for r in out:
    if r[4] in [x for x in seen]: continue
    seen.add(tuple(r[4]))
    if len(seen)>6: break
    print(round(r[0],2),round(r[1],2),round(r[2],2),'SC',r[7])
    for k,(s,x) in enumerate(zip(r[3]+r[4],r[5]+r[6])):
        if k>=7 or k==0: print('  ',k,round(x['pop']/AVG*100-100,1),round(x['sc']*100,1),round(x['st']*100,1),round(cost(s)[0],2),round(x['pp'],2),' + '.join(L[i] for i in sorted(s,key=lambda i:-POP[i])))
pickle.dump(out[:200],open('nonadj.pkl','wb'))
