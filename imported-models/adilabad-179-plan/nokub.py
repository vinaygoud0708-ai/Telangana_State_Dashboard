import pickle, sys, collections
exec("\n".join(l for l in open('pair.py').read().split("res=[]")[0].splitlines() if not l.startswith("print(")))
def m23(x): return x['b23']-max(x['r23'],x['c23'])
KU=IDX['Kubeer']; NT=IDX['Nirmal']; BH=IDX['Bhainsa']
fb=FB[5596]
amrs=collections.defaultdict(list)
for ia,fa in enumerate(FA):
    am=[x for x in fa['S'] if NR in x['s']][0]
    if KU in am['s']: continue
    if not check(fa,fb): continue
    amrs[am['s']].append(ia)
print('AMR seats without Kubeer:',len(amrs))
for s,ias in sorted(amrs.items(),key=lambda kv:-m23(seat(kv[0]) if False else [x for x in FA[kv[1][0]]['S'] if NR in x['s']][0])):
    am=[x for x in FA[ias[0]]['S'] if NR in x['s']][0]
    # best companion plan: cross<=1 preferred, then bjp23, pp
    best=sorted(ias,key=lambda i:(FA[i]['cross'],-FA[i]['bjp23'],-FA[i]['pp']))[0]; fa=FA[best]
    mu=[x for x in fa['S'] if MU in x['s']][0]; tw=[x for x in fa['S'] if NT in x['s']][0]
    print(f"AMR {am['pop']} {(am['pop']/AVG-1)*100:+.1f}% SC{am['sc']:.1f} ST{am['st']:.1f} 24 B{am['b24']:.0f}/I{am['i24']:.0f} m23 {m23(am):+.1f} pp{am['pp']:.2f} plans {len(ias)} best {best} cross {fa['cross']} bjp23 {fa['bjp23']}")
    print('   AMR:',', '.join(LAB[n] for n in sorted(am['s'])))
    print('   MUD:',', '.join(LAB[n] for n in sorted(mu['s'])),f"m23 {m23(mu):+.1f} SC{mu['sc']:.1f}")
    print('   TOWN:',', '.join(LAB[n] for n in sorted(tw['s'])),f"m23 {m23(tw):+.1f}")
