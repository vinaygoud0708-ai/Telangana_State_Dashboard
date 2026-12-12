import sys,os,io,contextlib; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    from seatsC import *
os.chdir('/tmp/w/n4s')
import pickle
U,parts=pickle.load(open('parts.pkl','rb'))
pc=lambda s,D:sum(D[m] for m in s)/sum(POP[m] for m in s)*100
res=[]
for P in parts:
    amr=[s for s in P if 'Dilawarpur' in s and 'Sarangapur' in s]
    if not amr or 'Nirmal' in amr[0]: continue
    a=amr[0]; scs=sorted(P,key=lambda s:-pc(s,SC)); sc=scs[0]
    west=[s for s in P if 'Bhainsa' in s or 'Mudhole' in s]
    ok= sc is not a and all(sc is not w for w in west)
    res.append((ok,P,a,sc,scs))
print('AMR-shape layouts',len(res),'ok',sum(r[0] for r in res))
for ok,P,a,sc,scs in res:
    print('OK' if ok else '--', 'AMR',sorted(a),sum(POP[m] for m in a),round(pc(a,SC),2),'| SC seat',sorted(sc),round(pc(sc,SC),2),'2nd',round(pc(scs[1],SC),2), 'AMR rank',scs.index(a)+1, '| votes',[round(x,1) for x in votes(list(a))])
    for s in P: print('     ',sorted(s),sum(POP[m] for m in s),round(pc(s,SC),1),round(pc(s,ST),1))
