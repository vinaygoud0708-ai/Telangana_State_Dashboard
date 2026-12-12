import json,pickle,collections
m=json.load(open('/tmp/w/out/musl.json')); M=m['M']
D2L={'Kaddam (Peddur)':'Kaddampeddur','Lokeswaram':'Lokeshwaram','Narsapur(G)*':'Narsapur G','Nirmal (M)':'Nirmal'}
town=round(88433*0.3576); rr=(34418-town)/(139570-88433)
mus=collections.defaultdict(float); popm=collections.defaultdict(int)
for old,new,p in m['pairs']:
    new=D2L.get(new,new)
    if old=='Nirmal (M)': mus[new]+=town
    elif old=='Nirmal': mus[new]+=p*rr
    else:
        T=M.get(old) or M.get({'Lokeshwaram':'Lokeswaram'}.get(old,old))
        mus[new]+=p*T[1]/T[0]
    popm[new]+=p
for k in sorted(mus,key=lambda k:-mus[k]/popm[k]): print(k,popm[k],round(mus[k]),round(100*mus[k]/popm[k],1))
D=pickle.load(open('/tmp/w/out/nirmal_deep.pkl','rb'))
G={}
for p in D:
    s=[x for x in p['seats'] if 'Nirmal' in x['names']][0]
    k=tuple(sorted(s['names']))
    g=G.setdefault(k,dict(s=s,plans=[],fix=0))
    g['plans'].append(p['rank']); g['fix']+=p['fixable']
print('rural rate',rr,'town',town)
for k,g in sorted(G.items(),key=lambda t:-t[1]['s']['LS1']):
    s=g['s']; mu=sum(mus[x] for x in k)
    print(k,s['pop'],round(s['dev'],1),'mus %d %.1f'%(mu,100*mu/s['pop']),'23 B%.1f R%.1f I%.1f'%(s['y23'][2],s['y23'][0],s['y23'][1]),'24 B%.1f I%.1f'%(s['y24'][2],s['y24'][1]),'L23 %.1f L24 %.1f S1 %.1f S2 %.1f'%(s['L23'],s['L24'],s['LS1'],s['LS2']),'plans',len(g['plans']),'fix',g['fix'],g['plans'][:6])
