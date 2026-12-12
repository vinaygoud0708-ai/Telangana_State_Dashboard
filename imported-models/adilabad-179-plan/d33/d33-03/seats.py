import sys,os; sys.path.insert(0,'/tmp/w/all'); _c=os.getcwd(); os.chdir('/tmp/w/all')
from plans import *
os.chdir(_c)
import json, pandas as pd, ast

sys.path.insert(0,'/tmp/w/d33c'); from sarsplit import build as _sb, V as _SV, AMRV
_pts,_cell=_sb(G)
_a=unary_union([_cell[v] for v in AMRV]); _b=unary_union([c for v,c in _cell.items() if v not in AMRV])
for _k,_vs,_g in (('Sarangapur (AMR part)',AMRV,_a),('Sarangapur (rest)',[v for v in _SV if v not in AMRV],_b)):
    POP[_k]=sum(_SV[v][0] for v in _vs); SC[_k]=sum(_SV[v][1] for v in _vs); ST[_k]=sum(_SV[v][2] for v in _vs); MUS[_k]=MUS['Sarangapur']*POP[_k]/POP['Sarangapur']; DIST[_k]='Nirmal'; G[_k]=_g
L[:]=[x for x in L if x!='Sarangapur']+['Sarangapur (AMR part)','Sarangapur (rest)']
SEATS=[  # (name, mandals, district, pc)  pc2 = AMR PC (6), pc1 = other PC (7), pc3 = to Peddapalli
('Nirmal Rural–Narsapur (AMR)',['Nirmal Rural W','Sarangapur (AMR part)','Dilawarpur','Narsapur G','Kuntala','Kubeer','Tanoor'],'Nirmal',2),
('Mudhole–Bhainsa',['Mudhole','Basar','Bhainsa','Lokeshwaram'],'Nirmal',2),
('Khanapur',['Khanapur','Kaddampeddur','Dasturabad','Pembi','Mamda','Laxmanchanda'],'Nirmal',2),
('Nirmal Town',['Nirmal','Nirmal Rural E','Sarangapur (rest)','Soan'],'Nirmal',2),
('Adilabad',['Adilabad Urban','Mavala','Talamadugu'],'Adilabad',2),
('Boath',['Boath + Sonala','Ichoda','Neradigonda','Bazarhathnoor','Sirikonda'],'Adilabad',2),
('Jainad–Bela',['Bhoraj + Jainad + Sathnala','Adilabad Rural','Bela','Bheempoor','Gadiguda','Tamsi'],'Adilabad',1),
('Utnoor',['Utnur','Inderavelly','Gudihathnur','Narnoor'],'Adilabad',1),
('Asifabad',['Asifabad','Wankidi','Jainoor','Kerameri','Sirpur U','Lingapur'],'Kumurambheem Asifabad',1),
('Kagaznagar',['Kagaznagar','Rebbena','Tiryani'],'Kumurambheem Asifabad',1),
('Sirpur',['Kouthala','Chintalamanepally','Bejjur','Sirpur T','Dahegaon','Penchikalpet'],'Kumurambheem Asifabad',1),
('Luxettipet',['Jannaram','Luxettipet','Dandepalle','Hajipur'],'Mancherial',1),
('Bellampalli',['Bellampalle','Tandur','Kasipet','Kannepalli','Vemanpalle','Bheemini'],'Mancherial',1),
('Mancherial',['Mandamarri','Mancherial','Nennel'],'Mancherial',3),
('Chennur',['Naspur','Chennur','Jaipur','Kotapalle','Bheemaram'],'Mancherial',3)]
assert sorted(m for _,ms,_,_ in SEATS for m in ms)==sorted(L)
NSEAT={'Adilabad':4,'Kumurambheem Asifabad':3,'Mancherial':4,'Nirmal':4}
DPOP={d:sum(POP[m] for m in L if DIST[m]==d) for d in NSEAT}
# votes: Nirmal mandal level, others AC level
F=json.load(open('/mnt/project-files/adilabad-computer-maps/f20units.json'))
uo=gpd.read_file('/tmp/w/out/units.gpkg'); OLD={l:ast.literal_eval(x) for l,x in zip(uo.label,uo.old)}
V24={r.segment:(r.bjp24,r.inc24) for r in pd.read_csv('/mnt/project-files/adilabad-pc/ls2024_segments.csv').itertuples()}
V23={r.ac:(r.bjp,r.brs,r.inc) for r in pd.read_csv('/mnt/project-files/adilabad-computer-maps/v2023.csv').itertuples()}
def uv(m):
    if DIST[m]=='Nirmal':
        f=F['Nirmal Rural' if m.startswith('Nirmal Rural') else 'Sarangapur' if m.startswith('Sarangapur') else m]; a,b=f['y23'],f['y24']; return (b[2],max(b[0],b[1])),(a[2],max(a[0],a[1]))
    o=OLD[m]; p=sum(o.values()); v24=[sum(V24[ac][k]*x for ac,x in o.items())/p for k in range(2)]; v23=[sum(V23[ac][k]*x for ac,x in o.items())/p for k in range(3)]
    return (v24[0],v24[1]),(v23[0],max(v23[1],v23[2]))
def votes(ms):
    p=sum(POP[m] for m in ms); a=[sum(uv(m)[1][k]*POP[m] for m in ms)/p for k in range(2)]; b=[sum(uv(m)[0][k]*POP[m] for m in ms)/p for k in range(2)]
    return a[0]-a[1], b[0]-b[1]
def seatsD():
    out=[]
    for nm,ms,d,pc in SEATS:
        p=sum(POP[m] for m in ms); out.append(dict(name=nm,mandals=ms,dist=d,pc=pc,pop=p,sc=sum(SC[m] for m in ms),st=sum(ST[m] for m in ms),mus=sum(MUS[m] for m in ms),geom=unary_union([G[m].buffer(60) for m in ms]).buffer(-60).buffer(0),v=votes(ms)))
    return out
# reservation: district quotas SC Nirmal1 Mancherial1; ST Adilabad2 Asifabad1
SCQ={'Nirmal':1,'Mancherial':1}; STQ={'Adilabad':2,'Kumurambheem Asifabad':1}
def reserve(S):
    R={}
    for d,q in STQ.items():
        ks=sorted([k for k,s in enumerate(S) if s['dist']==d],key=lambda k:-S[k]['st']/S[k]['pop'])[:q]
        for k in ks: R[k]='ST'
    for d,q in SCQ.items():
        ks=sorted([k for k,s in enumerate(S) if s['dist']==d and k not in R],key=lambda k:-S[k]['sc']/S[k]['pop'])[:q]
        for k in ks: R[k]='SC'
    return R
if __name__=='__main__':
    S=seatsD(); R=reserve(S)
    for k,s in enumerate(S):
        da=DPOP[s['dist']]/NSEAT[s['dist']]
        print(k+1,s['name'],s['pop'],round((s['pop']/da-1)*100,1),round((s['pop']/AVG-1)*100,1),'SC',round(s['sc']/s['pop']*100,1),'ST',round(s['st']/s['pop']*100,1),'M',round(s['mus']/s['pop']*100,1),[round(x,1) for x in s['v']],R.get(k,''),s['geom'].buffer(30).geom_type)
    for pc in (1,2,3):
        ks=[k for k,s in enumerate(S) if s['pc']==pc]; p=sum(S[k]['pop'] for k in ks)
        print('PC',pc,p,round(sum(S[k]['sc'] for k in ks)/p*100,1),round(sum(S[k]['st'] for k in ks)/p*100,1))
    print(DPOP)
