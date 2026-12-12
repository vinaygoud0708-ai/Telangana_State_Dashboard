from score import *
LC={3:0,2:0.5,1:1.5,0:3,-1:99}
E=json.load(open('/tmp/w/out/adj.json'))['edges']
UA=set()
for i,j,_ in E: UA.add((i,j)); UA.add((j,i))
def touch(a,b): return (a,b) in UA
def lcost(s):
    H=nx.Graph(); H.add_nodes_from(s)
    for x,y in itertools.combinations(s,2):
        if touch(x,y): H.add_edge(x,y,w=LC[LINK.get(frozenset((x,y)),0)])
    if not nx.is_connected(H): return 99
    T=nx.minimum_spanning_tree(H,weight='w'); return sum(d['w'] for _,_,d in T.edges(data=True))
C2={}
def cost(s):
    s=tuple(sorted(s))
    if s in C2: return C2[s]
    x=seatinfo(s); c=lcost(s)+6*max(0,0.22-x['pp'])+0.5*(x['nd']-1)+(0 if x['one'] else 99)
    C2[s]=(c,x); return C2[s]
def score(plan):
    cs=[cost(s) for s in plan]; return sum(c for c,_ in cs),[x for _,x in cs]
if __name__=='__main__':
    NR,SA,NT=I['Nirmal Rural'],I['Sarangapur'],I['Nirmal']
    A=pickle.load(open('NA0.pkl','rb')); RA=[]
    for p in A:
        amr=[k for k,s in enumerate(p) if NR in s][0]
        if SA not in p[amr] or NT in p[amr]: continue
        c,inf=score(p); 
        if c<90: RA.append((c,[tuple(sorted(s)) for s in p],inf))
    RA.sort(key=lambda r:r[0]); print('A',len(RA))
    B=pickle.load(open('/tmp/w/a179/plans_B.pkl','rb')); RB=[]
    for p in B:
        c,inf=score(p)
        if c<90: RB.append((c,[tuple(sorted(s)) for s in p],inf))
    RB.sort(key=lambda r:r[0]); print('B',len(RB))
    for nm,R in (('A',RA),('B',RB)):
      for c,p,inf in R[:4]:
        print(nm,round(c,2))
        for s,x in zip(p,inf): print('     ',round(x['pop']/AVG*100-100,1),round(x['sc']*100,1),round(x['st']*100,1),round(cost(s)[0],2),round(x['pp'],2),' + '.join(L[i] for i in sorted(s,key=lambda i:-POP[i])))
    pickle.dump((RA,RB),open('nat2.pkl','wb'))
