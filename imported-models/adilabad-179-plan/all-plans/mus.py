import openpyxl, geopandas as gpd, json, collections
wb=openpyxl.load_workbook('/tmp/x/ec2f0d4e-f275-40ee-9a2c-b71ee65e2cac.xlsx',read_only=True)
ws=wb['Compleate Dist']; it=ws.iter_rows(values_only=True); h=next(it); print(h)
agg=collections.defaultdict(lambda:collections.Counter()); told=collections.Counter()
for r in it:
    if r[9] is None or r[6] is None: continue
    k=f"{r[3]}|{r[6]}"; agg[k][r[2]]+=r[9]; told[r[2]]+=r[9]
mw=openpyxl.load_workbook('/tmp/x/23177972-8a53-4d95-810c-e58fa97cd9f8.xlsx',read_only=True)['State Muslim Data']
MU={}
for r in mw.iter_rows(values_only=True):
    if r[0] in ('Adilabad','Komaram Bheem','Mancherial','Nirmal'): MU[r[1]]=(r[2],r[3])
print(sorted(told)); print(sorted(MU))
json.dump({'agg':{k:dict(v) for k,v in agg.items()},'told':told},open('vill_old.json','w'))
