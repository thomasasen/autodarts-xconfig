import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState, startVisit, applyDart, endVisit, replaceFairVisitDarts, resetGame } from "../../src/domain/cannon-clash-rules.js";
import { estimateCannonClashDuration, cannonClashTacticTarget, parseCannonClashSegment, cannonClashStarter } from "../../src/domain/cannon-clash-match.js";

function setup({starter="blue", seed=0, maxXp=60, tactics=false, size=2, finish="fair"}={}) {
  const players=Array.from({length:size},(_,i)=>({id:String(i),name:String(i)}));
  const teams={blue:players.filter((_,i)=>!(i%2)).map(p=>p.id),red:players.filter((_,i)=>i%2).map(p=>p.id)};
  return createInitialState({players,teams,config:{play:{starter,seed,maxXp,tactics,finish}}}).state;
}
function visit(s, darts) {
  s=startVisit(s).state;
  for(const entry of darts) {
    const [score,segment]=Array.isArray(entry)?entry:[entry,null];
    s=applyDart(s,score,segment).state;
  }
  return endVisit(s).state;
}
test("fair zero XP remains provisional after three throws and corrects before takeout",()=>{
  let s=startVisit(setup()).state;
  assert.equal(endVisit(s).state,s);
  for(const score of [60,0,0]) s=applyDart(s,score).state;
  assert.equal(s.phase,"visit"); assert.equal(s.teams.red.xp,0); assert.equal(s.winner,null);
  assert.equal(s.provisionalWinner,"blue");
  assert.equal(startVisit(s).state,s); assert.equal(applyDart(s,60).state,s);
  s=replaceFairVisitDarts(s,[{score:20},{score:0},{score:0}]).state;
  assert.equal(s.teams.red.xp,40); assert.equal(s.provisionalWinner,null);
  s=replaceFairVisitDarts(s,[{score:60},{score:0},{score:0}]).state;
  s=endVisit(s).state;
  assert.equal(s.winner,null);
  s=visit(s,[10,20,20]); assert.equal(s.winner,"blue"); assert.equal(s.phase,"finished");
});
test("two teams get equal opportunities; ties compare fresh visits, then alternate and draw",()=>{
  for(const starter of ["blue","red"]) {
    let s=visit(setup({starter}),[60,0,0]);
    s=visit(s,[60,0,0]); assert.equal(s.tieBreak.round,1); assert.equal(s.winner,null);
    assert.notEqual(s.tieBreak.starter,starter);
    const tieStarter=s.tieBreak.starter;
    s=visit(s,[20,20,20]);s=visit(s,[20,20,20]);assert.equal(s.tieBreak.round,2);assert.notEqual(s.tieBreak.starter,tieStarter);
    s=visit(s,[60,0,0]);s=visit(s,[20,20,19]);assert.equal(s.winner,starter);
    assert.notEqual(resetGame(s).state.activeTeam,starter);
    s=setup({starter});s=visit(s,[60,0,0]);s=visit(s,[60,0,0]);
    for(let i=0;i<6;i++) s=visit(s,[0,0,0]);assert.equal(s.draw,true);assert.equal(s.phase,"finished");
  }
});
test("tactical exact segment identity replaces equal score but distinct fields and caps bonus",()=>{
  let s=startVisit(setup({tactics:true,seed:1,maxXp:200})).state;
  assert.equal(s.currentVisit.target,7);
  assert.throws(()=>applyDart(s,14,null),/exact segment/);
  assert.throws(()=>applyDart(s,14,"S7"),/Inconsistent/);
  for(const segment of ["D7","S7","T7"]) s=applyDart(s,parseCannonClashSegment(segment).score,segment).state;
  assert.equal(s.currentVisit.bonus,30);assert.equal(s.currentVisit.damageTotal,72);
  s=replaceFairVisitDarts(s,[{score:14,segment:"S14"},{score:7,segment:"S7"},{score:21,segment:"T7"}]).state;
  assert.equal(s.currentVisit.bonus,30);
  s=replaceFairVisitDarts(s,[{score:14,segment:"S14"},{score:0,segment:"MISS"},{score:21,segment:"T7"}]).state;
  assert.equal(s.currentVisit.bonus,15); assert.equal(s.teams.red.xp,150);
  s=endVisit(s).state;s=startVisit(s).state;assert.equal(s.currentVisit.target,7);
  s=applyDart(s,0,"MISS").state;s=endVisit(s).state;s=startVisit(s).state;assert.equal(s.currentVisit.target,16);
  assert.equal(cannonClashTacticTarget({seed:3,tactics:true},1),25);
  assert.equal(parseCannonClashSegment("D25").score,50);
});
test("seeded side choice varies and duration presets do not grow with team size",()=>{
  const side=new Set(Array.from({length:100},(_,seed)=>cannonClashStarter({seed})));assert.equal(side.size,2);
  for(const size of [2,3,4,8]) {
    const base=setup({size}); const players=base.players;
    const teams={blue:base.teams.blue.playerIds,red:base.teams.red.playerIds};
    for(const [preset,lo,hi] of [["short",10,15],["normal",20,30],["long",40,50]]) for(const humanPpr of [20,54,90]) {
      const a=estimateCannonClashDuration({players,teams,preset,humanPpr});assert.ok(a.minutes>=lo&&a.minutes<=hi);
      if(size!==2){const b=estimateCannonClashDuration({players:players.slice(0,2),teams:{blue:["0"],red:["1"]},preset,humanPpr});assert.equal(a.maxXp,b.maxXp);}
    }
    const expert=estimateCannonClashDuration({players,teams,preset:"expert",xpPerPlayer:501});assert.equal(expert.maxXp,size*501);
  }
});
test("paired scoring traces have invariant outcomes under start-team swap",()=>{
  for(let seed=0;seed<64;seed++) for(const size of [2,3,8]) {
    function run(starter){let s=setup({seed,size,starter,maxXp:300});const count={blue:0,red:0};while(s.phase!=="finished"){
      assert.ok(s.visitSequence<100);const team=s.activeTeam;const n=count[team]++;
      const darts=Array.from({length:3},(_,i)=>(seed*13+n*11+i*7+(team==="red"?9:0))%21);
      s=visit(s,darts);
    }assert.equal(count.blue,count.red);return s.winner??"draw";}
    assert.equal(run("blue"),run("red"));
  }
});

test("explicit Classic preserves Blue start, historical immediate KO and Blue restart",()=>{
  let s=setup({finish:"classic",starter:"red"});assert.equal(s.activeTeam,"blue");
  s=startVisit(s).state;s=applyDart(s,60).state;assert.equal(s.winner,"blue");assert.equal(s.phase,"finished");
  assert.equal(resetGame(s).state.activeTeam,"blue");
});

test("optional observed human pace calibrates target XP without mutating expert XP or default",()=>{
  const players=[{id:"a",kind:"human"},{id:"b",kind:"human"}];
  const teams={blue:["a"],red:["b"]};
  const baseline=estimateCannonClashDuration({players,teams});
  assert.deepEqual(baseline,estimateCannonClashDuration({players,teams,humanSeconds:35}));
  const fast=estimateCannonClashDuration({players,teams,humanSeconds:20});
  const slow=estimateCannonClashDuration({players,teams,humanSeconds:65});
  assert.ok(fast.maxXp>baseline.maxXp&&baseline.maxXp>slow.maxXp);
  assert.equal(fast.cycleSeconds,40);assert.equal(slow.cycleSeconds,130);
  assert.ok(fast.minutes>=20&&fast.minutes<=30&&slow.minutes>=20&&slow.minutes<=30);
  assert.equal(estimateCannonClashDuration({players,teams,preset:"expert",humanSeconds:65}).maxXp,360);
  for(const humanSeconds of [0,9,121,35.5,NaN]) assert.throws(()=>estimateCannonClashDuration({players,teams,humanSeconds}),RangeError);
});