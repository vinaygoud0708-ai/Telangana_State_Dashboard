const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file:///tmp/adbm.html');await p.waitForTimeout(2000);
await p.pdf({path:'/mnt/project-files/adilabad-10-models/ADBM_Adilabad_10_Models_Summary.pdf',format:'A4',printBackground:true,margin:{top:'7mm',bottom:'7mm',left:'6mm',right:'6mm'}});
await b.close();})();
