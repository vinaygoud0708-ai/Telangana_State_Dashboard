#!/usr/bin/env bash
# Recreate the working paths the original scripts expect.
#
# The models were built in a Linux sandbox where:
#   * the shared project folder was mounted at /mnt/project-files   (= this imported-models/ folder)
#   * user uploads lived under /tmp/x, /tmp/up, /tmp/w/up2 ...       (= _shared-data/)
#   * each model was run from a scratch folder such as /tmp/w/cmp    (= its folder here)
#
# This script links all of those paths to the files in this package so most scripts run unchanged.
# Usage (Linux/macOS, needs write access to /tmp; /mnt link needs sudo or use the --rewrite option):
#   bash _tools/setup_paths.sh                # link /tmp paths (+ /mnt/project-files if allowed)
#   bash _tools/setup_paths.sh --rewrite      # ALSO rewrite '/mnt/project-files' inside every .py/.js to this folder
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SD="$ROOT/_shared-data"
# ln_ SRC DEST : make DEST a symlink to SRC. Never deletes a real folder; replaces only old links/files.
ln_() { mkdir -p "$(dirname "$2")"
  if [ -L "$2" ] || [ -f "$2" ]; then rm -f "$2"; elif [ -d "$2" ]; then echo "skip $2 (real folder exists)"; return 0; fi
  ln -s "$1" "$2"; }

# 1. project folder
if [ "${1:-}" = "--rewrite" ]; then
  grep -rl "/mnt/project-files" --include=*.py --include=*.js "$ROOT" | grep -v "_tools/" | while read -r f; do
    sed -i.bak "s#/mnt/project-files#$ROOT#g" "$f" && rm -f "$f.bak"; done
  echo "rewrote /mnt/project-files -> $ROOT"
elif [ -e /mnt/project-files ] || [ -L /mnt/project-files ]; then echo "NOTE: /mnt/project-files already exists; left untouched (use --rewrite instead)"
elif [ -w /mnt ]; then mkdir -p /mnt && ln -s "$ROOT" /mnt/project-files
else echo "NOTE: cannot create /mnt/project-files (no permission). Run: sudo ln -s '$ROOT' /mnt/project-files   or re-run with --rewrite"; fi

# 2. raw inputs (user uploads)
ln_ "$SD/census/Telangana_2011_Census_V1.xlsx"                    /tmp/up/c.xlsx
ln_ "$SD/census/Nirmal_District_2011_census_roundup_V1_upload.xlsx" /tmp/x/ec2f0d4e-f275-40ee-9a2c-b71ee65e2cac.xlsx
ln_ "$SD/form20/Nirmal_District_Census_Exercise_2026.xlsx"        /tmp/x/23177972-8a53-4d95-810c-e58fa97cd9f8.xlsx
ln_ "$SD/form20/Nirmal_District_Census_Exercise_2026.xlsx"        /tmp/x/mus.xlsx
ln_ "$SD/form20/Nirmal_District_Census_Exercise_2026.xlsx"        /tmp/rc/mus.xlsx
ln_ "$SD/caste/Nirmal_voter_caste_subcaste.xlsx"                  /tmp/w/up2/caste.xlsx
ln_ "$SD/census/Telangana_33_district_SC_ST_2011.xlsx"            /tmp/w/up2/scst.xlsx
ln_ "$SD/census/Telangana_33_district_SC_ST_2011.xlsx"            /tmp/w/up/a.xlsx
for d in /tmp/w/data /tmp/w/shp /tmp/geo/m; do
  for e in shp shx dbf prj cpg; do ln_ "$SD/shapefiles/Mandal_Telangana.$e" "$d/M.$e"; done; done
for d in /tmp/w/data /tmp/dshp; do
  for e in shp shx dbf prj; do ln_ "$SD/shapefiles/TS_District_Boundary_33_FINAL.$e" "$d/D.$e"; done; done

# 3. derived intermediates (rebuilt 12 Dec 2026, see _shared-data/derived/README.md)
mkdir -p /tmp/w/out /tmp/d /tmp/rc
for f in units.gpkg units2.gpkg adj.json adj2.json; do ln_ "$SD/derived/$f" "/tmp/w/out/$f"; done
ln_ "$SD/derived/newmandal.csv"              /tmp/d/newmandal.csv
ln_ "$SD/derived/newmandal.csv"              /tmp/w/newmandal.csv
ln_ "$SD/derived/d33-04_recheck_out.json"    /tmp/rc/out.json
ln_ "$ROOT/adilabad-dashboard/data.json"     /tmp/d/data.json
ln_ "$ROOT/adilabad-computer-maps/f20units.json" /tmp/w/out/f20units.json
ln_ "$ROOT/adilabad-computer-maps/results.json"  /tmp/w/out/results.json
ln_ "$ROOT/nirmal-deep-study"             /tmp/w/nd

# 4. scratch working folders -> model folders
ln_ "$ROOT/adilabad-179-plan/all-plans"      /tmp/w/all
ln_ "$ROOT/adilabad-179-plan/compare5"       /tmp/w/cmp
ln_ "$ROOT/adilabad-179-plan/compare5/ppt"   /tmp/w/ppt
ln_ "$ROOT/adilabad-179-plan/adbn"           /tmp/w/natb
ln_ "$ROOT/adilabad-179-plan/adbn"           /tmp/w/nat
ln_ "$ROOT/adilabad-179-plan/adb179-05-06"   /tmp/w/n56
ln_ "$ROOT/adilabad-179-plan/adb179-07-08"   /tmp/w/n78
ln_ "$ROOT/adilabad-179-plan/amr-final"      /tmp/w/fin
ln_ "$ROOT/adilabad-179-plan/d33/d33-04"     /tmp/w/n4s
ln_ "$ROOT/adilabad-179-plan/d33/d33-05"     /tmp/w/n5
ln_ "$ROOT/adilabad-179-plan"                /tmp/w/a179
ln_ "$ROOT/nirmal-plan21"                    /tmp/w/p21
ln_ "$ROOT/nirmal-six-plans"                 /tmp/w/t15
ln_ "$ROOT/nirmal-six-plans"                 /tmp/w/six
ln_ "$ROOT/nirmal-sakshi-check"              /tmp/w/sk
ln_ "$ROOT/telangana-179-erstwhile/scripts"  /tmp/s
ln_ "$ROOT/telangana-full-delimitation-179"  /tmp/fd
ln_ "$ROOT/pc26-commission-method"           /tmp/pc
# telangana-179-erstwhile kept its main files directly in /tmp/w
for f in units.gpkg adj.json final.json acs.gpkg adb04.json; do ln_ "$ROOT/telangana-179-erstwhile/$f" "/tmp/w/$f"; done
ln_ "$ROOT/telangana-179-erstwhile/ghmc_ward_2011.txt" /tmp/w/ward2011.txt
for f in a2_units.pkl a3_rank_a.pkl a3_rank_b.pkl; do ln_ "$ROOT/telangana-179-erstwhile/scripts/amr4/$f" "/tmp/w/$f"; done
ln_ "$ROOT/present-constituencies/ac2008_ts.gpkg"          /tmp/w/ac2008_ts.gpkg
ln_ "$ROOT/present-constituencies/erstwhile/ac_nd.json"    /tmp/w/ac_nd.json
ln_ "$ROOT/present-constituencies/erstwhile/er_ac.csv"     /tmp/w/er_ac.csv
ln_ "$ROOT/present-constituencies/erstwhile/nd33.gpkg"     /tmp/w/nd33.gpkg
ln_ "$ROOT/present-constituencies/erstwhile/el.txt"        /tmp/w/el.txt
echo "done. Paths still NOT covered are listed per model in each model's PATHS.md"
