import test from "node:test";
import assert from "node:assert/strict";
import { chooseCannonClashBotTarget as r4, chooseCannonClashBotTargetR5 as r5 } from "../../src/features/cannon-clash/bot-tactics.js";
import { createInitialState,startVisit,applyDart,endVisit } from "../../src/domain/cannon-clash-rules.js";
import { parseCannonClashSegment } from "../../src/domain/cannon-clash-match.js";
const players=[{id:"a",name:"A"},{id:"b",name:"B"}],teams={blue:["a"],red:["b"]};
const context=level=>({roster:players.map(p=>({...p,kind:"bot",botLevel:level})),humanPpr:54});
function state(mode="classic",xp=60,seed=3,tactics=mode==="fair"){
 return startVisit(createInitialState({players,teams,config:{play:{finish:mode,starter:"blue",seed,maxXp:xp,tactics}}}).state).state;
}
test("R5 is evidence-gated: Level 2 Classic uses multiple-visit lookahead; all other levels keep R4",()=>{
 const s=state(),before=JSON.stringify(s);
 assert.equal(r4(2,s),"T20");assert.equal(r5(2,s,context(2)),"S25");
 assert.equal(r5(2,s),"T20","missing visible roster falls back instead of guessing strength");
 // Defensive gate even for a synthetic combination that current domain validation rejects.
 const hypothetical={...s,play:{...s.play,tactics:true},currentVisit:{...s.currentVisit,target:7,bonus:0}};
 assert.equal(r5(2,hypothetical,context(2)),r4(2,hypothetical));
 for(let level=1;level<=11;level++){
  const aim=r5(level,s,context(level));assert.ok(parseCannonClashSegment(aim));
  if(level!==2)assert.equal(aim,r4(level,s));
  const fair=state("fair",120);assert.equal(r5(level,fair,context(level)),r4(level,fair));
 }
 assert.equal(JSON.stringify(s),before);
});
test("R5 doesn't peek match seed and uses only actual remaining darts/team XP",()=>{
 let s=state();s=applyDart(s,0,"MISS").state;
 const changedSeed={...s,play:{...s.play,seed:0x9e3779b9}};
 assert.equal(r5(2,s,context(2)),r5(2,changedSeed,context(2)));
 const last=applyDart(s,0,"MISS").state;assert.ok(parseCannonClashSegment(r5(2,last,context(2))));
 const noVisibleRoster={roster:[{id:"a",kind:"bot",botLevel:2}],humanPpr:54};
 assert.equal(r5(2,last,noVisibleRoster),r4(2,last));
});
test("Fair equal-response provision and stechen still use the proven R4 chooser",()=>{
 let s=state("fair",50);
 for(let i=0;i<2;i++){
  if(i)s=startVisit(s).state;
  for(const [score,segment] of [[50,"D25"],[0,"MISS"],[0,"MISS"]])s=applyDart(s,score,segment).state;
  assert.equal(r5(2,s,context(2)),r4(2,s));s=endVisit(s).state;
 }
 assert.equal(s.tieBreak.round,1);s=startVisit(s).state;
 assert.equal(r5(2,s,context(2)),r4(2,s));
});
