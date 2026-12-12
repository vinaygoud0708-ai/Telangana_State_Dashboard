# present-constituencies: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/telangana-179-erstwhile/units.gpkg` | = this package (same folder name) | cur.py |
| `/tmp/w/ac2008.gpkg` | scratch/intermediate - produced by another script of this model; rerun that first | cur.py, curdoc.py |
| `/tmp/w/ac2008_ts.gpkg` | linked by _tools/setup_paths.sh | cur.py, erstwhile/erst.py |
| `/tmp/w/ac_nd.json` | linked by _tools/setup_paths.sh | erstwhile/erdoc.py, erstwhile/erst.py |
| `/tmp/w/cur.html` | output written by the script (no action needed) | curdoc.py |
| `/tmp/w/cur_ac.jpg` | output written by the script (no action needed) | curdoc.py |
| `/tmp/w/cur_d` | map outputs | curdoc.py |
| `/tmp/w/cur_pc.jpg` | output written by the script (no action needed) | curdoc.py |
| `/tmp/w/el.txt` | linked by _tools/setup_paths.sh | erstwhile/erst.py |
| `/tmp/w/er.html` | output written by the script (no action needed) | erstwhile/erdoc.py |
| `/tmp/w/er_ac.csv` | linked by _tools/setup_paths.sh | erstwhile/erdoc.py, erstwhile/erst.py |
| `/tmp/w/er_d` | map outputs | erstwhile/erdoc.py |
| `/tmp/w/er_s1.jpg` | output written by the script (no action needed) | erstwhile/erdoc.py |
| `/tmp/w/er_s2.jpg` | output written by the script (no action needed) | erstwhile/erdoc.py |
| `/tmp/w/er_s3.jpg` | output written by the script (no action needed) | erstwhile/erdoc.py |
| `/tmp/w/nd33.gpkg` | linked by _tools/setup_paths.sh | erstwhile/erst.py |
