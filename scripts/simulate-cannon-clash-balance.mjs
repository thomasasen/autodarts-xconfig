import { sampleBotDart } from "../src/shared/party-games/bot-engine.js";
import { cannonClashVisitDamage,CANNON_CLASH_TACTIC_TARGETS } from "../src/domain/cannon-clash-match.js";
const cases=[];
const levels=[1,3,5,7,9,11], visits=1000;
for(const level of levels) for(const target of CANNON_CLASH_TACTIC_TARGETS){
  const results={};
  for(const aim of new Set(["T20",`S${target}`,target===25?"D25":`T${target}`])){
    let state=0x9e3779b9+level,sum=0;
    const random=()=>{
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      return state/2**32;
    };
    for(let i=0;i<visits;i++){
      let usedBonus=0;
      for(let j=0;j<3;j++){
        const dart=sampleBotDart({level,target:aim,random});
        const {bonus,damage}=cannonClashVisitDamage(dart.score,dart.segment,target,usedBonus);
        usedBonus+=bonus;sum+=damage;
      }
    }
    results[aim]=sum/visits;
  }
  const ordinary=results.T20,targetAim=Math.max(...Object.entries(results).filter(([aim])=>aim!=="T20").map(([,value])=>value),target===20?ordinary:-Infinity);
  cases.push({level,target,results,ordinary,targetAim,delta:targetAim-ordinary});
}
const summary=levels.map(level=>({level,better:cases.filter(c=>c.level===level&&c.delta>0.01).length,worse:cases.filter(c=>c.level===level&&c.delta<-.01).length,equal:cases.filter(c=>c.level===level&&Math.abs(c.delta)<=.01).length}));
console.log(JSON.stringify({visits,disclaimer:"Synthetic bot scatter, not human playtest or guaranteed game duration",summary,cases},null,2));
