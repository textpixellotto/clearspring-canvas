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
const PERIOD=900;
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
    el.querySelector('small').textContent=value?value.color+' · Lv'+value.level:'空位';
    el.setAttribute('aria-label','选择 P'+i+'，'+(value?value.color+' 型等级 '+value.level:'空位'));
  }
  const st=state.stations['P'+selected];
  setText('selected-label','P'+selected+' · '+(st?st.color+' 型 / Lv'+st.level:'空站位'));
  setText('selected-info',st?'冷却 '+st.cooldown+' tick；nextReady='+st.nextReady+'；'+(state.globalTick>=st.nextReady?'当前可排序':'剩余 '+Math.max(0,st.nextReady-state.globalTick)+' tick')+'。':'选择 A 或 B 型建设，费用 4 点。站位按 P1→P3 依序选择共同覆盖 x1~3。');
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
  const r=canvas.getBoundingClientRect();
  const W=Math.max(240,r.width||canvas.clientWidth||600),H=Math.max(240,r.height||canvas.clientHeight||365),dpr=Math.min(2,window.devicePixelRatio||1);
  const cw=Math.round(W*dpr),ch=Math.round(H*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
  const narrow=W<450,margin=narrow?38:56,span=(W-2*margin)/4,X=i=>margin+i*span;
  const trackY=narrow?97:118,trackTop=narrow?39:50,trackBottom=narrow?173:211;
  const stationY=narrow?196:234,stationH=narrow?72:93;
  const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#d9ebe3');bg.addColorStop(.63,'#edf5ea');bg.addColorStop(1,'#d8eae4');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  // Subdued schematic topography, not simulated water/real engineering.
  ctx.strokeStyle='#bfd8cf';ctx.lineWidth=1;
  for(let i=1;i<6;i++){ctx.beginPath();ctx.ellipse(W-i*31,H*.13+i*9,W*.45+i*20,H*.39+i*7,-.25,0,Math.PI*2);ctx.stroke()}
  text('x0 入口 / x4 出口',14,17,narrow?10:12,'#49766d','left',true);
  text('共同覆盖 x1 → x3',W-14,17,narrow?10:12,'#49766d','right',true);
  rect(X(1)-span*.47,trackTop,X(3)-X(1)+span*.94,trackBottom-trackTop,13,'#d2eadc80','#5caa867f',1.5);
  rect(12,trackY-26,W-24,52,20,'#f4fbf5','#c5dfd4',1.4);
  line(29,trackY,W-27,trackY,'#94c9bf',2.4);
  for(let i=0;i<4;i++){
    let x=(X(i)+X(i+1))/2;
    ctx.beginPath();ctx.moveTo(x-5,trackY-5);ctx.lineTo(x+3,trackY);ctx.lineTo(x-5,trackY+5);ctx.closePath();ctx.fillStyle='#79b4a8';ctx.fill();
  }
  for(let i=0;i<5;i++){
    const x=X(i);
    rect(x-22,trackY-23,44,46,16,i===0||i===4?'#eff7f1':'#e2f5eb','#b6dccc',1.2);
    text('x'+i,x,trackY-38,narrow?12:14,'#36665d','center',true);
    text(i===0?'生成':i===4?'泄漏':'覆盖',x,trackY+37,narrow?10:11,'#4d776c','center');
  }
  if(state){
    for(let cell=0;cell<5;cell++){
      const list=state.active.filter(b=>b.x===cell);
      if(!list.length)continue;
      const show=list.slice(0,6),cols=Math.min(3,show.length),sz=Math.min(narrow?10:13,Math.max(8,(span-6)/(cols*2.2))),spacing=sz*2.38;
      show.forEach((b,i)=>{
        const row=Math.floor(i/cols),col=i%cols;
        const rowCount=Math.min(cols,show.length-row*cols),x=X(cell)+(col-(rowCount-1)/2)*spacing,y=trackY+(row-(Math.ceil(show.length/cols)-1)/2)*spacing*1.16;
        bead(x,y,sz,b.color,b.id,show.length>2||narrow);
      });
      if(list.length>show.length)text('+'+(list.length-show.length),X(cell),trackY+19,9,'#284f56','center',true);
      if(list.length>1)text(list.length+' 颗',X(cell),trackY+54,narrow?9:10,'#466d64','center',true);
    }
  }
  const gap=narrow?7:12,pad=narrow?12:25,cardW=(W-pad*2-gap*2)/3;
  text('排序站服务顺序 · P1 → P2 → P3　（共同覆盖上方绿色区域）',W/2,stationY-11,narrow?9:13,'#49766d','center',true);
  const cards=[];
  for(let i=0;i<3;i++){
    const x=pad+i*(cardW+gap),n=i+1,st=state?.stations['P'+n],is=selected===n;
    cards.push({n,x,y:stationY,w:cardW,h:stationH});
    const ready=st&&state.globalTick>=st.nextReady;
    rect(x,stationY,cardW,stationH,13,is?'#f6fff8':'#eef6ef',is?'#278c72':'#bbd9c9',is?2.4:1.1);
    text('P'+n,x+10,stationY+16,narrow?12:16,'#285953','left',true);
    if(st){
      bead(x+cardW-20,stationY+20,narrow?9:12,st.color,undefined,true);
      const label=ready?'可排序':'冷却 '+Math.max(0,st.nextReady-state.globalTick);
      text(st.color+' 型 / Lv'+st.level,x+cardW/2,stationY+(narrow?38:44),narrow?11:13,'#32665d','center',true);
      text(label+' · CD'+st.cooldown,x+cardW/2,stationY+(narrow?56:68),narrow?10:12,ready?'#27734f':'#687e7a','center',true);
    }else{
      ctx.beginPath();ctx.arc(x+cardW-20,stationY+20,narrow?8:11,0,Math.PI*2);ctx.setLineDash([3,3]);ctx.strokeStyle='#8bb4a5';ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([]);
      text('空位',x+cardW/2,stationY+(narrow?40:47),narrow?12:15,'#65867b','center',true);
      text('点击选择',x+cardW/2,stationY+(narrow?56:68),narrow?10:11,'#6d8e83','center');
    }
  }
  view={w:W,h:H,stations:cards};
  if(state&&['won','lost'].includes(state.phase)){
    rect(W*.25,narrow?20:28,W*.5,narrow?30:34,11,state.phase==='won'?'#d4f1d4':'#fce0ce',state.phase==='won'?'#87b989':'#d19172',1.3);
    text(state.phase==='won'?'三波完成 · 胜利':'清晰度归零 · 失败',W/2,(narrow?20:28)+(narrow?15:17),narrow?12:15,state.phase==='won'?'#285f39':'#a54b27','center',true);
  }
}
function render(){updateHUD();draw()}
function init(){
  try{
    if(!engine||typeof engine.createGame!=='function'||typeof engine.dispatch!=='function'||typeof engine.replay!=='function'||typeof engine.snapshot!=='function')throw Error('核心接口待完成');
    state=engine.createGame();
    if(!state||!state.stations||!Array.isArray(state.active))throw Error('起始规则尚未实现');
    notice('规划阶段。先选择排序站 P1–P3，再建设 A 或 B 型。');$('fallback').hidden=true;render();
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


