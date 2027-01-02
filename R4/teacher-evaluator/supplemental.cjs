const {Chrome}=require('./grader/chrome_cdp.cjs'),path=require('node:path'),fs=require('node:fs');
const out=process.argv[2];(async()=>{const c=await Chrome.open('C:/Program Files/Google/Chrome/Application/chrome.exe',path.join(out,'supplemental-profile'));try{
await c.viewport(1280,800);await c.navigate(path.join(__dirname,'solution','index.html'));
await c.cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
const rec={};const shot=async(name)=>{await c.cdp.evaluate('window.scrollTo(0,0)');await c.shot(path.join(out,name+'.png'));rec[name]=await c.snapshot()};
await c.click('#station-1');await c.click('#build-b');await c.click('#station-2');await c.click('#build-a');await shot('desktop_planning');
await c.click('#start-btn');await c.click('#play-btn');await shot('desktop_wave_active');
for(let i=0;i<5;i++){if((await c.snapshot()).phase==='paused')await c.click('#tick-btn')};await shot('desktop_sort_feedback');
fs.writeFileSync(path.join(out,'SUPPLEMENTAL.json'),JSON.stringify({snapshots:rec,http:c.http,errors:c.errors,console:c.consoleErrors},null,2));
}finally{await c.close()}})().catch(e=>{console.error(e);process.exitCode=1})
