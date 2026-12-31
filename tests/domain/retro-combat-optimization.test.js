import test from "node:test";
import assert from "node:assert/strict";
import {createRetroCombatState,reduceRetroCombat,getRetroCombatScoringHealth,getRetroCombatPaceBonus,RETRO_COMBAT_FIGHTERS} from "../../src/domain/retro-combat-rules.js";
import {RETRO_COMBAT_TRAITS,redistributeRetroCombatTrait} from "../../src/domain/retro-combat-traits.js";

const players=[{id:"a",name:"A",kind:"human",fighter:"tidal"},{id:"b",name:"B",kind:"human",fighter:"inferno"}];
let serial=0;
function dispatch(s,type,extra={}){
  const p=s.players[s.activePlayerIndex];
  return reduceRetroCombat(s,{type,id:String(++serial),generation:s.generation,visitId:s.visit?.id,playerId:p.id,source:p.kind,dartIndex:s.visit?.darts.length,...extra});
}
const go=(s,t,e)=>dispatch(s,t,e).state;
const dart=(s,segment)=>go(s,"dart",{segment});
const takeout=(s)=>go(s,"takeout",{empty:true,confirmed:true});
function visit(s,segments){for(const seg of segments)s=dart(s,seg);return s;}
function start(options={}){
  const s=go(createRetroCombatState({players,seed:12,...options}),"begin",{empty:true});
  assert.equal(s.activePlayerIndex,0);
  return s;
}
function fixture(s,health,targets={attack:[1,2,3],recovery:[4,5,6]}){
  const exchange=s.exchange?{...s.exchange,startHealth:[...health],targets}:null;
  return {...s,health,exchange,visit:{...s.visit,targets,before:{health:[...health],wins:[...s.wins],exchange}}};
}

test("fair opening: provisional zero, exactly three accepted darts, equal targets, no premature victory",()=>{
  let s=fixture(start({roundMode:"exchange"}),[30,7]);
  const first=dispatch(s,"dart",{segment:"S1"});s=first.state;
  assert.equal(s.health[1],0);
  assert.equal(s.status,"active-visit");
  assert.equal(s.roundWinner,null);assert.deepEqual(s.wins,[0,0]);assert.equal(s.finisherPending,false);
  assert.ok(!first.events.some(e=>e.type==="round-ko"));
  s=visit(s,["S2","S3"]);
  assert.equal(s.status,"waiting-takeout");assert.equal(s.visit.darts.length,3);
  assert.equal(s.exchange.damage[0],49);
  assert.equal(dispatch(s,"dart",{segment:"T1"}).state,s);
  const oldTargets=s.visit.targets; const before=s.exchange.startHealth;
  s=takeout(s);
  assert.equal(s.activePlayerIndex,1);assert.equal(s.exchange.phase,"reply");
  assert.deepEqual(s.visit.targets,oldTargets);assert.deepEqual(s.exchange.startHealth,before);
  assert.deepEqual(getRetroCombatScoringHealth(s),[30,7]);
  assert.equal(s.health[1],0);assert.equal(s.roundWinner,null);
  s=visit(s,["MISS","MISS","MISS"]);
  assert.equal(s.roundWinner,0);assert.equal(s.matchWinner,0);
  assert.equal(s.finisherPending,false);
  assert.equal(takeout(s).status,"series-over");
});

test("fair response may win definitively with actual rest darts; no extra scoring after K.O.",()=>{
  let s=fixture(start({roundMode:"exchange"}),[7,100]);
  s=takeout(visit(s,["MISS","MISS","MISS"]));
  assert.equal(s.exchange.phase,"reply");
  const reply=dispatch(s,"dart",{segment:"S1"});s=reply.state;
  assert.equal(s.roundWinner,1);assert.equal(s.matchWinner,1);
  assert.equal(s.status,"waiting-finisher");assert.equal(s.finisherPending,true);
  assert.equal(reply.events.filter(e=>e.type==="round-ko").length,1);
  const health=s.health;s=dart(s,"S"+s.finisherTarget);
  assert.deepEqual(s.health,health);assert.equal(s.visit.darts.at(-1).kind,"finisher");
  assert.equal(s.visit.darts.length,2);
  assert.equal(takeout(s).status,"series-over");
});

test("double K.O. keeps accepting response darts; exact tie gives 15 HP sudden death, no artificial win",()=>{
  let s=fixture(start({roundMode:"exchange"}),[7,7]);
  s=takeout(visit(s,["S1","MISS","MISS"]));
  s=dart(s,"S1");assert.deepEqual(s.health,[0,0]);assert.equal(s.status,"active-visit");assert.equal(s.roundWinner,null);
  s=dart(s,"MISS");const last=dispatch(s,"dart",{segment:"MISS"});s=last.state;
  assert.ok(last.events.some(e=>e.type==="round-draw"));assert.equal(s.exchange.draw,true);
  assert.equal(s.roundWinner,null);assert.deepEqual(s.wins,[0,0]);assert.equal(s.finisherPending,false);
  const clear=dispatch(s,"takeout",{empty:true,confirmed:true});s=clear.state;assert.ok(clear.events.some(e=>e.type==="round-start"&&e.suddenDeath));assert.deepEqual(s.health,[15,15]);assert.equal(s.round,1);
  assert.equal(s.exchange.suddenDeath,true);assert.equal(s.exchange.phase,"opening");
  assert.equal(s.activePlayerIndex,1);assert.deepEqual(s.wins,[0,0]);
});

test("double K.O. unequal raw remainder and confirmed early reply settle once",()=>{
  let s=fixture(start({roundMode:"exchange"}),[15,7]);
  s=takeout(visit(s,["T1","MISS","MISS"]));
  s=visit(s,["D1","MISS","MISS"]);assert.equal(s.roundWinner,0);
  assert.deepEqual(s.wins,[1,0]);
  assert.equal(takeout(s).status,"series-over");
  s=fixture(start({roundMode:"exchange"}),[40,7]);
  s=takeout(dart(s,"S1"));s=dart(s,"MISS");
  const r=dispatch(s,"takeout",{empty:true,confirmed:true});
  assert.equal(r.state.status,"series-over");assert.equal(r.state.matchWinner,0);
  assert.equal(r.events.filter(e=>e.type==="round-ko").length,1);
  assert.deepEqual(r.events.find(e=>e.type==="round-ko").roundResult.wins,[1,0]);
});

test("response healing uses same starting capacity as opener, even if projected HP differs",()=>{
  let s=fixture(start({roundMode:"exchange"}),[50,100]);
  s=takeout(visit(s,["D1","MISS","MISS"]));
  assert.equal(s.health[1],88);assert.equal(getRetroCombatScoringHealth(s)[1],100);
  const noHeal=dispatch(s,"dart",{segment:"T4"});
  assert.equal(noHeal.events[0].fullRecovery,true);assert.equal(noHeal.events[0].rawHealing,0);
  assert.equal(noHeal.state.health[1],88);
  s=fixture(start({roundMode:"exchange"}),[50,25]);
  s=takeout(visit(s,["T1","MISS","MISS"]));
  const heal=dispatch(s,"dart",{segment:"S4"});
  assert.equal(heal.events[0].rawHealing,4);
  assert.equal(heal.state.health[1],9);
});

test("fair opening correction reconstructs exchange and provisional KO; response correction recomputes winner",()=>{
  let s=fixture(start({roundMode:"exchange",balanceMode:"tactical"}),[7,7]);
  s=visit(s,["S1","MISS","MISS"]);
  const r=dispatch(s,"correct-physical-visit",{segments:["MISS","MISS","MISS"],confirmed:true});s=r.state;
  assert.equal(s.exchange.damage[0],0);assert.deepEqual(s.health,[7,7]);assert.equal(s.roundWinner,null);
  assert.deepEqual(r.events,[{type:"visit-rebuilt",visitId:s.visit.id}]);
  s=takeout(s);s=dart(s,"S1");assert.equal(s.roundWinner,1);
  s=go(s,"correct-physical-visit",{segments:["MISS"],confirmed:true});
  assert.equal(s.roundWinner,null);assert.deepEqual(s.wins,[0,0]);assert.deepEqual(s.health,[7,7]);assert.equal(s.exchange.damage[1],0);
  assert.equal(s.status,"active-visit");assert.equal(s.finisherPending,false);
});

test("tactical repeat preserves ring and distinct chain / difficulty / +12 bonus",()=>{
  const expected={easy:[7,12,32],medium:[7,12,24],hard:[7,7,19]};
  for(const difficulty of ["easy","medium","hard"]){
    const create=()=>fixture(start({difficulty,balanceMode:"tactical"}),[100,100]);
    const repeated=visit(create(),["S1","S1","S1"]);assert.deepEqual(repeated.visit.darts.map(d=>d.damage),[7,7,7]);
    const distinct=visit(create(),["S1","S2","S3"]);assert.deepEqual(distinct.visit.darts.map(d=>d.damage),expected[difficulty]);
    assert.equal(distinct.visit.darts[2].perfectComboDamage,12);
    const triples=visit(create(),["T1","T1","T1"]);assert.deepEqual(triples.visit.darts.map(d=>d.damage),[20,20,20]);
    const healing=fixture(start({difficulty,balanceMode:"tactical"}),[28,100]);assert.equal(dart(healing,"S4").health[0],34);
    const capped=fixture(start({difficulty,balanceMode:"tactical"}),[99,100]);assert.equal(dart(capped,"T4").health[0],100);
  }
  assert.throws(()=>createRetroCombatState({players,seed:1,traits:true}));
  assert.throws(()=>createRetroCombatState({players,seed:1,roundMode:"unknown"}));
});

test("all eight refined optional traits conserve points, never trigger from miss/full HP attack",()=>{
  assert.equal(Object.keys(RETRO_COMBAT_TRAITS).length,8);
  const configurations=[
    ["tidal","attack","S",false,null],["quake","attack","T",false,null],["volt","attack","T",true,"attack"],
    ["tempest","attack","S",false,"blocked"],["monolith","attack","S",false,null],
    ["inferno","recovery","S",false,null],["thorn","recovery","S",true,null],["wraith","recovery","S",false,"attack"],
  ];
  for(const [fighter,kind,ring,perfect,previous] of configurations){
    const roster=[{...players[0],fighter},players[1]];
    let s=fixture(start({players:roster,roundMode:"exchange",traits:true}),[25,100]);
    if(previous)s={...s,visit:{...s.visit,darts:[{kind:previous,number:1}]}};
    const input={kind,parsed:{ring,number:2},scoringHp:25,perfectCombo:kind==="attack"&&perfect,perfectRecovery:kind==="recovery"&&perfect,damage:kind==="attack"?7:0,healing:kind==="recovery"?4:0};
    const converted=redistributeRetroCombatTrait(s,input);
    assert.ok(converted.trait,fighter);
    assert.equal(converted.damage+converted.healing,input.damage+input.healing);
    assert.equal(converted.trait.shift,2);
    const repeat={...s,visit:{...s.visit,darts:[...s.visit.darts,{trait:converted.trait}]}};
    assert.equal(redistributeRetroCombatTrait(repeat,input).trait,null);
    assert.equal(redistributeRetroCombatTrait(s,{...input,kind:"blocked"}).trait,null);
    assert.equal(redistributeRetroCombatTrait({...s,traits:false},input).trait,null);
    if(kind==="attack")assert.equal(redistributeRetroCombatTrait(s,{...input,scoringHp:100}).trait,null);
  }
  assert.deepEqual(new Set(configurations.map(x=>x[0])),new Set(RETRO_COMBAT_FIGHTERS));
  let s=fixture(start({roundMode:"exchange",traits:true}),[25,100]);s=dart(s,"S1");
  assert.equal(s.visit.darts[0].rawDamage,5);assert.equal(s.visit.darts[0].rawHealing,2);
  assert.deepEqual(s.health,[27,95]);s=dart(s,"S2");assert.equal(s.visit.darts[1].trait,undefined);
});

test("fair and tactical rule settings survive series reset; default remains classic",()=>{
  const classic=start();assert.equal(classic.roundMode,"classic");assert.equal(classic.balanceMode,"classic");assert.equal(classic.traits,false);
  const s=start({roundMode:"exchange",balanceMode:"tactical",traits:true});
  const r=go(s,"reset",{confirmed:true});
  assert.equal(r.roundMode,"exchange");assert.equal(r.balanceMode,"tactical");assert.equal(r.traits,true);
  assert.equal(r.status,"waiting-board-empty");
});

test("after a fair pair the responder opens the next pair, only after confirmed takeout",()=>{
  let s=start({roundMode:"exchange"});
  s=takeout(visit(s,["MISS","MISS","MISS"]));assert.equal(s.activePlayerIndex,1);
  s=visit(s,["MISS","MISS","MISS"]);assert.equal(s.status,"waiting-takeout");
  assert.equal(dispatch(s,"takeout",{empty:false}).state,s);
  s=takeout(s);assert.equal(s.activePlayerIndex,1);assert.equal(s.exchange.phase,"opening");
  s=takeout(visit(s,["MISS","MISS","MISS"]));assert.equal(s.activePlayerIndex,0);
  s=takeout(visit(s,["MISS","MISS","MISS"]));assert.equal(s.activePlayerIndex,0);assert.equal(s.exchange.phase,"opening");
});

test("R3 same physical ring profiles: distinct targets earn at least 12 over repeats, all HP bands cap and undo",()=>{
 for(const difficulty of ["easy","medium","hard"]) for(const ring of ["S","D","T"]){
  const settings={difficulty,balanceMode:"tactical",roundMode:"exchange"};
  const init=()=>fixture(start(settings),[100,100]);
  const repeat=visit(init(),Array(3).fill(ring+"1"));
  const distinct=visit(init(),[ring+"1",ring+"2",ring+"3"]);
  assert.ok(distinct.exchange.damage[0]>=repeat.exchange.damage[0]+12);
  assert.equal(distinct.visit.darts.filter(d=>d.perfectCombo).length,1);
  const undo=go(distinct,"correct-physical-visit",{confirmed:true,segments:[ring+"1",ring+"2","MISS"]});
  assert.equal(undo.visit.darts.some(d=>d.perfectCombo),false);
  for(const hp of [1,15,28,30,31,60,99,100]){
   const classic=fixture(start({difficulty}),[hp,100]);
   const tactic=fixture(start({difficulty,balanceMode:"tactical"}),[hp,100]);
   const a=dart(classic,ring+"4"),b=dart(tactic,ring+"4");
   assert.equal(b.health[0],Math.min(100,a.health[0]+(hp<=30?2:0)));
   assert.ok(b.health[0]>=hp&&b.health[0]<=100);
  }
 }
});

test("trait fallback on third effective dart conserves points, skips full health and reserves Perfect Heal bonus",()=>{
 let s=fixture(start({roundMode:"exchange",traits:true,players:[{...players[0],fighter:"quake"},players[1]]}),[40,100]);
 s=visit(s,["MISS","MISS"]);s=dart(s,"S1");
 const d=s.visit.darts[2];assert.equal(d.rawDamage,5);assert.equal(d.rawHealing,2);assert.equal(d.trait.primary,false);
 assert.equal(d.rawDamage+d.rawHealing,7);assert.equal(s.visit.darts.filter(d=>d.trait).length,1);
 let full=fixture(start({roundMode:"exchange",traits:true}),[100,100]);
 full=visit(full,["MISS","MISS","T1"]);assert.equal(full.visit.darts[2].trait,undefined);
 let heal=fixture(start({roundMode:"exchange",traits:true,players:[{...players[0],fighter:"thorn"},players[1]]}),[60,100]);
 heal=visit(heal,["S4","S5","S6"]);
 const last=heal.visit.darts[2];assert.equal(last.rawDamage,2);assert.equal(last.perfectRecovery,true);
 assert.equal(last.perfectRecoveryHealing,10);assert.ok(heal.health[0]<=100);
});

test("Fair-Hard optional pressure increases only on accepted equal pairs, survives correction, caps and resets",()=>{
 const settings={difficulty:"hard",roundMode:"exchange",paceMode:"accelerated"};
 let s=start(settings);
 assert.equal(s.exchange.pairIndex,1);assert.equal(getRetroCombatPaceBonus(s),0);
 for(let i=0;i<6;i++){
  s=takeout(visit(s,["MISS","MISS","MISS"]));assert.equal(s.exchange.pairIndex,i+1);
  s=takeout(visit(s,["MISS","MISS","MISS"]));assert.equal(s.exchange.pairIndex,i+2);
 }
 assert.equal(s.exchange.pairIndex,7);assert.equal(getRetroCombatPaceBonus(s),7);assert.deepEqual(s.health,[100,100]);
 s=fixture(s,[100,100]);s=dart(s,"S1");assert.equal(s.visit.darts[0].rawDamage,14);assert.equal(s.visit.darts[0].paceBonus,7);
 const corrected=go(s,"correct-physical-visit",{confirmed:true,segments:["MISS"]});
 assert.deepEqual(corrected.health,[100,100]);assert.equal(getRetroCombatPaceBonus(corrected),7);
 assert.equal(corrected.visit.darts[0].paceBonus,undefined);
 s=takeout(visit(corrected,["MISS","MISS"]));assert.equal(s.exchange.pairIndex,7);assert.equal(getRetroCombatPaceBonus(s),7);
 for(const [pair, bonus] of [[6,0],[7,7],[10,7],[11,14],[15,21],[19,28],[99,28]]){
  assert.equal(getRetroCombatPaceBonus({...s,exchange:{...s.exchange,pairIndex:pair}}),bonus);
 }
 assert.equal(getRetroCombatPaceBonus({...s,paceMode:"standard"}),0);
 assert.equal(getRetroCombatPaceBonus({...s,difficulty:"easy"}),0);
 const reset=go(s,"reset",{confirmed:true});assert.equal(reset.paceMode,"accelerated");
 assert.equal(go(reset,"begin",{empty:true}).exchange.pairIndex,1);
 assert.throws(()=>createRetroCombatState({players,seed:1,paceMode:"accelerated",difficulty:"hard"}));
 assert.throws(()=>createRetroCombatState({players,seed:1,paceMode:"accelerated",roundMode:"exchange",difficulty:"easy"}));
});
