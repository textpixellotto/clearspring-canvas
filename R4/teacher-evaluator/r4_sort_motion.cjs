'use strict';
const {Chrome,sleep}=require('./grader/chrome_cdp.cjs'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
(async()=>{const out=process.argv[2];fs.mkdirSync(out);const c=await Chrome.open('C:/Program Files/Google/Chrome/Application/chrome.exe',path.join(out,'private-profile'));const fspec=[];try{
await c.viewport(1280,800);await c.navigate(path.join(__dirname,'solution','index.html'));
await c.cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
await c.click('#station-1');await c.click('#build-b');await c.click('#station-2');await c.click('#build-a');await c.click('#start-btn');
for(let i=0;i<50;i++){if((await c.snapshot()).globalTick===1)break;await sleep(15)}
const when=Date.now();
for(let k=0;k<10;k++){const q=await c.cdp.evaluate('({s:ClearSpringUI.snapshot(),png:document.querySelector("#board").toDataURL("image/png")})');if(q.s.globalTick!==1)break;
const sort=q.s.events.find(e=>e.type==='sort'&&e.globalTick===1);assert.ok(sort);assert.equal(sort.color,'B');assert.equal(sort.slot,'P1');assert.equal(q.s.sorted,1);const file='sort_motion_'+String(k).padStart(2,'0')+'.png',buf=Buffer.from(q.png.split(',')[1],'base64');fs.writeFileSync(path.join(out,file),buf);fspec.push({file,sha256:crypto.createHash('sha256').update(buf).digest('hex'),elapsedMs:Date.now()-when,sort,sorted:q.s.sorted,points:q.s.points});await sleep(38)}
assert.ok(fspec.length>=5);assert.equal(new Set(fspec.map(x=>x.sha256)).size,fspec.length);assert.deepEqual([c.http.length,c.errors.length,c.consoleErrors.length],[0,0,0]);
fs.writeFileSync(path.join(out,'SORT_MOTION.json'),JSON.stringify({scope:'Actual same-tick classified bead motion captured from R4 final Canvas, core event unchanged',frames:fspec},null,2));console.log('PASS',fspec.length,'same-tick sort motion frames');
}finally{await c.close()}})().catch(e=>{console.error(e);process.exitCode=1});
