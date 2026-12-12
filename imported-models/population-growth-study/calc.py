import json,sys
sys.path.insert(0,'.')
from data import *
d=json.load(open('../sc-seats-district/calc.json')); P11={r[1]:r[2] for r in d['R']}
S=json.load(open('../seats-179-vs-182/seats.json')); seats179=S['179']['hh']; seats182=S['182']['lr']
METRO=['Hyderabad','Rangareddy','Medchal-Malkajgiri','Sangareddy']
T11=sum(P11.values()); TS=sum(SURVEY.values())
units=[]
for k in P11:
    if k in METRO: continue
    units.append((k,P11[k],SURVEY[k],seats179[k],seats182[k]))
units.append(('METRO',sum(P11[k] for k in METRO),SURVEY['GHMC']+sum(SURVEY[k] for k in METRO if k!='Hyderabad'),sum(seats179[k] for k in METRO),sum(seats182[k] for k in METRO)))
out=[]
for n,p,s,s179,s182 in units:
    g=s/p-1; idx=(s/TS)/(p/T11)
    p29=s/TS*PROJ[2029]
    avg29=PROJ[2029]/179
    per=p29/s179; dev=per/avg29-1
    per11=p/s179; dev11=per11/(T11/179)-1
    out.append(dict(n=n,p11=p,sv=s,g=g,idx=idx,p29=p29,seats=s179,s182=s182,per29=per,dev29=dev,dev11=dev11))
out.sort(key=lambda r:-r['dev29'])
for r in out: print(f"{r['n']:22s} {r['p11']:>9,} {r['sv']:>9,} {r['g']*100:6.1f}% idx{r['idx']:.3f} seats{r['seats']:3d} dev11 {r['dev11']*100:+5.1f} dev29 {r['dev29']*100:+5.1f}")
print('state survey growth',TS/T11-1, 'survey/proj2024',TS/PROJ[2024])
json.dump(out,open('dist.json','w'))
# electors by erstwhile
print()
E=[]
tot=sum(a[2] for a in AC)
for n,a,b,p in ERST:
    el=sum(x[2] for x in AC if a<=x[0]<=b); nac=b-a+1
    E.append(dict(n=n,p11=p,el=el,nac=nac,ratio=el/p,share_el=el/tot,share_p=p/T11))
    print(f"{n:14s} pop{p:>9,} el{el:>9,} ratio {el/p:.3f} el/AC {el/nac:,.0f} shares {el/tot*100:.1f} vs {p/T11*100:.1f}")
print('state ratio',tot/T11)
json.dump(E,open('erst.json','w'))
avg=tot/119
devs=sorted(((x[2]/avg-1)*100,x[1]) for x in AC)
print('avg',avg,'within10',sum(1 for d_,n in devs if abs(d_)<=10),'over+10',sum(1 for d_,n in devs if d_>10),'under-10',sum(1 for d_,n in devs if d_<-10))
print('over+50',[ (round(d_),n) for d_,n in devs if d_>50])
print(devs[:5], devs[-8:])
# median-based (excluding metro outliers)
import statistics
print('median AC',statistics.median(x[2] for x in AC))
# SIR
print()
for k,(j,dg) in sorted(SIR.items(), key=lambda kv: kv[1][1]/kv[1][0]):
    print(f"{k:22s} {j:>9,} {dg:>9,} kept {dg/j*100:5.1f}%")
tj=sum(v[0] for v in SIR.values()); td=sum(v[1] for v in SIR.values()); print('state kept',td/tj)
