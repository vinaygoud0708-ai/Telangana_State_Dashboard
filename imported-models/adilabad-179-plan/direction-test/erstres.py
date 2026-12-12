import pickle
from core import *
for c in ['NE','NW']:
    S=pickle.load(open(f'erst_{c}.pkl','rb')); ss=[dict(ms=s,**stats(s)) for s in S]
    st=sorted(range(14),key=lambda k:-ss[k]['st'])[:4]
    sc=[k for k in sorted(range(14),key=lambda k:-ss[k]['sc']) if k not in st][:3]
    for k,s in enumerate(ss):
        s['res']='ST' if k in st else 'SC' if k in sc else 'Gen'
        print(c,k+1,s['res'],s['pop'],f"SC{s['sc']:.2f} ST{s['st']:.2f}",[N[m] for m in s['ms']])
    o=sorted(ss,key=lambda s:-s['sc']); print('SC order',[round(x['sc'],2) for x in o][:6])
    pickle.dump(ss,open(f'erst_{c}_res.pkl','wb'))
