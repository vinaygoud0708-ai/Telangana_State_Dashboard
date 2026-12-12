import json
D=json.load(open('c1.json')); R={r[1]:r for r in D['R']}; P=D['P']; avg=P/179; ac=json.load(open('ac179.json'))
cand=[]
for k in R:
    st=R[k][9]; p=R[k][2]
    for j in range(ac[k]):
        rs=st-j*0.5*avg; rp=p-j*avg
        if rs<=0 or rp<=0: break
        cand.append((rs/rp,k,j+1))
cand.sort(reverse=True); sel={}
for s,k,j in cand[:16]: sel[k]=sel.get(k,0)+1
for i,(s,k,j) in enumerate(cand[:22]): print(i+1,k,j,round(s*100,1))
json.dump(sel,open('st.json','w')); json.dump([[round(s*100,1),k,j] for s,k,j in cand[:22]],open('stcand.json','w'))
