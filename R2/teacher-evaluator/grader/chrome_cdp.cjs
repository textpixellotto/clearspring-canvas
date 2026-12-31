'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class CDP{
 constructor(url){this.ws=new WebSocket(url);this.ready=new Promise((res,rej)=>{this.ws.addEventListener('open',res,{once:true});this.ws.addEventListener('error',rej,{once:true})});this.seq=0;this.pending=new Map();this.listeners=new Map();this.ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=this.pending.get(m.id);if(!p)return;this.pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}else{for(const h of this.listeners.get(m.method)||[])h(m.params)}})}
 on(name,fn){const a=this.listeners.get(name)||[];a.push(fn);this.listeners.set(name,a)}
 async send(method,params={}){await this.ready;const id=++this.seq;return new Promise((resolve,reject)=>{const t=setTimeout(()=>{this.pending.delete(id);reject(Error('CDP timeout '+method))},15000);this.pending.set(id,{resolve:r=>{clearTimeout(t);resolve(r)},reject:e=>{clearTimeout(t);reject(e)}});this.ws.send(JSON.stringify({id,method,params}))})}
 async evaluate(expression){const r=await this.send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text+': '+r.exceptionDetails.exception?.description);return r.result.value}
}
class Chrome{
 constructor(cdp,proc,profile){this.cdp=cdp;this.proc=proc;this.profile=profile;this.errors=[];this.http=[];this.consoleErrors=[];cdp.on('Runtime.exceptionThrown',m=>this.errors.push(m.exceptionDetails?.exception?.description||m.exceptionDetails?.text||'Exception'));cdp.on('Runtime.consoleAPICalled',m=>{if(m.type==='error')this.consoleErrors.push(m.args.map(a=>a.value||a.description).join(' '))});cdp.on('Log.entryAdded',({entry})=>{if(entry.level==='error')this.consoleErrors.push(entry.text)});cdp.on('Network.requestWillBeSent',m=>{if(/^https?:/i.test(m.request.url))this.http.push(m.request.url)})}
 static async open(exe,profile){
   fs.mkdirSync(profile,{recursive:false});const log=fs.openSync(path.join(path.dirname(profile),'chrome-stderr.log'),'w')
   const proc=cp.spawn(exe,['--headless=new','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'--disable-gpu','--disable-extensions','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-sync','--metrics-recording-only','--disable-component-update','about:blank'],{windowsHide:true,stdio:['ignore','ignore',log]});
   let port;for(let n=0;n<120;n++){const f=path.join(profile,'DevToolsActivePort');if(fs.existsSync(f)){port=Number(fs.readFileSync(f,'utf8').split(/\r?\n/)[0]);if(port)break}if(proc.exitCode!==null)throw Error('Chrome quit');await sleep(100)}
   if(!port){proc.kill();throw Error('Chrome debug port unavailable')}
   let pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json(),page=pages.find(x=>x.type==='page');assert.ok(page);
   const cdp=new CDP(page.webSocketDebuggerUrl);await cdp.ready;
   const o=new Chrome(cdp,proc,profile);for(const a of ['Page.enable','Runtime.enable','Network.enable','Log.enable'])await cdp.send(a);
   return o
 }
 async navigate(file){await this.cdp.send('Page.navigate',{url:pathToFileURL(path.resolve(file)).href});for(let n=0;n<100;n++){try{if(await this.cdp.evaluate('document.readyState==="complete" && !!window.ClearSpringUI'))return}catch{}await sleep(50)}throw Error('UI did not load')}
 async reload(){await this.cdp.send('Page.reload');for(let n=0;n<100;n++){try{if(await this.cdp.evaluate('document.readyState==="complete" && !!window.ClearSpringUI'))return}catch{}await sleep(50)}throw Error('UI did not reload')}
 async viewport(w,h,mobile=false){await this.cdp.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile,screenWidth:w,screenHeight:h});await this.cdp.send('Emulation.setTouchEmulationEnabled',mobile?{enabled:true,maxTouchPoints:1}:{enabled:false});}
 async snapshot(){return this.cdp.evaluate('window.ClearSpringUI.snapshot()')}
 async layout(){return this.cdp.evaluate('window.ClearSpringUI.layout()')}
 async actions(){return this.cdp.evaluate('window.ClearSpringUI.actions()')}
 async rr(sel){return this.cdp.evaluate(`(()=>{let e=document.querySelector(${JSON.stringify(sel)});if(!e)throw Error("missing "+${JSON.stringify(sel)});e.scrollIntoView({block:"center",inline:"center"});let r=e.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height,disabled:!!e.disabled}})()`)}
 async at(x,y,touch=false){
  if(touch){await this.cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,radiusX:5,radiusY:5}]});await this.cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else{await this.cdp.send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await this.cdp.send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1})}
 }
 async click(sel,touch=false){const r=await this.rr(sel);assert.ok(r.w>0&&r.h>0&&!r.disabled,sel+' is disabled/hidden');await this.at(r.x+r.w/2,r.y+r.h/2,touch)}
 async key(k,code){await this.cdp.send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:k,code});await this.cdp.send('Input.dispatchKeyEvent',{type:'keyUp',key:k,code})}
 async shot(file){const r=await this.cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});fs.writeFileSync(file,Buffer.from(r.data,'base64'))}
 async close(){try{await this.cdp.send('Browser.close')}catch{}if(this.proc.exitCode===null)this.proc.kill()}
}
module.exports={Chrome,sleep};
