from PIL import Image, ImageDraw, ImageFont; import numpy as np, pickle
from scipy import ndimage as nd
SRC='/root/.claude/uploads/1e810937-3048-54e9-9921-1ba7d8a64cba/13c2124b-1003091846.jpg'
base=np.array(Image.open(SRC).convert('RGB')).astype(float)
lab=np.load('mandal_lab.npy'); names=pickle.load(open('mnames.pkl','rb'))
ix={m:i+1 for i,m in enumerate(names)}
COL=[(230,126,34),(142,68,173),(41,128,185),(39,174,96)]
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
MAPS={
'map2':('Map 2 (recommended)',[('Mudhole',['Basar','Bhainsa','Lokeswaram','Mudhole'],'1,79,593'),
  ('New seat (Kuntala-Sarangapur)',['Tanoor','Kubeer','Kuntala','Narsapur(G)','Sarangapur'],'1,77,720'),
  ('Nirmal',['Nirmal(M)','Nirmal Rural','Dilawarpur','Soan'],'1,73,289'),
  ('Khanapur',['Khanapur','Kaddam','Pembi','Dasturabad','Mamda','Laxmanchanda'],'1,78,816')],
  [((718,548),'Chincholi (B) -> Nirmal',2)]),
'map1':('Map 1',[('Mudhole',['Basar','Bhainsa','Mudhole','Tanoor'],'1,85,092'),
  ('New seat (Kuntala-Sarangapur)',['Kubeer','Kuntala','Lokeswaram','Narsapur(G)','Sarangapur'],'1,75,234'),
  ('Nirmal',['Nirmal(M)','Nirmal Rural','Dilawarpur','Soan'],'1,75,416'),
  ('Khanapur',['Khanapur','Kaddam','Pembi','Dasturabad','Mamda','Laxmanchanda'],'1,73,676')],
  [((806,668),'Waddyal -> Nirmal',2)]),
'map3':('Map 3 (Bhainsa separate)',[('Mudhole',['Basar','Mudhole','Lokeswaram','Kuntala','Narsapur(G)','Sarangapur'],'1,83,173'),
  ('Bhainsa',['Bhainsa','Kubeer','Tanoor'],'1,77,153'),
  ('Nirmal',['Nirmal(M)','Nirmal Rural','Dilawarpur','Soan'],'1,73,289'),
  ('Khanapur',['Khanapur','Kaddam','Pembi','Dasturabad','Mamda','Laxmanchanda'],'1,78,816')],
  [((718,548),'Chincholi (B) -> Nirmal',2)]),
}
for key,(title,seats,marks) in MAPS.items():
    seat=np.zeros(lab.shape,int)
    for k,(nm,ms,p) in enumerate(seats,1):
        for m in ms: seat[lab==ix[m]]=k
    img=base.copy()
    for k in range(1,5):
        msk=seat==k; c=np.array(COL[k-1],float)
        img[msk]=0.5*img[msk]+0.5*c
    # seat borders
    edge=np.zeros(lab.shape,bool)
    for k in range(1,5):
        m=seat==k; edge|= nd.binary_dilation(m,iterations=2)&~m&(seat>0)
    img[edge]=[20,20,20]
    for (x,y),t,k in marks:
        pass
    im=Image.fromarray(img.astype(np.uint8)).crop((40,260,1480,960))
    d=ImageDraw.Draw(im)
    for (x,y),t,k in marks:
        x-=40;y-=260
        d.ellipse((x-16,y-16,x+16,y+16),outline=(200,0,0),width=5)
        d.text((x+20,y-52),t,fill=(200,0,0),font=F(22),stroke_width=3,stroke_fill=(255,255,255))
    # legend canvas
    W=im.width; leg=Image.new('RGB',(W,70+58*4),(255,255,255)); dl=ImageDraw.Draw(leg)
    dl.text((24,16),f'Nirmal district - 4 seats - {title}',fill=(20,20,20),font=F(34))
    for k,(nm,ms,p) in enumerate(seats):
        y=70+k*58
        dl.rectangle((24,y+6,64,y+42),fill=COL[k])
        dl.text((80,y+4),f'{nm}: {p} people',fill=(20,20,20),font=F(26))
        dl.text((80,y+34),', '.join(ms),fill=(90,90,90),font=F(18))
    out=Image.new('RGB',(W,im.height+leg.height),(255,255,255)); out.paste(leg,(0,0)); out.paste(im,(0,leg.height))
    out.save(f'nirmal_4seat_{key}.png',optimize=True)
    print(key,out.size)
