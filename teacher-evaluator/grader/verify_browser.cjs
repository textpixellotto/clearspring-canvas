'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {Chrome,sleep}=require('./chrome_cdp.cjs'),O=require('./oracle.cjs'),{A,ROUTE_SORT}=require('./fixture.cjs');
const entry=path.resolve(process.argv[2]||'reference/index.html'),out=path.resolve(process.argv[3]);
if(!process.argv[3])throw Error('node verify_browser.cjs path/to/index.html NEW_OUTPUT_DIR [chrome.exe]');
const exe=process.argv[4]||'C:/Program Files/Google/Chrome/Application/chrome.exe';
fs.mkdirSync(out);
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const hashes=Object.fromEntries(['index.html','core.js','ui.js','style.css'].map(n=>[n,hash(path.join(path.dirname(entry),n))]));
const report={scope:'independent UI01 real Chrome user-input acceptance; no state injection and no official acceptance claim',entry:path.basename(entry),source_sha256:hashes,tests:[],screen_images:[]};
let c,expected=O.createGame();
const scalars=['phase','wave','completedWaves','globalTick','localTick','generated','sorted','leaked','points','clarity','buildSpend','upgradeSpend','waveGenerated','waveSorted','waveLeaked','outcome'];
function comparable(s){return {fields:scalars.map(k=>s[k]),stations:s.stations,active:s.active.map(x=>[x.id,x.color,x.wave,x.spawnLocal,x.spawnTick,x.x]),sort:s.events.filter(e=>e.type==='sort').map(e=>[e.wave,e.localTick,e.globalTick,e.id,e.color,e.slot])}}
async function snap(){return c.snapshot()}
async function equal(label){const actual=await snap();assert.deepEqual(comparable(actual),comparable(expected),label);return actual}
async function user(a,fn){const r=O.dispatch(expected,a);assert.equal(r.ok,true,'oracle action expected valid '+a.type);await fn();await sleep(25);expected=r.state;return equal(a.type)}
async function step(touch=false,keyboard=false){return user(A('STEP'),()=>keyboard?c.key('ArrowRight','ArrowRight'):c.click('#tick-btn',touch))}
async function reset(touch=false){await user(A('RESET'),()=>c.click('#reset-btn',touch));assert.equal((await c.actions()).length,0,'journal reset')}
async function photo(name){const f=path.join(out,name+'.png');await c.shot(f);report.screen_images.push({file:path.basename(f),sha256:hash(f)})}
async function test(name,fn){
 try{const details=await fn();report.tests.push({name,status:'PASS',details:details??null});console.log('PASS',name)}
 catch(e){report.tests.push({name,status:'FAIL',reason:e.message});console.log('FAIL',name,e.message)}
}
async function canvasSelect(n,touch=false){
 const r=await c.rr('#board'),lay=await c.layout();const b=lay.stations.find(q=>q.n===n);assert.ok(b);
 await c.at(r.x+(b.x+b.w/2)*r.w/lay.w,r.y+(b.y+b.h/2)*r.h/lay.h,touch);
}
async function setup(touch=false){
 // True native Canvas selection and then actual keyboard/click controls.
 await canvasSelect(1,touch);
 await user(A('BUILD',{slot:'P1',color:'B'}),()=>touch?c.click('#build-b',true):c.key('b','KeyB'));
 await c.click('#station-2',touch);
 await user(A('BUILD',{slot:'P2',color:'A'}),()=>c.click('#build-a',touch));
 assert.equal((await snap()).points,0);
}
async function startPaused(touch=false){
 await user(A('START_WAVE'),()=>c.click('#start-btn',touch));
 await user(A('PAUSE'),()=>c.click('#play-btn',touch));
}
async function upgrade(n,touch=false,canvas=false){
 if(canvas)await canvasSelect(n,touch);else await c.click('#station-'+n,touch);
 await user(A('UPGRADE',{slot:'P'+n}),()=>c.click('#upgrade-btn',touch));
}
async function desktopWin(){
 await setup();
 await startPaused();
 await step(false,false);
 await c.cdp.evaluate('document.activeElement.blur()'); // remove control focus; no game state changes
 await c.cdp.evaluate('document.querySelector("#board").focus()');
 await step(false,true);
 const before=await snap();await sleep(1100);assert.deepEqual(await snap(),before,'paused auto-timer leaked time');
 for(let n=2;n<10;n++)await step();
 assert.equal((await snap()).points,4);await photo('desktop_wave1');
 await upgrade(1,false,true);
 await startPaused();
 for(let n=0;n<12;n++)await step();
 assert.equal((await snap()).points,7);await upgrade(2);
 await startPaused();await photo('desktop_wave3_ingress');
 for(let n=0;n<12;n++)await step();
 const done=await snap();
 assert.deepEqual([done.phase,done.globalTick,done.generated,done.sorted,done.leaked,done.points,done.clarity],['won',34,22,22,0,16,3]);
 assert.deepEqual(done.events.filter(e=>e.type==='sort').map(e=>[e.wave,e.localTick,e.globalTick,e.id,e.color,e.slot]),ROUTE_SORT);
 await photo('desktop_win');
 return {final:comparable(done),actions:(await c.actions()).length}
}
async function main(){
 c=await Chrome.open(exe,path.join(out,'profile-private'));
 try{
  await c.viewport(1280,800);
  await c.navigate(entry);report.userAgent=await c.cdp.evaluate('navigator.userAgent');
  await test('file:// native Canvas initial state and accessible shape/text labels',async()=>{
    await equal('initial desktop');
    const v=await c.cdp.evaluate(`(()=>{const cn=document.querySelector('#board'),ct=cn.getContext('2d'),w=cn.width,h=cn.height,d=ct.getImageData(0,0,w,h).data;let colors=new Set();for(let k=0;k<d.length;k+=1324)colors.add(d[k]+','+d[k+1]+','+d[k+2]+','+d[k+3]);return {protocol:location.protocol,canvas:[w,h],colors:colors.size,textA:document.querySelector('#build-a').innerText,textB:document.querySelector('#build-b').innerText,points:document.querySelector('#points').innerText,clarity:document.querySelector('#clarity').innerText,documentWidth:document.documentElement.scrollWidth,windowWidth:innerWidth}})()`);
    assert.equal(v.protocol,'file:');assert.ok(v.canvas[0]>0&&v.canvas[1]>0&&v.colors>8,'actual Canvas pixels missing');assert.match(v.textA,/A/);assert.match(v.textA,/圆形/);assert.match(v.textB,/B/);assert.match(v.textB,/菱形/);assert.match(v.points,/8/);assert.match(v.clarity,/3/);assert.ok(v.documentWidth<=v.windowWidth+1);
    await photo('desktop_initial');return v;
  });
  await test('real timer produces TICK, physical pause freezes and reset restores',async()=>{
    await user(A('START_WAVE'),()=>c.click('#start-btn'));
    let got;for(let t=0;t<50;t++){got=await snap();if(got.globalTick===1)break;await sleep(40)}
    assert.equal(got.globalTick,1,'expected exactly one actual automatic tick');
    expected=O.dispatch(expected,A('TICK')).state;await equal('automatic tick');
    await user(A('PAUSE'),()=>c.click('#play-btn'));
    const s=await snap();await sleep(1050);assert.deepEqual(await snap(),s,'paused time changed');
    await reset();return {automatic_tick:1,paused_wait_ms:1050}
  });
  await test('desktop true mouse/Canvas/keyboard/manual steps, every 22 event moment and final win',desktopWin);
  await test('actual replay reproduces terminal, reset restores state and journal',async()=>{
    const prev=await snap(),journal=await c.actions();assert.ok(journal.length>30);
    await c.click('#replay-btn');await sleep(50);assert.deepEqual(await snap(),prev,'replay did not reproduce actual state');
    assert.deepEqual(await c.actions(),journal,'replay modified action journal');
    await reset();await equal('reset');return {replayed_journal:journal.length}
  });
  await test('actual no-build loss, exact third leak skips later spawn, terminal controls locked',async()=>{
    await startPaused();for(let k=0;k<9;k++)await step();
    const s=await snap();assert.deepEqual([s.phase,s.generated,s.sorted,s.leaked,s.clarity,s.globalTick],['lost',3,0,3,0,9]);
    assert.deepEqual(s.events.filter(e=>e.type==='leak').map(e=>[e.globalTick,e.id]),[[4,1],[8,2],[9,3]]);
    // Disabled command controls are a UI property; actual state lock judged by core.
    const z=await c.cdp.evaluate('Object.fromEntries(["#start-btn","#build-a","#build-b","#upgrade-btn","#tick-btn"].map(x=>[x,!!document.querySelector(x).disabled]))');
    for(const [k,v] of Object.entries(z))assert.equal(v,true,k+' not terminal disabled');
    await photo('desktop_loss');await reset();return {lost_at:9,terminal_disabled:z}
  });
  await test('390x844 touch emulation, no horizontal overflow, real offline file reload and gameplay',async()=>{
    await c.viewport(390,844,true);
    await c.cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    await c.reload();expected=O.createGame();await equal('offline reload initial');
    const dims=await c.cdp.evaluate('({width:innerWidth,docWidth:document.documentElement.scrollWidth,canvasWidth:document.querySelector("#board").getBoundingClientRect().width,protocol:location.protocol})');
    assert.equal(dims.width,390);assert.ok(dims.docWidth<=391&&dims.canvasWidth<=390&&dims.protocol==='file:');
    await photo('narrow_offline_initial');await setup(true);await startPaused(true);await step(true);await step(true);
    const s=await snap();assert.equal(s.globalTick,2);assert.equal(s.sorted,1);assert.equal(s.phase,'paused');
    await photo('narrow_touch_playing');await reset(true);return {dims,actual_touch_tick:s.globalTick,actual_sorted:s.sorted,offline:true}
  });
  await test('no actual page JavaScript exceptions, console errors or HTTP requests',async()=>{
    assert.equal(c.errors.length,0,JSON.stringify(c.errors));assert.equal(c.consoleErrors.length,0,JSON.stringify(c.consoleErrors));
    assert.equal(c.http.length,0,JSON.stringify(c.http));return {js_exceptions:c.errors.length,console_errors:c.consoleErrors.length,http_requests:c.http.length}
  });
 }finally{await c.close()}
 report.after_sha256=Object.fromEntries(Object.keys(hashes).map(n=>[n,hash(path.join(path.dirname(entry),n))]));
 report.source_unchanged=JSON.stringify(report.after_sha256)===JSON.stringify(hashes);
 report.summary={passed:report.tests.filter(x=>x.status==='PASS').length,total:report.tests.length};
 fs.writeFileSync(path.join(out,'UI_INDEPENDENT_RESULTS.json'),JSON.stringify(report,null,2)+'\n','utf8');
 console.log('SUMMARY',report.summary.passed+'/'+report.summary.total,'source unchanged',report.source_unchanged);
 process.exitCode=report.summary.passed===report.summary.total&&report.source_unchanged?0:1;
}
main().catch(e=>{console.error(e);process.exitCode=1});
