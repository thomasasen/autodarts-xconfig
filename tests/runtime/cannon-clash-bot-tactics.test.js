import test from "node:test";
import assert from "node:assert/strict";
import { chooseCannonClashBotTarget } from "../../src/features/cannon-clash/bot-tactics.js";
import { cannonClashBotTarget } from "../../src/features/cannon-clash/logic.js";
import { sampleBotDart } from "../../src/shared/party-games/bot-engine.js";
import { createInitialState,startVisit,applyDart,endVisit } from "../../src/domain/cannon-clash-rules.js";
import { parseCannonClashSegment } from "../../src/domain/cannon-clash-match.js";

const players=[{id:"a",name:"A"},{id:"b",name:"B"}],teams={blue:["a"],red:["b"]};
function begin(xp,{finish="classic",seed=0,tactics=false}={}){
 return startVisit(createInitialState({players,teams,config:{play:{finish,starter:"blue",seed,maxXp:xp,tactics}}}).state).state;
}
function dart(state,segment){
 return applyDart(state,parseCannonClashSegment(segment).score,segment).state;
}
function last(state){return dart(dart(state,"MISS"),"MISS");}
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);}
function compare(state,level,seed,n=2000){
 const candidate=chooseCannonClashBotTarget(level,state), baseline=cannonClashBotTarget(level,state.currentVisit.target,state.currentVisit.bonus??0);
 const score=aim=>{const random=rng(seed);let ko=0;for(let i=0;i<n;i++){const hit=sampleBotDart({level,target:aim,random});const next=applyDart(state,hit.score,hit.segment).state;ko+=Number(next.teams.red.xp===0);}return ko/n;};
 return {candidate,baseline,old:score(baseline),next:score(candidate)};
}
test("situational last dart aims to finish rather than maximize raw score; unchanged input and held-out scatter",()=>{
 const tiny=last(begin(1)),medium=last(begin(10));
 const before=JSON.stringify(medium);
 const weak=compare(tiny,1,0x93f1ff01),stronger=compare(medium,5,0xa8c1f390);
 assert.ok(["D25","S25"].includes(weak.candidate),weak.candidate);assert.ok(weak.next>weak.old+.06,JSON.stringify(weak));
 assert.ok(["S14","S11","S16"].includes(stronger.candidate),stronger.candidate);assert.ok(stronger.next>stronger.old+.10,JSON.stringify(stronger));
 assert.equal(JSON.stringify(medium),before);
 assert.equal(chooseCannonClashBotTarget(5,medium),stronger.candidate);
});
test("all eleven levels choose only legal fields and handle far goals without extrapolating accuracy",()=>{
 const far=begin(2000,{finish:"fair",tactics:true,seed:3});
 for(let level=1;level<=11;level++)assert.ok(parseCannonClashSegment(chooseCannonClashBotTarget(level,far)),String(level));
});
test("tactical bull bonus capped, misses count, provisional KO requires all darts and matched reply",()=>{
 let s=begin(200,{finish:"fair",tactics:true,seed:3});
 const aim=chooseCannonClashBotTarget(11,s);assert.ok(["D25","S25"].includes(aim),aim);
 s=dart(s,"D25");assert.equal(s.currentVisit.bonus,15);
 s=dart(s,"D25");assert.equal(s.currentVisit.bonus,30);
 const finalAim=chooseCannonClashBotTarget(11,s);assert.ok(parseCannonClashSegment(finalAim));
 s=dart(s,"D25");assert.equal(s.currentVisit.bonus,30);assert.equal(s.currentVisit.damageTotal,180);assert.equal(s.teams.red.xp,20);
 const done=endVisit(s).state;assert.equal(done.winner,null);assert.equal(done.phase,"awaitingVisit");
 let p=begin(50,{finish:"fair",tactics:true,seed:3});p=dart(p,"D25");assert.equal(p.teams.red.xp,0);assert.equal(p.provisionalWinner,"blue");
 p=dart(p,"MISS");assert.equal(p.currentVisit.darts.length,2);assert.equal(p.currentVisit.bonus,15);p=dart(p,"MISS");p=endVisit(p).state;assert.equal(p.winner,null);
 p=startVisit(p).state;assert.equal(p.currentVisit.target,25);assert.equal(p.currentVisit.team,"red");
 assert.ok(parseCannonClashSegment(chooseCannonClashBotTarget(5,p)));
});
test("tie-break context uses actual revealed opponent score without applying damage bonus",()=>{
 let s=begin(50,{finish:"fair",tactics:true,seed:3});
 for(let i=0;i<2;i++){if(i)s=startVisit(s).state;s=dart(dart(dart(s,"D25"),"MISS"),"MISS");s=endVisit(s).state;}
 assert.equal(s.tieBreak.round,1);
 s=startVisit(s).state;assert.equal(s.currentVisit.team,"red");assert.equal(s.currentVisit.target,null);
 s=dart(dart(dart(s,"S10"),"MISS"),"MISS");s=endVisit(s).state;
 s=last(startVisit(s).state);assert.equal(s.currentVisit.team,"blue");assert.equal(s.tieBreak.scores.red,10);
 const aim=chooseCannonClashBotTarget(5,s);assert.ok(parseCannonClashSegment(aim));
 const wins=target=>{let count=0;const random=rng(0x136b32a7);
  for(let n=0;n<2000;n++){const h=sampleBotDart({level:5,target,random}),result=endVisit(applyDart(s,h.score,h.segment).state).state;count+=result.winner==="blue"?1:result.tieBreak?.round===2?.5:0;}return count/2000;};
 assert.ok(wins(aim)>wins("T20")+.08,aim);
 assert.equal(s.teams.blue.xp,0);assert.equal(s.teams.red.xp,0);
});
