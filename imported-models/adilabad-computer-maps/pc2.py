import pickle, itertools, json
S=pickle.load(open('out/seats15.pkl','rb')); n=len(S)
NB={i:set(s['nb']) for i,s in enumerate(S)}
PCI=35003674/26
OUT={'Nizamabad':dict(pop=1571022/8,sc=217267/1571022,st=107035/1571022,seg=[('Balkonda',50.63,31.65),('Armur',53.92,35.44),('Nizamabad Rural',53.05,29.63),('Bodhan',42.52,50.59),('Nizamabad Urban',42.05,51.36),('Nizamabad Urban',42.05,51.36)]),
     'Jagtial':dict(pop=985417/5,sc=164596/985417,st=23351/985417,seg=[('Korutla',51.22,33.0),('Jagtial',42.49,43.55),('Dharmapuri',39.12,34.04),('Korutla',51.22,33.0),('Jagtial',42.49,43.55),('Dharmapuri',39.12,34.04)]),
     'Peddapalli':dict(pop=795332/4,sc=154855/795332,st=14945/795332,seg=[('Ramagundam',33.5,40.99),('Peddapalli',37.61,40.52),('Manthani',25.0,52.0),('Peddapalli',37.61,40.52),('Ramagundam',33.5,40.99),('Manthani',25.0,52.0)])}
def conn(g):
    g=set(g); st=[next(iter(g))]; seen={st[0]}
    while st:
        x=st.pop()
        for y in NB[x]&g:
            if y not in seen: seen.add(y); st.append(y)
    return seen==g
def pcstats(g,od=None):
    pop=sum(S[i]['pop'] for i in g); sc=sum(S[i]['pop']*S[i]['sc'] for i in g)/100; st=sum(S[i]['pop']*S[i]['st'] for i in g)/100
    b=sum(S[i]['pop']*S[i]['bjp'] for i in g); c=sum(S[i]['pop']*S[i]['inc'] for i in g); k=7-len(g); segs=[]
    if k:
        o=OUT[od]; segs=o['seg'][:k]
        for nm,bb,ii in segs: pop+=o['pop']; sc+=o['pop']*o['sc']; st+=o['pop']*o['st']; b+=o['pop']*bb; c+=o['pop']*ii
    return dict(seats=[S[i]['name'] for i in g],out=od,outseg=[x[0] for x in segs],pop=pop,sc=sc/pop*100,st=st/pop*100,bjp=b/pop,inc=c/pop,dev=(pop/PCI-1)*100)
plans=[]
idx=list(range(n))
# groups: list of connected sets; size7 internal; smaller must touch outside
def gen(rem,groups):
    if not rem: yield groups; return
    r=min(rem)
    for k in range(1,8):
        for comb in itertools.combinations(sorted(rem-{r}),k-1):
            g={r,*comb}
            if not conn(g): continue
            if k<7 and not S_out(g): continue
            if len(groups)>=3: continue
            yield from gen(rem-g,groups+[g])
def S_out(g): return set().union(*[set(S[i]['outside'])&set(OUT) for i in g])
res=[]
for groups in gen(set(idx),[]):
    opts=[[ (g,None) ] if len(g)==7 else [(g,o) for o in S_out(g)] for g in groups]
    for choice in itertools.product(*opts):
        outs=[o for g,o in choice if o]
        if len(outs)!=len(set(outs)): pass
        pcs=[pcstats(sorted(g),o) for g,o in choice]
        # district splits
        dsplit=0
        for d in ['Adilabad','Kumurambheem Asifabad','Mancherial','Nirmal']:
            dsplit+= len({gi for gi,(g,o) in enumerate(choice) for i in g if S[i]['dist']==d})-1
        res.append(dict(pcs=pcs,ng=len(groups),dsplit=dsplit,maxdev=max(abs(p['dev']) for p in pcs),bjp=sum(p['bjp']>p['inc'] for p in pcs)))
print(len(res))
import collections
print(collections.Counter((r['ng'],r['dsplit']) for r in res))
ok=[r for r in res if r['maxdev']<=10]
print('within10',len(ok), collections.Counter((r['ng'],r['dsplit']) for r in ok))
ok.sort(key=lambda r:(r['dsplit'],r['ng'],r['maxdev']))
pickle.dump(res,open('out/pcplans.pkl','wb'))
for r in ok[:25]:
    print(f"--- groups {r['ng']} dsplit {r['dsplit']} maxdev {r['maxdev']:.1f} BJPlead {r['bjp']}")
    for p in r['pcs']: print(f"   {p['pop']/1e5:5.2f}L {p['dev']:+5.1f}% SC{p['sc']:4.1f} ST{p['st']:4.1f} B{p['bjp']:.1f}/I{p['inc']:.1f} | {', '.join(p['seats'])} + {p['out']} {p['outseg']}")
