/* ClearSpring task scaffold. Public input and signatures only; no solved logic. */
(function(root, factory) {
 const api=factory(typeof module==='object'&&module.exports?require('./levels.js'):root.ClearSpringLevels);
 if(typeof module==="object" && module.exports) module.exports=api;
 else root.ClearSpring=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(levels){
 "use strict";
 const constants=Object.freeze({
  SLOTS:Object.freeze(["P1","P2","P3"]),COLORS:Object.freeze(["A","B"]),
  INITIAL_POINTS:8,MAX_CLARITY:3,BUILD_COST:4,UPGRADE_COST:3,
  BASIC_COOLDOWN:2,UPGRADED_COOLDOWN:1,MIN_SORT_X:1,MAX_SORT_X:8,SPAWN_X:0,LEAK_X:9,TICK_MS:500,RADIUS:2,POSITIONS:levels.positions,COVERAGE:Object.freeze({P1:Object.freeze([1,2,3]),P2:Object.freeze([4,5,6]),P3:Object.freeze([6,7,8])}),
  WAVE_COUNTS:Object.freeze([4,6,12]),TOTAL_PARTICLES:22
 });
 const inputs=levels.input.map((wave,w)=>wave.map(([tick,color],i)=>[levels.input.slice(0,w).reduce((n,a)=>n+a.length,0)+i+1,color,tick]));
 const WAVES=Object.freeze(inputs.map((wave,w)=>Object.freeze(wave.map(([id,color,spawnLocal])=>Object.freeze({id,wave:w+1,color,spawnLocal})))));
 function createGame(){
  // Initial state is public. Implement its transitions yourself.
  return {phase:"plan",wave:0,completedWaves:0,globalTick:0,localTick:0,generated:0,sorted:0,leaked:0,
   points:8,clarity:3,buildSpend:0,upgradeSpend:0,waveGenerated:0,waveSorted:0,waveLeaked:0,
   stations:{P1:null,P2:null,P3:null},active:[],events:[],outcome:null};
 }
 function dispatch(state,action){
  // TODO implement every documented rule, with pure deterministic transitions.
  return {state,ok:false,reason:"NOT_IMPLEMENTED"};
 }
 function snapshot(state){return JSON.parse(JSON.stringify(state));}
 function replay(actions){
  // TODO use actual dispatch, retain ordered outcomes and compare replay.
  return {state:createGame(),results:[],implemented:false};
 }
 function covers(x,slot){ // TODO public coverage predicate
  return false;
 }
 function selectEligible(particles,station,globalTick){ // TODO public FIFO helper
  return null;
 }
 function invariantErrors(state){ // TODO public diagnostic helper
  return ["NOT_IMPLEMENTED"];
 }
 return {constants,WAVES,createGame,dispatch,snapshot,replay,covers,selectEligible,invariantErrors};
});

