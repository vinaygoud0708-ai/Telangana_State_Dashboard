import openpyxl, collections, csv
wb=openpyxl.load_workbook('/mnt/project-files/nirmal-census-review/Nirmal_District_2011_census_roundup_V2_corrected.xlsx',read_only=True)
ws=wb['Compleate Dist']
agg=collections.defaultdict(lambda:[0,0,0,0]); acold=collections.defaultdict(collections.Counter)
for i,r in enumerate(ws.iter_rows(values_only=True)):
    if i==0 or not isinstance(r[9],(int,float)):
        if i>0 and r[9] is not None: print("skip",r[:10])
        continue
    k=(r[3],str(r[6]).strip())
    a=agg[k]; a[0]+=r[9] or 0; a[1]+=r[10] if isinstance(r[10],(int,float)) else 0; a[2]+=r[13] if isinstance(r[13],(int,float)) else 0; a[3]+=1
    acold[k][r[1]]+=r[9] or 0
with open('/tmp/d/newmandal.csv','w') as f:
    w=csv.writer(f); w.writerow(['dist','mandal','pop','sc','st','n','oldAC'])
    for k,v in sorted(agg.items(), key=lambda x:(str(x[0][0]),x[0][1])): w.writerow([*k,*v,dict(acold[k])])
tot=collections.Counter()
for k,v in agg.items(): tot[k[0]]+=v[0]
print(tot, len(agg))
