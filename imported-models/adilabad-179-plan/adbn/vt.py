from nat2 import *
import ast
uo=gpd.read_file('/tmp/w/out/units.gpkg'); OLD=[ast.literal_eval(x) for x in uo.old]
F=json.load(open('/mnt/project-files/adilabad-computer-maps/f20units.json'))
V24={r.segment:(r.bjp24,r.inc24) for r in pd.read_csv('/mnt/project-files/adilabad-pc/ls2024_segments.csv').itertuples()}
V23={r.ac:(r.bjp,r.brs,r.inc) for r in pd.read_csv('/mnt/project-files/adilabad-computer-maps/v2023.csv').itertuples()}
def uv(i):
    if DI[i]=='Nirmal':
        a,b=F[L[i]]['y23'],F[L[i]]['y24']; return (b[2],b[1]),(a[2],a[0],a[1])
    p=POP[i]; v24=[0,0]; v23=[0,0,0]
    for ac,x in OLD[i].items():
        for k in range(2): v24[k]+=V24[ac][k]*x/p
        for k in range(3): v23[k]+=V23[ac][k]*x/p
    return tuple(v24),tuple(v23)
UV=[uv(i) for i in range(len(L))]
def votes(s):
    p=sum(POP[i] for i in s)
    b24=sum(UV[i][0][0]*POP[i] for i in s)/p; i24=sum(UV[i][0][1]*POP[i] for i in s)/p
    a=[sum(UV[i][1][k]*POP[i] for i in s)/p for k in range(3)]
    return round(a[0]-max(a[1],a[2]),1), round(b24-i24,1)
