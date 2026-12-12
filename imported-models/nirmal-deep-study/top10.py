import pickle,json
D=pickle.load(open('/tmp/w/out/nirmal_deep.pkl','rb'))
AM={tuple(sorted(o['k'])):o for o in json.load(open('/tmp/w/nd/amr.json'))}
a=709418/4
def nv(p): return sum(f['fix']['n'] for f in p['fixes'] if f['fix'])
def npop(p): return sum(f['fix']['tot'] for f in p['fixes'] if f['fix'])
C=[]
for p in D:
    if not p['fixable']: continue
    dok=all(a*0.9<=x['pop']<=a*1.1 for x in p['seats'])
    ns=[x for x in p['seats'] if 'Nirmal' in x['names']][0]
    am=AM[tuple(sorted(ns['names']))]
    C.append((p,dok,nv(p),npop(p),ns,am))
C.sort(key=lambda t:(-t[0]['b_LS1'],-t[0]['b_LS2'],not t[1],t[2],-t[4]['LS1'],t[0]['rank']))
out=[]
for p,dok,n,np_,ns,am in C[:14]:
    hold={}
    for base in ('L24','LS1'):
        for X in (0,3,5,8,10):
            hold[f'{base}_{X}']=sum(1 for x in p['seats'] if x[base]-2*X>0)
    print(p['rank'],'S1',p['b_LS1'],'S2',p['b_LS2'],'distok',dok,'vill',n,np_,'AMR S1 %.1f 24 %.1f'%(ns['LS1'],ns['L24']),hold)
    out.append(p['rank'])
json.dump(out,open('/tmp/w/nd/top10.json','w'))
