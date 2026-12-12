import geopandas as gpd, pandas as pd, difflib, re, json
g=gpd.read_file('/tmp/geo/m/M.shp')
d=pd.read_excel('/tmp/up/c.xlsx','Sheet1'); d=d[d.new_district!='Transferred to AP (Polavaram)']
dm={'Jagitial':'Jagtial','Jangoan':'Jangaon','Jayashankar Bhupalapally':'Jayashankar Bhupalpally','Kumuram Bheem Asifabad':'Kumurambheem Asifabad','Ranga Reddy':'Rangareddy'}
c=d.groupby(['new_district','new_mandal']).TOT_P.sum().reset_index()
n=lambda s: re.sub(r'[^a-z]','',re.sub(r'\(.*?\)','',str(s).lower()))
res={}; used=set()
for a,b in zip(c.new_district,c.new_mandal):
    D=dm.get(a,a); cand=g[g.District==D]
    names=list(cand.Mandal); best=max(names,key=lambda x: difflib.SequenceMatcher(None,n(b),n(x)).ratio())
    sc=difflib.SequenceMatcher(None,n(b),n(best)).ratio()
    res[(a,b)]=(best,sc)
for k,(m,sc) in sorted(res.items(),key=lambda x:x[1][1]):
    if sc<0.999: print(f'{sc:.2f} | {k[0]} | {k[1]} -> {m}')
from collections import Counter
cnt=Counter((dm.get(k[0],k[0]),v[0]) for k,v in res.items()); print('dups',[k for k,v in cnt.items() if v>1])
allg=set(zip(g.District,g.Mandal)); print('unmatched shp',allg-set(cnt))
