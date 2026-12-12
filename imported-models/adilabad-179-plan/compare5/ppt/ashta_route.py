exec(open('/tmp/ashta/an.py').read().split("for df,n")[0])
import networkx as nx, numpy as np, pickle
from shapely.geometry import Point, LineString
from shapely.ops import unary_union
u=gpd.read_file('/tmp/w/out/units2.gpkg')
U=lambda n:u[u.label==n].geometry.iloc[0]
LOK,BAS,MUD=U('Lokeshwaram'),U('Basar'),U('Mudhole')
A=dv[dv.nm=='Ashta'].geometry.iloc[0]
inL=dv[dv.geometry.within(LOK)]; print('Lok places',inL.nm.tolist())
inM=dv[dv.geometry.within(MUD)]; print('Mud places',inM.nm.tolist())
sg2=sg[sg['class']!='standard_gauge']
G=nx.Graph(); R=lambda p:(round(p[0]),round(p[1]))
ci=list(sg2.columns).index('class')
for r in sg2.itertuples(index=False):
    gs=r.geometry.geoms if r.geometry.geom_type=='MultiLineString' else [r.geometry]
    for g in gs:
        c=list(g.coords)
        for a,b in zip(c[:-1],c[1:]): G.add_edge(R(a),R(b),w=Point(a).distance(Point(b)),cl=r[ci])
three=unary_union([BAS,LOK,MUD]).buffer(60)
H=G.subgraph([n for n in G.nodes if three.contains(Point(n))]).copy()
nodes=np.array(list(H.nodes))
def near(p):
    d=np.hypot(nodes[:,0]-p.x,nodes[:,1]-p.y); return tuple(nodes[d.argmin()])
B=dv[dv.nm=='Basar'].geometry.iloc[0]
hq=[n for n in inL.nm if n and 'oke' in n]; print('hq',hq)
Lk=inL[inL.nm==hq[0]].geometry.iloc[0] if hq else LOK.representative_point()
def path(a,b):
    p=nx.shortest_path(H,a,b,weight='w'); return p,sum(H[x][y]['w'] for x,y in zip(p[:-1],p[1:]))
p1,l1=path(near(B),near(A)); p2,l2=path(near(A),near(Lk))
print('Basar->Ashta km',round(l1/1000,1),' Ashta->Lok HQ km',round(l2/1000,1))
# where route 2 enters Lokeshwaram
ent=[Point(n) for n in p2 if LOK.contains(Point(n))][0]
print('enters Lok at', ent, 'km from Ashta', round(ent.distance(A)/1000,1))
near_names=lambda pt:[ (n,round(g.distance(pt)/1000,1)) for n,g in zip(dv.nm,dv.geometry) if g.distance(pt)<3000]
print('names near route2 midpoints', near_names(ent))
print('villages along route2', sorted({n for pt in p2[::max(1,len(p2)//15)] for n,_ in near_names(Point(pt))}))
pickle.dump(dict(A=A,B=B,Lk=Lk,r1=LineString(p1),r2=LineString(p2),l1=l1,l2=l2,ent=ent,
  places={n:g for n,g in zip(dv.nm,dv.geometry) if g.within(unary_union([BAS,LOK,MUD]).buffer(3000))}),open('/tmp/w/ppt/ashta.pkl','wb'))
