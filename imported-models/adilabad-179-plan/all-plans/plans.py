import json, geopandas as gpd, openpyxl, collections
from shapely.ops import unary_union
u=gpd.read_file('/tmp/w/out/units2.gpkg')
L=u.label.tolist(); I={l:i for i,l in enumerate(L)}
G={l:u.geometry[i] for i,l in enumerate(L)}
POP={l:u['pop'][i] for i,l in enumerate(L)}; SC={l:u.sc[i] for i,l in enumerate(L)}; ST={l:u.st[i] for i,l in enumerate(L)}; DIST={l:u.District[i] for i,l in enumerate(L)}
# Muslim
d=json.load(open('vill_old.json')); MF=json.load(open('/mnt/project-files/nirmal-deep-study/mus_fix.json'))
mw=openpyxl.load_workbook('/tmp/x/23177972-8a53-4d95-810c-e58fa97cd9f8.xlsx',read_only=True)['State Muslim Data']
RATE={}
for r in mw.iter_rows(values_only=True):
    if r[0] in ('Adilabad','Komaram Bheem','Mancherial','Nirmal'): RATE[r[1]]=r[3]/r[2]
ALIAS={'Jainath':'Jainad','Sirpur_U':'Sirpur','Bellampalle Urban':'Bellampalle','Chennur Urban':'Chennur','Nirmal (M)':'Nirmal'}
keys=u.key.tolist()
MUS={}
for i,l in enumerate(L):
    if DIST[l]=='Nirmal':
        base='Nirmal Rural' if l.startswith('Nirmal Rural') else l
        m,p=MF[base]; MUS[l]=m*POP[l]/p
    else:
        k=keys[i]; a=d['agg'].get(k) or d['agg'].get(k+' ')
        if a is None: print('MISSING',k); continue
        tot=sum(a.values()); MUS[l]=sum(RATE[ALIAS.get(t,t)]*v for t,v in a.items())*POP[l]/tot
print('mus total',round(sum(MUS.values())),'pop',sum(POP.values()))
AVG=35003674/179
EAST7=[('Asifabad–Bellampalli',['Bellampalle','Asifabad','Rebbena','Tandur']),('Sirpur',['Kouthala','Chintalamanepally','Bejjur','Sirpur T','Dahegaon','Vemanpalle','Penchikalpet']),
('Jainoor–Kerameri',['Wankidi','Jainoor','Kasipet','Kerameri','Tiryani','Sirpur U','Lingapur']),('Kagaznagar',['Kagaznagar','Kotapalle','Nennel','Kannepalli','Bheemini']),
('Chennur',['Naspur','Chennur','Jaipur','Bheemaram']),('Luxettipet',['Jannaram','Luxettipet','Dandepalle','Hajipur']),('Mancherial',['Mandamarri','Mancherial'])]
V3=[('Adilabad',['Adilabad Urban','Bhoraj + Jainad + Sathnala','Adilabad Rural']),('Talamadugu–Indervelly',['Mavala','Inderavelly','Talamadugu','Gudihathnur','Bazarhathnoor','Bheempoor','Tamsi']),
('Utnoor',['Utnur','Bela','Kaddampeddur','Narnoor','Gadiguda','Dasturabad']),('Boath–Khanapur',['Boath + Sonala','Khanapur','Ichoda','Neradigonda','Sirikonda','Pembi'])]
KST=[('Adilabad',['Adilabad Urban','Adilabad Rural','Inderavelly']),('Jainad–Talamadugu',['Bhoraj + Jainad + Sathnala','Bela','Talamadugu','Bazarhathnoor','Bheempoor','Gadiguda','Tamsi']),
('Boath',['Boath + Sonala','Ichoda','Mavala','Gudihathnur','Neradigonda','Sirikonda']),('Khanapur',['Utnur','Khanapur','Kaddampeddur','Narnoor','Dasturabad','Pembi'])]
NRF=['Nirmal Rural W','Nirmal Rural E']
BH=('Bhainsa–Kubeer',['Bhainsa','Kubeer','Tanoor','Kuntala'])
PLANS=[
 dict(id=1,code='ADB179-01',title='AMR: నిర్మల్ రూరల్ వెస్ట్ ముక్క + ముధోల్ + బాసర',nirmal=[('AMR: నిర్మల్ రూరల్–సారంగాపూర్',['Nirmal Rural W','Sarangapur','Dilawarpur','Narsapur G','Lokeshwaram','Mudhole','Basar']),BH,('Nirmal Town',['Nirmal','Nirmal Rural E','Soan','Laxmanchanda','Mamda'])],adb=V3),
 dict(id=2,code='ADB179-02',title='ఖానాపూర్ ST కూర్పు',nirmal=[('AMR: నిర్మల్ రూరల్–సారంగాపూర్',['Nirmal Rural W','Sarangapur','Dilawarpur','Narsapur G','Lokeshwaram','Mudhole','Basar']),BH,('Nirmal Town',['Nirmal','Nirmal Rural E','Soan','Laxmanchanda','Mamda'])],adb=KST),
 dict(id=3,code='ADB179-03',title='AMR: నిర్మల్ రూరల్ మండలం మొత్తం + ముధోల్ + బాసర',nirmal=[('AMR: నిర్మల్ రూరల్–సారంగాపూర్',NRF+['Sarangapur','Narsapur G','Lokeshwaram','Mudhole','Basar']),BH,('Nirmal Town',['Nirmal','Dilawarpur','Soan','Laxmanchanda','Mamda'])],adb=KST),
]
def seats(P):
    S=[P['nirmal'][0]]+P['adb']+[P['nirmal'][1],P['nirmal'][2]]+EAST7
    out=[]
    for nm,ms in S:
        p=sum(POP[m] for m in ms); out.append(dict(name=nm,mandals=ms,pop=p,sc=sum(SC[m] for m in ms),st=sum(ST[m] for m in ms),mus=sum(MUS[m] for m in ms),
          geom=unary_union([G[m] for m in ms])))
    return out
def reserve(S,nst,nsc):
    o=sorted(range(14),key=lambda k:-S[k]['st']/S[k]['pop']); st=o[:nst]
    o2=[k for k in sorted(range(14),key=lambda k:-S[k]['sc']/S[k]['pop']) if k not in st]; return st,o2[:nsc]
if __name__=='__main__':
    for P in PLANS:
        S=seats(P); print('PLAN',P['id'])
        for k,s in enumerate(S):
            print(k+1,s['name'],s['pop'],round((s['pop']/AVG-1)*100,1),round(s['sc']/s['pop']*100,1),round(s['st']/s['pop']*100,1),round(s['mus']/s['pop']*100,1),s['geom'].buffer(30).geom_type)
        for a in (2,3):
            for b in (2,3): st,sc=reserve(S,a,b); print(' ST',a,[x+1 for x in st],'SC',b,[x+1 for x in sc])
        for h,r in (('A',range(7)),('B',range(7,14))):
            p=sum(S[k]['pop'] for k in r); print(' PC',h,'ST',round(sum(S[k]['st'] for k in r)/p*100,1),'SC',round(sum(S[k]['sc'] for k in r)/p*100,1))
