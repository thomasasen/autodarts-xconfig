import test from "node:test";
import assert from "node:assert/strict";
import {performance} from "node:perf_hooks";
import {createMiniGolfState,reduceMiniGolf} from "../../src/domain/mini-golf-rules.js";
import {golfBotTarget,golfBotTargetR4,golfSeededRandom,sampleGolfBotShot} from "../../src/shared/party-games/mini-golf-bot.js";
import {golfShotOptions,normalizeGolfShot,recommendGolfShot,simulateGolfShot} from "../../src/domain/mini-golf-physics.js";
import {golfCourseVariant,GOLF_NORMAL_COURSES,GOLF_FINAL_COURSES,GOLF_DOGLEG_PROTOTYPE} from "../../src/domain/mini-golf-courses.js";
const initial=createMiniGolfState({length:5,seed:42,difficulty:"easy",firstLayout:"standard",players:[{id:"a",name:"A",kind:"bot",botLevel:1}]});
const straight=initial.courses[0];
const cases=[{course:straight,difficulty:"easy",compatibility:false},
 {course:{...golfCourseVariant(GOLF_NORMAL_COURSES.find(c=>c.id==="bay-lighthouse"),"hard"),orientation:7},difficulty:"hard",compatibility:true},
 {course:{...golfCourseVariant(GOLF_FINAL_COURSES.find(c=>c.id==="neon-orbit"),"medium"),orientation:12},difficulty:"medium",compatibility:false}];
function game({course,difficulty,compatibility},level,seed){return {...initial,courses:[course],difficulty,compatibility,seed,players:[{...initial.players[0],botLevel:level}],scores:[{...initial.scores[0],position:{...course.start}}]};}
function ideal(s){return recommendGolfShot(s.courses[s.holeIndex],s.scores[s.activePlayerIndex].position,{difficulty:s.difficulty,compatibility:s.compatibility,trace:false}).shot;}
function actualHoleRate(course,p,target,level,seed){const options={difficulty:"easy",trace:false};const outcomes=new Map(golfShotOptions(false).map(shot=>[`${shot.number}:${shot.bed}`,simulateGolfShot(course,p,shot,options).holed]));const rng=golfSeededRandom(seed);let hits=0;for(let i=0;i<2000;i++){const shot=sampleGolfBotShot({level,target,random:rng});hits+=Number(outcomes.get(`${shot.number}:${shot.bed}`)===true);}return hits/2000;}
test("reachable putt prefers true hole probability over a narrow ideal Bull; independent of hint and RNG seed",()=>{
 const p0=simulateGolfShot(straight,straight.start,{number:12,bed:"double"},{trace:false}).end;
 const p=simulateGolfShot(straight,p0,{number:9,bed:"double"},{trace:false}).end;
 for(const level of [6,11]){
  const s=game(cases[0],level,42);s.scores[0]={...s.scores[0],position:p,strokes:8};const prior=ideal(s),next=golfBotTarget(s);
  assert.equal(prior.bed,"sb");assert.equal(next.bed,"inner");assert.deepEqual(next,golfBotTarget({...s,aimHelp:"off",seed:999}));
  const old=actualHoleRate(straight,p,prior,level,29881),candidate=actualHoleRate(straight,p,next,level,29881);
  assert.ok(candidate>old+.20,JSON.stringify({level,prior,next,old,candidate}));
 }
});
test("every level and both board models choose legal deterministic aims; no mutation or human hint coupling",()=>{
 for(const setup of cases.slice(0,2))for(let level=1;level<=11;level++){
  const s=game(setup,level,12),snapshot=JSON.stringify(s),target=golfBotTarget(s);assert.ok(normalizeGolfShot(target,setup.compatibility));assert.notEqual(target.bed,"miss");assert.equal(JSON.stringify(s),snapshot);assert.deepEqual(golfBotTarget({...s,aimHelp:"direction",seed:21}),target);
 }
});
function playedHole(setup,level,seed,policy){let s=game(setup,level,seed),serial=0;const ev=(type,extra={})=>({type,id:String(++serial),generation:s.generation,visitId:s.visit?.id,playerId:"a",source:"bot",dartIndex:s.visit?.darts.length,...extra});s=reduceMiniGolf(s,ev("begin",{empty:true})).state;const latencies=[];let out=0,miss=0,changed=0;
 for(let i=0;i<20&&s.status!=="series-over";i++){
  if(s.status==="waiting-takeout"){s=reduceMiniGolf(s,ev("takeout",{empty:true,confirmed:true})).state;continue;}
  const start=performance.now(),target=policy(s);latencies.push(performance.now()-start);
  if(policy===golfBotTarget){const prior=golfBotTargetR4(s);changed+=Number(prior.number!==target.number||prior.bed!==target.bed);}
  const rng=golfSeededRandom(seed^Math.imul(s.visit.id,2654435761)^s.visit.darts.length),shot=sampleGolfBotShot({level,target,compatibility:setup.compatibility,random:rng}),result=reduceMiniGolf(s,ev("dart",{shot}));
  assert.notEqual(result.state,s);assert.equal(result.events[0].type,"shot");assert.ok(result.state.visit.darts.length<=3);out+=Number(result.events[0].movement.out);miss+=Number(shot.bed==="miss");s=result.state;
 }
 assert.equal(s.status,"series-over");const h=s.scores[0].history[0];assert.ok(h.strokes<=9);return {...h,out,miss,changed,latencies};
}
function summarize(rows){const lat=rows.flatMap(r=>r.latencies).sort((a,b)=>a-b);return {holes:rows.length,holed:rows.filter(r=>r.holed).length,strokes:rows.reduce((n,r)=>n+r.strokes,0),out:rows.reduce((n,r)=>n+r.out,0),miss:rows.reduce((n,r)=>n+r.miss,0),changed:rows.reduce((n,r)=>n+r.changed,0),medianMs:+lat[Math.floor(lat.length/2)].toFixed(2),p95Ms:+lat[Math.floor((lat.length-1)*.95)].toFixed(2),maxMs:+lat.at(-1).toFixed(2)};}
test("held-out seeded first-hole reducer comparison across three courses, difficulties and levels",{timeout:45000},t=>{
 // Seeds were not used to select the policy. Same Gaussian draw sequence for
 // baseline and candidate; target planning never inspects the live draw.
 const seeds=[79,515,991,1091,1733,2879],old=[],candidate=[];
 for(const setup of cases)for(const level of [1,6,11]){
  const a=seeds.map(seed=>playedHole(setup,level,seed,ideal)),b=seeds.map(seed=>playedHole(setup,level,seed,golfBotTargetR4));old.push(...a);candidate.push(...b);
  t.diagnostic(JSON.stringify({course:setup.course.id,difficulty:setup.difficulty,compatibility:setup.compatibility,level,old:summarize(a),candidate:summarize(b)}));
 }
 const baseline=summarize(old),next=summarize(candidate);t.diagnostic(JSON.stringify({baseline,candidate:next}));
 assert.ok(next.miss<baseline.miss,"expected fewer misses on fixed test cohort");
 assert.ok(next.holed>=baseline.holed,"candidate should not reduce completions on this cohort");
 assert.ok(next.strokes<=baseline.strokes,"candidate should not increase strokes on this cohort");
});

test("bounded stochastic lookahead versus R4: paired all-level first-hole comparison",{timeout:120000},t=>{
 const seeds=[181,727,1297,3407],old=[],candidate=[],perLevel=[];
 const curved={course:{...golfCourseVariant(GOLF_DOGLEG_PROTOTYPE,"medium"),orientation:3},difficulty:"medium",compatibility:false};
 for(let level=1;level<=11;level++){
  const a=[],b=[];for(const setup of [...cases,curved]){const cohort=setup===curved?[5197]:seeds,x=cohort.map(seed=>playedHole(setup,level,seed,golfBotTargetR4)),y=cohort.map(seed=>playedHole(setup,level,seed,golfBotTarget));a.push(...x);b.push(...y);t.diagnostic(JSON.stringify({course:setup.course.id,level,old:summarize(x),candidate:summarize(y)}));}old.push(...a);candidate.push(...b);
  perLevel.push(summarize(b));t.diagnostic(JSON.stringify({level,old:summarize(a),candidate:perLevel.at(-1)}));
 }
 const baseline=summarize(old),next=summarize(candidate);t.diagnostic(JSON.stringify({r4:baseline,r5:next}));
 assert.ok(next.changed>0,"tree changes actual aims on held-out cohort");
 assert.ok(next.holed>=baseline.holed,"no overall completion regression");
 assert.ok(next.strokes<=baseline.strokes,"no overall stroke regression");
 assert.ok(next.out<=baseline.out,"no overall physical hazard regression");
 const band=(from,to)=>{const a=perLevel.slice(from,to);return {stroke:a.reduce((n,r)=>n+r.strokes,0)/a.length,holed:a.reduce((n,r)=>n+r.holed,0)/a.length};};
 const weak=band(0,3),medium=band(3,8),strong=band(8,11);
 assert.ok(weak.stroke>medium.stroke&&medium.stroke>strong.stroke&&weak.holed<medium.holed&&medium.holed<strong.holed,"skill bands show monotonic tendency, not guaranteed per-level results");
});
test("reused child outcomes and changed board options produce the same aim as a fresh course cache",()=>{
 const s=game(cases[0],6,42);
 const start=simulateGolfShot(straight,straight.start,{number:12,bed:"double"},{trace:false}).end;
 s.scores[0]={...s.scores[0],position:start,strokes:3};
 const first=golfBotTarget(s);
 const next=simulateGolfShot(straight,start,first,{trace:false}).end;
 const moved={...s,scores:[{...s.scores[0],position:next,strokes:4}]};
 const fresh=state=>({...state,courses:[{...state.courses[0]}]});
 assert.deepEqual(golfBotTarget(moved),golfBotTarget(fresh(moved)));
 for(const options of [{difficulty:"hard"},{difficulty:"medium",compatibility:true},{difficulty:"easy",compatibility:false}]){
  const changed={...moved,...options};assert.deepEqual(golfBotTarget(changed),golfBotTarget(fresh(changed)));
 }
});
