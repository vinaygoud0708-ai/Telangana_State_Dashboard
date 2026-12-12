import pickle, json, numpy as np, geopandas as gpd, networkx as nx
from shapely.ops import unary_union
from collections import Counter
U=gpd.read_file('/tmp/w/units.gpkg')
D=pickle.load(open('/tmp/w/stage3.pkl','rb')); seats=D['seats']; R=pickle.load(open('/tmp/w/pcs.pkl','rb'))['RES']
ORDER=['Adilabad','Nizamabad','Karimnagar','Medak','Hyderabad','Rangareddy','Mahbubnagar','Nalgonda','Warangal','Khammam']
TE={'Adilabad':'ఆదిలాబాద్','Nizamabad':'నిజామాబాద్','Karimnagar':'కరీంనగర్','Medak':'మెదక్','Hyderabad':'హైదరాబాద్','Rangareddy':'రంగారెడ్డి','Mahbubnagar':'మహబూబ్‌నగర్','Nalgonda':'నల్గొండ','Warangal':'వరంగల్','Khammam':'ఖమ్మం'}
# geometry
nr=U[U.en=='Nirmal Rural'].geometry.iloc[0]; parts=sorted(nr.geoms,key=lambda p:p.centroid.x) if nr.geom_type=='MultiPolygon' else [nr]
NRW,NRE=parts[0],parts[-1]
iNR=int(U.index[U.en=='Nirmal Rural'][0])
for j,s in enumerate(seats):
    gs=[]
    for u in s['units']:
        if u==iNR: gs.append(NRW if j==0 else NRE)
        else: gs.append(U.geometry[u])
    s['geom']=unary_union(gs).buffer(1).buffer(-1)
    s['nds']=sorted(set(U.nd[u] for u in s['units']))
    s['cy']=s['geom'].centroid.y; s['cx']=s['geom'].centroid.x
# PCs
PCs=[list(range(7)),list(range(7,14))]+[P for k in R for P in R[k][0][1]]
pcof={j:i for i,P in enumerate(PCs) for j in P}
# numbering ACs: by ORDER, within district by PC then north->south
order=[]
for e in ORDER:
    js=[j for j in range(len(seats)) if seats[j]['ed']==e]
    if e=='Adilabad': order+=js; continue
    js.sort(key=lambda j:(-np.mean([seats[x]['cy'] for x in PCs[pcof[j]]]),-seats[j]['cy']))
    order+=js
acno={j:i+1 for i,j in enumerate(order)}
# PC numbering by first AC number
pcorder=sorted(range(len(PCs)),key=lambda i:min(acno[j] for j in PCs[i])); pcno={i:k+1 for k,i in enumerate(pcorder)}
# names
def nm(s):
    if 'en' in s: return s['en']
    us=s['units']; c=Counter()
    for u in us:
        key=U.cm[u]
        if U.kind[u]=='part': key=U.en[u].rsplit(' ',1)[0]
        c[key]+=U['pop'][u]
    top=[k for k,_ in c.most_common(2)]
    if s['ed']=='Hyderabad' or (len(top)==1 and U.kind[us[0]]=='ward'):
        w=sorted([u for u in us if U.kind[u]=='ward'],key=lambda u:-U['pop'][u])[:2]
        return '–'.join(U.en[u] for u in w) if w else top[0]
    return '–'.join(t.replace(' (outside GHMC)','') for t in top)
for s in seats: s['name']=nm(s)
cnt=Counter(s['name'] for s in seats)
# units listing
def ulist(s):
    if s['ed']=='Adilabad':
        lab={'NRWA':'Nirmal Rural (8 గ్రామాలు)','NRWR':'Nirmal Rural (6 గ్రామాలు)','NRE':'Nirmal Rural (తూర్పు ముక్క)','SOA':'Soan (5 గ్రామాలు)','SOR':'Soan (మిగతా)','ASH':'Mudhole (Ashta గ్రామం)','MUR':'Mudhole (Ashta తప్ప)'}
        A=json.load(open('/tmp/w/adb04.json')); u=[a for a in A if a['en']==s['en']][0]['units']
        return [lab.get(x,x) for x in u]
    out=Counter(); wards=[]
    for u in s['units']:
        k=U.kind[u]
        if k=='ward': wards.append(U.en[u])
        elif k=='part': out[U.en[u].rsplit(' ',1)[0]+' (భాగం)']+=1
        elif k=='rest':
            if U['pop'][u]>0: out[U.en[u].replace(' (outside GHMC)',' (GHMC బయట)')]+=1
        else: out[U.en[u]]+=1
    L=sorted(out)
    if wards: L.append('GHMC వార్డులు ('+str(len(wards))+'): '+', '.join(sorted(wards)))
    return L
AVG={e:sum(s['pop'] for s in seats if s['ed']==e)/sum(1 for s in seats if s['ed']==e) for e in ORDER}
out=[]
for j in order:
    s=seats[j]
    out.append(dict(no=acno[j],name=s['name'],ed=s['ed'],edte=TE[s['ed']],pc=pcno[pcof[j]],res=s['res'],pop=round(s['pop']),dev=round((s['pop']/AVG[s['ed']]-1)*100,1),devs=round((s['pop']/(35003674/179)-1)*100,1),
      sc=round(s['sc']/s['pop']*100,1),st=round(s['st']/s['pop']*100,1),obc=round(100-(s['sc']+s['st'])/s['pop']*100,1),nds=s['nds'],units=ulist(s)))
dups=[n for n,c in Counter(o['name'] for o in out).items() if c>1]
for n in dups:
    k=0
    for o in out:
        if o['name']==n: k+=1; o['name']=f'{n}-{k}'
pcs=[]
for i in pcorder:
    P=PCs[i]; p=sum(seats[j]['pop'] for j in P)
    acs=sorted(acno[j] for j in P)
    big=max(P,key=lambda j:seats[j]['pop'])
    pcs.append(dict(no=pcno[i],acs=acs,pop=round(p),sc=round(sum(seats[j]['sc'] for j in P)/p*100,2),st=round(sum(seats[j]['st'] for j in P)/p*100,2),eds=sorted(set(seats[j]['ed'] for j in P),key=ORDER.index)))
# PC reservation
st2=sorted(pcs,key=lambda p:-p['st'])[:2]
for p in pcs: p['res']='GEN'
for p in st2: p['res']='ST'
for p in sorted([p for p in pcs if p['res']!='ST'],key=lambda p:-p['sc'])[:4]: p['res']='SC'
# PC names: from biggest AC name's first part
acn={o['no']:o for o in out}
inv={acno[j]:j for j in acno}
for p in pcs:
    c=Counter()
    for a in p['acs']:
        for u in seats[inv[a]]['units']:
            k=U.cm[u]
            if U.kind[u]!='ward': c[k.replace(' (outside GHMC)','')]+=U['pop'][u]
    p['name']=c.most_common(1)[0][0] if c else acn[p['acs'][0]]['name'].split('–')[0]
    if p['eds']==['Hyderabad']: p['name']='Hyderabad: '+acn[max(p['acs'],key=lambda n:acn[n]['pop'])]['name'].split('–')[0]
for p in pcs:
    if p['no']==1: p['name']='Adilabad–Nirmal (AMR)'
    if p['no']==2: p['name']='Mancherial–Asifabad'
for p in pcs:
    p['name']=p['name'].replace(' North','').replace(' Urban','').replace('Gandimaisamma Dundigal','Dundigal–Qutbullapur')
OV={'Warangal':'Mahabubabad','Palvoncha':'Bhadrachalam–Kothagudem','Tandur':'Chevella–Vikarabad'}
for p in pcs: p['name']=OV.get(p['name'],p['name'])
cn=Counter(p['name'] for p in pcs)
for n in [n for n,c in cn.items() if c>1]:
    k=0
    for p in pcs:
        if p['name']==n: k+=1; p['name']=f'{n}-{k}'
json.dump(dict(acs=out,pcs=pcs),open('/tmp/w/final.json','w'),ensure_ascii=False,indent=1)
G=gpd.GeoDataFrame([dict(no=acno[j],pc=pcno[pcof[j]],ed=seats[j]['ed'],res=seats[j]['res']) for j in range(len(seats))],geometry=[seats[j]['geom'] for j in range(len(seats))],crs=32644)
G.to_file('/tmp/w/acs.gpkg')
print(len(out),len(pcs)); 
for p in pcs: print(p['no'],p['name'],p['res'],len(p['acs']),p['pop'],p['sc'],p['st'],p['eds'])
print(Counter(o['res'] for o in out))
