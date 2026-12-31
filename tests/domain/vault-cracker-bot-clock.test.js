import test from "node:test";
import assert from "node:assert/strict";
import {beginVaultCracker,confirmVaultCrackerTakeout,createVaultCrackerState,getActiveVault,pauseVaultCracker,prepareVaultCrackerBotTakeout,resetVaultCracker,resumeVaultCracker,submitVaultCrackerDart,tickVaultCracker,VAULT_CRACKER_BOT_DART_MS,VAULT_CRACKER_BOT_TAKEOUT_MS} from "../../src/domain/vault-cracker-rules.js";
import {createBotTurnCoordinator} from "../../src/shared/party-games/bot-engine.js";
import {chooseVaultCrackerBotTargetForState} from "../../src/shared/party-games/vault-cracker-bot.js";
const codes=[21,22,24,25,26];
const player=(speed="fast")=>({id:"bot",name:"Bot",kind:"bot",botLevel:11,speed});
const start=(clockMs=300000,mode="battle",players=[player()])=>beginVaultCracker(createVaultCrackerState({players,mode,clockMs,codes}),0).state;
const dart=(s,score,now,extra={})=>submitVaultCrackerDart(s,{score,playerId:s.activePlayerId,visitId:s.visit.id,dartIndex:s.visit.darts.length,...extra},now);

test("only accepted virtual actions debit bot clock, stale, invalid, pause, repeated preparation and reset are safe",()=>{
 let s=start();assert.equal(tickVaultCracker(s,900000).state,s);assert.equal(getActiveVault(s).elapsedMs,0);
 for(const invalid of [{score:23},{playerId:"wrong"},{visitId:s.visit.id+1},{dartIndex:2},{source:"human"}])assert.equal(dart(s,21,100000,invalid).state,s);
 s=dart(s,0,5000).state;assert.equal(getActiveVault(s).elapsedMs,VAULT_CRACKER_BOT_DART_MS);assert.equal(dart(s,21,6000,{dartIndex:0}).state,s);
 s=pauseVaultCracker(s,100000).state;assert.equal(getActiveVault(s).elapsedMs,8000);assert.equal(dart(s,21,110000).state,s);
 s=resumeVaultCracker(s,200000).state;s=dart(s,60,220000).state;assert.equal(s.visit.busted,true);assert.equal(getActiveVault(s).elapsedMs,16000);
 s=prepareVaultCrackerBotTakeout(s,320000).state;assert.equal(getActiveVault(s).elapsedMs,22000);assert.equal(dart(s,21,330000).state,s);assert.equal(prepareVaultCrackerBotTakeout(s,360000).state,s);
 s=confirmVaultCrackerTakeout(s,420000).state;assert.equal(getActiveVault(s).elapsedMs,22000);assert.equal(s.visit.darts.length,0);assert.equal(s.visit.botTakeoutCharged,undefined);
 s=resetVaultCracker(s,{codes}).state;assert.equal(getActiveVault(s).elapsedMs,0);
});

test("early bot takeout closes the visit immediately and rejects later callbacks",()=>{let s=start();s=dart(s,0,1).state;s=prepareVaultCrackerBotTakeout(s,2).state;assert.equal(s.visit.ended,true);assert.equal(getActiveVault(s).elapsedMs,14000);assert.equal(dart(s,21,3).state,s);s=confirmVaultCrackerTakeout(s,4).state;assert.equal(getActiveVault(s).elapsedMs,14000);});

test("deadline before or exactly at a bot dart expires without scoring; a 1ms margin scores",()=>{
 for(const budget of [7999,8000]){const r=dart(start(budget),21,1);assert.equal(r.state.status,"finished");assert.equal(r.state.visit.darts.length,0);assert.equal(getActiveVault(r.state).elapsedMs,budget);assert.equal(getActiveVault(r.state).codeIndex,0);assert.ok(r.events.some(e=>e.type==="vaultTimedOut"));assert.ok(!r.events.some(e=>e.type==="dartScored"));}
 const r=dart(start(8001),21,10000000);assert.equal(getActiveVault(r.state).codeIndex,1);assert.equal(getActiveVault(r.state).remainingMs,1);
 for(const mode of ["collab","battle"]){let s=start(14000,mode);s=dart(s,60,1).state;s=confirmVaultCrackerTakeout(s,2).state;assert.equal(s.status,"finished");assert.equal(getActiveVault(s).elapsedMs,14000);}
});

test("last code time stops at scored dart; fixed takeout cannot change crack time",()=>{
 let s=start(100000);for(const n of codes.slice(0,3))s=dart(s,n,1).state;s=confirmVaultCrackerTakeout(s,50000).state;
 for(const n of codes.slice(3))s=dart(s,n,100000).state;assert.equal(s.status,"finished");assert.equal(getActiveVault(s).elapsedMs,5*VAULT_CRACKER_BOT_DART_MS+VAULT_CRACKER_BOT_TAKEOUT_MS);assert.equal(confirmVaultCrackerTakeout(s,400000).state,s);
});

// The actual shared bot coordinator, exact same reducer callbacks as simulation,
// and seeded physical sampler. Playback and animation delay are independent.
function simulate(speed,mode,animationMs){
 let state=start(120000,mode),wall=0,seq=0,animatesUntil=0,seed=77;const jobs=new Map(),trace=[];
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 function apply(result){state=result.state;trace.push(...result.events.map(e=>({type:e.type,score:e.score,code:e.code,elapsed:e.elapsedMs})));coordinator.sync();}
 const coordinator=createBotTurnCoordinator({getTurn(){if(state.status!=="playing")return null;const p=state.players[0],v=getActiveVault(state);return {key:`${p.id}:${state.visit.id}`,kind:"bot",playerId:p.id,visitId:state.visit.id,dartIndex:state.visit.darts.length,level:p.botLevel,speed:p.speed,target:chooseVaultCrackerBotTargetForState(state)??"T20",ended:state.visit.ended||v.status!=="active"};},onDart(d){animatesUntil=wall+animationMs;apply(submitVaultCrackerDart(state,d,wall));},onEnd(t){apply(confirmVaultCrackerTakeout(state,wall,t.visitId));},schedule(fn,delay){jobs.set(++seq,{fn,at:wall+delay});return seq;},unschedule(id){jobs.delete(id);},isAnimating:()=>wall<animatesUntil,random});
 coordinator.sync();for(let i=0;i<5000&&jobs.size;i++){const [id,job]=[...jobs].sort((a,b)=>a[1].at-b[1].at)[0];jobs.delete(id);wall=job.at;assert.equal(tickVaultCracker(state,wall).state,state);job.fn();}
 coordinator.stop();assert.equal(state.status,"finished");return {wall,trace,result:state.result,elapsed:getActiveVault(state).elapsedMs,codes:getActiveVault(state).codeIndex};
}

test("actual simulation scheduler fast/realistic and delayed animation yield exact same scoring trace and outcome",()=>{
 for(const mode of ["collab","battle"]){const {wall:fastWall,...fast}=simulate("fast",mode,0),{wall:realWall,...real}=simulate("realistic",mode,4000);assert.ok(realWall>fastWall);assert.deepEqual(real,fast);assert.ok(fast.elapsed>0&&fast.elapsed<=120000);}
});
