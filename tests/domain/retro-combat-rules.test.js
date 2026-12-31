import {createHash} from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { SEGMENT_ORDER } from "../../src/shared/dartboard-geometry.js";
import {
  createRetroCombatState, generateRetroCombatTargets, getRetroCombatPerfectComboProgress, getRetroCombatComboProgress, normalizeRetroCombatSegment, reduceRetroCombat, previewRetroCombatImpact, getRetroCombatScoringHealth,
  RETRO_COMBAT_FIGHTERS, RETRO_COMBAT_STAGES, RETRO_COMBAT_BEST_OF,
} from "../../src/domain/retro-combat-rules.js";
import { chooseRetroCombatBotTarget, chooseRetroCombatBotTargetR4, sampleRetroCombatBotDart, retroBotPlanningState } from "../../src/shared/party-games/retro-combat-bot.js";
import {chooseRetroCombatBotTargetR5} from "../../src/shared/party-games/retro-combat-bot-r5-experimental.js";

const players = [
  { id: "a", name: "A", kind: "human", fighter: "tidal" },
  { id: "b", name: "B", kind: "human", fighter: "tempest" },
];
let id = 0;
function event(state, type, extra = {}) {
  const player = state.players[state.activePlayerIndex];
  return { type, id: String(++id), generation: state.generation, visitId: state.visit?.id,
    playerId: player.id, source: player.kind, dartIndex: state.visit?.darts.length, ...extra };
}
function transition(state, type, extra) { return reduceRetroCombat(state, event(state, type, extra)); }
function create(difficulty = "easy", bestOf = 1, roster = players, seed = 12) {
  return createRetroCombatState({ difficulty, bestOf, players: roster, seed });
}
function start(...args) { return transition(create(...args), "begin", { empty: true }).state; }
function hit(state, kind, ring = "S") { return transition(state, "dart", { segment: ring + (state.visit.targets[kind].find(n=>!state.visit.darts.some(d=>d.kind===kind&&d.number===n))??state.visit.targets[kind][0]) }); }
function takeout(state, extra) { return transition(state, "takeout", { empty: true, ...extra }).state; }
function missVisit(state) {
  while (state.status === "active-visit") state = transition(state, "dart", { segment: "MISS" }).state;
  return takeout(state);
}

function fixture(state, health, targets = state.visit.targets) {
  return { ...state, health, visit: { ...state.visit, targets, before: { health: [...health], wins: [...state.wins] } } };
}

test("all difficulty target groups are seeded, legal, disjoint and easy has adjacent pairs", () => {
  for (const [difficulty, count] of [["easy", 3], ["medium", 3], ["hard", 3]]) {
    for (let seed = 0; seed < 1000; seed++) {
      const t = generateRetroCombatTargets(difficulty, seed, "spread");
      assert.deepEqual(t, generateRetroCombatTargets(difficulty, seed, "spread"));
      assert.equal(t.attack.length, count);
      assert.equal(t.recovery.length, count);
      assert.equal(new Set([...t.attack, ...t.recovery]).size, count * 2);
      assert.ok([...t.attack, ...t.recovery].every((n) => n >= 1 && n <= 20));
      if (difficulty === "easy") {
        for (const group of [t.attack,t.recovery]) assert.ok(SEGMENT_ORDER.some((number,i)=>group.includes(number)&&group.includes(SEGMENT_ORDER[(i+1)%20])&&group.includes(SEGMENT_ORDER[(i+2)%20])));
      }
      if (difficulty === "hard") {
        for (const group of [t.attack,t.recovery]) for (const a of group) for (const b of group) if (a!==b) {
          const distance=Math.abs(SEGMENT_ORDER.indexOf(a)-SEGMENT_ORDER.indexOf(b));
          assert.ok(Math.min(distance,20-distance)>=3);
        }
      }
    }
  }
  assert.throws(() => generateRetroCombatTargets("invalid", 0));
  assert.throws(() => generateRetroCombatTargets("easy", -1));
});

test("cold start requires empty board and valid ownership; duplicate, stale and out-of-order events do nothing", () => {
  let s = create();
  assert.equal(transition(s, "begin", { empty: false }).state, s);
  assert.equal(transition(s, "dart", { segment: "S20" }).state, s);
  s = transition(s, "begin", { empty: true }).state;
  const accepted = event(s, "dart", { segment: "S" + s.visit.targets.attack[0] });
  const targets = s.visit.targets;
  const next = reduceRetroCombat(s, accepted).state;
  assert.equal(next.visit.targets, targets);
  assert.equal(s.health[1], 100);
  assert.equal(next.health[1], 93);
  assert.equal(reduceRetroCombat(next, accepted).state, next);
  for (const extra of [{ generation: 0 }, { visitId: 99 }, { playerId: "b" }, { source: "bot" }, { dartIndex: 2 }, { segment: "S21" }]) {
    assert.equal(transition(next, "dart", { segment: "S20", ...extra }).state, next);
  }
  assert.equal(transition(next, "takeout", { empty: true }).state, next);
  assert.equal(transition(next, "takeout", { empty: false, confirmed: true }).state, next);
  const early = transition(next, "takeout", { empty: true, confirmed: true });
  assert.equal(early.state.activePlayerIndex, 1);
  assert.equal(early.events[0].early, true);
  assert.equal(early.state.visit.darts.length, 0);
});

test("ring identity is explicit and equal scores are not equivalent", () => {
  assert.deepEqual(normalizeRetroCombatSegment("S18"), { segment: "S18", number: 18, ring: "S" });
  assert.equal(normalizeRetroCombatSegment("D9").number, 9);
  assert.equal(normalizeRetroCombatSegment("T6").number, 6);
  assert.equal(normalizeRetroCombatSegment("T25"), null);
  assert.equal(normalizeRetroCombatSegment(18), null);
  assert.equal(normalizeRetroCombatSegment("DB").segment, "D25");
  assert.equal(normalizeRetroCombatSegment("SB").segment, "S25");
  const s = fixture(start(), [70, 100], { attack: [18], recovery: [9] });
  assert.equal(transition(s, "dart", { segment: "S18" }).events[0].damage, 7);
  assert.equal(transition(s, "dart", { segment: "D9" }).events[0].healing, 7);
  assert.equal(transition(s, "dart", { segment: "T6" }).events[0].damage, 0);
});

test("every number and ring works on every difficulty for damage, recovery and blocked misses", () => {
  for (const difficulty of ["easy", "medium", "hard"]) {
    for (let number = 1; number <= 20; number++) {
      const alternate = number === 20 ? 19 : number + 1;
      const third = (number + 1) % 20 + 1;
      const targets = { attack: [number], recovery: [alternate] };
      for (const [ring, dmg, heal] of [["S", 7, 4, 1], ["D", 12, 7, 2], ["T", 20, 11, 3]]) {
        const s = fixture(start(difficulty), [70, 100], targets);
        const attack = transition(s, "dart", { segment: ring + number });
        const recovery = transition(s, "dart", { segment: ring + alternate });
        assert.deepEqual(attack.state.health, [70, 100 - dmg]);
        assert.deepEqual(recovery.state.health, [70 + heal, 100]);
        const foreign = transition(fixture(s, [70, 100], { attack: [alternate], recovery: [third] }), "dart", { segment: ring + number });
        assert.deepEqual(foreign.state.health, [70, 100]);
        assert.equal(foreign.state.visit.streak.count, 0);
        assert.equal(foreign.events[0].kind, "blocked");
        assert.equal(foreign.events[0].level, 0);
      }
    }
  }
});

test("easy/medium combos use higher ring or actual streak: no stacking", () => {
  for (const difficulty of ["easy", "medium"]) {
    let s = start(difficulty);
    s = hit(s, "attack", "S").state;
    s = hit(s, "attack", "S").state;
    s = hit(s, "attack", "S").state;
    assert.deepEqual(s.visit.darts.map((d) => d.damage), [7, 12, 30]);
    assert.deepEqual(s.health, [100, 51]);
    s = start(difficulty);
    s = hit(s, "attack", "T").state;
    s = hit(s, "attack", "S").state;
    s = hit(s, "attack", "D").state;
    assert.deepEqual(s.visit.darts.map((d) => d.damage), [20, 12, 30]);
    assert.deepEqual(s.visit.darts.map((d) => d.streakCount), [1, 2, 3]);
    assert.equal(s.status, "waiting-takeout");
    assert.equal(transition(s, "dart", { segment: "MISS" }).state, s);
    assert.equal(transition(s, "takeout", { empty: false }).state, s);
  }
});

test("hard rings map to action levels regardless of actual streak", () => {
  let s = start("hard");
  for (let i = 0; i < 3; i++) s = hit(s, "attack", "S").state;
  assert.deepEqual(s.visit.darts.map((d) => d.damage), [7, 7, 17]);
  s = takeout(s);
  s = hit(s, "attack", "S").state;
  s = hit(s, "attack", "D").state;
  s = hit(s, "attack", "T").state;
  assert.equal(s.health[0], 51);
  s = takeout(s);
  s = hit(s, "recovery", "S").state;
  s = hit(s, "recovery", "D").state;
  s = hit(s, "recovery", "T").state;
  assert.equal(s.health[0], 83);
});

test("blocked off-target, bull and miss consume one dart without HP; repeats score normally; distinct heal combo capped",()=>{
 for(const mode of ["easy","medium","hard"]){
  const initial=fixture(start(mode),[90,100],{attack:[19,20,1],recovery:[8,9,10]});
  for(const segment of ["S5","MISS","SB","DB"]){let s=hit(initial,"attack").state;const b=transition(s,"dart",{segment});assert.deepEqual(b.state.health,[90,93]);assert.equal(b.events[0].kind,"blocked");assert.equal(b.state.visit.streak.count,0);}
  let repeated=hit(initial,"attack").state;repeated=transition(repeated,"dart",{segment:"T19"}).state;assert.equal(repeated.health[1],73);assert.equal(getRetroCombatPerfectComboProgress(repeated).hits,1);assert.equal(getRetroCombatPerfectComboProgress(repeated).possible,false);
  let s=fixture(start(mode),[60,100],{attack:[1,2,3],recovery:[8,9,10]});for(const seg of ["T10","D8","S9"])s=transition(s,"dart",{segment:seg}).state;
  assert.equal(s.visit.darts[2].perfectRecovery,true);assert.equal(s.visit.darts[2].perfectRecoveryHealing,10);assert.equal(s.health[0],mode==="hard"?92:99);assert.equal(getRetroCombatComboProgress(s,"recovery").achieved,true);
  s=fixture(start(mode),[95,100],{attack:[1,2,3],recovery:[8,9,10]});for(const seg of ["S8","D9","T10"])s=transition(s,"dart",{segment:seg}).state;assert.equal(s.health[0],100);assert.equal(s.visit.darts[2].perfectRecovery,true);assert.equal(s.visit.darts[2].perfectRecoveryHealing,0);
 }
});

function koByStarter(s) {
  const starter = s.activePlayerIndex;
  while (s.roundWinner === null) {
    if (s.activePlayerIndex !== starter) s = missVisit(s);
    else {
      while (s.status === "active-visit") s = hit(s, "attack", "T").state;
      if (s.roundWinner === null) s = takeout(s);
    }
  }
  return s;
}

test("first starter is reproducibly drawn and round starter alternates; best-of and stage pool", () => {
  assert.deepEqual(RETRO_COMBAT_STAGES, ["foundry", "temple"]);
  const counts = [0, 0];
  for (let seed = 0; seed < 1000; seed++) {
    const s = create("easy", 1, players, seed);
    counts[s.firstStarter]++;
    assert.deepEqual(s, create("easy", 1, players, seed));
  }
  assert.ok(counts.every((count) => count > 450 && count < 550));
  for (const bestOf of RETRO_COMBAT_BEST_OF) {
    let s = start("easy", bestOf);
    const first = s.firstStarter;
    const stages = [];
    let round = 1;
    while (s.status !== "series-over") {
      assert.equal(s.round, round);
      assert.equal(s.activePlayerIndex, (first + round - 1) % 2);
      assert.deepEqual(s.health, [100, 100]);
      stages.push(s.stage);
      s = koByStarter(s);
      assert.equal(s.health[1 - s.activePlayerIndex], 0);
      assert.ok(["waiting-takeout", "waiting-finisher"].includes(s.status));
      s = takeout(s);
      round++;
    }
    assert.equal(s.round, bestOf);
    assert.equal(s.wins[first], Math.floor(bestOf / 2) + 1);
    assert.equal(s.matchWinner, first);
    assert.equal(new Set(stages.slice(0, RETRO_COMBAT_STAGES.length)).size, Math.min(stages.length, RETRO_COMBAT_STAGES.length));
    for (let i = 1; i < stages.length; i++) assert.notEqual(stages[i - 1], stages[i]);
  }
});

test("KO on dart 1/2 offers exactly one cosmetic dart for human or bot; extras and duplicate events ignored", () => {
  for (const kind of ["human", "bot"]) {
    const roster = [{ ...players[0], kind, ...(kind === "bot" ? { botLevel: 5 } : {}) }, players[1]];
    for (const koIndex of [0, 1]) {
      for (const ring of ["S", "D", "T"]) {
        let s = fixture(start("easy", 1, roster), [70, 7]);
        if (koIndex === 1) s = transition(s, "dart", { segment: "MISS" }).state;
        const ko = hit(s, "attack");
        s = ko.state;
        assert.equal(s.status, "waiting-finisher");
        assert.equal(s.roundWinner, 0);
        assert.equal(s.matchWinner, 0);
        assert.deepEqual(s.health, [70, 0]);
        assert.deepEqual(s.wins, [1, 0]);
        assert.equal(ko.events.find((e) => e.type === "finisher-available").prompt, "FINISH HER");
        assert.equal(transition(s, "takeout", { empty: false }).state, s);
        const finishDart = event(s, "dart", { segment: ring + s.finisherTarget });
        const finished = reduceRetroCombat(s, finishDart);
        assert.equal(finished.state.status, "waiting-takeout");
        assert.deepEqual(finished.state.health, s.health);
        assert.deepEqual(finished.state.wins, s.wins);
        assert.equal(finished.state.visit.darts.at(-1).kind, "finisher");
        assert.equal(finished.events.filter((e) => e.type === "finisher-triggered" && e.mode === "dart").length, 1);
        assert.equal(reduceRetroCombat(finished.state, finishDart).state, finished.state);
        assert.equal(transition(finished.state, "dart", { segment: "T20" }).state, finished.state);
        assert.equal(takeout(finished.state).status, "series-over");
      }
    }
  }
});

test("last-dart KO and early confirmed removal skip finisher; only clear starts next round", () => {
  const secondStarter = fixture(start("easy", 1, players, 1), [7, 100]);
  assert.equal(hit(secondStarter, "attack").events.find((e) => e.type === "finisher-available").prompt, "FINISH HIM");
  let s = fixture(start("easy", 3), [100, 7]);
  s = transition(s, "dart", { segment: "MISS" }).state;
  s = transition(s, "dart", { segment: "MISS" }).state;
  const ko = hit(s, "attack");
  assert.equal(ko.state.status, "waiting-takeout");
  assert.equal(ko.state.finisherPlayed, false);
  assert.equal(ko.events.filter((e) => e.type === "finisher-triggered").length, 0);
  const next = transition(ko.state, "takeout", { empty: true });
  assert.equal(next.events.some((e) => e.type === "finisher-triggered"), false);
  assert.equal(next.state.round, 2);
  s = fixture(start("easy", 3), [100, 7]);
  s = hit(s, "attack").state;
  assert.equal(s.status, "waiting-finisher");
  const early = transition(s, "takeout", { empty: true });
  assert.equal(early.events.filter((e) => e.type === "finisher-triggered").length, 0);
  assert.equal(early.state.round, 2);
  assert.equal(early.state.activePlayerIndex, 1);
  assert.deepEqual(early.state.health, [100, 100]);
  assert.deepEqual(early.state.wins, [1, 0]);
});

test("valid attack KO, correction rebuild, cosmetic synchronization and stale generation protection", () => {
  for (const [segment, hp] of [["S19", 1], ["D19", 2], ["T19", 3]]) {
    const initial = fixture(start(), [75, hp], { attack: [19,20,1], recovery: [8,9,10] });
    const ko = transition(initial, "dart", { segment });
    assert.equal(ko.state.status, "waiting-finisher");
    assert.equal(ko.state.matchWinner, 0);
    assert.equal(ko.events.filter((e) => e.type === "round-ko").length, 1);
    const old = event(ko.state, "dart", { segment: "MISS" });
    const corrected = transition(ko.state, "correct-last", { dartIndex: 0, segment: "MISS" });
    assert.deepEqual(corrected.state.health, initial.health);
    assert.deepEqual(corrected.state.wins, [0, 0]);
    assert.equal(corrected.state.matchWinner, null);
    assert.equal(reduceRetroCombat(corrected.state, old).state, corrected.state);
    assert.equal(corrected.events.some((e) => e.type === "round-ko"), false);
    const finished = transition(ko.state, "dart", { segment: "S"+ko.state.finisherTarget }).state;
    assert.equal(transition(finished, "correct-last", { dartIndex: 0, segment: "MISS" }).state, finished);
    assert.equal(transition(finished, "correct-last", { dartIndex: 1, segment: "MISS", confirmed: true }).state, finished);
    const synced = transition(finished, "correct-last", { dartIndex: 0, segment: "MISS", confirmed: true });
    assert.deepEqual(synced.state.health, initial.health);
    assert.equal(synced.state.visit.darts.length, 1);
    assert.equal(synced.state.status, "active-visit");
  }
});

test("pause invalidates old event generations; resume, quit and rematch no implicit scores", () => {
  let s = fixture(start(), [100, 7]);
  s = hit(s, "attack").state;
  const old = event(s, "dart", { segment: "MISS" });
  const paused = transition(s, "pause").state;
  assert.equal(paused.status, "paused");
  assert.equal(reduceRetroCombat(paused, old).state, paused);
  assert.equal(transition(paused, "resume", { confirmed: false }).state, paused);
  s = transition(paused, "resume", { confirmed: true }).state;
  assert.equal(s.status, "waiting-finisher");
  const quit = transition(s, "quit", { confirmed: true }).state;
  assert.equal(quit.status, "quit");
  assert.equal(transition(quit, "dart", { segment: "MISS" }).state, quit);
  s = takeout(s);
  assert.equal(transition(s, "rematch", { confirmed: false }).state, s);
  const rematch = transition(s, "rematch", { confirmed: true }).state;
  assert.deepEqual(rematch.players, s.players);
  assert.deepEqual(rematch.wins, [0, 0]);
  assert.equal(rematch.visit, null);
  assert.notEqual(rematch.seed, s.seed);
  assert.equal(rematch.status, "waiting-board-empty");
});

test("roster, bot ranges, identical power of 8 fighters and 11 calibrated bot levels", () => {
  assert.throws(() => create("easy", 2));
  assert.throws(() => create("easy", 1, [players[0], players[0]]));
  assert.throws(() => create("easy", 1, [{ ...players[0], kind: "bot", botLevel: 12 }, players[1]]));
  for (const fighter of RETRO_COMBAT_FIGHTERS) {
    const s = start("easy", 1, [{ ...players[0], fighter }, players[1]]);
    assert.equal(hit(s, "attack").state.health[1], 93);
  }
  for (const difficulty of ["easy", "medium", "hard"]) {
    for (let level = 1; level <= 11; level++) {
      const s = start(difficulty, 1, [{ ...players[0], kind: "bot", botLevel: level }, players[1]]);
      const target = chooseRetroCombatBotTarget(s);
      assert.ok(s.visit.targets.attack.includes(normalizeRetroCombatSegment(target).number));
      const sample = sampleRetroCombatBotDart(s, () => 0.9);
      assert.ok(normalizeRetroCombatSegment(sample.segment));
      assert.equal(sample.target, target);
      const ko = hit(fixture(s, [100, 1]), "attack").state;
      assert.equal(chooseRetroCombatBotTarget(ko), "S"+ko.finisherTarget);
      assert.equal(chooseRetroCombatBotTarget(takeout(ko)), null);
    }
  }
});

function throwSegment(state, segment) { return transition(state, "dart", { segment }); }

const perfectTargets = { easy: [5, 12, 20], medium: [5, 12, 20], hard: [5, 12, 20] };
function comboFixture(difficulty = "easy", enemyHp = 100, roster = players) {
  const attack = perfectTargets[difficulty];
  return fixture(start(difficulty, 1, roster), [70, enemyHp], { attack, recovery: [1, 2, 3].slice(0, attack.length) });
}

test("Perfect Combo covers every distinct current attack target using three accepted mixed-ring attack darts", () => {
  for (const [mode, segments, damages] of [
    ["easy", ["D12", "T5", "S20"], [12, 20, 30]],
    ["medium", ["S5", "D20", "T12"], [7, 12, 30]],
    ["medium", ["D5", "S12", "T20"], [12, 12, 30]],
    ["hard", ["S5", "D12", "T20"], [7, 12, 30]],
  ]) {
    let state = comboFixture(mode);
    assert.deepEqual(getRetroCombatPerfectComboProgress(state), { hits: 0, missingTargets: perfectTargets[mode], possible: true, achieved: false });
    for (let i = 0; i < segments.length; i++) {
      const outcome = throwSegment(state, segments[i]);
      state = outcome.state;
      const dart = state.visit.darts[i];
      assert.equal(dart.damage, damages[i]);
      assert.equal(dart.delta, damages[i]);
      assert.equal(dart.baseDamage, damages[i] - (i === 2 ? 10 : 0));
      assert.equal(dart.perfectCombo, i === 2);
      assert.equal(dart.perfectComboDamage, i === 2 ? 10 : 0);
      assert.equal(outcome.events[0].perfectCombo, i === 2);
      assert.equal(outcome.events.filter(e => e.type === "dart").length, 1);
      const progress = getRetroCombatPerfectComboProgress(state);
      assert.equal(progress.hits, i + 1);
      assert.equal(progress.possible, i !== 2);
      assert.equal(progress.achieved, i === 2);
    }
    assert.deepEqual(getRetroCombatPerfectComboProgress(state).missingTargets, []);
    assert.equal(state.health[1], 100 - damages.reduce((a,b) => a + b, 0));
    assert.equal(state.visit.darts.length, 3);
    assert.equal(state.status, "waiting-takeout");
    const next = takeout(state);
    assert.deepEqual(getRetroCombatPerfectComboProgress(next), { hits: 0, missingTargets: next.visit.targets.attack, possible: true, achieved: false });
  }
});

test("three attacks alone are not perfect if targets are missing; non-attacks invalidate progress", () => {
  const cases = [
    ["easy", ["S5", "D5", "T12"]], ["medium", ["S5", "D5", "T5"]],
    ["easy", ["S5", "S1", "T20"]], ["easy", ["S5", "DB", "T20"]],
    ["easy", ["S5", "SB", "T20"]], ["easy", ["S5", "T19", "T20"]],
    ["easy", ["S5", "MISS", "T20"]],
  ];
  for (const [mode, segments] of cases) {
    let state = comboFixture(mode);
    for (const segment of segments) state = throwSegment(state, segment).state;
    assert.ok(state.visit.darts.every(dart => !dart.perfectCombo && dart.perfectComboDamage === 0));
    assert.equal(getRetroCombatPerfectComboProgress(state).achieved, false);
  }
  let state = comboFixture();
  state = throwSegment(state, "S5").state;
  state = throwSegment(state, "D5").state;
  assert.deepEqual(getRetroCombatPerfectComboProgress(state), { hits: 1, missingTargets: [12, 20], possible: false, achieved: false });
  const neutral = throwSegment(comboFixture(), "MISS").state;
  assert.equal(getRetroCombatPerfectComboProgress(neutral).possible, false);
  assert.deepEqual(getRetroCombatPerfectComboProgress(create()), { hits: 0, missingTargets: [], possible: false, achieved: false });
});

test("Perfect Combo bonus caps after base damage, terminal third dart stays one KO without finisher", () => {
  for (const [hp, baseDamage, extra] of [[48, 20, 9], [42, 20, 3], [30, 11, 0], [39, 20, 0]]) {
    let state = comboFixture("easy", hp);
    state = throwSegment(state, "S5").state;
    state = throwSegment(state, "S12").state;
    const accepted = event(state, "dart", { segment: "S20" });
    const outcome = reduceRetroCombat(state, accepted);
    state = outcome.state;
    assert.equal(state.visit.darts[2].baseDamage, baseDamage);
    assert.equal(state.visit.darts[2].perfectComboDamage, extra);
    assert.equal(state.visit.darts[2].perfectCombo, true);
    assert.equal(state.health[1], 0);
    assert.equal(state.roundWinner, 0);
    assert.equal(state.matchWinner, 0);
    assert.equal(state.status, "waiting-takeout");
    assert.equal(outcome.events.filter(e => e.type === "round-ko").length, 1);
    assert.equal(outcome.events.filter(e => e.type === "finisher-triggered").length, 0);
    assert.equal(reduceRetroCombat(state, accepted).state, state);
    assert.equal(throwSegment(state, "T20").state, state);
    assert.equal(takeout(state).status, "series-over");
  }
  let early = comboFixture("easy", 19);
  early = throwSegment(early, "S5").state;
  early = throwSegment(early, "S12").state;
  assert.equal(early.status, "waiting-finisher");
  const finisher = throwSegment(early, "S20").state;
  assert.equal(finisher.visit.darts[2].kind, "finisher");
  assert.equal(finisher.visit.darts[2].perfectCombo, false);
  assert.equal(finisher.visit.darts[2].damage, 0);
  assert.equal(getRetroCombatPerfectComboProgress(finisher).achieved, false);
});

test("Perfect Combo undo and correction reconstruct identical state without phantom damage or wins", () => {
  let state = comboFixture("easy", 45);
  state = throwSegment(state, "S5").state;
  state = throwSegment(state, "S12").state;
  const before = state;
  const perfect = throwSegment(state, "S20").state;
  assert.equal(perfect.matchWinner, 0);
  const undo = transition(perfect, "undo-last", { dartIndex: 2 }).state;
  assert.deepEqual(undo.health, before.health);
  assert.deepEqual(undo.wins, before.wins);
  assert.deepEqual(getRetroCombatPerfectComboProgress(undo), getRetroCombatPerfectComboProgress(before));
  const ordinary = transition(perfect, "correct-last", { dartIndex: 2, segment: "S5" }).state;
  assert.equal(ordinary.health[1], 6);
  assert.deepEqual(ordinary.wins, [0, 0]);
  assert.equal(ordinary.roundWinner, null);
  assert.equal(getRetroCombatPerfectComboProgress(ordinary).achieved, false);
  const corrected = transition(ordinary, "correct-last", { dartIndex: 2, segment: "S20" }).state;
  for (const key of ["health", "wins", "visit", "roundWinner", "matchWinner", "status", "finisherPlayed"]) assert.deepEqual(corrected[key], perfect[key]);
});

test("bots seek missing attack targets while possible, preserve recovery and fallback when impossible", () => {
  for (const difficulty of ["easy", "medium", "hard"]) {
    for (const level of [1, 8, 11]) {
      const roster = [{ ...players[0], kind: "bot", botLevel: level }, players[1]];
      let state = comboFixture(difficulty, 100, roster);
      const seen = new Set();
      for (let i = 0; i < 3; i++) {
        const target = chooseRetroCombatBotTarget(state);
        const { number } = normalizeRetroCombatSegment(target);
        const missing = getRetroCombatPerfectComboProgress(state).missingTargets;
        assert.ok((missing.length ? missing : perfectTargets[difficulty]).includes(number));
        seen.add(number);
        state = throwSegment(state, target).state;
      }
      assert.equal(seen.size, perfectTargets[difficulty].length);
      assert.equal(getRetroCombatPerfectComboProgress(state).achieved, true);
      let critical = comboFixture(difficulty, 100, roster);
      critical = fixture(critical, [20, 100]);
      assert.ok([...critical.visit.targets.attack,...critical.visit.targets.recovery].includes(normalizeRetroCombatSegment(chooseRetroCombatBotTarget(critical)).number));
      critical = fixture(critical, [20, 7]);
      assert.ok(critical.visit.targets.attack.includes(normalizeRetroCombatSegment(chooseRetroCombatBotTarget(critical)).number));
      const invalid = throwSegment(comboFixture(difficulty, 100, roster), "MISS").state;
      assert.ok(invalid.visit.targets.attack.includes(normalizeRetroCombatSegment(chooseRetroCombatBotTarget(invalid)).number));
    }
  }
});

test("finisher requires highlighted unused exact target, invalid attempt may retry, no HP or winner reversal",()=>{
 let s=fixture(start(),[85,7]);s=hit(s,"attack").state;const target=s.finisherTarget;assert.ok(s.visit.targets.attack.includes(target));assert.notEqual(s.visit.darts[0].number,target);const miss=transition(s,"dart",{segment:"D25"});assert.equal(miss.state.status,"waiting-finisher");assert.equal(miss.state.finisherTarget,target);assert.equal(miss.state.visit.darts.at(-1).kind,"finisher-miss");const success=transition(miss.state,"dart",{segment:"T"+target});assert.equal(success.state.finisherPlayed,true);assert.deepEqual(success.state.health,[85,0]);assert.equal(success.events.filter(e=>e.type==="finisher-triggered").length,1);const fail=transition(miss.state,"dart",{segment:"MISS"});assert.equal(fail.state.status,"waiting-takeout");assert.equal(fail.state.finisherPlayed,false);assert.equal(fail.events.filter(e=>e.type==="finisher-triggered").length,0);
});
test("ordinary attack and block moves deterministic across replay and cover all four variants",()=>{
 const moves=new Set();for(let seed=0;seed<200;seed++){const s=start("easy",1,players,seed);const a=hit(s,"attack").state,b=hit(s,"attack").state;assert.equal(a.visit.darts[0].move,b.visit.darts[0].move);moves.add(a.visit.darts[0].move);assert.equal(transition(s,"dart",{segment:"MISS"}).state.visit.darts[0].move,a.visit.darts[0].move);}assert.deepEqual([...moves].sort(),["highpunch","jumpkick","lowkick","roundhouse"]);
});
test("Classic target geometry retains exact v3.15.1 seed sequence",()=>{
 const values=[];
 for(const d of ["easy","medium","hard"]) for(let seed=0;seed<1000;seed++) values.push(generateRetroCombatTargets(d,seed));
 assert.equal(createHash("sha256").update(JSON.stringify(values)).digest("hex"),"5e1e7f9c3bb617aa8a67f5b56eac1546c902230290fb19829d26179c2b9ded8c");
});


test("R4 tactical bot uses actual ring effect, viable combo and urgent healing",()=>{
 const roster=[{...players[0],kind:"bot",botLevel:5},players[1]];
 const base=fixture(start("easy",1,roster),[100,100],{attack:[1,5,20],recovery:[3,17,19]});
 assert.equal(chooseRetroCombatBotTarget(fixture(base,[20,15])),"T20");
 assert.equal(chooseRetroCombatBotTarget(fixture(base,[100,7])),"S20");
 assert.ok(base.visit.targets.recovery.includes(normalizeRetroCombatSegment(chooseRetroCombatBotTarget(fixture(base,[1,100]))).number));
 let broken=fixture(start("easy",1,[{...players[0],kind:"bot",botLevel:3},players[1]]),[100,100],base.visit.targets);
 broken=throwSegment(broken,"S20").state;broken=throwSegment(broken,"MISS").state;
 assert.equal(getRetroCombatComboProgress(broken).possible,false);
 assert.equal(chooseRetroCombatBotTarget(broken),"S20");
});
test("R4 pure preview matches reducer scoring across rings and modes without live-RNG consumption",()=>{
 for(const difficulty of ["easy","medium","hard"])for(const balanceMode of ["classic","tactical"]){
  const roster=[{...players[0],kind:"bot",botLevel:5},players[1]];
  let s=transition(createRetroCombatState({seed:12,players:roster,difficulty,roundMode:"exchange",balanceMode,traits:true,paceMode:difficulty==="hard"?"accelerated":"standard"}),"begin",{empty:true}).state;
  s={...s,health:[20,100],exchange:{...s.exchange,startHealth:[20,100],pairIndex:19}};
  for(const segment of [...s.visit.targets.attack,...s.visit.targets.recovery].flatMap(n=>["S"+n,"D"+n,"T"+n]).concat(["MISS","S25","D25"])){const parsed=normalizeRetroCombatSegment(segment),prediction=previewRetroCombatImpact(s,parsed),actual=throwSegment(s,segment).state.visit.darts.at(-1);assert.equal(prediction.rawDamage,actual.rawDamage);assert.equal(prediction.rawHealing,actual.rawHealing);assert.equal(prediction.perfectCombo,actual.perfectCombo);assert.equal(prediction.perfectRecovery,actual.perfectRecovery);}
  const before=JSON.stringify(s);const target=chooseRetroCombatBotTarget(s);assert.equal(chooseRetroCombatBotTarget(s),target);assert.equal(JSON.stringify(s),before);
  if(difficulty==="hard")assert.ok(s.visit.targets.attack.includes(normalizeRetroCombatSegment(target).number));
 }
});
test("R4 Fair planning preserves identical public basis despite hidden-to-opener reply damage",()=>{
 const roster=players.map(p=>({...p,kind:"bot",botLevel:5}));
 let s=transition(createRetroCombatState({seed:12,players:roster,roundMode:"exchange",difficulty:"hard",balanceMode:"tactical"}),"begin",{empty:true}).state;
 for(const n of s.visit.targets.attack)s=throwSegment(s,"T"+n).state;
 s=takeout(s);assert.notDeepEqual(s.health,getRetroCombatScoringHealth(s));
 const neutral=retroBotPlanningState(s);assert.deepEqual(neutral.health,getRetroCombatScoringHealth(s));
 assert.equal(chooseRetroCombatBotTarget(s),chooseRetroCombatBotTarget(neutral));
});


test("R4 Fair overkill forecast tracks only own public damage while actual response remains undecided",()=>{
 const roster=players.map(p=>({...p,kind:"bot",botLevel:5}));
 let s=transition(createRetroCombatState({seed:12,players:roster,difficulty:"hard",roundMode:"exchange",balanceMode:"tactical",traits:true,paceMode:"accelerated"}),"begin",{empty:true}).state;
 s={...s,health:[20,7],exchange:{...s.exchange,startHealth:[20,7],pairIndex:19}};
 s=throwSegment(s,"T"+s.visit.targets.attack[0]).state;
 assert.equal(s.status,"active-visit");assert.equal(s.roundWinner,null);assert.equal(getRetroCombatScoringHealth(s)[1],0);
 const neutral=retroBotPlanningState(s);assert.equal(neutral.planningEnemyRaw,7-s.exchange.damage[0]);assert.ok(neutral.planningEnemyRaw<0);
 const hiddenRival={...s,exchange:{...s.exchange,healing:[0,20],damage:[s.exchange.damage[0],14]},health:[6,20]};
 assert.equal(chooseRetroCombatBotTarget(s),chooseRetroCombatBotTarget(hiddenRival));
 assert.equal(retroBotPlanningState(hiddenRival).planningEnemyRaw,neutral.planningEnemyRaw);
});


test("R5 stochastic tree uses only modeled chance and public state across all eleven levels",()=>{
 let scenarios=0,different=0;const realRandom=Math.random;
 try{Math.random=()=>{throw Error("Live RNG must not be used by the search");};
  for(let level=1;level<=11;level++)for(const difficulty of ["easy","medium","hard"]){
   const roster=players.map(p=>({...p,kind:"bot",botLevel:level}));
   let s=transition(createRetroCombatState({seed:12+level,players:roster,difficulty,roundMode:"exchange",balanceMode:"tactical",traits:true,paceMode:difficulty==="hard"?"accelerated":"standard"}),"begin",{empty:true}).state;
   const p=s.activePlayerIndex,h=[40,55];s={...s,health:h,exchange:{...s.exchange,startHealth:h,pairIndex:8}};
   const snapshot=JSON.stringify(s),a=chooseRetroCombatBotTargetR5(s),b=chooseRetroCombatBotTargetR4(s);
   assert.ok([...s.visit.targets.attack,...s.visit.targets.recovery].includes(normalizeRetroCombatSegment(a).number));assert.equal(JSON.stringify(s),snapshot);assert.equal(chooseRetroCombatBotTargetR5(s),a);
   const other=1-p,changed={...s,exchange:{...s.exchange,damage:s.exchange.damage.map((v,i)=>i===other?30:v),healing:s.exchange.healing.map((v,i)=>i===other?12:v)},health:[10,20]};
   assert.equal(chooseRetroCombatBotTargetR5(changed),a);scenarios++;different+=+(a!==b);
  }
 }finally{Math.random=realRandom;}
 assert.equal(scenarios,33);assert.ok(different>0,"tree changes at least one decision in tested scenarios");
});
test("R5 stochastic tree preserves finisher and non-bot/paused boundaries",()=>{
 const s=fixture(start("easy",1,[{...players[0],kind:"bot",botLevel:5},players[1]]),[100,7]);
 const ko=hit(s,"attack").state;assert.equal(chooseRetroCombatBotTargetR5(ko),"S"+ko.finisherTarget);assert.equal(chooseRetroCombatBotTargetR5(takeout(ko)),null);
 assert.equal(chooseRetroCombatBotTargetR5({...s,status:"paused"}),null);assert.equal(chooseRetroCombatBotTargetR5(start()),null);
});


test("R5 challenger is experimental only: production is the identical R4 function",()=>{
 assert.equal(chooseRetroCombatBotTarget,chooseRetroCombatBotTargetR4);
 const roster=players.map(p=>({...p,kind:"bot",botLevel:7}));
 const s=transition(createRetroCombatState({seed:17,players:roster,difficulty:"hard",roundMode:"exchange",balanceMode:"tactical",traits:true,paceMode:"accelerated"}),"begin",{empty:true}).state;
 assert.equal(chooseRetroCombatBotTarget(s),chooseRetroCombatBotTargetR4(s));
});
