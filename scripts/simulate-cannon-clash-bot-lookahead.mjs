// Synthetic evaluation, not human or real-board gameplay. Common random
// streams are paired by visit, so a change in early KO does not steal rolls
// from the other team in the comparison.
import { performance } from "node:perf_hooks";
import { chooseCannonClashBotTarget as r4,chooseCannonClashBotTargetR5 as r5 } from "../src/features/cannon-clash/bot-tactics.js";
import { sampleBotDart } from "../src/shared/party-games/bot-engine.js";
import { createInitialState,startVisit,applyDart,endVisit } from "../src/domain/cannon-clash-rules.js";
const players=[{id:"a",name:"A"},{id:"b",name:"B"}],teams={blue:["a"],red:["b"]};
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
const seeds=4,count=1600,levels=Array.from({length:11},(_,i)=>i+1), timings={cold:[],warm:[],match:[]};
function context(level,opponent=level){return {roster:players.map((p,i)=>({...p,kind:"bot",botLevel:i?opponent:level})),humanPpr:54};}
function initial(mode,xp,seed=3){
 return createInitialState({players,teams,config:{play:{finish:mode,starter:"blue",seed,tactics:mode==="fair",maxXp:xp}}}).state;
}
function scenario(level,mode,own,need,left,opponent=level){
 let state=startVisit(initial(mode,400)).state;
 state.teams.blue.xp=own;state.teams.red.xp=need;
 if(state.currentVisit.startXp!=null)state.currentVisit.startXp=need;
 for(let n=left;n<3;n++)state=applyDart(state,0,"MISS").state;
 return {state,level,opponent,mode,own,need,left,context:context(level,opponent)};
}
function evaluateFirst(situation){
 const {level,opponent,mode,need,left,state,context:ctx}=situation;
 const a=r4(level,state),b=r5(level,state,ctx);
 function arm(aim){
  let wins=0,loss=0,ties=0,unresolved=0,progress=0;
  for(let n=0;n<count;n++){
   let s=state;
   for(let v=0;v<(mode==="fair"?4:3)&&s.phase!=="finished";v++){
    if(v)s=startVisit(s).state;
    if(s.tieBreak)break;
    const random=rng((0x15c7f43d+level+Math.imul(n+1,0x9e3779b9)+Math.imul(v+1,0x85ebca6b))>>>0);
    const strength=s.currentVisit.team==="blue"?level:opponent;
    for(let d=s.currentVisit.darts.length;d<3&&s.phase==="visit";d++){
      const target=v===0&&d===3-left?aim:r4(strength,s),hit=sampleBotDart({level:strength,target,random});
      s=applyDart(s,hit.score,hit.segment).state;
    }
    if(mode==="fair")s=endVisit(s).state;
   }
   if(s.winner==="blue")wins++;else if(s.winner==="red")loss++;else if(s.draw||s.tieBreak)ties++;else unresolved++;
   progress+=need-s.teams.red.xp;
  }
  return {wins:wins/count,ties:ties/count,loss:loss/count,unresolved:unresolved/count,horizonValue:(wins+.5*ties)/count,meanDamage:progress/count};
 }
 const baseline=arm(a),candidate=a===b?baseline:arm(b);
 return {level,opponent,mode,own:situation.own,need,left,baselineAim:a,candidateAim:b,baseline,candidate,delta:candidate.horizonValue-baseline.horizonValue};
}
function fullGame(level,mode,seed,candidateTeam){
 let s=initial(mode,160,seed%10), visits={blue:0,red:0},changed=0,decisions=0;
 const ctx=context(level);
 while(s.phase!=="finished"){
  if(s.visitSequence>240)throw new Error("Exceeded bounded synthetic fixture");
  s=startVisit(s).state;const team=s.currentVisit.team,ordinal=++visits[team];
  const random=rng((0xf46d9a13+Math.imul(seed+1,0x9e3779b9)+Math.imul(ordinal,0x85ebca6b)+(team==="red"?0x165667b1:0))>>>0);
  for(let d=0;d<3&&s.phase==="visit";d++){
   const baseline=r4(level,s);let aim=baseline;
   if(team===candidateTeam){const start=performance.now();aim=r5(level,s,ctx);timings.match.push(performance.now()-start);decisions++;changed+=Number(aim!==baseline);}
   const hit=sampleBotDart({level,target:aim,random});s=applyDart(s,hit.score,hit.segment).state;
  }
  if(mode==="fair")s=endVisit(s).state;
 }
 return {winner:s.winner,draw:s.draw===true,visits,changed,decisions};
}
const selected=[[1,"classic",220,60,3],[2,"classic",220,60,2],[3,"classic",220,30,1],[4,"classic",220,30,1],[5,"classic",220,30,1],[6,"fair",220,120,2],[7,"fair",220,120,2],[8,"fair",220,120,2],[9,"classic",220,150,2],[10,"classic",220,150,2],[11,"classic",220,150,2],[1,"classic",60,60,2],[2,"classic",60,30,1],[3,"classic",60,60,3],[5,"classic",60,30,1],[3,"fair",220,60,1]];
for(const level of levels){
 const probe=scenario(level,"fair",220,50+level*15,3);let t=performance.now();r5(level,probe.state,probe.context);timings.cold.push(performance.now()-t);
 for(let i=0;i<10;i++){t=performance.now();r5(level,probe.state,probe.context);timings.warm.push(performance.now()-t);}
}
const diagnostics=selected.map(args=>evaluateFirst(scenario(...args)));
const common=levels.map(level=>evaluateFirst(scenario(level,"classic",220,60,3,5)));
const strength=levels.map(level=>{
 const state=startVisit(initial("classic",1000)).state,ctx=context(level,5),random=rng(0xca871f2d);let sum=0;
 for(let n=0;n<count;n++){let s=state;for(let d=0;d<3;d++){const hit=sampleBotDart({level,target:r5(level,s,ctx),random});s=applyDart(s,hit.score,hit.segment).state;}sum+=1000-s.teams.red.xp;}
 return {level,meanPpr:sum/count};
});
let aggregate={baseline:0,candidate:0,cases:0,decisions:0,changed:0};
const matches=[];
for(const level of levels){
 const result={level,baseline:0,candidate:0,cases:0,decisions:0,changed:0};
 for(const mode of ["classic","fair"]){for(let seed=0;seed<seeds;seed++){
  const baseline=fullGame(level,mode,seed,null);
  for(const team of ["blue","red"]){const candidate=fullGame(level,mode,seed,team);
   const credit=g=>{
     if(g.winner===team){return 1;}
     return g.draw?.5:0;
   };
   result.baseline+=credit(baseline);result.candidate+=credit(candidate);result.cases++;
   result.decisions+=candidate.decisions;result.changed+=candidate.changed;
  }
 }}
 matches.push(result);
 for(const key of Object.keys(aggregate))aggregate[key]+=result[key];
}
const p95=values=>values.slice().sort((a,b)=>a-b)[Math.ceil(values.length*.95)-1];
console.log(JSON.stringify({firstChoiceTrials:count,fullGameSeeds:seeds,diagnostics,common,strength,matches,aggregate,latencyMs:{coldP95:p95(timings.cold),warmP95:p95(timings.warm),matchDecisionP95:p95(timings.match),coldMax:Math.max(...timings.cold)},disclaimer:"First-choice effect only then R4 replies; separate persistent R5 whole-game matches paired by seed and side. Unknown future tactic targets are not exposed to planner."},null,2));
