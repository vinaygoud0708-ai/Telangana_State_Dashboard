import pickle,json,itertools,networkx as nx,sys
from engine import U,G,POP,ND
C=pickle.load(open('/tmp/fd/C.pkl','rb')); SU=json.load(open('/tmp/fd/seatsU.json'))
PCS=[("Adilabad–Asifabad",{"Adilabad":4,"Kumuram Bheem Asifabad":3}),("Mancherial–Peddapalli",{"Mancherial":4,"Peddapalli":3}),
("Nirmal–Armur",{"Nirmal":4,"Nizamabad":3}),("Nizamabad",{"Nizamabad":5,"Kamareddy":2}),("Kamareddy–Medak",{"Kamareddy":3,"Medak":4}),
("Jagtial",{"Jagitial":5,"Peddapalli":1,"Rajanna Sircilla":1}),("Karimnagar–Bhupalpally",{"Karimnagar":5,"Jayashankar Bhupalapally":2}),
("Siddipet–Sircilla",{"Siddipet":5,"Rajanna Sircilla":2}),("Sangareddy–Zahirabad",{"Sangareddy":7}),("Malkajgiri–Patancheru",{"Medchal Malkajgiri":5,"Sangareddy":1}),
("Hyderabad North",{"Hyderabad":7}),("Hyderabad Central",{"Hyderabad":7}),("Hyderabad South",{"Hyderabad":6,"Ranga Reddy":1}),
("Medchal",{"Medchal Malkajgiri":7}),("Ibrahimpatnam–LB Nagar",{"Ranga Reddy":6}),("Chevella–Vikarabad",{"Ranga Reddy":5,"Vikarabad":2}),
("Mahabubnagar–Kodangal",{"Mahabubnagar":4,"Vikarabad":3}),("Gadwal–Narayanpet",{"Jogulamba Gadwal":3,"Narayanpet":3,"Mahabubnagar":1}),
("Nagarkurnool–Wanaparthy",{"Nagarkurnool":4,"Wanaparthy":3}),("Jangaon–Bhuvanagiri",{"Jangoan":3,"Yadadri Bhuvanagiri":4}),
("Suryapet",{"Suryapet":6,"Nalgonda":1}),("Nalgonda",{"Nalgonda":7}),("Hanumakonda–Mulugu",{"Hanumakonda":4,"Mulugu":2,"Warangal":1}),
("Mahabubabad–Warangal",{"Mahabubabad":3,"Warangal":4}),("Bhadrachalam–Kothagudem",{"Bhadradri Kothagudem":5,"Mahabubabad":1}),("Khammam",{"Khammam":7})]
from collections import Counter
cnt=Counter()
for n,p in PCS: cnt.update(p)
assert dict(cnt)==SU,(dict(cnt),SU)
need={d:[(i,p[d]) for i,(n,p) in enumerate(PCS) if d in p] for d in SU}
def cscore(v): dev,cut,ms=v; return cut+15*ms+200*dev
def labellings(P,d,lim=400):
    """assign ACs of partition P (list of unit lists) to PCs per need[d]; each PC-part connected"""
    req=need[d]
    if len(req)==1: return [[req[0][0]]*len(P)]
    k=len(P); lab={u:j for j,p in enumerate(P) for u in p}
    A=nx.Graph(); A.add_nodes_from(range(k))
    for j,p in enumerate(P):
        for u in p:
            for v in G[u]:
                if v in lab and lab[v]!=j: A.add_edge(j,lab[v])
    out=[]
    def rec(rem,req,cur):
        if len(out)>=lim: return
        if not req: out.append(cur.copy()); return
        pc,sz=req[0]
        if len(req)==1:
            if len(rem)==sz and nx.is_connected(A.subgraph(rem)):
                for j in rem: cur[j]=pc
                out.append(cur.copy())
            return
        for S in connsubs(A,rem,sz):
            R=rem-set(S)
            if R and not nx.is_connected(A.subgraph(R)): 
                # remaining may be disconnected only if more than one PC remains
                if len(req)==2: continue
            for j in S: cur[j]=pc
            rec(R,req[1:],cur)
            for j in S: cur.pop(j,None)
    rec(set(range(k)),req,{})
    return [[o[j] for j in range(k)] for o in out]
def connsubs(A,rem,sz):
    rem=set(rem); seen=set(); res=[]
    idx={n:i for i,n in enumerate(sorted(rem))}
    def ext(S,ex,v):
        if len(S)==sz: res.append(tuple(sorted(S))); return
        ex=set(ex)
        while ex:
            w=ex.pop()
            new=ex|{x for x in A[w] if x in rem and idx[x]>idx[v] and x not in S and all(x not in A[s] for s in S)}
            ext(S|{w},new,v)
    for v in rem: ext({v},{x for x in A[v] if x in rem and idx[x]>idx[v]},v)
    return res
def pc_ok(units):
    return nx.is_connected(G.subgraph(units))
# order districts: process by dependency (split districts)
CL=json.loads(sys.argv[2]); order=CL
TOP=int(sys.argv[1]) if len(sys.argv)>1 else 60
cand={d:sorted(C[d][1].items(),key=lambda kv:cscore(kv[1]))[:TOP] for d in SU}
choice={}; pcunits={i:[] for i in range(26)}
done_d=set()
def complete(i): return all(d in done_d for d in PCS[i][1])
for d in SU:
    if d not in CL: pass
import time; t0=time.time()
BEST=[None]; LEAVES=[0]
def pccut():
    lab={u:pc for pc,us in pcunits.items() for u in us}
    return sum(d['L'] for x,y,d in G.edges(data=True) if x in lab and y in lab and lab[x]!=lab[y])
def bt(idx):
    if time.time()-t0>TL: return True
    if idx==len(order):
        LEAVES[0]+=1
        sc=sum(cscore(choice[d][2]) for d in order)+2*pccut()
        if BEST[0] is None or sc<BEST[0][0]: BEST[0]=(sc,{d:choice[d] for d in order})
        return LEAVES[0]>=MAXL
    d=order[idx]
    for key,v in cand[d]:
        P=[list(p) for p in key]
        for L in labellings(P,d,lim=200):
            add={}
            for j,pc in enumerate(L): add.setdefault(pc,[]).extend(P[j])
            for pc,us in add.items(): pcunits[pc].extend(us)
            done_d.add(d); ok=True
            for pc in add:
                if complete(pc) and not pc_ok(pcunits[pc]): ok=False; break
            if ok:
                choice[d]=(P,L,v)
                if bt(idx+1): return True
            done_d.discard(d)
            for pc,us in add.items():
                for x in us: pcunits[pc].remove(x)
    return False
TL=float(sys.argv[4]); MAXL=int(sys.argv[5]); bt(0); ok=BEST[0] is not None; print('solved',ok,LEAVES[0],round(time.time()-t0,1)); choice=BEST[0][1] if ok else {}
if ok:
    pickle.dump(choice,open('/tmp/fd/sol_'+sys.argv[3]+'.pkl','wb'))
    for d,(P,L,v) in choice.items(): print(d,len(P),[round(x,3) for x in v])
