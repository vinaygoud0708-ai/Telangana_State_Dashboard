import json, geopandas as gpd, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Patch
U=gpd.read_file('/mnt/project-files/telangana-179-erstwhile/units.gpkg')
F=json.load(open('final.json')); A=F['ACS']; PO={p['no']:p for p in F['PCO']}
lab={}
for a in A:
    for u in a['units']: lab[u]=(a['no'],a['pcno'],a['res'])
U['ac']=[lab[i][0] for i in range(len(U))]; U['pc']=[lab[i][1] for i in range(len(U))]
ac=U.dissolve('ac').reset_index(); pc=U.dissolve('pc').reset_index(); di=U.dissolve('nd').reset_index()
cols=['#8dd3c7','#ffffb3','#bebada','#fb8072','#80b1d3','#fdb462','#b3de69','#fccde5','#d9d9d9','#bc80bd','#ccebc5','#ffed6f','#a6cee3','#fdbf6f','#cab2d6','#b2df8a','#fb9a99','#e5d8bd','#c7e9c0','#9ecae1','#fdd0a2','#dadaeb','#f4cae4','#e6f5c9','#fff2ae','#cbd5e8']
R={a['no']:a['res'] for a in A}
def draw(ax,bbox=None,fs=6.5,pcfs=13):
    ac.plot(ax=ax,color=[cols[(r.pc-1)%26] for r in ac.itertuples()],edgecolor='white',linewidth=0.7)
    ac[ac.ac.map(R)=='SC'].plot(ax=ax,facecolor='none',edgecolor='#1f4e79',hatch='....',linewidth=0)
    ac[ac.ac.map(R)=='ST'].plot(ax=ax,facecolor='none',edgecolor='#2e7d32',hatch='////',linewidth=0)
    di.boundary.plot(ax=ax,color='#666',linewidth=0.7,linestyle='--')
    pc.boundary.plot(ax=ax,color='black',linewidth=1.8)
    for r in ac.itertuples():
        p=r.geometry.representative_point()
        if bbox and not (bbox[0]<p.x<bbox[2] and bbox[1]<p.y<bbox[3]): continue
        c={'SC':'#1f4e79','ST':'#2e7d32'}.get(R[r.ac],'#222')
        ax.text(p.x,p.y,str(r.ac),ha='center',va='center',fontsize=fs,color=c,fontweight='bold')
    for r in pc.itertuples():
        p=r.geometry.representative_point()
        if bbox and not (bbox[0]<p.x<bbox[2] and bbox[1]<p.y<bbox[3]): continue
        res=PO[r.pc]['res']
        ax.text(p.x,p.y+(4000 if not bbox else 800),f"PC {r.pc}",ha='center',va='center',fontsize=pcfs,fontweight='bold',color='white',
                bbox=dict(boxstyle='round,pad=0.2',fc={'SC':'#1f4e79','ST':'#2e7d32'}.get(res,'#7a2e0e'),ec='white',alpha=.85))
    if bbox: ax.set_xlim(bbox[0],bbox[2]); ax.set_ylim(bbox[1],bbox[3])
    ax.set_axis_off()
leg=[Patch(facecolor='white',edgecolor='#1f4e79',hatch='....',label='SC seat (blue number)'),Patch(facecolor='white',edgecolor='#2e7d32',hatch='////',label='ST seat (green number)'),
     plt.Line2D([],[],color='black',lw=2,label='Lok Sabha (PC) boundary'),plt.Line2D([],[],color='#666',lw=1,ls='--',label='District boundary'),plt.Line2D([],[],color='white',lw=0,label='Thin white = assembly (AC) boundary')]
fig,ax=plt.subplots(figsize=(16,17)); draw(ax)
ax.legend(handles=leg,loc='upper left',fontsize=11,framealpha=.95)
ax.set_title('TSFD179-01 · Telangana 179 assembly / 26 Lok Sabha · numbered in 2011 Census district order',fontsize=15)
plt.savefig('fd_state.png',dpi=130,bbox_inches='tight'); plt.close()
h=U[U.nd.isin(['Hyderabad'])].total_bounds; pad=14000
bb=(h[0]-pad,h[1]-pad,h[2]+pad,h[3]+pad)
fig,ax=plt.subplots(figsize=(14,12)); draw(ax,bb,fs=10,pcfs=13); ax.legend(handles=leg,loc='lower left',fontsize=10)
ax.set_title('TSFD179-01 · Hyderabad area (zoom)',fontsize=14)
plt.savefig('fd_hyd.png',dpi=120,bbox_inches='tight'); print('ok')
