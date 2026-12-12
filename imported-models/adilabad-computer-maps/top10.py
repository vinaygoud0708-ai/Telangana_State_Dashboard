import pickle, pandas as pd, json
df=pickle.load(open('out/metrics2.pkl','rb'))
V3={r.ac:(r.bjp,r.brs,r.inc) for r in pd.read_csv('v2023.csv').itertuples()}
PRI=['Adilabad Urban','Kagaznagar','Mancherial','Nirmal','Mudhole','Bhainsa','Utnur','Boath + Sonala','Asifabad','Bellampalle','Chennur','Sirpur T','Khanapur','Luxettipet','Dandepalle','Kubeer','Bhoraj + Jainad + Sathnala','Adilabad Rural','Mandamarri','Jannaram','Inderavelly','Ichoda','Bela','Kerameri','Jainoor','Tandur','Sarangapur','Tanoor','Laxmanchanda','Lokeshwaram','Kaddampeddur']
NAME={'Adilabad Urban':'Adilabad','Boath + Sonala':'Boath','Utnur':'Utnoor','Bhoraj + Jainad + Sathnala':'Jainad','Adilabad Rural':'Adilabad Rural','Sirpur T':'Sirpur','Bellampalle':'Bellampalli','Dandepalle':'Dandepalle','Mandamarri':'Mandamarri','Kaddampeddur':'Kaddam','Lokeshwaram':'Lokeswaram'}
def name(s,used):
    for p in PRI:
        if p in s['names']:
            n=NAME.get(p,p)
            if n not in used: return n
    return s['names'][0]
def v23(s):
    b=r=i=0
    for k,v in s['old'].items(): x=V3[k]; b+=x[0]*v; r+=x[1]*v; i+=x[2]*v
    p=s['pop']; return b/p,r/p,i/p
out={}
for d,g in df.groupby('dist'):
    g=g.sort_values('crank')
    for _,row in g.iterrows():
        used=set()
        for s in sorted(row.seats,key=lambda s:-s['pop']):
            s['nm']=name(s,used); used.add(s['nm'])
            s['b3'],s['r3'],s['i3']=v23(s)
            s['w3']=['BJP','BRS','INC'][max(range(3),key=lambda k:(s['b3'],s['r3'],s['i3'])[k])]
    g['b24']=g.bjplead
    g['w3']=g.seats.apply(lambda ss:{p:sum(s['w3']==p for s in ss) for p in ['BJP','BRS','INC']})
    best=g.iloc[0]
    rows=[]
    for _,r in g.iloc[1:11].iterrows():
        rows.append(dict(rank=int(r.crank),seats=[dict(nm=s['nm'],names=s['names'],pop=int(s['pop']),dev=s['devS'],sc=s['sc'],st=s['st'],b24=s['bjp'],i24=s['inc'],b3=s['b3'],r3=s['r3'],i3=s['i3'],w3=s['w3'],same=frozenset(s['units']) in {frozenset(x['units']) for x in best.seats}) for s in r.seats],
           move=float(r.move),pp=float(r.pp),cont=float(r.cont),b24=int(r.b24),w3=r.w3,maxdev=float(r.maxdevS)))
    allw=list(g.w3)
    brsmax=max(x['BRS'] for x in allw); incmax=max(x['INC'] for x in allw)
    out[d]=dict(best=dict(move=float(best.move),pp=float(best.pp),cont=float(best.cont),b24=int(best.b24),w3=best.w3,
                 seats=[dict(nm=s['nm'],w3=s['w3'],b3=s['b3'],r3=s['r3'],i3=s['i3']) for s in best.seats]),
       top=rows,n=len(g),brsmax=brsmax,incmax=incmax,
       brsdist={k:int(v) for k,v in pd.Series([x['BRS'] for x in allw]).value_counts().items()},
       incdist={k:int(v) for k,v in pd.Series([x['INC'] for x in allw]).value_counts().items()},
       bjp3dist={k:int(v) for k,v in pd.Series([x['BJP'] for x in allw]).value_counts().items()},
       inc24max=int(len(g.iloc[0].seats)-g.b24.min()))
    print('==',d,'best w3',best.w3,'b24',best.b24,'| BRS dist',out[d]['brsdist'],'INC dist',out[d]['incdist'],'BJP23',out[d]['bjp3dist'])
    for s in best.seats: print('   ',s['nm'],s['w3'],round(s['b3'],1),round(s['r3'],1),round(s['i3'],1))
    for r in rows: print('  #',r['rank'],r['b24'],r['w3'],round(r['move']),round(r['pp'],2),round(r['cont'],2),[ (s['nm'],s['w3']) for s in r['seats'] if not s['same']])
json.dump(out,open('out/top10.json','w'),indent=1,default=lambda o: list(o) if isinstance(o,frozenset) else str(o))
