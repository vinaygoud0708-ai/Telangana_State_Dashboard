import geopandas as gpd, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, numpy as np
from matplotlib.patches import FancyArrowPatch
U=gpd.read_file('/mnt/project-files/telangana-179-erstwhile/units.gpkg')
ts=U.dissolve().geometry.iloc[0].buffer(0)
g=gpd.read_file('/tmp/w/ac2008.gpkg'); g=g[g.AC_NO>0].to_crs(U.crs)
g['geometry']=g.geometry.buffer(0).intersection(ts)
g=g[~g.geometry.is_empty]
g.to_file('/tmp/w/ac2008_ts.gpkg')
pc=g.dissolve('PC_NO',aggfunc='first').reset_index(); di=g.dissolve('DIST_NAME').reset_index()
DC={'ADILABAD':'#fde2e4','NIZAMABAD':'#e2ece9','KARIMNAGAR':'#dfe7fd','MEDAK':'#fff1e6','RANGAREDDI':'#e9f5db','HYDERABAD':'#fcd5ce','MAHBUBNAGAR':'#f0efeb','NALGONDA':'#d0f4de','WARANGAL':'#e4c1f9','KHAMMAM':'#fcf6bd'}
DT={'ADILABAD':'Adilabad 1-10','NIZAMABAD':'Nizamabad 11-19','KARIMNAGAR':'Karimnagar 20-32','MEDAK':'Medak 33-42','RANGAREDDI':'Rangareddy 43-56','HYDERABAD':'Hyderabad 57-71','MAHBUBNAGAR':'Mahbubnagar 72-85','NALGONDA':'Nalgonda 86-97','WARANGAL':'Warangal 98-109','KHAMMAM':'Khammam 110-119'}
pt={r.AC_NO:r.geometry.representative_point() for r in g.itertuples()}
def arrows(ax,nums,col,lw=1.6,ms=14):
    for a,b in zip(nums[:-1],nums[1:]):
        p,q=pt[a],pt[b]
        ax.add_patch(FancyArrowPatch((p.x,p.y),(q.x,q.y),arrowstyle='-|>',mutation_scale=ms,color=col,lw=lw,shrinkA=9,shrinkB=9,alpha=.85,zorder=5))
def base(ax,bbox=None,fs=8,names=False):
    g.plot(ax=ax,color=[DC[d] for d in g.DIST_NAME],edgecolor='black',linewidth=0.6)
    di.boundary.plot(ax=ax,color='#666',linewidth=1.2,linestyle='--')
    pc.boundary.plot(ax=ax,color='red',linewidth=2.2)
    for r in g.itertuples():
        p=pt[r.AC_NO]
        if bbox and not(bbox[0]<p.x<bbox[2] and bbox[1]<p.y<bbox[3]): continue
        res=' (SC)' if '(SC' in r.AC_NAME else ' (ST)' if '(ST' in r.AC_NAME else ''
        nm=r.AC_NAME.split(' (')[0]
        t=f"{r.AC_NO}\n{nm}{res}" if names else str(r.AC_NO)
        c='#1f4e79' if res==' (SC)' else '#2e7d32' if res==' (ST)' else '#111'
        ax.text(p.x,p.y,t,ha='center',va='center',fontsize=fs,fontweight='bold',color=c,zorder=6,bbox=dict(boxstyle='circle,pad=0.15' if not names else 'round,pad=0.15',fc='white',ec=c,alpha=.9))
    if bbox: ax.set_xlim(bbox[0],bbox[2]); ax.set_ylim(bbox[1],bbox[3])
    ax.set_axis_off()
# 1 state AC map with path
fig,ax=plt.subplots(figsize=(15,16)); base(ax,fs=8)
for d in DC:
    nums=sorted(g[g.DIST_NAME==d].AC_NO); arrows(ax,nums,'#c0392b')
ends=[(10,11),(19,20),(32,33),(42,43),(56,57),(71,72),(85,86),(97,98),(109,110)]
for a,b in ends:
    p,q=pt[a],pt[b]; ax.add_patch(FancyArrowPatch((p.x,p.y),(q.x,q.y),arrowstyle='-|>',mutation_scale=12,color='#777',lw=1.2,ls='--',shrinkA=9,shrinkB=9,zorder=4))
from matplotlib.patches import Patch
ax.legend(handles=[Patch(fc=DC[d],ec='k',label=DT[d]) for d in DC]+[plt.Line2D([],[],color='#c0392b',lw=2,label='AC number order inside a district'),plt.Line2D([],[],color='#777',lw=1.2,ls='--',label='Jump to next district'),plt.Line2D([],[],color='red',lw=2.2,label='Lok Sabha boundary')],loc='lower right',fontsize=10.5,framealpha=.95)
ax.set_title('CUR-01 · Present Telangana: 119 assembly seats (2008 Order) · numbering path 1 → 119',fontsize=15,fontweight='bold')
plt.savefig('cur_ac.jpg',dpi=140,bbox_inches='tight',pil_kwargs={'quality':85}); plt.close()
# 2 PC map with path
PCN={r.PC_NO:r.PC_NAME for r in pc.itertuples()}
pcol=['#fde2e4','#dfe7fd','#e2ece9','#fff1e6','#e9f5db','#fcd5ce','#f0efeb','#d0f4de','#e4c1f9','#fcf6bd','#cddafd','#ffe5d9','#c9e4de','#f8edeb','#bee1e6','#fad2e1','#e8e8e4']
fig,ax=plt.subplots(figsize=(14,15))
pc.plot(ax=ax,color=[pcol[i-1] for i in pc.PC_NO],edgecolor='red',linewidth=2)
g.boundary.plot(ax=ax,color='#555',linewidth=0.4)
pp={r.PC_NO:r.geometry.representative_point() for r in pc.itertuples()}
pp[8]=pc[pc.PC_NO==8].geometry.iloc[0].centroid
for a in range(1,17):
    p,q=pp[a],pp[a+1]; ax.add_patch(FancyArrowPatch((p.x,p.y),(q.x,q.y),arrowstyle='-|>',mutation_scale=20,color='#c0392b',lw=2.4,shrinkA=16,shrinkB=16,alpha=.85,zorder=5))
for n,p in pp.items():
    nm=PCN[n]; c='#1f4e79' if '(SC' in nm else '#2e7d32' if '(ST' in nm else '#111'
    lab=f"{n}\n{nm.title()}"
    if n in (7,8,9): ax.text(p.x+[0,0,0,0,0,0,0,-4000,4000,0][n],p.y+[0,0,0,0,0,0,0,6000,0,-6000][n],str(n),ha='center',va='center',fontsize=8,fontweight='bold',zorder=7,bbox=dict(boxstyle='circle,pad=0.1',fc='white',ec='k'))
    else: ax.text(p.x,p.y,lab,ha='center',va='center',fontsize=11,fontweight='bold',color=c,zorder=6,bbox=dict(boxstyle='round,pad=0.2',fc='white',ec=c,alpha=.9))
ax.text(0.02,0.97,"Hyderabad city:\n7 Malkajgiri\n8 Secunderabad\n9 Hyderabad",transform=ax.transAxes,fontsize=12,fontweight='bold',va='top',bbox=dict(fc='white',ec='k'))
ax.set_axis_off(); ax.set_title('CUR-02 · Present 17 Lok Sabha seats · numbering path 1 → 17',fontsize=15,fontweight='bold')
plt.savefig('cur_pc.jpg',dpi=140,bbox_inches='tight',pil_kwargs={'quality':85}); plt.close()
# 3 district zooms
for i,d in enumerate(DC):
    s=g[g.DIST_NAME==d]; b=s.total_bounds; pad=6000 if d!='HYDERABAD' else 1500
    fig,ax=plt.subplots(figsize=(12,11.5)); base(ax,(b[0]-pad,b[1]-pad,b[2]+pad,b[3]+pad),fs=10 if d!='HYDERABAD' else 8.5,names=True)
    arrows(ax,sorted(s.AC_NO),'#c0392b',lw=2.4,ms=22)
    ax.set_title(f"CUR-D{i+1:02d} · {DT[d]} · present assembly seats and numbering path",fontsize=14,fontweight='bold')
    plt.savefig(f'cur_d{i+1:02d}.jpg',dpi=120,bbox_inches='tight',pil_kwargs={'quality':82}); plt.close()
