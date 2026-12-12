import pickle, json, pandas as pd, geopandas as gpd, collections
df=pickle.load(open('out/metrics2.pkl','rb')); g=df[df.dist=='Nirmal'].sort_values('crank')
FU=json.load(open('out/f20units.json')); MU=json.load(open('out/musl.json'))
U=gpd.read_file('out/units.gpkg')
# muslim per new mandal
rate={k:v[1]/v[0] for k,v in MU['M'].items()}; rate['Nirmal (M)']=rate['Nirmal']
mus=collections.defaultdict(float)
for o,nw,p in MU['pairs']: mus[nw]+=p*rate[o]
LAB2DATA={'Kaddampeddur':'Kaddam (Peddur)','Lokeshwaram':'Lokeswaram','Narsapur G':'Narsapur(G)*','Nirmal':'Nirmal (M)'}
P=['BRS','INC','BJP','OTH']
def seatv(names,pop):
    y23=[sum(FU[n]['y23'][i]*U[(U.label==n)&(U.District=='Nirmal')]['pop'].iloc[0] for n in names)/pop for i in range(4)]
    y24=[sum(FU[n]['y24'][i]*U[(U.label==n)&(U.District=='Nirmal')]['pop'].iloc[0] for n in names)/pop for i in range(4)]
    m=sum(mus[LAB2DATA.get(n,n)] for n in names)/pop*100
    return y23,y24,m
out=[]
for _,r in g.iterrows():
    seats=[]
    for s in r.seats:
        y23,y24,m=seatv(s['names'],s['pop'])
        w23=P[max(range(3),key=lambda i:y23[i])]; w24=P[max(range(3),key=lambda i:y24[i])]
        srt23=sorted(y23[:3],reverse=True); srt24=sorted(y24[:3],reverse=True)
        seats.append(dict(names=s['names'],pop=int(s['pop']),dev=s['devS'],sc=s['sc'],st=s['st'],y23=y23,y24=y24,mus=m,w23=w23,w24=w24,m23=srt23[0]-srt23[1],m24=srt24[0]-srt24[1],
            # scenario: all BRS 2023 votes to INC
            s1=y23[2]-(y23[1]+y23[0])))
    out.append(dict(rank=int(r.crank),seats=seats,move=float(r.move),pp=float(r.pp),cont=float(r.cont)))
pickle.dump(out,open('out/nirmal20.pkl','wb'))
c23=collections.Counter(sum(s['w23']=='BJP' for s in o['seats']) for o in out)
c24=collections.Counter(sum(s['w24']=='BJP' for s in o['seats']) for o in out)
cs1=collections.Counter(sum(s['s1']>0 for s in o['seats']) for o in out)
print('BJP seats 2023',c23,'2024',c24,'BRS->INC scenario',cs1)
for o in out[:4]:
    print('#',o['rank'])
    for s in o['seats']: print(f"   {s['names']} 23 BRS{s['y23'][0]:.1f} INC{s['y23'][1]:.1f} BJP{s['y23'][2]:.1f} m{s['m23']:.1f} | 24 BRS{s['y24'][0]:.1f} INC{s['y24'][1]:.1f} BJP{s['y24'][2]:.1f} | S1 {s['s1']:+.1f} | Muslim {s['mus']:.1f}%")
# min margins across plans
mins=[min(s['m24'] for s in o['seats']) for o in out]; print('min 2024 margin range',min(mins),max(mins))
# which plans have closest seat in 2023
w=sorted(out,key=lambda o:min(s['s1'] for s in o['seats']))
print('worst S1 plan rank',w[0]['rank'],[ (s['names'],round(s['s1'],1)) for s in w[0]['seats']])
print('best S1 plan rank',w[-1]['rank'],[ (s['names'],round(s['s1'],1)) for s in w[-1]['seats']])
