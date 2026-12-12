const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file:///tmp/w/p21/land.html');await p.waitForTimeout(1500);
await p.pdf({path:'/tmp/w/p21/land.pdf',format:'A4',landscape:true,printBackground:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="font-size:8px;width:100%;text-align:center;color:#777"><span class="pageNumber"></span></div>',margin:{top:'9mm',bottom:'10mm',left:'10mm',right:'10mm'}});
await b.close();})();
