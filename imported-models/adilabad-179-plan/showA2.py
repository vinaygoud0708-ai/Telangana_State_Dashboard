import pickle, sys
exec("\n".join(l for l in open('pair.py').read().split("res=[]")[0].splitlines() if not l.startswith("print(")))
def m23(x): return x['b23']-max(x['r23'],x['c23'])
BH=IDX['Bhainsa']; NT=IDX['Nirmal']
seen={}
for ia,fa in enumerate(FA):
    am=[x for x in fa['S'] if NR in x['s']][0]; mu=[x for x in fa['S'] if MU in x['s']][0]; tw=[x for x in fa['S'] if NT in x['s']][0]
    if BH in am['s'] or BH not in mu['s'] or MU in tw['s']: continue
    if abs(am['pop']/AVG-1)>0.09: continue
    key=(am['s'],mu['s'],tw['s'])
    if key in seen: continue
    seen[key]=(round(m23(am),1),round(am['b24']-am['i24'],1),round(m23(mu),1),round(m23(tw),1),round(am['pp'],2),round(mu['pp'],2),round(tw['pp'],2),am['pop'],mu['pop'],tw['pop'],ia)
L=sorted(seen.items(),key=lambda kv:-(kv[1][4]+kv[1][5]+kv[1][6]))
print(len(L))
for (a,m,t),v in L[:25]:
    print(v,'\n   AMR:',', '.join(LAB[n] for n in sorted(a)),'\n   MUD:',', '.join(LAB[n] for n in sorted(m)),'\n   TOWN:',', '.join(LAB[n] for n in sorted(t)))
