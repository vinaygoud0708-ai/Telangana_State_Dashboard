import json, geopandas as g
from collections import Counter
D=json.load(open('dist.json')); s=json.load(open('seats.json'))
s=dict(s); s['Ranga Reddy']=12; s['Medchal Malkajgiri']=12; s['Bhadradri Kothagudem']=5
assert sum(s.values())==179
c=json.load(open('/mnt/project-files/sc-seats-district/calc.json'))
m={'Jagitial':'Jagtial','Jayashankar Bhupalapally':'Jayashankar','Kumuram Bheem Asifabad':'Kumuram Bheem','Medchal Malkajgiri':'Medchal-Malkajgiri','Ranga Reddy':'Rangareddy','Jangoan':'Jangaon'}
R={r[1]:r for r in c['R']}; X={k:R[m.get(k,k)] for k in D}
P=sum(r[2] for r in X.values()); SC=sum(r[5] for r in X.values()); ST=sum(r[9] for r in X.values())
A=P/179
print('avgAC',A,'SC',SC/P*179,'ST',ST/P*179)
for k in s: 
    dv=(X[k][2]/s[k]/A-1)*100
    if abs(dv)>10: print('OUT',k,s[k],round(dv,1))
PCS=[
("Adilabad–Asifabad",{"Adilabad":4,"Kumuram Bheem Asifabad":3}),
("Mancherial–Peddapalli",{"Mancherial":4,"Peddapalli":3}),
("Nirmal–Armur",{"Nirmal":4,"Nizamabad":3}),
("Nizamabad",{"Nizamabad":5,"Kamareddy":2}),
("Kamareddy–Medak",{"Kamareddy":3,"Medak":4}),
("Jagtial",{"Jagitial":5,"Peddapalli":1,"Rajanna Sircilla":1}),
("Karimnagar–Bhupalpally",{"Karimnagar":5,"Jayashankar Bhupalapally":2}),
("Siddipet–Sircilla",{"Siddipet":5,"Rajanna Sircilla":2}),
("Sangareddy–Zahirabad",{"Sangareddy":7}),
("Malkajgiri–Patancheru",{"Medchal Malkajgiri":5,"Sangareddy":1}),
("Hyderabad North",{"Hyderabad":7}),
("Hyderabad Central",{"Hyderabad":7}),
("Hyderabad South",{"Hyderabad":6,"Ranga Reddy":1}),
("Medchal",{"Medchal Malkajgiri":7}),
("Ibrahimpatnam–LB Nagar",{"Ranga Reddy":6}),
("Chevella–Vikarabad",{"Ranga Reddy":5,"Vikarabad":2}),
("Mahabubnagar–Kodangal",{"Mahabubnagar":4,"Vikarabad":3}),
("Gadwal–Narayanpet",{"Jogulamba Gadwal":3,"Narayanpet":3,"Mahabubnagar":1}),
("Nagarkurnool–Wanaparthy",{"Nagarkurnool":4,"Wanaparthy":3}),
("Jangaon–Bhuvanagiri",{"Jangoan":3,"Yadadri Bhuvanagiri":4}),
("Suryapet",{"Suryapet":6,"Nalgonda":1}),
("Nalgonda",{"Nalgonda":7}),
("Hanumakonda–Mulugu",{"Hanumakonda":5,"Mulugu":2}),
("Mahabubabad–Warangal",{"Mahabubabad":3,"Warangal":4}),
("Bhadrachalam–Kothagudem",{"Bhadradri Kothagudem":5,"Mahabubabad":1}),
("Khammam",{"Khammam":7}),
]
used=Counter()
for n,p in PCS: used.update(p)
assert dict(used)==s,{k:(used[k],s[k]) for k in s if used[k]!=s[k]}
out=[]
for i,(n,p) in enumerate(PCS,1):
    k_=sum(p.values())
    pop=sum(X[k][2]*v/s[k] for k,v in p.items()); sc=sum(X[k][5]*v/s[k] for k,v in p.items()); st=sum(X[k][9]*v/s[k] for k,v in p.items())
    out.append(dict(no=i,name=n,parts=p,n=k_,pop=pop,sc=sc/pop*100,st=st/pop*100,dev=(pop/k_/A-1)*100,split=[k for k,v in p.items() if v<s[k]]))
for o in out: print(o['no'],o['name'],o['n'],round(o['pop']),f"{o['dev']:+.1f}",f"SC {o['sc']:.1f} ST {o['st']:.1f}")
print('SC',[(o['no'],o['name'],round(o['sc'],2)) for o in sorted(out,key=lambda o:-o['sc'])[:6]])
print('ST',[(o['no'],o['name'],round(o['st'],2)) for o in sorted(out,key=lambda o:-o['st'])[:4]])
json.dump(dict(out=out,P=P,SC=SC,ST=ST,seats=s),open('draft179.json','w'),ensure_ascii=False)
# district order + AC ranges
DO=json.load(open('dorder.json')); n=0; DO2=[]
for p,code,d,a,b,k in DO: DO2.append((p,code,d,n+1,n+s[d],s[d])); n+=s[d]
json.dump(DO2,open('dorder179.json','w'))
# ST pockets
u=g.read_file('/mnt/project-files/telangana-179-erstwhile/units.gpkg'); ch=[]
for d,grp in u.groupby('nd'):
    avg=grp['pop'].sum()/s[d]; gg=grp.assign(r=grp.st/grp['pop']).sort_values('r',ascending=False); acc=st_=0; k=0
    for _,r in gg.iterrows():
        acc+=r['pop']; st_+=r.st
        if acc>=avg*0.95:
            ch.append((st_/acc*100,d)); k+=1; acc=st_=0
            if k>=s[d]: break
ch.sort(reverse=True); print([ (round(a,1),b) for a,b in ch[:20]])
stc=Counter(x[1] for x in ch[:16])
rows=[]
for p,code,d,a,b,k in DO2:
    r=X[d]; rows.append(dict(p=p,code=code,d=d,a=a,z=b,n=k,scp=r[5]/r[2]*100,stp=r[9]/r[2]*100,scq=c['sh'][m.get(d,d)],sc=c['b'][m.get(d,d)],st=stc.get(d,0)))
for x in rows: 
    if x['n']-x['sc']-x['st']<=1: print('LOWGEN',x['d'],x['n'],x['sc'],x['st'])
json.dump(dict(rows=rows,ch=ch[:20]),open('res179.json','w'))
