import sys; sys.path.insert(0,'/tmp/w/nat')
from vt import *
R=pickle.load(open('R.pkl','rb'))
NR,DL,NG,NT=I['Nirmal Rural'],I['Dilawarpur'],I['Narsapur G'],I['Nirmal']
def show(p,inf,mark=None):
    for k,(s,x) in enumerate(zip(p,inf)):
        print('   ','*' if k==mark else ' ',round(x['pop']/AVG*100-100,1),'SC',round(x['sc']*100,1),'ST',round(x['st']*100,1),'c',round(cost(s)[0],2),'pp',round(x['pp'],2),votes(s),' + '.join(L[i] for i in sorted(s,key=lambda i:-POP[i])))
sc,avg=R['Nirmal']
for c,p,inf in sc:
    a=[k for k,s in enumerate(p) if NR in s][0]; s=p[a]
    if not (DL in s and NG in s and NT not in s): continue
    top=max(range(4),key=lambda k:inf[k]['sc'])
    print('NIRMAL cost',round(c,2),'AMR SC?',top==a)
    show(p,inf,a)
for d in ['Adilabad','Kumurambheem Asifabad','Mancherial']:
    sc,avg=R[d]
    for c,p,inf in sc[:3]:
        print(d,round(c,2)); show(p,inf)
