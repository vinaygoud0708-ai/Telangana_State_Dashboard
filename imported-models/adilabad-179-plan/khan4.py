exec(open('khan3.py').read().split("print('splits',len(uniq))")[0])
A0,A1=int(sys.argv[1]),int(sys.argv[2])
R1s={}
for r in out:
    kseat={I['Khanapur']}|{I[m] for m in r[4]}
    R1=frozenset((ADB|ASF|{I[m] for m in r[5]})-kseat)
    p1=sum(POP[n] for n in R1)
    if not (7*lo+15000<=p1<=7*hi-15000 and 7*lo+15000<=T-p1<=7*hi-15000): continue
    if R1 not in R1s: R1s[R1]=r
L1=sorted(R1s.items(),key=lambda kv:-kv[1][0])
print('unique R1',len(L1),flush=True)
REQ={I[m] for m in ['Sarangapur','Dilawarpur','Narsapur G','Lokeshwaram']}
NT=I['Nirmal']; MU=I['Mudhole']; KH=I['Khanapur']
def stats(s):
    p=sum(POP[n] for n in s); return p,sum(SC[n] for n in s)/p*100,sum(ST[n] for n in s)/p*100
results=[]; t0=time.time()
for ci,(R1,r) in list(enumerate(L1))[A0:A1]:
    R2=set(range(len(u)))-R1
    amrs=[s for s,p in connected_subsets(min(REQ),R2-{NT},hi) if REQ<=s and p>=lo and onepiece(s)]
    P2=[]
    for a in amrs:
        rem=R2-a
        if not feasible(rem): continue
        for q in partitions(rem,6):
            if all(onepiece(s) for s in q): P2.append([a]+q)
    # filter P2 by Khanapur seat ST high
    P2=[p for p in P2 if stats([s for s in p if KH in s][0])[2]>=28]
    P1=[] if not P2 else [p for p in partitions(set(R1),7) if all(onepiece(s) for s in p)]
    ok=0
    S1s=[[(s,)+stats(s) for s in p1] for p1 in P1]
    for p2 in P2:
        S2=[(s,)+stats(s) for s in p2]
        ki=[i for i,x in enumerate(S2) if KH in x[0]][0]
        for p1,S1 in zip(P1,S1s):
            S=S2+S1
            byst=sorted(range(14),key=lambda i:-S[i][3])
            if byst.index(ki)>2: continue
            mud=[i for i,x in enumerate(S) if MU in x[0]][0]
            good=True
            for nst in (2,3):
                sts=byst[:nst]
                if 0 in sts: good=False
                scs=sorted([i for i in range(14) if i not in sts],key=lambda i:-S[i][2])[:3]
                if 0 in scs or mud in scs: good=False
                for a_,b_ in itertools.combinations(scs,2):
                    if any(G.has_edge(x,y) for x in S[a_][0] for y in S[b_][0]): good=False
            if not good: continue
            ok+=1; results.append(dict(st1=r[0],sc2=r[1],krank=byst.index(ki),p1=p1,p2=p2))
    pickle.dump(results,open(f'k4_{A0}.pkl','wb'))
    print(ci,f'ST-PC {r[0]:.1f} genSC {r[1]:.1f}',len(amrs),len(P2),len(P1),'ok',ok,round(time.time()-t0),flush=True)
