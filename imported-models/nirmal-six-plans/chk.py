import json,sys; sys.path.insert(0,'/mnt/project-files/nirmal-six-plans')
import geopandas as gpd, networkx as nx
from data6 import F,POP
R={o['rank']:o for o in json.load(open('scored.json'))}
SEL=[8,11,27,13,6,2,15,3,19,7,30,12,31,62,32]
M=gpd.read_file('/tmp/w/shp/M.shp'); M['geometry']=M.geometry.buffer(0)
A=M[M.District=='Nirmal'].copy(); A['label']=A.Mandal.str.replace('_',' ')
A=A.dissolve(by='label').reset_index(); G={r.label:r.geometry for r in A.itertuples()}
print('Nirmal Rural type',G['Nirmal Rural'].geom_type)
def sh(a,b): return G[a].boundary.intersection(G[b].buffer(5)).length
E={(a,b) for a in G for b in G if a<b and sh(a,b)>500}
probs=[]
for r in SEL:
    o=R[r]; S=o['seats']; tot=0
    for n,s in S.items():
        g=nx.Graph(); g.add_nodes_from(s['names']); g.add_edges_from([(a,b) for a,b in E if a in s['names'] and b in s['names']])
        if not nx.is_connected(g): probs.append((r,n,'not connected'))
        if 'Nirmal Rural' in s['names'] and 'Nirmal' not in s['names']: probs.append((r,n,'rural w/o town'))
        rows={m:POP[m] for m in s['names']}
        for v,m,pp,src,tg in o['moves']:
            if src==n: rows[m]-=pp
        extra=[(m,pp) for v,m,pp,src,tg in o['moves'] if tg==n]
        T=sum(rows.values())+sum(p for _,p in extra); tot+=T
        if abs(T-s['pop'])>0.5: probs.append((r,n,'pop',T,s['pop']))
        if not 173095<=T<=211561: probs.append((r,n,'band',T))
        for y in ('y23','y24'):
            for i in range(4):
                v=(sum(q*F[m][y][i] for m,q in rows.items())+sum(p*F[m][y][i] for m,p in extra))/T
                if abs(v-s[y][i])>1e-6: probs.append((r,n,y,i))
    if tot!=709418: probs.append((r,'total',tot))
    for v,m,pp,src,tg in o['moves']:
        if m not in S[src]['names']: probs.append((r,v,'src wrong'))
        if not any(sh(m,x)>500 for x in S[tg]['names']): probs.append((r,v,'village mandal not touching target'))
print('problems:',probs)
