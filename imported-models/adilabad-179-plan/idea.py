import sys
exec(open('search.py').read().split("# ---- spanning-tree")[0])
NRi=IDX['Nirmal Rural']; w=44.9/(44.9+76.8)
def seat(parts):
    p=sum(POP[IDX[m]]*f for m,f in parts)
    g=lambda arr:sum(arr[IDX[m]]*f for m,f in parts)/p*100
    v=lambda k,j:sum(UV[IDX[m]][k][j]*POP[IDX[m]]*f for m,f in parts)/p
    return dict(pop=p,dev=(p/AVG-1)*100,sc=g(SC),st=g(ST),b24=v(0,0),i24=v(0,1),b23=v(1,0),r23=v(1,1),c23=v(1,2))
for wf in (w,0.25,0.5):
  print('west share',round(wf,2),'pop',round(32034*wf))
  base=[('Dilawarpur',1),('Lokeshwaram',1),('Sarangapur',1),('Narsapur G',1),('Kuntala',1),('Nirmal Rural',wf)]
  for nm,ps in (('USER',base),('USER+Mudhole',base+[('Mudhole',1)]),('USER+Soan',base+[('Soan',1)]),('TOWN',[('Nirmal',1),('Nirmal Rural',1-wf),('Soan',1),('Laxmanchanda',1),('Mamda',1)]),('BHAINSA',[('Basar',1),('Bhainsa',1),('Kubeer',1),('Tanoor',1)])):
    s=seat(ps); print(f"  {nm:13s} {s['pop']:>8.0f} {s['dev']:+5.1f}% SC{s['sc']:.1f} ST{s['st']:.1f} 24 B{s['b24']:.1f}/I{s['i24']:.1f} ({s['b24']-s['i24']:+.1f}) 23 B{s['b23']:.1f}/R{s['r23']:.1f}/C{s['c23']:.1f} ({s['b23']-max(s['r23'],s['c23']):+.1f})")
