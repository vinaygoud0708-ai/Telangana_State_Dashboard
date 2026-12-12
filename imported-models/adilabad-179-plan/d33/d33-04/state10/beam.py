import pickle, networkx as nx, collections, itertools, sys
N,g=pickle.load(open('/tmp/rc/graph.pkl','rb'))
ST=35003674/179; LO=ST*0.9
def beam(A,src,dst,mandals,lo,hi,key,W=300,maxk=40):
    base_src=[n for n in N if A[n]==src]; 
    start=[n for n in base_src if N[n]['mandal'] in mandals and not N[n]['pinned'] and any(A[m]==dst for m in g[n])]
    B=[frozenset([s]) for s in start]; out=set(); seen=set(B)
    for depth in range(maxk):
        nxt=set()
        for S in B:
            p=sum(N[n]['pop'] for n in S)
            if lo<=p<=hi:
                rem=[n for n in base_src if n not in S]
                if nx.is_connected(g.subgraph(rem)): out.add(S)
            if p>=hi: continue
            fr={m for n in S for m in g[n] if A[m]==src and m not in S and N[m]['mandal'] in mandals and not N[m]['pinned']}
            for m in fr:
                T=S|{m}
                if T not in seen: seen.add(T); nxt.add(T)
        if not nxt: break
        B=sorted(nxt,key=key)[:W]
    return sorted(out,key=key)
def tot(A):
    pop=collections.Counter(); sc=collections.Counter(); st=collections.Counter()
    for n,s in A.items(): pop[s]+=N[n]['pop']; sc[s]+=N[n]['sc']; st[s]+=N[n]['st']
    return pop,sc,st
