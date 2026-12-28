'use strict';
// Actual fault wrappers are generated only under an independent private new directory.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const target=path.resolve(process.argv[2]||'reference/core.js'),out=path.resolve(process.argv[3]);
if(!process.argv[3])throw Error('usage: node run_negative.cjs reference/core.js NEW_OUTPUT_DIR');
fs.mkdirSync(out);
const grader=path.join(__dirname,'verify.cjs');
const digest=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const before=digest(target);
const cases={
 'same-total-wrong-position':{group:'P01',name:'real START creates local0 at x0, cannot sort before next tick',same:true},
 'same-total-wrong-fifo':{group:'P02',name:'actual global FIFO under simultaneous competing active B',same:true},
 'same-total-wrong-station':{group:'P02',name:'actual station order P1 precedes P3 and no duplicate sort',same:true},
 'same-total-wrong-cooldown':{group:'P03',name:'normal cooldown global t1 then ready t3',same:true},
 'same-total-wrong-id':{group:'E01',name:'hand-frozen 22 processing moments, station, identity and wave',same:true},
 'same-total-wrong-color':{group:'E01',name:'hand-frozen 22 processing moments, station, identity and wave',same:true},
 'third-leak-late-spawn':{group:'W02',name:'natural no-station loss, exact leakage times and third-leak skip'},
 'rejection-new-reference':{group:'P04',name:'invalid slot/color and unknown/invalid action atomic'},
 'pause-false-tick':{group:'T01',name:'pause freezes time; STEP exact one tick while retaining paused'}
};
const result={source:path.basename(target),sha256_before:before,grader_sha256:digest(grader),cases:{}};
function wrapper(base,fault,log){
 return `'use strict';
const fs=require('node:fs'),B=require(${JSON.stringify(base)}),FAULT=${JSON.stringify(fault)},LOG=${JSON.stringify(log)};
const cp=x=>JSON.parse(JSON.stringify(x));
const stats=s=>[s.generated,s.sorted,s.leaked,s.points,s.clarity,s.active.length];
let recorded=false;
function dispatch(s,a){
  if(FAULT==='pause-false-tick'&&s.phase==='paused'&&a.type==='TICK')return B.dispatch(s,{type:'STEP'});
  let r=B.dispatch(s,a);
  if(!r.ok){
    if(FAULT==='rejection-new-reference'&&r.state&&typeof r.state==='object')return {...r,state:cp(r.state)};
    return r;
  }
  const before=r.state,n=cp(before);
  let changed=false;
  const latest=n.events.slice(s.events.length).filter(x=>x.type==='sort');
  if(FAULT==='same-total-wrong-position'&&a.type==='START_WAVE'&&n.wave===1&&n.active.length){n.active[0].x=1;changed=true;}
  if(FAULT==='same-total-wrong-station'&&latest.length&&n.wave===1&&n.localTick===1&&latest[0].slot==='P1'){latest[0].slot='P3';changed=true;}
  if(FAULT==='same-total-wrong-cooldown'&&latest.length&&n.wave===1&&n.localTick===1&&n.stations.P1){
    n.stations.P1.nextReady++;latest[0].nextReady++;changed=true;
  }
  if(FAULT==='same-total-wrong-fifo'&&n.wave===2&&n.localTick===3&&n.stations.P1?.level===1&&latest.some(e=>e.id===6)){
    const earlier=s.active.find(b=>b.id===6),later=n.active.find(b=>b.id===7);
    if(earlier&&later){const e=latest.find(e=>e.id===6);e.id=later.id;e.color=later.color;e.spawnLocal=later.spawnLocal;e.spawnTick=later.spawnTick;e.x=later.x;
      n.active=n.active.filter(b=>b.id!==later.id);n.active.push({...earlier,x:earlier.x+1});changed=true;}
  }
  if(FAULT==='same-total-wrong-id'&&n.phase==='won'&&latest.length){latest.at(-1).id=latest.at(-1).id===22?21:22;changed=true;}
  if(FAULT==='same-total-wrong-color'&&n.phase==='won'&&latest.length){latest.at(-1).color=latest.at(-1).color==='A'?'B':'A';changed=true;}
  if(FAULT==='third-leak-late-spawn'&&n.phase==='lost'&&n.wave===1&&n.localTick===9){
    const bead={id:4,color:'A',wave:1,spawnLocal:9,spawnTick:n.globalTick,x:0};
    n.active.push(bead);n.generated++;n.waveGenerated++;
    n.events.push({type:'spawn',wave:1,localTick:9,globalTick:n.globalTick,id:4,color:'A',spawnLocal:9,spawnTick:n.globalTick,x:0});changed=true;
  }
  if(changed){
    if(!recorded){fs.writeFileSync(LOG,JSON.stringify({fault:FAULT,expected_counts:stats(before),actual_counts:stats(n),equal_counts:JSON.stringify(stats(before))===JSON.stringify(stats(n))}));recorded=true;}
    return {...r,state:n}
  }
  return r
}
module.exports={...B,dispatch};
`;
}
for(const [fault,def] of Object.entries(cases)){
 const w=path.join(out,fault+'.cjs'),j=path.join(out,fault+'.json'),log=path.join(out,fault+'_counts.json');
 fs.writeFileSync(w,wrapper(target,fault,log));
 const r=cp.spawnSync(process.execPath,[grader,w,'--json',j],{encoding:'utf8',maxBuffer:16*1024*1024});
 const logs=(r.stdout||'')+(r.stderr||'');
 fs.writeFileSync(path.join(out,fault+'.log'),logs.split(target).join(path.basename(target)).split(out+path.sep).join(''));
 const data=fs.existsSync(j)?JSON.parse(fs.readFileSync(j,'utf8')):{};
 const rows=(data.tests||[]).filter(t=>t.group===def.group&&t.name===def.name);
 const got=rows.length===1?rows[0]:null;const counts=fs.existsSync(log)?JSON.parse(fs.readFileSync(log,'utf8')):null;
 const caught=r.status!==0&&got?.status==='FAIL'&&(!def.same||counts?.equal_counts===true);
 result.cases[fault]={target_group:def.group,target_test:def.name,actual:got?.status||null,
  reason:got?.reason||null,exit:r.status,same_counts_required:!!def.same,counts,caught};
 console.log(fault,'target',def.group,def.name,'actual',got?.status,'exit',r.status,'same counts',counts?.equal_counts??'n/a','caught',caught);
}
result.sha256_after=digest(target);result.source_unchanged=result.sha256_before===result.sha256_after;
result.caught=Object.values(result.cases).filter(x=>x.caught).length;result.total=Object.keys(result.cases).length;
fs.writeFileSync(path.join(out,'NEGATIVE_SUMMARY.json'),JSON.stringify(result,null,2)+'\n');
console.log('SUMMARY',result.caught+'/'+result.total,'source unchanged',result.source_unchanged);
process.exitCode=result.caught===result.total&&result.source_unchanged?0:1;
