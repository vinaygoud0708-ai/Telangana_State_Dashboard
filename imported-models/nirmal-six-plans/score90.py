import sys,json,re; sys.path.insert(0,'/mnt/project-files/nirmal-six-plans')
import numpy as np, geopandas as gpd
from shapely.ops import unary_union
from data6 import F,POP
from parse90 import TE
P90=json.load(open('/tmp/w/t15/plans90.json'))
SNE={'నిర్మల్':'Nirmal'}; SNE.update({v:k for k,v in TE.items() if k!='Nirmal'})
LO,HI=0.9*35003674/182,1.1*35003674/182
M=gpd.read_file('/tmp/w/shp/M.shp'); M['geometry']=M.geometry.buffer(0)
A=M[M.District=='Nirmal'].copy(); A['label']=A.Mandal.str.replace('_',' ')
G={r.label:r.geometry for r in A.dissolve(by='label').reset_index().itertuples()}
def prob23(y,amax=8,khan=False,N=40000,seed=2):
    g=np.random.default_rng(seed); r,c,b,o=y
    k=g.uniform(0,.8,N); a=g.uniform(0,amax,N); e=g.normal(0,2,N)
    if not khan:
        m=b-np.maximum(np.maximum((1-k)*c,r+k*c),o)-2*a+e
    else:
        rr=r+k*c; ii=(1-k)*c-a; bb=np.where(b>=rr,b+a,b); rr=np.where(rr>b,rr+a,rr)
        m=bb-np.maximum(np.maximum(ii,rr),o)+e
    return float((m>0).mean())
def pieces(g):
    g=g.buffer(1); return len(g.geoms) if g.geom_type=='MultiPolygon' else 1
def build(rank):
    p=P90[str(rank)]
    seats={}
    for s in p['seats']:
        nm=SNE[s['nm']]; seats[nm]=dict(names=list(s['names']),rows=[(m,POP[m]) for m in s['names']],pdf_pop=s['pop'],pdf_nums=s['nums'])
    moves=[]
    if p['tgt']:
        for v,m,pp,tgt in p['vill']:
            tg=SNE[tgt]
            src=[n for n,s in seats.items() if m in s['names']][0]
            moves.append((v,m,pp,src,tg))
            seats[src]['rows']=[(mm,q-(pp if mm==m else 0)) for mm,q in seats[src]['rows']]
            seats[tg]['rows'].append((m,pp))
    out=dict(rank=rank,moves=moves,fixable=p['fixable'],seats={})
    ok=True; comp=1
    for nm,s in seats.items():
        T=sum(q for _,q in s['rows'])
        y23=[sum(q*F[m]['y23'][i] for m,q in s['rows'])/T for i in range(4)]
        y24=[sum(q*F[m]['y24'][i] for m,q in s['rows'])/T for i in range(4)]
        g=unary_union([G[m] for m in s['names']]); pc=pieces(g)
        cm=g.area/g.convex_hull.area
        # whole-mandal check vs pdf
        W=sum(POP[m] for m in s['names']); W23=[sum(POP[m]*F[m]['y23'][i] for m in s['names'])/W for i in range(4)]
        chk=abs(W/1e5-s['pdf_pop'])<0.006 and abs(W23[2]-float(s['pdf_nums'][0]))<0.06 and abs(W23[0]-float(s['pdf_nums'][1]))<0.06
        out['seats'][nm]=dict(names=s['names'],pop=T,y23=y23,y24=y24,pieces=pc,comp=cm,chk=chk,
            p=prob23(y23,khan=('Khanapur' in s['names'])))
        if pc>1 or not (LO<=T<=HI): ok=False
        comp=min(comp,cm)
    # village source mandal must touch target seat
    for v,m,pp,src,tg in moves:
        tgg=unary_union([G[x] for x in seats[tg]['names']])
        if G[m].buffer(5).intersection(tgg).length<200 and G[m].buffer(5).intersection(tgg).area<1e4: ok=False
    out['ok']=ok and p['fixable']; out['comp']=comp; out['nv']=len(moves)
    S=out['seats']; out['amr']=S['Nirmal']['p']; out['exp']=sum(x['p'] for x in S.values())
    return out
if __name__=='__main__':
    R=[build(r) for r in range(1,91)]
    json.dump(R,open('/tmp/w/t15/scored.json','w'))
    print('pdf check fails:',[(o['rank'],n) for o in R for n,s in o['seats'].items() if not s['chk']])
    for o in R:
        if o['rank'] in (21,26,28,29,16,4):
            print(o['rank'],o['ok'],round(o['comp'],2),o['nv'],{n:round(s['p']*100) for n,s in o['seats'].items()})
