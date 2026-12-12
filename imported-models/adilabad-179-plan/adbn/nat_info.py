from seats import *
import pandas as pd, networkx as nx, itertools, json
b=pd.read_csv('/mnt/project-files/adilabad-geography/mandal_borders.csv')
G2U={'Bhoraj':'Bhoraj + Jainad + Sathnala','Jainad':'Bhoraj + Jainad + Sathnala','Sathnala':'Bhoraj + Jainad + Sathnala','Boath':'Boath + Sonala','Sonala':'Boath + Sonala'}
def unit(x): 
    x=G2U.get(x,x); return x
SEATOF={}
for k,(nm,ms) in enumerate(SEATS):
    for m in ms: SEATOF[m]=k
    if 'Nirmal Rural W' in ms: SEATOF['Nirmal Rural']=k
RK={'none':0,'weak':1,'medium':2,'strong':3}
geo=pd.read_csv('/mnt/project-files/adilabad-geography/mandal_geography.csv')
HW={}
for r in geo.itertuples():
    HW[unit(r.name)]=HW.get(unit(r.name),set())|set(eval(r.highways))
for k,(nm,ms) in enumerate(SEATS):
    ms2=set('Nirmal Rural' if m.startswith('Nirmal Rural') else m for m in ms)
    H=nx.Graph(); H.add_nodes_from(ms2); ext=[]
    for r in b.itertuples():
        a,c=unit(r.a),unit(r.b)
        if a==c: continue
        if a in ms2 and c in ms2:
            w=RK[r.link]; 
            if H.has_edge(a,c) and H[a][c]['w']>=w: continue
            H.add_edge(a,c,w=w,info=f"{r.link}|{r.roads_txt}|{r.barrier}|{r.rivers}")
        elif (a in ms2)!=(c in ms2):
            o=c if a in ms2 else a
            if r.barrier!='open' or r.rivers!='{}': ext.append(f"{a}-{c}:{SEATOF.get(o,'?')+1 if o in SEATOF else '?'}:{r.barrier}:{r.rivers}:{r.link}:{r.protected}")
    T=nx.maximum_spanning_tree(H,weight='w')
    print(f"\n## {k+1} {nm}  HW:",sorted(set().union(*[HW.get(m,set()) for m in ms2])))
    for x,y,d in T.edges(data=True): print('   in',x,'-',y,d['info'])
    for e in ext: print('   out',e)
