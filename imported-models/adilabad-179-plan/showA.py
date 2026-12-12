import pickle, sys
exec("\n".join(l for l in open('pair.py').read().split("res=[]")[0].splitlines() if not l.startswith("print(")))
def m23(x): return x['b23']-max(x['r23'],x['c23'])
rows=[]
for ia,fa in enumerate(FA):
    am=[x for x in fa['S'] if NR in x['s']][0]; mu=[x for x in fa['S'] if MU in x['s']][0]
    if fa['cross']>1: continue
    rows.append((fa['bjp23'],round(m23(am),1),round(m23(mu),1),fa['pp'],fa['core'],ia))
rows.sort(key=lambda r:(-r[0],-(r[3]+r[4]),))
print(len(rows))
for r in rows[:12]:
    fa=FA[r[5]]; print('== A',r[5],'bjp23',r[0],'amr',r[1],'mud',r[2],f"pp {fa['pp']:.2f} core {fa['core']:.2f} cross {fa['cross']}")
    for x in sorted(fa['S'],key=lambda x:min(x['s'])):
        print(f'   {x["pop"]:>7} {(x["pop"]/AVG-1)*100:+5.1f}% SC{x["sc"]:5.1f} ST{x["st"]:5.1f} 24 B{x["b24"]:.0f}/I{x["i24"]:.0f} 23 B{x["b23"]:.0f}/R{x["r23"]:.0f}/C{x["c23"]:.0f} pp{x["pp"]:.2f} |', ', '.join(LAB[n] for n in sorted(x['s'])))
