# pc-editor: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/tmp/rc/out.json` | linked by _tools/setup_paths.sh | build_data.py |
| `/tmp/w/cmp` | linked by _tools/setup_paths.sh | build_data.py |
