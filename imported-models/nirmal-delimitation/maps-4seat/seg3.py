from PIL import Image; import numpy as np, pickle
from scipy import ndimage as nd
SRC='/root/.claude/uploads/1e810937-3048-54e9-9921-1ba7d8a64cba/13c2124b-1003091846.jpg'
im=np.array(Image.open(SRC).convert('RGB')).astype(int)
r,g,b=im[...,0],im[...,1],im[...,2]
lum=0.3*r+0.59*g+0.11*b
red=(r>170)&(g<110)&(b<110)
dark=(lum<150)&~red
bar=nd.binary_dilation(dark,iterations=2)
white=(r>232)&(g>232)&(b>232)
water=(g>140)&(b>190)&(r<120)
district=~white
mask=~bar&~white&~water&~red
lab,n=nd.label(mask)
S={'Kubeer':[(300,415),(230,370),(260,480),(330,350),(220,500),(330,480),(370,470),(280,500)],'Bhainsa':[(300,600),(250,560),(260,640),(380,600),(330,650),(230,555),(340,560),(300,545),(400,560)],
'Kuntala':[(440,520),(420,450),(470,600),(480,480)],'Tanoor':[(150,740),(110,690),(150,800),(190,760)],'Mudhole':[(290,790),(250,720),(330,820),(300,740)],
'Basar':[(300,880),(280,930),(330,900)],'Lokeswaram':[(470,700),(420,680),(400,800),(500,650),(450,760)],'Narsapur(G)':[(535,560),(530,450),(540,640),(535,500)],
'Sarangapur':[(640,450),(600,380),(700,500),(620,540),(680,560)],'Dilawarpur':[(620,690),(580,640),(660,640),(600,720),(640,600)],
'Nirmal(M)':[(735,650),(725,625)],'Nirmal Rural':[(795,520),(800,600),(780,470)],'Soan':[(770,760),(740,800),(810,760)],
'Laxmanchanda':[(845,700),(860,640),(880,790),(830,600)],'Mamda':[(960,620),(900,500),(1000,720),(930,560),(1010,640),(900,460)],
'Pembi':[(1060,450),(1000,420),(1100,380),(1130,470)],'Khanapur':[(1000,560),(1110,700),(1060,620),(1150,760),(1060,560)],
'Kaddam':[(1250,560),(1200,450),(1300,480),(1230,650),(1190,560)],'Dasturabad':[(1370,690),(1330,700),(1400,640),(1300,730)]}
names=list(S); H,W=mask.shape
seedpts=[(x,y,i) for i,m in enumerate(names,1) for (x,y) in S[m]]
out=np.zeros((H,W),int)
comp_seeds={}
for x,y,i in seedpts:
    l=lab[y,x]
    if l==0:
        ys,xs=np.nonzero(mask[y-12:y+12,x-12:x+12])
        if len(ys)==0: continue
        k=np.argmin((ys-12)**2+(xs-12)**2); l=lab[ys[k]+y-12,xs[k]+x-12]
    comp_seeds.setdefault(l,[]).append((x,y,i))
for l,sd in comp_seeds.items():
    ys,xs=np.nonzero(lab==l)
    if len(set(s[2] for s in sd))==1: out[ys,xs]=sd[0][2]; continue
    P=np.array([(s[0],s[1]) for s in sd]); d=(xs[:,None]-P[None,:,0])**2+(ys[:,None]-P[None,:,1])**2
    out[ys,xs]=np.array([s[2] for s in sd])[d.argmin(1)]
    print('merged comp',l,sorted(set(names[s[2]-1] for s in sd)))
for it in range(300):
    un=(out==0)&district&~water
    if not un.any(): break
    for i in range(1,len(names)+1):
        d=nd.binary_dilation(out==i)&un&(out==0); out[d]=i
np.save('mandal_lab.npy',out); pickle.dump(names,open('mnames.pkl','wb'))
cols=np.random.RandomState(5).randint(40,255,(len(names)+1,3)); cols[0]=[255,255,255]
prev=(0.55*cols[out]+0.45*im).astype(np.uint8)
Image.fromarray(prev).crop((0,250,1503,1000)).save('prev.png')
