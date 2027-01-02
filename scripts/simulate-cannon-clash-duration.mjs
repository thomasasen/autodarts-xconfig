import { sampleBotDart } from "../src/shared/party-games/bot-engine.js";
import { estimateCannonClashDuration } from "../src/domain/cannon-clash-match.js";
const cases=[];
// Synthetic score distributions, time budget is intentionally an assumption.
for(const [level,humanPpr] of [[1,20],[4,54],[8,90]]){
 for(const size of [2,4,6,8])for(const preset of ["short","normal","long"]){
  const players=Array.from({length:size},(_,i)=>({id:String(i),kind:"human"}));
  const teams={blue:players.filter((_,i)=>!(i%2)).map(p=>p.id),red:players.filter((_,i)=>i%2).map(p=>p.id)};
  const estimate=estimateCannonClashDuration({players,teams,preset,humanPpr});
  let total=0;
  const samples=[];
  for(let seed=0;seed<64;seed++){
   let randomSeed=0x9e3779b9+seed*2833+level;
   const random=()=>{
    randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0;
    return randomSeed/2**32;
   };
   let blue=estimate.maxXp,red=estimate.maxXp,rounds=0;
   while(blue>0&&red>0){for(let i=0;i<3;i++){blue-=sampleBotDart({level,random}).score;red-=sampleBotDart({level,random}).score;}rounds++;}
   samples.push(rounds*70/60);total+=rounds;
  }
  samples.sort((a,b)=>a-b);
  cases.push({level,humanPpr,size,preset,estimate,meanMinutes:total/64*70/60,median:samples[32],p10:samples[6],p90:samples[57]});
 }
}
console.log(JSON.stringify({samples:64,disclaimer:"Synthetic bot scatter as proxy for selected human skill; 35s / visit assumed, no measured human time or guarantee; excludes tie break",cases},null,2));
