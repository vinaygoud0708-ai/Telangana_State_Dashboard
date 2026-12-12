import sys; sys.path.insert(0,'/tmp/w/p21')
from data import SEATS,tot
import numpy as np
MV={'Nirmal':25.9}  # AMR seat: Muslim voter share from user's caste/voter file
def mv(n,T): return MV.get(n,T['mus']/T['pop']*100)
def scen(T,M,k,s,base='y24',a=0.0,d=0.0):
    """k: share of non-Muslim Congress votes moving to BRS; s: share of Muslim block going to BRS;
       a: anti-incumbency points moving from BJP to strongest opponent; d: points BJP loses to BRS (assembly-level drop)"""
    r,c,b,o=T[base]; Mb=min(0.9*M,c); nm=c-Mb
    inc=(1-k)*nm+(1-s)*Mb; brs=r+k*nm+s*Mb+d; b=b-d
    opp=max(inc,brs,o); b2=b-a; opp2=opp+a
    return dict(b=b2,inc=inc+(a if opp==inc else 0),brs=brs+(a if opp==brs else 0),m=b2-opp2,M=Mb,nm=nm)
def prob(T,M,amax=8,N=40000,seed=1):
    g=np.random.default_rng(seed); r,c,b,o=T['y24']; dmax=max(T['y24'][2]-T['y23'][2],0)
    d=g.uniform(0,dmax,N); k=g.uniform(.3,.8,N); s=g.uniform(0,1,N); a=g.uniform(0,amax,N); e=g.normal(0,2,N)
    Mb=min(0.9*M,c); nm=c-Mb
    inc=(1-k)*nm+(1-s)*Mb; brs=r+k*nm+s*Mb+d; bb=b-d
    m=bb-np.maximum(np.maximum(inc,brs),o)-2*a+e
    return float((m>0).mean())
if __name__=='__main__':
    for n,rs in SEATS:
        T=tot(rs); M=mv(n,T)
        print(n,round(M,1),[round(scen(T,M,k,s)['m'],1) for k in (.5,.7) for s in (0,.3,.5,1)],'P8',prob(T,M),'P12',prob(T,M,12),'23',round(T['y23'][2]-max(T['y23'][:2]),1))
def prob23(T,amax=8,N=40000,seed=2):
    g=np.random.default_rng(seed); r,c,b,o=T['y23']
    k=g.uniform(0,.8,N); a=g.uniform(0,amax,N); e=g.normal(0,2,N)
    m=b-np.maximum(np.maximum((1-k)*c,r+k*c),o)-2*a+e
    return float((m>0).mean())
