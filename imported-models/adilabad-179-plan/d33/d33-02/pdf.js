const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file:///tmp/d33b.html');await p.waitForTimeout(800);
await p.pdf({path:'/tmp/w/d33b/D33-02_Adilabad_179_33districts_6plus7.pdf',width:'297mm',height:'210mm',printBackground:true,margin:{top:0,bottom:0,left:0,right:0}});await b.close();})();
