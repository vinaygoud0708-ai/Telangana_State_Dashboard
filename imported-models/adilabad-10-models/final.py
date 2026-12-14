import pickle, json, collections, geopandas as gpd
from shapely.ops import unary_union
X=pickle.load(open('scored.pkl','rb')); units=X['units']; res=X['res']
Pb=pickle.load(open('prob.pkl','rb')); W=Pb['W']; NS=len(W)
K=['dev','pp','road','keep']; DO=['Adilabad','Asifabad','Mancherial','Nirmal']
g=gpd.read_file('/mnt/project-files/adilabad-geography/data/units.gpkg'); GEO={r.name:r.geometry for r in g.itertuples()}
ST_SURE={'Adilabad':2,'Asifabad':1,'Mancherial':0,'Nirmal':0}; SC_Q={'Adilabad':0,'Asifabad':0,'Mancherial':1,'Nirmal':1}; ST_CUT=26.0
HQ=['Adilabad Urban','Boath','Utnur','Asifabad','Sirpur T','Chennur','Bellampalle','Mancherial','Nirmal','Mudhole','Khanapur','Luxettipet','Kagaznagar']
HQN={'Adilabad Urban':'Adilabad','Utnur':'Utnoor','Sirpur T':'Sirpur','Bellampalle':'Bellampalli'}
def seatstat(S):
    p=sum(units[x]['p'] for x in S); sc=sum(units[x]['sc'] for x in S); st=sum(units[x]['st'] for x in S)
    return dict(p=p,sc=sc,st=st,scp=sc/p*100,stp=st/p*100)
def sname(S):
    ns=[units[x]['n'] for x in S]
    for h in HQ:
        if h in ns: return HQN.get(h,h)
    return max(ns,key=lambda n:units[[u['n'] for u in units].index(n)]['p'])
def reserve(d,ss):
    n=len(ss); r=[None]*n
    bySt=sorted(range(n),key=lambda i:-ss[i]['stp'])
    for rk,i in enumerate(bySt):
        s=ss[i]['stp']
        if rk<ST_SURE[d]: r[i]=('ST','నిశ్చయం',f"జిల్లాలో ST శాతంలో {rk+1}వ స్థానం ({s:.1f}%). ఈ జిల్లాకు కనీసం {ST_SURE[d]} ST సీట్లు వస్తాయి.")
        elif s>=ST_CUT+4: r[i]=('ST','ఎక్కువ అవకాశం',f"ST {s:.1f}%: రాష్ట్ర ST కట్‌ఆఫ్ (~26%) కంటే బాగా ఎక్కువ.")
        elif s>=ST_CUT: r[i]=('ST?','సరిహద్దు (ST వైపు)',f"ST {s:.1f}%: రాష్ట్ర ST కట్‌ఆఫ్ (~26%) కి కొంచెం పైన.")
        elif s>=ST_CUT-3: r[i]=('GEN?','సరిహద్దు (జనరల్ వైపు)',f"ST {s:.1f}%: రాష్ట్ర ST కట్‌ఆఫ్ (~26%) కి కొంచెం కింద.")
    left=sorted([i for i in range(n) if r[i] is None or r[i][0]=='GEN?'],key=lambda i:-ss[i]['scp'])
    q=SC_Q[d]
    for rk,i in enumerate(left):
        s=ss[i]['scp']; keep=r[i]
        if rk<q:
            nxt=ss[left[q]]['scp'] if len(left)>q else 0; gap=s-nxt
            lvl='నిశ్చయం' if gap>=2 else ('ఎక్కువ అవకాశం' if gap>=0.5 else 'సరిహద్దు')
            r[i]=('SC',lvl,f"జిల్లాలో SC శాతంలో 1వ స్థానం ({s:.2f}%); 2వ సీటు కంటే {gap:.2f} పాయింట్లు ఎక్కువ. ఈ జిల్లాకు 1 SC సీటు.")
        elif keep: continue
        elif d=='Adilabad' and rk==0:
            r[i]=('GEN','జనరల్ (SC అవకాశం తక్కువ)',f"SC {s:.2f}%: జిల్లాలో SC శాతం ఎక్కువ ఉన్న జనరల్ సీటు. జిల్లా SC కోటా 0.51, రాష్ట్ర కట్‌ఆఫ్ 0.53; ఆదిలాబాద్‌కు SC సీటు వస్తే ఇదే అవుతుంది.")
        elif q and rk==q:
            top=ss[left[0]]['scp']; r[i]=('GEN','జనరల్',f"SC {s:.2f}%: SC సీటు కంటే {top-s:.2f} పాయింట్లు తక్కువ (SCకి రెండో పోటీదారు).")
        else: r[i]=('GEN','జనరల్','')
    return r
def dlay(d,li):
    R=res[d]; sol=R['sols'][li]
    sol=sorted(sol,key=lambda S:-unary_union([GEO[units[x]['n']] for x in S]).centroid.y)  # north to south
    ss=[seatstat(S) for S in sol]; rv=reserve(d,ss)
    seats=[]
    for k,S in enumerate(sol):
        ms=sorted(S,key=lambda x:-units[x]['p'])
        seats.append(dict(no=k+1,name=sname(S),ids=ms,mandals=[units[x]['n'] for x in ms],dev=(ss[k]['p']/R['avg']-1)*100,**ss[k],res=rv[k]))
    return seats
# scenario -> combo


picks=Pb['picks']; best=Pb['best']; per=Pb['per']; NORM=Pb['norm']
CACHE={}
def L(d,li):
    if (d,li) not in CACHE: CACHE[(d,li)]=dlay(d,li)
    return CACHE[(d,li)]
# PC: Adilabad+Asifabad fixed; Nirmal 4 + Mancherial 3 (seat with Chennur -> Peddapalli)
def pcinfo(combo):
    m=L('Mancherial',combo[2]); n=L('Nirmal',combo[3])
    out=[s for s in m if 'Chennur' in s['mandals']][0]
    grp=n+[s for s in m if s is not out]
    p=sum(s['p'] for s in grp); sc=sum(s['sc'] for s in grp); st=sum(s['st'] for s in grp)
    return dict(out=out['name'],out_m=out['mandals'],p=p,scp=sc/p*100,stp=st/p*100,names=[s['name'] for s in grp])
A=[L('Adilabad',0),L('Asifabad',0)]
adbpc=dict(p=sum(u['p'] for u in units if u['d'] in('Adilabad','Asifabad')),st=sum(u['st'] for u in units if u['d'] in('Adilabad','Asifabad')),sc=sum(u['sc'] for u in units if u['d'] in('Adilabad','Asifabad')))
models=[]
for ci,(combo,cnt) in enumerate(best.most_common(10)):
    idx=[i for i,p in enumerate(picks) if p==combo]
    aw=[sum(W[i][t] for i in idx)/len(idx)*100 for t in range(4)]
    m=dict(code=f"ADBM-{ci+1:02d}",combo=combo,share=cnt/NS*100,count=cnt,avgw=aw,pc=pcinfo(combo),dists=[])
    for d,li in zip(DO,combo):
        R=res[d]
        m['dists'].append(dict(d=d,li=li,lcode=f"{d[:3].upper()}-L{li+1:03d}",n=len(R['sols']),pd=per[d][li]/NS*100,crit=R['crit'][li],
            rank={k:NORM[d][k][li] for k in K},avg=R['avg'],seats=L(d,li)))
    models.append(m)
top10=sum(m['share'] for m in models)
# mandal-level reservation likelihood over all 455 scenarios
mres=collections.defaultdict(collections.Counter); mseat=collections.defaultdict(collections.Counter)
for p in picks:
    for d,li in zip(DO,p):
        for s in L(d,li):
            for x in s['ids']:
                r=s['res'][0]; mres[x][{'ST?':'ST','GEN?':'GEN'}.get(r,r)]+=1
mandal=[dict(n=units[x]['n'],d=units[x]['d'],p=units[x]['p'],sc=units[x]['sc'],st=units[x]['st'],SC=mres[x]['SC']/NS*100,ST=mres[x]['ST']/NS*100,GEN=mres[x]['GEN']/NS*100) for x in range(len(units))]
# per-district: how many layouts ever win
dwin={d:sorted([(li,c/NS*100) for li,c in per[d].items()],key=lambda t:-t[1]) for d in DO}
pickle.dump(dict(models=models,mandal=mandal,dwin=dwin,NS=NS,ncombo=len(best),top10=top10,adbpc=adbpc,nsols={d:len(res[d]['sols']) for d in DO},avg={d:res[d]['avg'] for d in DO},units=units),open('final.pkl','wb'))
print('top10 share',round(top10,1),'combos',len(best))
for m in models:
    print(m['code'],round(m['share'],1),[round(x) for x in m['avgw']],m['pc']['out'],round(m['pc']['scp'],2),round(m['pc']['stp'],2))
    for D in m['dists']:
        print('  ',D['lcode'],round(D['pd'],1),' | '.join(f"{s['no']}.{s['name']} {s['res'][0]}" for s in D['seats']))
print(adbpc['st']/adbpc['p']*100, adbpc['sc']/adbpc['p']*100)
for x in mandal:
    if x['d']=='Nirmal': print(x['n'],round(x['SC']),round(x['ST']),round(x['GEN']))
