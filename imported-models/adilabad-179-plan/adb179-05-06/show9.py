exec(open('east5.py').read().split('R1=[];R2=[]')[0])
R=[]
for pl in P:
    e=ev(pl)
    if e: R.append((e['cost'],pl,e))
R.sort(key=lambda x:x[0])
for c,pl,e in R:
    print(round(c,2),{k:(round(e[k],3) if isinstance(e[k],float) else e[k]) for k in ['noroad','noweak','cross','dev','margin']}, 'KAG' if KAG in pl else '', 'MNC' if MNC in pl else '')
    for s,x,y in zip(pl,e['sc'],e['st']): print('   ',[L[i] for i in s], seatinfo(s)['pop'], round(x,1), round(y,1))
