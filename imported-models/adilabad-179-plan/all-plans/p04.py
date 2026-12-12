import openpyxl, json
from plans import *
import plans
wb=openpyxl.load_workbook('/tmp/x/ec2f0d4e-f275-40ee-9a2c-b71ee65e2cac.xlsx',read_only=True); ws=wb['Compleate Dist']
V={}
for r in ws.iter_rows(values_only=True):
    if r[6] in ('Soan','Nirmal Rural','Mudhole'): V[(r[6],r[7])]=(r[9],r[10],r[13])
F=json.load(open('/mnt/project-files/adilabad-computer-maps/f20units.json'))
PARTS={
 'Soan (AMR part)':('Soan',['Jafrapur','Madhapur','Pakpatla','New Velmal','Siddankunta (New)']),
 'Nirmal Rural W (AMR part)':('Nirmal Rural',['Vengvapet','Talwada','Langdapur','Manjlapur (R)','Thamsa','New Mujgi','Koutla (K)','Chityal']),
 'Mudhole (Ashta)':('Mudhole',['Ashta'])}
PARENT={'Soan (AMR part)':'Soan','Nirmal Rural W (AMR part)':'Nirmal Rural W','Mudhole (Ashta)':'Mudhole'}
REST={'Soan (rest)':'Soan','Nirmal Rural W (rest)':'Nirmal Rural W','Mudhole (rest)':'Mudhole'}
for k,(m,vs) in PARTS.items():
    p=sum(V[(m,v)][0] for v in vs); sc=sum(V[(m,v)][1] for v in vs); st=sum(V[(m,v)][2] for v in vs)
    par=PARENT[k]; POP[k]=p; SC[k]=sc; ST[k]=st; MUS[k]=MUS[par]/POP[par]*p; DIST[k]='Nirmal'
    rk=[r for r,q in REST.items() if q==par][0]; POP[rk]=POP[par]-p; SC[rk]=SC[par]-sc; ST[rk]=ST[par]-st; MUS[rk]=MUS[par]-MUS[k]; DIST[rk]='Nirmal'
FV={k:('Nirmal Rural' if 'Nirmal Rural' in k else k.split(' (')[0]) for k in list(PARTS)+list(REST)}
AMR=['Nirmal Rural W (AMR part)','Soan (AMR part)','Mudhole (Ashta)','Dilawarpur','Sarangapur','Lokeshwaram','Basar']
if __name__=='__main__':
    def tot(ms): return sum(POP[m] for m in ms)
    print('user list',tot(AMR),round((tot(AMR)/AVG-1)*100,1))
    for x in PARTS: print(x,POP[x],SC[x],ST[x])
    for add in (['Narsapur G'],['Kuntala'],['Narsapur G','Kuntala']):
        A=AMR+add; T=['Nirmal','Nirmal Rural E','Nirmal Rural W (rest)','Soan (rest)','Laxmanchanda','Mamda']+[m for m in ['Narsapur G','Kuntala'] if m not in add and m=='Narsapur G']
        B=['Bhainsa','Kubeer','Tanoor','Mudhole (rest)']+[m for m in ['Kuntala'] if m not in add]
        print(add,[ (tot(s),round((tot(s)/AVG-1)*100,1)) for s in (A,T,B)])
