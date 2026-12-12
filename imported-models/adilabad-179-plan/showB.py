import pickle, sys
sys.argv=['x','1']
exec(open('pair.py').read().split("res=[]")[0].split("print('A bjp23'")[0])
exec("\n".join(l for l in open('pair.py').read().split("res=[]")[0].splitlines() if not l.startswith("print(")))
pairs=pickle.load(open('pairs.pkl','rb'))
Bs=sorted(set(b for a,b in pairs))
a0=pairs[0][0]
for ib in Bs:
    fb=FB[ib]; r=check(FA[a0],fb)
    print(f'=== B{ib} bjp24 {fb["bjp24"]} bjp23 {fb["bjp23"]} pp {fb["pp"]:.2f} cross {fb["cross"]} core {fb["core"]:.2f} dev {fb["dev"]*100:.1f}', r)
    for k,x in enumerate(fb['S']):
        print(f'  {7+k:2d} {x["pop"]:>7} {(x["pop"]/AVG-1)*100:+5.1f}% SC{x["sc"]:5.1f} ST{x["st"]:5.1f} 24 B{x["b24"]:.0f}/I{x["i24"]:.0f} 23 B{x["b23"]:.0f}/R{x["r23"]:.0f}/C{x["c23"]:.0f} pp{x["pp"]:.2f} |', ', '.join(LAB[n] for n in sorted(x['s'])))
