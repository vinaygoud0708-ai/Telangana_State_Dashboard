import json, geopandas as g
u=g.read_file('/mnt/project-files/telangana-179-erstwhile/units.gpkg')
s=json.load(open('seats.json'))
dd=json.load(open('draft2.json')); P,SC,ST=dd['P'],dd['SC'],dd['ST']
print('ST seats',ST/P*182,'SC',SC/P*182)
chunks=[]
for d,grp in u.groupby('nd'):
    avg=grp['pop'].sum()/s[d]
    gg=grp.assign(r=grp.st/grp['pop']).sort_values('r',ascending=False)
    acc=0;st=0;k=0
    for _,r in gg.iterrows():
        acc+=r['pop'];st+=r.st
        if acc>=avg*0.95:
            chunks.append((st/acc*100,d,k)); k+=1; acc=0; st=0
            if k>=s[d]: break
chunks.sort(reverse=True)
for i,c in enumerate(chunks[:24]): print(i+1,round(c[0],1),c[1])
from collections import Counter
print(Counter(c[1] for c in chunks[:17]))
json.dump(chunks[:24],open('stchunks.json','w'))
