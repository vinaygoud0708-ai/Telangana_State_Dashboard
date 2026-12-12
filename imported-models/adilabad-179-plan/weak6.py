exec(open('maps6.py').read().split("draw('all.jpg'")[0])
fig,ax=plt.subplots(figsize=(10,8.5),dpi=160); ax.set_axis_off()
g0=unary_union([EAST,WEST,u.geometry[IDX['Nirmal']]]).buffer(9000)
for k in [0,5,6]: gpd.GeoSeries([SG[k]]).plot(ax=ax,color=COL[k],edgecolor='none')
gpd.GeoSeries([g for _,g in LABS]).boundary.plot(ax=ax,color='white',linewidth=.6)
gpd.GeoSeries([EAST]).plot(ax=ax,facecolor='none',edgecolor='#c00',hatch='///',linewidth=0)
gpd.GeoSeries([EAST]).boundary.plot(ax=ax,color='#c00',linewidth=2.5)
gpd.GeoSeries([WEST]).boundary.plot(ax=ax,color='#1155cc',linewidth=2.5,linestyle=(0,(4,2)))
for k in [0,5,6]:
    gi=SG[k].intersection(g0)
    if gi.area<4e7: continue
    p=gi.representative_point(); ax.text(p.x,p.y+2500,['1 AMR seat','','','','','6 Bhainsa','7 Nirmal Town seat'][k],fontsize=13,weight='bold',ha='center',path_effects=halo,zorder=9)
for k in [0,5,6]: gpd.GeoSeries([SG[k]]).boundary.plot(ax=ax,color='#111',linewidth=1.6)
for nm,gg in LABS:
    p=gg.representative_point()
    if not g0.contains(p): continue
    ax.text(p.x,p.y-1200,{'Nirmal':'Nirmal Town'}.get(nm,nm.strip()),fontsize=10,ha='center',va='center',color='#222',style='italic',path_effects=halo,zorder=8)
pe_=EAST.representative_point(); pw=WEST.representative_point()
g=unary_union([EAST,WEST,u.geometry[IDX['Nirmal']]]).buffer(9000); x0,y0,x1,y1=g.bounds
ax.annotate('EAST PIECE (red hatch) - 5 weak villages\nLost: Yellapalle, Yellareddipet\nNarrow win: Ratnapur Kandli,\nMedipalli, Neelaipet',xy=(pe_.x,pe_.y),xytext=(x1-(x1-x0)*.02,y0+(y1-y0)*.02),ha='right',va='bottom',fontsize=11,
  bbox=dict(boxstyle='round',fc='#fdeeee',ec='#c00'),arrowprops=dict(arrowstyle='->',color='#c00',lw=2),zorder=10)
ax.annotate('WEST PIECE (blue line) - 3 weak villages\nLost: Langdapur\nNarrow win: Dyangapur, Chityal',xy=(pw.x,pw.y),xytext=(x0+(x1-x0)*.02,y1-(y1-y0)*.02),ha='left',va='top',fontsize=11,
  bbox=dict(boxstyle='round',fc='#eef3fd',ec='#1155cc'),arrowprops=dict(arrowstyle='->',color='#1155cc',lw=2),zorder=10)
px=0; ax.set_xlim(x0-px,x1+px); ax.set_ylim(y0-px,y1+px)
plt.tight_layout(); fig.savefig('doc6/weak.jpg',bbox_inches='tight',pil_kwargs={'quality':85})
