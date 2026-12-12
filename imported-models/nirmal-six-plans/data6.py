import json
F=json.load(open('/mnt/project-files/adilabad-computer-maps/f20units.json'))  # order: BRS, INC, BJP, Others
POP={'Nirmal':88433,'Sarangapur':47993,'Nirmal Rural':32034,'Bhainsa':89417,'Lokeshwaram':34253,'Soan':25901,'Dilawarpur':23908,
'Kubeer':47984,'Tanoor':39752,'Mudhole':36569,'Kuntala':23388,'Narsapur G':21616,'Basar':19354,'Khanapur':48081,'Kaddampeddur':36889,
'Mamda':32303,'Laxmanchanda':31826,'Dasturabad':15814,'Pembi':13903}
assert sum(POP.values())==709418, sum(POP.values())
# villages: name -> (mandal, pop)
VIL={'Waddyal':('Laxmanchanda',5140),'Narsapur':('Narsapur G',5787),'Gulmadaga':('Narsapur G',4283),
'Jam':('Sarangapur',6426),'Manjlapur (R)':('Nirmal Rural',4749),'Kowtla (Buzurg)':('Sarangapur',3942),'Beervelli':('Sarangapur',2945)}
# plan: seat -> list of mandals, plus moves (village, from_seat_mandal, to_seat)
PLANS={
21:{'seats':{'Nirmal':['Nirmal','Nirmal Rural','Sarangapur'],'Bhainsa':['Bhainsa','Kuntala','Narsapur G','Dilawarpur','Soan'],
     'Mudhole':['Mudhole','Basar','Kubeer','Lokeshwaram','Tanoor'],'Khanapur':['Khanapur','Kaddampeddur','Dasturabad','Pembi','Mamda','Laxmanchanda']},
    'moves':[('Waddyal','Nirmal')]},
26:{'seats':{'Nirmal':['Nirmal','Sarangapur','Nirmal Rural'],'Bhainsa':['Bhainsa','Lokeshwaram','Soan','Dilawarpur'],
     'Mudhole':['Kubeer','Tanoor','Mudhole','Kuntala','Narsapur G','Basar'],'Khanapur':['Khanapur','Kaddampeddur','Mamda','Laxmanchanda','Dasturabad','Pembi']},
    'moves':[('Waddyal','Nirmal')]},
28:{'seats':{'Nirmal':['Nirmal','Sarangapur','Nirmal Rural','Narsapur G'],'Bhainsa':['Bhainsa','Lokeshwaram','Soan','Dilawarpur'],
     'Mudhole':['Kubeer','Tanoor','Mudhole','Kuntala','Basar'],'Khanapur':['Khanapur','Kaddampeddur','Mamda','Laxmanchanda','Dasturabad','Pembi']},
    'moves':[('Narsapur','Mudhole'),('Gulmadaga','Mudhole')]},
29:{'seats':{'Nirmal':['Nirmal','Sarangapur','Nirmal Rural'],'Bhainsa':['Bhainsa','Lokeshwaram','Soan','Dilawarpur','Narsapur G'],
     'Mudhole':['Kubeer','Tanoor','Mudhole','Kuntala','Basar'],'Khanapur':['Khanapur','Kaddampeddur','Mamda','Laxmanchanda','Dasturabad','Pembi']},
    'moves':[('Waddyal','Nirmal'),('Narsapur','Mudhole'),('Gulmadaga','Mudhole')]},
16:{'seats':{'Nirmal':['Nirmal','Sarangapur','Nirmal Rural','Soan'],'Bhainsa':['Bhainsa','Dilawarpur','Kuntala','Narsapur G'],
     'Mudhole':['Kubeer','Tanoor','Mudhole','Lokeshwaram','Basar'],'Khanapur':['Khanapur','Kaddampeddur','Mamda','Laxmanchanda','Dasturabad','Pembi']},
    'moves':[('Jam','Bhainsa'),('Manjlapur (R)','Bhainsa'),('Kowtla (Buzurg)','Bhainsa')]},
4:{'seats':{'Nirmal':['Nirmal','Nirmal Rural','Soan','Dilawarpur'],'Bhainsa':['Bhainsa','Sarangapur','Kuntala','Narsapur G'],
     'Mudhole':['Kubeer','Tanoor','Mudhole','Lokeshwaram','Basar'],'Khanapur':['Khanapur','Kaddampeddur','Mamda','Laxmanchanda','Dasturabad','Pembi']},
    'moves':[('Beervelli','Nirmal')]},
}
ORDER=[21,26,28,29,16,4]
def seatof(plan,m):
    for s,ms in PLANS[plan]['seats'].items():
        if m in ms: return s
def parts(plan):
    """seat -> list of (label, mandal, pop)"""
    P=PLANS[plan]; out={s:[] for s in P['seats']}
    minus={}
    for v,to in P['moves']:
        m,p=VIL[v]; minus.setdefault(m,[]).append(v); out[to].append((v+' village (from '+m+')',m,p,True))
    for s,ms in P['seats'].items():
        for m in ms:
            p=POP[m]-sum(VIL[v][1] for v in minus.get(m,[]))
            out[s].insert(0,(m,m,p,False))
    for s in out: out[s].sort(key=lambda r:(r[3],-r[2]))
    return out
def shares(rows,y):
    T=sum(r[2] for r in rows)
    return [sum(r[2]*F[r[1]][y][i] for r in rows)/T for i in range(4)], T
if __name__=='__main__':
    for pl in ORDER:
        pr=parts(pl)
        for s,rows in pr.items():
            a,T=shares(rows,'y23'); b,_=shares(rows,'y24')
            print(pl,s,T,round((T/192328-1)*100,1),'23 BJP %.1f INC %.1f BRS %.1f lead %+.1f'%(a[2],a[1],a[0],a[2]-max(a[0],a[1])),'| 24 BJP %.1f INC %.1f BRS %.1f lead %+.1f'%(b[2],b[1],b[0],b[2]-max(b[0],b[1])))
