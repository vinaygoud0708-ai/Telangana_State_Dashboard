"""Inline data.json + app.js into index.html (single file, works offline except the web font)."""
import os
d = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(d, 'tpl.html')).read()
t = t.replace('/*DATA*/', open(os.path.join(d, 'data.json')).read()).replace('/*APP*/', open(os.path.join(d, 'app.js')).read())
open(os.path.join(d, 'index.html'), 'w').write(t); print('index.html', len(t))
