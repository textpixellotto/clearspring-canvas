'use strict';
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path'),crypto=require('node:crypto');
const p=path.resolve(__dirname,'../solution/model.js'),out=path.resolve(process.argv[2]||'');if(!process.argv[2])throw Error('new output dir required');fs.mkdirSync(out);
const src=fs.readFileSync(p,'utf8'),hash=crypto.createHash('sha256').update(src).digest('hex');
const vars={
 'shared-all-ranges':['return Math.abs(x-sx)+Math.abs(sy)<=constants.RADIUS','return true','R1/P01'],
 'ignore-range':['!covers(p.x,station.slot)','false','R1/P01'],
 'ignore-color':["p.color!==station.color||","",'R1/P02'],
 'newest-first':['p.spawnTick<best.spawnTick','p.spawnTick>best.spawnTick','R1/P02'],
 'cooldown-early':['globalTick<station.nextReady','globalTick+1<station.nextReady','R1/P03'],
 'no-wave-reset':['if(st)st.nextReady=s.globalTick','if(st)st.nextReady=st.nextReady','R2/W01'],
 'wrong-exit':['LEAK_X:9','LEAK_X:8','R2/W01'],
 'free-build':['s.points-=4;s.buildSpend+=4','s.points-=0;s.buildSpend+=4','R1/P04'],
 'no-terminal-lock':["if(['won','lost'].includes(state.phase))return no('TERMINAL_LOCK');","",'R2/W02']
};
fs.copyFileSync(path.join(path.dirname(p),'levels.js'),path.join(out,'levels.js'));
let results=[];for(const [name,[from,to,group]] of Object.entries(vars)){
 if(!src.includes(from))throw Error('mutation token missing '+name);
 const file=path.join(out,name+'.js'),receipt=path.join(out,name+'.json');fs.writeFileSync(file,src.replace(from,to));
 const r=cp.spawnSync(process.execPath,[path.join(__dirname,'verify.cjs'),file,receipt],{encoding:'utf8'});
 const x=JSON.parse(fs.readFileSync(receipt,'utf8'));const failed=x.rows.filter(y=>!y.pass).map(y=>({id:y.id,title:y.title,actual:y.actual}));const caught=r.status!==0&&failed.some(y=>y.id===group);results.push({name,group,caught,exit:r.status,failed});console.log(name,caught?'REJECTED':'NOT REJECTED',r.status);
}
const after=crypto.createHash('sha256').update(fs.readFileSync(p,'utf8')).digest('hex');
const result={scope:'developer-created fault controls; source hash unchanged',before:hash,after,caught:results.filter(x=>x.caught).length,total:results.length,results};fs.writeFileSync(path.join(out,'NEGATIVE.json'),JSON.stringify(result,null,2));process.exitCode=after===hash&&result.caught===result.total?0:1;
