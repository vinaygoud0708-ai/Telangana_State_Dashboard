import p04
from p04 import *
import plans, maps
from shapely.geometry import Polygon
E=Polygon()
G['Nirmal Rural W (AMR part)']=G['Nirmal Rural W']; G['Nirmal Rural W (rest)']=E
G['Soan (rest)']=G['Soan']; G['Soan (AMR part)']=E
G['Mudhole (rest)']=G['Mudhole']; G['Mudhole (Ashta)']=E
P4=dict(id=4,code='ADB179-04',title='AMR: సారంగాపూర్, దిలావర్‌పూర్, లోకేశ్వరం, బాసర + గ్రామాలు',
 nirmal=[('AMR: నిర్మల్ రూరల్–సారంగాపూర్',AMR+['Narsapur G','Kuntala']),('Bhainsa–Kubeer',['Bhainsa','Kubeer','Tanoor','Mudhole (rest)']),
 ('Nirmal Town',['Nirmal','Nirmal Rural E','Nirmal Rural W (rest)','Soan (rest)','Laxmanchanda','Mamda'])],adb=KST)
COLAMR='#ff9f1c'
maps.HATCH[:]=[(G['Mudhole'],COLAMR,'Mudhole split:\nAshta village -> AMR seat'),(G['Soan'],COLAMR,'Soan split: 5 villages\n-> AMR seat'),(G['Nirmal Rural W'],'#888','NR-W split: 6 villages\n-> Town seat',(-6000,-24000))]
S=seats(P4)
for k,s in enumerate(S): print(k+1,s['name'],s['pop'],round((s['pop']/AVG-1)*100,1),round(s['sc']/s['pop']*100,1),round(s['st']/s['pop']*100,1),round(s['mus']/s['pop']*100,1))
for a in (2,3):
    for b in (2,3): st,sc=reserve(S,a,b); print(' ST',a,[x+1 for x in st],'SC',b,[x+1 for x in sc])
maps.pcmap(P4,S,'img/pc4.jpg'); maps.acmap(P4,S,'img/ac4.jpg')
# votes
from fixbm import fv
def votes(ms):
    def f(m): return fv(FV.get(m,m))
    p=sum(POP[m] for m in ms)
    y23=[sum(f(m)['y23'][k]*POP[m] for m in ms)/p for k in range(4)]; y24=[sum(f(m)['y24'][k]*POP[m] for m in ms)/p for k in range(4)]
    return round(y23[2],1),round(max(y23[0],y23[1]),1),round(y24[2],1),round(y24[1],1)
for nm,ms in P4['nirmal']: print(nm,votes(ms))
import pickle; pickle.dump(P4,open('p4.pkl','wb'))
