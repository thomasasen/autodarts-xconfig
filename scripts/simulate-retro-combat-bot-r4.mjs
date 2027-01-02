import {createRetroCombatState,reduceRetroCombat,getRetroCombatScoringHealth,getRetroCombatBalance,getRetroCombatPaceBonus,getRetroCombatComboProgress} from "../src/domain/retro-combat-rules.js";
import {chooseRetroCombatBotTarget} from "../src/shared/party-games/retro-combat-bot.js";
import {sampleBotDart} from "../src/shared/party-games/bot-engine.js";
import {SEGMENT_ORDER} from "../src/shared/dartboard-geometry.js";
import {writeFileSync} from "node:fs";
const arg=(key,defaultValue)=>process.argv.find(v=>v.startsWith("--"+key+"="))?.split("=").slice(1).join("=")??defaultValue;
const pairs=Number(arg("pairs","100"));if(!Number.isInteger(pairs)||pairs<1||pairs>1000)throw new RangeError("pairs=1..1000");
const report=arg("report",null),seedOffset=Number(arg("seed-offset","2027"));if(!Number.isInteger(seedOffset)||seedOffset<0)throw new RangeError("seed-offset");
// Frozen R3 comparison: not a second production bot implementation.
function oldPolicy(state){
 if(state.status==="waiting-finisher")return "S"+state.finisherTarget;
 const p=state.activePlayerIndex,h=getRetroCombatScoringHealth(state),hp=h[p],enemy=h[1-p],{targets,streak}=state.visit;
 const attack=getRetroCombatBalance(state).attack.at(-1)+getRetroCombatPaceBonus(state);
 const recovery=hp<=35&&enemy>attack&&(streak.kind==="recovery"||(streak.kind!=="attack"&&hp<=25));
 const kind=recovery?"recovery":"attack",missing=getRetroCombatComboProgress(state,kind).missingTargets,group=missing.length?missing:targets[kind];
 const adj=n=>{const i=SEGMENT_ORDER.indexOf(n);return +group.includes(SEGMENT_ORDER[(i+19)%20])+ +group.includes(SEGMENT_ORDER[(i+1)%20]);};
 const number=[...group].sort((a,b)=>adj(b)-adj(a)||a-b)[0];return (state.players[p].botLevel>=8?"T":"S")+number;
}
function mix(n){n=(n^(n>>>16))>>>0;n=Math.imul(n,0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return(n^(n>>>16))>>>0;}
function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function run(opts,seed,candidate,starter){
 const {level,roundMode,difficulty,traits,paceMode}=opts,players=[0,1].map(i=>({id:"p"+i,name:"Bot "+i,kind:"bot",fighter:"volt",botLevel:level}));
 let state=createRetroCombatState({seed,players,difficulty,roundMode,balanceMode:"tactical",traits,paceMode});state={...state,firstStarter:starter,activePlayerIndex:starter};
 const rng=[random(mix(seed^0x7b43003b)),random(mix(seed^0x3da9f07d))];let id=0,visits=0;const metrics=[{darts:0,targetHits:0,combo:0,healed:0},{darts:0,targetHits:0,combo:0,healed:0}];
 const dispatch=(type,extra={})=>{const p=state.activePlayerIndex;const next=reduceRetroCombat(state,{type,id:String(++id),generation:state.generation,playerId:players[p].id,source:"bot",visitId:state.visit?.id,dartIndex:state.visit?.darts.length,...extra});if(next.state===state){throw new Error("No progress");}state={...next.state,seen:[]};for(const e of next.events)if(e.type==="dart"&&!e.kind.startsWith("finisher")){const m=metrics[p];m.darts++;m.targetHits+=+(e.kind!=="blocked");m.combo+=+(e.perfectCombo||e.perfectRecovery);m.healed+=e.healing;}};
 dispatch("begin",{empty:true});while(state.status!=="series-over"&&visits<600){if(state.status==="waiting-takeout"){dispatch("takeout",{empty:true});visits++;continue;}const p=state.activePlayerIndex,target=(p===candidate?chooseRetroCombatBotTarget:oldPolicy)(state);if(!target){throw new Error("No aim");}dispatch("dart",{segment:sampleBotDart({level,target,random:rng[p]}).segment});}
 return {winner:state.status==="series-over"?state.matchWinner:null,visits,candidate:metrics[candidate],baseline:metrics[1-candidate]};
}
const rows=[];
for(const level of [3,5,7,11])for(const config of [{roundMode:"classic",difficulty:"easy",traits:false,paceMode:"standard"},{roundMode:"exchange",difficulty:"medium",traits:true,paceMode:"standard"},{roundMode:"exchange",difficulty:"hard",traits:true,paceMode:"accelerated"}]){
 const opts={level,...config};let candidateWins=0,baselineWins=0,timeouts=0,visits=0;const metrics={candidate:{darts:0,targetHits:0,combo:0,healed:0},baseline:{darts:0,targetHits:0,combo:0,healed:0}};
 // Same two independent player streams and seed in 4 experiments; swap
 // policy assignment and starter, never presume a mirrored outcome.
 for(let j=0;j<pairs;j++){const seed=mix(Math.imul(j+seedOffset,0x9e3779b9));for(let starter=0;starter<2;starter++)for(let candidate=0;candidate<2;candidate++){
  const r=run(opts,seed,candidate,starter);if(r.winner===null){timeouts++;}else if(r.winner===candidate){candidateWins++;}else {baselineWins++;}visits+=r.visits;
  for(const name of ["candidate","baseline"])for(const key of Object.keys(metrics[name]))metrics[name][key]+=r[name][key];
 }}
 const row={...opts,matches:pairs*4,candidateWins,baselineWins,timeouts,meanVisits:visits/(pairs*4),metrics};rows.push(row);console.log(JSON.stringify(row));
}
if(report)writeFileSync(report,JSON.stringify({pairs,seedOffset,rows},null,2)+"\n","utf8");
