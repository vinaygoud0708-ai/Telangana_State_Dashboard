import glob, pickle
exec(open('/tmp/s/stage2.py').read().split("choice={e:0")[0])
best={}
for f in glob.glob('/tmp/w/rep_*.pkl'):
    e=f.split('rep_')[1].rsplit('_',1)[0]; b=pickle.load(open(f,'rb'))
    if b[2]==0 and (e not in best or b[0]<best[e][0]): best[e]=b
print({e:(round(b[0],1),b[2:]) for e,b in best.items()})
seats=adb_seats()
for e in ORDER[1:]: seats+=mk(e,best[e][1])
st,sc,viol,A=reserve(seats); print('viol',viol)
for j,s in enumerate(seats): s['res']='ST' if j in st else ('SC' if j in sc else 'GEN')
avgs={e:POP[ED==e].sum()/SEATS[e] for e in SEATS}
print('max dev vs district avg',max(abs(s['pop']/avgs[s['ed']]-1) for s in seats), 'vs state', max(abs(s['pop']/(STATE/179)-1) for s in seats))
pickle.dump(dict(seats=seats,A=A),open('/tmp/w/stage3.pkl','wb'))
for j in sorted(st,key=lambda j:-seats[j]['st']/seats[j]['pop']): print('ST',seats[j]['ed'],round(seats[j]['st']/seats[j]['pop']*100,1))
print('next ST',sorted([round(s['st']/s['pop']*100,1) for s in seats if s['res']!='ST'])[-3:])
print('AMR seat res',seats[0]['res'], [ (s['en'],s['res']) for s in seats[:14]])
