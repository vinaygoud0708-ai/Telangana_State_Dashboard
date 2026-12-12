# nirmal-sakshi-check: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/adilabad-computer-maps/f20units.json` | = this package (same folder name) | run.py |
| `/tmp/sk.html` | output written by the script (no action needed) | pdf.js, run.py |
| `/tmp/w/all` | linked by _tools/setup_paths.sh | run.py |
| `/tmp/w/all/build04.py` | linked by _tools/setup_paths.sh | run.py |
| `/tmp/w/sk` | linked by _tools/setup_paths.sh | run.py |
| `/tmp/w/sk/NRL-SK1_Sakshi_Nirmal.pdf` | linked by _tools/setup_paths.sh | pdf.js |
