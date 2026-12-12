exec(open('/tmp/s/engine.py').read().split("if __name__=='__main__':")[0])
import random
rng=random.Random(1); e='Warangal'
nodes=[i for i in range(len(U)) if ED[i]==e]; k=SEATS[e]; avg=POP[nodes].sum()/k
T=spanning(set(nodes),rng); print(nx.is_connected(T), T.number_of_nodes())
print(sorted(POP[nodes])[-5:], avg)
r=bisect(set(nodes),k,avg,rng); print(None if r is None else (r[0][1],r[1][1]))
