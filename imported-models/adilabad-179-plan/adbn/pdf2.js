const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file:///tmp/ADBN-02.html');await p.waitForTimeout(1000);
await p.pdf({path:'/tmp/w/natb/ADBN-02_Adilabad_SC_NonAdjacent.pdf',width:'297mm',height:'210mm',printBackground:true,margin:{top:0,bottom:0,left:0,right:0}});await b.close();})();
