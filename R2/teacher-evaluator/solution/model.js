/* ClearSpring Defense R2. Original non-combat Canvas game. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./levels.js'):root.ClearSpringLevels);if(typeof module==='object'&&module.exports)module.exports=api;else root.ClearSpring=api;})(globalThis,function(levels){
'use strict';
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o};
const snapshot=s=>JSON.parse(JSON.stringify(s));
const SLOTS=['P1','P2','P3'], COLORS=['A','B'];
const constants=freeze({SLOTS,COLORS,INITIAL_POINTS:8,MAX_CLARITY:3,BUILD_COST:4,UPGRADE_COST:3,BASIC_COOLDOWN:2,UPGRADED_COOLDOWN:1,SPAWN_X:0,LEAK_X:9,WAVE_COUNTS:[4,6,12],TOTAL_PARTICLES:22,TICK_MS:levels.tickMs,RADIUS:levels.manhattanRadius,POSITIONS:levels.positions,COVERAGE:{P1:[1,2,3],P2:[4,5,6],P3:[6,7,8]}});
const schedules=levels.input;
let id=0;const WAVES=freeze(schedules.map((w,i)=>w.map(([spawnLocal,color])=>({id:++id,wave:i+1,color,spawnLocal}))));
const ACTIONS=freeze(['BUILD','UPGRADE','START_WAVE','TICK','PAUSE','RESUME','STEP','RESET']);
function createGame(){return freeze({phase:'plan',wave:0,completedWaves:0,globalTick:0,localTick:0,generated:0,sorted:0,leaked:0,points:8,clarity:3,buildSpend:0,upgradeSpend:0,waveGenerated:0,waveSorted:0,waveLeaked:0,stations:{P1:null,P2:null,P3:null},active:[],events:[],outcome:null})}
function covers(x,slot){if(!Number.isInteger(x)||x<1||x>8)return false;if(slot===undefined)return true;if(!SLOTS.includes(slot))return false;const [sx,sy]=constants.POSITIONS[slot];return Math.abs(x-sx)+Math.abs(sy)<=constants.RADIUS}
function selectEligible(particles,station,globalTick){if(!station||!SLOTS.includes(station.slot)||globalTick<station.nextReady)return null;let best=null;for(const p of particles){if(p.color!==station.color||!covers(p.x,station.slot))continue;if(!best||p.spawnTick<best.spawnTick||p.spawnTick===best.spawnTick&&p.id<best.id)best=p}return best}
function event(s,type,extra={}){s.events.push({type,wave:s.wave,localTick:s.localTick,globalTick:s.globalTick,...extra})}
function beadEvent(s,type,p,extra={}){event(s,type,{id:p.id,color:p.color,spawnLocal:p.spawnLocal,spawnTick:p.spawnTick,x:p.x,...extra})}
function processTick(s){
 // Called also for wave-local tick 0. Births at x0 cannot be filtered;
 // station service BEFORE movement. Survivors then advance one cell.
 for(const t of WAVES[s.wave-1])if(t.spawnLocal===s.localTick){const p={...t,spawnTick:s.globalTick,x:0};s.active.push(p);s.generated++;s.waveGenerated++;beadEvent(s,'spawn',p)}
 for(const slot of SLOTS){const st=s.stations[slot],p=selectEligible(s.active,st,s.globalTick);if(!p)continue;s.active=s.active.filter(q=>q.id!==p.id);s.sorted++;s.waveSorted++;s.points++;st.nextReady=s.globalTick+st.cooldown;beadEvent(s,'sort',p,{slot,level:st.level,cooldown:st.cooldown,nextReady:st.nextReady,pointsAfter:s.points})}
 const moved=s.active.map(p=>({...p,x:p.x+1}));
 s.active=moved.filter(p=>p.x<constants.LEAK_X);
 for(const p of moved.filter(p=>p.x>=constants.LEAK_X).sort((a,b)=>a.id-b.id)){
  s.leaked++;s.waveLeaked++;s.clarity=Math.max(0,3-s.leaked);beadEvent(s,'leak',p,{clarityAfter:s.clarity});
 }
 if(s.clarity===0){s.phase='lost';s.outcome='loss';event(s,'loss',{generated:s.generated,sorted:s.sorted,leaked:s.leaked,points:s.points,clarity:s.clarity});return}
 if(s.waveGenerated===WAVES[s.wave-1].length&&!s.active.length){s.completedWaves=s.wave;event(s,'waveEnd',{waveGenerated:s.waveGenerated,waveSorted:s.waveSorted,waveLeaked:s.waveLeaked,points:s.points,clarity:s.clarity});if(s.wave===3){s.phase='won';s.outcome='win';event(s,'win',{generated:s.generated,sorted:s.sorted,leaked:s.leaked,points:s.points,clarity:s.clarity})}else s.phase='plan'}
}
function invariantErrors(s){
 if(!s||typeof s!=='object')return ['INVALID_STATE'];const errors=[];
 if(!['plan','running','paused','won','lost'].includes(s.phase))errors.push('PHASE');
 const count=['wave','completedWaves','globalTick','localTick','generated','sorted','leaked','points','clarity','buildSpend','upgradeSpend','waveGenerated','waveSorted','waveLeaked'];
 if(count.some(k=>!Number.isSafeInteger(s[k])||s[k]<0))errors.push('COUNTERS');
 if(!Array.isArray(s.active)||!Array.isArray(s.events)||!s.stations)return errors.concat('SHAPE');
 if(s.generated!==s.active.length+s.sorted+s.leaked)errors.push('BEAD_CONSERVATION');
 if(s.points!==8-s.buildSpend-s.upgradeSpend+s.sorted)errors.push('POINT_CONSERVATION');
 if(s.clarity!==Math.max(0,3-s.leaked))errors.push('CLARITY');
 if(s.waveGenerated!==s.active.length+s.waveSorted+s.waveLeaked)errors.push('WAVE_CONSERVATION');
 if(s.generated>22||s.wave>3||s.completedWaves>s.wave)errors.push('BOUNDS');
 const ids=new Set(); for(const p of s.active){if(!p||!Number.isSafeInteger(p.id)||p.id<1||p.id>22||ids.has(p.id)||!COLORS.includes(p.color)||!Number.isInteger(p.x)||p.x<1||p.x>8||p.wave!==s.wave||!Number.isSafeInteger(p.spawnTick)||p.spawnTick>s.globalTick||p.spawnTick<0)errors.push('ACTIVE');if(p)ids.add(p.id)}
 let b=0,u=0;for(const slot of SLOTS){const st=s.stations[slot];if(st===null)continue;if(!st||st.slot!==slot||!COLORS.includes(st.color)||![1,2].includes(st.level)||st.cooldown!==(3-st.level)||!Number.isSafeInteger(st.nextReady)||st.nextReady<0){errors.push('STATION');continue}b+=4;if(st.level===2)u+=3}
 if(b!==s.buildSpend||u!==s.upgradeSpend)errors.push('STATION_BUDGET');
 if((s.phase==='won')!==(s.outcome==='win')||(s.phase==='lost')!==(s.outcome==='loss')||(!['won','lost'].includes(s.phase)&&s.outcome!==null))errors.push('OUTCOME');
 if((s.clarity===0)!==(s.phase==='lost'))errors.push('LOSS_FLAG');
 if(s.phase==='won'&&(s.generated!==22||s.active.length||s.completedWaves!==3))errors.push('WIN_FLAG');
 if(s.phase==='plan'&&s.active.length)errors.push('PLAN_ACTIVE');
 if(['running','paused'].includes(s.phase)&&s.wave<1)errors.push('ACTIVE_WAVE');
 return errors
}
function dispatch(state,a){
 const no=reason=>({state,ok:false,reason});
 if(!a||typeof a!=='object'||typeof a.type!=='string')return no('INVALID_ACTION');
 if(a.type==='RESET')return {state:createGame(),ok:true,reason:null};
 if(invariantErrors(state).length)return no('INVALID_STATE');
 if(['won','lost'].includes(state.phase))return no('TERMINAL_LOCK');
 if(!ACTIONS.includes(a.type))return no('UNKNOWN_ACTION');
 if(['BUILD','UPGRADE'].includes(a.type)){
  if(state.phase!=='plan')return no('NOT_PLANNING');if(!SLOTS.includes(a.slot))return no('INVALID_SLOT');
  const st=state.stations[a.slot];
  if(a.type==='BUILD'){if(!COLORS.includes(a.color))return no('INVALID_COLOR');if(st)return no('OCCUPIED_SLOT');if(state.points<4)return no('INSUFFICIENT_POINTS')}
  else {if(!st)return no('EMPTY_SLOT');if(st.level===2)return no('MAX_LEVEL');if(state.points<3)return no('INSUFFICIENT_POINTS')}
 }else if(a.type==='START_WAVE'){if(state.phase!=='plan')return no('NOT_PLANNING');if(state.completedWaves!==state.wave||state.wave>=3)return no('WAVE_UNAVAILABLE')}
 else if(['TICK','PAUSE'].includes(a.type)){if(state.phase!=='running')return no('NOT_RUNNING')}
 else if(['RESUME','STEP'].includes(a.type)&&state.phase!=='paused')return no('NOT_PAUSED');
 const s=snapshot(state);
 switch(a.type){
 case 'BUILD':s.points-=4;s.buildSpend+=4;s.stations[a.slot]={slot:a.slot,color:a.color,level:1,cooldown:2,nextReady:s.globalTick};event(s,'build',{slot:a.slot,color:a.color});break;
 case 'UPGRADE':{const st=s.stations[a.slot];s.points-=3;s.upgradeSpend+=3;st.level=2;st.cooldown=1;event(s,'upgrade',{slot:a.slot});break}
 case 'START_WAVE':s.wave++;s.localTick=0;s.waveGenerated=s.waveSorted=s.waveLeaked=0;s.phase='running';
  for(const st of Object.values(s.stations))if(st)st.nextReady=s.globalTick;
  event(s,'waveStart',{planned:WAVES[s.wave-1].length});processTick(s);break;
 case 'TICK':case 'STEP':s.localTick++;s.globalTick++;processTick(s);break;
 case 'PAUSE':s.phase='paused';event(s,'pause');break;
 case 'RESUME':s.phase='running';event(s,'resume');break;
 }
 const errors=invariantErrors(s);if(errors.length)throw Error('invariants: '+errors.join(','));
 return {state:freeze(s),ok:true,reason:null}
}
function replay(actions){if(!Array.isArray(actions))throw TypeError('actions must be an array');let state=createGame();const results=[];for(const a of actions){const r=dispatch(state,a);state=r.state;results.push({ok:r.ok,reason:r.reason})}return {state,results}}
return freeze({constants,WAVES,ACTIONS,createGame,dispatch,snapshot,replay,covers,selectEligible,invariantErrors});
});
