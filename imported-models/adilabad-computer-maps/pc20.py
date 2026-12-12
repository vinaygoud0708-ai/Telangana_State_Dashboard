import pickle, json
P=pickle.load(open('out/pcsel.pkl','rb')); S=pickle.load(open('out/seats15.pkl','rb')); NM={s['name']:s for s in S}
N=pickle.load(open('out/nirmal20.pkl','rb'))[0]['seats']
# map Nirmal seat names (Kubeer, Mudhole, Khanapur, Nirmal) to Form20 seat via mandal list
F={}
for s in N:
    for nm in ['Kubeer','Mudhole','Khanapur','Nirmal']:
        if sorted(NM[nm]['names'])==sorted(s['names']): F[nm]=s
OUTW={'Nizamabad':[(50.63,31.65),(53.92,35.44),(53.05,29.63),(42.52,50.59),(42.05,51.36),(42.05,51.36)],
      'Peddapalli':[(33.5,40.99),(37.61,40.52),(25.0,52.0),(37.61,40.52),(33.5,40.99),(25.0,52.0)]}
OUTP={'Nizamabad':1571022/8,'Peddapalli':795332/4}
res={}
for k,r in P.items():
    rr=[]
    for p in r['pcs']:
        num_old=num_new=0; pop=0; mus=0; npop=0
        for s in p['seats']:
            o=NM[s]; d_old=o['bjp']-o['inc']
            d_new=(F[s]['y24'][2]-F[s]['y24'][1]) if s in F else d_old
            num_old+=o['pop']*d_old; num_new+=o['pop']*d_new; pop+=o['pop']
            if s in F: mus+=F[s]['mus']*o['pop']; npop+=o['pop']
        k_out=7-len(p['seats'])
        if p['out']:
            for b,i in OUTW[p['out']][:k_out]:
                num_old+=OUTP[p['out']]*(b-i); num_new+=OUTP[p['out']]*(b-i); pop+=OUTP[p['out']]
        rr.append(dict(seats=p['seats'],out=p['out'],old=num_old/pop,new=num_new/pop,nirmal_mus=(mus/npop if npop else None)))
        print(k,p['seats'],p['out'],'old %+.1f new %+.1f'%(num_old/pop,num_new/pop), 'Nirmal-part Muslim %.1f'%(mus/npop) if npop else '')
    res[k]=rr
json.dump(res,open('out/pc20.json','w'),indent=1)
