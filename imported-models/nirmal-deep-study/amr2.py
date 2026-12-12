import openpyxl,pickle,json,collections,csv
wb=openpyxl.load_workbook('/tmp/w/up2/caste.xlsx',data_only=True,read_only=True)
rows=list(wb['Caste'].iter_rows(values_only=True))
i=[k for k,r in enumerate(rows) if r[0]=='Row Labels' and r[1]=='BC'][0]
K={'Nirmal_Rural':'Nirmal Rural','Narsapur_G':'Narsapur G'}
V={}
for r in rows[i+1:]:
    if not r[0] or r[0]=='Grand Total': break
    V[K.get(r[0],r[0])]=dict(BC=r[1],MUS=r[3],OC=r[4],SC=r[6],ST=r[7],OTH=r[2]+r[5],TOT=r[8])
ms={m['label']:m for m in csv.DictReader(open('/tmp/w/nd/mandal_stats.csv'))}
pop={k:int(v['pop']) for k,v in ms.items()}
ratio=sum(V[k]['TOT'] for k in V if k!='Narsapur G')/sum(pop[k] for k in V if k!='Narsapur G')
# corrected muslim % (census)
exec(open('/tmp/w/nd/amr.py').read().split("D=pickle")[0])
def voters(m):
    if m in V and m!='Narsapur G': return dict(V[m]),True
    tot=pop[m]*ratio
    if m=='Narsapur G':  # scale Nirmal-AC part up to whole mandal
        f=tot/V[m]['TOT']; return {k:v*f for k,v in V[m].items()},True
    sc=float(ms[m]['scp'])/100; st=float(ms[m]['stp'])/100; mu=mus[m]/pop[m]
    return dict(TOT=tot,SC=tot*sc,ST=tot*st,MUS=tot*mu,BC=None,OC=None,OTH=0),False
D=pickle.load(open('/tmp/w/out/nirmal_deep.pkl','rb'))
G={}
for p in D:
    s=[x for x in p['seats'] if 'Nirmal' in x['names']][0]
    k=tuple(sorted(s['names'])); g=G.setdefault(k,dict(s=s,plans=[],fix=[],three=[]))
    g['plans'].append(p['rank']); 
    if p['fixable']: g['fix'].append(p['rank'])
    if p['fixable'] and p['b_LS1']==3: g['three'].append(p['rank'])
out=[]
for k,g in G.items():
    s=g['s']; agg=collections.defaultdict(float); full=True
    for m in k:
        v,ok=voters(m); full&=ok
        for a,b in v.items():
            if b is None: agg[a]=None if True else 0
            elif agg.get(a,0) is not None: agg[a]=agg.get(a,0)+b
    T=agg['TOT']
    y23,y24=s['y23'],s['y24']
    m24=y24[2]-max(y24[0],y24[1]); m23=y23[2]-max(y23[0],y23[1]); mS1=s['LS1']; mS2=s['LS2']
    out.append(dict(k=list(k),pop=s['pop'],dev=s['dev'],T=T,full=full,
        sh={a:(agg[a]/T*100 if agg.get(a) is not None else None) for a in ('BC','OC','SC','ST','MUS')},
        y23=y23,y24=y24,m23=m23,m24=m24,mS1=mS1,mS2=mS2,plans=g['plans'],fix=g['fix'],three=g['three']))
out.sort(key=lambda o:-o['mS1'])
for o in out:
    print(o['k'],o['pop'],round(o['dev'],1),'voters %d'%o['T'],{a:(round(v,1) if v is not None else None) for a,v in o['sh'].items()},
      'm23 %.1f m24 %.1f S1 %.1f S2 %.1f'%(o['m23'],o['m24'],o['mS1'],o['mS2']),'swing24 %.1f swingS1 %.1f'%(o['m24']/2,o['mS1']/2),'plans',o['plans'],'fix',o['fix'],'3seat-fix',o['three'])
json.dump(out,open('/tmp/w/nd/amr.json','w'),default=float)
print('ratio',ratio, 'town voters mus%', V['Nirmal']['MUS']/V['Nirmal']['TOT'])
