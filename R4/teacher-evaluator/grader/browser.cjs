'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url');
const {Chrome,sleep}=require('./chrome_cdp.cjs');
const root=path.resolve(__dirname,'..'),entry=path.join(root,'solution','index.html'),out=path.resolve(process.argv[2]||'');
if(!process.argv[2])throw Error('usage node grader/browser.cjs NEW_OUTPUT_DIR [chrome.exe]');fs.mkdirSync(out);
const exe=process.argv[3]||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),files=['solution/index.html','solution/ui.js','solution/model.js','solution/levels.js','solution/style.css','tests.html','model-tests.js'];
const before=Object.fromEntries(files.map(f=>[f,hash(path.join(root,f))]));
let report={scope:'R2 developer-run actual offline Chrome/CDP; never official buyer approval',tests:[],source_sha256:before,screenshots:[],routes:[]},c;
const sum=s=>[s.phase,s.generated,s.sorted,s.leaked,s.clarity,s.points,s.completedWaves];
async function snap(){return await c.snapshot()}
async function photo(name){const file=name+'.png';await c.cdp.evaluate('window.scrollTo(0,0)');await c.shot(path.join(out,file));report.screenshots.push({file,sha256:hash(path.join(out,file))})}
async function run(name,fn){try{let details=await fn();report.tests.push({name,pass:true,details});console.log('PASS',name)}catch(e){report.tests.push({name,pass:false,error:String(e.message||e)});console.log('FAIL',name,e.message)}}
async function select(n,touch=false){const r=await c.rr('#board'),lay=await c.layout(),b=lay.stations[n-1];await c.at(r.x+(b.x+b.w/2)*r.w/lay.w,r.y+(b.y+b.h/2)*r.h/lay.h,touch);}
async function build(n,col,touch=false){await select(n,touch);await c.click('#build-'+col.toLowerCase(),touch)}
async function upgrade(n,touch=false){await c.click('#station-'+n,touch);await c.click('#upgrade-btn',touch)}
async function start(touch=false){await c.click('#start-btn',touch);await c.click('#play-btn',touch);assert.equal((await snap()).phase,'paused','must pause before automatic tick')}
async function wave(key=false,touch=false){await start(touch);if(key){await c.cdp.evaluate('document.querySelector("#board").focus()')}let i=0;while((await snap()).phase==='paused'){if(i++>40)throw Error('runaway tick');if(key)await c.key('ArrowRight','ArrowRight');else await c.click('#tick-btn',touch)}}
async function reset(touch=false){await c.click('#reset-btn',touch);assert.equal((await snap()).phase,'plan')}
async function route(b,a,up=true,key=false,touch=false){await build(b,'B',touch);await build(a,'A',touch);await wave(key,touch);if(up)await upgrade(b,touch);await wave(key,touch);if((await snap()).phase==='plan'){if(up)await upgrade(a,touch);await wave(key,touch)}const s=await snap(),acts=await c.actions();const r={b,a,up,key,touch,summary:sum(s),state:s,actions:acts};report.routes.push(r);return r}
(async()=>{c=await Chrome.open(exe,path.join(out,'private-profile'));try{
 await c.viewport(1280,800);await c.navigate(entry);report.userAgent=await c.cdp.evaluate('navigator.userAgent');
 await c.cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await run('desktop file://; painted native Canvas, DOM status and actual selection-dependent coverage',async()=>{
  const e=await c.cdp.evaluate('({url:location.protocol,w:document.documentElement.scrollWidth,iw:innerWidth,p:document.querySelector("#points").textContent,cl:document.querySelector("#clarity").textContent,a:document.querySelector("#build-a").innerText,b:document.querySelector("#build-b").innerText,preview:document.querySelector("#wave-preview").textContent})');
  assert.equal(e.url,'file:');assert.ok(e.w<=e.iw);assert.equal(e.p,'8');assert.equal(e.cl,'3');assert.match(e.a,/圆形/);assert.match(e.b,/菱形/);assert.match(e.preview,/4/);
  let paints=[];for(let n=1;n<=3;n++){await select(n);paints.push(await c.cdp.evaluate('({selected:ClearSpringUI.layout().selectedRange,paint:document.querySelector("#board").toDataURL(),text:document.querySelector("#selected-info").textContent})'))}
  assert.deepEqual(paints.map(x=>x.selected),[[1,2,3],[4,5,6],[6,7,8]]);assert.equal(new Set(paints.map(x=>x.paint)).size,3);
  await photo('desktop_ranges');return {coverage:paints.map(x=>x.selected),paint_changed:true,preview:e.preview};
 });
 await run('500ms automatic ticking, real pause freeze, single-step and reset',async()=>{
  await c.click('#start-btn');let startMs=Date.now(),v;for(let n=0;n<35;n++){v=await snap();if(v.globalTick===1)break;await sleep(20)}assert.equal(v.globalTick,1);let elapsed=Date.now()-startMs;assert.ok(elapsed>=300&&elapsed<=1000,'timer '+elapsed);
  await c.click('#play-btn');let p=await snap();assert.equal(p.phase,'paused');await sleep(1050);assert.deepEqual(await snap(),p);await c.click('#tick-btn');assert.equal((await snap()).globalTick,p.globalTick+1);await reset();return {firstObservedTickMs:elapsed,pausedWaitMs:1050};
 });
 let first;
 await run('desktop genuine mouse full winning route, all exact event counts',async()=>{
  first=await route(1,2);assert.deepEqual(first.summary,['won',22,22,0,3,16,3]);assert.equal(first.state.globalTick,34);assert.deepEqual(first.state.events.filter(e=>e.type==='sort').map(e=>e.localTick),[1,5,6,10,1,2,3,8,10,12,4,5,6,7,7,8,8,9,9,10,11,12]);await photo('desktop_win');return first.summary
 });
 await run('actual replay from UI and reset',async()=>{let s=await snap(),j=await c.actions();await c.click('#replay-btn');assert.deepEqual(await snap(),s);assert.deepEqual(await c.actions(),j);await reset();return {actions:j.length}});
 await run('keyboard manual ticks on identical route equal full logical state',async()=>{const k=await route(1,2,true,true);assert.deepEqual(k.state,first.state);await photo('keyboard_win');await reset();return {stateEqual:true}});
 await run('alternate slot placement same resource choices changes tick and covered cell',async()=>{const a=await route(2,3);assert.deepEqual(a.summary,['won',22,22,0,3,16,3]);const x=first.state.events.find(e=>e.type==='sort'),y=a.state.events.find(e=>e.type==='sort');assert.deepEqual([x.x,x.localTick,y.x,y.localTick],[1,1,4,4]);await photo('alternate_win');await reset();return {firstSort:[x.x,x.localTick,y.x,y.localTick],summary:a.summary}});
 await run('bad defense configuration loses and locks terminal controls',async()=>{const a=await route(2,3,false);assert.equal(a.state.phase,'lost');assert.equal(a.state.clarity,0);assert.equal(a.state.leaked,3);const disabled=await c.cdp.evaluate('document.querySelector("#start-btn").disabled&&document.querySelector("#build-a").disabled&&document.querySelector("#tick-btn").disabled');assert.ok(disabled);await photo('desktop_loss');await reset();return {summary:a.summary}});
 await run('390x844 true touch and file:// offline layout, no horizontal scroll',async()=>{await c.viewport(390,844,true);await c.reload();const dim=await c.cdp.evaluate('({width:innerWidth,doc:document.documentElement.scrollWidth,w:document.querySelector("#board").getBoundingClientRect().width})');assert.equal(dim.width,390);assert.ok(dim.doc<=391&&dim.w<=390);await build(1,'B',true);await build(2,'A',true);await start(true);await c.click('#tick-btn',true);const s=await snap();assert.equal(s.sorted,1);await c.rr('#board');await c.shot(path.join(out,'mobile_board.png'));report.screenshots.push({file:'mobile_board.png',sha256:hash(path.join(out,'mobile_board.png'))});await photo('mobile_touch');await reset(true);return dim});
 await run('tests.html same model, actual browser offline, all PASS',async()=>{await c.viewport(1280,800);await c.cdp.send('Page.navigate',{url:pathToFileURL(path.join(root,'tests.html')).href});let rows;for(let i=0;i<80;i++){rows=await c.cdp.evaluate('window.ClearSpringTestResults||null');if(rows)break;await sleep(50)}assert.ok(rows&&rows.length>=20);assert.ok(rows.every(x=>x.pass));await photo('tests_html');return {passed:rows.length,total:rows.length}});
 await run('zero HTTP requests, JS exceptions and console errors',()=>{assert.deepEqual([c.http.length,c.errors.length,c.consoleErrors.length],[0,0,0]);return {http:0,jsExceptions:0,consoleErrors:0}});
 }finally{await c.close()}
 report.source_unchanged=JSON.stringify(before)===JSON.stringify(Object.fromEntries(files.map(f=>[f,hash(path.join(root,f))])));report.summary={passed:report.tests.filter(x=>x.pass).length,total:report.tests.length};
 fs.writeFileSync(path.join(out,'BROWSER.json'),JSON.stringify(report,null,2)+'\n');console.log('SUMMARY',report.summary,report.source_unchanged);process.exitCode=report.source_unchanged&&report.summary.passed===report.summary.total?0:1
})().catch(e=>{console.error(e);process.exitCode=1});
