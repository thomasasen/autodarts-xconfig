#!/usr/bin/env node
import { performance } from "node:perf_hooks";
import process from "node:process";
import {beginVaultCracker,confirmVaultCrackerTakeout,createVaultCrackerState,generateVaultCrackerCodes,getActiveVault,submitVaultCrackerDart,VAULT_CRACKER_DIFFICULTIES} from "../src/domain/vault-cracker-rules.js";
import {chooseVaultCrackerBotSequenceTarget,evaluateVaultCrackerSequenceTarget,isVaultCrackerSequenceEnabled,chooseVaultCrackerBotTarget} from "../src/shared/party-games/vault-cracker-bot.js";
import {sampleBotDart} from "../src/shared/party-games/bot-engine.js";
const detail=process.argv.includes("--detail");
let phase="tune";
if(process.argv.includes("--production")){phase="production";}
else if(process.argv.includes("--holdout")){phase="holdout";}
let family=0xabcdef02;
if(phase==="production"){family=0x243f6a89;}
else if(phase==="holdout"){family=0x9e3779ba;}
const sets=Number(process.env.VAULT_BENCH_SETS??(phase==="tune"?10:14)),replicates=Number(process.env.VAULT_BENCH_REPLICATES??(phase==="tune"?12:16));
function rng(seed){return()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return ((seed>>>0)+.5)/2**32;};}
function play(codes,level,difficulty,random,candidate,mode,timing,cold){
 let state=beginVaultCracker(createVaultCrackerState({players:[{id:"bot",name:"Bot",kind:"bot",botLevel:level,speed:"fast"}],codes,difficulty,mode}),0).state,busts=0,darts=0,changed=0,first=true;
 for(let guard=0;guard<100&&state.status!=="finished";guard++){
  const vault=getActiveVault(state);
  if(state.visit.ended){if(state.visit.busted){busts++;}state=confirmVaultCrackerTakeout(state,0).state;continue;}
  const need=codes[vault.codeIndex]-state.visit.total,dartsRemaining=3-state.visit.darts.length;
  const at=performance.now();
  let aim;
  if(candidate){
    const choose=phase==="production"?chooseVaultCrackerBotSequenceTarget:evaluateVaultCrackerSequenceTarget;
    aim=choose({difficulty,codes,codeIndex:vault.codeIndex,need,dartsRemaining,level,remainingMs:vault.remainingMs});
  }else{aim=chooseVaultCrackerBotTarget(need,dartsRemaining,level);}
  const elapsed=performance.now()-at;timing[first&&cold?"first":"warm"].push(elapsed);first=false;
  const shot=sampleBotDart({level,target:aim??"T20",random});const r=submitVaultCrackerDart(state,{...shot,source:"bot",playerId:"bot",visitId:state.visit.id,dartIndex:state.visit.darts.length},0);state=r.state;const scored=Number(r.events.some(e=>e.type==="dartScored"));darts+=scored;
  if(detail&&candidate&&scored&&aim!==chooseVaultCrackerBotTarget(need,dartsRemaining,level))changed++;
 }
 const vault=getActiveVault(state);if(state.status!=="finished"){throw new Error("Simulation did not terminate");}return {codes:vault.codeIndex,completed:Number(vault.status==="cracked"),time:vault.elapsedMs,busts,darts,changed};
}
function sum(dest,r){for(const key of Object.keys(r)){dest[key]+=r[key];}if(r.completed)dest.successTime+=r.time;}
function blank(){return {codes:0,completed:0,time:0,busts:0,darts:0,changed:0,successTime:0};}
const rows=[],timing={baseline:{first:[],warm:[]},candidate:{first:[],warm:[]}};
for(let level=1;level<=11;level++)for(const [di,difficulty] of Object.keys(VAULT_CRACKER_DIFFICULTIES).entries()){
 if(detail&&!isVaultCrackerSequenceEnabled(level,difficulty))continue;
 const baseline=blank(),candidate=blank(),baselineTimes=[],candidateTimes=[];let wins=0,losses=0,ties=0,codeDiffSum=0,codeDiffSq=0,completeDiffSq=0,completeDiffSum=0;
 for(let set=0;set<sets;set++){
  const codes=generateVaultCrackerCodes(difficulty,rng((family^Math.imul(di+1,0x7654321)^Math.imul(set+1,0x1234567))>>>0));
  for(let rep=0;rep<replicates;rep++){
   const seed=(family^Math.imul(level,0xbadc0de)^Math.imul(di+1,0x85ebca6b)^Math.imul(set+17,0x6a09e667)^Math.imul(rep+2,0xc2b2ae35))>>>0,mode=rep%2?"battle":"collab";
   const a=play(codes,level,difficulty,rng(seed),false,mode,timing.baseline,rep===0),b=play(codes,level,difficulty,rng(seed),true,mode,timing.candidate,rep===0);
   sum(baseline,a);sum(candidate,b);if(detail){baselineTimes.push(a.time);candidateTimes.push(b.time);}let comparison=b.codes-a.codes;if(comparison===0&&a.completed)comparison=a.time-b.time;
   if(comparison>0)wins++;else if(comparison<0)losses++;else ties++;
   const cd=b.codes-a.codes,fd=b.completed-a.completed;codeDiffSum+=cd;codeDiffSq+=cd*cd;completeDiffSum+=fd;completeDiffSq+=fd*fd;
  }
 }
 const n=sets*replicates;const summarize=times=>{const sorted=[...times].sort((a,b)=>a-b);return {p50:sorted[Math.ceil(sorted.length*.5)-1],p95:sorted[Math.ceil(sorted.length*.95)-1],min:sorted[0],max:sorted.at(-1)};};
 const result={level,difficulty,...(detail?{baselineTime:summarize(baselineTimes),candidateTime:summarize(candidateTimes),choiceChangeFraction:candidate.changed/candidate.darts}:{}),preselected:isVaultCrackerSequenceEnabled(level,difficulty),n,baseline,candidate,wins,losses,ties,codeDelta:codeDiffSum/n,codeSE:Math.sqrt(Math.max(0,codeDiffSq/n-(codeDiffSum/n)**2)/n),completeDelta:completeDiffSum/n,completeSE:Math.sqrt(Math.max(0,completeDiffSq/n-(completeDiffSum/n)**2)/n)};rows.push(result);
 console.log(JSON.stringify(result));
}
const p95=values=>values.sort((a,b)=>a-b)[Math.ceil(values.length*.95)-1];
console.log(JSON.stringify({phase,sets,replicates,seedFamily:family,timing:Object.fromEntries(Object.entries(timing).map(([k,v])=>[k,{firstP95:p95(v.first),warmP95:p95(v.warm),firstMax:v.first.at(-1),warmMax:v.warm.at(-1)}])),totals:rows.reduce((out,r)=>{out.baselineCodes+=r.baseline.codes;out.candidateCodes+=r.candidate.codes;out.baselineCompleted+=r.baseline.completed;out.candidateCompleted+=r.candidate.completed;return out;},{baselineCodes:0,candidateCodes:0,baselineCompleted:0,candidateCompleted:0})}));
