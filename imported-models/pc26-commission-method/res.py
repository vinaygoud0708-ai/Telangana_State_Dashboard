import json
c=json.load(open('/mnt/project-files/sc-seats-district/calc.json'))
m={'Jagitial':'Jagtial','Jayashankar Bhupalapally':'Jayashankar','Kumuram Bheem Asifabad':'Kumuram Bheem','Medchal Malkajgiri':'Medchal-Malkajgiri','Ranga Reddy':'Rangareddy','Jangoan':'Jangaon'}
R={r[1]:r for r in c['R']}; b=c['b']; sh=c['sh']
DO=json.load(open('dorder.json')); ch=json.load(open('stchunks.json'))
from collections import Counter
stc=Counter(x[1] for x in ch[:17])
rows=[]
for p,code,d,a,z,n in DO:
    r=R[m.get(d,d)]
    rows.append(dict(p=p,code=code,d=d,a=a,z=z,n=n,scp=r[5]/r[2]*100,stp=r[9]/r[2]*100,scq=sh[m.get(d,d)],sc=b[m.get(d,d)],st=stc.get(d,0)))
for x in rows: print(x['d'],x['n'],round(x['scp'],1),round(x['stp'],1),round(x['scq'],2),x['sc'],x['st'],x['n']-x['sc']-x['st'])
print(sum(x['sc'] for x in rows),sum(x['st'] for x in rows), c['SC'], sum(r[9] for r in c['R']))
json.dump(rows,open('res.json','w'))
