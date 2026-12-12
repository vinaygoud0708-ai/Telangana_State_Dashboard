from score import *
A=pickle.load(open('A_ok.pkl','rb')); B=pickle.load(open('B_ok.pkl','rb'))
NR,MU=I['Nirmal Rural'],I['Mudhole']
def pen(inf): return sum(3*(not x['weak'])+1*(not x['road'])+0.7*(x['nd']>1)+4*max(0,0.18-x['pp']) for x in inf) - 2*sum(x['pp'] for x in inf)/len(inf)
A=sorted(A,key=lambda r:pen(r[1]))[:300]; B=sorted(B,key=lambda r:pen(r[1]))[:600]
E=json.load(open('/tmp/w/out/adj.json'))['edges']
UA=set()
for i,j,_ in E: UA.add((i,j)); UA.add((j,i))
def sadj(s1,s2): return any((i,j) in UA for i in s1 for j in s2)
out=[]
for pa,ia in A:
    amr=[k for k,s in enumerate(pa) if NR in s][0]; mud=[k for k,s in enumerate(pa) if MU in s][0]
    for pb,ib in B:
        inf=ia+ib; ok=True; scset=set()
        for nst in (2,3):
            for nsc in (2,3):
                st=sorted(range(14),key=lambda k:-inf[k]['st'])[:nst]
                scs=[k for k in sorted(range(14),key=lambda k:-inf[k]['sc']) if k not in st][:nsc]
                if amr in scs or amr in st or mud in scs: ok=False;break
                scset|=set(scs)
            if not ok: break
        if not ok: continue
        scl=sorted(scset)
        S14=list(pa)+list(pb)
        if any(sadj(S14[x],S14[y]) for x,y in itertools.combinations(scl,2)): continue
        out.append((pen(ia)+pen(ib),pa,pb,ia,ib))
out.sort(key=lambda r:r[0]); print(len(out))
for r in out[:6]:
    print(round(r[0],2)); [print('  ',round(x['pop']/AVG*100-100,1),round(x['sc']*100,1),round(x['st']*100,1),'W' if x['weak'] else 'w-','R' if x['road'] else 'r-',round(x['pp'],2),' + '.join(L[i] for i in sorted(s,key=lambda i:-POP[i]))) for s,x in zip(r[1]+r[2],r[3]+r[4])]
pickle.dump(out[:50],open('comb.pkl','wb'))
