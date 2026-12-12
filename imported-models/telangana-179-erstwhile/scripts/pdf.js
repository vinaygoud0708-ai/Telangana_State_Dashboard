const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file:///tmp/w/TS179-01.html');await p.waitForTimeout(1500);
await p.pdf({path:'/tmp/w/TS179-01_Telangana_179_Statewide.pdf',width:'297mm',height:'210mm',printBackground:true,margin:{top:0,bottom:0,left:0,right:0}});await b.close();})();
