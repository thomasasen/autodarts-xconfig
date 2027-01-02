// Synthetic, non-human comparison; each visit uses the same held-out
// random stream for baseline and candidate. The real reducer scores each dart.
import { performance } from "node:perf_hooks";
import { chooseCannonClashBotTarget } from "../src/features/cannon-clash/bot-tactics.js";
import { cannonClashBotTarget } from "../src/features/cannon-clash/logic.js";
import { sampleBotDart } from "../src/shared/party-games/bot-engine.js";
import { createInitialState,startVisit,applyDart,endVisit } from "../src/domain/cannon-clash-rules.js";
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
const players=[{id:"a",name:"A"},{id:"b",name:"B"}],teams={blue:["a"],red:["b"]};
function begin(xp,{finish="classic",seed=0,tactics=false}={}){
 return startVisit(createInitialState({players,teams,config:{play:{finish,starter:"blue",seed,maxXp:xp,tactics}}}).state).state;
}
const situations=[
 {level:1,xp:1},{level:3,xp:10},{level:5,xp:10},{level:5,xp:20},{level:11,xp:50},
 {level:5,xp:30,tactics:true,seed:3,finish:"fair"},
 {level:9,xp:126,tactics:true,seed:8,finish:"fair"},
 {level:11,xp:180,tactics:true,seed:2,finish:"fair"},
 {level:1,xp:1000},{level:6,xp:1000,tactics:true,seed:1,finish:"fair"},{level:11,xp:1000}
];
const count=4000;
function play(initial,level,chooser,remaining){
 let wins=0,damage=0,bonus=0,darts=0,misses=0;
 const xp=initial.teams.red.xp;
 for(let i=0;i<count;i++){
  const random=rng((0x419fecad+level+Math.imul(i+1,0x9e3779b9))>>>0);let state=initial;
  for(let n=0;n<remaining&&state.phase==="visit";n++){
   const aim=chooser(level,state),hit=sampleBotDart({level,target:aim,random});const priorBonus=state.currentVisit.bonus??0;
   state=applyDart(state,hit.score,hit.segment).state;
   darts++;misses+=Number(hit.score===0);
   bonus+=(state.currentVisit?.bonus??priorBonus)-priorBonus;
  }
  wins+=Number(state.teams.red.xp===0);damage+=xp-state.teams.red.xp;
 }
 return {ko:wins/count,meanAppliedDamage:damage/count,meanBonus:bonus/count,missesPerDart:misses/darts};
}
const baseline=(level,state)=>cannonClashBotTarget(level,state.currentVisit?.target,state.currentVisit?.bonus??0);
const samples=[];
for(const trial of situations){
 const {level,xp}=trial,initial=begin(xp,trial);
 const t=performance.now(),aim=chooseCannonClashBotTarget(level,initial),firstMs=performance.now()-t;
 const last=applyDart(applyDart(initial,0,"MISS").state,0,"MISS").state;
 samples.push({...trial,aim,firstMs,wholeVisit:{baseline:play(initial,level,baseline,3),candidate:play(initial,level,chooseCannonClashBotTarget,3)},lastDart:{baselineAim:baseline(level,last),candidateAim:chooseCannonClashBotTarget(level,last),baseline:play(last,level,baseline,1),candidate:play(last,level,chooseCannonClashBotTarget,1)}});
}
let tie=begin(50,{finish:"fair",seed:3,tactics:true});
for(let i=0;i<2;i++){if(i){tie=startVisit(tie).state;}for(const [score,segment]of [[50,"D25"],[0,"MISS"],[0,"MISS"]]){tie=applyDart(tie,score,segment).state;}tie=endVisit(tie).state;}
tie=startVisit(tie).state;for(const [score,segment]of [[10,"S10"],[0,"MISS"],[0,"MISS"]]){tie=applyDart(tie,score,segment).state;}tie=endVisit(tie).state;tie=startVisit(tie).state;tie=applyDart(applyDart(tie,0,"MISS").state,0,"MISS").state;
function tieReply(chooser){
 let wins=0,draws=0;const aim=chooser(5,tie);
 for(let i=0;i<count;i++){const hit=sampleBotDart({level:5,target:aim,random:rng((0xfa380b3d+Math.imul(i+1,0x9e3779b9))>>>0)}),result=endVisit(applyDart(tie,hit.score,hit.segment).state).state;wins+=Number(result.winner==="blue");draws+=Number(result.tieBreak?.round===2);}
 return {aim,win:wins/count,draw:draws/count,weighted:(wins+.5*draws)/count};
}
console.log(JSON.stringify({trialsPerArm:count,disclaimer:"Paired synthetic visits using independent held-out scatter seeds; not human or physical-board performance.",samples,tieReply:{baseline:tieReply(baseline),candidate:tieReply(chooseCannonClashBotTarget)}},null,2));
