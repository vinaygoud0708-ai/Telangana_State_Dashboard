# Telangana dashboard: data audit

Census 2011 population 35,003,674 across 10,923 village / urban-area polygons, 621 mandals, 33 districts and 119 ACs.

## What was checked

- Every polygon population sums to the Census 2011 Telangana total (35,003,674); all 10,603 coded polygons were compared with the Census 2011 PCA frame.
- ECI 2023 Form-21 PDF parsed for all 119 ACs; candidate votes reconcile with votes polled in every AC, and agree with the supplied CSV (electors, votes, winner, runner-up, margin).
- SSR-2025 CSV checked line by line against the CEO Telangana PDF; male + female + TG + service = total in every AC.
- Muslim population (Census 2011, by tahsil): exact for 457 tahsils, 90 ACs, 12 districts and 209 mandals. Never estimated.
- AC populations from village data are usable for 93 of 119 ACs. The rest are city ACs built from municipal wards (GHMC, Warangal, Nizamabad) where one city polygon covers several ACs or is tagged to a neighbour.
- The 10 Adilabad-region ACs match the corrected Adilabad dashboard exactly (population and Muslim figures).

## Notes by category

### AC assignment (30)

| Severity | Where | Found | Now | Evidence |
|---|---|---|---|---|
| high | Waghapur (569002), Adilabad tahsil | GIS tag boath-st | adilabad | Delimitation Order 2008: whole tahsil belongs to that AC (Adilabad audit) |
| high | Gowri (569263),  tahsil | GIS tag adilabad | asifabad-st | Delimitation Order 2008: whole tahsil belongs to that AC (Adilabad audit) |
| high | Balanagar (Balanagar, Medchal Malkajgiri), 179,590 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Begumpet (Balanagar, Medchal Malkajgiri), 21,871 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Fathe Nagar (Balanagar, Medchal Malkajgiri), 41,373 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Hydernagar (Kukatpally, Medchal Malkajgiri), 87,393 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Kukatpally (Kukatpally, Medchal Malkajgiri), 114,457 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Moosapet (Kukatpally, Medchal Malkajgiri), 52,236 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Old Bowenpally (Balanagar, Medchal Malkajgiri), 71,076 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Allapur (Kukatpally, Medchal Malkajgiri), 0 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Baghabambari (Kukatpally, Medchal Malkajgiri), 0 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Bobbuguda (Balanagar, Medchal Malkajgiri), 0 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Ferozguda (Balanagar, Medchal Malkajgiri), 0 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Hasmathpet (Balanagar, Medchal Malkajgiri), 0 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Shamshiguda (Kukatpally, Medchal Malkajgiri), 0 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Musheerabad (Musheerabad, Hyderabad), 347,861 people | One urban polygon covers parts of 3 ACs: Musheerabad, Sanathnagar, Secunderabad | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Bahadurpura (Bahadurpura, Hyderabad), 468,158 people | One urban polygon covers parts of 2 ACs: Charminar, Bahadurpura | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Saidabad (Saidabad, Hyderabad), 345,722 people | One urban polygon covers parts of 2 ACs: Yakutpura, Malakpet | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Asifnagar (Asifnagar, Hyderabad), 442,229 people | One urban polygon covers parts of 3 ACs: Nampally, Karwan, Goshamahal | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Himayatnagar (Himayatnagar, Hyderabad), 108,062 people | One urban polygon covers parts of 3 ACs: Musheerabad, Amberpet, Khairatabad | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Shaikpet (Shaikpet, Hyderabad), 250,932 people | One urban polygon covers parts of 4 ACs: Khairatabad, Jubilee Hills, Nampally, Karwan | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Khairatabad (Khairatabad, Hyderabad), 271,385 people | One urban polygon covers parts of 3 ACs: Khairatabad, Jubilee Hills, Sanathnagar | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Maredpally (Maredpally, Hyderabad), 172,542 people | One urban polygon covers parts of 2 ACs: Secunderabad, Secunderabad Cantt. (SC) | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Tirumalgiri (Tirumalgiri, Hyderabad), 217,910 people | One urban polygon covers parts of 2 ACs: Sanathnagar, Secunderabad Cantt. (SC) | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Amberpet (Amberpet, Hyderabad), 153,558 people | One urban polygon covers parts of 2 ACs: Malakpet, Amberpet | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Nampally (Nampally, Hyderabad), 189,378 people | One urban polygon covers parts of 3 ACs: Khairatabad, Nampally, Goshamahal | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Ammerpet (Ammerpet, Hyderabad), 59,070 people | One urban polygon covers parts of 2 ACs: Jubilee Hills, Sanathnagar | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Secunderabad (Secunderabad, Hyderabad), 135,370 people | One urban polygon covers parts of 3 ACs: Musheerabad, Sanathnagar, Secunderabad Cantt. (SC) | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Charminar (Charminar, Hyderabad), 237,594 people | One urban polygon covers parts of 2 ACs: Yakutpura, Malakpet | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |
| high | Zinkalawada (Balanagar, Medchal Malkajgiri), 0 people | One urban polygon covers parts of 2 ACs: Kukatpalle, Serilingampally | Not split: counted in no single AC (no ward-level Census data to divide it) | GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon |

### AC population (26)

| Severity | Where | Found | Now | Evidence |
|---|---|---|---|---|
| high | Nizamabad (Urban) | Village-sum population 162,179 | Marked as not reliable; no deviation computed | 2011 population 162,179 vs 307,524 electors in 2025 (ratio 0.53) points to city polygons tagged to a neighbouring AC |
| high | Nizamabad (Rural) | Village-sum population 471,754 | Marked as not reliable; no deviation computed | 2011 population 471,754 vs 260,676 electors in 2025 (ratio 1.81) points to city polygons tagged to a neighbouring AC |
| high | Quthbullapur | Village-sum population 494,996 | Marked as not reliable; no deviation computed | 2011 population 494,996 vs 734,155 electors in 2025 (ratio 0.67) points to city polygons tagged to a neighbouring AC |
| high | Kukatpalle | Village-sum population 0 | Marked as not reliable; no deviation computed | 14 shared city polygon(s) with 567,996 people cannot be divided between ACs |
| high | Uppal | Village-sum population 404,857 | Marked as not reliable; no deviation computed | 2011 population 404,857 vs 543,112 electors in 2025 (ratio 0.75) points to city polygons tagged to a neighbouring AC |
| high | Lal Bahadur Nagar | Village-sum population 369,034 | Marked as not reliable; no deviation computed | 2011 population 369,034 vs 606,190 electors in 2025 (ratio 0.61) points to city polygons tagged to a neighbouring AC |
| high | Maheswaram | Village-sum population 299,682 | Marked as not reliable; no deviation computed | 2011 population 299,682 vs 564,125 electors in 2025 (ratio 0.53) points to city polygons tagged to a neighbouring AC |
| high | Rajendranagar | Village-sum population 374,990 | Marked as not reliable; no deviation computed | 2011 population 374,990 vs 619,158 electors in 2025 (ratio 0.61) points to city polygons tagged to a neighbouring AC |
| high | Serilingampally | Village-sum population 309,320 | Marked as not reliable; no deviation computed | 14 shared city polygon(s) with 567,996 people cannot be divided between ACs |
| high | Musheerabad | Village-sum population 0 | Marked as not reliable; no deviation computed | 3 shared city polygon(s) with 591,293 people cannot be divided between ACs |
| high | Malakpet | Village-sum population 0 | Marked as not reliable; no deviation computed | 3 shared city polygon(s) with 736,874 people cannot be divided between ACs |
| high | Amberpet | Village-sum population 0 | Marked as not reliable; no deviation computed | 2 shared city polygon(s) with 261,620 people cannot be divided between ACs |
| high | Khairatabad | Village-sum population 0 | Marked as not reliable; no deviation computed | 4 shared city polygon(s) with 819,757 people cannot be divided between ACs |
| high | Jubilee Hills | Village-sum population 0 | Marked as not reliable; no deviation computed | 3 shared city polygon(s) with 581,387 people cannot be divided between ACs |
| high | Sanathnagar | Village-sum population 0 | Marked as not reliable; no deviation computed | 5 shared city polygon(s) with 1,031,596 people cannot be divided between ACs |
| high | Nampally | Village-sum population 0 | Marked as not reliable; no deviation computed | 3 shared city polygon(s) with 882,539 people cannot be divided between ACs |
| high | Karwan | Village-sum population 213,359 | Marked as not reliable; no deviation computed | 2 shared city polygon(s) with 693,161 people cannot be divided between ACs |
| high | Goshamahal | Village-sum population 0 | Marked as not reliable; no deviation computed | 2 shared city polygon(s) with 631,607 people cannot be divided between ACs |
| high | Charminar | Village-sum population 0 | Marked as not reliable; no deviation computed | 1 shared city polygon(s) with 468,158 people cannot be divided between ACs |
| high | Yakutpura | Village-sum population 0 | Marked as not reliable; no deviation computed | 2 shared city polygon(s) with 583,316 people cannot be divided between ACs |
| high | Bahadurpura | Village-sum population 0 | Marked as not reliable; no deviation computed | 1 shared city polygon(s) with 468,158 people cannot be divided between ACs |
| high | Secunderabad | Village-sum population 0 | Marked as not reliable; no deviation computed | 2 shared city polygon(s) with 520,403 people cannot be divided between ACs |
| high | Secunderabad Cantt. (SC) | Village-sum population 0 | Marked as not reliable; no deviation computed | 3 shared city polygon(s) with 525,822 people cannot be divided between ACs |
| high | Warangal West | Village-sum population 124,465 | Marked as not reliable; no deviation computed | 2011 population 124,465 vs 285,251 electors in 2025 (ratio 0.44) points to city polygons tagged to a neighbouring AC |
| high | Warangal East | Village-sum population 19,110 | Marked as not reliable; no deviation computed | 2011 population 19,110 vs 259,835 electors in 2025 (ratio 0.07) points to city polygons tagged to a neighbouring AC |
| high | Waradhanapet (SC) | Village-sum population 787,025 | Marked as not reliable; no deviation computed | 2011 population 787,025 vs 275,927 electors in 2025 (ratio 2.85) points to city polygons tagged to a neighbouring AC |

### Muslim population (7)

| Severity | Where | Found | Now | Evidence |
|---|---|---|---|---|
| low | Bhadrachalam tahsil (Khammam) | Part of the tahsil (38,961 people) went to Andhra Pradesh (Polavaram) | Not used (Muslim split unknown) | Census 2011 frame, change_status TRANSFERRED_TO_AP_POLAVARAM |
| low | Burgampahad tahsil (Khammam) | Part of the tahsil (7,502 people) went to Andhra Pradesh (Polavaram) | Not used (Muslim split unknown) | Census 2011 frame, change_status TRANSFERRED_TO_AP_POLAVARAM |
| low | Kunavaram tahsil (Khammam) | Part of the tahsil (26,245 people) went to Andhra Pradesh (Polavaram) | Not used (Muslim split unknown) | Census 2011 frame, change_status TRANSFERRED_TO_AP_POLAVARAM |
| low | Chintur tahsil (Khammam) | Part of the tahsil (40,725 people) went to Andhra Pradesh (Polavaram) | Not used (Muslim split unknown) | Census 2011 frame, change_status TRANSFERRED_TO_AP_POLAVARAM |
| low | Vararamachandrapuram tahsil (Khammam) | Part of the tahsil (25,597 people) went to Andhra Pradesh (Polavaram) | Not used (Muslim split unknown) | Census 2011 frame, change_status TRANSFERRED_TO_AP_POLAVARAM |
| low | Velairpadu tahsil (Khammam) | Part of the tahsil (22,882 people) went to Andhra Pradesh (Polavaram) | Not used (Muslim split unknown) | Census 2011 frame, change_status TRANSFERRED_TO_AP_POLAVARAM |
| low | Kukunoor tahsil (Khammam) | Part of the tahsil (28,392 people) went to Andhra Pradesh (Polavaram) | Not used (Muslim split unknown) | Census 2011 frame, change_status TRANSFERRED_TO_AP_POLAVARAM |

### Census frame (2)

| Severity | Where | Found | Now | Evidence |
|---|---|---|---|---|
| info | 9 village polygons | Polygon population differs from the single Census 2011 village of the same code | Kept the polygon figure: it is the 2011 population re-cut to the current village / urban boundary | State totals agree exactly (35,003,674 in both). The differences come from towns, outgrowths and merged villages being re-cut into today's polygons (net 415,058 moved into coded polygons). |
| info | 107 Census 2011 units with no polygon of their own | 11,045,371 people (mostly towns and GHMC parts) | Counted inside the current urban-area polygon that contains them | TGRAC urban polygons carry these populations; totals reconcile to the person |

### AC assignment (check) (1)

| Severity | Where | Found | Now | Evidence |
|---|---|---|---|---|
| medium | Rangayapalle (UI) (576116), Lingal tahsil, 0 people | GIS tags it kollapur while the rest of the tahsil is achampet-sc | Kept the GIS tag (not changed) | May be a legitimate village-level split in the Delimitation Order 2008; verify before relying on AC totals |
