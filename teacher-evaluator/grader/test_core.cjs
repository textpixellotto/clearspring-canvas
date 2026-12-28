
'use strict';
// Original executable core acceptance tests. No network, no browser mocks for
// state semantics. The browser-style UMD loading check uses a separate VM.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');
const sourcePath=process.env.CLEARSPRING_CORE_PATH || path.join(__dirname,'core.js');
const original=fs.readFileSync(sourcePath,'utf8');
const MUTANTS={
 'allow-x0':['x>=constants.MIN_SORT_X','x>=constants.SPAWN_X'],
 'reverse-stations':['for (const slot of SLOTS) {\n      const station=s.stations[slot];','for (const slot of [...SLOTS].reverse()) {\n      const station=s.stations[slot];'],
 'fifo-newest':['p.spawnTick<selected.spawnTick','p.spawnTick>selected.spawnTick'],
 'cooldown-off-by-one':['station.nextReady=s.globalTick+station.cooldown;','station.nextReady=s.globalTick+station.cooldown-1;'],
 'third-leak-not-terminal':['if (s.clarity===0) {','if (s.leaked>=4) {'],
 'terminal-unlocked':["if (state.phase==='won'||state.phase==='lost') return reject('TERMINAL_LOCK');","if (false) return reject('TERMINAL_LOCK');"],
 'upgrade-clears-deadline':['st.level=2;st.cooldown=constants.UPGRADED_COOLDOWN;','st.level=2;st.cooldown=constants.UPGRADED_COOLDOWN;st.nextReady=s.globalTick;'],
 'spawn-wrong-time':["[[0,'B'],[4,'B'],[5,'A'],[9,'A']]","[[0,'B'],[3,'B'],[5,'A'],[9,'A']]"]
};
const mode=process.env.CLEARSPRING_MUTANT||'none';
let source=original;
if(mode!=='none'){
  const pair=MUTANTS[mode];
  if(!pair||!source.includes(pair[0]))throw Error('Unknown or unmatched mutation '+mode);
  source=source.replace(pair[0],pair[1]);
}
// With no module or require injected, this is the same classic-script code path
// as file:// offline HTML. All tests exercise the actual exported core object.
const context=vm.createContext({});
vm.runInContext(source,context,{filename:'core.js'});
const C=context.ClearSpring;
const plain=x=>JSON.parse(JSON.stringify(x));
const run=(s,type,extra={})=>{
  const before=JSON.stringify(s);
  const r=C.dispatch(s,{type,...extra});
  assert.equal(r.ok,true,`${type}: ${r.reason}`);
  assert.equal(r.reason,null);
  assert.equal(JSON.stringify(s),before,'input state was mutated');
  assert.deepEqual(plain(C.invariantErrors(r.state)),[]);
  return r.state;
};
const deny=(s,type,extra={},why)=>{
  const before=JSON.stringify(s);
  const r=C.dispatch(s,{type,...extra});
  assert.equal(r.ok,false);
  assert.equal(r.reason,why);
  assert.strictEqual(r.state,s,'invalid transaction must return exact input reference');
  assert.equal(JSON.stringify(r.state),before,'invalid transaction changed state or log');
};
function built(){
  let s=C.createGame();
  s=run(s,'BUILD',{slot:'P1',color:'B'});
  s=run(s,'BUILD',{slot:'P2',color:'A'});
  return s;
}
function playWave(s){
  s=run(s,'START_WAVE');
  let safety=0;
  while(s.phase==='running'){
    s=run(s,'TICK');
    assert.ok(++safety<64,'wave did not terminate');
  }
  return s;
}
function perfect(){
  let s=built();
  s=playWave(s);assert.equal(s.phase,'plan');
  s=run(s,'UPGRADE',{slot:'P1'});
  s=playWave(s);assert.equal(s.phase,'plan');
  s=run(s,'UPGRADE',{slot:'P2'});
  return playWave(s);
}
const expectations=[
  [1,1,1,'B','P1'],[1,5,2,'B','P1'],[1,6,3,'A','P2'],[1,10,4,'A','P2'],
  [2,1,5,'B','P1'],[2,2,6,'B','P1'],[2,3,7,'B','P1'],[2,8,8,'A','P2'],[2,10,9,'A','P2'],[2,12,10,'A','P2'],
  [3,4,11,'A','P2'],[3,5,12,'A','P2'],[3,6,13,'A','P2'],
  [3,7,15,'B','P1'],[3,7,14,'A','P2'],[3,8,17,'B','P1'],[3,8,16,'A','P2'],
  [3,9,19,'B','P1'],[3,9,18,'A','P2'],[3,10,20,'B','P1'],[3,11,21,'B','P1'],[3,12,22,'B','P1']
];

test('P01: native global export, clean initial state, strict editable-path coverage',()=>{
  assert.equal(typeof C.dispatch,'function');
  const s=C.createGame();
  assert.deepEqual(plain([s.phase,s.wave,s.globalTick,s.localTick,s.points,s.clarity,s.generated,s.sorted,s.leaked]),['plan',0,0,0,8,3,0,0,0]);
  assert.equal(s.active.length,0);assert.equal(s.events.length,0);
  assert.ok(Object.isFrozen(s)&&Object.isFrozen(s.stations));
  for(const x of [1,2,3])assert.equal(C.covers(x),true);
  for(const x of [0,4,-1,5,1.5,'1',null,NaN,Infinity])assert.equal(C.covers(x),false);
});
test('W01: exact authored schedules, unique numeric IDs and fixed counts',()=>{
  const birth=[[[0,'B'],[4,'B'],[5,'A'],[9,'A']],[[0,'B'],[1,'B'],[2,'B'],[7,'A'],[9,'A'],[11,'A']],
    [[3,'A'],[4,'A'],[5,'A'],[6,'A'],[6,'B'],[7,'A'],[7,'B'],[8,'A'],[8,'B'],[9,'B'],[10,'B'],[11,'B']]];
  assert.deepEqual(plain(C.WAVES.map(w=>w.map(p=>[p.spawnLocal,p.color]))),birth);
  assert.deepEqual(plain(C.WAVES.flat().map(p=>p.id)),Array.from({length:22},(_,i)=>i+1));
  assert.deepEqual(plain(C.WAVES.map(w=>w.length)),[4,6,12]);
  assert.ok(Object.isFrozen(C.WAVES[2][0]));
});
test('P01/P02: natural START displays x0 and first sort only after advance',()=>{
  let s=built();s=run(s,'START_WAVE');
  assert.equal(s.globalTick,0);assert.equal(s.localTick,0);
  assert.deepEqual(plain(s.active.map(p=>[p.id,p.color,p.x,p.spawnTick])),[[1,'B',0,0]]);
  assert.equal(s.sorted,0);assert.equal(s.generated,1);
  assert.equal(s.events.filter(e=>e.type==='sort').length,0);
  s=run(s,'TICK');
  assert.equal(s.active.length,0);assert.equal(s.sorted,1);
  const e=s.events.find(e=>e.type==='sort');
  assert.deepEqual(plain([e.id,e.x,e.slot,e.globalTick,e.localTick]),[1,1,'P1',1,1]);
  assert.equal(s.phase,'running','must wait for future scheduled births');
});
test('P02: explicit synthetic FIFO with mismatched colors and excluded endpoints',()=>{
  const st={slot:'P1',color:'B',level:1,cooldown:2,nextReady:7};
  const beads=[
    {id:4,color:'B',x:0,spawnTick:0},
    {id:3,color:'A',x:2,spawnTick:0},
    {id:5,color:'B',x:4,spawnTick:0},
    {id:9,color:'B',x:1,spawnTick:2},
    {id:8,color:'B',x:3,spawnTick:2},
    {id:7,color:'B',x:2,spawnTick:3}
  ];
  const copy=JSON.stringify(beads);
  assert.equal(C.selectEligible(beads,st,6),null);
  assert.equal(C.selectEligible(beads,st,7).id,8);
  assert.equal(C.selectEligible(beads.filter(p=>p.id!==8),st,7).id,9);
  assert.equal(JSON.stringify(beads),copy);
});
test('P02: natural deterministic station priority and no duplicate sorting',()=>{
  let s=C.createGame();
  s=run(s,'BUILD',{slot:'P3',color:'B'});s=run(s,'BUILD',{slot:'P1',color:'B'});
  s=run(s,'START_WAVE');s=run(s,'TICK');
  const sorts=s.events.filter(e=>e.type==='sort');
  assert.equal(sorts.length,1);assert.equal(sorts[0].id,1);assert.equal(sorts[0].slot,'P1');
  assert.equal(s.stations.P3.nextReady,0,'unused station must not advance cooldown');
});
test('P02: two same-color stations consume distinct oldest/tied candidates in a synthetic valid-ledger state',()=>{
  let s=C.createGame();
  s=run(s,'BUILD',{slot:'P1',color:'B'});s=run(s,'BUILD',{slot:'P2',color:'B'});s=run(s,'START_WAVE');
  s=C.snapshot(s);
  // Deliberately crafted test state; not represented as a naturally played path.
  Object.assign(s,{globalTick:6,localTick:6,generated:3,waveGenerated:3,
    active:[{id:3,wave:1,color:'B',spawnLocal:2,spawnTick:2,x:2},
            {id:2,wave:1,color:'B',spawnLocal:1,spawnTick:1,x:1},
            {id:1,wave:1,color:'B',spawnLocal:1,spawnTick:1,x:2}]});
  s=run(s,'TICK');
  assert.deepEqual(plain(s.events.filter(e=>e.type==='sort').map(e=>[e.id,e.slot,e.x])),[[1,'P1',3],[2,'P2',2]]);
  assert.equal(s.active.length,1);assert.equal(s.active[0].id,3);assert.equal(s.active[0].x,3);
  s=run(s,'TICK');
  assert.equal(s.leaked,1);assert.equal(s.active.length,0);
  assert.equal(s.events.filter(e=>e.type==='leak').at(-1).x,4);
});
test('P03: basic cooldown exactly t+2 and upgraded exactly t+1',()=>{
  let s=built();s=run(s,'START_WAVE');s=run(s,'TICK');
  assert.equal(s.stations.P1.nextReady,3);
  let e=s.events.find(e=>e.type==='sort');assert.equal(e.globalTick,1);assert.equal(e.cooldown,2);
  s=C.createGame();s=run(s,'BUILD',{slot:'P1',color:'B'});s=run(s,'UPGRADE',{slot:'P1'});
  s=run(s,'START_WAVE');s=run(s,'TICK');
  e=s.events.find(e=>e.type==='sort');
  assert.equal(e.cooldown,1);assert.equal(e.nextReady,2);assert.equal(s.stations.P1.nextReady,2);
});
test('P03: cross-wave deadline remains global; upgrade cannot erase previous cooldown',()=>{
  let s=playWave(built());assert.equal(s.globalTick,10);
  assert.equal(s.stations.P2.nextReady,12);
  s=run(s,'UPGRADE',{slot:'P2'});assert.equal(s.stations.P2.cooldown,1);
  assert.equal(s.stations.P2.nextReady,12);
  s=run(s,'START_WAVE');assert.equal(s.globalTick,10);assert.equal(s.localTick,0);
  assert.equal(s.stations.P2.nextReady,12);
});
test('P04: initial placement cost, invalid colors/slots, empty upgrade, duplicate, low budget, max level all atomic',()=>{
  let s=C.createGame();
  deny(s,'BUILD',{slot:'P4',color:'A'},'INVALID_SLOT');
  deny(s,'BUILD',{slot:'P1',color:'C'},'INVALID_COLOR');
  deny(s,'UPGRADE',{slot:'P4'},'INVALID_SLOT');
  deny(s,'UPGRADE',{slot:'P3'},'EMPTY_SLOT');
  deny(s,'BOGUS',{},'UNKNOWN_ACTION');
  deny(s,'TICK',{},'NOT_RUNNING');
  deny(s,'PAUSE',{},'NOT_RUNNING');
  deny(s,'RESUME',{},'NOT_PAUSED');
  deny(s,'STEP',{},'NOT_PAUSED');
  const invalid=C.dispatch(s,null);assert.strictEqual(invalid.state,s);assert.equal(invalid.reason,'INVALID_ACTION');
  s=run(s,'BUILD',{slot:'P1',color:'B'});assert.equal(s.points,4);
  deny(s,'BUILD',{slot:'P1',color:'A'},'OCCUPIED_SLOT');
  s=run(s,'UPGRADE',{slot:'P1'});assert.equal(s.points,1);
  deny(s,'UPGRADE',{slot:'P1'},'MAX_LEVEL');
  deny(s,'BUILD',{slot:'P2',color:'A'},'INSUFFICIENT_POINTS');
  let q=built();assert.equal(q.points,0);deny(q,'UPGRADE',{slot:'P2'},'INSUFFICIENT_POINTS');
  deny(q,'BUILD',{slot:'P3',color:'B'},'INSUFFICIENT_POINTS');
  q=C.snapshot(q);q.points=99;
  deny(q,'START_WAVE',{},'INVALID_STATE');
});
test('P04/T01: stage gate and paused stepping preserve phase, gameplay clock and state',()=>{
  let s=built();s=run(s,'START_WAVE');
  deny(s,'START_WAVE',{},'NOT_PLANNING');
  deny(s,'BUILD',{slot:'P3',color:'A'},'NOT_PLANNING');
  deny(s,'UPGRADE',{slot:'P1'},'NOT_PLANNING');
  deny(s,'RESUME',{},'NOT_PAUSED');deny(s,'STEP',{},'NOT_PAUSED');
  s=run(s,'PAUSE');assert.equal(s.phase,'paused');
  assert.equal(s.globalTick,0);assert.equal(s.localTick,0);
  deny(s,'TICK',{},'NOT_RUNNING');deny(s,'PAUSE',{},'NOT_RUNNING');
  deny(s,'START_WAVE',{},'NOT_PLANNING');deny(s,'BUILD',{slot:'P3',color:'B'},'NOT_PLANNING');
  s=run(s,'STEP');assert.equal(s.phase,'paused');assert.equal(s.globalTick,1);assert.equal(s.sorted,1);
  s=run(s,'RESUME');assert.equal(s.phase,'running');assert.equal(s.globalTick,1);
  s=run(s,'PAUSE');
  while(s.phase==='paused')s=run(s,'STEP');
  assert.equal(s.phase,'plan');assert.equal(s.completedWaves,1);assert.equal(s.globalTick,10);
});
test('W01: wave budget progression, gate transitions, no phantom fourth wave',()=>{
  let s=built();
  s=playWave(s);assert.deepEqual(plain([s.wave,s.completedWaves,s.waveGenerated,s.generated,s.globalTick,s.points]),[1,1,4,4,10,4]);
  s=run(s,'UPGRADE',{slot:'P1'});assert.equal(s.points,1);
  s=playWave(s);assert.deepEqual(plain([s.wave,s.completedWaves,s.waveGenerated,s.generated,s.globalTick,s.points]),[2,2,6,10,22,7]);
  s=run(s,'UPGRADE',{slot:'P2'});assert.equal(s.points,4);
  s=run(s,'START_WAVE');assert.equal(s.active.length,0);assert.equal(s.generated,10);
  s=run(s,'TICK');assert.equal(s.phase,'running');assert.equal(s.localTick,1);
  while(s.phase==='running')s=run(s,'TICK');
  assert.equal(s.phase,'won');deny(s,'START_WAVE',{},'TERMINAL_LOCK');
});
test('W02: no stations natural path leaks at t4,8,9 then loss, suppressing same-tick birth ID4',()=>{
  let s=run(C.createGame(),'START_WAVE');
  while(s.phase==='running')s=run(s,'TICK');
  assert.deepEqual(plain([s.phase,s.outcome,s.globalTick,s.localTick,s.generated,s.sorted,s.leaked,s.clarity,s.points]),['lost','loss',9,9,3,0,3,0,8]);
  assert.deepEqual(plain(s.events.filter(e=>e.type==='leak').map(e=>[e.globalTick,e.id,e.x,e.clarityAfter])),[[4,1,4,2],[8,2,4,1],[9,3,4,0]]);
  assert.equal(s.events.filter(e=>e.type==='loss').length,1);
  assert.ok(!s.events.some(e=>e.type==='spawn'&&e.id===4));
  for(const type of ['BUILD','UPGRADE','START_WAVE','TICK','PAUSE','STEP','RESUME'])deny(s,type,{},'TERMINAL_LOCK');
});
test('W02: all same-tick x4 crossings settle before terminal lock; no counters discarded',()=>{
  let s=C.snapshot(run(C.createGame(),'START_WAVE'));
  // Explicit synthetic custom fixture to test simultaneous crossings.
  Object.assign(s,{globalTick:7,localTick:7,generated:4,waveGenerated:4,leaked:2,waveLeaked:2,clarity:1,
    active:[{id:4,wave:1,color:'B',spawnLocal:4,spawnTick:4,x:3},{id:3,wave:1,color:'A',spawnLocal:4,spawnTick:4,x:3}]});
  s=run(s,'TICK');
  assert.equal(s.phase,'lost');assert.equal(s.leaked,4);assert.equal(s.generated,4);assert.equal(s.active.length,0);assert.equal(s.clarity,0);
  assert.deepEqual(plain(s.events.filter(e=>e.type==='leak').map(e=>e.id)),[3,4]);
});
test('E01/W03: reference strategy matches every sort, event order, ledger, one terminal',()=>{
  const s=perfect();
  const sorts=s.events.filter(e=>e.type==='sort');
  assert.deepEqual(plain(sorts.map(e=>[e.wave,e.localTick,e.id,e.color,e.slot])),expectations);
  assert.deepEqual(plain([s.phase,s.outcome,s.wave,s.completedWaves,s.globalTick,s.generated,s.sorted,s.leaked,s.clarity,s.points,s.buildSpend,s.upgradeSpend]),['won','win',3,3,34,22,22,0,3,16,8,6]);
  for(const e of sorts){
    assert.equal(e.nextReady,e.globalTick+e.cooldown);assert.ok([1,2,3].includes(e.x));
    assert.equal(e.globalTick,[0,10,22][e.wave-1]+e.localTick);
  }
  assert.equal(new Set(sorts.map(e=>e.id)).size,22);
  assert.equal(s.events.filter(e=>e.type==='win').length,1);
  assert.equal(s.events.filter(e=>e.type==='waveEnd').length,3);
  assert.equal(s.events.filter(e=>e.type==='leak').length,0);
  assert.equal(s.active.length,0);
  for(const type of ['BUILD','UPGRADE','START_WAVE','PAUSE','TICK','RESUME','STEP'])deny(s,type,{},'TERMINAL_LOCK');
});
test('W03: non-gold run with two leaks still completes exactly 22 resolved and clarity1',()=>{
  let s=C.createGame();s=run(s,'BUILD',{slot:'P1',color:'B'});
  s=playWave(s);assert.equal(s.phase,'plan');assert.equal(s.leaked,2);assert.equal(s.clarity,1);
  s=run(s,'BUILD',{slot:'P2',color:'A'});
  s=playWave(s);assert.equal(s.phase,'plan');
  s=run(s,'UPGRADE',{slot:'P1'});s=run(s,'UPGRADE',{slot:'P2'});
  s=playWave(s);
  assert.deepEqual(plain([s.phase,s.generated,s.sorted,s.leaked,s.points,s.clarity]),['won',22,20,2,14,1]);
});
test('T01: snapshot is detached, RESET fully restores state, replay deterministic including rejections',()=>{
  const a=[{type:'BUILD',slot:'P1',color:'B'},{type:'BUILD',slot:'P1',color:'A'},
    {type:'START_WAVE'},{type:'PAUSE'},{type:'STEP'},{type:'TICK'},{type:'RESUME'},{type:'TICK'}];
  const r=C.replay(a),r2=C.replay(a);
  assert.deepEqual(plain(r),plain(r2));
  assert.equal(r.results[1].reason,'OCCUPIED_SLOT');
  assert.equal(r.results[5].reason,'NOT_RUNNING');
  assert.equal(r.state.globalTick,2);
  const snap=C.snapshot(r.state);snap.stations.P1.color='A';
  assert.equal(r.state.stations.P1.color,'B');
  assert.deepEqual(plain(run(r.state,'RESET')),plain(C.createGame()));
  assert.deepEqual(plain(run(perfect(),'RESET')),plain(C.createGame()));
  assert.ok(Object.isFrozen(perfect().events[0]));
});
test('All reachable normal actions conserve quantities and points under deterministic fuzz replay',()=>{
  const types=['BUILD','UPGRADE','START_WAVE','TICK','PAUSE','RESUME','STEP','RESET'];
  let s=C.createGame(),v=1309,accepted=0,rejected=0;
  for(let i=0;i<800;i++){
    v=(v*1664525+1013904223)>>>0;
    const action={type:types[(v>>>16)%types.length],slot:['P1','P2','P3','P4'][(v>>>8)%4],color:['A','B','C'][v%3]};
    const prev=JSON.stringify(s);const r=C.dispatch(s,action);
    assert.equal(JSON.stringify(s),prev);
    if(r.ok){accepted++;s=r.state;}else{rejected++;assert.strictEqual(r.state,s);}
    assert.deepEqual(plain(C.invariantErrors(s)),[]);
  }
  assert.ok(accepted>0&&rejected>0);
});
