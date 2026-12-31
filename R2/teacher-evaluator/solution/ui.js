/* Clearwater Sort presentation layer.
   Rules are exclusively delegated to the supplied immutable ClearSpring core.
   No dependencies, fetch, persistence, audio, external fonts or assets. */
(()=>{"use strict";
const $=id=>document.getElementById(id);
const canvas=$('board'),ctx=canvas.getContext('2d'),engine=window.ClearSpring;
const NAMES={plan:'规划阶段',running:'本波运行',paused:'已暂停',won:'三波完成',lost:'清晰度耗尽'};
const EVENT_NAMES={spawn:'生成',sort:'排序',leak:'泄漏',build:'建设',upgrade:'升级',waveStart:'开始本波',waveEnd:'波次完成',win:'胜利',loss:'失败',pause:'暂停',resume:'继续'};
const ACT_NAMES={BUILD:'建设',UPGRADE:'升级',START_WAVE:'开始本波',TICK:'推进一 Tick',PAUSE:'暂停',RESUME:'继续',STEP:'单 Tick',RESET:'重置'};
const reasonWords={OCCUPIED_SLOT:'站位已有排序站。',INSUFFICIENT_POINTS:'点数不足。',EMPTY_SLOT:'该站位尚未建设。',MAX_LEVEL:'该站位已升级。',INVALID_SLOT:'只能选择 P1 / P2 / P3。',INVALID_COLOR:'选择 A 或 B。',INVALID_PHASE:'当前阶段不允许该操作。',WRONG_PHASE:'当前阶段不允许该操作。',TERMINAL_LOCK:'已经结束，仅可重置或重放。',INVALID_ACTION:'无效操作。',INVALID_STATE:'当前状态无效。',UNKNOWN_ACTION:'未知操作。',NOT_PLANNING:'仅规划阶段可以施工。',WAVE_UNAVAILABLE:'没有可开始的下一波。',NOT_RUNNING:'当前不是运行阶段。',NOT_PAUSED:'当前没有暂停。'};
let state=null,journal=[],selected=1,auto=false,timer=0,view={w:0,h:0,stations:[]},message='准备中。',bad=false;
const PERIOD=500;
const ranges={P1:[1,2,3],P2:[4,5,6],P3:[6,7,8]};const rangeText=n=>'x'+ranges['P'+n][0]+'–'+ranges['P'+n].at(-1);
function copy(a){return JSON.parse(JSON.stringify(a));}
function notice(text,error=false){message=text;bad=error;const el=$('notice');el.textContent=text;el.classList.toggle('bad',error)}
function clearTimer(){if(timer)window.clearTimeout(timer);timer=0}
function stopAuto(){auto=false;clearTimer()}
function schedule(){
  clearTimer();
  if(auto&&state&&state.phase==='running')timer=window.setTimeout(()=>{timer=0;perform({type:'TICK'},false);if(state&&state.phase==='running'&&auto)schedule();},PERIOD);
}
function statusNotice(action,result){
  if(!result.ok){const code=result.reason||'REJECTED';notice((reasonWords[code]||'操作被规则核心拒绝。')+' ['+code+']',true);return}
  if(state.phase==='won'){notice('胜利！三波流程完成。查看账本或选择重放。');return}
  if(state.phase==='lost'){notice('失败：清晰度归零。重放查看过程，重置后调整策略。',true);return}
  if(action.type==='TICK'||action.type==='STEP'){
    if(state.phase==='plan'){notice('本波完成，可在规划阶段建设或升级。');return}
    notice('Tick '+state.localTick+' · 运行事件已写入账本。');return;
  }
  if(action.type==='BUILD')notice('P'+selected+' 已建设 '+action.color+' 型排序站。');
  else if(action.type==='UPGRADE')notice('P'+selected+' 已升级。');
  else if(action.type==='START_WAVE')notice('第 '+state.wave+' 波开始；可以暂停和单 Tick。');
  else if(action.type==='PAUSE')notice('已暂停。现在可以逐次执行单 Tick。');
  else if(action.type==='RESUME')notice('自动播放继续。');
  else if(action.type==='RESET')notice('已重置。选择排序站并建设，或开始本波。');
  else notice((ACT_NAMES[action.type]||action.type)+' 成功。');
}
function perform(action,manageSchedule=true){
  if(!state||!engine)return;
  const before=state;
  let result;
  try{result=engine.dispatch(state,action)}catch(e){stopAuto();notice('核心执行异常：'+String(e&&e.message||e),true);render();return}
  if(!result||!result.state||typeof result.ok!=='boolean'){stopAuto();notice('核心返回无效结果。',true);render();return}
  if(action.type==='RESET'&&result.ok){journal=[];selected=1;}
  else journal.push(copy(action));
  state=result.state;
  if(result.ok&&action.type==='START_WAVE')auto=state.phase==='running';
  if(result.ok&&action.type==='RESUME')auto=state.phase==='running';
  if(action.type==='PAUSE'||action.type==='RESET'||state.phase!=='running')stopAuto();
  statusNotice(action,result);
  render();
  if(manageSchedule)schedule();
  // UI never substitutes or modifies a rejected core state.
  return {ok:result.ok,reason:result.reason,previousPhase:before.phase};
}
function selectStation(n){
  if(![1,2,3].includes(n))return;
  selected=n;render();
  if(state){const v=state.stations['P'+n];notice(v?'选择 P'+n+'：'+v.color+' 型，等级 '+v.level+'。':'选择 P'+n+'：空站位。')}
}
function replay(){
  if(!engine||!state||!journal.length)return;
  stopAuto();
  const old=JSON.stringify(engine.snapshot(state));
  let result;
  try{result=engine.replay(journal.map(copy))}catch(e){notice('重放异常：'+String(e.message||e),true);return}
  if(!result||!result.state){notice('重放失败：核心未返回状态。',true);return}
  const same=old===JSON.stringify(engine.snapshot(result.state));
  state=result.state;render();
  notice(same?'重放 '+journal.length+' 项操作：状态与账本完全一致。若仍运行，可单步或继续播放。':'重放结果与原状态不一致，请检查核心确定性。',!same);
}
function single(){
  if(!state)return;
  if(state.phase==='paused')perform({type:'STEP'});
  else if(state.phase==='running')perform({type:'TICK'});
}
function togglePlay(){
  if(!state)return;
  if(state.phase==='running'&&auto)perform({type:'PAUSE'});
  else if(state.phase==='paused')perform({type:'RESUME'});
  else if(state.phase==='running'){auto=true;schedule();render();notice('继续自动播放。')}
}
for(let i=1;i<=3;i++)$('station-'+i).addEventListener('click',()=>selectStation(i));
$('build-a').addEventListener('click',()=>perform({type:'BUILD',slot:'P'+selected,color:'A'}));
$('build-b').addEventListener('click',()=>perform({type:'BUILD',slot:'P'+selected,color:'B'}));
$('upgrade-btn').addEventListener('click',()=>perform({type:'UPGRADE',slot:'P'+selected}));
$('start-btn').addEventListener('click',()=>perform({type:'START_WAVE'}));
$('play-btn').addEventListener('click',togglePlay);$('tick-btn').addEventListener('click',single);
$('replay-btn').addEventListener('click',replay);$('reset-btn').addEventListener('click',()=>{stopAuto();perform({type:'RESET'});});
function trigger(id){const el=$(id);if(!el.disabled)el.click()}
document.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
  const target=e.target,tag=(target?.tagName||'').toUpperCase();
  if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||target?.isContentEditable)return;
  const key=e.key.toLowerCase();
  if((tag==='BUTTON'||tag==='A')&&(key===' '||key==='enter'))return; // preserve actual native controls
  let id=null;
  if(/^[123]$/.test(key))id='station-'+key;
  else if(key==='a')id='build-a';else if(key==='b')id='build-b';else if(key==='u')id='upgrade-btn';
  else if(key==='n')id='start-btn';else if(key===' ')id='play-btn';else if(key==='t'||key==='arrowright')id='tick-btn';
  else if(key==='p')id='replay-btn';else if(key==='r')id='reset-btn';
  else if(key==='enter'&&target===canvas)id=state?.phase==='plan'?'start-btn':'tick-btn';
  if(id){e.preventDefault();trigger(id)}
});
canvas.addEventListener('pointerdown',e=>{
  const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  const hit=view.stations.find(s=>x>=s.x&&x<=s.x+s.w&&y>=s.y&&y<=s.y+s.h);
  if(hit){canvas.focus({preventScroll:true});selectStation(hit.n)}
});
function setText(id,value){$(id).textContent=String(value)}
function eventDetail(e){
  const parts=[];
  const id=e.id??e.beadId??e.paperId??e.bead?.id??e.tokenId;
  const color=e.color??e.bead?.color;
  const slot=e.slot??e.station??e.stationSlot;
  if(color!==undefined)parts.push(String(color));
  if(id!==undefined)parts.push('#'+String(id));
  if(slot!==undefined)parts.push(String(slot));
  if(e.x!==undefined)parts.push('x'+String(e.x));
  if(e.nextReady!==undefined)parts.push('ready '+String(e.nextReady));
  if(e.level!==undefined)parts.push('Lv'+String(e.level));
  if(e.pointsAfter!==undefined)parts.push(String(e.pointsAfter)+' 点');else if(e.points!==undefined)parts.push(String(e.points)+' 点');if(e.clarityAfter!==undefined)parts.push('清晰度 '+String(e.clarityAfter));
  return parts.join(' · ')||'—';
}
function drawLog(){
  const tbody=$('log-body');tbody.replaceChildren();
  const events=Array.isArray(state.events)?state.events:[];
  if(!events.length){const tr=document.createElement('tr');const td=document.createElement('td');td.colSpan=4;td.textContent='暂无事件';tr.append(td);tbody.append(tr);return}
  for(const e of events.slice().reverse()){
    const tr=document.createElement('tr');
    for(const v of [e.wave??0,e.localTick??e.globalTick??0,EVENT_NAMES[e.type]||e.type,eventDetail(e)]){const td=document.createElement('td');td.textContent=String(v??'—');tr.append(td)}
    tbody.append(tr);
  }
}
function updateHUD(){
  if(!state)return;
  setText('points',state.points);setText('clarity',state.clarity);setText('wave',state.wave+'/3');setText('tick',state.localTick);
  setText('wave-sub','已完成 '+state.completedWaves+' 波');setText('phase-text','累计 '+state.globalTick+' · '+NAMES[state.phase]);
  setText('phase-pill',NAMES[state.phase]||state.phase);
  $('phase-pill').className='phase-pill '+({running:'running',paused:'running',won:'win',lost:'lose'}[state.phase]||'');
  [...$('clarity-meter').children].forEach((e,i)=>e.classList.toggle('on',i<state.clarity));
  setText('generated',state.generated);setText('active',state.active.length);setText('sorted',state.sorted);setText('leaked',state.leaked);
  for(let i=1;i<=3;i++){
    const value=state.stations['P'+i],el=$('station-'+i);
    el.setAttribute('aria-pressed',i===selected?'true':'false');
    el.querySelector('small').textContent=rangeText(i)+(value?' · '+value.color+' L'+value.level:' · 空');
    el.setAttribute('aria-label','选择 P'+i+' 覆盖 '+rangeText(i)+'，'+(value?value.color+' 型等级 '+value.level:'空位'));
  }
  const st=state.stations['P'+selected];
  const next=state.phase==='plan'?state.completedWaves+1:state.wave, schedule=engine.WAVES[next-1];
  const upcoming=state.phase==='plan'?schedule:schedule?.filter(x=>x.spawnLocal>state.localTick);
  setText('wave-preview',state.outcome?'本局已结算 · 出口核心 '+state.clarity+'/3':upcoming?('第 '+next+' 波 · 待生成 '+upcoming.length+' · A@'+upcoming.filter(x=>x.color==='A').map(x=>x.spawnLocal).join(',')+' · B@'+upcoming.filter(x=>x.color==='B').map(x=>x.spawnLocal).join(',')+'（tick）'):'没有后续事件');
  setText('selected-label','P'+selected+' · '+(st?st.color+' 型 / Lv'+st.level:'空站位'));
  setText('selected-info',st?'冷却 '+st.cooldown+' tick；nextReady='+st.nextReady+'；'+(state.globalTick>=st.nextReady?'当前可排序':'剩余 '+Math.max(0,st.nextReady-state.globalTick)+' tick')+'；覆盖 '+rangeText(selected)+'。':'建设 A 或 B 型需4点，覆盖 '+rangeText(selected)+'，依P1→P3处理。');
  const plan=state.phase==='plan',run=state.phase==='running',paused=state.phase==='paused';
  $('build-a').disabled=$('build-b').disabled=$('upgrade-btn').disabled=!plan;
  $('start-btn').disabled=!plan;
  $('start-btn').textContent=plan?'开始第 '+(state.completedWaves+1)+' 波':'本波已开始';
  $('play-btn').disabled=!run&&!paused;$('play-btn').textContent=run&&auto?'暂停':paused?'继续播放':'自动播放';
  $('tick-btn').disabled=!run&&!paused;$('replay-btn').disabled=!journal.length;$('reset-btn').disabled=false;
  drawLog();
}
function rect(x,y,w,h,r,fill,stroke,width=1){ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(x1,y1,x2,y2,color,w=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()}
function text(s,x,y,size=12,color='#31575d',align='center',bold=false){
  ctx.font=(bold?'700 ':'550 ')+size+'px system-ui,"Segoe UI","Microsoft YaHei",sans-serif';ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(String(s),x,y);
}
function bead(x,y,r,color,id,small=false){
  const a=color==='A',fill=a?'#247e90':'#d87c3f',outline=a?'#1e6674':'#a94625',light=a?'#c0edf0':'#ffe1b3';
  ctx.beginPath();
  if(a)ctx.arc(x,y,r,0,Math.PI*2);else {ctx.moveTo(x,y-r*1.13);ctx.lineTo(x+r*1.13,y);ctx.lineTo(x,y+r*1.13);ctx.lineTo(x-r*1.13,y);ctx.closePath()}
  ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=outline;ctx.lineWidth=1.4;ctx.stroke();
  ctx.beginPath();ctx.arc(x-r*.27,y-r*.25,Math.max(1.5,r*.17),0,2*Math.PI);ctx.fillStyle=light;ctx.fill();
  text(color,x,y+.25,Math.max(9,r*.98),'white','center',true);
  if(!small&&id!==undefined)text(String(id).replace(/^W\d+[-_]?/,''),x,y+r+6,8,'#274f57','center',true);
}
function draw(){
 const r=canvas.getBoundingClientRect(),W=Math.max(240,r.width||600),H=Math.max(260,r.height||365),dpr=Math.min(2,window.devicePixelRatio||1);
 const cw=Math.round(W*dpr),ch=Math.round(H*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
 const narrow=W<450,margin=narrow?18:32,span=(W-2*margin)/9,X=i=>margin+i*span;
 const trackY=narrow?98:125,stationY=narrow?197:244,stationH=narrow?72:91,cellW=Math.min(46,span*.83);
 const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#d9ebe3');bg.addColorStop(.63,'#edf5ea');bg.addColorStop(1,'#d8eae4');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 ctx.strokeStyle='#bfd8cf';ctx.lineWidth=1;
 for(let i=1;i<6;i++){ctx.beginPath();ctx.ellipse(W-i*31,H*.13+i*9,W*.45+i*20,H*.39+i*7,-.25,0,Math.PI*2);ctx.stroke()}
 text('x0 入口 → x9 核心',10,16,narrow?10:13,'#49766d','left',true);
 text('清晰度 '+(state?.clarity??3)+'/3',W-10,16,narrow?10:13,'#49766d','right',true);
 const selectedRange=ranges['P'+selected],center=[2,5,7];
 for(let i=0;i<3;i++){
   const rr=ranges['P'+(i+1)],x1=X(rr[0])-cellW*.55,x2=X(rr.at(-1))+cellW*.55,yy=trackY-(narrow?41:56)-i*9;
   line(x1,yy,x2,yy,selected===i+1?'#1c8a6d':'#709f91',selected===i+1?4:2);
   line(x1,yy,x1,yy+5,'#5c9c86',2);line(x2,yy,x2,yy+5,'#5c9c86',2);
 }
 rect(X(selectedRange[0])-cellW*.55,trackY-23,X(selectedRange.at(-1))-X(selectedRange[0])+cellW*1.1,46,6,'#a8dec8','#228b6c',1.2);
 line(X(0),trackY,X(9),trackY,'#79b4a8',2.4);
 for(let i=0;i<10;i++){
  let x=X(i);
  rect(x-cellW/2,trackY-18,cellW,36,6,i===9?'#fbe4ce':i===0?'#dfeee5':selectedRange.includes(i)?'#a5ddc6':'#edf5ef',i===9?'#cc9969':'#a7cdbf',1);
  text('x'+i,x,trackY+29,narrow?9:11,'#36665d','center',true);
  for(const b of state?.active?.filter(a=>a.x===i)||[])bead(x,trackY,Math.min(12,cellW*.33),b.color,b.id,narrow);
 }
 for(let i=0;i<3;i++){const n=i+1,st=state?.stations['P'+n];const x=X(center[i]);line(x,trackY+45,x,trackY+62,'#659d8c',1.4);rect(x-9,trackY+60,18,18,4,st?'#fbf8e3':'#e1efe5',selected===n?'#1c8a6d':'#81a99b',selected===n?2:1);text('P'+n,x,trackY+69,9,'#315f54','center',true)}
 const bY=narrow?184:218;const sortEvents=state?.events?.filter(x=>x.type==='sort')||[];
 for(const [i,col] of ['A','B'].entries()){
  const xx=W*(i===0?.34:.66),cnt=sortEvents.filter(x=>x.color===col).length;
  const fresh=sortEvents.some(x=>x.globalTick===state?.globalTick&&x.color===col);
  rect(xx-(narrow?41:55),bY-12,narrow?82:110,24,7,fresh?(col==='A'?'#c1e7e6':'#f6dfc9'):'#eef7ef',col==='A'?'#559ba7':'#c58d68',fresh?2:1);
  bead(xx-(narrow?28:38),bY,7,col,undefined,true);
  text(col+' 桶 '+cnt,xx+5,bY,narrow?10:12,'#35675e','center',true);
 }
 const gap=narrow?7:12,pad=narrow?10:24,cardW=(W-pad*2-gap*2)/3,cards=[];
 for(let i=0;i<3;i++){const n=i+1,x=pad+i*(cardW+gap),st=state?.stations['P'+n],is=n===selected;
  cards.push({n,x,y:stationY,w:cardW,h:stationH});rect(x,stationY,cardW,stationH,12,is?'#f6fff8':'#eef6ef',is?'#278c72':'#bbd9c9',is?2.4:1.1);
  text('P'+n+' ('+center[i]+',1)',x+7,stationY+15,narrow?10:13,'#285953','left',true);
  if(st){bead(x+cardW-14,stationY+(narrow?33:36),narrow?8:11,st.color,undefined,true);
    text(st.color+' L'+st.level+' · CD'+st.cooldown,x+cardW*.40,stationY+(narrow?35:40),narrow?9:12,'#32665d','center',true);
  }else text('空站位',x+cardW/2,stationY+(narrow?35:43),narrow?10:13,'#65867b','center',true);
  text(rangeText(n)+(st?' · '+(state.globalTick>=st.nextReady?'可用':'待机'):''),x+cardW/2,stationY+(narrow?55:70),narrow?9:11,'#327a65','center',true)
 }
 view={w:W,h:H,stations:cards,coverage:ranges,selectedRange:[...selectedRange]};
}
function render(){updateHUD();draw()}
function init(){
  try{
    if(!engine||typeof engine.createGame!=='function'||typeof engine.dispatch!=='function'||typeof engine.replay!=='function'||typeof engine.snapshot!=='function')throw Error('核心接口待完成');
    state=engine.createGame();
    if(!state||!state.stations||!Array.isArray(state.active))throw Error('起始规则尚未实现');
    notice('规划阶段。先选择排序站 P1–P3，观察实际不同的覆盖区，再建设 A 或 B 型。');$('fallback').hidden=true;render();
  }catch(e){
    state=null;stopAuto();$('fallback').hidden=false;notice('规则核心待实现：'+String(e?.message||e),true);
    for(const id of ['build-a','build-b','upgrade-btn','start-btn','play-btn','tick-btn','replay-btn','reset-btn'])$(id).disabled=true;
    draw();
  }
}
if(typeof ResizeObserver==='function')new ResizeObserver(()=>draw()).observe(canvas);
else window.addEventListener('resize',draw);
window.ClearSpringUI=Object.freeze({
  snapshot:()=>state&&engine?engine.snapshot(state):null,
  actions:()=>copy(journal),
  layout:()=>copy(view),
  presentation:()=>({selected,auto,notice:message,rejected:bad})
});
init();
})();


