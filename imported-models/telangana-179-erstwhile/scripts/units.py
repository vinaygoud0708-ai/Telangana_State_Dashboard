import geopandas as gpd, pandas as pd, numpy as np, re, difflib, json
from shapely.ops import unary_union
from shapely.geometry import box
CRS=32644
d=pd.read_excel('/tmp/up/c.xlsx','Sheet1'); d=d[d.new_district!='Transferred to AP (Polavaram)'].copy()
d['ghmc']=d.village_name_2011.str.contains('GHMC',na=False)
# erstwhile district per new mandal = majority
od=d.groupby(['new_district','new_mandal','old_district']).TOT_P.sum().reset_index().sort_values('TOT_P').drop_duplicates(['new_district','new_mandal'],keep='last')
OD={(a,b):c for a,b,c in zip(od.new_district,od.new_mandal,od.old_district)}
agg=lambda x: pd.Series({'pop':x.TOT_P.sum(),'sc':x.P_SC.sum(),'st':x.P_ST.sum()})
C=d.groupby(['new_district','new_mandal','ghmc'])[['TOT_P','P_SC','P_ST']].sum().reset_index()
m=gpd.read_file('/tmp/geo/m/M.shp').set_crs(CRS,allow_override=True); m['geometry']=m.geometry.buffer(0)
dm={'Jagitial':'Jagtial','Jangoan':'Jangaon','Jayashankar Bhupalapally':'Jayashankar Bhupalpally','Kumuram Bheem Asifabad':'Kumurambheem Asifabad','Ranga Reddy':'Rangareddy'}
inv={v:k for k,v in dm.items()}
n=lambda s: re.sub(r'[^a-z]','',re.sub(r'\(.*?\)','',str(s).lower()))
FIX={('Jogulamba Gadwal','Ieeja'):'Aiza',('Hyderabad','Ameerpet'):'Ammerpet',('Jayashankar Bhupalapally','Mutharam Mahadevpur'):'MahaMutharam',
('Medak','Shankarampet (R)'):'Shankarampet_R',('Jayashankar Bhupalapally','Mahadevpur'):'Mahadevpur',('Medak','Shankarampet (A)'):'Shankarampet_A',('Hyderabad','Amberpet'):'Amberpet'}
# shp polygon -> census key
cen=sorted(set(zip(C.new_district,C.new_mandal)))
s2c={}
for a,b in cen:
    D=dm.get(a,a); cand=list(m[m.District==D].Mandal)
    best=FIX.get((a,b)) or max(cand,key=lambda x: difflib.SequenceMatcher(None,n(b),n(x)).ratio())
    s2c[(D,best)]=(a,b)
MERGE={('Medchal Malkajgiri','Kukatpally'):('Medchal Malkajgiri','Balanagar'),('Medchal Malkajgiri','Alwal'):('Medchal Malkajgiri','Malkajgiri'),('Nizamabad','Nizamabad South'):('Nizamabad','Nizamabad North')}
m['ckey']=[s2c.get((a,b)) or MERGE.get((a,b)) for a,b in zip(m.District,m.Mandal)]
assert m.ckey.notna().all(), m[m.ckey.isna()]
# ---- GHMC wards
w=gpd.read_file('/tmp/geo/gh.json').to_crs(CRS); w['geometry']=w.geometry.buffer(0)
w['wname']=w.name.str.replace(r'^Ward \d+ ','',regex=True)
P={l.split('|')[1]:int(l.split('|')[2]) for l in open('/tmp/w/ward2011.txt').read().split(chr(10)) if l}; keys={n(k):v for k,v in P.items()}; avgw=np.mean(list(P.values()))
w['p01']=[keys[difflib.get_close_matches(n(x),list(keys),n=1,cutoff=0.8)[0]] if difflib.get_close_matches(n(x),list(keys),n=1,cutoff=0.8) else avgw for x in w.wname]
# ward -> shp mandal by largest overlap
def host(geom):
    c=m[m.intersects(geom)]; ov=c.intersection(geom).area; return c.index[np.argmax(ov.values)]
w['mi']=[host(g) for g in w.geometry]
POOLMAP={'Kapra':('Medchal Malkajgiri','Keesara'),'Bachupally':('Medchal Malkajgiri','Qutballapur'),'Dundigal Gandimaisamma':('Medchal Malkajgiri','Qutballapur'),
'Gandipet':('Ranga Reddy','Rajendranagar'),'Balapur':('Ranga Reddy','Saroornagar'),'Ameenpur':('Sangareddy','Patancheru'),'Abdullapurmet':('Ranga Reddy','Hayathnagar')}
w['pool']=[POOLMAP.get(m.Mandal[i]) or m.ckey[i] for i in w.mi]
G=C[C.ghmc].set_index(['new_district','new_mandal'])
# Hyderabad Musheerabad non-GHMC rows etc. count with GHMC pool for Hyd district
pools={k:(r.TOT_P,r.P_SC,r.P_ST) for k,r in G.iterrows()}
for k in [x for x in cen if x[0]=='Hyderabad']:
    t=C[(C.new_district==k[0])&(C.new_mandal==k[1])][['TOT_P','P_SC','P_ST']].sum(); pools[k]=tuple(t)
haspool=set(w.pool)
for k in pools:
    if k not in haspool: print('POOL WITHOUT WARDS',k,pools[k])
for k in haspool:
    if k not in pools: print('WARDS WITHOUT POOL',k, (w.pool==k).sum())
rows=[]
w['edist']=[OD.get(POOLMAP.get(m.Mandal[i]) or m.ckey[i]) for i in w.mi]
for e,grp in w.groupby('edist'):
    ks=[k for k in pools if OD[k]==e and k in haspool]
    p=sum(pools[k][0] for k in ks); sc=sum(pools[k][1] for k in ks); st=sum(pools[k][2] for k in ks); tot=grp.p01.sum()
    print('GHMC pool',e,p,len(grp))
    for i,r in grp.iterrows():
        f=r.p01/tot
        rows.append(dict(name='వార్డు '+r.wname, en=r.wname, kind='ward', nd=m.ckey[r.mi][0], cm=m.ckey[r.mi][1], ed=e, pop=p*f, sc=sc*f, st=st*f, geometry=r.geometry))
wun=unary_union(w.geometry)
# ---- mandals
nonG=C[~C.ghmc].groupby(['new_district','new_mandal'])[['TOT_P','P_SC','P_ST']].sum()
done=set()
for ck,grp in m.groupby('ckey'):
    geom=unary_union(grp.geometry)
    if ck in pools or any(grp.index.isin(w.mi)):
        geom=geom.difference(wun)
        if ck in nonG.index and ck[0]!='Hyderabad': p,sc,st=nonG.loc[ck]
        else: p=sc=st=0
        if ck in pools and ck not in haspool: p,sc,st=p+pools[ck][0],sc+pools[ck][1],st+pools[ck][2]
        if geom.area<2e6 and p==0: continue
        rows.append(dict(name=ck[1]+' (GHMC బయట)',en=ck[1]+' (outside GHMC)',kind='rest',nd=ck[0],cm=ck[1],ed=OD[ck],pop=p,sc=sc,st=st,geometry=geom)); continue
    t=C[(C.new_district==ck[0])&(C.new_mandal==ck[1])][['TOT_P','P_SC','P_ST']].sum()
    rows.append(dict(name=ck[1],en=ck[1],kind='mandal',nd=ck[0],cm=ck[1],ed=OD[ck],pop=t.TOT_P,sc=t.P_SC,st=t.P_ST,geometry=geom))
U=gpd.GeoDataFrame(rows,crs=CRS)
print(len(U), U['pop'].sum()); print(U.groupby('ed')['pop'].sum())
U.to_file('/tmp/w/units0.gpkg')
