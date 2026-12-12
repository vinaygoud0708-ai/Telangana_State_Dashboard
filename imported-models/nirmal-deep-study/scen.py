import pickle,json
D={p['rank']:p for p in pickle.load(open('/tmp/w/out/nirmal_deep.pkl','rb'))}
AM={tuple(sorted(o['k'])):o for o in json.load(open('/tmp/w/nd/amr.json'))}
MQ=0.9  # share of Muslim votes that went to Congress in 2024
def mus_v(x):
    k=tuple(sorted(x['names']))
    return AM[k]['sh']['MUS'] if ('Nirmal' in x['names'] and k in AM) else x['mus']
def sc24(x,k,s):
    """2024 base; k = share of non-Muslim Congress votes moving to BRS; s = share of Muslim votes staying with Congress"""
    r,c,b,o=x['y24']; M=mus_v(x)*MQ; M=min(M,c); nm=c-M
    inc=(1-k)*nm+s*M; brs=r+k*nm+(1-s)*M
    return dict(b=b,inc=inc,brs=brs,m=b-max(inc,brs,o))
def sc23(x,k):
    r,c,b,o=x['y23']; inc=(1-k)*c; brs=r+k*c
    return dict(b=b,inc=inc,brs=brs,m=b-max(inc,brs,o))
SC=[('A',0.5,0.7),('B',0.6,0.5),('C',0.7,0.5)]
if __name__=='__main__':
    for r in [21,26,33,4,28,54,14,22,1,11]:
        for x in D[r]['seats']:
            print(r,x['names'][:3],round(mus_v(x),1),[round(sc24(x,k,s)['m'],1) for _,k,s in SC],round(x['L23'],1),round(sc23(x,.6)['m'],1))
