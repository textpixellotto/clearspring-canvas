// Independent reference of the frozen abstract paper-bead sorting contract.
// Not an industrial filtration model. Not the delivered game implementation.
'use strict';
const SLOTS=['P1','P2','P3'];
const INPUT=[
 [[0,'B'],[4,'B'],[5,'A'],[9,'A']],
 [[0,'B'],[1,'B'],[2,'B'],[7,'A'],[9,'A'],[11,'A']],
 [[3,'A'],[4,'A'],[5,'A'],[6,'A'],[6,'B'],[7,'A'],[7,'B'],[8,'A'],[8,'B'],[9,'B'],[10,'B'],[11,'B']]
];
let next=1;
const WAVES=INPUT.map((rows,w)=>rows.map(([local,color])=>({id:next++,color,wave:w+1,spawnLocal:local})));
const clone=x=>JSON.parse(JSON.stringify(x));
const fifo=(a,b)=>a.spawnTick-b.spawnTick||a.id-b.id;
const cover=x=>Number.isInteger(x)&&x>=1&&x<=3;
function createGame(){
 return {phase:'plan',wave:0,completedWaves:0,globalTick:0,localTick:0,generated:0,sorted:0,leaked:0,
         points:8,clarity:3,buildSpend:0,upgradeSpend:0,waveGenerated:0,waveSorted:0,waveLeaked:0,
         stations:Object.fromEntries(SLOTS.map(x=>[x,null])),active:[],events:[],outcome:null};
}
function event(s,type,fields={}){
 s.events.push({type,wave:s.wave,localTick:s.localTick,globalTick:s.globalTick,...fields});
}
function spawnAt(s){
 for(const b of WAVES[s.wave-1].filter(b=>b.spawnLocal===s.localTick)){
   const bead={...b,spawnTick:s.globalTick,x:0};
   s.active.push(bead);s.generated++;s.waveGenerated++;
   event(s,'spawn',{id:b.id,color:b.color,x:0,spawnLocal:b.spawnLocal,spawnTick:s.globalTick});
 }
}
function tick(s){
 s.globalTick++;s.localTick++;
 const escaped=[],present=[];
 for(const b of s.active){const q={...b,x:b.x+1};(q.x>=4?escaped:present).push(q);}
 s.active=present;
 for(const b of escaped){s.leaked++;s.waveLeaked++;event(s,'leak',{id:b.id,color:b.color,x:b.x,spawnLocal:b.spawnLocal,spawnTick:b.spawnTick,clarityAfter:Math.max(0,3-s.leaked)});}
 s.clarity=Math.max(0,3-s.leaked);
 if(s.clarity===0){s.phase='lost';s.outcome='loss';event(s,'loss',{generated:s.generated,sorted:s.sorted,leaked:s.leaked,points:s.points,clarity:s.clarity});return;}
 spawnAt(s);
 for(const slot of SLOTS){
   const st=s.stations[slot];
   if(!st||st.nextReady>s.globalTick)continue;
   const match=s.active.filter(b=>b.color===st.color&&cover(b.x)).sort(fifo)[0];
   if(!match)continue;
   s.active=s.active.filter(b=>b.id!==match.id);
   s.sorted++;s.waveSorted++;s.points++;
   st.nextReady=s.globalTick+st.cooldown;
   event(s,'sort',{id:match.id,color:match.color,x:match.x,spawnLocal:match.spawnLocal,spawnTick:match.spawnTick,slot,level:st.level,cooldown:st.cooldown,nextReady:st.nextReady,pointsAfter:s.points});
 }
 if(s.waveGenerated===WAVES[s.wave-1].length&&s.active.length===0){
   s.completedWaves++;event(s,'waveEnd',{waveGenerated:s.waveGenerated,waveSorted:s.waveSorted,waveLeaked:s.waveLeaked,points:s.points,clarity:s.clarity});
   if(s.wave===WAVES.length){s.phase='won';s.outcome='win';event(s,'win',{generated:s.generated,sorted:s.sorted,leaked:s.leaked,points:s.points,clarity:s.clarity});}
   else s.phase='plan';
 }
}
function dispatch(input,a){
 const no=reason=>({state:input,ok:false,reason});
 if(!a||typeof a.type!=='string')return no('INVALID_ACTION');
 if(a.type==='RESET')return {state:createGame(),ok:true,reason:null};
 if(['won','lost'].includes(input.phase))return no('TERMINAL_LOCK');
 const s=clone(input);
 switch(a.type){
 case 'BUILD':
  if(s.phase!=='plan')return no('NOT_PLANNING');
  if(!SLOTS.includes(a.slot))return no('INVALID_SLOT');
  if(!['A','B'].includes(a.color))return no('INVALID_COLOR');
  if(s.stations[a.slot])return no('OCCUPIED_SLOT');
  if(s.points<4)return no('INSUFFICIENT_POINTS');
  s.points-=4;s.buildSpend+=4;s.stations[a.slot]={slot:a.slot,color:a.color,level:1,cooldown:2,nextReady:s.globalTick};
  event(s,'build',{slot:a.slot,color:a.color});break;
 case 'UPGRADE':
  if(s.phase!=='plan')return no('NOT_PLANNING');
  if(!SLOTS.includes(a.slot))return no('INVALID_SLOT');
  if(!s.stations[a.slot])return no('EMPTY_SLOT');
  if(s.stations[a.slot].level>=2)return no('MAX_LEVEL');
  if(s.points<3)return no('INSUFFICIENT_POINTS');
  s.points-=3;s.upgradeSpend+=3;s.stations[a.slot].level=2;s.stations[a.slot].cooldown=1;
  event(s,'upgrade',{slot:a.slot});break;
 case 'START_WAVE':
  if(s.phase!=='plan'||s.wave>=3)return no('NOT_PLANNING');
  s.wave++;s.localTick=0;s.waveGenerated=0;s.waveSorted=0;s.waveLeaked=0;s.phase='running';
  event(s,'waveStart',{planned:WAVES[s.wave-1].length});spawnAt(s);break;
 case 'TICK':
  if(s.phase!=='running')return no('NOT_RUNNING');
  tick(s);break;
 case 'STEP':
  if(s.phase!=='paused')return no('NOT_PAUSED');
  tick(s);break;
 case 'PAUSE':
  if(s.phase!=='running')return no('NOT_RUNNING');
  s.phase='paused';event(s,'pause');break;
 case 'RESUME':
  if(s.phase!=='paused')return no('NOT_PAUSED');
  s.phase='running';event(s,'resume');break;
 default:return no('UNKNOWN_ACTION');
 }
 return {state:s,ok:true,reason:null};
}
function replay(actions){
 let s=createGame();const results=[];
 for(const a of actions){const r=dispatch(s,a);s=r.state;results.push({ok:r.ok,reason:r.reason});}
 return {state:s,results};
}
module.exports={SLOTS,WAVES,createGame,dispatch,replay,snapshot:clone,cover};
