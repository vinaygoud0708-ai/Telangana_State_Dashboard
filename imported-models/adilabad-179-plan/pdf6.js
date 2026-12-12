const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file:///tmp/a179f.html');await p.waitForTimeout(1500);
await p.pdf({path:'/tmp/w/a179/doc6/Adilabad_179_AMR_Full_Nirmal_Rural.pdf',format:'A4',printBackground:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="font-size:8px;width:100%;text-align:center;color:#777"><span class="pageNumber"></span></div>',margin:{top:'10mm',bottom:'12mm',left:'11mm',right:'11mm'}});
await b.close();})();
