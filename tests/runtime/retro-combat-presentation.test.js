import test from "node:test";
import assert from "node:assert/strict";
import { createRetroCombatState, reduceRetroCombat } from "../../src/domain/retro-combat-rules.js";
import { retroDartFeedback, retroVictoryFeedback } from "../../src/features/retro-combat/feedback.js";
import { retroCombatPresentation } from "../../src/features/retro-combat/index.js";

const players = [
  { id: "a", name: "Alice", fighter: "inferno", kind: "human" },
  { id: "b", name: "Ben", fighter: "tempest", kind: "human" },
];
let serial = 0;
function event(state, type, extra = {}) {
  const p = state.players[state.activePlayerIndex];
  return { type, id: String(++serial), generation: state.generation, visitId: state.visit?.id,
    playerId: p.id, source: p.kind, dartIndex: state.visit?.darts.length, ...extra };
}
function go(state, type, extra) { return reduceRetroCombat(state, event(state, type, extra)).state; }
function ready(roster = players) {
  return go(createRetroCombatState({ players: roster, seed: 12 }), "begin", { empty: true });
}

test("physical mode has no simulated inputs, even when confirmed playing", () => {
  const s = ready();
  let view = retroCombatPresentation(s, { boardMode: true, boardStatus: "playing", boardOwner: "human" });
  assert.equal(view.canDart, false);
  assert.equal(view.canTakeout, false);
  assert.equal(view.player.name, "Alice");
  assert.deepEqual(view.targets, s.visit.targets);
  assert.equal(view.atFull, true);
  view = retroCombatPresentation(s, { boardMode: true, boardStatus: "paused", boardOwner: "human", boardNotice: "Verbindung fehlt." });
  assert.equal(view.prompt, "BOARD PAUSIERT");
  assert.equal(view.detail, "Verbindung fehlt.");
  view = retroCombatPresentation(s, { boardMode: true, boardStatus: "playing", boardOwner: "handoff" });
  assert.equal(view.prompt, "WARTE AUF LEERES BOARD");
  assert.equal(view.canDart, false);
});

test("view exposes exact segments, actual HP, and persistent human takeout", () => {
  let s = ready();
  assert.equal(retroCombatPresentation(s).canTakeout, false);
  s = go(s, "dart", { segment: "D" + s.visit.targets.attack[0] });
  const first = retroCombatPresentation(s);
  assert.equal(first.darts[0].segment, s.visit.darts[0].segment);
  assert.equal(first.health[1], 88);
  assert.equal(first.canTakeout, true);
  s = go(s, "dart", { segment: "MISS" });
  s = go(s, "dart", { segment: "MISS" });
  const live = retroCombatPresentation(s, { boardMode: true, boardStatus: "playing", boardOwner: "human" });
  assert.equal(live.prompt, "DARTS ENTNEHMEN");
  assert.equal(live.canTakeout, false);
  assert.equal(retroCombatPresentation(s).canTakeout, true);
});

test("simulation shortcuts cover the visible attack and healing numbers and refresh on takeout", () => {
  let s = ready();
  function assertShortcuts(state) {
    const view = retroCombatPresentation(state);
    const numbers = [...new Set([...view.targets.attack, ...view.targets.recovery])];
    assert.deepEqual(view.quickSegments, [
      ...numbers.flatMap(number => ["S", "D", "T"].map(ring => ring + number)), "S25", "D25", "MISS",
    ]);
    assert.equal(new Set(view.quickSegments).size, view.quickSegments.length);
    assert.deepEqual(retroCombatPresentation(state, { boardMode: true }).quickSegments, []);
    return view.quickSegments;
  }
  const first = assertShortcuts(s);
  for (let i = 0; i < 3; i++) s = go(s, "dart", { segment: "MISS" });
  assert.equal(retroCombatPresentation(s).canDart, false);
  s = go(s, "takeout", { empty: true });
  assert.equal(retroCombatPresentation(s).canDart, true);
  assert.notDeepEqual(assertShortcuts(s), first);
});
test("optional finisher instruction and terminal result cannot masquerade as another scoring turn", () => {
  let s = ready();
  s = { ...s, health: [100, 7] };
  s = go(s, "dart", { segment: "S" + s.visit.targets.attack[0] });
  let view = retroCombatPresentation(s);
  assert.equal(view.prompt, "FINISH HER");
  assert.deepEqual(view.health, [100, 0]);
  assert.equal(view.canDart, true);
  assert.match(view.detail,new RegExp(String(s.finisherTarget)));
  assert.deepEqual(view.quickSegments, ["S", "D", "T"].map(ring => ring + s.finisherTarget).concat("MISS"));
  s = go(s, "dart", { segment: "T"+s.finisherTarget });
  view = retroCombatPresentation(s);
  assert.equal(view.darts.at(-1).kind, "finisher");
  assert.equal(view.prompt, "DARTS ENTNEHMEN");
  assert.equal(view.canDart, false);
  assert.equal(view.ended, false);
  s = go(s, "takeout", { empty: true });
  view = retroCombatPresentation(s);
  assert.equal(view.prompt, "MATCHSIEGER");
  assert.equal(view.detail, "Alice");
  assert.equal(view.ended, true);
  assert.deepEqual(view.outcome,{winner:"Alice",wins:[1,0]});
  assert.equal(view.canDart, false);
});

test("bot turn and bot takeout never expose simulated human entry", () => {
  let s = ready([{ ...players[0], kind: "bot", botLevel: 4 }, players[1]]);
  assert.equal(retroCombatPresentation(s).canDart, false);
  for (let i = 0; i < 3; i++) s = go(s, "dart", { segment: "MISS" });
  const view = retroCombatPresentation(s);
  assert.equal(view.prompt, "BOT-AUFNAHME BEENDET");
  assert.equal(view.canTakeout, false);
});

test("accepted dart causes, not ring or move guesses, distinguish combo, recovery and bull",()=>{
 const base={segment:"S9",ring:"S",kind:"attack",damage:7,healing:0,actionCause:"ring",streakCount:1};
 const double=retroDartFeedback({...base,segment:"D9",ring:"D",damage:12},"DISTANZANGRIFF");assert.equal(double.title,"DISTANZANGRIFF");assert.match(double.before,/D9.*Double/);assert.doesNotMatch(double.before,/12 HP/);assert.match(double.after,/12 HP Gegner/);
 const combo=retroDartFeedback({...base,damage:12,actionCause:"combo",streakCount:2},"DISTANZANGRIFF");assert.equal(combo.title,"2ER-KOMBO");assert.match(combo.after,/12 HP Gegner/);
 const triple=retroDartFeedback({...base,ring:"T",segment:"T9",streakCount:3,damage:20},"PHÖNIX");assert.equal(triple.title,"PHÖNIX");assert.match(triple.before,/Triple/);
 assert.equal(retroDartFeedback({...base,kind:"recovery",segment:"T11",ring:"T",damage:0,healing:11}).title,"HEILUNG");
 assert.equal(retroDartFeedback({...base,kind:"recovery",fullRecovery:true,damage:0}).title,"VOLLE HP");
 for (const [ring, damage] of [["S",1],["D",2],["T",3]]) {
  const chip=retroDartFeedback({...base,kind:"chip",ring,segment:ring+"9",damage});
  assert.equal(chip.title,"NEBENTREFFER");assert.match(chip.before,/Angriffsziel verfehlt/);assert.doesNotMatch(chip.before,/HP/);assert.match(chip.after,new RegExp(`\u2212${damage} HP Gegner`));
 }
 assert.equal(retroDartFeedback({...base,segment:"MISS",kind:"neutral",damage:0}).title,"VORBEI");
 const bull=retroDartFeedback({...base,segment:"D25",kind:"bull",bonus:"bullseye",damage:8,healing:4});assert.equal(bull.title,"BULLSEYE");assert.match(bull.after,/8 HP Gegner.*4 HP selbst/);
});
test("round victory and actual match victory are separate visual results",()=>{
 let s=go(createRetroCombatState({players,seed:12,bestOf:3}),"begin",{empty:true});s={...s,health:[100,7]};s=go(s,"dart",{segment:"S"+s.visit.targets.attack[0]});assert.equal(s.matchWinner,null);assert.equal(retroVictoryFeedback(s,0).title,"RUNDENSIEG");
 s=go(s,"dart",{segment:"MISS"});s=go(s,"takeout",{empty:true,confirmed:true});assert.equal(s.round,2);assert.equal(s.wins[0],1);s={...s,activePlayerIndex:0,health:[100,7]};
 // Pure display never calls a single round a match, and uses the reducer's actual result.
 assert.equal(retroVictoryFeedback({...s,matchWinner:0},0).title,"MATCHSIEGER");
});

test("perfect combo feedback reports the accepted total and exact capped bonus without guessing",()=>{
 const event={type:"dart",kind:"attack",segment:"S18",ring:"S",damage:30,baseDamage:20,perfectCombo:true,perfectComboDamage:10,streakCount:3,actionCause:"combo"};
 const full=retroDartFeedback(event,"PHÖNIX");assert.equal(full.title,"PERFECT COMBO");assert.match(full.before,/PHÖNIX/);assert.doesNotMatch(full.before,/HP/);assert.match(full.after,/30 HP Gegner.*Bonus: 10 HP/);
 const capped=retroDartFeedback({...event,damage:23,perfectComboDamage:3},"PHÖNIX");assert.match(capped.after,/23 HP Gegner.*Bonus: 3 HP/);
 const lethal=retroDartFeedback({...event,damage:8,baseDamage:8,perfectComboDamage:0},"PHÖNIX");assert.equal(lethal.title,"PERFECT COMBO");assert.match(lethal.after,/8 HP Gegner.*Bonus: 0 HP/);
});
test("Perfect Heal states actual bonus and zero gain at full health; block and finisher miss never claim damage",()=>{
 const recovery={kind:"recovery",segment:"T19",ring:"T",healing:21,perfectRecovery:true,perfectRecoveryHealing:10};const full=retroDartFeedback(recovery,"FROSTBRECHER");assert.equal(full.title,"PERFECT HEAL");assert.match(full.after,/21 HP selbst.*Bonus: 10 HP/);
 const capped=retroDartFeedback({...recovery,healing:0,fullRecovery:true,perfectRecoveryHealing:0});assert.equal(capped.title,"PERFECT HEAL");assert.match(capped.after,/0 HP selbst.*Bonus: 0 HP/);
 for(const segment of ["MISS","T20","D25"]){const blocked=retroDartFeedback({kind:"blocked",segment,damage:0,healing:0});assert.equal(blocked.title,"BLOCKIERT");assert.doesNotMatch(blocked.after,/HP Gegner|HP selbst/);}
 const failed=retroDartFeedback({kind:"finisher-miss",segment:"MISS"});assert.equal(failed.title,"FINISHER VERFEHLT");assert.doesNotMatch(failed.after,/HP Gegner/);
});


test("duration advice marks long fair or hard series without changing rules",async()=>{
 const {retroCombatDurationAdvice}=await import("../../src/features/retro-combat/index.js");
 const beginner={kind:"bot",botLevel:1};
 assert.equal(retroCombatDurationAdvice({difficulty:"hard",bestOf:9,roundMode:"exchange",players:[beginner]}).warning,true);
 assert.match(retroCombatDurationAdvice({difficulty:"hard",bestOf:9,roundMode:"exchange"}).text,/Best of 3/);
 assert.equal(retroCombatDurationAdvice({difficulty:"easy",bestOf:1,roundMode:"exchange",players:[beginner]}).warning,false);
 assert.equal(retroCombatDurationAdvice({difficulty:"easy",bestOf:5,roundMode:"exchange"}).warning,true);
 for(const roundMode of ["classic","exchange"])for(const bestOf of [1,3,9]){const warning=retroCombatDurationAdvice({difficulty:"hard",bestOf,roundMode,players:[beginner]});assert.equal(warning.warning,true);assert.match(warning.text,/Bot-Stufe 1–3.*Einzelrunde.*viele Aufnahmen.*Leicht.*höhere Bot-Stufe/);assert.match(warning.text,/Kein Zeitlimit/);assert.doesNotMatch(warning.text,/\d+ Min/);}
 assert.match(retroCombatDurationAdvice({difficulty:"hard",bestOf:1,roundMode:"exchange",players:[beginner],paceMode:"accelerated"}).text,/Auch mit Kampfdruck/);
 assert.equal(retroCombatDurationAdvice({difficulty:"hard",bestOf:1,roundMode:"exchange",players:[{...beginner,botLevel:4}]}).warning,false);
 assert.match(retroCombatDurationAdvice({difficulty:"hard",bestOf:1,roundMode:"exchange",players:[beginner],tournament:true}).text,/Leicht.*nächsten Arcade-Abend/);
});


test("queued feedback identifies the actual throwing player and fairly capped recovery explains the basis",async()=>{
 const {retroDartFeedback}=await import("../../src/features/retro-combat/feedback.js");
 const result=retroDartFeedback({kind:"recovery",segment:"T4",fullRecovery:true,provisional:true},"HEILUNG",false,"Voriger Spieler");
 assert.match(result.after,/Voriger Spieler/);
 assert.match(result.after,/100 HP/);
});

test("optional Fair Hard pressure is explicitly announced before the next physical dart",async()=>{
 const {retroCombatPresentation}=await import("../../src/features/retro-combat/index.js");
 const {createRetroCombatState,reduceRetroCombat}=await import("../../src/domain/retro-combat-rules.js");
 const p=[{id:"a",name:"A",kind:"human",fighter:"tidal"},{id:"b",name:"B",kind:"human",fighter:"inferno"}];
 let s=createRetroCombatState({players:p,difficulty:"hard",roundMode:"exchange",paceMode:"accelerated",seed:1});
 s=reduceRetroCombat(s,{type:"begin",id:"start",generation:s.generation,empty:true}).state;
 assert.match(retroCombatPresentation(s).actionDetail,/Kampfdruck ab Paar 7/);
 s={...s,exchange:{...s.exchange,pairIndex:7}};
 assert.match(retroCombatPresentation(s).actionDetail,/KAMPFDRUCK \+7 HP je Angriff/);
 assert.equal(retroCombatPresentation(s).paceBonus,7);
 assert.doesNotMatch(retroCombatPresentation({...s,paceMode:"standard"}).actionDetail,/KAMPFDRUCK/i);
});
