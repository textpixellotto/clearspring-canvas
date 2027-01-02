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
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let motion={at:0,from:{},events:[]},raf=0,lastFrame=0,paintPositions=[];
function stopPaint(){if(raf)cancelAnimationFrame(raf);raf=0}
function animateTransition(before,action,result){
 if(!result.ok)return;
 if(['RESET','PAUSE','RESUME'].includes(action.type)){motion={at:0,from:{},events:[]};stopPaint();return}
 if(!['TICK','START_WAVE','STEP'].includes(action.type))return;
 motion={at:performance.now(),from:Object.fromEntries((before.active||[]).map(b=>[b.id,b.x])),events:(state.events||[]).slice((before.events||[]).length)};
 if(state.phase==='running'&&!reduced&&auto)requestPaint();
}
function requestPaint(){if(raf||reduced||state?.phase!=='running'||!auto)return;
 raf=requestAnimationFrame(now=>{raf=0;if(state?.phase!=='running'||!auto)return;if(now-lastFrame>=25){lastFrame=now;draw(now)}requestPaint()})}
function alpha(now){if(!state||state.phase!=='running'||!auto||reduced||!motion.at)return 1;return Math.max(0,Math.min(1,(now-motion.at)/405))}
function presentedCell(b,t){const from=motion.from[b.id]??Math.max(0,b.x-1);return from+(b.x-from)*(t*t*(3-2*t))}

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
  animateTransition(before,action,result);
  statusNotice(action,result);
  if(state.phase!=='running'||!auto)stopPaint();else requestPaint();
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
  state=result.state;motion={at:0,from:{},events:[]};stopPaint();render();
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
  else if(state.phase==='running'){auto=true;schedule();requestPaint();render();notice('继续自动播放。')}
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
  const hit=[...(view.mapStations||[]),...view.stations].find(s=>x>=s.x&&x<=s.x+s.w&&y>=s.y&&y<=s.y+s.h);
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
  const built=Object.values(state.stations).filter(Boolean).length;
  const guidance=state.phase==='won'?'清泉已净化：查看结算，或重置换一种布位挑战。':state.phase==='lost'?'核心耗尽：重置，先检查颜色、覆盖和波次。':state.phase==='plan'?(built===0?'1 / 选择地图上的空站位 → 建设A圆站或B菱站。':built===1&&state.points>=4?'2 / 还有足够点数：部署另一类站，观看即将到来的双色纸珠。':state.completedWaves>0&&state.points>=3?'波次结算：可花3点升级（冷却2→1）。选择站点，再开始下一波。':'3 / 开始波次，观察纸珠移动、站点就绪和清晰度；可随时暂停。'):'防线运行：青色圆珠与橙色菱珠沿渠流动，塔只收同色且在覆盖范围内的珠。';
  setText('coach',guidance);$('coach').dataset.phase=state.phase;
  const wr=$('wave-rail');wr.replaceChildren();
  for(let i=1;i<=3;i++){const pill=document.createElement('span');pill.className='wave-node '+(i<=state.completedWaves?'done':i===(state.phase==='plan'?state.completedWaves+1:state.wave)?'current':'');pill.textContent=i<=state.completedWaves?'✓ W'+i:'W'+i;wr.append(pill)}
  $('progress-rail').style.setProperty('--progress',String(state.sorted/22*100)+'%');setText('progress-label',state.sorted+' / 22 已分流');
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
// Original procedural paper-garden atlas. No imported textures, fonts, images or art.
function shape(points,fill,stroke,width=1){ctx.beginPath();for(let i=0;i<points.length;i++)(i?ctx.lineTo:ctx.moveTo).call(ctx,...points[i]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function oval(x,y,rx,ry,fill,stroke,width=1){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function gradient(x,y,w,h,colors){const g=ctx.createLinearGradient(x,y,x+w,y+h);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
function palette(c){return c==='A'?['#bafcf4','#3cd6cc','#126a8b']:['#fff0b7','#faac64','#a94536']}
function bead(x,y,r,color,id,small=false){
  const a=color==='A',p=palette(color),fill=gradient(x-r,y-r,r*2,r*2,p);
  oval(x+1,y+r*.85,r*.95,r*.32,'#06263580');
  if(a)oval(x,y,r,r,fill,'#cfefe5',1);
  else shape([[x,y-r*1.11],[x+r*1.11,y],[x,y+r*1.11],[x-r*1.11,y]],fill,'#ffe7c6',1);
  if(a)oval(x-r*.24,y-r*.28,r*.28,r*.19,'#ffffff9c');
  else shape([[x,y-r*.9],[x+r*.75,y],[x,y-r*.1],[x-r*.7,y]],'#ffffff53');
  text(color,x,y+.35,Math.max(8,r*.89),'#143141','center',true);
  if(!small&&id!==undefined)text('#'+id,x,y+r+8,8,'#f9f1d8','center',true);
}
function tree(x,y,s,bright){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  oval(0,2,13,5,'#06293155');shape([[-3,1],[2,1],[2,-16],[-2,-16]],'#8c7563');
  shape([[-11,-7],[-6,-27],[0,-38],[8,-24],[13,-8]],bright?'#447f70':'#24594f','#1b4848',.8);
  shape([[-11,-7],[-6,-27],[0,-38],[0,-7]],bright?'#73a484':'#467b66');line(-5,-14,0,-22,'#b8cf9870',1);
  ctx.restore();
}
function stone(x,y,s){oval(x+1,y+2,s*1.3,s*.55,'#1a33427a');shape([[x-s,y],[x-s*.65,y-s*.6],[x+s*.25,y-s*.9],[x+s,y-s*.2],[x+s*.8,y+s*.35]],'#67858a','#304b56',.7);shape([[x-s*.65,y-s*.6],[x+s*.25,y-s*.9],[x+s,y-s*.2],[x,y-s*.1]],'#9fb1a7')}
function bridge(x,y,span){
  for(let k=-2;k<=2;k++)line(x+span*k/4,y-24,x+span*k/4,y+24,'#ecce9859',1);
  line(x-span*.45,y-22,x+span*.45,y-22,'#dfc184',2);
  line(x-span*.45,y+23,x+span*.45,y+23,'#b38d56',3);
}
function fort(x,y,s,st,n,ready,fresh,is){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  const p=st?palette(st.color):['#c0c7b5','#92aa96','#395b5d'];
  oval(0,6,43,15,'#071f2b60');oval(0,0,39,14,'#98a68d','#162f35',2);oval(0,-4,32,10,'#c7c7ad','#57756e',1.5);
  if(is){oval(0,-2,43,18,null,'#ffeeaf',1.8);oval(0,-2,48,21,null,'#f2ca7255',1)}
  if(!st){
    ctx.setLineDash([4,4]);oval(0,-11,26,10,null,'#ebd9a7',1.4);ctx.setLineDash([]);
    line(-10,-11,10,-11,'#edddad',2);line(0,-18,0,-4,'#edddad',2);
    text('P'+n,0,17,13,'#fff5d5','center',true);ctx.restore();return;
  }
  // Layered stone base, decorative timber structure, folded paper roof and lens.
  shape([[-28,-5],[0,5],[28,-5],[28,-43],[0,-34],[-28,-43]],'#3e6870','#203f4a',1.5);
  shape([[-28,-43],[0,-34],[0,5],[-28,-5]],gradient(-28,-43,28,43,['#adc1b0','#467479']));
  shape([[0,-34],[28,-43],[28,-5],[0,5]],gradient(0,-43,28,45,['#769999','#315c65']));
  for(let k=0;k<3;k++){line(-27,-39+k*12,-1,-31+k*12,'#233c4770',1);line(1,-31+k*12,27,-39+k*12,'#9bb5a456',1)}
  rect(-8,-26,15,24,4,'#173744','#b4c19d',1.2);line(-2,-22,-2,-8,p[1],2);
  shape([[-34,-42],[0,-78],[34,-42],[0,-30]],gradient(-34,-78,68,48,p),'#152e39',1.8);
  shape([[-34,-42],[0,-78],[0,-30]],p[2]);line(-34,-42,0,-78,p[0],1.6);line(0,-78,34,-42,p[0],1.7);
  oval(0,-66,9,9,ready?p[0]:'#81938e','#173a46',1.5);bead(0,-66,6,st.color,undefined,true);
  if(st.level===2){shape([[-9,-78],[0,-89],[9,-78],[0,-82]],'#f7d788','#2a4a51',1.3);oval(0,-90,3,3,'#ffef9f')}
  if(fresh){const gl=ctx.createRadialGradient(0,-42,4,0,-42,48);gl.addColorStop(0,p[0]+'bb');gl.addColorStop(1,p[1]+'00');oval(0,-42,48,40,gl)}
  if(ready){oval(0,-66,13,13,null,'#d9f4bd80',1.1)}else{ctx.save();ctx.setLineDash([2,3]);oval(0,-66,13,13,null,'#e7c39a90',1.2);ctx.restore()}
  oval(-18,-13,3,3,ready?'#b9f0a6':'#eea16b','#233d42',.8);text('P'+n,0,18,13,'#fff6d6','center',true);ctx.restore();
}
function shrine(x,y,s,hp){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  oval(0,10,27,11,'#0c2336aa');oval(0,3,24,9,'#83a99f','#263844',1.5);
  shape([[-19,0],[-12,-42],[0,-67],[12,-42],[19,0],[0,8]],'#2a4856','#b4b49a',1.3);
  shape([[0,-64],[14,-35],[0,-19],[-14,-35]],hp>0?gradient(-15,-63,30,44,['#f9ffd6','#70e2c7','#163d6b']):'#6d5558','#f5dbab',1.5);
  line(0,-63,0,-20,'#fff4ce',1.2);oval(0,-38,34,38,null,hp>0?'#b7f7cf60':'#f0a76a65',1.2);
  for(let i=0;i<3;i++)oval(-11+i*11,18,3.6,3.6,i<hp?'#edf8b2':'#783f47','#233944',.8);
  ctx.restore();
}
function gate(x,y,s){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  oval(0,8,29,10,'#0b253480');rect(-24,-41,9,48,2,'#9caaa0','#253d46',1.3);rect(15,-41,9,48,2,'#6e9288','#253d46',1.3);
  rect(-28,-46,56,8,2,'#b7b49d','#354c52',1.4);
  shape([[-33,-47],[0,-68],[33,-47]],gradient(-33,-67,66,20,['#f0bc7d','#9b654b']),'#374652',1.4);
  rect(-17,-35,34,30,10,'#11394c','#bdad88',1);for(let i=0;i<3;i++)line(-12,-29+i*8,12,-29+i*8,'#80baa9',1);
  ctx.restore();
}
function bucket(x,y,s,col,cnt){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  const p=palette(col);oval(0,9,24,6,'#0c2a3970');shape([[-22,-8],[-16,11],[16,11],[22,-8]],gradient(-22,-8,44,19,[p[2],p[1],p[2]]),'#1e3d47',1.1);
  oval(0,-8,22,7,'#0e3546',p[0],1.3);for(let i=0;i<Math.min(cnt,4);i++)bead(-10+i*7,-9+(i%2)*2,4,col,undefined,true);
  text(col+' '+cnt,0,21,10,'#f9f0d9','center',true);ctx.restore();
}
function bloom(x,y,r,col,opacity){
 ctx.save();ctx.globalAlpha=opacity;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+'df');g.addColorStop(.4,col+'79');g.addColorStop(1,col+'00');oval(x,y,r,r,g);ctx.restore();
}
function reeds(x,y,scale,seed){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);oval(0,0,8,3,'#071b2995');
 for(let k=0;k<6;k++){let ang=(k-2.5)*.23,h=6+((seed*19+k*13)%11);ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(k-3,-h*.5,Math.sin(ang)*h,-h);ctx.strokeStyle=['#8bad7b','#658f70','#bed19d'][k%3];ctx.lineWidth=1;ctx.stroke()}
 ctx.restore();
}
function terrace(x,y,s,is){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 oval(0,4,53,19,'#102a35a0','#527269',.7);oval(0,2,48,16,'#526f67','#1f424c',1.2);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;line(33*Math.cos(a),12*Math.sin(a)+2,46*Math.cos(a),16*Math.sin(a)+2,'#92b09a80',1)}
 if(is)oval(0,2,50,18,null,'#ead29d',1.1);
 ctx.restore();
}
function gardenLantern(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 oval(0,1,10,4,'#15323e80');line(0,1,0,-23,'#879e8c',2.5);rect(-5,-22,10,8,2,'#f4d798','#847f60');shape([[-8,-24],[0,-30],[8,-24]],'#365c5c','#789a86',.8);bloom(0,-18,13,'#f3d6a2',.17);ctx.restore();
}
function pathWater(W,trackY,now,active){
 const f=active&&!reduced?now/35:0;ctx.save();ctx.beginPath();ctx.roundRect(15,trackY-22,W-30,44,16);ctx.clip();
 for(let i=0;i<Math.ceil(W/19);i++){const x=((i*21+f)%Math.max(1,W-30))+15,y=trackY-14+(i%4)*8;line(x,y,x+7+(i%3)*4,y,'#acffec59',.9)}ctx.restore();
}
function draw(now=performance.now()){

 const r=canvas.getBoundingClientRect(),W=Math.max(240,r.width||600),H=Math.max(260,r.height||390),dpr=Math.min(2,window.devicePixelRatio||1);
 const cw=Math.round(W*dpr),ch=Math.round(H*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
 const narrow=W<450,margin=narrow?22:48,span=(W-2*margin)/9,X=i=>margin+i*span,trackY=narrow?114:134;
 const cellW=Math.min(53,span*.85),stationY=H-(narrow?75:78),stationH=narrow?62:64,selectedRange=ranges['P'+selected],center=[2,5,7],scale=narrow?.62:.82;
 ctx.fillStyle=gradient(0,0,W,H,['#173447','#4b7b72','#122c3c']);ctx.fillRect(0,0,W,H);
 const t=alpha(now),animated=state?.phase==='running'&&auto&&!reduced;paintPositions=[];
 const sky=ctx.createRadialGradient(W*.23,41,3,W*.23,41,W*.72);sky.addColorStop(0,'#dfd0983d');sky.addColorStop(1,'#34575d00');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // Painted skyline, folded paper mountains, layered gardens and deterministic landscape grains.
 shape([[0,0],[W,0],[W,trackY-30],[W*.86,trackY-68],[W*.71,trackY-103],[W*.58,trackY-64],[W*.46,trackY-110],[W*.28,trackY-62],[W*.15,trackY-90],[0,trackY-59]],'#8ca79b');
 shape([[0,trackY-60],[W*.12,trackY-35],[W*.28,trackY-74],[W*.39,trackY-31],[W*.64,trackY-64],[W*.8,trackY-36],[W,trackY-54],[W,trackY+70],[0,trackY+70]],'#466e68');
 shape([[0,trackY+48],[W*.15,trackY+30],[W*.36,trackY+54],[W*.57,trackY+32],[W*.82,trackY+51],[W,trackY+35],[W,H],[0,H]],'#294f54');
 shape([[0,trackY+77],[W*.15,trackY+61],[W*.32,trackY+87],[W*.51,trackY+69],[W*.69,trackY+96],[W,trackY+77],[W,H],[0,H]],'#355950');
 shape([[0,trackY+110],[W*.25,trackY+92],[W*.42,trackY+116],[W*.66,trackY+98],[W,trackY+122],[W,H],[0,H]],'#233f45');
 for(let i=0;i<Math.ceil(W/8);i++){const a=(Math.sin(i*73.31)*43758.5453)%1,b=Math.abs(a);const x=i*8,y=trackY-44-b*25; if(i%4===0)tree(x,y,narrow?.36:.54,i%8===0);else if(i%7===0)stone(x,trackY+65+(b*17),3+4*b);else{line(x,trackY+50+b*27,x+5,trackY+48+b*27,'#96b5a229',.7);if(i%5===0)reeds(x,trackY+71+b*36,narrow?.65:1,i)}}
 // Separate plate beneath water with beveled retaining edge and hand laid planks.
 rect(9,trackY-33,W-18,70,19,'#162f3b','#b0b4a2',1.1);
 rect(12,trackY-29,W-24,58,17,gradient(0,trackY-29,0,58,['#788a87','#47696d','#8b9a8c']),'#283f45',1.3);
 rect(15,trackY-22,W-30,44,16,gradient(0,trackY-22,0,44,['#164a62','#2c9094','#17566c']),'#bacbb4',1.3);
 pathWater(W,trackY,now,animated);
 for(let i=0;i<9;i++){const xx=(X(i)+X(i+1))/2;shape([[xx-4,trackY-4],[xx+2,trackY],[xx-4,trackY+4]],'#c1eee5a0')}
 for(let i=0;i<10;i++){
   const x=X(i),active=selectedRange.includes(i);
   rect(x-cellW/2,trackY-17,cellW,34,5,active?'#b9efc42e':'#10374829',active?'#c7efb2':'#80b9b88c',active?1.5:.7);
   text('x'+i,x,trackY+36,narrow?9:11,'#e4e8d6','center',true);
 }
 // Three independent range bands. Each tower is connected to its exact grid cell.
 const laneY=trackY-(narrow?40:44);
 for(let i=0;i<3;i++){
   const n=i+1,rr=ranges['P'+n],x1=X(rr[0])-cellW*.48,x2=X(rr.at(-1))+cellW*.48,yy=laneY-i*(narrow?9:11),on=selected===n;
   rect(x1-2,yy-4,x2-x1+4,8,3,on?'#f2d78b':'#8fa99bb0',null);
   text('P'+n,(x1+x2)/2,yy-9,narrow?9:10,on?'#fff4bd':'#dce6ce','center',true);
   line(X(center[i]),trackY+40,X(center[i]),stationY-42,'#d6c994a0',2);
 }
 gate(X(0),trackY+5,scale);shrine(X(9),trackY+5,scale,state?.clarity??3);
 // Only a visual projection between actual logical grid states.
 const current=state?.active||[];
 for(const beadState of current){
   let cell=animated?presentedCell(beadState,t):beadState.x;
   const lane=current.filter(q=>q.x===beadState.x),idx=lane.findIndex(q=>q.id===beadState.id),size=Math.min(narrow?9.5:13,cellW*.33);
   const y=trackY+(idx-(lane.length-1)/2)*Math.min(14,size*1.2),px=X(cell);
   if(animated&&t<1){const col=palette(beadState.color)[0];line(px-span*.22,y,px-4,y,col+'99',2);bloom(px,y,19,col,.65)}
   bead(px,y,size,beadState.color,beadState.id,narrow||lane.length>1);
   paintPositions.push({id:beadState.id,logicalX:beadState.x,visualX:cell});
 }
 const sortEvents=state?.events?.filter(e=>e.type==='sort')||[],bucketY=stationY-26;
 for(let i=0;i<3;i++)terrace(X(center[i]),stationY-34,scale,i+1===selected);
 for(const i of [0,1,2,3])gardenLantern(W*(.07+i*.285),stationY-28,narrow?.65:1);
 for(const [i,col] of ['A','B'].entries())bucket(W*(i===0?.16:.86),bucketY,scale,col,sortEvents.filter(e=>e.color===col).length);
 for(let i=0;i<3;i++){
   const n=i+1,st=state?.stations['P'+n],ready=st&&state.globalTick>=st.nextReady;
   const fresh=sortEvents.find(e=>e.slot==='P'+n&&e.globalTick===state.globalTick&&e.localTick===state.localTick&&e.wave===state.wave);
   if(fresh){
     const p=palette(fresh.color),sx=X(fresh.x),tx=X(center[i]),ty=stationY-36-scale*49;
     ctx.save();ctx.setLineDash([4,3]);line(sx,trackY,tx,ty,p[0],1.8);ctx.restore();
     const k=animated?t:1,stage=k<.58?k/.58:(k-.58)/.42,u=stage*stage*(3-2*stage);
     const bx=W*(fresh.color==='A'?.16:.86),by=bucketY-scale*8;
     const mx=k<.58?sx+(tx-sx)*u:tx+(bx-tx)*u,my=k<.58?trackY+(ty-trackY)*u-Math.sin(Math.PI*u)*10:ty+(by-ty)*u-Math.sin(Math.PI*u)*14;
     bloom(tx,ty,35,p[0],animated?1-k*.8:.44);
     if(animated){if(k>.58){line(tx,ty,bx,by,p[0]+'7a',1.2);bloom(bx,by,18,p[0],u*.6)}bead(mx,my,7,fresh.color,undefined,true)}
     else bead(tx,ty,7,fresh.color,undefined,true);
     ctx.save();ctx.globalAlpha=animated?Math.max(.15,1-k):.9;text('+1',tx+22,ty-16-(animated?u*15:0),12,'#fff0ae','center',true);ctx.restore();
   }
   fort(X(center[i]),stationY-36,scale,st,n,ready,!!fresh,n===selected);
 }
 // HUD embedded into map: clear entry and exit, wave, selected range and event colors.
 rect(10,9,W-20,narrow?30:39,7,'#102e3be8','#89a8a48c',1);
 text('清泉防线  /  '+(state?.wave??0)+'/3 波',19,narrow?24:28,narrow?11:13,'#f2f0d9','left',true);
 text('核心 '+(state?.clarity??3)+'/3   ·   '+(state?.sorted??0)+'/22',W-19,narrow?24:28,narrow?10:13,'#dff3b3','right',true);
 if(!narrow){text('入口',X(0),trackY+55,10,'#f9e6b5','center',true);text('核心',X(9),trackY+55,10,'#f9e6b5','center',true)}
 const mapStations=[],cards=[],pad=narrow?8:17,gap=narrow?5:8,cardW=(W-2*pad-2*gap)/3;
 for(let i=0;i<3;i++){
   const n=i+1,x=pad+i*(cardW+gap),st=state?.stations['P'+n],is=n===selected,ready=st&&state.globalTick>=st.nextReady;
   cards.push({n,x,y:stationY,w:cardW,h:stationH});
   rect(x,stationY,cardW,stationH,9,gradient(x,stationY,0,stationH,[is?'#355e63':'#204550','#183844']),is?'#f2d28c':'#668f8d',is?2:1);
   text('P'+n+'  '+rangeText(n),x+cardW/2,stationY+12,narrow?10:12,'#fae9b7','center',true);
   if(st){bead(x+14,stationY+33,7,st.color,undefined,true);text(st.color+' L'+st.level+' · CD'+st.cooldown,x+cardW*.55,stationY+32,narrow?9:12,'#f0f0e5','center',true);text(ready?'可排序':'冷却 '+Math.max(0,st.nextReady-state.globalTick),x+cardW/2,stationY+51,10,ready?'#c0e9a2':'#f9bf91','center',true)}
   else {text('空站位  ＋',x+cardW/2,stationY+33,narrow?11:13,'#d0e2d1','center',true);text('选择建造',x+cardW/2,stationY+51,10,'#94b4ad','center')}
 }
 for(let i=0;i<3;i++){const x=X(center[i]),n=i+1,st=state?.stations['P'+n];mapStations.push({n,x:x-42*scale,y:stationY-36-(st?93:26)*scale,w:84*scale,h:(st?118:55)*scale})}
 view={w:W,h:H,stations:cards,mapStations,coverage:ranges,selectedRange:[...selectedRange]};
 const leak=(state?.events||[]).find(e=>e.type==='leak'&&e.wave===state.wave&&e.localTick===state.localTick);
 if(leak){bloom(X(9),trackY-9,45,'#ff9e79',.68);text('−1',X(9)-16,trackY-30,15,'#ffe2bd','center',true)}

 if(state&&['won','lost'].includes(state.phase)){
   const win=state.phase==='won',cx=W/2,ww=W*(narrow?.86:.56),hh=narrow?61:68,yy=trackY-hh/2;
   rect(cx-ww/2,yy,ww,hh,12,win?'#1b543de8':'#712d3de8',win?'#d2f39e':'#ffab90',2);
   text(win?'清泉守护成功！':'清晰核心耗尽',cx,yy+19,narrow?14:20,'#fff5d1','center',true);
   text((win?'三波完成':'重置并尝试新的布位')+'  ·  '+state.sorted+'/22 分流 · '+state.clarity+'/3',cx,yy+43,narrow?10:12,'#f5e9bd','center',true);
 }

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
  presentation:()=>({selected,auto,notice:message,rejected:bad}),
  visualState:()=>({positions:paintPositions.map(q=>({...q})),mapStations:copy(view.mapStations||[]),reducedMotion:reduced,animated:state?.phase==='running'&&auto&&!reduced})
});
init();
})();


