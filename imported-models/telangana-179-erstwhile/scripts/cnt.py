exec(open('/tmp/s/stage2.py').read().split("choice={e:0")[0])
S2=pickle.load(open('/tmp/w/stage2.pkl','rb')); base=S2['seats']; st=S2['st']
thr=min(base[j]['st']/base[j]['pop'] for j in st)
for e in ORDER[1:]:
    ok=0
    for P in cands[e]:
        seats=mk(e,P); A=seat_adj(seats)
        js=[j for j in range(len(seats)) if seats[j]['st']/seats[j]['pop']<thr]
        js.sort(key=lambda j:-seats[j]['sc']/seats[j]['pop']); top=js[:SCQ[e]]
        if not any((min(a,b),max(a,b)) in A for a in top for b in top if a<b): ok+=1
    print(e,len(cands[e]),'ok',ok)
