import sys,json; sys.path.insert(0,'.')
from data import *
DEO={'Kumuram Bheem':[1,5],'Mancherial':[2,3,4],'Nirmal':[6,9,10],'Adilabad':[7,8],'Nizamabad':[11,12,14,17,18,19],'Kamareddy':[13,15,16],
'Jagtial':[20,21,22],'Peddapalli':[23,24,25],'Karimnagar':[26,27,30,31],'Rajanna Sircilla':[28,29],'Siddipet':[32,33,41,42],'Medak':[34,37],
'Sangareddy':[35,36,38,39,40],'Medchal-Malkajgiri':[43,44,45,46,47],'Rangareddy':[48,49,50,51,52,53,83,84],'Vikarabad':[54,55,56,72],
'Hyderabad':list(range(57,72)),'Narayanpet':[73,77],'Mahabubnagar':[74,75,76],'Wanaparthy':[78],'Jogulamba Gadwal':[79,80],'Nagarkurnool':[81,82,85],
'Nalgonda':[86,87,88,92,93,95],'Suryapet':[89,90,91,96],'Yadadri Bhuvanagiri':[94,97],'Jangaon':[98,99,100],'Mahabubabad':[101,102],
'Warangal':[103,106,107],'Hanumakonda':[104,105],'Jayashankar':[108],'Mulugu':[109],'Bhadradri Kothagudem':[110,111,117,118,119],'Khammam':[112,113,114,115,116]}
assert sorted(sum(DEO.values(),[]))==list(range(1,120))
r25={a:c for a,b,c in AC}; nm={a:b for a,b,c in AC}
june={};dig={}
for k,acs in DEO.items():
    t=sum(r25[a] for a in acs)
    for a in acs:
        june[a]=SIR[k][0]*r25[a]/t; dig[a]=SIR[k][1]*r25[a]/t
T11=35003674; J=sum(june.values()); D=sum(dig.values())
res=[]
for n,a,b,p in ERST:
    acs=range(a,b+1)
    e25=sum(r25[x] for x in acs); ej=sum(june[x] for x in acs); ed=sum(dig[x] for x in acs)
    q=p/(T11/179)   # seat quota on 179
    row=dict(n=n,p11=p,q=q,e25=e25,ej=ej,ed=ed,
      r25=e25/p, rd=ed/p,
      dev25=(e25/p)/(33527925/T11)-1, devd=(ed/p)/(D/T11)-1,
      seatsE=ed/D*179)
    res.append(row)
    print(f"{n:13s} q179 {q:5.2f} | 2025 roll {e25/1e5:5.1f}L r{e25/p:.2f} dev{row['dev25']*100:+5.1f}% | SIR clean {ed/1e5:5.1f}L r{ed/p:.2f} dev{row['devd']*100:+5.1f}% seats-if-electors {row['seatsE']:5.1f}")
print(J,D, D/T11)
json.dump(res,open('erst2.json','w'))
# per-AC SIR estimate spread (present 119)
avg=D/119
dv=sorted(((dig[a]/avg-1)*100,nm[a],dig[a]) for a in dig)
print('SIR clean avg/AC',avg,'within10',sum(1 for x in dv if abs(x[0])<=10),'>+10',sum(1 for x in dv if x[0]>10),'<-10',sum(1 for x in dv if x[0]<-10))
print(dv[:3],dv[-5:])
