# Sources: SSR-2025 final roll AC-wise (CEO Telangana), SEEEPC 2024 Vol-1 TGDT 1.1/1.3, SIR 2026 draft district table (Siasat 17 Aug 2026), MOHFW Technical Group projections (statisticstimes p95)
AC_TXT="""1,Sirpur,231455
2,Chennur (SC),196161
3,Bellampalle (SC),178586
4,Mancherial,282118
5,Asifabad (ST),229765
6,Khanapur (ST),228151
7,Adilabad,248109
8,Boath (ST),214588
9,Nirmal,261087
10,Mudhole,258406
11,Armur,214266
12,Bodhan,224941
13,Jukkal (SC),206549
14,Banswada,198939
15,Yellareddy,226145
16,Kamareddy,258223
17,Nizamabad (Urban),307524
18,Nizamabad (Rural),260676
19,Balkonda,229696
20,Koratla,248320
21,Jagtial,239160
22,Dharmapuri (SC),233323
23,Ramagundam,216389
24,Manthani,240935
25,Peddapalle,260719
26,Karimnagar,368269
27,Choppadandi (SC),236053
28,Vemulawada,228164
29,Sircilla,248440
30,Manakondur (SC),226525
31,Huzurabad,252518
32,Husnabad,251150
33,Siddipet,240142
34,Medak,220997
35,Narayankhed,237485
36,Andole (SC),252684
37,Narsapur,230355
38,Zahirabad (SC),278336
39,Sangareddy,252432
40,Patancheru,419569
41,Dubbak,201567
42,Gajwel,285516
43,Medchal,672534
44,Malkajgiri,513356
45,Quthbullapur,734155
46,Kukatpalle,486094
47,Uppal,543112
48,Ibrahimpatnam,343029
49,LB Nagar,606190
50,Maheswaram,564125
51,Rajendranagar,619158
52,Serilingampally,765982
53,Chevella (SC),274376
54,Pargi,271307
55,Vikarabad (SC),235012
56,Tandur,247836
57,Musheerabad,308839
58,Malakpet,318914
59,Amberpet,280914
60,Khairatabad,294603
61,Jubilee Hills,389972
62,Sanathnagar,254366
63,Nampally,330538
64,Karwan,365236
65,Goshamahal,277086
66,Charminar,232525
67,Chandrayangutta,354726
68,Yakutpura,366143
69,Bahadurpura,326267
70,Secunderabad,268743
71,Secunderabad Cantt (SC),255320
72,Kodangal,246696
73,Narayanpet,238800
74,Mahbubnagar,262627
75,Jadcherla,224739
76,Devarkadra,241173
77,Makthal,248170
78,Wanaparthy,275271
79,Gadwal,258499
80,Alampur (SC),241587
81,Nagarkurnool,237640
82,Achampet (SC),249796
83,Kalwakurthy,246659
84,Shadnagar,243316
85,Kollapur,241642
86,Devarakonda (ST),264522
87,Nagarjuna Sagar,237697
88,Miryalaguda,237674
89,Huzurnagar,253229
90,Kodad,247368
91,Suryapet,246539
92,Nalgonda,251491
93,Munugode,259976
94,Bhongir,222705
95,Nakrekal (SC),255419
96,Thungathurthi (SC),261497
97,Alair,238352
98,Jangaon,246106
99,Ghanpur Stn (SC),257530
100,Palakurthi,258470
101,Dornakal (ST),224833
102,Mahabubabad (ST),260859
103,Narsampet,237691
104,Parkal,223367
105,Warangal West,285251
106,Warangal East,259835
107,Wardhannapet (SC),275927
108,Bhupalpalle,278185
109,Mulug (ST),235486
110,Pinapaka (ST),205182
111,Yellandu (ST),226815
112,Khammam,324308
113,Palair,243051
114,Madhira (SC),223510
115,Wyra (ST),194738
116,Sathupalle (SC),245653
117,Kothagudem,248390
118,Aswaraopeta (ST),160629
119,Bhadrachalam (ST),154134"""
AC=[(int(a),b,int(c)) for a,b,c in (l.rsplit(',',2) for l in AC_TXT.splitlines())]
assert sum(x[2] for x in AC)==33527925
ERST=[('Adilabad',1,10,2741239),('Nizamabad',11,19,2551335),('Karimnagar',20,32,3776269),('Medak',33,42,3033288),
('Rangareddy',43,56,5296741),('Hyderabad',57,71,3943323),('Mahabubnagar',72,85,4053028),('Nalgonda',86,97,3488809),
('Warangal',98,109,3512576),('Khammam',110,119,2607066)]
assert sum(e[3] for e in ERST)==35003674
SURVEY={'Adilabad':765380,'Kumuram Bheem':557562,'Mancherial':784566,'Nirmal':744494,'Nizamabad':1613323,'Jagtial':1019322,
'Peddapalli':729409,'Jayashankar':408038,'Bhadradri Kothagudem':1036278,'Mahabubabad':804827,'Warangal':838991,'Hanumakonda':800941,
'Karimnagar':1011798,'Rajanna Sircilla':568925,'Kamareddy':1007391,'Sangareddy':1449073,'Medak':782509,'Siddipet':1031637,
'Jangaon':545682,'Yadadri Bhuvanagiri':804426,'Medchal-Malkajgiri':1077498,'GHMC':6164386,'Rangareddy':1907484,'Vikarabad':992998,
'Mahabubnagar':942185,'Jogulamba Gadwal':666945,'Wanaparthy':601540,'Nagarkurnool':862039,'Nalgonda':1604774,'Suryapet':1072895,
'Khammam':1429611,'Mulugu':294138,'Narayanpet':629694}
assert sum(SURVEY.values())==35550759
SURVEY_HH={'GHMC':2024784}
# SIR 2026 by election-district (DEO): June-2026 electors, digitised, ASDD
SIR={'Kumuram Bheem':(455596,407457),'Mancherial':(661467,546999),'Adilabad':(466784,403625),'Nirmal':(755344,642174),
'Nizamabad':(1439734,1228064),'Kamareddy':(696006,611738),'Jagtial':(721032,646294),'Peddapalli':(712157,631018),
'Karimnagar':(1089090,911988),'Rajanna Sircilla':(475694,417127),'Sangareddy':(1457436,1159158),'Medak':(453140,410204),
'Siddipet':(992967,874181),'Rangareddy':(3699743,2412652),'Vikarabad':(1017671,807374),'Medchal-Malkajgiri':(2979130,1907564),
'Hyderabad':(4736669,2795225),'Mahabubnagar':(732488,629402),'Nagarkurnool':(731632,618592),'Wanaparthy':(275570,237006),
'Jogulamba Gadwal':(503859,439934),'Nalgonda':(1516253,1357618),'Suryapet':(1008252,911945),'Yadadri Bhuvanagiri':(459943,433822),
'Jangaon':(767484,703593),'Mahabubabad':(484935,436956),'Warangal':(776953,678540),'Hanumakonda':(509014,407317),
'Jayashankar':(277882,241964),'Bhadradri Kothagudem':(996198,863413),'Khammam':(1243781,1085927),'Mulugu':(236970,209128),'Narayanpet':(495574,419214)}
assert sum(v[0] for v in SIR.values())==33826448 and sum(v[1] for v in SIR.values())==26487213
PROJ={2011:35003674,2021:37771000,2024:38317000,2026:38665000,2027:38779000,2029:39007000,2031:39220000,2036:39480000}
