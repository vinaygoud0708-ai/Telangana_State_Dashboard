import geopandas as gpd, pandas as pd, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from rasterio.transform import from_origin
U='EPSG:32644'
m=gpd.read_file('data/units.gpkg'); rv=gpd.read_file('data/rivers.gpkg'); pa=gpd.read_file('data/pa.gpkg'); rd=gpd.read_file('data/mainroads.gpkg')
E=pd.read_json('out_edges.json')
m4=m.to_crs(4326); x0,y0,x1,y1=m4.total_bounds
dem=np.zeros((2400,3600),dtype=np.float32)
for i,la in enumerate(['N19','N18']):
    for j,lo in enumerate(['E077','E078','E079']):
        dem[i*1200:(i+1)*1200,j*1200:(j+1)*1200]=np.fromfile(f'dem/{la}{lo}.hgt','>i2').reshape(3601,3601)[:-1,:-1][::3,::3]
fig,ax=plt.subplots(figsize=(16,11),dpi=110)
ax.imshow(dem,extent=[77,80,18,20],cmap='terrain',vmin=80,vmax=700,alpha=.75)
m4.boundary.plot(ax=ax,color='k',lw=.4)
m4.dissolve('dist').boundary.plot(ax=ax,color='k',lw=1.8)
pa.to_crs(4326).plot(ax=ax,facecolor='none',edgecolor='darkgreen',hatch='//',lw=1)
rv.to_crs(4326).plot(ax=ax,color='blue',lw=1.3)
r4=rd.to_crs(4326)
r4[r4.subtype=='rail'].plot(ax=ax,color='k',lw=1.5,ls='--')
r4[(r4.subtype=='road')&r4.ref.fillna('').str.contains('NH')].plot(ax=ax,color='red',lw=1.6)
for r in m4.itertuples():
    p=r.geometry.representative_point(); ax.text(p.x,p.y,r.name,fontsize=7,ha='center')
ax.set_xlim(x0-.05,x1+.05); ax.set_ylim(y0-.05,y1+.05)
ax.set_title('Erstwhile Adilabad: terrain (SRTM), rivers (blue), Kawal/WLS (green hatch), NH (red), railway (dashed)')
plt.savefig('overview.jpg',bbox_inches='tight')
