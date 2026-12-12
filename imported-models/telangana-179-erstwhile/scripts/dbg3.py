exec(open('/tmp/s/engine.py').read().split("if __name__=='__main__':")[0])
import random,time,sys
e=sys.argv[1]
rng=random.Random(5)
for i in range(3):
    t=time.time(); P=plan(e,rng); 
    if P: 
        k=SEATS[e]; avg=POP[[i for S in P for i in S]].sum()/k; print(round(time.time()-t,1), max(abs(POP[list(S)].sum()/avg-1) for S in P), score(e,P))
    else: print(round(time.time()-t,1),'none')
