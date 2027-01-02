import {writeFileSync} from "node:fs";
import {createRetroCombatState,reduceRetroCombat,RETRO_COMBAT_BEST_OF,RETRO_COMBAT_FIGHTERS} from "../src/domain/retro-combat-rules.js";
import {sampleRetroCombatBotDart} from "../src/shared/party-games/retro-combat-bot.js";
import {chooseRetroCombatBotTargetR5} from "../src/shared/party-games/retro-combat-bot-r5-experimental.js";
import {sampleBotDart} from "../src/shared/party-games/bot-engine.js";

const arg=(name,fallback)=>process.argv.find(s=>s.startsWith("--"+name+"="))?.slice(name.length+3)??fallback;
const policy=arg("policy","production");if(!["production","experimental-r5"].includes(policy))throw new RangeError("Invalid policy");
const suite=arg("suite","fairness"),pairs=Number(arg("pairs","500")),unpaired=Number(arg("unpaired","200"));
const levels=arg("levels","1,2,3,4,5,6,7,8,9,10,11").split(",").map(Number);
const difficulties=arg("difficulties","easy,medium,hard").split(",");
const bestOfs=arg("best-of",RETRO_COMBAT_BEST_OF.join(",")).split(",").map(Number);
const balanceMode=arg("balance-mode","tactical"),paceMode=arg("pace-mode","standard"),report=arg("report",null),seedSalt=Number(arg("seed-salt","0"));
const selected=arg("fighter-pairs",null)?.split(",").map(v=>v.split(":"))??null;
if(!Number.isSafeInteger(seedSalt)||seedSalt<0||seedSalt>0xffffffff||selected?.some(p=>p.length!==2||p.some(f=>!RETRO_COMBAT_FIGHTERS.includes(f))))throw new RangeError("Invalid selective fighter pairs or seed salt");
if(!["fairness","traits","classic"].includes(suite)||!Number.isInteger(pairs)||pairs<1||!Number.isInteger(unpaired)||unpaired<0||
  levels.some(l=>!Number.isInteger(l)||l<1||l>11)||difficulties.some(d=>!["easy","medium","hard"].includes(d))||
  bestOfs.some(v=>!RETRO_COMBAT_BEST_OF.includes(v))||!["standard","accelerated"].includes(paceMode))throw new RangeError("Invalid simulation arguments");

// Independent per-player streams. A paired experiment holds *both* streams
// and target seed constant and changes only the first starter; fighter
// assignments stay fixed. A separate salted unpaired stream keeps sampling
// independent of the paired comparison. No reversal of outcomes is assumed.
function mix(value) {
  let n=value>>>0;n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return (n^(n>>>16))>>>0;
}
function randomGenerator(seed) {
  let n=seed>>>0;
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
}
function experimentSeed(index,salt=0) {return mix(Math.imul(index+1,0x9e3779b9)^salt);}
export function simulateRetroOptimization({difficulty,level,bestOf,seed,starter=null,first="tidal",second="inferno",roundMode="exchange",balanceMode="tactical",traits=false,paceMode="standard"}) {
  const players=[first,second].map((fighter,i)=>({id:String(i),name:fighter,fighter,kind:"bot",botLevel:level}));
  let state=createRetroCombatState({difficulty,bestOf,seed,players,roundMode,balanceMode,traits,paceMode});
  if(starter!==null)state={...state,firstStarter:starter,activePlayerIndex:starter};
  const started=state.firstStarter,rng=[randomGenerator(mix(seed^0x54367801)),randomGenerator(mix(seed^0xa56e3791))];
  let serial=0,ties=0,accepted=0,targets=0,combos=0,healHits=0,healed=0,traitHits=[0,0],traitEligible=[0,0],traitPrimary=[0,0],attacks=0,pressureHits=0;
  const eligibleVisits=new Set();
  const cap=600*bestOf;
  function dispatch(type,extra={}){
    const player=state.activePlayerIndex;
    const event={id:String(++serial),generation:state.generation,type,visitId:state.visit?.id,dartIndex:state.visit?.darts.length,source:"bot",playerId:players[player].id,...extra};
    const result=reduceRetroCombat(state,event);
    if(result.state===state)throw new Error("Simulation failed to progress at "+type);
    // IDs are generated uniquely here. Keep memory bounded; game reducer's
    // real duplicate guard is independently pressure-tested with old IDs.
    state={...result.state,seen:[]};
    for(const entry of result.events){
      if(entry.type==="round-draw")ties++;
      if(entry.type!=="dart"||entry.kind.startsWith("finisher"))continue;
      accepted++;targets+=+(entry.kind!=="blocked");combos+=+(entry.perfectCombo||entry.perfectRecovery);
      healHits+=+(entry.kind==="recovery");attacks+=+(entry.kind==="attack");healed+=entry.healing;
      if(entry.trait){traitHits[player]+=+!!entry.trait.base;traitPrimary[player]+=+!!entry.trait.primary;}
      if(entry.paceBonus)pressureHits++;
      if(entry.kind==="attack"||entry.kind==="recovery"&&!entry.fullRecovery){const key=state.visit.id;if(!eligibleVisits.has(key)){eligibleVisits.add(key);traitEligible[player]++;}}
    }
  }
  dispatch("begin",{empty:true});
  while(state.status!=="series-over"&&state.visitCounter<=cap){
    if(state.status==="waiting-takeout")dispatch("takeout",{empty:true});
    else {const random=rng[state.activePlayerIndex],target=policy==="experimental-r5"?chooseRetroCombatBotTargetR5(state):null;const dart=policy==="experimental-r5"&&target?sampleBotDart({level:state.players[state.activePlayerIndex].botLevel,target,random}):sampleRetroCombatBotDart(state,random);dispatch("dart",{segment:dart?.segment});}
  }
  return {winner:state.status==="series-over"?state.matchWinner:null,started,visits:Math.min(cap,state.visitCounter),ties,accepted,targets,combos,healHits,healed,attacks,traitHits,traitEligible,traitPrimary,pressureHits};
}
function interval(success,n){
  if(!n)return [null,null];
  const p=success/n,z=1.96,d=1+z*z/n,center=(p+z*z/(2*n))/d,half=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n)/d;
  return [Math.max(0,center-half),Math.min(1,center+half)].map(x=>+(100*x).toFixed(2));
}
function summary(matches){
  const done=matches.filter(m=>m.winner!==null),n=done.length;
  const starterWins=done.filter(m=>m.winner===m.started).length,fighter0Wins=done.filter(m=>m.winner===0).length;
  const percent=(success,denominator)=>denominator?+(100*success/denominator).toFixed(2):null;
  const sum=k=>matches.reduce((v,m)=>v+m[k],0),visits=done.map(m=>m.visits).sort((a,b)=>a-b);
  return {matches:matches.length,completed:n,timeouts:matches.length-n,starterWins,starterPct:percent(starterWins,n),
    starterWilson95:interval(starterWins,n),fighter0Wins,fighter0Pct:percent(fighter0Wins,n),fighterWilson95:interval(fighter0Wins,n),
    p50:visits[Math.floor(visits.length*.5)]??null,p90:visits[Math.floor(visits.length*.9)]??null,roundTies:sum("ties"),
    targetPct:percent(sum("targets"),sum("accepted")),comboPct:percent(sum("combos"),sum("accepted")),
    healPct:percent(sum("healHits"),sum("accepted")),healingPerMatch:+(sum("healed")/matches.length).toFixed(2),
    traitActivations:[0,1].map(i=>matches.reduce((v,m)=>v+m.traitHits[i],0)),traitEligible:[0,1].map(i=>matches.reduce((v,m)=>v+m.traitEligible[i],0)),traitPrimary:[0,1].map(i=>matches.reduce((v,m)=>v+m.traitPrimary[i],0)),pressureHits:sum("pressureHits")};
}
function cell(opts,salt){
  const paired=[],extra=[];let sameWinner=0,reversedWinner=0,incompletePair=0;
  for(let i=0;i<pairs;i++){
    const seed=experimentSeed(i,salt);
    const a=simulateRetroOptimization({...opts,seed,starter:0}),b=simulateRetroOptimization({...opts,seed,starter:1});
    paired.push(a,b);
    if(a.winner===null||b.winner===null)incompletePair++;
    else if(a.winner===b.winner)sameWinner++;
    else reversedWinner++;
  }
  for(let i=0;i<unpaired;i++)extra.push(simulateRetroOptimization({...opts,seed:experimentSeed(i,salt^0xb51b15a7)}));
  const result={...opts,paired:summary(paired),unpaired:extra.length?summary(extra):null,matchedSeeds:pairs,sameWinner,reversedWinner,incompletePair};
  console.log(JSON.stringify(result));return result;
}
const results=[];
for(const difficulty of difficulties)for(const level of levels)for(const bestOf of bestOfs){
  const opts={difficulty,level,bestOf,balanceMode,paceMode,roundMode:suite==="classic"?"classic":"exchange",traits:suite==="traits"};
  const salt=mix(1009*level+bestOf*2101+["easy","medium","hard"].indexOf(difficulty)*13091)^seedSalt;
  if(suite!=="traits")results.push(cell(opts,salt));
  else if(selected){for(const [first,second] of selected)results.push(cell({...opts,first,second},salt));}
  else for(let i=0;i<RETRO_COMBAT_FIGHTERS.length;i++)for(let j=i;j<RETRO_COMBAT_FIGHTERS.length;j++){
    results.push(cell({...opts,first:RETRO_COMBAT_FIGHTERS[i],second:RETRO_COMBAT_FIGHTERS[j]},salt));
  }
}
if(report)writeFileSync(report,JSON.stringify({suite,policy,pairs,unpaired,seedSalt,selected,results},null,2)+"\n","utf8");
