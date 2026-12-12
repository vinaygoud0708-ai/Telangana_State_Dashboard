import json
F=json.load(open('/mnt/project-files/telangana-full-delimitation-179/final.json')); A={a['no']:a for a in F['ACS']}
base={}
for a in A.values(): base.setdefault(a['pcno'],[]).append(a['no'])
BN={p['no']:p['name'] for p in F['PCO']}
NORTH={'N-A':{},'N-B':{1:[8,9,10,12,13,14,15],2:[1,2,3,11,4,5,6],3:[7,34,35,36,37,148,29],6:[16,17,21,30,31,32,33],7:[38,39,40,41,42,149,43]}}
NN={'N-A':{1:'Adilabad–Asifabad',2:'Mancherial–Peddapalli',3:'Nirmal–Armur',6:'Jagtial',7:'Karimnagar–Bhupalpally'},'N-B':{1:'Adilabad–Nirmal',2:'Asifabad–Mancherial',3:'Peddapalli',6:'Armur–Jagtial',7:'Karimnagar'}}
EAST={'E-A':{},'E-B':{23:[152,153,154,157,158,159,160],24:[151,155,156,169,170,171,172],25:[150,164,165,166,167,168]},'E-C':{23:[152,153,156,157,158,159,160],24:[151,154,155,169,170,171,172],25:[150,164,165,166,167,168]}}
EN={'E-A':{23:'Hanumakonda–Mulugu',24:'Mahabubabad–Warangal',25:'Bhadrachalam'},'E-B':{23:'Warangal–Hanumakonda',24:'Mahabubabad–Mulugu',25:'Bhadrachalam'},'E-C':{23:'Warangal–Hanumakonda',24:'Mahabubabad–Mulugu',25:'Bhadrachalam'}}
def st(g):
    p=sum(A[a]['pop'] for a in g); return p,sum(A[a]['pop']*A[a]['sc'] for a in g)/p,sum(A[a]['pop']*A[a]['st'] for a in g)/p
out={}
for nk,nv in NORTH.items():
  for ek,ev in EAST.items():
    P=dict(base); P.update(nv); P.update(ev)
    names=dict(BN); names.update(NN[nk]); names.update(EN[ek])
    rows=[dict(no=k,name=names[k],sc=st(v)[1],st=st(v)[2]) for k,v in P.items()]
    s1=sorted(rows,key=lambda r:-r['st']); stp=s1[:2]
    s2=sorted([r for r in rows if r not in stp],key=lambda r:-r['sc']); scp=s2[:4]
    out[nk+'/'+ek]=dict(ST=[(r['name'],round(r['st'],1)) for r in stp],ST3=(s1[2]['name'],round(s1[2]['st'],1)),SC=[(r['name'],round(r['sc'],2)) for r in scp],SC5=[(r['name'],round(r['sc'],2)) for r in s2[4:6]],
      stm=round(s1[1]['st']-s1[2]['st'],2),scm=round(s2[3]['sc']-s2[4]['sc'],2))
    print(nk,ek,out[nk+'/'+ek])
json.dump(out,open('combos.json','w'),ensure_ascii=False)
