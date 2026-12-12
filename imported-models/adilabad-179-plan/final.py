import os; IA,IB=int(os.environ["IA"]),int(os.environ["IB"])
import pickle, sys, json
exec("\n".join(l for l in open('pair.py').read().split("res=[]")[0].splitlines() if not l.startswith("print(")))
ia,ib=IA,IB
fa,fb=FA[ia],FB[ib]
print(check(fa,fb))
S=fa['S']+fb['S']
for k,x in enumerate(S):
    print(f'{k:2d} {x["pop"]:>7} {(x["pop"]/AVG-1)*100:+5.1f}% SC{x["sc"]:5.1f} ST{x["st"]:5.1f} 24 B{x["b24"]:.1f}/I{x["i24"]:.1f} 23 B{x["b23"]:.1f}/R{x["r23"]:.1f}/C{x["c23"]:.1f} |', ', '.join(LAB[n] for n in sorted(x['s'])))
for nm,g in (('PC-A',fa['S']),('PC-B',fb['S'])):
    p=sum(x['pop'] for x in g); print(nm,p,'ST',sum(x['st']*x['pop'] for x in g)/p,'SC',sum(x['sc']*x['pop'] for x in g)/p,'B24',sum(x['b24']*x['pop'] for x in g)/p,'I24',sum(x['i24']*x['pop'] for x in g)/p)
