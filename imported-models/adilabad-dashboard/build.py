import json
t=open('tpl.html').read()
d=open('data.json').read(); core=open('core.js').read(); app=open('app.js').read()
t=t.replace('/*DATA*/',d).replace('/*CORE*/',core).replace('/*APP*/',app)
open('index.html','w').write(t); print(len(t))
