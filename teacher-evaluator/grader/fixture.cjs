'use strict';
const assert=require('node:assert/strict');
const O=require('./oracle.cjs');
const ROUTE_SORT=[
[1,1,1,1,'B','P1'],[1,5,5,2,'B','P1'],[1,6,6,3,'A','P2'],[1,10,10,4,'A','P2'],
[2,1,11,5,'B','P1'],[2,2,12,6,'B','P1'],[2,3,13,7,'B','P1'],[2,8,18,8,'A','P2'],[2,10,20,9,'A','P2'],[2,12,22,10,'A','P2'],
[3,4,26,11,'A','P2'],[3,5,27,12,'A','P2'],[3,6,28,13,'A','P2'],
[3,7,29,15,'B','P1'],[3,7,29,14,'A','P2'],[3,8,30,17,'B','P1'],[3,8,30,16,'A','P2'],[3,9,31,19,'B','P1'],[3,9,31,18,'A','P2'],
[3,10,32,20,'B','P1'],[3,11,33,21,'B','P1'],[3,12,34,22,'B','P1']
];
const A=(type,o={})=>({type,...o});
const wins=[A('BUILD',{slot:'P1',color:'B'}),A('BUILD',{slot:'P2',color:'A'}),A('START_WAVE'),
...Array.from({length:10},()=>A('TICK')),A('UPGRADE',{slot:'P1'}),A('START_WAVE'),
...Array.from({length:12},()=>A('TICK')),A('UPGRADE',{slot:'P2'}),A('START_WAVE'),...Array.from({length:12},()=>A('TICK'))];
function checkOracle(){
 const done=O.replay(wins);
 assert.ok(done.results.every(r=>r.ok));
 const s=done.state;
 assert.deepEqual([s.phase,s.globalTick,s.completedWaves,s.generated,s.sorted,s.leaked,s.points,s.clarity],['won',34,3,22,22,0,16,3]);
 const sorted=s.events.filter(x=>x.type==='sort').map(e=>[e.wave,e.localTick,e.globalTick,e.id,e.color,e.slot]);
 assert.deepEqual(sorted,ROUTE_SORT);
 const loss=O.replay([A('START_WAVE'),...Array.from({length:9},()=>A('TICK'))]).state;
 assert.deepEqual([loss.phase,loss.globalTick,loss.generated,loss.sorted,loss.leaked,loss.points,loss.clarity],['lost',9,3,0,3,8,0]);
 assert.deepEqual(loss.events.filter(e=>e.type==='leak').map(e=>[e.globalTick,e.id]),[[4,1],[8,2],[9,3]]);
 console.log('Independent oracle replay agrees with manually frozen 22 sort-event and 3 leak-event fixture.');
}
module.exports={ROUTE_SORT,wins,A,checkOracle};
if(require.main===module)checkOracle();
