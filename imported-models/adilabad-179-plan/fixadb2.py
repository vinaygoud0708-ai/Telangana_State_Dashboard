import pickle, json, math
exec(open('search.py').read().split("# ---- spanning-tree")[0])
from shapely.ops import unary_union
ok=pickle.load(open('adb_ok.pkl','rb'))
S3=json.load(open('doc3/seats.json'))
fixed=[S3[i] for i in (0,5,6)]+S3[7:]
def st(s):
    p=sum(POP[n] for n in s); g=unary_union([u.geometry[n] for n in s])
    v=lambda k,j:sum(UV[n][k][j]*POP[n] for n in s)/p
    old={}
    for n in s:
        for a,b in u.old[n].items(): old[a]=old.get(a,0)+b
    return dict(s=s,pop=p,sc=sum(SC[n] for n in s)/p*100,st=sum(ST[n] for n in s)/p*100,b24=v(0,0),i24=v(0,1),b23=v(1,0),r23=v(1,1),c23=v(1,2),
      pp=4*math.pi*g.area/g.length**2,core=max(old.values()))
rows=[]
for p in ok:
    A=[st(s) for s in p]
    allS=A+fixed
    byst=sorted(range(14),key=lambda i:-allS[i]['st'])
    res={}
    good=True
    for nst in (2,3):
        sts=byst[:nst]; scs=sorted([i for i in range(14) if i not in sts],key=lambda i:-allS[i]['sc'])[:3]
        names=[allS[i].get('name','A') for i in scs]
        if sorted(names)!=sorted(['Asifabad-Bellampalli','Chennur','Luxettipet']): good=False
        res[nst]=[(allS[i].get('name') or ','.join(LAB[n] for n in allS[i]['s']))[:40] for i in sts]
    if not good: continue
    b24=sum(x['b24']>x['i24'] for x in A); b23=sum(x['b23']>max(x['r23'],x['c23']) for x in A)
    rows.append((b24,b23,sum(x['pp'] for x in A)/4,sum(x['core'] for x in A)/sum(x['pop'] for x in A),A,res))
print('valid',len(rows))
rows.sort(key=lambda r:(-r[0],-(r[2]+r[3])))
for r in rows[:6]:
    print(f'== bjp24 {r[0]} bjp23 {r[1]} pp {r[2]:.2f} core {r[3]:.2f} ST3:',r[5][3])
    for x in r[4]: print(f"   {x['pop']} {(x['pop']/AVG-1)*100:+.1f}% SC{x['sc']:.1f} ST{x['st']:.1f} 24 B{x['b24']:.1f}/I{x['i24']:.1f} 23 B{x['b23']:.1f}/R{x['r23']:.1f}/C{x['c23']:.1f} pp{x['pp']:.2f} |",', '.join(LAB[n] for n in sorted(x['s'])))
pickle.dump(rows,open('adb_rows.pkl','wb'))
