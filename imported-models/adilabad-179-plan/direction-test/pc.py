import pickle
from core import *
R=pickle.load(open('res33.pkl','rb'))
CH=N.index('Chennur')
for c,P in R.items():
    adb=[s for s in P if s['d'] in('Adilabad','Asifabad')]; p=sum(s['pop'] for s in adb); st=sum(s['st']*s['pop'] for s in adb)/p; sc=sum(s['sc']*s['pop'] for s in adb)/p
    nm=[s for s in P if s['d']=='Nirmal']+[s for s in P if s['d']=='Mancherial' and CH not in s['ms']]
    q=sum(s['pop'] for s in nm); nsc=sum(s['sc']*s['pop'] for s in nm)/q; nst=sum(s['st']*s['pop'] for s in nm)/q
    chs=[s for s in P if CH in s['ms']][0]
    print(c,f"AdbPC ST {st:.2f} SC {sc:.2f} | NirmalPC SC {nsc:.2f} ST {nst:.2f} pop {q} | Chennur seat -> Peddapalli SC {chs['sc']:.2f}: {[N[m] for m in chs['ms']]}")
