import pandas as pd, json
d=pd.read_excel('/tmp/up/c.xlsx','Sheet1'); d=d[d.old_district=='Adilabad']
M=d.groupby('new_mandal')[['TOT_P','P_SC','P_ST']].sum()
def v(m,vs): x=d[(d.new_mandal==m)&(d.village_name_2011.isin(vs))]; assert len(x)==len(vs),(m,set(vs)-set(x.village_name_2011)); return x[['TOT_P','P_SC','P_ST']].sum()
NRW=['Akkapur','Koutla (K)','New Mujgi','Kondapur','Chityal','Thamsa','Talwada','Thimmapur','Dyangapur','Manjlapur (R)','Mambapur','Ranapur','Langdapur','Vengvapet']
NRWA=['Vengvapet','Talwada','Langdapur','Manjlapur (R)','Thamsa','New Mujgi','Koutla (K)','Chityal']
SOA=['Jafrapur','Madhapur','Pakpatla','New Velmal','Siddankunta (New)']
P={}
P['NRWA']=v('Nirmal Rural',NRWA); P['NRWR']=v('Nirmal Rural',NRW)-P['NRWA']; P['NRE']=M.loc['Nirmal Rural']-v('Nirmal Rural',NRW)
P['SOA']=v('Soan',SOA); P['SOR']=M.loc['Soan']-P['SOA']; P['ASH']=v('Mudhole',['Ashta']); P['MUR']=M.loc['Mudhole']-P['ASH']
for k in M.index: P[k]=M.loc[k]
# V1 error fix (user-flagged earlier): Naspur 3,024 in V1; use old roundup Naspur, keep combined total
tot=P['Naspur']+P['Mancherial']; P['Naspur']=pd.Series({'TOT_P':73617,'P_SC':16104,'P_ST':2272}); P['Mancherial']=tot-P['Naspur']
print('Mancherial fixed',dict(P['Mancherial']))
S=[('AMR: నిర్మల్ రూరల్–సారంగాపూర్','Nirmal Rural–Sarangapur (AMR)',['NRWA','SOA','ASH','Dilawarpur','Sarangapur','Lokeswaram','Basar','Narsapur G','Kuntala']),
('భైంసా–కుబీర్','Bhainsa–Kubeer',['Bhainsa','Kubeer','Tanoor','MUR']),
('నిర్మల్ టౌన్','Nirmal Town',['Nirmal U','NRE','NRWR','SOR','Laxmanchanda','Mamada']),
('ఆదిలాబాద్','Adilabad',['Adilabad Urban','Adilabad Rural','Inderavelly']),
('జైనథ్–తలమడుగు','Jainad–Talamadugu',['Bhoraj','Jainath','Sathnala','Bela','Talamadugu','Bazarhatnoor','Bheempur','Gadiguda','Tamsi']),
('బోథ్','Boath',['Boath','Sonala','Ichoda','Mavala','Gudihatnoor','Neradigonda','Sirikonda']),
('ఖానాపూర్','Khanapur',['Utnoor','Khanapur','Kaddam Peddur','Narnoor','Dasturabad','Pembi']),
('ఆసిఫాబాద్–బెల్లంపల్లి','Asifabad–Bellampalli',['Bellampally','Asifabad','Rebbena','Tandur']),
('సిర్పూర్','Sirpur',['Koutala','Chintalamanepally','Bejjur','Sirpur (T)','Dahegoan','Vemanpally','Penchicalpet']),
('జైనూర్–కెరమెరి','Jainoor–Kerameri',['Wankidi','Jainoor','Kasipet','Kerameri','Tiryani','Sirpur U','Lingapur']),
('కాగజ్‌నగర్','Kagaznagar',['Kagaznagar','Kotapally','Nennel','Kannepally','Bheemini']),
('చెన్నూర్','Chennur',['Naspur','Chennur','Jaipur','Bheemaram']),
('లక్సెట్టిపేట','Luxettipet',['Jannaram','Luxettipet','Dandepally','Hajipur']),
('మంచిర్యాల','Mancherial',['Mandamarri','Mancherial'])]
used=[u for s in S for u in s[2]]
allm=set(M.index)-{'Nirmal Rural','Soan','Mudhole'}
print('missing',allm-set(used),'extra',set(used)-allm-{'NRWA','NRWR','NRE','SOA','SOR','ASH','MUR'})
avg=35003674/179; out=[]
for te,en,ms in S:
    t=sum(P[m] for m in ms); out.append(dict(te=te,en=en,units=ms,pop=int(t.TOT_P),sc=int(t.P_SC),st=int(t.P_ST)))
    print(en,int(t.TOT_P),round((t.TOT_P/avg-1)*100,1),round(t.P_SC/t.TOT_P*100,1),round(t.P_ST/t.TOT_P*100,1))
print(sum(o['pop'] for o in out))
json.dump(out,open('/tmp/w/adb04.json','w'),ensure_ascii=False)
