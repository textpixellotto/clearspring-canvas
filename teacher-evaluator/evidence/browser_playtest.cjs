/* Real Chrome file:// UI verification: CDP input, actual snapshots/canvas, no direct rule writes. */
'use strict';
const fs=require('node:fs'), path=require('node:path'), os=require('node:os'), net=require('node:net');
const {spawn}=require('node:child_process'),{pathToFileURL}=require('node:url'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [entry,outarg,chromeArg]=process.argv.slice(2);
if(!entry||!outarg)throw Error('node browser_playtest.cjs path/to/index.html NEW_OUTPUT_DIR [chrome.exe]');
const target=path.resolve(entry),out=path.resolve(outarg);
assert(fs.existsSync(target));fs.mkdirSync(out,{recursive:false});
const chrome=chromeArg||process.env.CHROME_EXE||(['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(x=>fs.existsSync(x)));
if(!chrome)throw Error('Chrome not found: pass installed executable');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'clear-spring-ui-'));
const child=spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-sync','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const sha=(buf)=>crypto.createHash('sha256').update(buf).digest('hex');
let ws,seq=0,pending=new Map(),listeners=new Map();
async function launch(){
 let pp=path.join(profile,'DevToolsActivePort');
 for(let i=0;i<200&&!fs.existsSync(pp);i++)await sleep(30);
 const port=Number(fs.readFileSync(pp,'utf8').split(/\r?\n/)[0]);
 const v=await fetch('http://127.0.0.1:'+port+'/json/version').then(x=>x.json());
 const tab=(await fetch('http://127.0.0.1:'+port+'/json/list').then(x=>x.json())).find(x=>x.type==='page');
 ws=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
 ws.onmessage=ev=>{const j=JSON.parse(String(ev.data));if(j.id){const f=pending.get(j.id);if(!f)return;pending.delete(j.id);j.error?f.reject(new Error(j.error.message)):f.resolve(j.result)}else{for(const f of listeners.get(j.method)||[])f(j.params)}};
 return v.Browser;
}
function command(method,params={}){
 const id=++seq;return new Promise((res,rej)=>{pending.set(id,{resolve:res,reject:rej});ws.send(JSON.stringify({id,method,params}));setTimeout(()=>{if(pending.has(id)){pending.delete(id);rej(Error('CDP timeout '+method))}},15000).unref()});
}
const on=(m,f)=>{if(!listeners.has(m))listeners.set(m,[]);listeners.get(m).push(f)};
async function ev(code){
 const r=await command('Runtime.evaluate',{expression:code,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('page exception '+(r.exceptionDetails.text||'unknown'));return r.result.value;
}
async function waitUntil(expr,timeout=3000){
 let end=Date.now()+timeout;while(Date.now()<end){if(await ev(expr))return;await sleep(30)}throw Error('wait condition '+expr);
}
async function shot(name){
 // Capture actual complete scrollable document in the same browser viewport.
 await ev('window.scrollTo(0,0);true');await sleep(60);const m=await command('Page.getLayoutMetrics');
 const width=m.cssContentSize.width,height=m.cssContentSize.height;assert(width>0&&height>0&&height<6000);
 const r=await command('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:true,clip:{x:0,y:0,width,height,scale:1}});
 let file=path.join(out,name+'.png');fs.writeFileSync(file,Buffer.from(r.data,'base64'));return{file:name+'.png',sha256:sha(fs.readFileSync(file)),capture:'full scrollable document at actual viewport',actualPageDimensions:[width,height]};
}
async function click(id){
 const rect=await ev('(()=>{let n=document.getElementById('+JSON.stringify(id)+');if(!n)throw new Error("missing control");n.scrollIntoView({block:"center",inline:"center"});let r=n.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,disabled:n.disabled}})()');
 assert(rect.w>0&&rect.h>0&&!rect.disabled,'actual button disabled '+id);
 await command('Input.dispatchMouseEvent',{type:'mouseMoved',x:rect.x,y:rect.y,button:'none'});
 await command('Input.dispatchMouseEvent',{type:'mousePressed',x:rect.x,y:rect.y,button:'left',clickCount:1});
 await command('Input.dispatchMouseEvent',{type:'mouseReleased',x:rect.x,y:rect.y,button:'left',clickCount:1});
}
async function key(k){
 // UI supports these actual single-character shortcut keys; body focus avoids native Space button ambiguity.
 await ev('document.activeElement?.blur(); document.body.tabIndex=-1;document.body.focus();true');
 const map={ArrowRight:[39,'ArrowRight'],' ':[32,'Space']};const t=map[k]||[k.toUpperCase().charCodeAt(0),/[0-9]/.test(k)?'Digit'+k:'Key'+k.toUpperCase()];
 await command('Input.dispatchKeyEvent',{type:'keyDown',key:k,code:t[1],windowsVirtualKeyCode:t[0],nativeVirtualKeyCode:t[0],text:k.length===1?k:undefined});
 await command('Input.dispatchKeyEvent',{type:'keyUp',key:k,code:t[1],windowsVirtualKeyCode:t[0],nativeVirtualKeyCode:t[0]});
}
const snap=()=>ev('window.ClearSpringUI.snapshot()');
const actions=()=>ev('window.ClearSpringUI.actions()');
async function stateEq(st,want,label){for(const [k,v] of Object.entries(want))assert.deepEqual(st[k],v,label+' '+k)}
async function dims(width,height){await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await sleep(100)}
async function nav(){await command('Page.navigate',{url:pathToFileURL(target).href});await waitUntil('Boolean(window.ClearSpringUI && window.ClearSpringUI.snapshot())');await sleep(130)}
async function viewMetrics(){
 return ev('(()=>{const c=document.querySelector("canvas"),r=c.getBoundingClientRect();let a=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let o=new Set;for(let i=0;i<a.length;i+=Math.max(4,Math.floor(a.length/15000/4)*4)){o.add(a[i]+":"+a[i+1]+":"+a[i+2])};return {viewport:[innerWidth,innerHeight],documentWidth:document.documentElement.scrollWidth,canvasCss:[r.width,r.height],canvasPixels:[c.width,c.height],sampledColors:o.size,legend:document.querySelector(".legend").textContent,actionButtons:["station-1","station-2","build-a","build-b","start-btn","play-btn","tick-btn","upgrade-btn","replay-btn","reset-btn"].every(x=>Boolean(document.getElementById(x)))};})()')
}
async function select(slot,mode){mode==='keys'?await key(String(slot)):await click('station-'+slot)}
async function op(id,k,mode){mode==='keys'?await key(k):await click(id)}
async function route(mode,shots,prefix){
 let s=await snap();await stateEq(s,{phase:'plan',points:8,clarity:3,globalTick:0},'initial');
 await select(1,mode);await op('build-b','b',mode);await select(2,mode);await op('build-a','a',mode);
 await stateEq(await snap(),{points:0,buildSpend:8},'two builds');shots.push(await shot(prefix+'-planning'));
 const initialCanvas=await ev('document.querySelector("canvas").toDataURL()');let mixedCanvas=null;
 const steps=[];
 let summary=[];
 for(let w=1;w<=3;w++){
  await op('start-btn','n',mode);
  // Stop wall-clock ticks immediately using the actual play/pause control.
  await op('play-btn',' ',mode);
  s=await snap();assert.equal(s.phase,'paused');assert.equal(s.wave,w);assert.equal(s.localTick,0);
  steps.push({action:'START+PAUSE',state:s});
  if(w===1)shots.push(await shot(prefix+'-entry'));
  let i=0;
  while(s.phase==='paused'){
   const prev=s.globalTick;await op('tick-btn','ArrowRight',mode);s=await snap();assert.equal(s.globalTick,prev+1);
   assert.equal(s.generated,s.active.length+s.sorted+s.leaked);assert.equal(s.points,8-s.buildSpend-s.upgradeSpend+s.sorted);
   steps.push({action:'STEP',state:s});
   if(w===3&&s.localTick===6){mixedCanvas=await ev('document.querySelector("canvas").toDataURL()');assert.notEqual(mixedCanvas,initialCanvas,'real Canvas content changes with actual play');shots.push(await shot(prefix+'-mixed'));}
   if(++i>25)throw Error('wave fails to finish');
  }
  summary.push({wave:w,phase:s.phase,globalTick:s.globalTick,localTick:s.localTick,points:s.points,sorted:s.sorted,leaked:s.leaked});
  if(w<3){
   assert.equal(s.phase,'plan');await select(w===1?1:2,mode);await op('upgrade-btn','u',mode);
   steps.push({action:'UPGRADE',state:await snap()});
  }
 }
 s=await snap();await stateEq(s,{phase:'won',wave:3,completedWaves:3,globalTick:34,sorted:22,generated:22,leaked:0,points:16,clarity:3,buildSpend:8,upgradeSpend:6,outcome:'win'},'finish');
 let sorted=s.events.filter(e=>e.type==='sort').map(e=>[e.wave,e.color,e.localTick]);
 const expected=[[1,'B',1],[1,'B',5],[1,'A',6],[1,'A',10],[2,'B',1],[2,'B',2],[2,'B',3],[2,'A',8],[2,'A',10],[2,'A',12]];
 // W3 simultaneous sorting order is B (P1) before A (P2), never by color.
 for(let t=4;t<=12;t++){if(t>=7)expected.push([3,'B',t]);if(t<=9)expected.push([3,'A',t]);}
 assert.deepEqual(sorted,expected,'exact fixture observed via UI');
 shots.push(await shot(prefix+'-won'));
 const journal=await actions();const old=JSON.stringify(s);await op('replay-btn','p',mode);assert.equal(JSON.stringify(await snap()),old,'replay exact full state');
 assert.deepEqual(await actions(),journal);
 return {final:s,journal,summary,trace:steps,exactObservedSorts:sorted,realMode:mode,exactReplay:true,actualCanvasHashes:{initial:sha(initialCanvas),mixed:sha(mixedCanvas)}};
}
(async()=>{
 const browser=await launch(); const network=[],pageErrors=[];
 on('Network.requestWillBeSent',a=>{if(/^(https?|wss?):/i.test(a.request.url))network.push('external')});
 on('Runtime.exceptionThrown',p=>pageErrors.push(p.exceptionDetails.text||'JS exception'));
 await command('Page.enable');await command('Runtime.enable');await command('Network.enable');await command('Network.setBlockedURLs',{urls:['http://*','https://*','ws://*','wss://*']});
 const shots=[],proof={browser,entry:'reference/index.html',fileProtocol:true,networkBlocked:true};
 await dims(1280,800);await nav();
 const d=await viewMetrics();assert(d.documentWidth<=1280&&d.sampledColors>12&&d.actionButtons&&d.canvasCss[0]>400);proof.desktop=d;
 // Test real auto-timer, actual pause wall time, actual single tick, then reset to original.
 await click('station-1');await click('build-b');await click('start-btn');await sleep(1120);
 let a=await snap();assert.equal(a.phase,'running');assert(a.globalTick>=1);
 await click('play-btn');a=await snap();assert.equal(a.phase,'paused');await sleep(1120);assert.deepEqual(await snap(),a,'pause must stop actual auto timing');
 await click('tick-btn');const stepped=await snap();assert.equal(stepped.globalTick,a.globalTick+1);
 proof.timer={pausedTick:a.globalTick,afterWaiting:(a.globalTick),afterSingle:stepped.globalTick};
 await click('reset-btn');assert.equal((await snap()).globalTick,0);
 const desktop=await route('mouse',shots,'desktop');
 await dims(390,844);await nav();const m=await viewMetrics();assert(m.documentWidth<=390&&m.sampledColors>12&&m.actionButtons&&m.canvasCss[0]>220);proof.mobile=m;
 const mobile=await route('keys',shots,'mobile');
 assert.deepEqual(mobile.final,desktop.final,'keyboard and mouse same actual state');
 // Actual no-build loss and terminal lock, via real narrow viewport buttons.
 await click('reset-btn');await click('start-btn');await click('play-btn');
 let fl=await snap();for(let n=0;fl.phase==='paused'&&n<20;n++){await click('tick-btn');fl=await snap()}
 await stateEq(fl,{phase:'lost',clarity:0,leaked:3,globalTick:9,outcome:'loss'},'no-build loss');
 assert.deepEqual(fl.generated,3);assert(await ev('document.getElementById("start-btn").disabled && document.getElementById("tick-btn").disabled && document.getElementById("build-a").disabled'));
 shots.push(await shot('mobile-terminal-loss'));await click('reset-btn');assert.equal((await snap()).phase,'plan');proof.loss={globalTick:fl.globalTick,generated:fl.generated,leaked:fl.leaked,phase:fl.phase,terminalControlsLocked:true};
 assert.equal(network.length,0);assert.equal(pageErrors.length,0);
 proof.status='PASS';proof.externalNetworkRequestCount=network.length;proof.runtimeExceptionCount=pageErrors.length;proof.screenshots=shots;proof.mouse=desktop;proof.keyboard={final:mobile.final,journal:mobile.journal,summary:mobile.summary,exactReplay:mobile.exactReplay};
 fs.writeFileSync(path.join(out,'BROWSER_PLAYTEST.json'),JSON.stringify(proof,null,2)+'\n','utf8');
 console.log('REAL BROWSER PASS',browser,'2 viewports, true input+pause+replay+win+loss',shots.length+' screenshots','0 network/0 errors');
})().catch(e=>{console.error(e.stack);process.exitCode=1}).finally(()=>{try{ws?.close()}catch{};try{child.kill()}catch{};});
