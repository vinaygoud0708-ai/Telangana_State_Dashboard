import pickle, collections, json
N=pickle.load(open('out/nirmal_deep.pkl','rb'))
def lead(v): # v=[BRS,INC,BJP,OTH]
    return v[2]-max(v[0],v[1])
for o in N:
    for s in o['seats']:
        a=s['y23']; b=s['y24']
        s['L23']=lead(a); s['L24']=lead(b)
        s['LS1']=a[2]-(a[1]+a[0]); s['LS2']=a[2]-(a[1]+a[0]/2)
        s['LS3']=b[2]-(b[1]+b[0])
        s['brsgap']=a[0]-max(a[1],a[2])
    for k in ['L23','L24','LS1','LS2','LS3']:
        o['b_'+k]=sum(s[k]>0 for s in o['seats'])
    o['minS1']=sorted(s['LS1'] for s in o['seats'])[1]  # 2nd lowest (3rd seat)
    o['maxbrs']=max(s['y23'][0] for s in o['seats']); o['brsgap']=max(s['brsgap'] for s in o['seats'])
    o['maxsc']=sorted(o['seats'],key=lambda s:-s['sc'])
    o['sumS1']=sum(s['LS1'] for s in o['seats'])
for k in ['L23','L24','LS1','LS2','LS3']:
    print(k,collections.Counter(o['b_'+k] for o in N), 'among fixable:',collections.Counter(o['b_'+k] for o in N if o['fixable']))
fx=[o for o in N if o['fixable']]
bj=max(fx,key=lambda o:(o['b_LS1'],o['b_LS2'],o['minS1']))
ic=min(fx,key=lambda o:(o['b_LS1'],o['b_LS2'],o['sumS1']))
br=max(fx,key=lambda o:o['brsgap'])
for nm,o in [('BJPmax',bj),('INCmax',ic),('BRSmax',br)]:
    print(nm,'rank',o['rank'],o['b_LS1'],o['b_LS2'])
    for s in o['seats']: print('   ',s['names'],'23',[round(x,1) for x in s['y23'][:3]],'S1 %+.1f S2 %+.1f'%(s['LS1'],s['LS2']),'mus %.0f'%s['mus'])
pickle.dump(N,open('out/nirmal_deep.pkl','wb'))
