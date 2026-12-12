exec(open('east5.py').read().split('R1=[];R2=[]')[0])
WSC=[15.6,16.9,11.7,15.4,15.7,14.0,12.8]
out=[]
for pl in P:
    if not (KAG in pl and MNC in pl): continue
    S=[seatinfo(s) for s in pl]
    if not all(x['one'] for x in S): continue
    sc=[x['sc']*100 for x in S]; o=sorted(range(7),key=lambda i:-sc[i])
    adj=lambda i,j:S[i]['geom'].buffer(50).intersects(S[j]['geom'])
    if adj(o[0],o[1]): continue
    noroad=sum(not x['road'] for x in S); noweak=sum(not x['weak'] for x in S); cross=sum(x['nd']>1 for x in S)
    cost=noweak*3+noroad+cross+sum(1-x['pp'] for x in S)*2
    out.append((cost,noweak,noroad,cross,pl,sc,o))
out.sort(key=lambda x:x[0])
for c,nw,nr,cr,pl,sc,o in out[:5]:
    print(round(c,2),'noweak',nw,'noroad',nr,'cross',cr,'sc order',[round(sc[k],1) for k in o])
    for k,s in enumerate(pl):
        x=seatinfo(s); print('   ',k,[L[i] for i in s],x['pop'],round(x['sc']*100,1),round(x['st']*100,1),x['nd'],'road' if x['road'] else ('weak' if x['weak'] else 'NOROAD'))
pickle.dump(out,open('east19.pkl','wb'))
