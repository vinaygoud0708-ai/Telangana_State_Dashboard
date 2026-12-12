# pc26-commission-method: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/sc-seats-district/calc.json` | = this package (same folder name) | d179.py, draft.py, draft2.py, res.py |
| `/mnt/project-files/telangana-179-erstwhile/units.gpkg` | = this package (same folder name) | adj.py, d179.py, map.py, map179.py, map2.py, st.py |
| `/tmp/pc/map_TSPC179-01.png` | linked by _tools/setup_paths.sh | build179.py |
| `/tmp/pc/map_TSPC26-01.png` | linked by _tools/setup_paths.sh | build.py |
| `/tmp/pc/map_TSPC26-02.png` | linked by _tools/setup_paths.sh | build2.py |
| `/tmp/pc/report.html` | linked by _tools/setup_paths.sh | build.py |
