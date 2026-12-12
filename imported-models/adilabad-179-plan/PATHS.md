# adilabad-179-plan: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/adilabad-179-plan/all-plans/build04.py` | = this package (same folder name) | direction-test/build.py |
| `/mnt/project-files/adilabad-179-plan/d33/d33-04/` | = this package (same folder name) | d33/d33-04/recheck/maps.py |
| `/mnt/project-files/adilabad-179-plan/d33/d33-04/map_D33-04.jpg` | = this package (same folder name) | direction-test/build.py |
| `/mnt/project-files/adilabad-179-plan/d33/d33-04/recheck/build.py` | = this package (same folder name) | d33/d33-04/state10/build.py, d33/d33-04/state10/build_s2.py |
| `/mnt/project-files/adilabad-179-plan/d33/d33-04/recheck/maps/` | = this package (same folder name) | d33/d33-04/recheck/build.py |
| `/mnt/project-files/adilabad-179-plan/d33/d33-04/state10` | = this package (same folder name) | d33/d33-04/state10/build.py, d33/d33-04/state10/build_s2.py, d33/d33-04/state10/variants.py |
| `/mnt/project-files/adilabad-computer-maps/enumerate_plans.py` | = this package (same folder name) | enum2.py, fixadb.py |
| `/mnt/project-files/adilabad-computer-maps/f20units.json` | = this package (same folder name) | adbn/vt.py, all-plans/fixbm.py, all-plans/p04.py, compare5/seatsC.py, d33/d33-02/seats.py, d33/d33-03/seats.py, d33/d33-04/state10/variants.py, d33/nirmal2.py, d33/seats.py, search.py |
| `/mnt/project-files/adilabad-computer-maps/v2023.csv` | = this package (same folder name) | adbn/vt.py, compare5/seatsC.py, d33/d33-02/seats.py, d33/d33-03/seats.py, d33/seats.py, search.py |
| `/mnt/project-files/adilabad-dashboard/data.json` | = this package (same folder name) | direction-test/core.py |
| `/mnt/project-files/adilabad-geography/data/` | = this package (same folder name) | d33/d33-04/recheck/maps.py |
| `/mnt/project-files/adilabad-geography/data/mainroads.gpkg` | = this package (same folder name) | adbn/mapsN.py, d33/d33-04/state10/build.py, d33/d33-04/state10/build_s2.py |
| `/mnt/project-files/adilabad-geography/data/pa.gpkg` | = this package (same folder name) | adbn/mapsN.py, d33/d33-04/state10/build.py, d33/d33-04/state10/build_s2.py |
| `/mnt/project-files/adilabad-geography/data/rivers.gpkg` | = this package (same folder name) | adbn/mapsN.py, d33/d33-04/state10/build.py, d33/d33-04/state10/build_s2.py |
| `/mnt/project-files/adilabad-geography/data/units.gpkg` | = this package (same folder name) | d33/d33-04/state10/cells.py, direction-test/core.py |
| `/mnt/project-files/adilabad-geography/mandal_borders.csv` | = this package (same folder name) | adbn/nat_info.py, adbn/score.py, compare5/calc.py, d33/nirmal2.py |
| `/mnt/project-files/adilabad-geography/mandal_geography.csv` | = this package (same folder name) | adbn/nat_info.py |
| `/mnt/project-files/adilabad-pc/ls2024_segments.csv` | = this package (same folder name) | adbn/vt.py, compare5/seatsC.py, d33/d33-02/seats.py, d33/d33-03/seats.py, d33/seats.py, search.py |
| `/mnt/project-files/nirmal-deep-study/mus_fix.json` | = this package (same folder name) | all-plans/plans.py, build6.py |
| `/mnt/project-files/telangana-179-statewide/c1.json` | = this package (same folder name) | d33/d33-02/build.py, d33/d33-02/pcenum.py, d33/d33-03/build.py |
| `/mnt/project-files/telangana-179-statewide/pc.json` | = this package (same folder name) | d33/d33-02/build.py, d33/d33-02/pcenum.py, d33/d33-03/build.py |
| `/tmp/` | output written by the script (no action needed) | adbn/build.py |
| `/tmp/ADBN-02.html` | output written by the script (no action needed) | adbn/pdf2.js |
| `/tmp/ADBN-03.html` | output written by the script (no action needed) | adbn/pdf3.js |
| `/tmp/a179.html` | output written by the script (no action needed) | build.py |
| `/tmp/a179b.html` | output written by the script (no action needed) | build2.py |
| `/tmp/a179c.html` | output written by the script (no action needed) | build3.py |
| `/tmp/a179d.html` | output written by the script (no action needed) | build4.py |
| `/tmp/a179e.html` | output written by the script (no action needed) | build5.py |
| `/tmp/a179f.html` | output written by the script (no action needed) | build6.py, pdf6.js |
| `/tmp/adbn01.html` | output written by the script (no action needed) | adbn/pdf.js |
| `/tmp/allplans.html` | output written by the script (no action needed) | all-plans/build.py, all-plans/build_one.py, all-plans/pdf.js |
| `/tmp/ashta/an.py` | scratch for the Ashta road check; not saved | compare5/ppt/ashta_route.py |
| `/tmp/cmp.html` | output written by the script (no action needed) | compare5/build.py, compare5/pdf.js |
| `/tmp/d33.html` | output written by the script (no action needed) | d33/build.py, d33/pdf.js |
| `/tmp/d33b.html` | output written by the script (no action needed) | d33/d33-02/build.py, d33/d33-02/pdf.js |
| `/tmp/d33c.html` | output written by the script (no action needed) | d33/d33-03/build.py, d33/d33-03/pdf.js |
| `/tmp/d5.html` | output written by the script (no action needed) | d33/d33-05/build.py |
| `/tmp/dir.html` | output written by the script (no action needed) | direction-test/build.py |
| `/tmp/dshp/D.shp` | linked by _tools/setup_paths.sh | compare5/ppt/mapsS.py |
| `/tmp/fin.html` | output written by the script (no action needed) | amr-final/build.py |
| `/tmp/k4.html` | output written by the script (no action needed) | d33/d33-04/build.py |
| `/tmp/khst.html` | output written by the script (no action needed) | all-plans/pdf_one.js |
| `/tmp/m8.html` | output written by the script (no action needed) | adb179-07-08/build.py |
| `/tmp/mav/div_kub.parquet` | Overture Maps village points (division parquet) fetched live from Overture S3 2026-11-18 release; NOT saved. The Voronoi cells built from them ARE saved as *cells.pkl. | d33/d33-04/kubeer.py, d33/d33-05/bh.py |
| `/tmp/mav/div_mam.parquet` | Overture Maps village points (division parquet) fetched live from Overture S3 2026-11-18 release; NOT saved. The Voronoi cells built from them ARE saved as *cells.pkl. | d33/d33-04/mamda.py |
| `/tmp/mav/div_tan.parquet` | Overture Maps village points (division parquet) fetched live from Overture S3 2026-11-18 release; NOT saved. The Voronoi cells built from them ARE saved as *cells.pkl. | d33/d33-05/tan.py |
| `/tmp/n56.html` | output written by the script (no action needed) | adb179-05-06/build.py |
| `/tmp/p04.html` | output written by the script (no action needed) | all-plans/build04.py, all-plans/pdf04.js |
| `/tmp/rc/cells.pkl` | output of state10/cells.py (needs /tmp/rc/div_nirmal.parquet) - not saved | d33/d33-04/state10/build.py, d33/d33-04/state10/build_s2.py, d33/d33-04/state10/cells.py, d33/d33-04/state10/graph.py |
| `/tmp/rc/div_nirmal.parquet` | Overture village points for all Nirmal; not saved. Re-download (see adilabad-geography/scripts/build.py for the Overture S3 reader) to rebuild state10/ S1/S2 variants | d33/d33-04/state10/cells.py |
| `/tmp/rc/graph.pkl` | output of state10/graph.py - not saved; rerun cells.py then graph.py | d33/d33-04/state10/beam.py, d33/d33-04/state10/graph.py, d33/d33-04/state10/sa.py |
| `/tmp/rc/mus.xlsx` | linked by _tools/setup_paths.sh | d33/d33-04/state10/build.py, d33/d33-04/state10/build_s2.py |
| `/tmp/rc/out.json` | linked by _tools/setup_paths.sh | d33/d33-04/recheck/maps.py |
| `/tmp/rc/rows.pkl` | output of state10/cells.py - not saved | d33/d33-04/state10/cells.py |
| `/tmp/rc/sa_` | state10/sa.py outputs | d33/d33-04/state10/sa.py |
| `/tmp/rc/var_` | state10/variants.py outputs | d33/d33-04/state10/variants.py |
| `/tmp/sar/division.parquet` | Overture village points for Sarangapur; saved copy: d33/d33-03/sarangapur_villages_overture.parquet | d33/d33-03/sarsplit.py |
| `/tmp/soan/division.parquet` | Overture village points for Soan; not saved; result saved as adb179-07-08/soancells.pkl | adb179-07-08/soan.py |
| `/tmp/w` | scratch/intermediate - produced by another script of this model; rerun that first | adb179-05-06/oth.py |
| `/tmp/w/a179/doc6/Adilabad_179_AMR_Full_Nirmal_Rural.pdf` | linked by _tools/setup_paths.sh | pdf6.js |
| `/tmp/w/a179/good_` | linked by _tools/setup_paths.sh | search.py |
| `/tmp/w/a179/plans_` | linked by _tools/setup_paths.sh | enum2.py |
| `/tmp/w/a179/plans_A.pkl` | linked by _tools/setup_paths.sh | adbn/runA.py |
| `/tmp/w/a179/plans_B.pkl` | linked by _tools/setup_paths.sh | adbn/nat2.py, adbn/runA.py |
| `/tmp/w/all` | linked by _tools/setup_paths.sh | adbn/build.py, adbn/seats.py, compare5/mapsC.py, compare5/ppt/mapsS.py, compare5/seatsC.py, d33/build.py, d33/d33-02/build.py, d33/d33-02/maps33.py, d33/d33-02/seats.py, d33/d33-03/build.py, d33/d33-0 |
| `/tmp/w/all/ADB179-04_Adilabad_179.pdf` | linked by _tools/setup_paths.sh | all-plans/pdf04.js |
| `/tmp/w/all/Adilabad_179_Khanapur_ST_Maps.pdf` | linked by _tools/setup_paths.sh | all-plans/pdf_one.js |
| `/tmp/w/all/Adilabad_Ummadi_Koorpulu_Maps.pdf` | linked by _tools/setup_paths.sh | all-plans/pdf.js |
| `/tmp/w/all/build04.py` | linked by _tools/setup_paths.sh | adb179-05-06/build.py, adbn/build.py, compare5/build.py, d33/build.py, d33/d33-02/build.py, d33/d33-03/build.py |
| `/tmp/w/cmp` | linked by _tools/setup_paths.sh | adb179-05-06/oth.py, adb179-07-08/build.py, adb179-07-08/soan.py, adb179-07-08/zoom.py, adb179-07-08/zoom2.py, amr-final/map13.py, compare5/build.py, compare5/ppt/mapsS.py, d33/d33-04/build.py, d33/d3 |
| `/tmp/w/cmp/Adilabad_179_5Plans_Comparison.pdf` | linked by _tools/setup_paths.sh | compare5/pdf.js |
| `/tmp/w/cmp/R.pkl` | linked by _tools/setup_paths.sh | adb179-05-06/build.py, adb179-07-08/build.py, adb179-07-08/zoom.py, adb179-07-08/zoom2.py, compare5/ppt/mapsS.py |
| `/tmp/w/d33` | d33 scratch output folder | d33/nirmal2.py |
| `/tmp/w/d33/D33-01_Adilabad_179_33districts.pdf` | d33 scratch output folder | d33/pdf.js |
| `/tmp/w/d33b/D33-02_Adilabad_179_33districts_6plus7.pdf` | d33 scratch output folder | d33/d33-02/pdf.js |
| `/tmp/w/d33c` | d33 scratch output folder | d33/d33-03/seats.py |
| `/tmp/w/d33c/D33-03_Adilabad_179_33districts_Sarangapur.pdf` | d33 scratch output folder | d33/d33-03/pdf.js |
| `/tmp/w/fin` | linked by _tools/setup_paths.sh | amr-final/map13.py |
| `/tmp/w/fin/adb13.pkl` | linked by _tools/setup_paths.sh | amr-final/build.py, amr-final/map13.py |
| `/tmp/w/fin/map_ADB13-01.jpg` | linked by _tools/setup_paths.sh | amr-final/build.py, amr-final/map13.py |
| `/tmp/w/k4` | d33-04 scratch output | d33/d33-04/build.py |
| `/tmp/w/k4/crop.jpg` | d33-04 scratch output | d33/d33-04/build.py |
| `/tmp/w/m8` | scratch | adb179-07-08/build.py |
| `/tmp/w/n4s` | linked by _tools/setup_paths.sh | d33/d33-04/corr.py, d33/d33-04/d4.py, d33/d33-04/en4.py, d33/d33-04/filt.py, d33/d33-04/kopt.py, d33/d33-04/kubeer.py, d33/d33-04/mamda.py, d33/d33-04/map4.py, d33/d33-04/pick.py, d33/d33-04/split.py |
| `/tmp/w/n4s/d4.pkl` | linked by _tools/setup_paths.sh | d33/d33-04/build.py |
| `/tmp/w/n4s/d4.py` | linked by _tools/setup_paths.sh | d33/d33-04/map4.py |
| `/tmp/w/n4s/map_D33-04.jpg` | linked by _tools/setup_paths.sh | d33/d33-04/build.py |
| `/tmp/w/n5` | linked by _tools/setup_paths.sh | d33/d33-05/bh.py, d33/d33-05/d5.py, d33/d33-05/ilp.py, d33/d33-05/ls.py, d33/d33-05/ls2.py, d33/d33-05/opt.py, d33/d33-05/tan.py |
| `/tmp/w/n5/bhcells.pkl` | linked by _tools/setup_paths.sh | d33/d33-05/bh.py |
| `/tmp/w/n5/map_D33-05.jpg` | linked by _tools/setup_paths.sh | d33/d33-05/build.py |
| `/tmp/w/n5/tancells.pkl` | linked by _tools/setup_paths.sh | d33/d33-05/tan.py |
| `/tmp/w/n56/build.py` | linked by _tools/setup_paths.sh | amr-final/build.py |
| `/tmp/w/n56/map_` | linked by _tools/setup_paths.sh | adb179-05-06/build.py |
| `/tmp/w/n78` | linked by _tools/setup_paths.sh | adb179-07-08/soan.py, adb179-07-08/zoom.py, adb179-07-08/zoom2.py |
| `/tmp/w/n78/build.py` | linked by _tools/setup_paths.sh | adb179-07-08/build.py, amr-final/build.py, d33/d33-04/build.py, d33/d33-05/build.py |
| `/tmp/w/n78/map_` | linked by _tools/setup_paths.sh | adb179-07-08/pages.py |
| `/tmp/w/n78/soancells.pkl` | linked by _tools/setup_paths.sh | compare5/seatsC.py |
| `/tmp/w/n78/zoom_` | linked by _tools/setup_paths.sh | adb179-07-08/pages.py |
| `/tmp/w/n78/zoom_soan.jpg` | linked by _tools/setup_paths.sh | adb179-07-08/pages.py |
| `/tmp/w/nat` | scratch/intermediate - produced by another script of this model; rerun that first | d33/enumd.py, d33/pick.py |
| `/tmp/w/natb` | linked by _tools/setup_paths.sh | adbn/seats.py |
| `/tmp/w/natb/ADBN-01_Adilabad_Natural.pdf` | linked by _tools/setup_paths.sh | adbn/pdf.js |
| `/tmp/w/natb/ADBN-02_Adilabad_SC_NonAdjacent.pdf` | linked by _tools/setup_paths.sh | adbn/pdf2.js |
| `/tmp/w/natb/ADBN-03_AMR_Dilawarpur_Basar.pdf` | linked by _tools/setup_paths.sh | adbn/pdf3.js |
| `/tmp/w/out/` | output written by the script (no action needed) | enum2.py, fixadb.py |
| `/tmp/w/out/adj.json` | linked by _tools/setup_paths.sh | adbn/comb.py, adbn/comb2.py, adbn/nat2.py, search.py |
| `/tmp/w/out/adj2.json` | linked by _tools/setup_paths.sh | d33/nirmal2.py, khan.py, units2.py |
| `/tmp/w/out/units.gpkg` | linked by _tools/setup_paths.sh | adbn/score.py, adbn/vt.py, compare5/seatsC.py, d33/d33-02/seats.py, d33/d33-03/seats.py, d33/seats.py, search.py, units2.py |
| `/tmp/w/out/units2.gpkg` | linked by _tools/setup_paths.sh | all-plans/plans.py, compare5/ppt/ashta_route.py, khan.py, units2.py |
| `/tmp/w/pc` | shared PC page code; copy = adb179-05-06/pcpage.py | adb179-05-06/build.py, amr-final/build.py |
| `/tmp/w/ppt` | linked by _tools/setup_paths.sh | compare5/ppt/mapsS.py |
| `/tmp/w/ppt/` | linked by _tools/setup_paths.sh | compare5/ppt/deck.js |
| `/tmp/w/ppt/ashta.pkl` | linked by _tools/setup_paths.sh | compare5/mapsC.py, compare5/ppt/ashta_map.py, compare5/ppt/ashta_route.py, compare5/ppt/mapsS.py |
| `/tmp/w/ppt/m_ashta.png` | linked by _tools/setup_paths.sh | amr-final/build.py |
| `/tmp/w/ppt/mapsS.py` | linked by _tools/setup_paths.sh | compare5/ppt/ashta_map.py |
| `/tmp/x/23177972-8a53-4d95-810c-e58fa97cd9f8.xlsx` | linked by _tools/setup_paths.sh | all-plans/mus.py, all-plans/plans.py |
| `/tmp/x/ec2f0d4e-f275-40ee-9a2c-b71ee65e2cac.xlsx` | linked by _tools/setup_paths.sh | adb179-07-08/build.py, adb179-07-08/soan.py, all-plans/mus.py, all-plans/p04.py, compare5/seatsC.py, d33/d33-03/sarsplit.py, d33/d33-04/build.py, d33/d33-04/kubeer.py, d33/d33-04/mamda.py, d33/d33-05/ |
