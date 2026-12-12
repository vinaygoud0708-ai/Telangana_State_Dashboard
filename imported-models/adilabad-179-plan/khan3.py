exec(open('khan2.py').read())
src=open('khan.py').read()
body="out=[]"+src.split("out=[]")[1].split("print(len(out))")[0]
exec(body)
out.sort(key=lambda r:-r[0])
uniq=[];seen=set()
for r in out:
    key=(tuple(sorted(r[4])),tuple(sorted(r[5])))
    if key in seen: continue
    seen.add(key); uniq.append(r)
def fits(r):
    kseat={KH_}|{I[m] for m in r[4]}
    R1=(ADB|ASF|{I[m] for m in r[5]})-kseat
    p1=sum(POP[n] for n in R1); rest=T-p1-r[3]
    return 7*lo+25000<=p1<=7*hi-25000 and 6*lo+25000<=rest<=6*hi-25000
KH_=I['Khanapur']
uniq=[r for r in uniq if fits(r)]
print('splits',len(uniq))
for r in uniq[:10]: print(f"  ST-PC {r[0]:.1f} genSC {r[1]:.1f} kseat {r[2]:.1f} {r[4]} M {r[5]}")
REQ={I[m] for m in ['Sarangapur','Dilawarpur','Narsapur G','Lokeshwaram']}
NT=I['Nirmal']; MU=I['Mudhole']; KH=I['Khanapur']
def stats(s):
    p=sum(POP[n] for n in s); return p,sum(SC[n] for n in s)/p*100,sum(ST[n] for n in s)/p*100
results=[]
t0=time.time()
A0,A1=int(sys.argv[1]),int(sys.argv[2])
for ci,r in list(enumerate(uniq))[A0:A1]:
    kseat=frozenset({KH}|{I[m] for m in r[4]})
    R1=(ADB|ASF|{I[m] for m in r[5]})-kseat; R2=set(range(len(u)))-R1
    P1=[p for p in partitions(set(R1),7) if all(onepiece(s) for s in p)]
    # R2: AMR seats
    rest=R2-kseat
    amrs=[s for s,p in connected_subsets(min(REQ),rest-{NT},hi) if REQ<=s and p>=lo and onepiece(s)]
    P2=[]
    for a in amrs:
        rem=rest-a
        if not feasible(rem): continue
        for q in partitions(rem,5):
            if all(onepiece(s) for s in q): P2.append([kseat,a]+q)
    ok=0
    for p2 in P2:
        S2=[(s,)+stats(s) for s in p2]
        for p1 in P1:
            S1=[(s,)+stats(s) for s in p1]
            S=S2+S1
            byst=sorted(range(14),key=lambda i:-S[i][3])
            kidx=0
            if byst.index(0)>2: continue
            amr=1; mud=[i for i,x in enumerate(S) if MU in x[0]][0]
            good=True
            for nst in (2,3):
                sts=byst[:nst]
                if amr in sts: good=False
                scs=sorted([i for i in range(14) if i not in sts],key=lambda i:-S[i][2])[:3]
                if amr in scs or mud in scs: good=False
                for a_,b_ in itertools.combinations(scs,2):
                    if any(G.has_edge(x,y) for x in S[a_][0] for y in S[b_][0]): good=False
            if not good: continue
            ok+=1
            results.append(dict(split=ci,st1=r[0],sc2=r[1],krank=byst.index(0),p1=p1,p2=p2))
    pickle.dump((uniq,results),open(f'khan_res_{A0}.pkl','wb'))
    print(ci,f'ST-PC {r[0]:.1f} genSC {r[1]:.1f} kseat ST {r[2]:.1f}',len(P1),len(P2),'ok',ok,round(time.time()-t0),flush=True)
pass
