
/* Clear Spring Array / 清泉滤阵 — original offline deterministic game core.
 * No DOM/network/assets, no randomness, no fighting. Native JS UMD module.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ClearSpring = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  function deepFreeze(v) {
    if (v && typeof v === 'object' && !Object.isFrozen(v)) {
      for (const k of Object.keys(v)) deepFreeze(v[k]);
      Object.freeze(v);
    }
    return v;
  }
  function snapshot(s) { return JSON.parse(JSON.stringify(s)); }
  const SLOTS = Object.freeze(['P1','P2','P3']);
  const COLORS = Object.freeze(['A','B']);
  const constants = deepFreeze({
    SLOTS, COLORS, INITIAL_POINTS:8, MAX_CLARITY:3, BUILD_COST:4, UPGRADE_COST:3,
    BASIC_COOLDOWN:2, UPGRADED_COOLDOWN:1, MIN_SORT_X:1, MAX_SORT_X:3,
    SPAWN_X:0, LEAK_X:4, WAVE_COUNTS:[4,6,12], TOTAL_PARTICLES:22
  });
  // Schedule is part of the accepted game fixture. IDs are ordered by wave,
  // then local birth tick, then color A before B on equal time.
  const schedules = [
    [[0,'B'],[4,'B'],[5,'A'],[9,'A']],
    [[0,'B'],[1,'B'],[2,'B'],[7,'A'],[9,'A'],[11,'A']],
    [[3,'A'],[4,'A'],[5,'A'],[6,'A'],[6,'B'],[7,'A'],[7,'B'],
     [8,'A'],[8,'B'],[9,'B'],[10,'B'],[11,'B']]
  ];
  let id = 0;
  const WAVES = deepFreeze(schedules.map((schedule,i) =>
    schedule.map(([spawnLocal,color]) => ({id:++id,wave:i+1,color,spawnLocal}))
  ));
  const ACTIONS = Object.freeze(['BUILD','UPGRADE','START_WAVE','TICK','PAUSE','RESUME','STEP','RESET']);

  function createGame() {
    return deepFreeze({
      phase:'plan', wave:0, completedWaves:0, globalTick:0, localTick:0,
      generated:0, sorted:0, leaked:0, points:constants.INITIAL_POINTS,
      clarity:constants.MAX_CLARITY, buildSpend:0, upgradeSpend:0,
      waveGenerated:0, waveSorted:0, waveLeaked:0,
      stations:{P1:null,P2:null,P3:null}, active:[], events:[], outcome:null
    });
  }

  function addEvent(s,type,fields={}) {
    s.events.push({type,wave:s.wave,globalTick:s.globalTick,localTick:s.localTick,...fields});
  }
  function stationEvent(s,type,station,cost) {
    addEvent(s,type,{slot:station.slot,color:station.color,level:station.level,
      cooldown:station.cooldown,nextReady:station.nextReady,cost,pointsAfter:s.points});
  }
  function particleEvent(s,type,p,fields={}) {
    addEvent(s,type,{id:p.id,color:p.color,spawnLocal:p.spawnLocal,spawnTick:p.spawnTick,x:p.x,...fields});
  }
  function spawnCurrent(s) {
    const schedule=WAVES[s.wave-1];
    for (const item of schedule) {
      if (item.spawnLocal!==s.localTick) continue;
      const p={...item,spawnTick:s.globalTick,x:constants.SPAWN_X};
      s.active.push(p);s.generated++;s.waveGenerated++;
      particleEvent(s,'spawn',p);
    }
  }

  // Public pure helper and core use the same rule: all three stations can reach
  // only interior x=1,2,3; oldest matching birth, then numerical ID breaks ties.
  function covers(x) { return Number.isInteger(x) && x>=constants.MIN_SORT_X && x<=constants.MAX_SORT_X; }
  function selectEligible(particles,station,globalTick) {
    if (!station || globalTick<station.nextReady) return null;
    let selected=null;
    for (const p of particles) {
      if (p.color!==station.color || !covers(p.x)) continue;
      if (!selected || p.spawnTick<selected.spawnTick ||
          (p.spawnTick===selected.spawnTick && p.id<selected.id)) selected=p;
    }
    return selected;
  }

  function advance(s) {
    // Every tick is one atomic transition. Paused STEP leaves phase paused,
    // unless automatic wave completion or a terminal result changes it.
    s.globalTick++;s.localTick++;
    const moving=s.active.map(p=>({...p,x:p.x+1}));
    const leaks=moving.filter(p=>p.x>=constants.LEAK_X).sort((a,b)=>a.id-b.id);
    s.active=moving.filter(p=>p.x<constants.LEAK_X);
    for (const p of leaks) {
      s.leaked++;s.waveLeaked++;
      s.clarity=Math.max(0,constants.MAX_CLARITY-s.leaked);
      particleEvent(s,'leak',p,{clarityAfter:s.clarity});
    }
    if (s.clarity===0) {
      // All beads crossing x4 in this very tick have already been recorded.
      // No further birth/sorting after loss, even if a station would be ready.
      s.phase='lost';s.outcome='loss';
      addEvent(s,'loss',{generated:s.generated,sorted:s.sorted,leaked:s.leaked,points:s.points,clarity:s.clarity});
      return;
    }
    // The newly arrived bead is displayed at x0 and is not yet eligible.
    spawnCurrent(s);
    for (const slot of SLOTS) {
      const station=s.stations[slot];
      const p=selectEligible(s.active,station,s.globalTick);
      if (!p) continue;
      s.active=s.active.filter(q=>q.id!==p.id);
      s.sorted++;s.waveSorted++;s.points++;
      station.nextReady=s.globalTick+station.cooldown;
      particleEvent(s,'sort',p,{slot,level:station.level,cooldown:station.cooldown,
        nextReady:station.nextReady,pointsAfter:s.points});
    }
    if (s.waveGenerated===WAVES[s.wave-1].length && s.active.length===0) {
      s.completedWaves=s.wave;
      addEvent(s,'waveEnd',{waveGenerated:s.waveGenerated,waveSorted:s.waveSorted,
        waveLeaked:s.waveLeaked,points:s.points,clarity:s.clarity});
      if (s.wave===WAVES.length) {
        // All 22 particles must have been resolved, and at least one clarity
        // remains. The gold-standard fixture sorts all 22 without leakage.
        if (s.generated!==constants.TOTAL_PARTICLES || s.sorted+s.leaked!==constants.TOTAL_PARTICLES)
          throw new Error('Internal error: final wave finished without 22 resolved beads');
        s.phase='won';s.outcome='win';
        addEvent(s,'win',{generated:s.generated,sorted:s.sorted,leaked:s.leaked,points:s.points,clarity:s.clarity});
      } else s.phase='plan';
    }
  }

  function invariantErrors(s) {
    if (!s || typeof s!=='object') return ['INVALID_STATE'];
    const errors=[];
    if (!['plan','running','paused','won','lost'].includes(s.phase)) errors.push('PHASE');
    const integerFields=['wave','completedWaves','globalTick','localTick','generated','sorted','leaked',
      'points','clarity','buildSpend','upgradeSpend','waveGenerated','waveSorted','waveLeaked'];
    if (!integerFields.every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)) errors.push('INTEGER_FIELDS');
    if (!Array.isArray(s.active)||!Array.isArray(s.events)||!s.stations) return errors.concat('STATE_SHAPE');
    if (s.generated!==s.active.length+s.sorted+s.leaked) errors.push('BEAD_CONSERVATION');
    if (s.points!==constants.INITIAL_POINTS-s.buildSpend-s.upgradeSpend+s.sorted) errors.push('POINT_CONSERVATION');
    if (s.clarity!==Math.max(0,constants.MAX_CLARITY-s.leaked)) errors.push('CLARITY');
    if (s.generated>constants.TOTAL_PARTICLES||s.wave>WAVES.length||s.completedWaves>s.wave)
      errors.push('COUNT_BOUNDS');
    if (s.waveGenerated!==s.active.length+s.waveSorted+s.waveLeaked) errors.push('WAVE_CONSERVATION');
    const ids=new Set();
    for (const p of s.active) {
      if (!p || !Number.isSafeInteger(p.id) || p.id<1 || p.id>constants.TOTAL_PARTICLES ||
          ids.has(p.id)||!COLORS.includes(p.color)||!Number.isInteger(p.x)||p.x<0||p.x>3 ||
          !Number.isSafeInteger(p.spawnTick)||p.spawnTick<0||p.spawnTick>s.globalTick||p.wave!==s.wave)
        errors.push('ACTIVE_BEAD');
      if(p)ids.add(p.id);
    }
    let baseSpend=0, upSpend=0;
    for (const slot of SLOTS) {
      const st=s.stations[slot];
      if (st===null) continue;
      if (!st||st.slot!==slot||!COLORS.includes(st.color)||![1,2].includes(st.level)||
          st.cooldown!==(st.level===2?constants.UPGRADED_COOLDOWN:constants.BASIC_COOLDOWN)||
          !Number.isSafeInteger(st.nextReady)||st.nextReady<0) errors.push('STATION');
      else {baseSpend+=constants.BUILD_COST;if(st.level===2)upSpend+=constants.UPGRADE_COST;}
    }
    if (baseSpend!==s.buildSpend||upSpend!==s.upgradeSpend) errors.push('STATION_BUDGET');
    if ((s.phase==='won')!==(s.outcome==='win')||(s.phase==='lost')!==(s.outcome==='loss')||
        (!['won','lost'].includes(s.phase)&&s.outcome!==null)) errors.push('OUTCOME');
    if ((s.phase==='lost')!==(s.clarity===0)) errors.push('LOSS_FLAG');
    if (s.phase==='won'&&(s.generated!==constants.TOTAL_PARTICLES||s.active.length||s.completedWaves!==WAVES.length)) errors.push('WIN_FLAG');
    if (s.phase==='plan'&&s.active.length) errors.push('PLAN_ACTIVE');
    if (['running','paused'].includes(s.phase)&&s.wave<1) errors.push('ACTIVE_WAVE');
    return errors;
  }

  function dispatch(state,action) {
    const reject=reason=>({state,ok:false,reason});
    const accept=s=>{
      const violations=invariantErrors(s);
      if (violations.length) throw new Error('Internal state invariant violated: '+violations.join(','));
      return {state:deepFreeze(s),ok:true,reason:null};
    };
    if (!action || typeof action!=='object' || typeof action.type!=='string') return reject('INVALID_ACTION');
    if (action.type==='RESET') return {state:createGame(),ok:true,reason:null};
    if (invariantErrors(state).length) return reject('INVALID_STATE');
    if (state.phase==='won'||state.phase==='lost') return reject('TERMINAL_LOCK');
    if (!ACTIONS.includes(action.type)) return reject('UNKNOWN_ACTION');
    // Validate *before* making a copy. Every rejected action returns the
    // exact original state reference and does not even append a log event.
    switch(action.type) {
      case 'BUILD':
        if (state.phase!=='plan') return reject('NOT_PLANNING');
        if (!SLOTS.includes(action.slot)) return reject('INVALID_SLOT');
        if (!COLORS.includes(action.color)) return reject('INVALID_COLOR');
        if (state.stations[action.slot]) return reject('OCCUPIED_SLOT');
        if (state.points<constants.BUILD_COST) return reject('INSUFFICIENT_POINTS');
        break;
      case 'UPGRADE':
        if (state.phase!=='plan') return reject('NOT_PLANNING');
        if (!SLOTS.includes(action.slot)) return reject('INVALID_SLOT');
        if (!state.stations[action.slot]) return reject('EMPTY_SLOT');
        if (state.stations[action.slot].level!==1) return reject('MAX_LEVEL');
        if (state.points<constants.UPGRADE_COST) return reject('INSUFFICIENT_POINTS');
        break;
      case 'START_WAVE':
        if (state.phase!=='plan') return reject('NOT_PLANNING');
        if (state.completedWaves!==state.wave||state.wave>=WAVES.length) return reject('WAVE_UNAVAILABLE');
        break;
      case 'TICK':
      case 'PAUSE':
        if (state.phase!=='running') return reject('NOT_RUNNING');
        break;
      case 'RESUME':
      case 'STEP':
        if (state.phase!=='paused') return reject('NOT_PAUSED');
        break;
      default: return reject('UNKNOWN_ACTION');
    }
    const s=snapshot(state);
    switch (action.type) {
      case 'BUILD': {
        const st=s.stations[action.slot]={slot:action.slot,color:action.color,level:1,
          cooldown:constants.BASIC_COOLDOWN,nextReady:s.globalTick};
        s.points-=constants.BUILD_COST;s.buildSpend+=constants.BUILD_COST;
        stationEvent(s,'build',st,constants.BUILD_COST);break;
      }
      case 'UPGRADE': {
        const st=s.stations[action.slot];
        s.points-=constants.UPGRADE_COST;s.upgradeSpend+=constants.UPGRADE_COST;
        st.level=2;st.cooldown=constants.UPGRADED_COOLDOWN;
        // A prior readiness deadline remains absolute across upgrades/waves.
        stationEvent(s,'upgrade',st,constants.UPGRADE_COST);break;
      }
      case 'START_WAVE':
        s.wave++;s.phase='running';s.localTick=0;
        s.waveGenerated=0;s.waveSorted=0;s.waveLeaked=0;
        addEvent(s,'waveStart',{planned:WAVES[s.wave-1].length});
        spawnCurrent(s);break;
      case 'TICK':
      case 'STEP': advance(s);break;
      case 'PAUSE': s.phase='paused';addEvent(s,'pause');break;
      case 'RESUME': s.phase='running';addEvent(s,'resume');break;
    }
    return accept(s);
  }

  function replay(actions) {
    if (!Array.isArray(actions)) throw new TypeError('actions must be an array');
    let state=createGame();
    const results=[];
    for (const action of actions) {
      const r=dispatch(state,action);state=r.state;
      results.push({ok:r.ok,reason:r.reason});
    }
    return {state,results};
  }

  return deepFreeze({createGame,dispatch,snapshot,replay,constants,WAVES,ACTIONS,covers,selectEligible,invariantErrors});
});
