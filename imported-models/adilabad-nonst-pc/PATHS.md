# adilabad-nonst-pc: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/telangana-179-erstwhile/units.gpkg` | = this package (same folder name) | build.py, maps.py, v2/build2.py, v2/maps2.py, xl.py |
| `/mnt/project-files/telangana-full-delimitation-179/final.json` | = this package (same folder name) | build.py, combos/combos.py, maps.py, regroup.py, v2/build2.py, v2/maps2.py, v2/regroup2.py, xl.py |
| `/tmp/w/adj.json` | linked by _tools/setup_paths.sh | regroup.py, v2/regroup2.py |
| `/tmp/w/doc.html` | output written by the script (no action needed) | build.py |
| `/tmp/w/doc2.html` | output written by the script (no action needed) | v2/build2.py |
| `/tmp/w/map2_east.jpg` | output written by the script (no action needed) | v2/build2.py |
| `/tmp/w/map2_north.jpg` | output written by the script (no action needed) | v2/build2.py |
| `/tmp/w/map2_state.jpg` | output written by the script (no action needed) | v2/build2.py |
| `/tmp/w/map_north.jpg` | output written by the script (no action needed) | build.py |
| `/tmp/w/map_state.jpg` | output written by the script (no action needed) | build.py |
| `/tmp/w/new.json` | output of adilabad-nonst-pc/regroup.py (copy saved as new.json) | regroup.py |
| `/tmp/w/new2.json` | output of v2/regroup2.py (saved as v2/new2.json) | v2/regroup2.py |
| `/tmp/w/one.html` | html output | combos/onepage.py |
