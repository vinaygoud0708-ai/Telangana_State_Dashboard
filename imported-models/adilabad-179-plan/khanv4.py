import pickle, json
exec(open('search.py').read().split("# ---- spanning-tree")[0])
rows=pickle.load(open('adb_rows.pkl','rb'))
S3=json.load(open('doc4/seats.json')); fixed=[S3[i] for i in (0,5,6)]+S3[7:]
KH=IDX['Khanapur']
out=[]
for ri,r in enumerate(rows):
    A=r[4]; allS=[dict(st=x['st'],k=KH in x['s']) for x in A]+[dict(st=x['st'],k=False) for x in fixed]
    order=sorted(range(14),key=lambda i:-allS[i]['st']); kr=[order.index(i) for i in range(14) if allS[i]['k']][0]
    ks=[x for x in A if KH in x['s']][0]
    out.append((kr,-r[0],-(r[2]+r[3]),ri,ks['st']))
out.sort()
for o in out[:8]:
    r=rows[o[3]]; print('== row',o[3],'Khanapur ST rank',o[0]+1,'kseat ST',round(o[4],1),'bjp24',r[0],'bjp23',r[1],f'pp {r[2]:.2f} core {r[3]:.2f}')
    for x in r[4]: print(f"   {x['pop']} {(x['pop']/AVG-1)*100:+.1f}% SC{x['sc']:.1f} ST{x['st']:.1f} 24 B{x['b24']:.1f}/I{x['i24']:.1f} 23 B{x['b23']:.1f}/R{x['r23']:.1f}/C{x['c23']:.1f} pp{x['pp']:.2f} |",', '.join(LAB[n] for n in sorted(x['s'])))
