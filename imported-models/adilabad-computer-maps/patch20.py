import pickle, copy
df=pickle.load(open('out/metrics2.pkl','rb')); N=pickle.load(open('out/nirmal20.pkl','rb'))
byrank={o['rank']:o for o in N}
df=df.copy()
for idx,r in df[df.dist=='Nirmal'].iterrows():
    o=byrank[int(r.crank)]
    m={tuple(sorted(s['names'])):s for s in o['seats']}
    seats=copy.deepcopy(r.seats)
    for s in seats:
        f=m[tuple(sorted(s['names']))]
        s['bjp']=f['y24'][2]; s['inc']=f['y24'][1]; s['brs24']=f['y24'][0]; s['y23']=f['y23']; s['mus']=f['mus']
    df.at[idx,'seats']=seats
    df.at[idx,'bjplead']=sum(s['bjp']>s['inc'] for s in seats)
pickle.dump(df,open('out/metrics3.pkl','wb'))
S=pickle.load(open('out/seats15.pkl','rb'))
best=byrank[1]['seats']
for s in S:
    if s['dist']=='Nirmal':
        f=[x for x in best if sorted(x['names'])==sorted(s['names'])][0]
        s['bjp']=f['y24'][2]; s['inc']=f['y24'][1]
pickle.dump(S,open('out/seats15.pkl','wb'))
print('ok')
