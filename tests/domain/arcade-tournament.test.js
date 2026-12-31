import test from "node:test";
import assert from "node:assert/strict";
import {createArcadeTournament,startArcadeTournamentStage,cancelArcadeTournamentStage,finishArcadeTournamentStage,tournamentPlacementUnits,arcadeTournamentStandings,tournamentGameCompatible,rankingByWinners,rankingByPlaces} from "../../src/domain/arcade-tournament.js";
const players=[{id:"a",name:"Gleicher Name",kind:"human"},{id:"b",name:"Gleicher Name",kind:"human"},{id:"__proto__",name:"Sehr langer Spielername für den Arcade-Abend",kind:"bot",botLevel:3,speed:"fast"},{id:"d",name:"D",kind:"human"}];
const setup=()=>createArcadeTournament({players,games:["cannon-clash","vault-cracker","mini-golf"],mode:"demo"});
test("tournament compatibility prevents dropping any players or unequal teams",()=>{
 assert.equal(tournamentGameCompatible("retro-combat",2),true);assert.equal(tournamentGameCompatible("retro-combat",3),false);assert.equal(tournamentGameCompatible("cannon-clash",3),false);assert.equal(tournamentGameCompatible("mini-golf",8),true);
 assert.throws(()=>createArcadeTournament({players,games:["retro-combat","mini-golf"]}),/compatible/);
 assert.throws(()=>createArcadeTournament({players:players.slice(0,3),games:["cannon-clash","vault-cracker"]}),/compatible/);
 assert.throws(()=>createArcadeTournament({players,games:["mini-golf","mini-golf"]}),/distinct/);
 assert.throws(()=>createArcadeTournament({players:players.map(p=>({...p,kind:"bot",botLevel:3,speed:"fast"})),games:["mini-golf","vault-cracker"],mode:"board"}),/mode/);
});
test(" tied placements share occupied ranks, exact sum and no prototype pollution",()=>{
 const p=tournamentPlacementUnits(players,[["a","__proto__"],["b","d"]]);assert.deepEqual(p,{a:5,["__proto__"]:5,b:1,d:1});assert.equal(Object.values(p).reduce((a,b)=>a+b),12);assert.equal(Object.getPrototypeOf(p),Object.prototype);
 assert.deepEqual(tournamentPlacementUnits(players,[["a","b","__proto__","d"]]),{a:3,b:3,["__proto__"]:3,d:3});
 assert.throws(()=>tournamentPlacementUnits(players,[["a","a"],["b","d"]]),/partition/);
});
test("only current attempt scores exactly once; abort leaves zero completed results and stale callbacks rejected",()=>{
 let s=startArcadeTournamentStage(setup());assert.equal(s.status,"playing");assert.equal(startArcadeTournamentStage(s),s);
 const first=s.active.attempt;s=cancelArcadeTournamentStage(s,first);assert.equal(s.results.length,0);assert.equal(s.status,"between");
 s=startArcadeTournamentStage(s);const ranking=[["a","__proto__"],["b","d"]];assert.equal(finishArcadeTournamentStage(s,{key:"cannon-clash",attempt:first,ranking}),s);
 const token=s.active.attempt;s=finishArcadeTournamentStage(s,{key:"cannon-clash",attempt:token,ranking});assert.equal(s.results.length,1);assert.equal(finishArcadeTournamentStage(s,{key:"cannon-clash",attempt:token,ranking}),s);
 s=startArcadeTournamentStage(s);assert.throws(()=>finishArcadeTournamentStage(s,{key:"vault-cracker",attempt:s.active.attempt,ranking:[["a"]]}),/partition/);
 s=finishArcadeTournamentStage(s,{key:"vault-cracker",attempt:s.active.attempt,ranking:[["b","d"],["a","__proto__"]]});
 s=startArcadeTournamentStage(s);s=finishArcadeTournamentStage(s,{key:"mini-golf",attempt:s.active.attempt,ranking:[players.map(p=>p.id)]});assert.equal(s.status,"finished");assert.equal(arcadeTournamentStandings(s).every(row=>row.place===1&&row.units===9),true);
});
test("native ranking adapters require explicit winner/draw and complete ranked player partition",()=>{
 assert.throws(()=>rankingByWinners(players,[]),/confirmed/);assert.deepEqual(rankingByWinners(players,[],{draw:true}),[players.map(p=>p.id)]);
 assert.deepEqual(rankingByWinners(players,["b"]),[["b"],["a","__proto__","d"]]);assert.throws(()=>rankingByWinners(players,["unknown"]),/Unknown/);
 assert.deepEqual(rankingByPlaces(players,[{index:2,place:1},{index:0,place:1},{index:1,place:3},{index:3,place:4}]),[["__proto__","a"],["b"],["d"]]);
 assert.throws(()=>rankingByPlaces(players,[{index:0,place:1}]),/partition/);
});

test("four-stage evening advances in selected order, rejects stale completion and awards one shared overall winner",()=>{
 let state=createArcadeTournament({players:players.slice(0,2),games:["cannon-clash","vault-cracker","retro-combat","mini-golf"],mode:"demo"});
 const outcomes=[[['a'],['b']],[['a','b']],[['b'],['a']],[['a','b']]];
 let last=null;
 for(const [index,key] of state.games.entries()){
  state=startArcadeTournamentStage(state);assert.equal(state.active.key,key);assert.equal(state.results.length,index);
  if(last)assert.equal(finishArcadeTournamentStage(state,last),state);
  last={key,attempt:state.active.attempt,ranking:outcomes[index]};state=finishArcadeTournamentStage(state,last);assert.equal(state.results.length,index+1);assert.equal(state.status,index===3?"finished":"between");
  assert.equal(finishArcadeTournamentStage(state,last),state);
 }
 assert.equal(startArcadeTournamentStage(state),state);assert.deepEqual(arcadeTournamentStandings(state).map(row=>[row.id,row.place,row.units]),[['a',1,4],['b',1,4]]);
});
