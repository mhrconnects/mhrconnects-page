const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:816,height:1056},deviceScaleFactor:2});
for(const n of ['interior','cover','front']){await p.goto('file://'+__dirname+'/'+n+'.html');await p.evaluate(()=>document.fonts.ready);if(n!='front')await p.pdf({path:__dirname+'/'+n+'.pdf',preferCSSPageSize:true,printBackground:true});if(n=='front')await p.screenshot({path:__dirname+'/cover.png'})}
await b.close()})()
