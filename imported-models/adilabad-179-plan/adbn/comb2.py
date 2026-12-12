from score import *
A=pickle.load(open('A_ok.pkl','rb')); B=pickle.load(open('B_ok.pkl','rb'))
NR,MU=I['Nirmal Rural'],I['Mudhole']
def pen(inf): return sum(3*(not x['weak'])+1*(not x['road'])+0.7*(x['nd']>1)+4*max(0,0.18-x['pp']) for x in inf) - 2*sum(x['pp'] for x in inf)/len(inf)
E=json.load(open('/tmp/w/out/adj.json'))['edges']
UA=set()
for i,j,_ in E: UA.add((i,j)); UA.add((j,i))
def sadj(s1,s2): return any((i,j) in UA for i in s1 for j in s2)
# B prefilter: SC candidates within B (any of the possible SC seats) non-adjacent
Bf=[]
for pb,ib in B:
    order=sorted(range(7),key=lambda k:-ib[k]['st'])
    cand=set()
    for nst in (0,1,2,3):
        st=order[:nst]
        cand|=set([k for k in sorted(range(7),key=lambda k:-ib[k]['sc']) if k not in st][:3])
    Bf.append((pen(ib),pb,ib))
Bf.sort(key=lambda r:r[0])
Af=sorted([(pen(ia),pa,ia) for pa,ia in A],key=lambda r:r[0])
print(len(Af),len(Bf))
out=[]
for ka,(qa,pa,ia) in enumerate(Af[:400]):
    amr=[k for k,s in enumerate(pa) if NR in s][0]; mud=[k for k,s in enumerate(pa) if MU in s][0]
    for qb,pb,ib in Bf:
        inf=ia+ib; ok=True; scset=set()
        for nst in (2,3):
            for nsc in (2,3):
                st=sorted(range(14),key=lambda k:-inf[k]['st'])[:nst]
                scs=[k for k in sorted(range(14),key=lambda k:-inf[k]['sc']) if k not in st][:nsc]
                if amr in scs or amr in st or mud in scs: ok=False;break
                scset|=set(scs)
            if not ok: break
        if not ok: continue
        S14=list(pa)+list(pb)
        if any(sadj(S14[x],S14[y]) for x,y in itertools.combinations(sorted(scset),2)): continue
        out.append((qa+qb,pa,pb,ia,ib)); break   # best B for this A
out.sort(key=lambda r:r[0]); print(len(out))
for r in out[:5]:
    print(round(r[0],2)); [print('  ',round(x['pop']/AVG*100-100,1),round(x['sc']*100,1),round(x['st']*100,1),'W' if x['weak'] else 'w-','R' if x['road'] else 'r-',round(x['pp'],2),' + '.join(L[i] for i in sorted(s,key=lambda i:-POP[i]))) for s,x in zip(r[1]+r[2],r[3]+r[4])]
pickle.dump(out[:50],open('comb.pkl','wb'))
