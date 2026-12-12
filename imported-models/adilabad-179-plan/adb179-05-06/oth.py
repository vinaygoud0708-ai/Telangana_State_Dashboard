import sys,os; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
src=open('calc.py').read().split('R={}')[0]; exec(src)
from shapely.ops import unary_union
import networkx as nx
os.chdir('/tmp/w')
P=[('C1 Bhainsa (red)',['Bhainsa','Kubeer','Tanoor','Mudhole'],-2492),
('C2 Sarangapur-Basar (green)',['Kuntala','Sarangapur','Narsapur G','Dilawarpur','Lokeshwaram','Basar','Soan'],2492+192),
('C3 Nirmal town (yellow)',['Nirmal','Nirmal Rural E','Nirmal Rural W','Laxmanchanda','Mamda'],-192),
('C4 Khanapur-Utnur (dark blue)',['Utnur','Pembi','Kaddampeddur','Khanapur','Dasturabad','Sirikonda'],0),
('C5 Boath (orange)',['Talamadugu','Gudihathnur','Bazarhathnoor','Boath + Sonala','Ichoda','Neradigonda'],0),
('C6 Adilabad (purple)',['Bheempoor','Tamsi','Adilabad Urban','Mavala'],0),
('C7 Jainad-Narnoor (light blue)',['Bhoraj + Jainad + Sathnala','Bela','Adilabad Rural','Gadiguda','Narnoor','Inderavelly'],0),
('C8 Asifabad-Jainoor (magenta)',['Jainoor','Sirpur U','Kerameri','Wankidi','Asifabad','Rebbena'],0),
('C9 Tiryani-Luxettipet (yellow-green)',['Lingapur','Tiryani','Jannaram','Kasipet','Dandepalle','Luxettipet'],0),
('C10 Kagaznagar (pink)',['Kouthala','Sirpur T','Chintalamanepally','Kagaznagar'],0),
('C11 Bellampalli-Bejjur (teal)',['Bejjur','Penchikalpet','Dahegaon','Bheemini','Kannepalli','Tandur','Bellampalle'],0),
('C12 Chennur-Mandamarri (lavender)',['Vemanpalle','Nennel','Kotapalle','Mandamarri','Bheemaram','Chennur','Jaipur'],0),
('C13 Mancherial (brown)',['Hajipur','Mancherial','Naspur'],0)]
AV=195551; out=[]
geo=[unary_union([G[m].buffer(60) for m in ms]).buffer(-60) for _,ms,_ in P]
for (n,ms,adj),g in zip(P,geo):
    p=sum(POP[m] for m in ms)+adj; sc=sum(SC[m] for m in ms); st=sum(ST[m] for m in ms)
    rc,bad=roadcost(ms); ds=sorted({DIST[m] for m in ms})
    pieces=g.geoms.__len__() if g.geom_type=='MultiPolygon' else 1
    out.append((n,p,(p/AV-1)*100,sc/p*100,st/p*100,ds,bad,pieces))
    print(f"{n:38s} {p:>8,} {(p/AV-1)*100:+6.1f}% SC {sc/p*100:5.1f} ST {st/p*100:5.1f} pieces {pieces} {','.join(d[:4] for d in ds)} noroad {bad}")
print('SC rank', sorted(range(13),key=lambda i:-out[i][3])[:4]); print('ST rank', sorted(range(13),key=lambda i:-out[i][4])[:4])
A=[(i,j) for i in range(13) for j in range(i+1,13) if geo[i].buffer(50).intersects(geo[j])]
print('adj',[(i+1,j+1) for i,j in A if i>=9 or j>=9])
print('AMR-side C2 lead', votes(P[1][1]), 'C3', votes(P[2][1]))
for k in (2,5):
    g=geo[k]; print(P[k][0],[round(x.area/1e6,1) for x in g.geoms])
    for m in P[k][1]:
        gm=G[m]; parts=gm.geoms if gm.geom_type=='MultiPolygon' else [gm]
        print('  ',m,[round(x.area/1e6,1) for x in parts])
