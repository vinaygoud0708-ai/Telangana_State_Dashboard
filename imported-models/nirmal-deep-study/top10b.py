import pickle,json
D=pickle.load(open('/tmp/w/out/nirmal_deep.pkl','rb'))
AM={tuple(sorted(o['k'])):o for o in json.load(open('/tmp/w/nd/amr.json'))}
a=709418/4
def nv(p): return sum(f['fix']['n'] for f in p['fixes'] if f['fix'])
R=[]
for p in D:
    if not p['fixable'] or p['b_LS1']<3: continue
    dok=all(a*0.9<=x['pop']<=a*1.1 for x in p['seats'])
    ns=[x for x in p['seats'] if 'Nirmal' in x['names']][0]
    oth=sorted(x['LS1'] for x in p['seats'] if x is not ns and 'Khanapur' not in x['names'])
    third=min(oth+[ns['LS1']])
    R.append(dict(r=p['rank'],dok=dok,nv=nv(p),third=third,amr=ns['LS1'],s2=p['b_LS2']))
R.sort(key=lambda d:(d['nv'],not d['dok'],-d['third'],-d['amr'],d['r']))
for d in R[:20]: print(d)
