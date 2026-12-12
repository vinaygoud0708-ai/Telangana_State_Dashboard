import sys,os; sys.path.insert(0,'/tmp/w/all'); _c=os.getcwd(); os.chdir('/tmp/w/all')
from plans import *
import plans as _pl
import p04
os.chdir(_c)
import json, pandas as pd, ast
from shapely.geometry import Polygon
G['Mudhole (rest)']=G['Mudhole']; G['Mudhole (Ashta)']=Polygon()
F=json.load(open('/mnt/project-files/adilabad-computer-maps/f20units.json'))
uo=gpd.read_file('/tmp/w/out/units.gpkg'); OLD={l:ast.literal_eval(x) for l,x in zip(uo.label,uo.old)}
V24={r.segment:(r.bjp24,r.inc24) for r in pd.read_csv('/mnt/project-files/adilabad-pc/ls2024_segments.csv').itertuples()}
V23={r.ac:(r.bjp,r.brs,r.inc) for r in pd.read_csv('/mnt/project-files/adilabad-computer-maps/v2023.csv').itertuples()}
def base(m):
    if m.startswith('Nirmal Rural'): return 'Nirmal Rural'
    if m.startswith('Mudhole'): return 'Mudhole'
    if m.startswith('Soan ('): return 'Soan'
    return m
def uv(m):
    if DIST[m]=='Nirmal':
        f=F[base(m)]; a,b=f['y23'],f['y24']; return (b[2],max(b[0],b[1])),(a[2],max(a[0],a[1]))
    o=OLD[m]; p=sum(o.values()); v24=[sum(V24[ac][k]*x for ac,x in o.items())/p for k in range(2)]; v23=[sum(V23[ac][k]*x for ac,x in o.items())/p for k in range(3)]
    return (v24[0],v24[1]),(v23[0],max(v23[1],v23[2]))
def votes(ms):
    p=sum(POP[m] for m in ms); a=[sum(uv(m)[1][k]*POP[m] for m in ms)/p for k in range(2)]; b=[sum(uv(m)[0][k]*POP[m] for m in ms)/p for k in range(2)]
    return a[0]-a[1], b[0]-b[1]
NRF=['Nirmal Rural W','Nirmal Rural E']
ADBN_W=[('Adilabad',['Adilabad Urban','Mavala','Talamadugu','Tamsi']),
('Jainad–Narnoor',['Bhoraj + Jainad + Sathnala','Adilabad Rural','Bela','Narnoor','Bheempoor','Gadiguda']),
('Utnoor–Indervelly',['Utnur','Inderavelly','Kaddampeddur','Gudihathnur','Sirikonda','Dasturabad']),
('Boath–Khanapur',['Boath + Sonala','Khanapur','Ichoda','Neradigonda','Bazarhathnoor','Pembi'])]
ADBN01_E=[('Asifabad–Jainoor',['Asifabad','Wankidi','Jainoor','Kerameri','Sirpur U','Lingapur']),
('Kotapalle–Bejjur',['Kotapalle','Bejjur','Dahegaon','Nennel','Kannepalli','Vemanpalle','Penchikalpet','Bheemini']),
('Sirpur–Kagaznagar',['Kagaznagar','Kouthala','Chintalamanepally','Sirpur T']),
('Bellampalli–Rebbena',['Bellampalle','Rebbena','Tandur','Kasipet','Tiryani']),
('Chennur',['Naspur','Chennur','Jaipur','Bheemaram']),('Luxettipet',['Jannaram','Luxettipet','Dandepalle','Hajipur']),('Mancherial',['Mandamarri','Mancherial'])]
AMR179=('AMR',['Nirmal Rural W','Sarangapur','Dilawarpur','Narsapur G','Lokeshwaram','Mudhole','Basar'])
T179=('Nirmal Town',['Nirmal','Nirmal Rural E','Soan','Laxmanchanda','Mamda'])
PLANS={
'ADB179-01':[AMR179]+V3+[BH,T179]+EAST7,
'ADB179-02':[AMR179]+KST+[BH,T179]+EAST7,
'ADBN-01':[('AMR',NRF+['Sarangapur','Mudhole','Lokeshwaram','Narsapur G','Basar'])]+ADBN_W+[BH,('Nirmal Town',['Nirmal','Mamda','Laxmanchanda','Soan','Dilawarpur'])]+ADBN01_E,
'ADBN-02':[('AMR',NRF+['Sarangapur','Mudhole','Lokeshwaram','Narsapur G','Basar'])]+ADBN_W+[BH,('Nirmal Town',['Nirmal','Mamda','Laxmanchanda','Soan','Dilawarpur'])]+EAST7,
'ADBN-03':[('AMR',NRF+['Sarangapur','Dilawarpur','Narsapur G','Lokeshwaram','Kuntala','Basar','Mudhole (Ashta)'])]+ADBN_W+[('Bhainsa–Mudhole',['Bhainsa','Kubeer','Tanoor','Mudhole (rest)']),('Nirmal Town',['Nirmal','Mamda','Laxmanchanda','Soan'])]+EAST7,
}

OTH_W=[('Sarangapur–Basar (AMR side)',['Kuntala','Sarangapur','Narsapur G','Dilawarpur','Lokeshwaram','Basar','Soan','Mudhole (Ashta)']),
('Bhainsa',['Bhainsa','Kubeer','Tanoor','Mudhole (rest)']),
('Nirmal Town',['Nirmal','Nirmal Rural E','Nirmal Rural W','Laxmanchanda','Mamda']),
('Khanapur–Utnoor',['Utnur','Pembi','Kaddampeddur','Khanapur','Dasturabad','Sirikonda']),
('Boath',['Talamadugu','Gudihathnur','Bazarhathnoor','Boath + Sonala','Ichoda','Neradigonda']),
('Adilabad',['Bheempoor','Tamsi','Adilabad Urban','Mavala']),
('Jainad–Narnoor',['Bhoraj + Jainad + Sathnala','Bela','Adilabad Rural','Gadiguda','Narnoor','Inderavelly'])]
E05=[('Asifabad–Jainoor',['Wankidi','Asifabad','Jainoor','Kerameri','Lingapur','Sirpur U']),
('Luxettipet–Jannaram',['Jannaram','Kasipet','Luxettipet','Dandepalle']),
('Tandur–Chennur west',['Bheemaram','Bheemini','Jaipur','Kannepalli','Nennel','Tandur','Rebbena','Tiryani']),
('Mancherial',['Mancherial','Hajipur','Naspur']),
('Bellampalli–Mandamarri',['Bellampalle','Mandamarri']),
('Kagaznagar',['Kouthala','Chintalamanepally','Sirpur T','Kagaznagar']),
('Chennur–Kotapalle',['Chennur','Kotapalle','Vemanpalle','Bejjur','Dahegaon','Penchikalpet'])]
W06=[('AMR',NRF+['Sarangapur','Basar','Lokeshwaram','Mudhole','Narsapur G']),
('Bhainsa',['Kubeer','Kuntala','Bhainsa','Tanoor']),
('Nirmal Town',['Nirmal','Soan','Dilawarpur','Laxmanchanda','Mamda']),
('Boath',['Bazarhathnoor','Boath + Sonala','Gudihathnur','Ichoda','Neradigonda','Sirikonda']),
('Adilabad',['Tamsi','Adilabad Urban','Mavala','Talamadugu']),
('Jainad–Indervelly',['Adilabad Rural','Bela','Bheempoor','Bhoraj + Jainad + Sathnala','Gadiguda','Inderavelly']),
('Khanapur–Utnoor',['Pembi','Narnoor','Utnur','Dasturabad','Kaddampeddur','Khanapur'])]
PLANS['ADB179-05']=OTH_W+E05
PLANS['ADB179-06']=W06+EAST7

# Soan split: villages whose (approx. Voronoi) area touches Nirmal Rural W piece
import pickle as _pk, openpyxl as _ox
_pts,_cell=_pk.load(open('/tmp/w/n78/soancells.pkl','rb'))
SOANW=['Siddankunta (New)','Jafrapur','Shakari','Kadthal']
_ws=_ox.load_workbook('/tmp/x/ec2f0d4e-f275-40ee-9a2c-b71ee65e2cac.xlsx',read_only=True)['Compleate Dist']
_SV={r[7]:(r[9],r[10],r[13]) for r in _ws.iter_rows(values_only=True) if r[6]=='Soan'}
_a='Soan (NR-W side)'; _b='Soan (rest07)'
POP[_a]=sum(_SV[v][0] for v in SOANW); SC[_a]=sum(_SV[v][1] for v in SOANW); ST[_a]=sum(_SV[v][2] for v in SOANW)
POP[_b]=POP['Soan']-POP[_a]; SC[_b]=SC['Soan']-SC[_a]; ST[_b]=ST['Soan']-ST[_a]
MUS[_a]=MUS['Soan']*POP[_a]/POP['Soan']; MUS[_b]=MUS['Soan']-MUS[_a]; DIST[_a]=DIST[_b]='Nirmal'
_ga=unary_union([_cell[v] for v in SOANW]).intersection(G['Soan']).buffer(0)
G[_a]=_ga; G[_b]=G['Soan'].difference(_ga).buffer(0)
AMR07=('AMR side (client)',['Kuntala','Sarangapur','Narsapur G','Dilawarpur','Lokeshwaram','Basar','Mudhole (Ashta)','Nirmal Rural W','Soan (NR-W side)'])
BH07=('Bhainsa',['Bhainsa','Kubeer','Tanoor','Mudhole (rest)'])
T07=('Nirmal Town',['Nirmal','Nirmal Rural E','Laxmanchanda','Mamda','Soan (rest07)'])
PLANS['ADB179-07']=[AMR07,BH07,T07]+OTH_W[3:]+E05
PLANS['ADB179-08']=[AMR07,BH07,T07]+W06[3:]+EAST7

for _code,_vs in (('S7',SOANW+['Madhapur','Pakpatla','Old Pochampad']),):
    _a='Soan (AMR '+_code+')'; _b='Soan (rest '+_code+')'
    POP[_a]=sum(_SV[v][0] for v in _vs); SC[_a]=sum(_SV[v][1] for v in _vs); ST[_a]=sum(_SV[v][2] for v in _vs)
    POP[_b]=POP['Soan']-POP[_a]; SC[_b]=SC['Soan']-SC[_a]; ST[_b]=ST['Soan']-ST[_a]
    MUS[_a]=MUS['Soan']*POP[_a]/POP['Soan']; MUS[_b]=MUS['Soan']-MUS[_a]; DIST[_a]=DIST[_b]='Nirmal'
    _ga=unary_union([_cell[v] for v in _vs]).intersection(G['Soan']).buffer(0)
    G[_a]=_ga; G[_b]=G['Soan'].difference(_ga).buffer(0)
_A7=AMR07[1][:-1]
PLANS['ADB179-07b']=[('AMR side (client)',_A7+['Soan (AMR S7)']),BH07,('Nirmal Town',['Nirmal','Nirmal Rural E','Laxmanchanda','Mamda','Soan (rest S7)'])]+OTH_W[3:]+E05
PLANS['ADB179-07c']=[('AMR side (client)',_A7+['Soan']),BH07,('Nirmal Town',['Nirmal','Nirmal Rural E','Laxmanchanda','Mamda'])]+OTH_W[3:]+E05
ORIG=[m for m in L if m in POP and not m.startswith('Mudhole (')]
def seatsP(code):
    out=[]
    ms_all=[m for _,ms in PLANS[code] for m in ms]
    base_set=sorted(base(m) if m.startswith('Mudhole') else m for m in ms_all)
    for k,(nm,ms) in enumerate(PLANS[code]):
        p=sum(POP[m] for m in ms)
        out.append(dict(name=nm,mandals=ms,pop=p,sc=sum(SC[m] for m in ms),st=sum(ST[m] for m in ms),mus=sum(MUS[m] for m in ms),
             geom=unary_union([G[m].buffer(40) for m in ms]).buffer(-40),v=votes(ms),dists=sorted(set(DIST[m] for m in ms)),pc=1 if k<7 else 2))
    return out
