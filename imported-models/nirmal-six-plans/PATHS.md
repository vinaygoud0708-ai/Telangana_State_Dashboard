# nirmal-six-plans: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/adilabad-computer-maps/f20units.json` | = this package (same folder name) | data6.py |
| `/mnt/project-files/nirmal-six-plans` | = this package (same folder name) | build6.py, chk.py, extrep.py, maps6.py, one6.py, score90.py, top15.py |
| `/mnt/project-files/nirmal-six-plans/t15.css` | = this package (same folder name) | extrep.py, one6.py, top15.py |
| `/tmp/w/ext/` | nirmal-six-plans extrep scratch | extrep.py |
| `/tmp/w/nd7.txt` | pdftotext -layout nirmal-deep-study/Nirmal_Delimitation_Deep_Study_v7.pdf /tmp/w/nd7.txt | parse90.py |
| `/tmp/w/shp/M.shp` | linked by _tools/setup_paths.sh | chk.py, maps6.py, qm7.py, score90.py, top15.py |
| `/tmp/w/six/` | linked by _tools/setup_paths.sh | build6.py, maps6.py |
| `/tmp/w/six/report.html` | linked by _tools/setup_paths.sh | pdf.js |
| `/tmp/w/six/report.pdf` | linked by _tools/setup_paths.sh | pdf.js |
| `/tmp/w/t15/` | linked by _tools/setup_paths.sh | top15.py |
| `/tmp/w/t15/plans90.json` | linked by _tools/setup_paths.sh | parse90.py, score90.py |
| `/tmp/w/t15/report.html` | linked by _tools/setup_paths.sh | pdf15.js |
| `/tmp/w/t15/report.pdf` | linked by _tools/setup_paths.sh | pdf15.js |
| `/tmp/w/t15/scored.json` | linked by _tools/setup_paths.sh | score90.py |
| `/tmp/w/t15/user7.jpg` | linked by _tools/setup_paths.sh | qm7.py |
