import { createInitialState,startVisit,applyDart,endVisit } from "../src/domain/cannon-clash-rules.js";
import { sampleBotDart } from "../src/shared/party-games/bot-engine.js";
const cases=[];
const levels=Array.from({length:11},(_,i)=>i+1), seeds=8, totalXp=360;
function match({size,level,seed,finish,starter,mirror=false,mixed=false}){
 const players=Array.from({length:size},(_,i)=>({id:String(i),name:`Spieler ${i+1}`}));
 const teams={blue:players.filter((_,i)=>!(i%2)).map(p=>p.id),red:players.filter((_,i)=>i%2).map(p=>p.id)};
 let state=createInitialState({players,teams,config:{play:{finish,starter,seed,maxXp:totalXp,tactics:false}}}).state;
 const counts={blue:0,red:0},streams={alpha:(seed+1)*0x9e3779b9>>>0,beta:(seed+1)*0x85ebca6b>>>0};
 while(state.phase!=="finished"){
  if(state.visitSequence>=300)throw new Error("Synthetic case exceeds bounded trace");
  state=startVisit(state).state;const team=state.currentVisit.team,identity=(team==="blue")!==mirror?"alpha":"beta";
  const profile=mixed && counts[team]%2===1?Math.max(1,level-2):level;
  counts[team]++;
  const random=()=>{
   streams[identity]=(Math.imul(streams[identity],1664525)+1013904223)>>>0;
   return streams[identity]/2**32;
  };
  for(let i=0;i<3&&state.phase==="visit";i++){const dart=sampleBotDart({level:profile,random});state=applyDart(state,dart.score,dart.segment).state;}
  if(finish==="fair")state=endVisit(state).state;
 }
 let winner;
 if(state.draw){winner="draw";}
 else {winner=(state.winner==="blue")!==mirror?"alpha":"beta";}
 return {winner,counts,darts:state.dartSequence,tieBreak:state.tieBreak?.round??0};
}
for(const size of [2,3,4,5,6,7,8])for(const level of levels)for(let seed=0;seed<seeds;seed++){
 const mix=size>=3 && seed%2===1;
 const base={size,level,seed,mixed:mix};
 const fairBlue=match({...base,finish:"fair",starter:"blue"});
 const fairRed=match({...base,finish:"fair",starter:"red"});
 const classicA=match({...base,finish:"classic",starter:"blue"});
 const classicB=match({...base,finish:"classic",starter:"blue",mirror:true});
 cases.push({size,level,seed,mix,fairBlue,fairRed,classicA,classicB});
}
const summary={pairs:cases.length,seedCount:seeds,totalXp,classicDifferentWinner:cases.filter(c=>c.classicA.winner!==c.classicB.winner).length,
 fairDifferentWinner:cases.filter(c=>c.fairBlue.winner!==c.fairRed.winner).length,
 fairUnequalTeamVisits:cases.filter(c=>[c.fairBlue,c.fairRed].some(r=>r.counts.blue!==r.counts.red)).length,
 classicStarterWins:cases.reduce((sum,c)=>sum+Number(c.classicA.winner==="alpha")+Number(c.classicB.winner==="beta"),0),
 fairStarterWins:cases.reduce((sum,c)=>sum+Number(c.fairBlue.winner==="alpha")+Number(c.fairRed.winner==="beta"),0),
 fairDraws:cases.reduce((sum,c)=>sum+Number(c.fairBlue.winner==="draw")+Number(c.fairRed.winner==="draw"),0),
 mixedSyntheticCases:cases.filter(c=>c.mix).length};
console.log(JSON.stringify({summary,disclaimer:"Seeded simulated scoring with same independent streams for each pair; mixed alternates comparable profile levels, no physical-board or human fairness evidence",cases},null,2));
if(summary.fairDifferentWinner||summary.fairUnequalTeamVisits)throw new Error("Fair side-swap invariant failed");
