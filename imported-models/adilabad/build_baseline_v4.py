from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.formatting.rule import FormulaRule
from openpyxl.utils import get_column_letter

OUT = "/mnt/project-files/adilabad/Adilabad_Delimitation_Baseline_v4.xlsx"
import pandas as pd
VG=pd.read_csv("mandal_scst.csv",index_col=0).rename(index={"Rebbana":"Rebbena"})
STATE_POP = 35003674
STATE_SC = 5408800
STATE_ST = 3177940

# mandal (2011 census name), 2011 pop, AC no, note
mandals = [
 ("Kouthala",50938,1,""),("Bejjur",49284,1,""),("Kagaznagar",110078,1,""),
 ("Sirpur (T)",31130,1,""),
 ("Dahegaon",34712,1,""),
 ("Chennur",54692,2,""),("Mandamarri",100109,2,"Incl. Ramakrishnapur (later separate)"),("Kotapalle",33110,2,""),
 ("Jaipur",50079,2,"Incl. Bheemaram (carved later)"),
 ("Bellampalle",80897,3,""),("Bhimini",26285,3,"Incl. Kannepally (carved later)"),("Kasipet",32749,3,""),
 ("Nennal",23534,3,""),("Vemanpalle",19532,3,""),("Tandur",32617,3,""),
 ("Mancherial",195228,4,"Incl. Naspur, Hajipur (carved later)"),("Dandepalle",49741,4,""),("Luxettipet",50674,4,""),
 ("Kerameri",30724,5,""),("Wankdi",35523,5,""),("Jainoor",31453,5,""),("Narnoor",49239,5,"Incl. Gadiguda (carved later)"),
 ("Tiryani",26410,5,""),("Rebbena",35859,5,""),("Asifabad",58511,5,""),
 ("Sirpur (U)",26097,5,"Confirmed by village-level PCA (26,097)"),
 ("Khanapur",61984,6,""),("Jannaram",52883,6,""),("Inderavelly",47506,6,""),("Utnoor",63465,6,""),("Kaddam (Peddur)",52703,6,""),
 ("Adilabad",198338,7,"Incl. Adilabad municipality; Mavala/Bheempur etc. carved later"),("Jainad",47904,7,""),("Bela",38318,7,""),
 ("Boath",48216,8,""),("Tamsi",39631,8,""),("Talamadugu",34632,8,""),("Ichoda",52840,8,""),("Bazarhathnoor",28911,8,""),
 ("Neradigonda",29633,8,""),("Gudihathnoor",30339,8,""),
 ("Nirmal",139570,9,"Incl. Nirmal municipality, Soan"),("Dilawarpur",35780,9,"Part later in Narsapur (G)"),("Laxmanchanda",36739,9,""),
 ("Mamda",32303,9,""),("Sarangapur",48820,9,""),
 ("Mudhole",55923,10,"Incl. Basar (carved later)"),("Kuntala",34190,10,"Part later in Narsapur (G)"),("Kubeer",47984,10,""),
 ("Bhainsa",89417,10,"Incl. Bhainsa municipality"),("Lokeswaram",34253,10,""),("Tanoor",39752,10,""),
]
DIST_POP, DIST_SC, DIST_ST = 2741239, 488596, 495794

# ac no, name, reservation, PC, current district(s), electors 2025, 2023 winner, party, 2023 margin, 2018 party, 2014 party
acs = [
 (1,"Sirpur","GEN","Adilabad (ST)","Kumaram Bheem Asifabad",231455,"Palvai Harish Babu","BJP",3088,"TRS","BSP"),
 (2,"Chennur","SC","Peddapalli (SC)","Mancherial",196161,"G. Vivekanand","INC",37515,"TRS","TRS"),
 (3,"Bellampalli","SC","Peddapalli (SC)","Mancherial",178586,"Gaddam Vinod","INC",36878,"TRS","TRS"),
 (4,"Mancherial","GEN","Peddapalli (SC)","Mancherial",282118,"Kokkirala Premsagar Rao","INC",66116,"TRS","TRS"),
 (5,"Asifabad","ST","Adilabad (ST)","Kumaram Bheem Asifabad / Adilabad",229765,"Kova Laxmi","BRS",22810,"INC","TRS"),
 (6,"Khanapur","ST","Adilabad (ST)","Nirmal / Mancherial / Adilabad",228151,"Vedma Bhojju","INC",4702,"TRS","TRS"),
 (7,"Adilabad","GEN","Adilabad (ST)","Adilabad",248109,"Payal Shankar","BJP",6692,"TRS","TRS"),
 (8,"Boath","ST","Adilabad (ST)","Adilabad",214588,"Anil Jadhav","BRS",None,"TRS","TRS"),
 (9,"Nirmal","GEN","Adilabad (ST)","Nirmal",261087,"Alleti Maheshwar Reddy","BJP",50703,"TRS","BSP"),
 (10,"Mudhole","GEN","Adilabad (ST)","Nirmal",258406,"Rama Rao Pawar","BJP",23999,"TRS","INC"),
]
# Peddapalli PC segments outside Adilabad (Karimnagar)
ped_other = [(22,"Dharmapuri","SC","Jagtial",233323),(23,"Ramagundam","GEN","Peddapalli",216389),
             (24,"Manthani","GEN","Peddapalli",240935),(25,"Peddapalle","GEN","Peddapalli",260719)]

H = Font(bold=True, color="FFFFFF"); HF = PatternFill("solid", fgColor="1F3864")
EST = PatternFill("solid", fgColor="FFF2CC"); GAP = PatternFill("solid", fgColor="F8CBAD")
RED = PatternFill("solid", fgColor="F4B084"); GRN = PatternFill("solid", fgColor="C6EFCE")
def head(ws, row, cols):
    for i,c in enumerate(cols,1):
        x = ws.cell(row=row, column=i, value=c); x.font=H; x.fill=HF
        x.alignment=Alignment(wrap_text=True, vertical="top")
def widths(ws, w):
    for i,v in enumerate(w,1): ws.column_dimensions[get_column_letter(i)].width=v

wb = Workbook()
# ---------- Parameters ----------
P = wb.active; P.title="Parameters"
P["A1"]="Parameters (edit the yellow cells; every sheet recalculates)"; P["A1"].font=Font(bold=True,size=13)
rows=[("Telangana population, Census 2011",STATE_POP,"Census 2011 (post-2014 boundary, excl. 7 Polavaram mandals)"),
      ("Telangana SC population 2011",STATE_SC,"Census 2011 PCA via citypopulation.de"),
      ("Telangana ST population 2011",STATE_ST,"Census 2011 PCA via citypopulation.de"),
      ("Current assembly seats",119,"Delimitation Order 2008"),
      ("Current Lok Sabha seats",17,"Delimitation Order 2008"),
      ("Scenario assembly seats",153,"AP Reorganisation Act 2014, s.26(1)"),
      ("Tolerance band (±)",0.10,"Working norm for this analysis"),
      ("Erstwhile Adilabad population 2011",DIST_POP,"Census 2011 PCA via villageinfo.in"),
      ("Erstwhile Adilabad SC 2011",DIST_SC,"Census 2011 PCA via villageinfo.in"),
      ("Erstwhile Adilabad ST 2011",DIST_ST,"Census 2011 PCA via villageinfo.in")]
head(P,3,["Parameter","Value","Source"])
for i,(a,b,c) in enumerate(rows,4):
    P.cell(row=i,column=1,value=a); x=P.cell(row=i,column=2,value=b); x.fill=EST
    x.number_format = "0%" if isinstance(b,float) else "#,##0"
    P.cell(row=i,column=3,value=c)
r=len(rows)+5
P.cell(row=r,column=1,value="Derived").font=Font(bold=True)
der=[("Assembly quota, 119 seats","=B4/B7"),("Lok Sabha quota, 17 seats","=B4/B8"),
     ("Assembly quota, 153 seats","=B4/B9"),("State SC share","=B5/B4"),("State ST share","=B6/B4"),
     ("Adilabad SC share","=B12/B11"),("Adilabad ST share","=B13/B11"),
     ("Adilabad seat entitlement at 119","=B11/B4*B7"),("Adilabad seat entitlement at 153","=B11/B4*B9")]
for i,(a,f) in enumerate(der,r+1):
    P.cell(row=i,column=1,value=a); x=P.cell(row=i,column=2,value=f)
    x.number_format = "0.00%" if "share" in a else ("0.00" if "entitlement" in a else "#,##0")
# names
Q119="Parameters!$B$16"; QLS="Parameters!$B$17"; Q153="Parameters!$B$18"; TOL="Parameters!$B$10"
widths(P,[40,16,70])

# ---------- Mandal map ----------
M = wb.create_sheet("Mandal_to_AC")
head(M,1,["Mandal (Census 2011 sub-district)","Population 2011","AC no","AC name","SC pop 2011","ST pop 2011","Note"])
acname={a[0]:a[1] for a in acs}
for i,(m,p,a,n) in enumerate(mandals,2):
    v=VG.loc[m]; p=int(v["Total Population"])
    M.cell(row=i,column=1,value=m); M.cell(row=i,column=2,value=p).number_format="#,##0"
    M.cell(row=i,column=3,value=a); M.cell(row=i,column=4,value=acname[a])
    M.cell(row=i,column=5,value=int(v["SC Population"])).number_format="#,##0"
    M.cell(row=i,column=6,value=int(v["ST Population"])).number_format="#,##0"
    M.cell(row=i,column=7,value=n)
    if n.startswith(("ASSUMPTION","ESTIMATE")):
        for c in (1,2,7): M.cell(row=i,column=c).fill=EST
last=len(mandals)+1
t=last+1
M.cell(row=t,column=1,value="Sum of mandals").font=Font(bold=True)
M.cell(row=t,column=2,value=f"=SUM(B2:B{last})").number_format="#,##0"
M.cell(row=t+1,column=1,value="District total (PCA)"); M.cell(row=t+1,column=2,value="=Parameters!B11").number_format="#,##0"
M.cell(row=t+2,column=1,value="Difference"); M.cell(row=t+2,column=2,value=f"=B{t}-B{t+1}").number_format="#,##0"
M.cell(row=t+4,column=1,value="Population, SC, ST = sum of 1,739 village/town PCA rows (project file nirmal-census-review/..._V2_corrected.xlsx), by 2011 parent mandal. Devapur CT counted in Kasipet (Bellampalli SC). Narsapur (G) villages counted in their 2011 parents (Kuntala→Mudhole, Dilawarpur→Nirmal).")
for c,f in [(5,f"=SUM(E2:E{last})"),(6,f"=SUM(F2:F{last})")]: M.cell(row=t,column=c,value=f).number_format="#,##0"
M.cell(row=t+1,column=5,value="=Parameters!B12").number_format="#,##0"; M.cell(row=t+1,column=6,value="=Parameters!B13").number_format="#,##0"
M.cell(row=t+2,column=5,value=f"=E{t}-E{t+1}").number_format="#,##0"; M.cell(row=t+2,column=6,value=f"=F{t}-F{t+1}").number_format="#,##0"
widths(M,[30,16,8,14,14,14,70]); M.freeze_panes="A2"

# ---------- AC baseline ----------
A = wb.create_sheet("AC_Baseline")
cols=["AC no","AC name","Reserved","Lok Sabha seat","Current district(s)","Mandals (2011)","Population 2011",
      "Deviation vs 119-seat quota","Flag (±10%)","SC pop 2011","SC %","ST pop 2011","ST %",
      "Electors 2025 (SSR final)","Electors / population","Deviation vs 153-seat quota","Seats-worth at 153"]
head(A,1,cols); A.row_dimensions[1].height=45
for i,a in enumerate(acs,2):
    no,nm,res,pc,dist,el=a[:6]
    A.cell(row=i,column=1,value=no); A.cell(row=i,column=2,value=nm); A.cell(row=i,column=3,value=res)
    A.cell(row=i,column=4,value=pc); A.cell(row=i,column=5,value=dist)
    A.cell(row=i,column=6,value=f"=COUNTIF(Mandal_to_AC!$C$2:$C${last},A{i})")
    A.cell(row=i,column=7,value=f"=SUMIF(Mandal_to_AC!$C$2:$C${last},A{i},Mandal_to_AC!$B$2:$B${last})").number_format="#,##0"
    A.cell(row=i,column=8,value=f"=G{i}/{Q119}-1").number_format="+0.0%;-0.0%"
    A.cell(row=i,column=9,value=f'=IF(ABS(H{i})>{TOL},IF(H{i}>0,"OVER","UNDER"),"ok")')
    A.cell(row=i,column=10,value=f'=IF(COUNTIFS(Mandal_to_AC!$C$2:$C${last},A{i},Mandal_to_AC!$E$2:$E${last},"<>")=0,"data gap",SUMIF(Mandal_to_AC!$C$2:$C${last},A{i},Mandal_to_AC!$E$2:$E${last}))').number_format="#,##0"
    A.cell(row=i,column=11,value=f'=IFERROR(J{i}/G{i},"gap")').number_format="0.0%"
    A.cell(row=i,column=12,value=f'=IF(COUNTIFS(Mandal_to_AC!$C$2:$C${last},A{i},Mandal_to_AC!$F$2:$F${last},"<>")=0,"data gap",SUMIF(Mandal_to_AC!$C$2:$C${last},A{i},Mandal_to_AC!$F$2:$F${last}))').number_format="#,##0"
    A.cell(row=i,column=13,value=f'=IFERROR(L{i}/G{i},"gap")').number_format="0.0%"
    A.cell(row=i,column=14,value=el).number_format="#,##0"
    A.cell(row=i,column=15,value=f"=N{i}/G{i}").number_format="0.00"
    A.cell(row=i,column=16,value=f"=G{i}/{Q153}-1").number_format="+0.0%;-0.0%"
    A.cell(row=i,column=17,value=f"=G{i}/{Q153}").number_format="0.00"
n=len(acs)+1; tr=n+1
A.cell(row=tr,column=2,value="Erstwhile Adilabad").font=Font(bold=True)
for c,f in [(6,f"=SUM(F2:F{n})"),(7,f"=SUM(G2:G{n})"),(14,f"=SUM(N2:N{n})"),(17,f"=SUM(Q2:Q{n})")]:
    x=A.cell(row=tr,column=c,value=f); x.font=Font(bold=True); x.number_format="#,##0" if c!=17 else "0.00"
A.cell(row=tr,column=8,value=f"=G{tr}/{n-1}/{Q119}-1").number_format="+0.0%;-0.0%"
A.cell(row=tr,column=15,value=f"=N{tr}/G{tr}").number_format="0.00"
A.cell(row=tr+2,column=1,value="Columns H and I: (AC population ÷ state average 119-seat quota) − 1. Row 'Erstwhile Adilabad' col H = average AC size in the district vs state quota.")
A.cell(row=tr+3,column=1,value="SC/ST from village-level Census 2011 PCA. ST-share and SC-share ranks within the district in columns R–S (1 = highest).")
for c,f in [(10,f"=SUM(J2:J{n})"),(12,f"=SUM(L2:L{n})")]: A.cell(row=tr,column=c,value=f).number_format="#,##0"
A.cell(row=tr,column=11,value=f"=J{tr}/G{tr}").number_format="0.0%"; A.cell(row=tr,column=13,value=f"=L{tr}/G{tr}").number_format="0.0%"
for i in range(2,n+1):
    A.cell(row=i,column=18,value=f"=RANK(K{i},$K$2:$K${n})"); A.cell(row=i,column=19,value=f"=RANK(M{i},$M$2:$M${n})")
for c,h in [(18,"SC-share rank"),(19,"ST-share rank")]:
    x=A.cell(row=1,column=c,value=h); x.font=H; x.fill=HF
A.conditional_formatting.add(f"I2:I{n}",FormulaRule(formula=[f'I2<>"ok"'],fill=RED))
A.conditional_formatting.add(f"I2:I{n}",FormulaRule(formula=[f'I2="ok"'],fill=GRN))
widths(A,[6,14,9,16,30,9,14,13,10,12,8,12,8,14,11,13,11]); A.freeze_panes="C2"

# ---------- PC baseline ----------
C = wb.create_sheet("PC_Baseline")
head(C,1,["Lok Sabha seat","AC no","AC name","Reserved","Population 2011","Basis","Electors 2025"])
r=2
for a in acs:
    if a[3].startswith("Adilabad"):
        C.cell(row=r,column=1,value="Adilabad (ST)"); C.cell(row=r,column=2,value=a[0]); C.cell(row=r,column=3,value=a[1]); C.cell(row=r,column=4,value=a[2])
        C.cell(row=r,column=5,value=f"=INDEX(AC_Baseline!$G$2:$G${n},MATCH(B{r},AC_Baseline!$A$2:$A${n},0))").number_format="#,##0"
        C.cell(row=r,column=6,value="Census 2011 mandal sum"); C.cell(row=r,column=7,value=a[5]).number_format="#,##0"; r+=1
adl_end=r-1
C.cell(row=r,column=1,value="Adilabad (ST) total").font=Font(bold=True)
C.cell(row=r,column=5,value=f"=SUM(E2:E{adl_end})").number_format="#,##0"
C.cell(row=r,column=6,value=f"=E{r}/{QLS}-1").number_format="+0.0%;-0.0%"
C.cell(row=r,column=7,value=f"=SUM(G2:G{adl_end})").number_format="#,##0"
C.cell(row=r,column=8,value="← col F = deviation vs 17-seat LS quota")
adl_tot=r; r+=2
ps=r
for a in acs:
    if a[3].startswith("Peddapalli"):
        C.cell(row=r,column=1,value="Peddapalli (SC)"); C.cell(row=r,column=2,value=a[0]); C.cell(row=r,column=3,value=a[1]); C.cell(row=r,column=4,value=a[2])
        C.cell(row=r,column=5,value=f"=INDEX(AC_Baseline!$G$2:$G${n},MATCH(B{r},AC_Baseline!$A$2:$A${n},0))").number_format="#,##0"
        C.cell(row=r,column=6,value="Census 2011 mandal sum"); C.cell(row=r,column=7,value=a[5]).number_format="#,##0"; r+=1
for no,nm,res,dist,el in ped_other:
    C.cell(row=r,column=1,value="Peddapalli (SC)"); C.cell(row=r,column=2,value=no); C.cell(row=r,column=3,value=nm); C.cell(row=r,column=4,value=res)
    x=C.cell(row=r,column=5,value=f"=ROUND(G{r}*AC_Baseline!$G${tr}/AC_Baseline!$N${tr},-2)"); x.number_format="#,##0"; x.fill=EST
    C.cell(row=r,column=6,value="ESTIMATE: 2025 electors × Adilabad pop/elector ratio (Karimnagar mandal data pending)").fill=EST
    C.cell(row=r,column=7,value=el).number_format="#,##0"; r+=1
pe=r-1
C.cell(row=r,column=1,value="Peddapalli (SC) total").font=Font(bold=True)
C.cell(row=r,column=5,value=f"=SUM(E{ps}:E{pe})").number_format="#,##0"
C.cell(row=r,column=6,value=f"=E{r}/{QLS}-1").number_format="+0.0%;-0.0%"
C.cell(row=r,column=7,value=f"=SUM(G{ps}:G{pe})").number_format="#,##0"
C.cell(row=r,column=8,value="← partly estimated")
C.cell(row=r+2,column=1,value="Lok Sabha quota (17 seats):"); C.cell(row=r+2,column=5,value=f"={QLS}").number_format="#,##0"
widths(C,[22,7,14,9,15,60,14,30])

# ---------- Scenario 153 ----------
S = wb.create_sheet("Scenario_153")
S["A1"]="SUPERSEDED by Scenario_182 — 153-seat scenario on Census 2011 (s.26 AP Reorganisation Act), kept for reference"; S["A1"].font=Font(bold=True,size=13)
S["A2"]="Apportionment by current (post-2016) districts carved from erstwhile Adilabad, largest-remainder method. Delimitation Commissions usually keep ACs inside district boundaries, so this is the most likely way seats are distributed."
head(S,4,["District (current)","Population 2011","Current ACs (mostly within)","Exact quotas at 119","Exact quotas at 153","Floor","Remainder","Rank of remainder","Seats at 153 (LR)","Change vs today"])
dists=[("Adilabad",708972,2,"Adilabad, Boath"),("Nirmal",709418,3,"Nirmal, Mudhole, Khanapur"),
       ("Mancherial",802130,3,"Mancherial, Chennur, Bellampalli"),("Kumaram Bheem Asifabad",520719,2,"Sirpur, Asifabad")]
for i,(d,p,c,_) in enumerate(dists,5):
    S.cell(row=i,column=1,value=d); x=S.cell(row=i,column=2,value=p); x.number_format="#,##0"
    S.cell(row=i,column=3,value=c)
    S.cell(row=i,column=4,value=f"=B{i}/{Q119}").number_format="0.00"
    S.cell(row=i,column=5,value=f"=B{i}/{Q153}").number_format="0.00"
    S.cell(row=i,column=6,value=f"=INT(E{i})")
    S.cell(row=i,column=7,value=f"=E{i}-F{i}").number_format="0.00"
    S.cell(row=i,column=8,value=f"=RANK(G{i},$G$5:$G$8)")
    S.cell(row=i,column=9,value=f"=F{i}+IF(H{i}<=ROUND($E$9,0)-SUM($F$5:$F$8),1,0)")
    S.cell(row=i,column=10,value=f"=I{i}-C{i}").number_format="+0;-0;0"
S.cell(row=9,column=1,value="Erstwhile Adilabad").font=Font(bold=True)
for c,f,fmt in [(2,"=SUM(B5:B8)","#,##0"),(3,"=SUM(C5:C8)","0"),(4,"=SUM(D5:D8)","0.00"),(5,"=SUM(E5:E8)","0.00"),(9,"=SUM(I5:I8)","0"),(10,"=I9-C9","+0;-0;0")]:
    x=S.cell(row=9,column=c,value=f); x.number_format=fmt; x.font=Font(bold=True)
S["A10"]="Check vs PCA district total:"; S["B10"]="=B9-Parameters!B11"; S["B10"].number_format="#,##0"
for c in range(1,11):
    S.cell(row=5,column=c);
S["A12"]="District 2011 populations: citypopulation.de (current boundaries); Adilabad = PCA district total minus the other three (matches Telangana Today's 7.08 lakh). Current-AC column is approximate because Khanapur and Asifabad straddle district lines."
S["A12"].fill=EST

S["A14"]="Reserved seats at 153 (state level, Art. 332 proportionality)"; S["A14"].font=Font(bold=True)
head(S,15,["Category","State share 2011","Seats today (of 119)","Seats at 153 (rounded)","Change"])
S["A16"]="SC"; S["B16"]="=Parameters!B19"; S["C16"]=19; S["D16"]=f"=ROUND(B16*Parameters!B9,0)"; S["E16"]="=D16-C16"
S["A17"]="ST"; S["B17"]="=Parameters!B20"; S["C17"]=12; S["D17"]=f"=ROUND(B17*Parameters!B9,0)"; S["E17"]="=D17-C17"
for c in ("B16","B17"): S[c].number_format="0.00%"
for c in ("E16","E17"): S[c].number_format="+0;-0;0"
S["A19"]="Adilabad-level reservation pressure (indicative only; actual allocation ranks ACs statewide by SC/ST share)"; S["A19"].font=Font(bold=True)
head(S,20,["Category","Adilabad share 2011","Pro-rata seats of Adilabad's 153-entitlement","Reserved today in Adilabad","Read-out"])
S["A21"]="SC"; S["B21"]="=Parameters!B21"; S["C21"]="=B21*E9"; S["D21"]=2; S["E21"]="Chennur, Bellampalli"
S["A22"]="ST"; S["B22"]="=Parameters!B22"; S["C22"]="=B22*E9"; S["D22"]=3; S["E22"]="Asifabad, Khanapur, Boath (ST seats concentrated in the Agency belt)"
for c in ("B21","B22"): S[c].number_format="0.00%"
for c in ("C21","C22"): S[c].number_format="0.00"
S["A24"]="Note: Telangana Today (11 Apr 2026) speculates 5 new seats for erstwhile Adilabad (10→15), i.e. a ~50% rise. That implies ~178 seats statewide, not 153. On s.26's 153 and Census 2011, the district's entitlement is ~12."
S["A24"].fill=EST
widths(S,[26,15,14,14,14,8,11,10,14,12])

# ---------- Elections ----------
E = wb.create_sheet("Elections_AC")
head(E,1,["AC no","AC name","Reserved","2014 winner party","2018 winner party","2023 winner","2023 party","2023 margin (votes)","Note"])
for i,a in enumerate(acs,2):
    E.cell(row=i,column=1,value=a[0]); E.cell(row=i,column=2,value=a[1]); E.cell(row=i,column=3,value=a[2])
    E.cell(row=i,column=4,value=a[10]); E.cell(row=i,column=5,value=a[9]); E.cell(row=i,column=6,value=a[6]); E.cell(row=i,column=7,value=a[7])
    E.cell(row=i,column=8,value=a[8]).number_format="#,##0"
    if a[7]=="BJP":
        for c in range(1,9): E.cell(row=i,column=c).fill=PatternFill("solid",fgColor="FCE4D6")
E.cell(row=2,column=9,value="Wikipedia prints 3,008; vote totals give 3,088")
E.cell(row=9,column=9,value="2023 margin not in source; Boath 2018 winner conflicting on Wikipedia (factbook: Rathod Bapu Rao, TRS)")
E.cell(row=4,column=9,value="2014 winner as per Wikipedia; 2018 winner TRS (name blank in source)")
E.cell(row=13,column=1,value="Source: Wikipedia AC pages, cross-checked with Indiastat factbook samples (2018). To be replaced with ECI Form 20 / statistical reports in the Form 20 workstream.")
widths(E,[6,14,9,14,14,26,9,14,70])

# ---------- Assumptions & gaps ----------
G = wb.create_sheet("Assumptions_Gaps")
head(G,1,["#","Type","Item","Impact","What closes it"])
items=[
 ("Assumption","AC = whole 2011 mandals. Mandal lists taken from current Wikipedia AC pages and the Indiastat factbook panchayat lists, mapped back to 2011 mandals (new mandals such as Naspur, Hajipur, Bheemaram, Kannepally, Lingapur, Gadiguda, Soan, Basar, Penchikalpet, Chintalamanepally folded into their 2011 parent).","Low: 2008 Order for Adilabad uses whole mandals; partial units (Narsapur-G) arose only after 2016.","Verify against the Delimitation Order 2008 schedule text for Andhra Pradesh (ACs 1–10)."),
 ("Resolved","Sirpur (T) = 31,130 and Sirpur (U) = 26,097 confirmed by village-level PCA.","—","—"),
 ("Resolved","SC/ST by mandal and AC filled from village-level PCA (1,739 rows) in nirmal-census-review/Nirmal_District_2011_census_roundup_V2_corrected.xlsx; totals reconcile to district PCA (SC 488,596, ST 495,794).","—","Spot-check against the official DCHB Part B when available."),
 ("Estimate","Peddapalli LS: the four Karimnagar-side segments (Dharmapuri, Ramagundam, Manthani, Peddapalle) estimated as 2025 electors × Adilabad's 2011-pop-per-2025-elector ratio.","Medium; Ramagundam is urban/industrial and may differ.","Mandal populations for erstwhile Karimnagar (next district in the plan)."),
 ("Superseded","153-seat scenario distributes seats by current districts (largest remainder), on Census 2011. A fresh delimitation would likely use the first census after 2026 (2027 Census), which would change everything.","High: legal basis. Art. 170(3) proviso freezes readjustment until the first census after 2026; s.26 of the AP Reorganisation Act is 'subject to' Art. 170.","Track any amendment / Delimitation Act notification."),
 ("Estimate","Scenario_182: district electors estimated by spreading AC electors over villages by 2011 population (AC lines cross district lines in Khanapur, Asifabad, Sirpur).","Low–medium (Mancherial sits at the band floor).","Polling-station-wise SSR electors mapped to mandals."),
 ("Caveat","Electors 2025 vs 2011 population ratio is a roll-health and growth indicator, not a population measure.","Low","—"),
 ("Note","Bellampalle and Kasipet mandal totals differ by 1,883 between villageinfo.in and the village file (Devapur CT allocation); village file used. AC totals unchanged.","Low","—"),
]
for i,(t,a,b,c) in enumerate(items,2):
    for j,v in enumerate([i-1,t,a,b,c],1):
        x=G.cell(row=i,column=j,value=v); x.alignment=Alignment(wrap_text=True,vertical="top")
    G.cell(row=i,column=2).fill = GRN if t=="Resolved" else EST
widths(G,[4,12,80,40,50])

# ---------- Sources ----------
R = wb.create_sheet("Sources")
head(R,1,["Source","Used for"])
src=[("/mnt/project-files/nirmal-census-review/Nirmal_District_2011_census_roundup_V2_corrected.xlsx","Village/town-level Census 2011 PCA (pop, SC, ST) for all 1,739 units of erstwhile Adilabad"),("https://villageinfo.in/telangana/adilabad.html","Census 2011 district totals (pop, SC, ST) and 51 mandal populations"),
     ("https://www.citypopulation.de/en/india/admin/36__telangana/","State SC/ST 2011; current-district 2011 populations"),
     ("https://ceotelangana.nic.in/epicstatus/Electors%20Summary%20-%20SSR-2025_Final_Rolls.pdf","AC electors, SSR 2025 final roll"),
     ("https://en.wikipedia.org/wiki/Sirpur_Assembly_constituency (and the other 9 AC pages)","Mandal composition, 2014/2018/2023 results"),
     ("https://www.indiastatpublications.com/pdf_Samples/assembly_factbook/Telangana/Adilabad/Sirpur-Assembly-Factbook.pdf (and 5 others)","Panchayat/mandal lists, 2018 results, village counts"),
     ("https://www.census2011.co.in/data/district/118-adilabad-andhra-pradesh.html","Mandal list with Census sub-district codes (52 mandals)"),
     ("https://telanganatoday.com/erstwhile-adilabad-set-for-five-new-assembly-constituencies-under-2029-delimitation","Press speculation on new Adilabad seats (11 Apr 2026)")]
for i,(u,w) in enumerate(src,2):
    R.cell(row=i,column=1,value=u); R.cell(row=i,column=2,value=w)
widths(R,[110,70])


# ---------- Scenario 182 ----------
X = wb.create_sheet("Scenario_182", 1)
X["A1"]="182 ACs / 26 PCs scenario (client planning basis, 3 Dec 2026)"; X["A1"].font=Font(bold=True,size=13)
X["A2"]="MAIN READING = ±10% band (rows 15–19). Upward-only reading (1.95–2.145 lakh) in rows 38+. Band applies to ACs only; PCs = 7 whole ACs each, no voter band. Rules: each AC ≈ target electors ± tolerance; no AC crosses a current district boundary. Feasible seats per district = every n with min ≤ electors/n ≤ max."
prm=[("Target electors per AC",195000),("Tolerance (±)",0.10),("State ACs",182),("State PCs",26),("State electors, SSR 2025 final",33527925)]
for i,(a,b) in enumerate(prm,4):
    X.cell(row=i,column=1,value=a); c=X.cell(row=i,column=2,value=b); c.fill=EST; c.number_format="0%" if isinstance(b,float) else "#,##0"
X["A9"]="Lower bound"; X["B9"]="=B4*(1-B5)"; X["A10"]="Upper bound"; X["B10"]="=B4*(1+B5)"
X["A11"]="Implied state electors (target × ACs)"; X["B11"]="=B4*B6"
X["A12"]="Gap vs 2025 roll"; X["B12"]="=B11/B8-1"; X["B12"].number_format="+0.0%"
for c in ("B9","B10","B11"): X[c].number_format="#,##0"
head(X,14,["Current district","Electors 2025 (est.)","Population 2011","Exact seats at target","Min feasible n","Max feasible n","Seats (feasible)","Avg electors per AC","Within band?","Current ACs (approx.)","Change","SC % 2011","ST % 2011","Pop-based seats (2011, 182)"])
import csv
rows=list(csv.DictReader(open("dist182.csv")))
nm={"Adilabad":("Adilabad",2),"Asifabad":("Kumaram Bheem Asifabad",2),"Mancherial":("Mancherial",3),"Nirmal Dist":("Nirmal",3)}
for i,r in enumerate(rows,15):
    dn,cur=nm[r["dist"]]
    X.cell(row=i,column=1,value=dn)
    c=X.cell(row=i,column=2,value=round(float(r["el"]))); c.number_format="#,##0"; c.fill=EST
    X.cell(row=i,column=3,value=int(float(r["Total Population"]))).number_format="#,##0"
    X.cell(row=i,column=4,value=f"=B{i}/$B$4").number_format="0.00"
    X.cell(row=i,column=5,value=f"=ROUNDUP(B{i}/$B$10,0)")
    X.cell(row=i,column=6,value=f"=ROUNDDOWN(B{i}/$B$9,0)")
    X.cell(row=i,column=7,value=f'=IF(E{i}<=F{i},IF(E{i}=F{i},E{i},ROUND(D{i},0)),"none: "&F{i}&"/"&E{i})')
    X.cell(row=i,column=8,value=f'=IFERROR(B{i}/G{i},"-")').number_format="#,##0"
    X.cell(row=i,column=9,value=f'=IFERROR(IF(AND(H{i}>=$B$9,H{i}<=$B$10),"yes","NO"),"-")')
    X.cell(row=i,column=10,value=cur)
    X.cell(row=i,column=11,value=f'=IFERROR(G{i}-J{i},"-")').number_format="+0;-0;0"
    X.cell(row=i,column=12,value=float(r["SC Population"])/float(r["Total Population"])).number_format="0.0%"
    X.cell(row=i,column=13,value=float(r["ST Population"])/float(r["Total Population"])).number_format="0.0%"
    X.cell(row=i,column=14,value=f"=C{i}/(Parameters!$B$4/$B$6)").number_format="0.00"
X["A19"]="Erstwhile Adilabad"; X["A19"].font=Font(bold=True)
for c,f,fm in [(2,"=SUM(B15:B18)","#,##0"),(3,"=SUM(C15:C18)","#,##0"),(4,"=SUM(D15:D18)","0.00"),(7,"=SUM(G15:G18)","0"),(10,"=SUM(J15:J18)","0"),(11,"=G19-J19","+0;-0;0"),(14,"=SUM(N15:N18)","0.00")]:
    x=X.cell(row=19,column=c,value=f); x.number_format=fm; x.font=Font(bold=True)
X.conditional_formatting.add("I15:I18",FormulaRule(formula=['I15="NO"'],fill=RED))
X["A21"]="Cross-checks"; X["A21"].font=Font(bold=True)
X["A22"]="Seats if quota = 2025 roll ÷ 182 (state-share basis)"; X["B22"]="=B19/(B8/B6)"; X["B22"].number_format="0.00"
X["A23"]="Seats if quota = 2011 population ÷ 182"; X["B23"]="=N19"; X["B23"].number_format="0.00"
X["A24"]="PCs worth (seats ÷ 7 ACs per PC)"; X["B24"]="=G19/(B6/B7)"; X["B24"].number_format="0.00"
X["A26"]="Reserved seats at 182 (Art. 330/332 proportionality on Census 2011)"; X["A26"].font=Font(bold=True)
head(X,27,["Category","State share 2011","Seats today (119)","Seats at 182","Change","Adilabad share","Pro-rata of Adilabad's seats","Reserved in Adilabad today"])
X["A28"]="SC"; X["B28"]="=Parameters!B19"; X["C28"]=19; X["D28"]="=ROUND(B28*$B$6,0)"; X["E28"]="=D28-C28"; X["F28"]="=Parameters!B21"; X["G28"]="=F28*G19"; X["H28"]=2
X["A29"]="ST"; X["B29"]="=Parameters!B20"; X["C29"]=12; X["D29"]="=ROUND(B29*$B$6,0)"; X["E29"]="=D29-C29"; X["F29"]="=Parameters!B22"; X["G29"]="=F29*G19"; X["H29"]=3
X["A30"]="SC (Lok Sabha)"; X["B30"]="=Parameters!B19"; X["C30"]=3; X["D30"]="=ROUND(B30*$B$7,0)"; X["E30"]="=D30-C30"
X["A31"]="ST (Lok Sabha)"; X["B31"]="=Parameters!B20"; X["C31"]=2; X["D31"]="=ROUND(B31*$B$7,0)"; X["E31"]="=D31-C31"
for r in range(28,32):
    for c in ("B","F"): X[f"{c}{r}"].number_format="0.0%"
    X[f"E{r}"].number_format="+0;-0;0"; X[f"G{r}"].number_format="0.00"
notes=["Electors by current district are ESTIMATES: each AC's SSR-2025 electors spread over its villages pro rata to 2011 population, then summed by district (Khanapur, Asifabad and Sirpur straddle district lines). Replace with polling-station electors by mandal for an exact figure.",
"Target 1.95 lakh × 182 = 3.55 crore electors, about 6% above the 2025 roll (3.35 crore). If the Commission instead uses roll ÷ 182 (≈1.84 lakh), Adilabad's entitlement rises to ~12.6.",
"Mancherial is the tight case: 4 seats average ~1.76 lakh, just above the 1.755 lakh floor; 3 seats would be ~2.35 lakh, above the ceiling. Any roll deletion there could break the band.",
"Lok Sabha: 12 ACs ≈ 1.7 PCs at 7 ACs per PC. PCs can cross district lines, so expect one Adilabad–Nirmal PC and one Mancherial–Asifabad PC (press reports Mancherial as a new PC HQ), each topped up with ACs from neighbouring districts."]
for i,t in enumerate(notes,33):
    X.cell(row=i,column=1,value=t).alignment=Alignment(wrap_text=False)

X["A38"]="Alternative reading: upward-only band (target to target × (1+tolerance))"; X["A38"].font=Font(bold=True)
X["A39"]="Lower bound"; X["B39"]="=B4"; X["A40"]="Upper bound"; X["B40"]="=B10"
for c in ("B39","B40"): X[c].number_format="#,##0"
head(X,42,["Current district","Electors 2025 (est.)","Min feasible n","Max feasible n","Seats (feasible)","Avg electors at n=3","Avg at n=4","Read-out"])
for k,i in enumerate(range(43,47)):
    r=15+k
    X.cell(row=i,column=1,value=f"=A{r}"); X.cell(row=i,column=2,value=f"=B{r}").number_format="#,##0"
    X.cell(row=i,column=3,value=f"=ROUNDUP(B{i}/$B$40,0)"); X.cell(row=i,column=4,value=f"=ROUNDDOWN(B{i}/$B$39,0)")
    X.cell(row=i,column=5,value=f'=IF(C{i}<=D{i},C{i},"NONE")')
    X.cell(row=i,column=6,value=f"=B{i}/3").number_format="#,##0"; X.cell(row=i,column=7,value=f"=B{i}/4").number_format="#,##0"
    X.cell(row=i,column=8,value=f'=IF(E{i}="NONE","No whole number of seats fits inside the district: band must be relaxed or district line crossed","ok")')
X.conditional_formatting.add("E43:E46",FormulaRule(formula=['E43="NONE"'],fill=RED))
X["A47"]="Erstwhile Adilabad (feasible districts only)"; X["E47"]='=SUM(E43:E46)'
X["A48"]="Under the upward-only reading Mancherial fits neither 3 seats (~2.35 lakh, over ceiling) nor 4 (~1.76 lakh, under 1.95 lakh). The Commission would have to relax the band there; 4 seats is the more likely outcome, giving 12 overall."
widths(X,[44,16,14,12,10,10,12,14,10,12,8,9,9,14])

wb.move_sheet("AC_Baseline",-(len(wb.sheetnames)-1))
wb.save(OUT); print(OUT)
