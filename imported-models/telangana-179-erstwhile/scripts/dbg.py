import sys; sys.argv=['x','Warangal','0']
exec(open('/tmp/s/engine.py').read().split("if __name__=='__main__':")[0])
import random
for e in ['Warangal','Medak','Hyderabad']:
    rng=random.Random(3); nn=0; sn=0; devs=[]
    for it in range(40):
        P=plan(e,rng)
        if P is None: nn+=1; continue
        k=SEATS[e]; avg=POP[[i for S in P for i in S]].sum()/k
        dev=[POP[list(S)].sum()/avg-1 for S in P]; devs.append(max(abs(x) for x in dev))
    print(e,'none',nn,'maxdev',sorted(devs)[:5], 'nodes', sum(ED==e), 'tot',POP[ED==e].sum())
