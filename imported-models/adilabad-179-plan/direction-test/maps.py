import pickle, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe, geopandas as gpd
from matplotlib.lines import Line2D
from shapely.ops import unary_union
from core import *
H=[pe.withStroke(linewidth=2.5,foreground='white')]
R=pickle.load(open('res33.pkl','rb'))
DCOL={'Adilabad':'#ff7f00','Asifabad':'#00a651','Mancherial':'#8b4513','Nirmal':'#e600e6'}
DNAME={'Adilabad':'Adilabad district','Asifabad':'Asifabad district','Mancherial':'Mancherial district','Nirmal':'Nirmal district'}
PAL=['#ffb347','#a8d5ff','#b5e7a0','#e3b5f0','#ffd6e0','#fff09a','#ffcf9e','#ff9e9e','#9ec5ff','#c9b8ff','#a8e6cf','#f7a6a6','#f5c77e','#b0e0e6']
RESC={'SC':'#c62828','ST':'#1565c0'}
F={'NE':(1,1),'NW':(0,1),'N':(.5,1),'SW':(0,0),'SE':(1,0)}
CN={'NE':'North-East start','N':'North start','NW':'North-West start','SW':'South-West start','SE':'South-East start'}
SHORT={'Nirmal':'NIRMAL T','Nirmal Rural W':'NR-W','Nirmal Rural E':'NR-E','Kaddampeddur':'Kaddam','Chintalamanepally':'Chintala-\nmanepally','Adilabad Urban':'ADB U','Adilabad Rural':'ADB R'}
DGEO={d:unary_union([GM[i].buffer(40) for i in range(len(N)) if DI[i]==d]).buffer(-40) for d in DCOL}
ALL=unary_union(list(DGEO.values()))
def fit(ax,g,pad=.02):
    x0,y0,x1,y1=g.bounds; dx,dy=x1-x0,y1-y0; ax.set_xlim(x0-dx*pad,x1+dx*pad); ax.set_ylim(y0-dy*pad,y1+dy*pad); ax.set_aspect('equal'); ax.axis('off')
def corner(d,c):
    us=[i for i in range(len(N)) if DI[i]==d]; xs=[PT[m].x for m in us]; ys=[PT[m].y for m in us]
    return min(xs)+F[c][0]*(max(xs)-min(xs)), min(ys)+F[c][1]*(max(ys)-min(ys))
def draw(seats,code,sub,fn,corners=None,region=ALL,fs=6.5,lab=13,only=None):
    fig,ax=plt.subplots(figsize=(16,11),dpi=110); fig.subplots_adjust(0,0,1,1)
    cnt={}
    for s in seats: s.pop('g',None)
    for k,s in enumerate(seats):
        if only and s.get('d') not in only: continue
        d=s.get('d','all'); cnt[d]=cnt.get(d,0)+1
        g=unary_union([GM[m].buffer(30) for m in s['ms']]).buffer(-30); s['g']=g; s['no']=cnt[d]
        gpd.GeoSeries([g]).plot(ax=ax,color=PAL[k%len(PAL)],edgecolor='none',zorder=1)
        if s.get('res') in RESC: gpd.GeoSeries([g]).plot(ax=ax,facecolor='none',edgecolor=RESC[s['res']],hatch='..',linewidth=0,alpha=.5,zorder=1.5)
    for i in range(len(N)):
        if only and DI[i] not in only: continue
        gpd.GeoSeries([GM[i]]).boundary.plot(ax=ax,color='#555',linewidth=.5,zorder=2)
        p=PT[i]; ax.text(p.x,p.y,SHORT.get(N[i],N[i]),fontsize=fs,ha='center',va='center',color='#0a2a66',path_effects=H,zorder=8,linespacing=.9)
    for s in seats:
        if 'g' in s: gpd.GeoSeries([s['g']]).boundary.plot(ax=ax,color='#7a0000',linewidth=2.2,zorder=5)
    for d,c in DCOL.items():
        if only and d not in only: continue
        gpd.GeoSeries([DGEO[d].buffer(-350)]).boundary.plot(ax=ax,color=c,linewidth=3,zorder=6)
    pts=[]
    for s in seats:
        if 'g' not in s: continue
        p=s['g'].representative_point(); r=s.get('res','Gen'); amr=s.get('amr')
        t=f"{s['no']}"+(f" {r}" if r!='Gen' else '')+(' AMR' if amr else '')
        ax.text(p.x,p.y+2500,t,fontsize=lab,weight='bold',ha='center',va='center',color=RESC.get(r,'#222'),zorder=10,bbox=dict(boxstyle='round,pad=.25',fc='#fff3c4' if amr else 'white',ec=RESC.get(r,'#555'),lw=2 if r!='Gen' or amr else 1))
    if corners:
        for d in corners:
            x,y=corner(d,corners[d]); ax.plot(x,y,marker='*',ms=26,color='#ffeb3b',mec='#111',mew=1.5,zorder=12)
            ax.text(x,y-5500,'START',fontsize=9,weight='bold',ha='center',color='#111',path_effects=H,zorder=12)
    h=[Line2D([0],[0],color='#7a0000',lw=2.2,label='Assembly boundary'),Line2D([0],[0],color='#555',lw=.6,label='Mandal boundary')]+[Line2D([0],[0],color=c,lw=3,label=DNAME[d]) for d,c in DCOL.items() if not only or d in only]+[Line2D([0],[0],marker='*',color='w',mfc='#ffeb3b',mec='#111',ms=16,label='Start corner (seat 1)'),Line2D([0],[0],color=RESC['SC'],lw=6,alpha=.5,label='SC seat'),Line2D([0],[0],color=RESC['ST'],lw=6,alpha=.5,label='ST seat')]
    ax.legend(handles=h,loc='lower right',fontsize=10,framealpha=.95)
    fit(ax,region); y0,y1=ax.get_ylim(); ax.set_ylim(y0,y1+(y1-y0)*.12); x0,x1=ax.get_xlim(); ax.set_xlim(x0,x1+(x1-x0)*.16); X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim()
    ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.015,code,fontsize=22,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=5),zorder=20)
    ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.075,sub,fontsize=12,va='top',color='#222',path_effects=H,zorder=20)
    fig.savefig(fn,pil_kwargs={'quality':85}); plt.close()
AMRM={N.index('Dilawarpur'),N.index('Narsapur G'),N.index('Sarangapur')}
for c,P in R.items():
    for s in P: s['amr']= s['d']=='Nirmal' and N.index('Narsapur G') in s['ms']
    draw(P,f'DIR-{c}',CN[c]+' in every district · seats numbered inside each district in building order · 179 basis, 33 districts',f'map_DIR-{c}.jpg',corners={d:c for d in DCOL})
    draw(P,f'DIR-{c}  Nirmal',CN[c]+' · Nirmal district 4 seats (whole mandals)',f'nmap_DIR-{c}.jpg',corners={'Nirmal':c},region=DGEO['Nirmal'],fs=10,lab=16,only=['Nirmal'])
for c in ['NE','NW']:
    ss=pickle.load(open(f'erst_{c}_res.pkl','rb'))
    for s in ss: s['amr']=N.index('Narsapur G') in s['ms']
    draw(ss,f'DIRU-{c}','Erstwhile Adilabad as ONE unit (district lines ignored) · '+CN[c]+' · 14 seats',f'map_DIRU-{c}.jpg')
    # corner star for whole region
print('ok')
