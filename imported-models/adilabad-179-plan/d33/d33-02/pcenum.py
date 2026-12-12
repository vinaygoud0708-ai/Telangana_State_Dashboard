exec(open('seats.py').read().split("if __name__")[0])
import itertools, json, networkx as nx
S=seatsD(); n=len(S)
A=nx.Graph(); A.add_nodes_from(range(n))
for i in range(n):
    for j in range(i+1,n):
        if S[i]['geom'].buffer(50).intersects(S[j]['geom']): A.add_edge(i,j)
D=json.load(open('/mnt/project-files/telangana-179-statewide/c1.json')); R={r[1]:r for r in D['R']}
ST=json.load(open('/mnt/project-files/telangana-179-statewide/pc.json'))
fixed=[o for o in ST if o['n'] not in ('ఆదిలాబాద్','నిర్మల్','పెద్దపల్లి','వరంగల్')]
def dist(k,f): r=R[k]; return (r[2]*f,r[5]*f,r[9]*f)
def add(*xs): return tuple(sum(x[i] for x in xs) for i in range(3))
PED_OK={11,13,14}   # Luxettipet(12), Mancherial(14), Chennur(15) 0-based
WAR=add(dist('Hanumakonda',1),dist('Warangal',.25),dist('Jayashankar',.5))
def seatt(ks): return tuple(sum(S[k][x] for k in ks) for x in ('pop','sc','st'))
res=[]
for ped in itertools.combinations(sorted(PED_OK),2):
    rest=[k for k in range(n) if k not in ped]
    for nA in (6,7):
        for amr in itertools.combinations(rest,13-nA):
            if 0 not in amr: continue
            adb=[k for k in rest if k not in amr]
            if not nx.is_connected(A.subgraph(amr)) or not nx.is_connected(A.subgraph(adb)): continue
            PED=add(dist('Peddapalli',1),dist('Jayashankar',.5),seatt(ped))
            pcs=[(o['n'],o['p'],o['sc'],o['st']) for o in fixed]+[('WAR',)+WAR,('PED',)+PED,('AMR',)+seatt(amr),('ADB',)+seatt(adb)]
            stl=sorted(pcs,key=lambda x:-x[3]/x[1]); stpc=[x[0] for x in stl[:2]]
            scl=sorted([x for x in pcs if x[0] not in stpc],key=lambda x:-x[2]/x[1]); scpc=[x[0] for x in scl[:4]]
            amr_res='ST' if 'AMR' in stpc else 'SC' if 'AMR' in scpc else 'GEN'
            adb_res='ST' if 'ADB' in stpc else 'SC' if 'ADB' in scpc else 'GEN'
            p=seatt(amr); q=seatt(adb)
            # margin: AMR SC vs 4th SC; AMR ST vs 2nd ST
            sc4=scl[3][2]/scl[3][1]; st2=stl[1][3]/stl[1][1]
            res.append(dict(ped=ped,amr=amr,adb=tuple(adb),nA=13-nA,amr_res=amr_res,adb_res=adb_res,amr_sc=p[1]/p[0]*100,amr_st=p[2]/p[0]*100,adb_sc=q[1]/q[0]*100,adb_st=q[2]/q[0]*100,sc4=sc4*100,st2=st2*100,scpc=scpc,stpc=stpc,ped_sc=PED[1]/PED[0]*100,
               amr_v=[sum(S[k]['v'][i]*S[k]['pop'] for k in amr)/p[0] for i in (0,1)], amr_dev=p[0]/len(amr)/AVG*100-100, adb_dev=q[0]/len(adb)/AVG*100-100))
print(len(res))
g=[r for r in res if r['amr_res']=='GEN']; print('AMR general',len(g))
import collections; print(collections.Counter((r['nA'],r['amr_res'],r['adb_res']) for r in res))
for r in sorted(g,key=lambda r:(r['amr_sc']))[:40]:
    print(r['nA'],'ped',[x+1 for x in r['ped']],'AMR',[x+1 for x in r['amr']],'SC %.2f ST %.2f'%(r['amr_sc'],r['amr_st']),'| ADB',r['adb_res'],'SC %.2f ST %.2f'%(r['adb_sc'],r['adb_st']),'| sc4 %.2f st2 %.2f PED %.2f'%(r['sc4'],r['st2'],r['ped_sc']),'v',[round(x,1) for x in r['amr_v']],'dev %.1f %.1f'%(r['amr_dev'],r['adb_dev']),r['stpc'],r['scpc'])
import pickle; pickle.dump(res,open('pcres.pkl','wb'))
print('WAR',WAR[1]/WAR[0], 'neighbors', {k+1:[j+1 for j in A[k]] for k in range(n)})
