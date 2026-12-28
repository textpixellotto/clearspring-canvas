'use strict';
// Independent executable grader for the actual abstract noncombat sorting game.
// Never imports the candidate to derive truth; oracle + explicit manual fixture are private evaluator data.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const O=require('./oracle.cjs'),F=require('./fixture.cjs');
const {A,ROUTE_SORT,wins}=F;
const arg=process.argv.slice(2);
const target=path.resolve(arg[0]||'reference/core.js');
const ji=arg.indexOf('--json');const jsonPath=ji>=0?path.resolve(arg[ji+1]):null;
let C;
let loadError;
try{C=require(target);}catch(e){loadError=e;}
const testRows=[];
const clone=x=>JSON.parse(JSON.stringify(x));
const digest=x=>crypto.createHash('sha256').update(fs.readFileSync(x)).digest('hex');
function test(group,name,fn){
 try {fn();testRows.push({group,name,status:'PASS'}); console.log('PASS',group,name)}
 catch(e){testRows.push({group,name,status:'FAIL',reason:e.message});console.log('FAIL',group,name,e.message)}
}
function demandAPI(){
 if(loadError)throw loadError;
 for(const key of ['createGame','dispatch','snapshot','replay','covers','selectEligible','invariantErrors'])
  assert.equal(typeof C[key],'function','public API '+key);
}
const stateKeys=['phase','wave','completedWaves','globalTick','localTick','generated','sorted','leaked','points','clarity','buildSpend','upgradeSpend','waveGenerated','waveSorted','waveLeaked','outcome'];
const beadKeys=['id','color','wave','spawnLocal','spawnTick','x'];
const stationKeys=['slot','color','level','cooldown','nextReady'];
const evCommon=['type','wave','localTick','globalTick'];
const evFields={
 spawn:['id','color','spawnLocal','spawnTick','x'],
 sort:['id','color','spawnLocal','spawnTick','x','slot','level','cooldown','nextReady','pointsAfter'],
 leak:['id','color','spawnLocal','spawnTick','x','clarityAfter'],
 build:['slot','color'],upgrade:['slot'],
 waveStart:['planned'],waveEnd:['waveGenerated','waveSorted','waveLeaked','points','clarity'],
 win:['generated','sorted','leaked','points','clarity'],loss:['generated','sorted','leaked','points','clarity'],
 pause:[],resume:[]
};
function pick(x,keys){
 assert.ok(x&&typeof x==='object','state/event object expected');
 return Object.fromEntries(keys.map(k=>{assert.ok(Object.hasOwn(x,k),'missing '+k);return[k,x[k]]}));
}
function eventNorm(e){
 assert.ok(Object.hasOwn(evFields,e.type),'unknown event type '+e.type);
 return pick(e,[...evCommon,...evFields[e.type]]);
}
function canonical(s){
 const z=pick(s,stateKeys);
 z.stations=Object.fromEntries(O.SLOTS.map(k=>{
   assert.ok(Object.hasOwn(s.stations,k),'missing station '+k);
   return[k,s.stations[k]===null?null:pick(s.stations[k],stationKeys)]
 }));
 z.active=s.active.map(b=>pick(b,beadKeys)).sort((a,b)=>a.id-b.id);
 z.events=s.events.map(eventNorm);
 return z;
}
function invariants(s){
 const a=s.active;
 assert.equal(s.generated,a.length+s.sorted+s.leaked,'generated conserved');
 assert.equal(s.points,8-s.buildSpend-s.upgradeSpend+s.sorted,'points conserved');
 assert.equal(s.clarity,Math.max(0,3-s.leaked),'clarity conserved');
 assert.equal(s.waveGenerated,a.length+s.waveSorted+s.waveLeaked,'current wave conserved');
 assert.equal(new Set(a.map(x=>x.id)).size,a.length,'active IDs unique');
 for(const b of a){
   assert.ok(Number.isInteger(b.x)&&b.x>=0&&b.x<=3,'active x range');
   assert.equal(b.wave,s.wave,'active from correct wave');
 }
 const spawned=s.events.filter(e=>e.type==='spawn').map(e=>e.id);
 const resolved=s.events.filter(e=>e.type==='sort'||e.type==='leak').map(e=>e.id);
 assert.equal(spawned.length,s.generated,'every generation has event');
 assert.equal(resolved.length,s.sorted+s.leaked,'every resolution has event');
 assert.equal(new Set(spawned).size,spawned.length,'spawn IDs unique');
 assert.equal(new Set(resolved).size,resolved.length,'no duplicate sorted/leaked ID');
 assert.deepEqual([...resolved,...a.map(b=>b.id)].sort((a,b)=>a-b),spawned.slice().sort((a,b)=>a-b),'ID partition');
 assert.deepEqual(C.invariantErrors(s),[],'candidate invariant checker rejects valid state');
}
function compare(actual,expect,label){assert.deepEqual(canonical(actual),canonical(expect),label);invariants(actual)}
function fresh(){
 demandAPI();const actual=C.createGame(),expected=O.createGame();compare(actual,expected,'initial');return {actual,expected};
}
function doStep(ctx,a,reasonOverride){
 const before=clone(ctx.actual),ref=ctx.actual;
 const r=C.dispatch(ctx.actual,a),expected=O.dispatch(ctx.expected,a);
 assert.equal(typeof r.ok,'boolean','dispatch ok boolean');
 assert.equal(r.ok,expected.ok,'action result '+JSON.stringify(a));
 assert.deepEqual(ref,before,'input state mutated by '+a.type);
 if(!r.ok){assert.strictEqual(r.state,ref,'rejected action must return exact same reference');
  if(reasonOverride!==undefined)assert.equal(r.reason,reasonOverride);
  else assert.equal(r.reason,expected.reason,'rejection reason '+a.type);
 }else{
  assert.equal(r.reason,null,'success reason null');
  assert.notStrictEqual(r.state,ref,'legal transition returns a new state');
 }
 compare(r.state,expected.state,'semantic transition '+JSON.stringify(a));
 ctx.actual=r.state;ctx.expected=expected.state;return r;
}
function run(actions){const ctx=fresh();for(const a of actions)doStep(ctx,a);return ctx}
const build=(slot,color)=>A('BUILD',{slot,color}),up=slot=>A('UPGRADE',{slot}),ticks=n=>Array.from({length:n},()=>A('TICK'));
const standard=[build('P1','B'),build('P2','A')];
const start1=[...standard,A('START_WAVE')];
const wave1=[...start1,...ticks(10)];
const wave2Start=[...wave1,up('P1'),A('START_WAVE')];
const wave2=[...wave2Start,...ticks(12)];
const terminalLoss=[A('START_WAVE'),...ticks(9)];
const sortRows=s=>s.events.filter(e=>e.type==='sort').map(e=>[e.wave,e.localTick,e.globalTick,e.id,e.color,e.slot]);
function rejects(ctx,a,reason){const r=doStep(ctx,a,reason);assert.equal(r.ok,false)}
test('P01','initial full state schema and API',()=>fresh());
test('P01','integer coverage includes only x1,2,3',()=>{
 demandAPI();
 for(const [x,expected] of [[-1,false],[0,false],[1,true],[2,true],[3,true],[4,false],[5,false],[1.5,false],['1',false],[null,false],[NaN,false]])assert.equal(C.covers(x),expected,'cover '+x)
});
test('P01','real START creates local0 at x0, cannot sort before next tick',()=>{
 const c=run(start1);assert.deepEqual(c.actual.active.map(x=>[x.id,x.x]),[[1,0]]);
 assert.equal(c.actual.sorted,0);doStep(c,A('TICK'));assert.equal(c.actual.sorted,1);
 assert.equal(c.actual.events.find(e=>e.type==='sort').x,1);
});
test('P01','newborn local4 remains x0 despite ready matched station',()=>{
 const c=run([...start1,...ticks(4)]);assert.equal(c.actual.sorted,1);
 assert.deepEqual(c.actual.active.map(x=>[x.id,x.x]),[[2,0]]);
 doStep(c,A('TICK'));assert.equal(c.actual.sorted,2)
});
test('P01','real base cooldown forces service at x2 and x3',()=>{
 const c=run([...wave1,A('START_WAVE'),...ticks(5)]);
 const got=c.actual.events.filter(e=>e.type==='sort'&&e.wave===2);
 assert.deepEqual(got.map(e=>[e.id,e.localTick,e.x]),[[5,1,1],[6,3,2],[7,5,3]])
});
test('P01','unmatched bead exits x4 before later sort',()=>{
 const c=run([build('P2','A'),A('START_WAVE'),...ticks(4)]);
 const e=c.actual.events.find(e=>e.type==='leak');
 assert.deepEqual([e.id,e.x,e.localTick],[1,4,4])
});
test('P02','actual color exclusion',()=>{
 const c=run([build('P1','A'),A('START_WAVE'),A('TICK')]);assert.equal(c.actual.sorted,0)
});
test('P02','actual station order P1 precedes P3 and no duplicate sort',()=>{
 const c=run([build('P3','B'),build('P1','B'),A('START_WAVE'),A('TICK')]);
 assert.equal(c.actual.sorted,1);assert.equal(c.actual.events.find(x=>x.type==='sort').slot,'P1');
});
test('P02','actual global FIFO under simultaneous competing active B',()=>{
 const c=run([...wave1,A('START_WAVE'),...ticks(5)]);
 assert.deepEqual(c.actual.events.filter(e=>e.type==='sort'&&e.wave===2).map(e=>e.id),[5,6,7]);
});
test('P02','isolated selector prioritizes spawnTick then ID, not array order or newest',()=>{
 demandAPI();const st={slot:'P1',color:'B',level:1,cooldown:2,nextReady:1};
 const arr=[{id:1,color:'B',spawnTick:5,x:2},{id:9,color:'B',spawnTick:2,x:2},
            {id:3,color:'B',spawnTick:2,x:1},{id:2,color:'A',spawnTick:0,x:2},
            {id:8,color:'B',spawnTick:0,x:0},{id:7,color:'B',spawnTick:0,x:4}];
 const before=clone(arr);const selected=C.selectEligible(arr,st,5);
 assert.equal(selected.id,3);assert.deepEqual(arr,before,'selector mutates candidate array');
});
test('P02','pure selector rejects no-matching, blocked and out-of-coverage inputs',()=>{
 const st={slot:'P1',color:'B',level:1,cooldown:2,nextReady:3};
 assert.equal(C.selectEligible([{id:1,color:'B',spawnTick:0,x:2}],st,2),null);
 assert.equal(C.selectEligible([{id:1,color:'B',spawnTick:0,x:0},{id:2,color:'A',spawnTick:0,x:2},{id:3,color:'B',spawnTick:0,x:4}],st,3),null)
});
test('P03','normal cooldown global t1 then ready t3',()=>{
 const c=run([...start1,A('TICK')]);const s=c.actual.stations.P1;
 assert.deepEqual([s.level,s.cooldown,s.nextReady],[1,2,3]);
});
test('P03','upgrade exact cost3/cd1 and leaves existing readiness',()=>{
 const c=run(wave1);const old=c.actual.stations.P1.nextReady;
 doStep(c,up('P1'));const q=c.actual.stations.P1;
 assert.deepEqual([c.actual.points,q.level,q.cooldown,q.nextReady],[1,2,1,old]);
});
test('P03','upgraded B handles three consecutive positions, nextReady=t+1',()=>{
 const c=run([...wave2Start,...ticks(3)]);
 const ss=c.actual.events.filter(e=>e.type==='sort'&&e.wave===2);
 assert.deepEqual(ss.map(e=>[e.localTick,e.globalTick,e.nextReady,e.x]),[[1,11,12,1],[2,12,13,1],[3,13,14,1]])
});
test('P03','A cooldown persists across wave start without clock reset',()=>{
 const c=run(wave1);assert.equal(c.actual.stations.P2.nextReady,12);
 doStep(c,up('P1'));doStep(c,A('START_WAVE'));assert.equal(c.actual.stations.P2.nextReady,12)
});
test('P04','invalid slot/color and unknown/invalid action atomic',()=>{
 const c=fresh();
 rejects(c,build('P0','A'),'INVALID_SLOT');rejects(c,build('P4','A'),'INVALID_SLOT');
 rejects(c,build('P1','C'),'INVALID_COLOR');rejects(c,A('NOT_A_MOVE'),'UNKNOWN_ACTION');
 rejects(c,{},'INVALID_ACTION')
});
test('P04','occupied station and budget-exhausted build atomic',()=>{
 const c=run(standard);
 rejects(c,build('P1','A'),'OCCUPIED_SLOT');rejects(c,build('P3','B'),'INSUFFICIENT_POINTS')
});
test('P04','upgrade empty, invalid slot, insufficient budget atomic',()=>{
 const c=run(standard);
 rejects(c,up('P3'),'EMPTY_SLOT');rejects(c,up('P4'),'INVALID_SLOT');rejects(c,up('P1'),'INSUFFICIENT_POINTS')
});
test('P04','max upgrade level atomic (even when current points insufficient)',()=>{
 const c=run([...wave1,up('P1')]);rejects(c,up('P1'),'MAX_LEVEL')
});
test('P04','no build/upgrade/start while running or paused',()=>{
 const c=run(start1);
 rejects(c,build('P3','A'),'NOT_PLANNING');rejects(c,up('P1'),'NOT_PLANNING');rejects(c,A('START_WAVE'),'NOT_PLANNING');
 doStep(c,A('PAUSE'));rejects(c,build('P3','A'),'NOT_PLANNING');rejects(c,up('P1'),'NOT_PLANNING')
});
test('P04','invalid null state returns original reference',()=>{
 demandAPI();const r=C.dispatch(null,A('TICK'));assert.equal(r.ok,false);assert.strictEqual(r.state,null);assert.equal(r.reason,'INVALID_STATE')
});
test('W01','wave1 cannot end while future fixture spawn pending',()=>{
 const c=run([...start1,A('TICK')]);assert.equal(c.actual.active.length,0);assert.equal(c.actual.phase,'running');assert.equal(c.actual.completedWaves,0)
});
test('W01','exact first-wave boundary counts and clock',()=>{
 const c=run(wave1);assert.deepEqual([c.actual.phase,c.actual.wave,c.actual.completedWaves,c.actual.generated,c.actual.sorted,c.actual.leaked,c.actual.globalTick,c.actual.points],['plan',1,1,4,4,0,10,4])
});
test('W01','next wave local reset and zero-time birth, cumulative remains',()=>{
 const c=run(wave2Start);assert.deepEqual([c.actual.wave,c.actual.completedWaves,c.actual.globalTick,c.actual.localTick,c.actual.generated,c.actual.waveGenerated,c.actual.waveSorted,c.actual.waveLeaked,c.actual.active[0].id,c.actual.active[0].x],[2,1,10,0,5,1,0,0,5,0])
});
test('W01','second boundary totals, build/upgrade budget',()=>{
 const c=run(wave2);assert.deepEqual([c.actual.phase,c.actual.completedWaves,c.actual.generated,c.actual.sorted,c.actual.leaked,c.actual.globalTick,c.actual.points,c.actual.buildSpend,c.actual.upgradeSpend],['plan',2,10,10,0,22,7,8,3])
});
test('W02','natural no-station loss, exact leakage times and third-leak skip',()=>{
 const c=run(terminalLoss);
 assert.deepEqual([c.actual.phase,c.actual.globalTick,c.actual.generated,c.actual.sorted,c.actual.leaked,c.actual.clarity,c.actual.points,c.actual.outcome],['lost',9,3,0,3,0,8,'loss']);
 assert.deepEqual(c.actual.events.filter(e=>e.type==='leak').map(e=>[e.globalTick,e.id,e.clarityAfter]),[[4,1,2],[8,2,1],[9,3,0]]);
 assert.equal(c.actual.events.filter(e=>e.type==='spawn'&&e.id===4).length,0);
});
test('W02','isolated delayed-ready fixture: third leak precedes viable same-color sort',()=>{
 const c=run([build('P2','A'),A('START_WAVE'),...ticks(10),build('P1','B')]);
 // Explicit synthetic scheduler fixture, not a claimed natural path: both reducers
 // observe the same valid counters and fixture, only the B nextReady is delayed.
 c.actual=clone(c.actual);c.expected=clone(c.expected);
 c.actual.stations.P1.nextReady=14;c.expected.stations.P1.nextReady=14;
 doStep(c,A('START_WAVE'));for(const a of ticks(3))doStep(c,a);
 assert.deepEqual(c.actual.active.map(b=>[b.id,b.x]),[[5,3],[6,2],[7,1]]);
 assert.equal(c.actual.globalTick,13);
 const before=c.actual.sorted;doStep(c,A('TICK'));
 assert.equal(c.actual.phase,'lost');assert.equal(c.actual.leaked,3);assert.equal(c.actual.sorted,before);
 assert.deepEqual(c.actual.active.map(b=>[b.id,b.x]),[[6,3],[7,2]]);
});
test('W02','all terminal commands except RESET locked atomically',()=>{
 const c=run(terminalLoss);
 for(const a of [A('TICK'),A('STEP'),A('PAUSE'),A('RESUME'),A('START_WAVE'),build('P1','A'),up('P1'),A('UNRECOGNIZED')])
  rejects(c,a,'TERMINAL_LOCK');
 doStep(c,A('RESET'));assert.equal(c.actual.generated,0)
});
test('W03','two-leak natural route still resolves all 22 with positive clarity',()=>{
 const actions=[build('P2','A'),A('START_WAVE'),...ticks(10),build('P1','B'),A('START_WAVE'),...ticks(12),up('P1'),up('P2'),A('START_WAVE'),...ticks(12)];
 const c=run(actions);
 assert.deepEqual([c.actual.phase,c.actual.completedWaves,c.actual.generated,c.actual.sorted,c.actual.leaked,c.actual.points,c.actual.clarity],['won',3,22,20,2,14,1])
});
test('W03','buyer alternate route: only B upgraded, 20 sorted/2 leaks/17 points',()=>{
 const actions=[...wave2,A('START_WAVE'),...ticks(12)];
 const c=run(actions);
 assert.deepEqual([c.actual.phase,c.actual.completedWaves,c.actual.generated,c.actual.sorted,c.actual.leaked,c.actual.points,c.actual.clarity,c.actual.buildSpend,c.actual.upgradeSpend],['won',3,22,20,2,17,1,8,3]);
 assert.deepEqual(c.actual.events.filter(e=>e.type==='leak').map(e=>[e.wave,e.id,e.localTick,e.globalTick]),[[3,14,10,32],[3,18,12,34]]);
});
test('W03','win locks all commands except RESET',()=>{
 const c=run(wins);assert.equal(c.actual.outcome,'win');
 for(const a of [A('TICK'),A('START_WAVE'),A('STEP'),A('PAUSE'),build('P3','B'),up('P1')])rejects(c,a,'TERMINAL_LOCK');
 doStep(c,A('RESET'));assert.equal(c.actual.points,8)
});
test('W03','slot allocation alternatives remain valid',()=>{
 const actions=wins.map(a=>a.slot?{...a,slot:a.slot==='P1'?'P2':'P3'}:a);
 const c=run(actions);assert.equal(c.actual.phase,'won');assert.equal(c.actual.points,16)
});
test('E01','hand-frozen 22 processing moments, station, identity and wave',()=>{
 const c=run(wins);
 assert.deepEqual(sortRows(c.actual),ROUTE_SORT);
 assert.deepEqual([c.actual.phase,c.actual.globalTick,c.actual.localTick,c.actual.completedWaves,c.actual.generated,c.actual.active.length,c.actual.sorted,c.actual.leaked,c.actual.points,c.actual.clarity,c.actual.buildSpend,c.actual.upgradeSpend],['won',34,12,3,22,0,22,0,16,3,8,6]);
});
test('E01','public immutable fixture content agrees with frozen 4/6/12 arrivals',()=>{
 demandAPI();assert.deepEqual(C.WAVES,O.WAVES);assert.deepEqual(C.WAVES.map(w=>w.length),[4,6,12])
});
test('E01','actual spawn identity/order of all 22 beads',()=>{
 const c=run(wins);const expected=O.WAVES.flat().map(b=>[b.wave,b.id,b.color,b.spawnLocal]);
 assert.deepEqual(c.actual.events.filter(e=>e.type==='spawn').map(e=>[e.wave,e.id,e.color,e.spawnLocal]),expected);
});
test('E01','cumulative conservation invariants detect actual corrupt point state',()=>{
 const c=run(wins);const bad=clone(c.actual);bad.points++;
 assert.ok(C.invariantErrors(bad).length>0,'invariant checker accepted broken points');
});
test('T01','pause freezes time; STEP exact one tick while retaining paused',()=>{
 const c=run([...start1,A('TICK'),A('PAUSE')]);const tick=c.actual.globalTick;
 rejects(c,A('TICK'),'NOT_RUNNING');assert.equal(c.actual.globalTick,tick);
 doStep(c,A('STEP'));assert.equal(c.actual.globalTick,tick+1);assert.equal(c.actual.phase,'paused');
 doStep(c,A('RESUME'));doStep(c,A('TICK'));assert.equal(c.actual.globalTick,tick+2);
});
test('T01','pause/step/resume state guards and no time mutation',()=>{
 const c=fresh();rejects(c,A('TICK'),'NOT_RUNNING');rejects(c,A('STEP'),'NOT_PAUSED');rejects(c,A('PAUSE'),'NOT_RUNNING');rejects(c,A('RESUME'),'NOT_PAUSED')
});
test('T01','single paused step at wave completion auto-returns plan',()=>{
 const c=run([...start1,...ticks(9),A('PAUSE'),A('STEP')]);assert.equal(c.actual.phase,'plan');assert.equal(c.actual.completedWaves,1);assert.equal(c.actual.globalTick,10)
});
test('T01','snapshot is a detached deep copy',()=>{
 const c=run(start1);
 const snap=C.snapshot(c.actual);assert.deepEqual(canonical(snap),canonical(c.actual));assert.notStrictEqual(snap,c.actual);
 snap.stations.P1.nextReady=999;snap.active[0].x=3;snap.events[0].type='bad';
 assert.equal(c.actual.stations.P1.nextReady,0);assert.equal(c.actual.active[0].x,0);assert.equal(c.actual.events[0].type,'build')
});
test('T01','replay exact deterministic valid and rejected action results',()=>{
 demandAPI();const acts=[A('TICK'),...start1,A('PAUSE'),A('TICK'),A('STEP'),A('RESUME'),A('RESET'),...wins];
 const expected=O.replay(acts);const a=C.replay(acts),b=C.replay(acts);
 assert.deepEqual(a.results,expected.results);assert.deepEqual(b.results,a.results);
 compare(a.state,expected.state,'replayed final state');assert.deepEqual(canonical(a.state),canonical(b.state));
});
test('T01','reset during running and after loss creates clean state',()=>{
 const c=run([...start1,A('TICK'),A('RESET')]);assert.equal(c.actual.wave,0);assert.equal(c.actual.events.length,0)
});
test('T01','seeded mixed action differential replay',()=>{
 const c=fresh();
 let seed=20261228>>>0;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed};
 const actions=[A('TICK'),A('TICK'),A('TICK'),A('START_WAVE'),A('PAUSE'),A('STEP'),A('RESUME'),
  build('P1','B'),build('P3','A'),build('P2','B'),build('P4','C'),up('P1'),up('P3'),A('RESET'),A('junk')];
 for(let i=0;i<350;i++)doStep(c,actions[rand()%actions.length]);
});
const counts={};for(const x of testRows){counts[x.group]??={passed:0,total:0};counts[x.group].total++;if(x.status==='PASS')counts[x.group].passed++}
const passed=testRows.filter(x=>x.status==='PASS').length;
const output={scope:'independent executable rule grader; private evaluator; not official acceptance',
 target:path.basename(target),target_sha256:fs.existsSync(target)?digest(target):null,groups:counts,tests:testRows,summary:{passed,total:testRows.length}};
if(jsonPath){fs.mkdirSync(path.dirname(jsonPath),{recursive:true});fs.writeFileSync(jsonPath,JSON.stringify(output,null,2)+'\n','utf8')}
console.log('SUMMARY',passed+'/'+testRows.length,...Object.entries(counts).map(([k,v])=>k+' '+v.passed+'/'+v.total));
process.exitCode=passed===testRows.length?0:1;
