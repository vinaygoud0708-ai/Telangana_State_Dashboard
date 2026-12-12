import geopandas as gpd, json, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Patch
g=gpd.read_file('/tmp/w/ac2008_ts.gpkg').sort_values('AC_NO')
nd=gpd.read_file('/tmp/w/nd33.gpkg')
EL=list(map(int,open('/tmp/w/el.txt').read().split())); g['el']=[EL[n-1] for n in g.AC_NO]
AV=sum(EL)/119; g['dev']=(g.el/AV-1)*100
M={int(k):v for k,v in json.load(open('/tmp/w/ac_nd.json')).items()}
g['split']=[sum(1 for d,f in M[n] if f>=10)>1 for n in g.AC_NO]
ed=g.dissolve('DIST_NAME').reset_index(); pc=g.dissolve('PC_NO').reset_index()
EN=['ADILABAD','NIZAMABAD','KARIMNAGAR','MEDAK','RANGAREDDI','HYDERABAD','MAHBUBNAGAR','NALGONDA','WARANGAL','KHAMMAM']
EC=dict(zip(EN,['#f4a6a6','#9fd8cb','#a9c1f5','#f7c99a','#c5e3a3','#e7a0c0','#d9d4c7','#9fe0b5','#cfa6ef','#f3e48e']))
ECN=dict(zip(EN,['Adilabad','Nizamabad','Karimnagar','Medak','Rangareddy','Hyderabad','Mahbubnagar','Nalgonda','Warangal','Khammam']))
pt={r.AC_NO:r.geometry.representative_point() for r in g.itertuples()}
def num(ax,fs=7,sel=None):
    for r in g.itertuples():
        if sel is not None and r.AC_NO not in sel: continue
        c='#1f4e79' if '(SC' in r.AC_NAME else '#2e7d32' if '(ST' in r.AC_NAME else '#111'
        ax.text(pt[r.AC_NO].x,pt[r.AC_NO].y,str(r.AC_NO),ha='center',va='center',fontsize=fs,fontweight='bold',color=c,zorder=6,bbox=dict(boxstyle='circle,pad=0.12',fc='white',ec=c,lw=.6,alpha=.9))
# S1 erstwhile districts
fig,ax=plt.subplots(figsize=(14,15))
g.plot(ax=ax,color=[EC[d] for d in g.DIST_NAME],edgecolor='#333',linewidth=0.5)
ed.boundary.plot(ax=ax,color='black',linewidth=2.6)
num(ax)
for r in ed.itertuples():
    p=r.geometry.representative_point(); n=g[g.DIST_NAME==r.DIST_NAME].AC_NO
    ax.text(p.x,p.y-9000 if r.DIST_NAME!='HYDERABAD' else p.y,'' if r.DIST_NAME=='HYDERABAD' else f"{ECN[r.DIST_NAME].upper()}\n{n.min()}–{n.max()} ({len(n)} seats)",ha='center',fontsize=12,fontweight='bold',color='#222',zorder=7,bbox=dict(fc='white',ec='none',alpha=.75))
ax.text(0.02,0.03,'HYDERABAD 57–71 (15 seats) = city centre',transform=ax.transAxes,fontsize=12,fontweight='bold',bbox=dict(fc='white',ec='k'))
ax.set_axis_off(); ax.set_title('ER-01 · 10 erstwhile districts and their 119 assembly seats (2008 Order)',fontsize=15,fontweight='bold')
plt.savefig('er_s1.jpg',dpi=130,bbox_inches='tight',pil_kwargs={'quality':85}); plt.close()
# S2 new 33 districts over ACs
fig,ax=plt.subplots(figsize=(14,15))
g.plot(ax=ax,color=['#ffb3b3' if s else '#eef2f7' for s in g.split],edgecolor='#555',linewidth=0.5)
nd.boundary.plot(ax=ax,color='#1565c0',linewidth=1.8)
ed.boundary.plot(ax=ax,color='black',linewidth=2.6)
num(ax)
for r in nd.itertuples():
    p=r.geometry.representative_point()
    if r.nd in ('Hyderabad','Medchal Malkajgiri'): continue
    ax.text(p.x,p.y+7000,r.nd.replace('Kumuram Bheem Asifabad','KB Asifabad').replace('Jayashankar Bhupalapally','Bhupalpally').replace('Bhadradri Kothagudem','Bhadradri').replace('Yadadri Bhuvanagiri','Yadadri').replace('Jogulamba Gadwal','Gadwal').replace('Medchal Malkajgiri','Medchal'),ha='center',fontsize=9,color='#0d47a1',fontweight='bold',style='italic',zorder=7)
ax.legend(handles=[Patch(fc='#ffb3b3',ec='#555',label=f'Seat now split between 2+ new districts ({int(g.split.sum())})'),Patch(fc='#eef2f7',ec='#555',label=f'Seat inside one new district ({int((~g.split).sum())})'),
 plt.Line2D([],[],color='black',lw=2.6,label='Erstwhile district (10)'),plt.Line2D([],[],color='#1565c0',lw=1.8,label='New district (33)')],loc='lower right',fontsize=11,framealpha=.95)
ax.set_axis_off(); ax.set_title('ER-02 · Present 119 seats on the 33 new districts: which seats cross new district lines',fontsize=15,fontweight='bold')
plt.savefig('er_s2.jpg',dpi=130,bbox_inches='tight',pil_kwargs={'quality':85}); plt.close()
# S3 electors deviation
import matplotlib.colors as mc
cm=mc.LinearSegmentedColormap.from_list('d',['#2166ac','#92c5de','#f7f7f7','#f4a582','#b2182b'])
fig,ax=plt.subplots(figsize=(14,15))
g.plot(ax=ax,column=g.dev.clip(-50,100),cmap=cm,norm=mc.TwoSlopeNorm(0,-50,100),edgecolor='#555',linewidth=0.5,legend=True,legend_kwds={'shrink':.5,'label':'% above / below state average electors per seat'})
ed.boundary.plot(ax=ax,color='black',linewidth=2.4); pc.boundary.plot(ax=ax,color='red',linewidth=1.4,linestyle='--')
num(ax)
ax.set_axis_off(); ax.set_title(f'ER-03 · Electors 2025 per present seat vs state average {AV:,.0f}',fontsize=15,fontweight='bold')
plt.savefig('er_s3.jpg',dpi=130,bbox_inches='tight',pil_kwargs={'quality':85}); plt.close()
# per erstwhile district
pal=['#fde2e4','#e2ece9','#dfe7fd','#fff1e6','#e9f5db','#fcd5ce','#f0efeb','#d0f4de','#e4c1f9','#fcf6bd','#cddafd','#ffe5d9','#c9e4de','#bee1e6','#fad2e1']
for i,d in enumerate(EN):
    s=g[g.DIST_NAME==d]; b=s.total_bounds; pad=5000 if d!='HYDERABAD' else 1500
    bb=(b[0]-pad,b[1]-pad,b[2]+pad,b[3]+pad)
    fig,ax=plt.subplots(figsize=(12,11))
    g[g.DIST_NAME!=d].plot(ax=ax,color='#f4f4f4',edgecolor='#bbb',linewidth=.4)
    s.plot(ax=ax,color=[pal[k%len(pal)] for k in range(len(s))],edgecolor='black',linewidth=1.0)
    nd.boundary.plot(ax=ax,color='#1565c0',linewidth=2.2,linestyle=(0,(5,3)))
    ed[ed.DIST_NAME==d].boundary.plot(ax=ax,color='black',linewidth=3)
    for r in nd.itertuples():
        p=r.geometry.representative_point()
        if bb[0]<p.x<bb[2] and bb[1]<p.y<bb[3]:
            ax.text(p.x,p.y+(5000 if d!='HYDERABAD' else 1200),r.nd.upper()+' (new dist.)',ha='center',fontsize=9.5,color='#0d47a1',fontweight='bold',style='italic',zorder=7,bbox=dict(fc='white',ec='none',alpha=.6))
    for r in s.itertuples():
        c='#1f4e79' if '(SC' in r.AC_NAME else '#2e7d32' if '(ST' in r.AC_NAME else '#111'
        res=' (SC)' if '(SC' in r.AC_NAME else ' (ST)' if '(ST' in r.AC_NAME else ''
        ax.text(pt[r.AC_NO].x,pt[r.AC_NO].y,f"{r.AC_NO} {r.AC_NAME.split(' (')[0]}{res}",ha='center',va='center',fontsize=10 if d!='HYDERABAD' else 8.5,fontweight='bold',color=c,zorder=8,bbox=dict(boxstyle='round,pad=0.15',fc='white',ec='#ff5252' if r.split else c,lw=2 if r.split else .8,alpha=.92))
    ax.set_xlim(bb[0],bb[2]); ax.set_ylim(bb[1],bb[3]); ax.set_axis_off()
    ax.legend(handles=[plt.Line2D([],[],color='black',lw=3,label=f'Erstwhile {ECN[d]} boundary'),plt.Line2D([],[],color='#1565c0',lw=2,ls='--',label='New (33) district boundary'),Patch(fc='white',ec='#ff5252',lw=2,label='Red box = seat split across new districts')],loc='lower left',fontsize=10,framealpha=.95)
    ax.set_title(f"ER-D{i+1:02d} · Erstwhile {ECN[d]}: seats {s.AC_NO.min()}–{s.AC_NO.max()} and today's new districts",fontsize=14,fontweight='bold')
    plt.savefig(f'er_d{i+1:02d}.jpg',dpi=115,bbox_inches='tight',pil_kwargs={'quality':82}); plt.close()
g.drop(columns='geometry').to_csv('/tmp/w/er_ac.csv',index=False)
