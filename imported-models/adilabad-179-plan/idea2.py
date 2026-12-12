import itertools
exec(open('idea.py').read().split("for wf in")[0])
import pickle
exec("\n".join(l for l in open('pair.py').read().split("res=[]")[0].splitlines() if not l.startswith("print(") and not l.startswith("exec(") and not l.startswith("sys.argv")).replace("FA,FB=pickle.load","FA,FB=pickle.load"))
fa=FA[4084]; fb=FB[5596]
keep=[x for x in fa['S'] if not any(DIST[n]=='Nirmal' and LAB[n] not in ('Dasturabad','Kaddampeddur','Khanapur','Pembi') for n in x['s'])]
print('kept A seats',len(keep))
for wf in (0.0,0.37,1.0):
    base=[('Dilawarpur',1),('Lokeshwaram',1),('Sarangapur',1),('Narsapur G',1),('Kuntala',1),('Nirmal Rural',wf),('Mudhole',1)]
    new=[seat(base),seat([('Nirmal',1),('Nirmal Rural',1-wf),('Soan',1),('Laxmanchanda',1),('Mamda',1)]),seat([('Basar',1),('Bhainsa',1),('Kubeer',1),('Tanoor',1)])]
    S=[dict(sc=x['sc'],st=x['st'],pop=x['pop'],name=n) for x,n in zip(new,['AMR','TOWN','BHAINSA'])]+[dict(sc=x['sc'],st=x['st'],pop=x['pop'],name=','.join(LAB[n] for n in x['s'])[:30]) for x in keep+fb['S']]
    print(wf,'pops ok',all(LO<=x['pop']<=HI for x in S),len(S))
    byst=sorted(range(14),key=lambda i:-S[i]['st'])
    for nst in (2,3):
        sts=byst[:nst]; scs=sorted([i for i in range(14) if i not in sts],key=lambda i:-S[i]['sc'])[:3]
        print('  ST',[S[i]['name'] for i in sts],'SC',[(S[i]['name'],round(S[i]['sc'],1)) for i in scs])
    p=sum(x['pop'] for x in S[:3]+S[3:7]); 
