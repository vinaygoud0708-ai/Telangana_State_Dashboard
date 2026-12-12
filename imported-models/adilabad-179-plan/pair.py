import pickle, itertools, collections, sys
sys.argv=['x','1']
exec(open('search.py').read().split("# ---- spanning-tree")[0])
FA,FB=pickle.load(open('feats.pkl','rb'))
NR,MU=IDX['Nirmal Rural'],IDX['Mudhole']
print('A bjp23',collections.Counter(f['bjp23'] for f in FA),'bjp24',collections.Counter(f['bjp24'] for f in FA))
print('B bjp23',collections.Counter(f['bjp23'] for f in FB),'bjp24',collections.Counter(f['bjp24'] for f in FB))
NB={i:set(G[i]) for i in G}
def nbmask(s): 
    m=0
    for n in s:
        for y in NB[n]: m|=1<<y
    return m
def mask(s):
    m=0
    for n in s: m|=1<<n
    return m
for f in FA+FB:
    for x in f['S']: x['m']=mask(x['s']); x['nm']=nbmask(x['s'])
def check(fa,fb):
    S=fa['S']+fb['S']
    amr=[i for i,x in enumerate(S) if NR in x['s']][0]; mud=[i for i,x in enumerate(S) if MU in x['s']][0]
    byst=sorted(range(14),key=lambda i:-S[i]['st'])
    out={}
    for nst in (2,3):
        sts=set(byst[:nst])
        if amr in sts: return None
        bysc=sorted([i for i in range(14) if i not in sts],key=lambda i:-S[i]['sc'])
        for nsc in (2,3):
            scs=bysc[:nsc]
            if amr in scs or mud in scs: return None
            for a,b in itertools.combinations(scs,2):
                if S[a]['nm']&S[b]['m']: return None
            out[(nst,nsc)]=(tuple(sorted(sts)),tuple(scs))
    # margin: gap between last SC seat and next (for nsc=3,nst=3 and 2)
    return out
res=[]
for ia,fa in enumerate(FA):
    for ib,fb in enumerate(FB):
        r=check(fa,fb)
        if r: res.append((ia,ib))
print('pairs ok',len(res))
pickle.dump(res,open('pairs.pkl','wb'))
print('A used',len(set(a for a,b in res)),'B used',len(set(b for a,b in res)))
