import sys,os,io,contextlib; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    from seatsC import *
os.chdir('/tmp/w/n4s')
import pickle
OUT,LO,HI=pickle.load(open('split.pkl','rb'))
B=lambda u:u.split('#')[0]
def stats(S,X,f):
    p=sc=st=0; v23=v24=0
    for u in S:
        w=1.0
        if '#' in u: w=(f/POP[X]) if u.endswith('#1') else (1-f/POP[X])
        p+=POP[B(u)]*w; sc+=SC[B(u)]*w; st+=ST[B(u)]*w
    return p,sc/p*100 if p else 0,st/p*100 if p else 0
res=[]
for X,P,lo,hi in OUT:
    if X=='Nirmal': continue
    for f in sorted(set([lo,hi,(lo+hi)/2])):
        if 0<f<POP[X] and min(f,POP[X]-f)<1: continue
        amr=[s for s in P if any(B(u)=='Dilawarpur' for u in s) and any(B(u)=='Sarangapur' for u in s)]
        if not amr: continue
        a=amr[0]
        if any(B(u)=='Nirmal' for u in a): continue
        # whole Dil & Sar in AMR
        if X in ('Dilawarpur','Sarangapur'): continue
        S=[(s,)+stats(s,X,f) for s in P]
        S.sort(key=lambda t:-t[2])
        scseat=S[0][0]
        west=lambda s:any(B(u) in ('Bhainsa','Mudhole') for u in s)
        if scseat is a or west(scseat): continue
        ar=[t for t in S if t[0] is a][0]
        moved=min(f,POP[X]-f)
        nr=sum(1 for u in a if B(u).startswith('Nirmal Rural'))
        res.append(dict(X=X,f=f,moved=moved,P=P,S=S,a=a,amr_sc=ar[2],top=S[0][2],gap=S[0][2]-ar[2],rank=[t[0] for t in S].index(a)+1,nr=nr,whole=moved<1))
print(len(res))
import collections
seen=set(); U=[]
for r in sorted(res,key=lambda r:(not r['whole'],r['moved'],-r['gap'])):
    k=(frozenset(frozenset(B(u) for u in s) for s in r['P']),r['X'])
    if k in seen: continue
    seen.add(k); U.append(r)
print(len(U))
for r in U[:40]:
    print('split',r['X'] if not r['whole'] else '-',round(r['moved']),'AMR SC',round(r['amr_sc'],2),'rank',r['rank'],'top',round(r['top'],2),'NRpieces',r['nr'])
    for s,p,sc,st in r['S']: print('    ',sorted(s),round(p),round(sc,2),round(st,1),'AMR' if s is r['a'] else '')
pickle.dump(U,open('U.pkl','wb'))
