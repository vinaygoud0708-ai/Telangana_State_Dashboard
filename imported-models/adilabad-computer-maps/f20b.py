import json, geopandas as gpd, ast
F=json.load(open('out/f20raw.json'))
U=gpd.read_file('out/units.gpkg'); U['old']=U.old.apply(ast.literal_eval)
NM={'Basar':'Basar','Bhainsa':'Bhainsa','Kubeer':'Kubeer','Kuntala':'Kuntala','Lokeshwaram':'Lokeswaram','Mudhole':'Mudhole','Tanoor':'Tanur',
'Narsapur G':{'Mudhole':'Narsapur_G','Nirmal':'Narsapur (G)'},'Dilawarpur':'Dilawarpur','Laxmanchanda':'Laxmanchanda','Mamda':'Mamada','Nirmal Rural':'Nirmal Rural',
'Nirmal':'Nirmal Urban','Sarangapur':'Sarangapur','Soan':'Soan','Dasturabad':'Dastuarabad','Kaddampeddur':'Kaddampeddur','Khanapur':'Khanapur','Pembi':'Pembi'}
SWAP={'Mudhole'}  # 2023/2024 columns reversed in this block
n=U[U.District=='Nirmal']
unit={}
acsum={}
for _,r in n.iterrows():
    tot=r['pop']; v23=[0]*4; v24=[0]*4
    for ac,p in r.old.items():
        nm=NM[r.label]; nm=nm[ac] if isinstance(nm,dict) else nm
        e=F[f'{ac}|{nm}']; a,b=(e['R'],e['L']) if ac in SWAP else (e['L'],e['R'])
        for i in range(4): v23[i]+=a[i]*p; v24[i]+=b[i]*p
        s=acsum.setdefault(ac,[0,[0]*4,[0]*4]); s[0]+=p
        for i in range(4): s[1][i]+=a[i]*p; s[2][i]+=b[i]*p
    unit[r.label]={'y23':[x/tot*100 for x in v23],'y24':[x/tot*100 for x in v24]}
print('order BRS INC BJP OTH')
for ac,(p,a,b) in acsum.items():
    print(ac,'2023',[round(x/p*100,1) for x in a],'2024',[round(x/p*100,1) for x in b])
json.dump(unit,open('out/f20units.json','w'),indent=1)
