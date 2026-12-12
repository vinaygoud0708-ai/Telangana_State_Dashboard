const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file:///mnt/project-files/population-growth-study/report.html');await p.waitForTimeout(1500);
await p.pdf({path:'/mnt/project-files/population-growth-study/Janabha_Perugudala_Seetla_Asamanatha.pdf',format:'A4',printBackground:true,margin:{top:'9mm',bottom:'9mm',left:'9mm',right:'9mm'}});
await p.setViewportSize({width:800,height:1200});await p.screenshot({path:'/tmp/shot.png',fullPage:true});
await b.close();})();
