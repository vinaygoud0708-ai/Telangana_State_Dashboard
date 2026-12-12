import json, geopandas as gpd, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Patch
U=gpd.read_file('/mnt/project-files/telangana-179-erstwhile/units.gpkg')
F=json.load(open('/mnt/project-files/telangana-full-delimitation-179/final.json')); A={a['no']:a for a in F['ACS']}
N=json.load(open('new2.json')); pc={int(k):v for k,v in N['pc'].items()}; R={r['no']:r for r in N['rows']}
lab={u:a['no'] for a in A.values() for u in a['units']}
U['ac']=[lab[i] for i in range(len(U))]; U['pc']=U.ac.map(pc)
ac=U.dissolve('ac').reset_index(); pcg=U.dissolve('pc').reset_index(); di=U.dissolve('nd').reset_index()
FOC=[1,2,3,6,7]; PNAME={1:'ADILABAD–NIRMAL\n(GENERAL)',2:'ASIFABAD–MANCHERIAL\n(GENERAL)',3:'PEDDAPALLI\n(SC)',6:'ARMUR–JAGTIAL\n(GENERAL)',7:'KARIMNAGAR\n(GENERAL)'}
PCOL={1:'#c0392b',2:'#7a2e0e',3:'#1f4e79',6:'#7a4e0e',7:'#555'}
pal=['#fde2e4','#fad2e1','#e2ece9','#bee1e6','#dfe7fd','#cddafd','#fff1e6','#f0efeb','#e9f5db','#d8e2dc','#ffe5d9','#ece4db','#e8e8e4','#fcd5ce','#f8edeb','#d0f4de','#fcf6bd','#e4c1f9','#a9def9','#ff99c8','#c9e4de','#c6def1','#dbcdf0','#f2c6de','#f7d9c4','#faedcb','#c9e4de','#e2cfc4','#f7d6e0','#b9fbc0','#98f5e1','#8eecf5','#90dbf4','#a3c4f3','#cfbaf0']
def region(FOC,PNAME,PCOL,POS,title,out,fs=5.6):
    foc_acs=[a for p in FOC for a in R[p]['acs']]
    col={a:pal[i%len(pal)] for i,a in enumerate(foc_acs)}
    sub=ac[ac.ac.isin(foc_acs)]
    fig,ax=plt.subplots(figsize=(16.5,15))
    xb=sub.total_bounds; pad=8000
    ac[~ac.ac.isin(foc_acs)].plot(ax=ax,color='#f2f2f2',edgecolor='#bbb',linewidth=0.4)
    sub.plot(ax=ax,color=[col[a] for a in sub.ac],edgecolor='none')
    Um=U[U.ac.isin(foc_acs)]
    Um.boundary.plot(ax=ax,color='#3a6fd8',linewidth=0.35)
    sub.boundary.plot(ax=ax,color='black',linewidth=1.0)
    di.boundary.plot(ax=ax,color='#888',linewidth=0.8,linestyle=(0,(4,3)))
    pcg[pcg.pc.isin(FOC)].boundary.plot(ax=ax,color='red',linewidth=2.6)
    for r in Um.itertuples():
        p=r.geometry.representative_point()
        nm=r.en.replace(' Mahadevpur','').replace('Mutharam (Manthani)','Mutharam')
        ax.text(p.x,p.y,nm,ha='center',va='center',fontsize=5.6,color='#123')
    for r in sub.itertuples():
        p=r.geometry.representative_point(); a=A[r.ac]
        ax.text(p.x,p.y-2600,f"{a['name']}\nST {a['st']:.1f}%",ha='center',va='center',fontsize=7.2,fontweight='bold',color='#222',
                bbox=dict(boxstyle='round,pad=0.15',fc='white',ec='none',alpha=.65))
    for p in FOC:
        g=pcg[pcg.pc==p].geometry.iloc[0]; c=g.representative_point()
        fx,fy=POS[p]
        tx=xb[0]-pad+fx*(xb[2]-xb[0]+2*pad); ty=xb[1]-pad+fy*(xb[3]-xb[1]+2*pad)
        ax.annotate(f"{PNAME[p]}\nST {R[p]['st']:.1f}% · SC {R[p]['sc']:.1f}%",xy=(c.x,c.y),xytext=(tx,ty),ha='center',va='center',fontsize=11.5,fontweight='bold',color='white',
                bbox=dict(boxstyle='round,pad=0.3',fc=PCOL[p],ec='white',alpha=.93),arrowprops=dict(arrowstyle='->',color=PCOL[p],lw=2))
    ax.set_xlim(xb[0]-pad,xb[2]+pad); ax.set_ylim(xb[1]-pad,xb[3]+pad); ax.set_axis_off()
    leg=[plt.Line2D([],[],color='red',lw=2.6,label='Lok Sabha (PC) boundary'),plt.Line2D([],[],color='black',lw=1,label='Assembly (AC) boundary'),
         plt.Line2D([],[],color='#3a6fd8',lw=0.8,label='Mandal boundary'),plt.Line2D([],[],color='#888',lw=0.8,ls='--',label='District boundary')]
    ax.legend(handles=leg,loc='lower left',fontsize=10,framealpha=.95)
    ax.set_title(title,fontsize=14,fontweight='bold')
    plt.savefig(out,dpi=150,bbox_inches='tight',pil_kwargs={'quality':85}); plt.close()
region(FOC,PNAME,PCOL,{1:(0.13,0.93),2:(0.62,0.97),3:(0.88,0.12),6:(0.12,0.24),7:(0.52,0.03)},'ADBNST-02 · North Telangana Lok Sabha grouping (179 AC / 26 PC, Census 2011) · Adilabad & Asifabad PCs = General','map2_north.jpg')
region([23,24,25,26],{23:'WARANGAL–HANUMAKONDA\n(SC)',24:'MAHABUBABAD–MULUGU\n(ST)',25:'BHADRACHALAM–KOTHAGUDEM\n(ST)',26:'KHAMMAM\n(SC, unchanged)'},{23:'#1f4e79',24:'#2e7d32',25:'#2e7d32',26:'#1f4e79'},{23:(0.15,0.95),24:(0.12,0.2),25:(0.85,0.95),26:(0.8,0.06)},'ADBNST-02 · East Telangana: two ST Lok Sabha seats (Census 2011)','map2_east.jpg')
# statewide reservation map
fig,ax=plt.subplots(figsize=(11,11.5))
cc={'ST':'#7bc67e','SC':'#8fb8e0','GEN':'#f3ead8'}
pcg['res']=pcg.pc.map(lambda p:R[p]['res'])
pcg.plot(ax=ax,color=[cc[x] for x in pcg.res],edgecolor='red',linewidth=1.2)
di.boundary.plot(ax=ax,color='#999',linewidth=0.4,linestyle='--')
for r in pcg.itertuples():
    if r.pc in (10,11,12,13,14): continue
    p=r.geometry.representative_point(); x=R[r.pc]
    ax.text(p.x,p.y,f"{r.pc}\nST {x['st']:.1f}",ha='center',va='center',fontsize=7.5,fontweight='bold' if r.res=='ST' or r.pc==1 else 'normal')
ax.legend(handles=[Patch(fc=cc['ST'],label='ST PC (top-2 ST %)'),Patch(fc=cc['SC'],label='SC PC (next top-4 SC %)'),Patch(fc=cc['GEN'],label='General')],loc='upper right',fontsize=10)
ax.set_axis_off(); ax.set_title('ADBNST-02 · 26 Lok Sabha seats: where ST/SC reservation falls',fontsize=13,fontweight='bold')
plt.savefig('map2_state.jpg',dpi=140,bbox_inches='tight',pil_kwargs={'quality':85}); plt.close()
