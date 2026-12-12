import sys,pickle, json, glob, itertools, networkx as nx
K=pickle.load(open('/tmp/w/a2_units.pkl','rb')); POPU,SCU,STU=K['POPU'],K['SCU'],K['STU']; H=nx.Graph(K['edges'])
F=json.load(open('/tmp/w/final.json'))
ost=[o['st'] for o in F['acs'] if o['ed']!='Adilabad']
opcs=[(p['st'],p['sc']) for p in F['pcs'] if p['no']>2]
plans=set()
for f in glob.glob('/tmp/w/a3_'+sys.argv[1]+'_*.pkl'):
    for pl in pickle.load(open(f,'rb')): plans.add(tuple(tuple(s) for s in sorted(pl)))
print('distinct plans',len(plans))
out=[]
for pl in plans:
    seats=[dict(u=set(s),pop=sum(POPU[x] for x in s),sc=sum(SCU[x] for x in s),st=sum(STU[x] for x in s)) for s in pl]
    for s in seats: s['scp']=s['sc']/s['pop']*100; s['stp']=s['st']/s['pop']*100
    n=14; amr=[i for i in range(n) if 'AMRcore' in seats[i]['u']][0]
    A=nx.Graph(); A.add_nodes_from(range(n))
    for i in range(n):
        for j in range(i+1,n):
            if any(H.has_edge(a,b) for a in seats[i]['u'] for b in seats[j]['u']): A.add_edge(i,j)
    allst=sorted(ost+[s['stp'] for s in seats],reverse=True); cut=allst[15]
    st=[i for i in range(n) if seats[i]['stp']>=cut]
    if amr in st: continue
    cand=sorted([i for i in range(n) if i not in st],key=lambda i:-seats[i]['scp']); sc=cand[:3]
    if amr in sc: continue
    if any(A.has_edge(a,b) for a in sc for b in sc if a<b): continue
    resv=st+sc; radj=sum(1 for a,b in itertools.combinations(resv,2) if A.has_edge(a,b))
    cutE=sum(1 for a,b in H.edges() if [i for i in range(n) if a in seats[i]['u']][0]!=[i for i in range(n) if b in seats[i]['u']][0])
    best=None
    for comb in itertools.combinations([i for i in range(n) if i!=amr],6):
        PA=[amr]+list(comb); PB=[i for i in range(n) if i not in PA]
        if not (nx.is_connected(A.subgraph(PA)) and nx.is_connected(A.subgraph(PB))): continue
        def ps(L): p=sum(seats[i]['pop'] for i in L); return (sum(seats[i]['st'] for i in L)/p*100,sum(seats[i]['sc'] for i in L)/p*100)
        a,b=ps(PA),ps(PB)
        allp=opcs+[a,b]; stp=sorted(allp,key=lambda t:-t[0])[:2]
        if a in stp: continue
        rest=[t for t in allp if t not in stp]; scp=sorted(rest,key=lambda t:-t[1])[:4]
        if a in scp: continue
        margin=min(sorted([t[0] for t in allp],reverse=True)[1]-a[0], sorted([t[1] for t in rest],reverse=True)[3]-a[1])
        bres='ST' if b in stp else ('SC' if b in scp else 'GEN')
        if best is None or margin>best['margin']: best=dict(PA=PA,a=a,b=b,margin=margin,bres=bres)
    if best is None: continue
    out.append(dict(seats=seats,amr=amr,st=st,sc=sc,radj=radj,cutE=cutE,cut=cut,**best))
print('valid',len(out))
from collections import Counter
print('reserved-adjacent pairs:',sorted(Counter(o['radj'] for o in out).items()))
out.sort(key=lambda o:(o['radj'],o['cutE'],-o['margin']))
pickle.dump(out,open('/tmp/w/a3_out_'+sys.argv[1]+'.pkl','wb'))
for o in out[:3]:
    print('=== radj',o['radj'],'cutE',o['cutE'],'STcut %.1f'%o['cut'],'AMR PC ST %.1f SC %.1f'%o['a'],'other PC ST %.1f SC %.1f'%o['b'],o['bres'],'margin %.2f'%o['margin'])
    for i,s in enumerate(o['seats']):
        tag='ST' if i in o['st'] else 'SC' if i in o['sc'] else '--'
        print('  ',tag,'A' if i in o['PA'] else 'B',int(s['pop']),round(s['scp'],1),round(s['stp'],1),sorted(s['u']))
