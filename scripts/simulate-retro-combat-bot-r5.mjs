import {createRetroCombatState,reduceRetroCombat} from "../src/domain/retro-combat-rules.js";
import {chooseRetroCombatBotTargetR4,chooseRetroCombatBotTarget} from "../src/shared/party-games/retro-combat-bot.js";
import {chooseRetroCombatBotTargetR5} from "../src/shared/party-games/retro-combat-bot-r5-experimental.js";
import {sampleBotDart} from "../src/shared/party-games/bot-engine.js";
import {writeFileSync} from "node:fs";
import {performance} from "node:perf_hooks";
const arg=(key,defaultValue)=>process.argv.find(v=>v.startsWith("--"+key+"="))?.slice(key.length+3)??defaultValue;
const pairs=Number(arg("pairs","10")),seedOffset=Number(arg("seed-offset","50101")),levels=arg("levels","1,2,3,4,5,6,7,8,9,10,11").split(",").map(Number),modes=arg("modes","easy,medium,hard").split(","),report=arg("report",null),suite=arg("suite","compare"),which=arg("policy","challenger");
if(!Number.isInteger(pairs)||pairs<1||pairs>500||!Number.isInteger(seedOffset)||seedOffset<0||levels.some(l=>!Number.isInteger(l)||l<1||l>11)||modes.some(m=>!["easy","medium","hard"].includes(m))||!["compare","progression"].includes(suite)||!["challenger","production"].includes(which))throw new RangeError("Invalid R5 experiment");
const selected=arg("cells",null)?.split(",").map(v=>{const [l,m]=v.split(":");return [Number(l),m];})??null;if(selected?.some(([l,m])=>!Number.isInteger(l)||l<1||l>11||!["easy","medium","hard"].includes(m)))throw new RangeError("Invalid selective cells");
const policy=which==="production"?chooseRetroCombatBotTarget:chooseRetroCombatBotTargetR5;
function mix(n){n=(n^(n>>>16))>>>0;n=Math.imul(n,0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return(n^(n>>>16))>>>0;}
function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function quantile(values,p){const a=[...values].sort((a,b)=>a-b);return +(a[Math.min(a.length-1,Math.floor(a.length*p))]??0).toFixed(4);}
const timing={first:null,coldByLevel:{},samples:[]};
function run(level,difficulty,seed,challenger,starter,progression=false){
 const fair=difficulty!=="easy",players=[0,1].map(i=>({id:"p"+i,name:"Bot "+i,kind:"bot",fighter:"volt",botLevel:progression&&i===challenger?level+1:level}));
 let state=createRetroCombatState({seed,players,difficulty,roundMode:fair?"exchange":"classic",balanceMode:fair?"tactical":"classic",traits:fair,paceMode:difficulty==="hard"?"accelerated":"standard"});state={...state,firstStarter:starter,activePlayerIndex:starter};
 const rng=[random(mix(seed^0x7b43003b)),random(mix(seed^0x3da9f07d))];let id=0,visits=0,changes=0,decisions=0;
 function dispatch(type,extra={}){const p=state.activePlayerIndex;const next=reduceRetroCombat(state,{type,id:String(++id),generation:state.generation,playerId:players[p].id,source:"bot",visitId:state.visit?.id,dartIndex:state.visit?.darts.length,...extra});if(next.state===state){throw new Error("No progress");}state={...next.state,seen:[]};}
 dispatch("begin",{empty:true});while(state.status!=="series-over"&&visits<600){if(state.status==="waiting-takeout"){dispatch("takeout",{empty:true});visits++;continue;}
  const p=state.activePlayerIndex,isCandidate=p===challenger||progression,t0=performance.now();
  const target=(isCandidate?policy:chooseRetroCombatBotTargetR4)(state),ms=performance.now()-t0;
  if(!target){throw new Error("No aim");}
   if(isCandidate&&state.status==="active-visit"){
   if(timing.first===null){timing.first=ms;}const l=players[p].botLevel;if(!Object.hasOwn(timing.coldByLevel,l)){timing.coldByLevel[l]=+ms.toFixed(4);}timing.samples.push(ms);
   changes+=+(target!==chooseRetroCombatBotTargetR4(state));decisions++;
  }
  dispatch("dart",{segment:sampleBotDart({level:players[p].botLevel,target,random:rng[p]}).segment});
 }
 return {winner:state.status==="series-over"?state.matchWinner:null,visits,changes,decisions};
}
const rows=[];
for(const [level,mode] of selected??levels.flatMap(level=>modes.map(mode=>[level,mode]))){
 if(suite==="progression"&&level===11)continue;
 let challengerWins=0,baselineWins=0,timeouts=0,visits=0,changes=0,decisions=0;
 for(let j=0;j<pairs;j++){const seed=mix(Math.imul(j+seedOffset,0x9e3779b9));for(let starter=0;starter<2;starter++)for(let challenger=0;challenger<2;challenger++){
  const r=run(level,mode,seed,challenger,starter,suite==="progression");if(r.winner===null){timeouts++;}else if(r.winner===challenger){challengerWins++;}else {baselineWins++;}visits+=r.visits;changes+=r.changes;decisions+=r.decisions;
 }}
 const row={level,mode,matches:pairs*4,challengerWins,baselineWins,timeouts,meanVisits:visits/(pairs*4),changes,decisions};rows.push(row);console.log(JSON.stringify(row));
}
const performanceSummary={count:timing.samples.length,coldFirstMs:+(timing.first??0).toFixed(4),coldByLevel:timing.coldByLevel,p50Ms:quantile(timing.samples,0.5),p95Ms:quantile(timing.samples,0.95),p99Ms:quantile(timing.samples,0.99),maxMs:quantile(timing.samples,1)};
console.log(JSON.stringify(performanceSummary));if(report)writeFileSync(report,JSON.stringify({pairs,seedOffset,suite,which,selected,rows,performance:performanceSummary},null,2)+"\n","utf8");
