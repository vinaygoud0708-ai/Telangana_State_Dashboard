const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file:///tmp/n/note.html');await p.waitForTimeout(1500);
await p.pdf({path:'/tmp/n/note.pdf',format:'A4',printBackground:true,margin:{top:'7mm',bottom:'7mm',left:'8mm',right:'8mm'}});
await b.close();})();
