import json
D=json.load(open('c1.json')); R={r[1]:r for r in D['R']}; ac=json.load(open('ac179.json'))
PCS=[
('ఆదిలాబాద్',{'Adilabad':4,'Kumuram Bheem':3}),
('నిర్మల్',{'Nirmal':4,'Mancherial':3}),
('పెద్దపల్లి',{'Peddapalli':4,'Mancherial':1,'Jayashankar':2}),
('నిజామాబాద్',{'Nizamabad':7}),
('కామారెడ్డి',{'Kamareddy':5,'Nizamabad':1,'Rajanna Sircilla':1}),
('జగిత్యాల',{'Jagtial':5,'Rajanna Sircilla':2}),
('కరీంనగర్',{'Karimnagar':5,'Siddipet':2}),
('జహీరాబాద్',{'Sangareddy':5,'Medak':2}),
('మెదక్',{'Medak':2,'Siddipet':3,'Sangareddy':2}),
('హైదరాబాద్-1',{'Hyderabad':7}),
('హైదరాబాద్-2',{'Hyderabad':7}),
('హైదరాబాద్-3',{'Hyderabad':6}),
('మల్కాజిగిరి',{'Medchal-Malkajgiri':7}),
('కుత్బుల్లాపూర్-పటాన్‌చెరు',{'Medchal-Malkajgiri':5,'Sangareddy':1,'Rangareddy':1}),
('రంగారెడ్డి (ఎల్బీనగర్-రాజేంద్రనగర్)',{'Rangareddy':7}),
('చేవెళ్ల',{'Rangareddy':4,'Vikarabad':3}),
('మహబూబ్‌నగర్',{'Mahabubnagar':5,'Vikarabad':2}),
('నాగర్‌కర్నూల్',{'Nagarkurnool':4,'Wanaparthy':3}),
('గద్వాల-నారాయణపేట',{'Jogulamba Gadwal':3,'Narayanpet':3}),
('భువనగిరి',{'Yadadri Bhuvanagiri':4,'Jangaon':3}),
('నల్గొండ',{'Nalgonda':7}),
('సూర్యాపేట',{'Suryapet':6,'Nalgonda':1}),
('వరంగల్',{'Hanumakonda':5,'Warangal':1}),
('మహబూబాబాద్',{'Mahabubabad':4,'Warangal':3}),
('ఖమ్మం',{'Khammam':7}),
('భద్రాచలం-కొత్తగూడెం',{'Bhadradri Kothagudem':5,'Mulugu':2}),
]
used={}
for n,g in PCS:
    for k,v in g.items(): used[k]=used.get(k,0)+v
assert used==ac, {k:(used.get(k),ac[k]) for k in ac if used.get(k)!=ac[k]}
sz=[sum(g.values()) for n,g in PCS]; print(len(PCS),sum(sz),sz.count(7),sz.count(6))
out=[]
for n,g in PCS:
    p=sum(R[k][2]*v/ac[k] for k,v in g.items()); sc=sum(R[k][5]*v/ac[k] for k,v in g.items()); st=sum(R[k][9]*v/ac[k] for k,v in g.items())
    out.append(dict(n=n,g=g,s=sum(g.values()),p=p,sc=sc,st=st))
for o in sorted(out,key=lambda o:-o['sc']/o['p']): print(f"{o['n']:30s} {o['s']} pop={o['p']:,.0f} per-AC={o['p']/o['s']:,.0f} SC={o['sc']/o['p']:.2%} ST={o['st']/o['p']:.2%}")
json.dump(out,open('pc.json','w'),ensure_ascii=False)
