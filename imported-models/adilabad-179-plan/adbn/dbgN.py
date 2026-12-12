exec(open('enumN.py').read().split("order=")[0].replace("side=sys.argv[1]","side='A'").replace("MINL=int(sys.argv[2]) if len(sys.argv)>2 else 1","MINL=1"))
order={u:i for i,u in enumerate(sorted(U,key=lambda i:(GEO[i].centroid.x)))}
root=min(U,key=lambda i:order[i]); print(L[root])
ss=subsets(root,set(U)); print(len(ss))
for S in ss[:5]: print([L[i] for i in S], sum(POP[i] for i in S))
for S in ss: print(sorted(L[i] for i in S), sum(POP[i] for i in S))
print({L[y] for y in N[root]})
