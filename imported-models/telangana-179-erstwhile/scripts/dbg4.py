exec(open('/tmp/s/grow.py').read().split("if __name__=='__main__':")[0])
import random
import sys; e=sys.argv[1]; rng=random.Random(2); P,md=run(e,rng)
avg=POP[ED==e].sum()/SEATS[e]
for S in P:
    d=POP[S].sum()/avg-1
    if abs(d)>0.09: print(round(d,3),[(U.en[i],int(POP[i])) for i in S]); print('  nbrs',set(U.en[v] for u in S for v in G[u] if v not in S and ED[v]==e))
