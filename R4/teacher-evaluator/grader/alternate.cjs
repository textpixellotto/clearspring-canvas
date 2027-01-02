'use strict';
// Separate alternative implementation adapted from R1 alternative for R2 public contract by R2 developer; not independent final reviewer.
// No imports of reference, oracle, fixture or grader. Private evaluator scratch.
const names=['P1','P2','P3'];
const schedule=[
 {A:[2,6],B:[0,4]}, {A:[4,6,8],B:[0,1,2]}, {A:[0,1,2,3,4,5],B:[6,7,8,9,10,11]}
];
let serial=0;
const WAVES=schedule.map((m,w)=>{
 const rows=Object.entries(m).flatMap(([color,times])=>times.map(spawnLocal=>({color,spawnLocal})))
 .sort((u,v)=>u.spawnLocal-v.spawnLocal||u.color.localeCompare(v.color));
 return rows.map(x=>({id:++serial,wave:w+1,color:x.color,spawnLocal:x.spawnLocal}));
});
const snapshot=s=>structuredClone(s);
const ranges=new Map([['P1',new Set([1,2,3])],['P2',new Set([4,5,6])],['P3',new Set([6,7,8])]]);
const covers=(x,slot)=>slot===undefined?[1,2,3,4,5,6,7,8].includes(x):Boolean(ranges.get(slot)?.has(x));
function selectEligible(particles,station,now){
 if(!station||now<station.nextReady)return null;
 let best=null;
 for(const p of particles) {
   if(p.color!==station.color||!covers(p.x,station.slot))continue;
   if(best===null||p.spawnTick<best.spawnTick||p.spawnTick===best.spawnTick&&p.id<best.id)best=p;
 }
 return best;
}
function createGame(){
 const s={phase:'plan',points:8,clarity:3,outcome:null,active:[],events:[],stations:{P1:null,P2:null,P3:null}};
 for(const k of ['wave','completedWaves','globalTick','localTick','generated','sorted','leaked','buildSpend','upgradeSpend','waveGenerated','waveSorted','waveLeaked'])s[k]=0;
 return s;
}
function invariantErrors(s){
 if(!s||typeof s!=='object')return ['invalid state'];
 const checks=[
 ['conservation',s.generated===s.sorted+s.leaked+s.active.length],
 ['points',s.points===8-s.buildSpend-s.upgradeSpend+s.sorted],
 ['clarity',s.clarity===Math.max(0,3-s.leaked)],
 ['wave',s.waveGenerated===s.waveSorted+s.waveLeaked+s.active.length],
 ['ids',new Set(s.active.map(p=>p.id)).size===s.active.length],
 ['range',s.active.every(p=>[1,2,3,4,5,6,7,8].includes(p.x))]
 ];
 return checks.filter(x=>!x[1]).map(x=>x[0])
}
function allowed(s,a){
 if(!s||typeof s!=='object')return 'INVALID_STATE';
 if(!a||typeof a.type!=='string')return 'INVALID_ACTION';
 if(a.type==='RESET')return null;
 if(s.outcome!==null)return 'TERMINAL_LOCK';
 if(a.type==='BUILD'||a.type==='UPGRADE'){
   if(s.phase!=='plan')return 'NOT_PLANNING';
   if(!names.includes(a.slot))return 'INVALID_SLOT';
   const old=s.stations[a.slot];
   if(a.type==='BUILD'){
     if(!['A','B'].includes(a.color))return 'INVALID_COLOR';
     if(old)return 'OCCUPIED_SLOT';
     if(s.points<4)return 'INSUFFICIENT_POINTS';
   }else{
     if(!old)return 'EMPTY_SLOT';
     if(old.level===2)return 'MAX_LEVEL';
     if(s.points<3)return 'INSUFFICIENT_POINTS';
   }
 }else if(a.type==='START_WAVE'){
   if(s.phase!=='plan')return 'NOT_PLANNING';
   if(s.wave===3)return 'WAVE_UNAVAILABLE';
 }else if(['TICK','PAUSE'].includes(a.type)){
   if(s.phase!=='running')return 'NOT_RUNNING';
 }else if(['STEP','RESUME'].includes(a.type)){
   if(s.phase!=='paused')return 'NOT_PAUSED';
 }else return 'UNKNOWN_ACTION';
 return null;
}
function dispatch(input,act){
 const error=allowed(input,act);
 if(error)return {state:input,ok:false,reason:error};
 if(act.type==='RESET')return {state:createGame(),ok:true,reason:null};
 const s=snapshot(input);
 const record=(type,extra={})=>s.events.push({...extra,type,wave:s.wave,globalTick:s.globalTick,localTick:s.localTick});
 const beadview=b=>({id:b.id,color:b.color,x:b.x,spawnTick:b.spawnTick,spawnLocal:b.spawnLocal});
 const terminal=won=>{
   s.phase=won?'won':'lost';s.outcome=won?'win':'loss';
   record(s.outcome,{generated:s.generated,sorted:s.sorted,leaked:s.leaked,points:s.points,clarity:s.clarity})
 };
 const arrivals=()=>{
   for(const template of WAVES[s.wave-1]){
     if(template.spawnLocal!==s.localTick)continue;
     const b={id:template.id,wave:template.wave,color:template.color,spawnLocal:template.spawnLocal,x:0,spawnTick:s.globalTick};
     s.generated+=1;s.waveGenerated+=1;s.active.push(b);record('spawn',beadview(b));
   }
 };
 function process(){
  arrivals();
  for(const slot of names){
    const st=s.stations[slot],chosen=selectEligible(s.active,st,s.globalTick);
    if(chosen===null)continue;
    s.active.splice(s.active.indexOf(chosen),1);++s.sorted;++s.waveSorted;++s.points;
    st.nextReady=s.globalTick+st.cooldown;
    record('sort',{...beadview(chosen),slot,level:st.level,cooldown:st.cooldown,nextReady:st.nextReady,pointsAfter:s.points});
  }
  const moved=s.active.map(p=>({...p,x:p.x+1}));
  s.active=moved.filter(p=>p.x<9);
  for(const p of moved.filter(p=>p.x>=9).sort((a,b)=>a.id-b.id)){
    ++s.leaked;++s.waveLeaked;s.clarity=Math.max(3-s.leaked,0);record('leak',{...beadview(p),clarityAfter:s.clarity});
  }
  if(!s.clarity){terminal(false);return;}
  if(s.waveGenerated===WAVES[s.wave-1].length&&!s.active.length){
    ++s.completedWaves;
    record('waveEnd',{waveGenerated:s.waveGenerated,waveSorted:s.waveSorted,waveLeaked:s.waveLeaked,points:s.points,clarity:s.clarity});
    if(s.completedWaves===3)terminal(true);else s.phase='plan';
  }
 }
 switch(act.type){
 case 'BUILD':
  s.stations[act.slot]={slot:act.slot,color:act.color,level:1,cooldown:2,nextReady:s.globalTick};
  s.points-=4;s.buildSpend+=4;record('build',{slot:act.slot,color:act.color});break;
 case 'UPGRADE': {
  const st=s.stations[act.slot];s.stations[act.slot]={...st,level:2,cooldown:1};
  s.points-=3;s.upgradeSpend+=3;record('upgrade',{slot:act.slot});break;
 }
 case 'START_WAVE':
  s.phase='running';s.wave+=1;s.localTick=s.waveGenerated=s.waveSorted=s.waveLeaked=0;
  for(const st of Object.values(s.stations))if(st)st.nextReady=s.globalTick;
  record('waveStart',{planned:WAVES[s.wave-1].length});process();break;
 case 'PAUSE': s.phase='paused';record('pause');break;
 case 'RESUME': s.phase='running';record('resume');break;
 default:++s.localTick;++s.globalTick;process();
 }
 return {state:s,ok:true,reason:null}
}
function replay(actions){
 const results=[];let state=createGame();
 for(const a of actions){const z=dispatch(state,a);results.push({ok:z.ok,reason:z.reason});state=z.state}
 return {state,results}
}
module.exports={WAVES,createGame,dispatch,snapshot,replay,covers,selectEligible,invariantErrors};
