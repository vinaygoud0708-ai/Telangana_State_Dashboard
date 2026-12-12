import geopandas as gpd, numpy as np, json, pickle, networkx as nx, random, math
from collections import Counter
exec(open('/tmp/s/assemble.py').read().split("cands={}")[0])
D=pickle.load(open('/tmp/w/cands.pkl','rb')); cands=D['cands']; ADB=D['ADB']
ORDER=['Adilabad','Nizamabad','Karimnagar','Medak','Hyderabad','Rangareddy','Mahbubnagar','Nalgonda','Warangal','Khammam']
# SC quota by erstwhile
SCe={e:SCp[ED==e].sum() for e in SEATS}; q=sum(SCe.values())/28
fl={e:int(SCe[e]//q) for e in SEATS}; r=28-sum(fl.values())
for e in sorted(SEATS,key=lambda e:-(SCe[e]/q-fl[e]))[:r]: fl[e]+=1
SCQ=fl; print('SC quota',{e:round(SCe[e]/q,2) for e in SEATS},SCQ)
name2u={U.en[i]:i for i in range(len(U)) if ED[i]=='Adilabad'}
SPL={'NRWA':'Nirmal Rural','NRWR':'Nirmal Rural','NRE':'Nirmal Rural','SOA':'Soan','SOR':'Soan','ASH':'Mudhole','MUR':'Mudhole'}
def adb_seats():
    out=[]
    for j,s in enumerate(ADB):
        us=set()
        for m in s['units']:
            mm=SPL.get(m,m)
            # geometry owner: NR W pieces -> AMR(0); NRE -> Town(2); Soan -> Town; Mudhole -> Bhainsa
            if m in ('NRWA',): us.add(name2u['Nirmal Rural'])
            elif m in ('NRWR','SOA','ASH'): pass
            else: us.add(name2u[mm])
        out.append(dict(ed='Adilabad',units=sorted(us),pop=s['pop'],sc=s['sc'],st=s['st'],en=s['en'],te=s['te']))
    # Nirmal Rural unit appears in AMR (W) and Town (E): keep in AMR only for adjacency; Town gets it too for adjacency
    out[2]['units']=sorted(set(out[2]['units'])|{name2u['Nirmal Rural']})
    return out
def mk(e,P):
    return [dict(ed=e,units=list(map(int,S)),pop=float(POP[S].sum()),sc=float(SCp[S].sum()),st=float(STp[S].sum())) for S in P]
def seat_adj(seats):
    own={}
    for j,s in enumerate(seats):
        for u in s['units']: own.setdefault(u,set()).add(j)
    A=set()
    for a,b in G.edges():
        for x in own.get(a,()):
            for y in own.get(b,()):
                if x!=y: A.add((min(x,y),max(x,y)))
    for u,js in own.items():
        js=sorted(js)
        for x in js:
            for y in js:
                if x<y: A.add((x,y))
    return A
def reserve(seats):
    st=sorted(range(len(seats)),key=lambda j:-seats[j]['st']/seats[j]['pop'])[:16]
    A=seat_adj(seats); sc=[]; viol=[]
    for e in SEATS:
        js=[j for j in range(len(seats)) if seats[j]['ed']==e and j not in st]
        js.sort(key=lambda j:-seats[j]['sc']/seats[j]['pop'])
        top=js[:SCQ[e]]
        bad=any((min(a,b),max(a,b)) in A for a in top for b in top if a<b)
        sc+=top
        if bad: viol.append(e)
    return set(st),set(sc),viol,A
choice={e:0 for e in SEATS if e!='Adilabad'}
def build():
    seats=adb_seats()
    for e in ORDER[1:]: seats+=mk(e,cands[e][choice[e]])
    return seats
for it in range(30):
    seats=build(); st,sc,viol,A=reserve(seats)
    print('iter',it,'violations',viol)
    if not viol: break
    for e in viol:
        if e=='Adilabad': continue
        if choice[e]+1<len(cands[e]): choice[e]+=1
print('choice',choice)
pickle.dump(dict(seats=seats,st=st,sc=sc,choice=choice,SCQ=SCQ),open('/tmp/w/stage2.pkl','wb'))
for e in SEATS:
    js=[j for j in range(len(seats)) if seats[j]['ed']==e]
    print(e,len(js),'ST',sum(j in st for j in js),'SC',sum(j in sc for j in js))
print('ST cut',sorted(seats[j]['st']/seats[j]['pop'] for j in st)[0], max(seats[j]['st']/seats[j]['pop'] for j in range(len(seats)) if j not in st))
