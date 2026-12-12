import geopandas as gpd, json, pickle, sys, time
from collections import defaultdict
exec(open('/mnt/project-files/adilabad-computer-maps/enumerate_plans.py').read().split('res={}')[0].replace("out/","/tmp/w/out/").replace("S=35003674/182","S=35003674/179").replace("0.80*S,1.20*S","0.90*S,1.10*S"))
lab=u.label.tolist(); I={l:i for i,l in enumerate(lab)}
reg=sys.argv[1]
if reg=='A':
    nodes=set(u.index[u.District.isin(['Adilabad','Nirmal'])])
    import itertools
    NR,SA,NT=I['Nirmal Rural'],I['Sarangapur'],I['Nirmal']
    # AMR seats: connected subsets containing NR, SA, not NT
    cands=[s for s,p in connected_subsets(NR,nodes-{NT},HI) if SA in s and p>=LO]
    print('amr cands',len(cands))
    out=[]; t=time.time()
    for a in cands:
        rem=nodes-a
        if not feasible(rem,6): continue
        for rest in partitions(rem,6): out.append([a]+rest)
    print('A plans',len(out),time.time()-t)
else:
    nodes=set(u.index[u.District.isin(['Kumurambheem Asifabad','Mancherial'])])
    t=time.time(); out=list(partitions(nodes,7)); print('B plans',len(out),time.time()-t)
out=list({frozenset(p):p for p in out}.values()); print('unique',len(out))
pickle.dump(out,open(f'/tmp/w/a179/plans_{reg}.pkl','wb'))
