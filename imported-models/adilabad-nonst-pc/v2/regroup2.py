import json
F=json.load(open('/mnt/project-files/telangana-full-delimitation-179/final.json')); A={a['no']:a for a in F['ACS']}
adj={int(k):v for k,v in json.load(open('/tmp/w/adj.json')).items()}
pc={a['no']:a['pcno'] for a in A.values()}
names={p['no']:p['name'] for p in F['PCO']}
NEW={23:[152,153,154,157,158,159,160],24:[151,155,156,169,170,171,172],25:[150,164,165,166,167,168],1:[8,9,10,12,13,14,15],2:[1,2,3,11,4,5,6],3:[7,34,35,36,37,148,29],6:[16,17,21,30,31,32,33],7:[38,39,40,41,42,149,43]}
newn={23:'Warangal–Hanumakonda',24:'Mahabubabad–Mulugu',25:'Bhadrachalam–Kothagudem',1:'Adilabad–Nirmal',2:'Asifabad–Mancherial',3:'Peddapalli–Ramagundam',6:'Armur–Jagtial',7:'Karimnagar–Vemulawada'}
for p,l in NEW.items():
    for a in l: pc[a]=p
for p in NEW: names[p]=newn[p]
def conn(l):
    s=set(l); seen={l[0]}; st=[l[0]]
    while st:
        x=st.pop()
        for y in adj[x]:
            if y in s and y not in seen: seen.add(y); st.append(y)
    return len(seen)==len(s)
P={}
for a in A.values(): P.setdefault(pc[a['no']],[]).append(a['no'])
rows=[]
for p,l in sorted(P.items()):
    pop=sum(A[a]['pop'] for a in l); sc=sum(A[a]['pop']*A[a]['sc'] for a in l)/pop; st=sum(A[a]['pop']*A[a]['st'] for a in l)/pop
    rows.append(dict(no=p,name=names[p],n=len(l),pop=pop,sc=sc,st=st,acs=sorted(l),conn=conn(l)))
rs=sorted(rows,key=lambda r:-r['st']); stp=[r['no'] for r in rs[:2]]
rs2=sorted([r for r in rows if r['no'] not in stp],key=lambda r:-r['sc']); scp=[r['no'] for r in rs2[:4]]
for r in rows: r['res']='ST' if r['no'] in stp else 'SC' if r['no'] in scp else 'GEN'
print('ST order:',[(r['name'],round(r['st'],2)) for r in rs[:5]])
print('SC order:',[(r['name'],round(r['sc'],2)) for r in rs2[:7]])
for r in rows: print(r['no'],r['name'],r['n'],int(r['pop']),round(r['sc'],2),round(r['st'],2),r['res'],r['conn'])
json.dump(dict(rows=rows,pc=pc),open('/tmp/w/new2.json','w'))
