/* ClearSpring task scaffold. Public input and signatures only; no solved logic. */
(function(root, factory) {
 const api=factory();
 if(typeof module==="object" && module.exports) module.exports=api;
 else root.ClearSpring=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const constants=Object.freeze({
  SLOTS:Object.freeze(["P1","P2","P3"]),COLORS:Object.freeze(["A","B"]),
  INITIAL_POINTS:8,MAX_CLARITY:3,BUILD_COST:4,UPGRADE_COST:3,
  BASIC_COOLDOWN:2,UPGRADED_COOLDOWN:1,MIN_SORT_X:1,MAX_SORT_X:3,SPAWN_X:0,LEAK_X:4,
  WAVE_COUNTS:Object.freeze([4,6,12]),TOTAL_PARTICLES:22
 });
 const inputs=[
  [[1,"B",0],[2,"B",4],[3,"A",5],[4,"A",9]],
  [[5,"B",0],[6,"B",1],[7,"B",2],[8,"A",7],[9,"A",9],[10,"A",11]],
  [[11,"A",3],[12,"A",4],[13,"A",5],[14,"A",6],[15,"B",6],[16,"A",7],[17,"B",7],[18,"A",8],[19,"B",8],[20,"B",9],[21,"B",10],[22,"B",11]]
 ];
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
 function covers(x){ // TODO public coverage predicate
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

