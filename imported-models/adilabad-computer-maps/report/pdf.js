const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file:///tmp/w/doc/report.html');await p.waitForTimeout(1500);
await p.pdf({path:'/tmp/w/doc/report.pdf',format:'A4',printBackground:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="font-size:8px;width:100%;text-align:center;color:#777"><span class="pageNumber"></span></div>',margin:{top:'15mm',bottom:'16mm',left:'14mm',right:'14mm'}});
await b.close();})();
