import pickle, pandas as pd
df=pickle.load(open('out/metrics.pkl','rb'))
S=35003674/182
K={'Adilabad':4,'Kumurambheem Asifabad':3,'Mancherial':4,'Nirmal':4}
def move(r):
    if r.dist=='Kumurambheem Asifabad':
        ideal=515812/3; lo,hi=0.9*ideal,1.1*ideal
    else: lo,hi=0.9*S,1.1*S
    return sum(max(0,lo-s['pop'])+max(0,s['pop']-hi) for s in r.seats)
df['move']=df.apply(move,axis=1)
def score(g):
    g=g.copy()
    g['r']=(g.move.rank()+g.pp.rank(ascending=False)+g.cont.rank(ascending=False))/3
    g=g.sort_values('r'); g['crank']=range(1,len(g)+1); return g
df=pd.concat([score(g) for _,g in df.groupby('dist')])
df['minmargin']=df.seats.apply(lambda ss:min(abs(s['bjp']-s['inc']) for s in ss))
df['bjpsum']=df.seats.apply(lambda ss:sum(s['bjp']-s['inc'] for s in ss))
pickle.dump(df,open('out/metrics2.pkl','wb'))
for d,g in df.groupby('dist'):
    print('=====',d,len(g),'move=0:',(g.move==0).sum(),'move<=5000:',(g.move<=5000).sum(),'move<=10000',(g.move<=10000).sum())
    print(' leads all:',g.bjplead.value_counts().sort_index().to_dict(),' leads among top-25% commission:',g.head(max(1,len(g)//4)).bjplead.value_counts().sort_index().to_dict())
    for _,r in g.head(3).iterrows():
        print(f" #{r.crank} move {r.move:.0f} pp {r.pp:.2f} cont {r.cont:.2f} bjp {r.bjplead}")
        for s in r.seats: print(f"    {s['pop']:>7} {s['devS']:+5.1f}% SC{s['sc']:4.1f} ST{s['st']:4.1f} B{s['bjp']:.1f}/I{s['inc']:.1f} | {', '.join(s['names'])}")
    b=g.sort_values(['bjplead','move','bjpsum'],ascending=[False,True,False]).iloc[0]
    print(f" BJP-best #{b.crank} move {b.move:.0f} pp {b.pp:.2f} cont {b.cont:.2f} bjp {b.bjplead}")
    for s in b.seats: print(f"    {s['pop']:>7} {s['devS']:+5.1f}% SC{s['sc']:4.1f} ST{s['st']:4.1f} B{s['bjp']:.1f}/I{s['inc']:.1f} | {', '.join(s['names'])}")
