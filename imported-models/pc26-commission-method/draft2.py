import json
D=json.load(open('dist.json')); s=json.load(open('seats.json'))
c=json.load(open('/mnt/project-files/sc-seats-district/calc.json'))
m={'Jagitial':'Jagtial','Jayashankar Bhupalapally':'Jayashankar','Kumuram Bheem Asifabad':'Kumuram Bheem','Medchal Malkajgiri':'Medchal-Malkajgiri','Ranga Reddy':'Rangareddy','Jangoan':'Jangaon'}
R={r[1]:r for r in c['R']}
X={k:R[m.get(k,k)] for k in D}  # official 33-district numbers (pop r[2], sc r[5], st r[9])
P=sum(r[2] for r in X.values()); SC=sum(r[5] for r in X.values()); ST=sum(r[9] for r in X.values())
print('state',P,SC/P*100,ST/P*100,'SC PCs',SC/P*26,'ST PCs',ST/P*26, 'ST ACs',ST/P*182)
PCS=[
("Adilabad–Asifabad",{"Adilabad":4,"Kumuram Bheem Asifabad":3}),
("Mancherial–Peddapalli",{"Mancherial":4,"Peddapalli":3}),
("Karimnagar–Bhupalpally",{"Karimnagar":5,"Jayashankar Bhupalapally":2}),
("Jagtial",{"Jagitial":5,"Peddapalli":1,"Rajanna Sircilla":1}),
("Nirmal–Armur",{"Nirmal":4,"Nizamabad":3}),
("Nizamabad",{"Nizamabad":5,"Kamareddy":2}),
("Kamareddy–Medak",{"Kamareddy":3,"Medak":4}),
("Siddipet–Sircilla",{"Siddipet":5,"Rajanna Sircilla":2}),
("Hanumakonda–Mulugu",{"Hanumakonda":5,"Mulugu":2}),
("Bhadrachalam–Kothagudem",{"Bhadradri Kothagudem":6,"Mahabubabad":1}),
("Mahabubabad–Warangal",{"Mahabubabad":3,"Warangal":4}),
("Jangaon–Bhuvanagiri",{"Jangoan":3,"Yadadri Bhuvanagiri":4}),
("Medchal",{"Medchal Malkajgiri":7}),
("Malkajgiri–Patancheru",{"Medchal Malkajgiri":6,"Sangareddy":1}),
("Sangareddy–Zahirabad",{"Sangareddy":7}),
("Chevella–Vikarabad",{"Ranga Reddy":5,"Vikarabad":2}),
("Hyderabad North",{"Hyderabad":7}),
("Hyderabad Central",{"Hyderabad":7}),
("Hyderabad South",{"Hyderabad":6,"Ranga Reddy":1}),
("Ibrahimpatnam–LB Nagar",{"Ranga Reddy":7}),
("Suryapet",{"Suryapet":6,"Nalgonda":1}),
("Khammam",{"Khammam":7}),
("Nalgonda",{"Nalgonda":7}),
("Nagarkurnool–Wanaparthy",{"Nagarkurnool":4,"Wanaparthy":3}),
("Mahabubnagar–Kodangal",{"Mahabubnagar":4,"Vikarabad":3}),
("Gadwal–Narayanpet",{"Jogulamba Gadwal":3,"Narayanpet":3,"Mahabubnagar":1}),
]
assert len(PCS)==26
ORDER=['Adilabad–Asifabad', 'Mancherial–Peddapalli', 'Nirmal–Armur', 'Nizamabad', 'Kamareddy–Medak', 'Jagtial', 'Karimnagar–Bhupalpally', 'Siddipet–Sircilla', 'Sangareddy–Zahirabad', 'Malkajgiri–Patancheru', 'Hyderabad North', 'Hyderabad Central', 'Hyderabad South', 'Medchal', 'Ibrahimpatnam–LB Nagar', 'Chevella–Vikarabad', 'Mahabubnagar–Kodangal', 'Gadwal–Narayanpet', 'Nagarkurnool–Wanaparthy', 'Jangaon–Bhuvanagiri', 'Suryapet', 'Nalgonda', 'Hanumakonda–Mulugu', 'Mahabubabad–Warangal', 'Bhadrachalam–Kothagudem', 'Khammam']
PCS=sorted(PCS,key=lambda p:ORDER.index(p[0]))
used={}
for n,p in PCS:
    for k,v in p.items(): used[k]=used.get(k,0)+v
assert used==s, {k:(used.get(k),s[k]) for k in s if used.get(k)!=s[k]}
out=[]
for i,(n,p) in enumerate(PCS,1):
    pop=sum(X[k][2]*v/s[k] for k,v in p.items()); sc=sum(X[k][5]*v/s[k] for k,v in p.items()); st=sum(X[k][9]*v/s[k] for k,v in p.items())
    out.append(dict(no=i,name=n,parts=p,pop=pop,sc=sc/pop*100,st=st/pop*100,dev=(pop/(P/26)-1)*100,split=[k for k,v in p.items() if v<s[k]]))
for o in out: print(o['no'],o['name'],round(o['pop']),f"{o['dev']:+.1f}",f"SC {o['sc']:.1f} ST {o['st']:.1f}",o['parts'])
print('SC rank',[ (o['no'],o['name'],round(o['sc'],1)) for o in sorted(out,key=lambda o:-o['sc'])[:7]])
print('ST rank',[ (o['no'],o['name'],round(o['st'],1)) for o in sorted(out,key=lambda o:-o['st'])[:5]])
json.dump(dict(out=out,P=P,SC=SC,ST=ST),open('draft2.json','w'),ensure_ascii=False)
