const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+process.env.OUTD+'report.html');await p.waitForTimeout(1500);
await p.pdf({path:''+process.env.OUTD+'report.pdf',format:'A4',printBackground:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="font-size:8px;width:100%;text-align:center;color:#777">Nirmal District Delimitation · Preliminary Study · Confidential &nbsp;|&nbsp; <span class="pageNumber"></span> / <span class="totalPages"></span></div>',margin:{top:'10mm',bottom:'12mm',left:'11mm',right:'11mm'}});
await b.close();})();
