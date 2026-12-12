import sys,os,io,contextlib; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    from seatsC import *
os.chdir('/tmp/w/n5')
import pickle, networkx as nx, pulp
pts,cell,V=pickle.load(open('bhcells.pkl','rb'))
N=[n for n in cell if V[n][0]>0 or True]; E=[(a,b) for i,a in enumerate(N) for b in N[i+1:] if cell[a].buffer(60).intersects(cell[b])]
tA={n for n in N if any(cell[n].buffer(100).intersects(G[m]) for m in ['Kubeer','Kuntala','Narsapur G'])}
tS={n for n in N if any(cell[n].buffer(100).intersects(G[m]) for m in ['Tanoor','Mudhole','Lokeshwaram'])}
AP=sum(POP[m] for m in ['Dilawarpur','Sarangapur','Narsapur G','Kuntala','Kubeer'])
SP=sum(POP[m] for m in ['Tanoor','Mudhole','Basar','Lokeshwaram'])+POP['Bhainsa']
LO,HI=159619.5,195089.9; lo=max(LO-AP,SP-HI); hi=min(HI-AP,SP-LO); print('A range',lo,hi)
def solve(target_hi=None):
    m=pulp.LpProblem('b',pulp.LpMinimize)
    x={n:pulp.LpVariable('x'+str(i),cat='Binary') for i,n in enumerate(N)}
    m+=pulp.lpSum(V[n][1]*x[n] for n in N)
    m+=pulp.lpSum(V[n][0]*x[n] for n in N)>=lo; m+=pulp.lpSum(V[n][0]*x[n] for n in N)<=hi
    m+=x['Bhainsa (M)']==0
    BIG=len(N)
    for side,T,val in (('a',tA,1),('s',tS,0)):
        inside=lambda n:x[n] if val==1 else 1-x[n]
        f={}
        for a,b in E: f[(a,b)]=pulp.LpVariable(f'f{side}_{N.index(a)}_{N.index(b)}',0); f[(b,a)]=pulp.LpVariable(f'f{side}_{N.index(b)}_{N.index(a)}',0)
        r={n:pulp.LpVariable(f'r{side}{N.index(n)}',0) for n in T}  # root supply
        y={n:pulp.LpVariable(f'y{side}{N.index(n)}',cat='Binary') for n in T}
        m+=pulp.lpSum(y.values())==1
        for n in T: m+=r[n]<=BIG*y[n]; m+=y[n]<=inside(n)
        for n in N:
            inflow=pulp.lpSum(f[(a,b)] for (a,b) in f if b==n)+ (r[n] if n in r else 0)
            outflow=pulp.lpSum(f[(a,b)] for (a,b) in f if a==n)
            m+=inflow-outflow==inside(n)
        for (a,b),v in f.items(): m+=v<=BIG*inside(a); m+=v<=BIG*inside(b)
    m.solve(pulp.PULP_CBC_CMD(msg=0,timeLimit=200))
    S=[n for n in N if x[n].value()>0.5]; return pulp.LpStatus[m.status],S
st,S=solve()
p=sum(V[n][0] for n in S); s=sum(V[n][1] for n in S)
print(st,p,round(s/p*100,2),sorted(S))
pickle.dump(S,open('bhA.pkl','wb'))
