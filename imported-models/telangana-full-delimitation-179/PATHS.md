# telangana-full-delimitation-179: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/telangana-179-erstwhile/adj.json` | = this package (same folder name) | engine.py |
| `/mnt/project-files/telangana-179-erstwhile/units.gpkg` | = this package (same folder name) | engine.py, fmap.py |
| `/tmp/fd/C.pkl` | linked by _tools/setup_paths.sh | assign3.py |
| `/tmp/fd/e_` | linked by _tools/setup_paths.sh | enumx.py |
| `/tmp/fd/fd_hyd.png` | linked by _tools/setup_paths.sh | rep.py |
| `/tmp/fd/fd_state.png` | linked by _tools/setup_paths.sh | rep.py |
| `/tmp/fd/s_` | linked by _tools/setup_paths.sh | engine.py |
| `/tmp/fd/seatsU.json` | linked by _tools/setup_paths.sh | assign3.py, enumx.py |
| `/tmp/fd/sol_` | linked by _tools/setup_paths.sh | assign3.py |
| `/tmp/pc/build.py` | linked by _tools/setup_paths.sh | rep.py |
| `/tmp/pc/draft.json` | linked by _tools/setup_paths.sh | rep.py |
| `/tmp/pc/draft179.json` | linked by _tools/setup_paths.sh | engine.py |
