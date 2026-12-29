import test from "node:test";
import assert from "node:assert/strict";
import { SEGMENT_ORDER } from "../../src/shared/dartboard-geometry.js";
import {
  createRetroCombatState, generateRetroCombatTargets, normalizeRetroCombatSegment, reduceRetroCombat,
  RETRO_COMBAT_FIGHTERS, RETRO_COMBAT_STAGES, RETRO_COMBAT_BEST_OF,
} from "../../src/domain/retro-combat-rules.js";
import { chooseRetroCombatBotTarget, sampleRetroCombatBotDart } from "../../src/shared/party-games/retro-combat-bot.js";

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
function hit(state, kind, ring = "S") { return transition(state, "dart", { segment: ring + state.visit.targets[kind][0] }); }
function takeout(state, extra) { return transition(state, "takeout", { empty: true, ...extra }).state; }
function missVisit(state) {
  while (state.status === "active-visit") state = transition(state, "dart", { segment: "MISS" }).state;
  return takeout(state);
}
function adjacent(group) {
  return group.some((n) => group.includes(SEGMENT_ORDER[(SEGMENT_ORDER.indexOf(n) + 1) % 20]));
}
function fixture(state, health, targets = state.visit.targets) {
  return { ...state, health, visit: { ...state.visit, targets, before: { health: [...health], wins: [...state.wins] } } };
}

test("all difficulty target groups are seeded, legal, disjoint and easy has adjacent pairs", () => {
  for (const [difficulty, count] of [["easy", 3], ["medium", 2], ["hard", 1]]) {
    for (let seed = 0; seed < 1000; seed++) {
      const t = generateRetroCombatTargets(difficulty, seed);
      assert.deepEqual(t, generateRetroCombatTargets(difficulty, seed));
      assert.equal(t.attack.length, count);
      assert.equal(t.recovery.length, count);
      assert.equal(new Set([...t.attack, ...t.recovery]).size, count * 2);
      assert.ok([...t.attack, ...t.recovery].every((n) => n >= 1 && n <= 20));
      if (difficulty === "easy") assert.ok(adjacent(t.attack) && adjacent(t.recovery));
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
  assert.equal(transition(s, "dart", { segment: "T6" }).events[0].damage, 3);
});

test("every number and ring works on every difficulty for damage, recovery and chip", () => {
  for (const difficulty of ["easy", "medium", "hard"]) {
    for (let number = 1; number <= 20; number++) {
      const alternate = number === 20 ? 19 : number + 1;
      const third = (number + 1) % 20 + 1;
      const targets = { attack: [number], recovery: [alternate] };
      for (const [ring, dmg, heal, chip] of [["S", 7, 4, 1], ["D", 12, 7, 2], ["T", 20, 11, 3]]) {
        const s = fixture(start(difficulty), [70, 100], targets);
        const attack = transition(s, "dart", { segment: ring + number });
        const recovery = transition(s, "dart", { segment: ring + alternate });
        assert.deepEqual(attack.state.health, [70, 100 - dmg]);
        assert.deepEqual(recovery.state.health, [70 + heal, 100]);
        const foreign = transition(fixture(s, [70, 100], { attack: [alternate], recovery: [third] }), "dart", { segment: ring + number });
        assert.deepEqual(foreign.state.health, [70, 100 - chip]);
        assert.equal(foreign.state.visit.streak.count, 0);
        assert.equal(foreign.events[0].kind, "chip");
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
    assert.deepEqual(s.visit.darts.map((d) => d.damage), [7, 12, 20]);
    assert.deepEqual(s.health, [100, 61]);
    s = start(difficulty);
    s = hit(s, "attack", "T").state;
    s = hit(s, "attack", "S").state;
    s = hit(s, "attack", "D").state;
    assert.deepEqual(s.visit.darts.map((d) => d.damage), [20, 12, 20]);
    assert.deepEqual(s.visit.darts.map((d) => d.streakCount), [1, 2, 3]);
    assert.equal(s.status, "waiting-takeout");
    assert.equal(transition(s, "dart", { segment: "MISS" }).state, s);
    assert.equal(transition(s, "takeout", { empty: false }).state, s);
  }
});

test("hard rings map to action levels regardless of actual streak", () => {
  let s = start("hard");
  for (let i = 0; i < 3; i++) s = hit(s, "attack", "S").state;
  assert.deepEqual(s.visit.darts.map((d) => d.damage), [7, 7, 7]);
  s = takeout(s);
  s = hit(s, "attack", "S").state;
  s = hit(s, "attack", "D").state;
  s = hit(s, "attack", "T").state;
  assert.equal(s.health[0], 61);
  s = takeout(s);
  s = hit(s, "recovery", "S").state;
  s = hit(s, "recovery", "D").state;
  s = hit(s, "recovery", "T").state;
  assert.equal(s.health[0], 83);
});

test("switches, chip, missed dart, Bulls and FULL recovery reset streak; healing is capped", () => {
  for (const mode of ["easy", "medium"]) {
    const initial = fixture(start(mode), [90, 100], { attack: [19], recovery: [8] });
    for (const [segment, expected] of [["S8", [94, 93]], ["S5", [90, 92]], ["MISS", [90, 93]], ["SB", [94, 93]], ["DB", [94, 85]]]) {
      let s = hit(initial, "attack").state;
      s = transition(s, "dart", { segment }).state;
      assert.deepEqual(s.health, expected);
      s = hit(s, "attack").state;
      assert.equal(s.visit.darts[2].damage, 7);
    }
    let s = fixture(start(mode), [100, 100]);
    s = hit(s, "attack").state;
    const full = hit(s, "recovery", "T");
    assert.equal(full.events[0].fullRecovery, true);
    assert.equal(full.events[0].healing, 0);
    assert.equal(full.events[0].damage, 0);
    assert.equal(full.state.visit.streak.count, 0);
    assert.equal(hit(full.state, "attack").events[0].damage, 7);
    s = fixture(start(mode), [95, 100]);
    const capped = hit(s, "recovery", "T");
    assert.equal(capped.state.health[0], 100);
    assert.equal(capped.events[0].healing, 5);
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
      for (const finisherSegment of ["T20", "DB", "MISS"]) {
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
        const finishDart = event(s, "dart", { segment: finisherSegment });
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

test("last-dart KO and early confirmed removal trigger one automatic finisher; only clear starts next round", () => {
  const secondStarter = fixture(start("easy", 1, players, 1), [7, 100]);
  assert.equal(hit(secondStarter, "attack").events.find((e) => e.type === "finisher-available").prompt, "FINISH HIM");
  let s = fixture(start("easy", 3), [100, 7]);
  s = transition(s, "dart", { segment: "MISS" }).state;
  s = transition(s, "dart", { segment: "MISS" }).state;
  const ko = hit(s, "attack");
  assert.equal(ko.state.status, "waiting-takeout");
  assert.equal(ko.state.finisherPlayed, true);
  assert.equal(ko.events.filter((e) => e.type === "finisher-triggered" && e.mode === "automatic").length, 1);
  const next = transition(ko.state, "takeout", { empty: true });
  assert.equal(next.events.some((e) => e.type === "finisher-triggered"), false);
  assert.equal(next.state.round, 2);
  s = fixture(start("easy", 3), [100, 7]);
  s = hit(s, "attack").state;
  assert.equal(s.status, "waiting-finisher");
  const early = transition(s, "takeout", { empty: true });
  assert.equal(early.events.filter((e) => e.type === "finisher-triggered" && e.mode === "automatic").length, 1);
  assert.equal(early.state.round, 2);
  assert.equal(early.state.activePlayerIndex, 1);
  assert.deepEqual(early.state.health, [100, 100]);
  assert.deepEqual(early.state.wins, [1, 0]);
});

test("chip and Bullseye KO, correction rebuild, cosmetic synchronization and stale generation protection", () => {
  for (const [segment, hp] of [["S5", 1], ["D5", 2], ["T5", 3], ["DB", 7]]) {
    const initial = fixture(start(), [75, hp], { attack: [19], recovery: [8] });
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
    const finished = transition(ko.state, "dart", { segment: "MISS" }).state;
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
      assert.equal(chooseRetroCombatBotTarget(ko), "S20");
      assert.equal(chooseRetroCombatBotTarget(takeout(ko)), null);
    }
  }
});
