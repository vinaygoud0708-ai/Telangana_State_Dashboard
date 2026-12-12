import pickle, json, openpyxl, collections, geopandas as gpd
N=pickle.load(open('out/nirmal20.pkl','rb'))
U=gpd.read_file('out/units.gpkg'); E=json.load(open('out/adj.json'))['edges']
lab={i:U.label[i] for i in U.index if U.District[i]=='Nirmal'}
nb=collections.defaultdict(set)
for i,j,L in E:
    if i in lab and j in lab: nb[lab[i]].add(lab[j]); nb[lab[j]].add(lab[i])
S=35003674/182; LO,HI=0.9*S,1.1*S
D2L={'Kaddam (Peddur)':'Kaddampeddur','Lokeswaram':'Lokeshwaram','Narsapur(G)*':'Narsapur G','Nirmal (M)':'Nirmal'}
wb=openpyxl.load_workbook('/mnt/project-files/nirmal-census-review/Nirmal_District_2011_census_roundup_V2_corrected.xlsx',read_only=True)
V=collections.defaultdict(list)
for i,r in enumerate(wb['Compleate Dist'].iter_rows(values_only=True)):
    if i==0 or not isinstance(r[9],(int,float)) or r[3]!='Nirmal Dist': continue
    m=str(r[6]).strip(); V[D2L.get(m,m)].append((str(r[7]).strip(),int(r[9]),str(r[8]).strip(),r[10] or 0,r[13] or 0))
def fixes(seats):
    pops=[s['pop'] for s in seats]; out=[]
    for k,s in enumerate(seats):
        need=LO-pops[k] if pops[k]<LO else (pops[k]-HI if pops[k]>HI else 0)
        if need<=0: continue
        deficit=pops[k]<LO
        best=None; cands=[]
        for j,t in enumerate(seats):
            if j==k: continue
            slack=(pops[j]-LO) if deficit else (HI-pops[j])
            if slack<need: continue
            src=t if deficit else s; dst=s if deficit else t
            mands=[m for m in src['names'] if nb[m]&set(dst['names'])]
            vs=sorted([(v[1],m,v[0]) for m in mands for v in V[m] if v[2]=='Rural'],reverse=True)
            # single village
            one=[x for x in vs if need<=x[0]<=slack]
            if one:
                x=min(one); opt=dict(n=1,villages=[(x[1],x[2],x[0])],tot=x[0],to=j)
            else:
                tot=0; pick=[]
                for x in vs:
                    if tot>=need: break
                    if tot+x[0]<=slack: pick.append((x[1],x[2],x[0])); tot+=x[0]
                if tot<need: continue
                opt=dict(n=len(pick),villages=pick,tot=tot,to=j)
            cands.append(opt)
        if cands: best=min(cands,key=lambda c:(c['n'],c['tot']))
        out.append(dict(seat=k,need=int(need),deficit=deficit,fix=best))
    return out
for o in N:
    o['fixes']=fixes(o['seats'])
    o['fixable']=all(f['fix'] for f in o['fixes'])
pickle.dump(N,open('out/nirmal_deep.pkl','wb'))
c=collections.Counter((o['move']<=5000, o['fixable']) for o in N); print(c)
print(sum(o['fixable'] for o in N),'fixable by single village per deficit seat')
for o in N[:3]: print(o['rank'],o['fixes'])
