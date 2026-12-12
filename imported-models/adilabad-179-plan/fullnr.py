import itertools
exec(open("maps5.py").read().split("addps('Nirmal Rural-Sarangapur'")[0])
R=['Sarangapur','Dilawarpur','Narsapur G','Kuntala','Lokeshwaram','Mudhole','Nirmal','Soan','Laxmanchanda','Mamda','Bhainsa','Kubeer','Tanoor','Basar']
for m in R+['Nirmal Rural']: print(m,POP[IDX[m]])
def onep(ms,full=True):
    g=unary_union([u.geometry[IDX[m]] for m in ms]).buffer(30)
    return g.geom_type=='Polygon'
must=['Nirmal Rural','Sarangapur','Mudhole']
opt=[m for m in R if m not in must+['Nirmal']]
res=[]
for k in range(0,5):
  for add in itertools.combinations(opt,k):
    A=must+list(add); pa=sum(POP[IDX[m]] for m in A)
    if not LO<=pa<=HI: continue
    if not onep(A): continue
    rest=[m for m in R if m not in A]
    # split rest into 2 seats, Town seat contains Nirmal
    rr=[m for m in rest if m!='Nirmal']
    for j in range(len(rr)+1):
      for T in itertools.combinations(rr,j):
        Ts=['Nirmal']+list(T); Bs=[m for m in rr if m not in T]
        pt=sum(POP[IDX[m]] for m in Ts); pb=sum(POP[IDX[m]] for m in Bs)
        if not(LO<=pt<=HI and LO<=pb<=HI): continue
        if not(onep(Ts) and onep(Bs)): continue
        sa=seat([(m,1) for m in A]); 
        res.append((sa['b23']-max(sa['r23'],sa['c23']),A,Ts,Bs,sa))
res.sort(key=lambda r:-r[0])
print(len(res))
for r in res[:15]:
  s=r[4]; print(round(r[0]*100,1),round(s['pop']),round(s['dev'],1),'SC',round(s['sc'],1),'b24-i24',round((s['b24']-s['i24'])*100,1),'|A',r[1],'|T',r[2],'|B',r[3])
