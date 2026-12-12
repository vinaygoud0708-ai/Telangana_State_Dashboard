import sys,os; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
from seatsC import *
import pickle; R=pickle.load(open('/tmp/w/cmp/R.pkl','rb'))
os.chdir('/tmp/w/ppt')
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from shapely.geometry import box
halo=[pe.withStroke(linewidth=3.2,foreground='white')]
DCOL={'Adilabad':'#e65100','Kumurambheem Asifabad':'#00897b','Mancherial':'#6d4c41','Nirmal':'#c2185b'}
DFILL={'Adilabad':'#ffe0b2','Kumurambheem Asifabad':'#c8e6c9','Mancherial':'#d7ccc8','Nirmal':'#f8bbd0'}
DTE={'Adilabad':'ఆదిలాబాద్','Kumurambheem Asifabad':'కుమురం భీం ఆసిఫాబాద్','Mancherial':'మంచిర్యాల','Nirmal':'నిర్మల్'}
import matplotlib.font_manager as fm
for f in os.listdir('/root/.fonts'): pass
SHORT={'Nirmal':'NIRMAL TOWN','Nirmal Rural W':'NR','Nirmal Rural E':'NR','Bhoraj + Jainad + Sathnala':'Jainad','Boath + Sonala':'Boath','Kaddampeddur':'Kaddam','Chintalamanepally':'Chintala-\nmanepally','Mudhole (rest)':'Mudhole','Adilabad Urban':'Adilabad\nUrban','Adilabad Rural':'Adilabad\nRural'}
MB='#1565c0'
ORIG=[m for m in L if not G[m].is_empty and not m.startswith('Mudhole (')]
ALL=unary_union([G[m] for m in ORIG])
def dgeom(d): return unary_union([G[m].buffer(60) for m in ORIG if DIST[m]==d]).buffer(-60)
def fig(w,h,geom,pad=.02):
    f=plt.figure(figsize=(w,h),dpi=220); ax=f.add_axes([0,0,1,1]); ax.set_axis_off()
    x0,y0,x1,y1=geom.bounds; cx,cy=(x0+x1)/2,(y0+y1)/2; W=(x1-x0)*(1+2*pad); H=(y1-y0)*(1+2*pad)
    if W/H>w/h: H=W*h/w
    else: W=H*w/h
    ax.set_xlim(cx-W/2,cx+W/2); ax.set_ylim(cy-H/2,cy+H/2); ax.set_aspect('equal'); return f,ax
def mandal_labels(ax,fs,skip=()):
    for m in ORIG:
        if m in skip: continue
        p=G[m].representative_point(); ax.text(p.x,p.y,SHORT.get(m,m),fontsize=fs,ha='center',va='center',color='#0d2a5c',path_effects=halo,zorder=8,linespacing=.85)
# 1. erstwhile map with inset (English labels in map; Telugu goes on slide)
def m_erst():
    f,ax=fig(8.6,5.6,ALL,.03)
    for d in DCOL:
        g=dgeom(d); gpd.GeoSeries([g]).plot(ax=ax,color=DFILL[d],edgecolor='none')
        gpd.GeoSeries([g]).boundary.plot(ax=ax,color=DCOL[d],linewidth=3.5,zorder=5)
        p=g.representative_point(); 
        ax.text(p.x,p.y,{'Kumurambheem Asifabad':'KUMURAM BHEEM\nASIFABAD'}.get(d,d.upper()),fontsize=19,weight='bold',ha='center',va='center',color=DCOL[d],path_effects=halo,zorder=9)
    gpd.GeoSeries([ALL]).boundary.plot(ax=ax,color='#111',linewidth=2.5,zorder=6)
    # inset Telangana
    d=gpd.read_file('/tmp/dshp/D.shp'); d=d.set_crs(32644,allow_override=True)
    ia=f.add_axes([0.01,0.57,0.22,0.36]); ia.set_axis_off()
    d.plot(ax=ia,color='#eeeeee',edgecolor='#999',linewidth=.3)
    gpd.GeoSeries([ALL]).plot(ax=ia,color='#ff8f00',edgecolor='#b34700',linewidth=.8)
    gpd.GeoSeries([d.unary_union]).boundary.plot(ax=ia,color='#333',linewidth=.8)
    ia.set_aspect('equal'); ia.text(.5,1.0,'TELANGANA',transform=ia.transAxes,ha='center',va='bottom',fontsize=11,weight='bold',color='#333')
    f.savefig('m_erst.png'); plt.close(f)
def m_dist():
    f,ax=fig(12.3,6.0,ALL,.01)
    for d in DCOL:
        g=dgeom(d); gpd.GeoSeries([g]).plot(ax=ax,color=DFILL[d],edgecolor='none')
    gpd.GeoSeries([G[m] for m in ORIG]).boundary.plot(ax=ax,color=MB,linewidth=.9,zorder=4)
    for d in DCOL: gpd.GeoSeries([dgeom(d).buffer(-350)]).boundary.plot(ax=ax,color=DCOL[d],linewidth=3.2,zorder=6)
    mandal_labels(ax,7.6)
    f.savefig('m_dist.png'); plt.close(f)
ACOL=['#ffb74d','#90caf9','#a5d6a7','#ce93d8','#f48fb1','#fff176','#ffcc80','#ef9a9a','#80cbc4','#b39ddb','#c5e1a5','#f6a5a5','#e6c07b','#b2ebf2']
def m_plan(code):
    r=R[code]; S=r['S']
    RES={k:'ST' for k in r['st2']}; RES.update({k:'SC' for k in r['sc2']})
    for k in r['st3']: RES.setdefault(k,'ST*')
    for k in r['sc3']: RES.setdefault(k,'SC*')
    f,ax=fig(8.9,6.05,ALL,.01)
    for k,s in enumerate(S): gpd.GeoSeries([s['geom']]).plot(ax=ax,color=ACOL[k],edgecolor='none')
    gpd.GeoSeries([G[m] for m in ORIG]).boundary.plot(ax=ax,color=MB,linewidth=.5,zorder=3,alpha=.8)
    for s in S: gpd.GeoSeries([s['geom']]).boundary.plot(ax=ax,color='#111',linewidth=2.4,zorder=5)
    for d in DCOL: gpd.GeoSeries([dgeom(d).buffer(-400)]).boundary.plot(ax=ax,color=DCOL[d],linewidth=2.2,zorder=6,linestyle=(0,(5,2)))
    P={pc:unary_union([s['geom'].buffer(80) for s in S if s['pc']==pc]).buffer(-80) for pc in (1,2)}
    x=P[1].boundary.intersection(P[2].buffer(200)); gpd.GeoSeries([x]).plot(ax=ax,color='#d50000',linewidth=5.5,zorder=7)
    sys.path.insert(0,'/tmp/w/all'); from maps import bestpt
    pts=[G[m].representative_point() for m in ORIG]
    mandal_labels(ax,6.4)
    for k,s in enumerate(S):
        p=bestpt(s['geom'],pts); t=str(k+1)+(' '+RES[k] if k in RES else '')
        if k==0: t='1 AMR'
        ax.text(p.x,p.y,t,fontsize=12.5,weight='bold',ha='center',va='center',color='#7a0000' if k else '#000',zorder=10,bbox=dict(boxstyle='round,pad=.25',fc='#ffd54f' if k==0 else 'white',ec='#7a0000',lw=1.6))
    if code=='ADBN-03':
        import pickle as _p; q=_p.load(open('/tmp/w/ppt/ashta.pkl','rb'))['A']
        gpd.GeoSeries([q.buffer(1300)]).plot(ax=ax,color='#ff6f00',alpha=.5,edgecolor='#e65100',linewidth=2,zorder=9)
        ax.plot(q.x,q.y,marker='*',ms=17,color='#e65100',mec='#111',mew=1.2,zorder=11)
        ax.annotate('ASHTA (Mudhole)\nin AMR seat',xy=(q.x,q.y-1200),xytext=(q.x+9000,q.y-25000),fontsize=12,color='#b71c1c',weight='bold',ha='center',path_effects=halo,zorder=11,arrowprops=dict(arrowstyle='->',color='#b71c1c',lw=2))
    f.savefig(f'm_{code}.png'); plt.close(f)
if __name__=='__main__':
    m_erst(); m_dist()
    for c in R: m_plan(c)
    print('ok')
