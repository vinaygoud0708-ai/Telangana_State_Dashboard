import sys; sys.path.insert(0,'/tmp/w/all')
import os; os.chdir('/tmp/w/all')
from plans import *
os.chdir('/tmp/w/natb')
NRF=['Nirmal Rural W','Nirmal Rural E']
SEATS=[('AMR: నిర్మల్ రూరల్–సారంగాపూర్',NRF+['Sarangapur','Mudhole','Lokeshwaram','Narsapur G','Basar']),
('Adilabad',['Adilabad Urban','Mavala','Talamadugu','Tamsi']),
('Jainad–Narnoor',['Bhoraj + Jainad + Sathnala','Adilabad Rural','Bela','Narnoor','Bheempoor','Gadiguda']),
('Utnoor–Indervelly',['Utnur','Inderavelly','Kaddampeddur','Gudihathnur','Sirikonda','Dasturabad']),
('Boath–Khanapur',['Boath + Sonala','Khanapur','Ichoda','Neradigonda','Bazarhathnoor','Pembi']),
('Bhainsa–Kubeer',['Bhainsa','Kubeer','Tanoor','Kuntala']),
('Nirmal Town',['Nirmal','Mamda','Laxmanchanda','Soan','Dilawarpur']),
('Asifabad–Jainoor',['Asifabad','Wankidi','Jainoor','Kerameri','Sirpur U','Lingapur']),
('Kotapalle–Bejjur',['Kotapalle','Bejjur','Dahegaon','Nennel','Kannepalli','Vemanpalle','Penchikalpet','Bheemini']),
('Sirpur–Kagaznagar',['Kagaznagar','Kouthala','Chintalamanepally','Sirpur T']),
('Bellampalli–Rebbena',['Bellampalle','Rebbena','Tandur','Kasipet','Tiryani']),
('Chennur',['Naspur','Chennur','Jaipur','Bheemaram']),
('Luxettipet',['Jannaram','Luxettipet','Dandepalle','Hajipur']),
('Mancherial',['Mandamarri','Mancherial'])]
import os
if os.environ.get('PLAN')=='02':
    SEATS=SEATS[:7]+[('Asifabad–Bellampalli',['Bellampalle','Asifabad','Rebbena','Tandur']),('Sirpur',['Kouthala','Chintalamanepally','Bejjur','Sirpur T','Dahegaon','Vemanpalle','Penchikalpet']),
('Jainoor–Kerameri',['Wankidi','Jainoor','Kasipet','Kerameri','Tiryani','Sirpur U','Lingapur']),('Kagaznagar',['Kagaznagar','Kotapalle','Nennel','Kannepalli','Bheemini']),
('Chennur',['Naspur','Chennur','Jaipur','Bheemaram']),('Luxettipet',['Jannaram','Luxettipet','Dandepalle','Hajipur']),('Mancherial',['Mandamarri','Mancherial'])]
if os.environ.get('PLAN')=='03':
    os.chdir('/tmp/w/all'); import p04; os.chdir('/tmp/w/natb')
    from shapely.geometry import Polygon
    G['Mudhole (rest)']=G['Mudhole']; G['Mudhole (Ashta)']=Polygon()
    SEATS=[('AMR: నిర్మల్ రూరల్–సారంగాపూర్',NRF+['Sarangapur','Dilawarpur','Narsapur G','Lokeshwaram','Kuntala','Basar','Mudhole (Ashta)'])]+SEATS[1:5]+[('Bhainsa–Mudhole',['Bhainsa','Kubeer','Tanoor','Mudhole (rest)']),('Nirmal Town',['Nirmal','Mamda','Laxmanchanda','Soan'])]+[('Asifabad–Bellampalli',['Bellampalle','Asifabad','Rebbena','Tandur']),('Sirpur',['Kouthala','Chintalamanepally','Bejjur','Sirpur T','Dahegaon','Vemanpalle','Penchikalpet']),
('Jainoor–Kerameri',['Wankidi','Jainoor','Kasipet','Kerameri','Tiryani','Sirpur U','Lingapur']),('Kagaznagar',['Kagaznagar','Kotapalle','Nennel','Kannepalli','Bheemini']),
('Chennur',['Naspur','Chennur','Jaipur','Bheemaram']),('Luxettipet',['Jannaram','Luxettipet','Dandepalle','Hajipur']),('Mancherial',['Mandamarri','Mancherial'])]
CODE='ADBN-0'+os.environ.get('PLAN','1')[-1]
P=dict(id=1,code=CODE,title='సహజ సరిహద్దుల కూర్పు',nirmal=None,adb=None)
def seatsN():
    out=[]
    for nm,ms in SEATS:
        p=sum(POP[m] for m in ms); out.append(dict(name=nm,mandals=ms,pop=p,sc=sum(SC[m] for m in ms),st=sum(ST[m] for m in ms),mus=sum(MUS[m] for m in ms),geom=unary_union([G[m] for m in ms])))
    return out
