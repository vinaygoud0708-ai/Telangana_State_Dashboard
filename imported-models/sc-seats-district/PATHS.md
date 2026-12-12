# sc-seats-district: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/nirmal-deep-study/inputs/scst.xlsx` | = this package (same folder name) | calc.py |
| `/mnt/project-files/sc-seats-district/calc.json` | = this package (same folder name) | build.py |
| `/tmp/screp.html` | output written by the script (no action needed) | build.py, pdf.js |
| `/tmp/screp.pdf` | output written by the script (no action needed) | pdf.js |
