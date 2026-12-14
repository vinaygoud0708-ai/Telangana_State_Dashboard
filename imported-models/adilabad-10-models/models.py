import pickle, json, collections
X=pickle.load(open('scored.pkl','rb')); units=X['units']; res=X['res']; EDGE=X['EDGE']
Pb=pickle.load(open('prob.pkl','rb')); W=Pb['W']; best=Pb['best']; per=Pb['per']; NS=len(W)
DO=['Adilabad','Asifabad','Mancherial','Nirmal']
ST_SURE={'Adilabad':2,'Asifabad':1,'Mancherial':0,'Nirmal':0}
SC_Q={'Adilabad':0,'Asifabad':0,'Mancherial':1,'Nirmal':1}
ST_CUT=26.0
def seatstat(S):
    p=sum(units[x]['p'] for x in S); sc=sum(units[x]['sc'] for x in S); st=sum(units[x]['st'] for x in S)
    return dict(p=p,sc=sc,st=st,scp=sc/p*100,stp=st/p*100)
def name(S): return units[max(S,key=lambda x:units[x]['p'])]['n']
def reserve(d,sol):
    ss=[seatstat(S) for S in sol]; n=len(ss); r=[None]*n
    bySt=sorted(range(n),key=lambda i:-ss[i]['stp'])
    for rk,i in enumerate(bySt):
        s=ss[i]['stp']
        if rk<ST_SURE[d]: r[i]=('ST','నిశ్చయం',f"జిల్లాలో ST శాతంలో {rk+1}వ స్థానం ({s:.1f}%)")
        elif s>=ST_CUT+4: r[i]=('ST','ఎక్కువ అవకాశం',f"ST {s:.1f}%: రాష్ట్ర కట్‌ఆఫ్ (~26%) కంటే బాగా ఎక్కువ")
        elif s>=ST_CUT: r[i]=('ST?','సరిహద్దు, ST వైపు',f"ST {s:.1f}%: రాష్ట్ర కట్‌ఆఫ్ (~26%) కి కొంచెం పైన")
        elif s>=ST_CUT-3: r[i]=('ST?','సరిహద్దు, జనరల్ వైపు',f"ST {s:.1f}%: రాష్ట్ర కట్‌ఆఫ్ (~26%) కి కొంచెం కింద")
    left=sorted([i for i in range(n) if r[i] is None or r[i][0]=='ST?'],key=lambda i:-ss[i]['scp'])
    left=[i for i in left if r[i] is None]
    q=SC_Q[d]
    for rk,i in enumerate(left):
        s=ss[i]['scp']
        if rk<q:
            nxt=ss[left[q]]['scp'] if len(left)>q else 0; gap=s-nxt
            lvl='నిశ్చయం' if gap>=2 else ('ఎక్కువ అవకాశం' if gap>=0.5 else 'సరిహద్దు')
            r[i]=('SC',lvl,f"జిల్లాలో SC శాతంలో 1వ స్థానం ({s:.2f}%); 2వ సీటు కంటే {gap:.2f} పాయింట్లు ఎక్కువ")
        elif d=='Adilabad' and rk==0:
            r[i]=('GEN','SC అవకాశం తక్కువ',f"SC {s:.2f}%: జిల్లా SC కోటా 0.52, రాష్ట్ర కట్‌ఆఫ్ 0.53 కి కొంచెం కింద; కోటా వస్తే ఇదే SC")
        elif q and rk==q:
            top=ss[left[0]]['scp']; r[i]=('GEN','జనరల్',f"SC {s:.2f}%: SC సీటు కంటే {top-s:.2f} పాయింట్లు తక్కువ")
        else: r[i]=('GEN','జనరల్','')
    return ss,r
models=[]
for code_i,(tup,cnt) in enumerate(best.most_common(10)):
    m=dict(code=f"ADBM-{code_i+1:02d}",share=cnt/NS*100,count=cnt,dists=[])
    for d,li in zip(DO,tup):
        R=res[d]; sol=R['sols'][li]
        sol=sorted(sol,key=lambda S:-max(1,1)*0+ -sum(units[x]['p'] for x in S)*0 + 0) 
        ss,rv=reserve(d,sol)
        m['dists'].append(dict(d=d,li=li,n=len(R['sols']),pd=per[d][li]/NS*100,crit=R['crit'][li],avg=R['avg'],
            seats=[dict(name=name(S),mandals=[units[x]['n'] for x in sorted(S,key=lambda x:-units[x]['p'])],ids=list(S),**ss[k],res=rv[k]) for k,S in enumerate(sol)]))
    models.append(m)
json.dump(dict(models=models,NS=NS,units=[{k:u[k] for k in ('n','d','p','sc','st')} for u in units],ndist=len(best),
  dshare={d:{str(k):v/NS*100 for k,v in per[d].items()} for d in DO},nsols={d:len(res[d]['sols']) for d in DO}),open('models.json','w'),ensure_ascii=False,indent=0)
for m in models:
    print(m['code'],round(m['share'],1))
    for D in m['dists']:
        print(' ',D['d'],D['li'],round(D['pd'],1),{k:round(v,2) for k,v in D['crit'].items()})
        for s in D['seats']: print('    ',s['name'],s['p'],round(s['scp'],1),round(s['stp'],1),s['res'][:2],s['mandals'])
