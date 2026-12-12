import pickle, pandas as pd, json
res=pickle.load(open('out/pcplans.pkl','rb')); S=pickle.load(open('out/seats15.pkl','rb')); NM={s['name']:s for s in S}
import geopandas as gpd, ast
U=gpd.read_file('out/units.gpkg'); U['old']=U.old.apply(ast.literal_eval)
for s_ in S:
    o={}
    for d in U[U.label.isin(s_['names'])&(U.District==s_['dist'])].old:
        for k,v in d.items(): o[k]=o.get(k,0)+v
    s_['old']=o
V3={r.ac:(r.bjp,r.brs,r.inc) for r in pd.read_csv('v2023.csv').itertuples()}
def v23(names):
    b=r=i=p=0
    for n in names:
        s=NM[n]
        for k,v in s['old'].items(): x=V3[k]; b+=x[0]*v; r+=x[1]*v; i+=x[2]*v
        p+=s['pop']
    return b/p,r/p,i/p
P=pickle.load(open('out/pcsel.pkl','rb'))
shown={frozenset((frozenset(p['seats']),p['out']) for p in P[k]['pcs']) for k in ['pc1','pc2','pc3']}
ok=[r for r in res if r['maxdev']<=10]
ok.sort(key=lambda r:(r['dsplit'],r['maxdev']))
top=[]; seen=set(shown)
for r in ok:
    key=frozenset((frozenset(p['seats']),p['out']) for p in r['pcs'])
    if key in seen: continue
    seen.add(key)
    pcs=[]
    for p in r['pcs']:
        b,br,i=v23(p['seats'])
        pcs.append(dict(seats=p['seats'],out=p['out'],nout=7-len(p['seats']),pop=p['pop'],dev=p['dev'],sc=p['sc'],st=p['st'],b24=p['bjp'],i24=p['inc'],b3=b,r3=br,i3=i))
    top.append(dict(dsplit=r['dsplit'],maxdev=r['maxdev'],bjp=r['bjp'],pcs=pcs))
    if len(top)==10: break
for t in top:
    print(t['dsplit'],round(t['maxdev'],1),t['bjp'])
    for p in t['pcs']: print('   ',p['seats'],p['out'],p['nout'],round(p['st'],1),round(p['sc'],1),round(p['b24']-p['i24'],1),'23:',round(p['b3'],1),round(p['r3'],1),round(p['i3'],1))
json.dump(top,open('out/pctop.json','w'),indent=1)
