# seats-179-vs-182: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/sc-seats-district/calc.json` | = this package (same folder name) | b.py, c.py |
| `/tmp/n/note.html` | output written by the script (no action needed) | b.py, pdf.js |
| `/tmp/n/note.pdf` | output written by the script (no action needed) | pdf.js |
