# Independent recheck of D33-04 Nirmal seats from primary census file V1 (village level)
import openpyxl, collections, json, sys
V1=sys.argv[1]; MUSX=sys.argv[2]
ws=openpyxl.load_workbook(V1,read_only=True)['Sheet1']; it=ws.iter_rows(values_only=True); h=next(it)
R=[dict(zip(h,r)) for r in it if r[0] is not None and r[3]=='Nirmal']
mw=openpyxl.load_workbook(MUSX,read_only=True)['State Muslim Data']
MT={r[1]:(r[2],r[3]) for r in mw.iter_rows(values_only=True) if r[0]=='Nirmal'}
ALIAS={'Lokeswaram':'Lokeswaram','Kaddam (Peddur)':'Kaddam (Peddur)'}
KUB9={'Antharni','Bakot','Chondi','Khasra','Kupti','Malegaon','Pangra','Rajura','Sowna'}
MAM11={'Ananthpet','Bandal Khanapur','Dimmadurthy','Kamal Kote','Koratikal','Kotha Lingampalle (R.C)','Kotha Timbareni (R.C)','Naldurthi','Ponkal','Potharam','Venkatapur'}
SEAT={'Dilawarpur':'AMR','Sarangapur':'AMR','Narsapur G':'AMR','Kuntala':'AMR','Lokeswaram':'AMR','Kubeer':'AMR',
'Bhainsa':'BHA','Tanoor':'BHA','Mudhole':'BHA','Basar':'BHA',
'Nirmal U':'TWN','Nirmal Rural':'TWN','Soan':'TWN','Mamada':'TWN',
'Khanapur':'KHN','Kaddam Peddur':'KHN','Dasturabad':'KHN','Pembi':'KHN','Laxmanchanda':'KHN'}
def seat(r):
    m,v=r['new_mandal'],r['village_name_2011'].strip()
    if m=='Kubeer' and v in KUB9: return 'BHA'
    if m=='Mamada' and v in MAM11: return 'KHN'
    return SEAT[m]
found={v for r in R for v in [r['village_name_2011'].strip()] if (r['new_mandal']=='Kubeer' and v in KUB9) or (r['new_mandal']=='Mamada' and v in MAM11)}
assert found==KUB9|MAM11, (KUB9|MAM11)-found
# tahsil totals check vs Muslim file
tp=collections.Counter(); [tp.update({r['old_mandal']:r['TOT_P']}) for r in R]
for t,p in tp.items(): assert MT[t][0]==p,(t,p,MT[t])
rate={t:MT[t][1]/MT[t][0] for t in MT}
# Muslims are neither SC nor ST: share the tahsil Muslim count over its non-SC/ST population
NS=collections.Counter(); [NS.update({r['old_mandal']:(r['TOT_P'] or 0)-(r['P_SC'] or 0)-(r['P_ST'] or 0)}) for r in R]
mrate={t:MT[t][1]/NS[t] for t in MT}
# unit = (seat, new mandal part)
U=collections.OrderedDict()
for r in R:
    s=seat(r); m=r['new_mandal']
    part=m+(' (9 villages)' if s=='BHA' and m=='Kubeer' else ' (11 villages)' if s=='KHN' and m=='Mamada' else ' (rest)' if m in ('Kubeer','Mamada') else '')
    k=(s,part); u=U.setdefault(k,dict(pop=0,sc=0,st=0,mus=0.0,mus_exact=0.0,hh=0,vill=0,urb=0,lit=0,p6=0,tahsils=collections.Counter()))
    p=r['TOT_P'] or 0
    u['pop']+=p; u['sc']+=r['P_SC'] or 0; u['st']+=r['P_ST'] or 0; u['hh']+=r['No_HH'] or 0; u['vill']+=1; u['lit']+=r['P_LIT'] or 0; u['p6']+=r['P_06'] or 0
    if r['Urban/Rural']!='Rural': u['urb']+=p
    ns=p-(r['P_SC'] or 0)-(r['P_ST'] or 0); u['mus']+=ns*mrate[r['old_mandal']]; u['tahsils'][r['old_mandal']]+=p; u.setdefault('ns',collections.Counter())[r['old_mandal']]+=ns
# which tahsils are split between seats
ts=collections.defaultdict(set)
for (s,_),u in U.items():
    for t in u['tahsils']: ts[t].add(s)
split={t for t,v in ts.items() if len(v)>1}
out={}
for (s,part),u in U.items():
    u['mus_est_part']=sum(n*mrate[t] for t,n in u['ns'].items() if t in split)
    u['tahsils']=dict(u['tahsils']); u['ns']=dict(u['ns']); out.setdefault(s,{})[part]=u
json.dump(dict(out=out,split=sorted(split),rate=rate,mrate=mrate,NS=NS,MT=MT),open(sys.argv[3],'w'),ensure_ascii=False,indent=1)
TOT=sum(u['pop'] for d in out.values() for u in d.values()); AV=TOT/4
print('district',TOT,'avg',AV,'band',AV*.9,AV*1.1,'split tahsils',split)
for s,d in out.items():
    P=sum(u['pop'] for u in d.values()); S=sum(u['sc'] for u in d.values()); T=sum(u['st'] for u in d.values()); M=sum(u['mus'] for u in d.values()); E=sum(u['mus_est_part'] for u in d.values())
    print(f"\n{s}: pop {P:,} dev {(P/AV-1)*100:+.2f}% SC {S:,} {S/P*100:.2f}% ST {T:,} {T/P*100:.2f}% MUS {M:,.0f} {M/P*100:.2f}% (of which from split tahsils {E:,.0f}) rest {100-(S+T+M)/P*100:.2f}% HH {sum(u['hh'] for u in d.values()):,} villages {sum(u['vill'] for u in d.values())} urban {sum(u['urb'] for u in d.values()):,}")
    for part,u in d.items(): print(f"   {part:28s} {u['pop']:7,} SC {u['sc']:6,} {u['sc']/u['pop']*100:5.2f} ST {u['st']:6,} {u['st']/u['pop']*100:5.2f} MUS {u['mus']:8,.0f} {u['mus']/u['pop']*100:5.2f} {u['tahsils']}")
