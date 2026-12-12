import re, json, difflib, geopandas as gpd
L=[l.strip() for l in open('/tmp/g/raw.txt') if l.strip()]
# collect blocks: runs of names followed by runs of pops of same length
pairs={}
i=0
def isnum(s): return re.fullmatch(r'\d{4,6}',s) is not None and int(s)>20000
while i<len(L):
    if not isnum(L[i]) and not re.fullmatch(r'\d+',L[i]):
        j=i
        while j<len(L) and not re.fullmatch(r'\d+',L[j]) and L[j] not in ('¬','«'): j+=1
        names=L[i:j]; k=j
        while k<len(L) and isnum(L[k]): k+=1
        pops=L[j:k]
        if len(pops)>0 and len(pops)==len(names):
            for n,p in zip(names,pops): pairs[n]=int(p)
        i=max(k,i+1)
    else: i+=1
print(len(pairs), sum(pairs.values()))
json.dump(pairs,open('/tmp/w/ward2001.json','w'),indent=0)
g=gpd.read_file('/tmp/geo/gh.json')
g['wname']=g.name.str.replace(r'^Ward \d+ ','',regex=True)
n=lambda s: re.sub(r'[^a-z]','',s.lower())
keys={n(k):k for k in pairs}
hit=0
for w in g.wname:
    m=difflib.get_close_matches(n(w),list(keys),n=1,cutoff=0.8)
    if m: hit+=1
print('osm wards matched',hit,len(g))
