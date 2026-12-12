from core import *
import pickle
CORN['N']=(0.5,1)
import core
def sweep2(units,k,corner,avg):
    return core.sweep(units,k,corner,avg)
# patch sweep to support N
src=open('core.py').read()
DS=['Asifabad','Mancherial','Adilabad','Nirmal']; NS={'Adilabad':4,'Asifabad':3,'Mancherial':4,'Nirmal':4}
NSC={'Mancherial':1,'Nirmal':1}; NST={'Adilabad':2,'Asifabad':1}
def corner_xy(us,c):
    xs=[PT[m].x for m in us]; ys=[PT[m].y for m in us]; fx,fy=CORN[c]
    return min(xs)+fx*(max(xs)-min(xs)), min(ys)+fy*(max(ys)-min(ys))
def sw(us,k,c,avg):
    lo,hi=avg*.9,avg*1.1; cx,cy=corner_xy(us,c); dc=lambda m:math.hypot(PT[m].x-cx,PT[m].y-cy)
    rem=frozenset(us); out=[]
    while len(out)<k:
        start=min(rem,key=dc)
        if len(out)==k-1: S=rem
        else:
            cand=[S for S in seats_with(start,rem,lo,hi) if can(rem-S,k-len(out)-1,lo,hi)]
            S=min(cand,key=lambda S:(sum(dc(m) for m in S)/len(S),abs(sum(POP[m] for m in S)-avg)))
        out.append(sorted(S,key=dc)); rem=rem-S
    return out
RES={}
for c in ['NE','N','NW','SW','SE']:
    plan=[]
    for d in DS:
        us=[i for i in range(len(N)) if DI[i]==d]; avg=sum(POP[i] for i in us)/NS[d]
        S=sw(us,NS[d],c,avg); ss=[dict(d=d,ms=s,avg=avg,**stats(s)) for s in S]
        # reservations
        o=sorted(range(len(ss)),key=lambda k:-ss[k]['st'])[:NST.get(d,0)]
        for k in o: ss[k]['res']='ST'
        o2=[k for k in sorted(range(len(ss)),key=lambda k:-ss[k]['sc']) if 'res' not in ss[k]][:NSC.get(d,0)]
        for k in o2: ss[k]['res']='SC'
        plan+=ss
    RES[c]=plan
    print('=====',c)
    for s in plan:
        print(f"{s['d'][:4]} {s.get('res','Gen'):3} {s['pop']:>7} {(s['pop']/s['avg']-1)*100:+5.1f}% SC{s['sc']:5.2f} ST{s['st']:5.2f} Mu{s['mu']:4.1f} v{s['v'][0]:+5.1f}/{s['v'][1]:+5.1f} | {', '.join(N[m] for m in s['ms'])}")
pickle.dump(RES,open('res33.pkl','wb'))
