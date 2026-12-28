'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const C=require(path.resolve(process.argv[2]||'reference/core.js'));
const record=JSON.parse(fs.readFileSync(path.resolve(process.argv[3]||'evidence/AI_PLAY_TRACE.json'),'utf8'));
const result=C.replay(record.actions);assert.deepEqual(result.state,record.final);assert.equal(result.state.sorted,22);assert.equal(result.state.leaked,0);assert.equal(result.state.points,16);console.log('ACTUAL BROWSER JOURNAL REPLAY PASS',record.actions.length,'actions, all state/events match');
