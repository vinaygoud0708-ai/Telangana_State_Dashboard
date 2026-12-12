import pyarrow.dataset as ds, pyarrow.fs as pfs, pyarrow.compute as pc, pyarrow.parquet as pq, sys, os
p=os.environ['HTTPS_PROXY'].replace('http://','')
fs=pfs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options='http://'+p)
R='overturemaps-us-west-2/release/2026-11-18.0'
k=sys.argv[1]; path={'roads':'theme=transportation/type=segment','water':'theme=base/type=water','landuse':'theme=base/type=land_use','land':'theme=base/type=land'}[k]
d=ds.dataset(f'{R}/{path}/', filesystem=fs, format='parquet')
f=(pc.field('bbox','xmin')>77.7)&(pc.field('bbox','xmax')<80.05)&(pc.field('bbox','ymin')>18.6)&(pc.field('bbox','ymax')<20.0)
if k=='roads': f=f&((pc.field('subtype')=='rail')|pc.field('class').isin(['motorway','trunk','primary','secondary','tertiary']))
cols=[c for c in ['id','subtype','class','names','routes','geometry','bbox','road_flags','rail_flags'] if c in d.schema.names]
t=d.to_table(filter=f, columns=cols)
pq.write_table(t,f'data/ov_{k}.parquet'); print(k,t.num_rows)
