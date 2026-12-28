import test from "node:test";
import assert from "node:assert/strict";
import {
  beginVaultCracker, confirmVaultCrackerTakeout, createVaultCrackerState, generateVaultCrackerCodes,
  getActiveVault, isReachableVaultCrackerTotal, isVaultCrackerDartScore, pauseVaultCracker,
  quitVaultCracker, resetVaultCracker, resumeVaultCracker, submitVaultCrackerDart, tickVaultCracker,
  VAULT_CRACKER_CLOCK_MS, VAULT_CRACKER_DIFFICULTIES,
} from "../../src/domain/vault-cracker-rules.js";
import { chooseVaultCrackerBotTarget, sampleVaultCrackerBotDart } from "../../src/shared/party-games/vault-cracker-bot.js";

const codes = [21, 22, 24, 25, 26];
const players = [{ id: "a", name: "A" }, { id: "b", name: "B", kind: "bot", botLevel: 5, speed: "fast" }];
function start(mode = "collab", clockMs = VAULT_CRACKER_CLOCK_MS, roster = players) {
  return beginVaultCracker(createVaultCrackerState({ players: roster, mode, codes, clockMs }), 0).state;
}
function throwAt(state, score, now) { return submitVaultCrackerDart(state, { score }, now).state; }
function visit(state, scores, startTime, takeoutTime) {
  let next = state;
  scores.forEach((score, i) => { next = throwAt(next, score, startTime + i); });
  return confirmVaultCrackerTakeout(next, takeoutTime).state;
}

test("all difficulty codes are unique, within range, reachable, and seeded", () => {
  for (const [difficulty, [min, max]] of Object.entries(VAULT_CRACKER_DIFFICULTIES)) {
    for (const rng of [() => 0, () => 0.43, () => 1]) {
      const values = generateVaultCrackerCodes(difficulty, rng);
      assert.deepEqual(values, generateVaultCrackerCodes(difficulty, rng));
      assert.equal(values.length, 5);
      assert.equal(new Set(values).size, 5);
      assert.ok(values.every((value) => value >= min && value <= max && isReachableVaultCrackerTotal(value)));
    }
  }
  assert.equal(isReachableVaultCrackerTotal(23, 1), false);
  assert.equal(isReachableVaultCrackerTotal(23, 2), true);
  assert.equal(isReachableVaultCrackerTotal(151, 3), true);
  assert.equal(isReachableVaultCrackerTotal(181, 3), false);
  assert.equal(isVaultCrackerDartScore(0), true);
  assert.equal(isVaultCrackerDartScore(23), false);
  assert.throws(() => generateVaultCrackerCodes("toString"), RangeError);
  assert.throws(() => createVaultCrackerState({ players: [], codes }), RangeError);
  assert.throws(() => createVaultCrackerState({ players: Array.from({ length: 9 }, () => ({})), codes }), RangeError);
  assert.throws(() => createVaultCrackerState({ players: [{}], codes: [21,21,24,25,26] }), RangeError);
  assert.equal(createVaultCrackerState({ players: Array.from({ length: 8 }, () => ({})), codes }).players.length, 8);
});

test("exact code opens immediately; remaining darts score the next code; miss consumes a dart", () => {
  const state = start();
  Object.freeze(state.visit.darts);
  let first = submitVaultCrackerDart(state, { score: 21, playerId: "a", visitId: 1, dartIndex: 0 }, 5);
  assert.equal(state.vaults.shared.codeIndex, 0);
  assert.equal(first.state.vaults.shared.codeIndex, 1);
  assert.equal(first.state.visit.total, 0);
  assert.deepEqual(first.events.map((event) => event.type), ["dartScored", "codeOpened"]);
  let next = throwAt(first.state, 0, 7);
  assert.equal(next.visit.darts.length, 2);
  next = throwAt(next, 22, 10);
  assert.equal(next.vaults.shared.codeIndex, 2);
  assert.equal(next.visit.ended, true);
  assert.equal(throwAt(next, 24, 12), next);
  next = confirmVaultCrackerTakeout(next, 20).state;
  assert.equal(next.activePlayerId, "b");
  assert.equal(next.visit.total, 0);
});

test("bust preserves earlier code, tracks remaining physical darts, waits for confirmed takeout", () => {
  let state = start();
  state = throwAt(state, 21, 10);
  const busted = submitVaultCrackerDart(state, { score: 60 }, 20);
  assert.equal(busted.state.visit.ended, true);
  assert.equal(busted.state.visit.busted, true);
  assert.equal(busted.state.vaults.shared.codeIndex, 1);
  const physical = submitVaultCrackerDart(busted.state, { score: 22 }, 30);
  assert.equal(physical.state.vaults.shared.codeIndex, 1);
  assert.deepEqual(physical.state.visit.darts, [{ score: 21, scored: true }, { score: 60, scored: true }, { score: 22, scored: false }]);
  assert.deepEqual(physical.events.map((e) => e.type), ["dartTracked"]);
  assert.equal(physical.state.activePlayerId, "a");
  state = confirmVaultCrackerTakeout(physical.state, 40, 1).state;
  assert.equal(state.activePlayerId, "b");
  assert.equal(state.visit.total, 0);
  assert.equal(state.vaults.shared.codeIndex, 1);
  assert.equal(confirmVaultCrackerTakeout(state, 41, 1).state, state);
  state = throwAt(state, 10, 42);
  state = confirmVaultCrackerTakeout(state, 43).state;
  assert.equal(state.vaults.shared.codeIndex, 1);
  assert.equal(state.visit.total, 0);
});

test("collab clock runs continuously through visits, pauses only explicitly, ignores reverse clock", () => {
  let state = start("collab", 1000);
  state = throwAt(state, 0, 100);
  state = confirmVaultCrackerTakeout(state, 200).state;
  assert.equal(state.vaults.shared.remainingMs, 800);
  state = pauseVaultCracker(state, 250).state;
  assert.equal(state.vaults.shared.remainingMs, 750);
  assert.equal(tickVaultCracker(state, 4000).state, state);
  state = resumeVaultCracker(state, 4000).state;
  state = tickVaultCracker(state, 4100).state;
  assert.equal(state.vaults.shared.remainingMs, 650);
  assert.equal(tickVaultCracker(state, 4050).state, state);
  state = tickVaultCracker(state, 4750).state;
  assert.equal(state.status, "finished");
  assert.equal(state.result.reason, "timeout");
  assert.deepEqual(state.result.winnerIds, []);
  assert.equal(state.vaults.shared.elapsedMs, 1000);
});

test("battle clocks accumulate only the respective active turn including physical takeout", () => {
  let state = start("battle", 1000);
  state = visit(state, [0], 100, 200);
  assert.equal(state.vaults.a.remainingMs, 800);
  assert.equal(state.vaults.b.remainingMs, 1000);
  state = visit(state, [0], 300, 400);
  assert.equal(state.vaults.a.remainingMs, 800);
  assert.equal(state.vaults.b.remainingMs, 800);
  assert.equal(state.activePlayerId, "a");
  state = tickVaultCracker(state, 1200).state;
  assert.equal(state.vaults.a.status, "timed-out");
  assert.equal(state.vaults.b.remainingMs, 800);
  assert.equal(state.status, "playing");
  state = confirmVaultCrackerTakeout(state, 1600).state;
  assert.equal(state.activePlayerId, "b");
  assert.equal(getActiveVault(state).remainingMs, 800);
});

test("battle compares individual crack times, not first wall-clock completion", () => {
  let state = start("battle");
  state = visit(state, codes.slice(0, 3), 100, 1000);
  state = visit(state, codes.slice(0, 3), 1001, 1100);
  state = throwAt(state, 25, 1101);
  state = throwAt(state, 26, 1102);
  assert.equal(state.vaults.a.status, "cracked");
  assert.equal(state.status, "playing");
  state = confirmVaultCrackerTakeout(state, 1200).state;
  assert.equal(state.vaults.a.elapsedMs, 1002);
  state = throwAt(state, 25, 1201);
  state = throwAt(state, 26, 1202);
  assert.equal(state.status, "finished");
  assert.equal(state.result.reason, "fastestCrack");
  assert.deepEqual(state.result.winnerIds, ["b"]);
  assert.equal(state.vaults.b.elapsedMs, 102);
});

test("battle ties preserve every winner at equal completion time and equal timeout code count", () => {
  let state = start("battle");
  state = visit(state, [21,22,24], 1, 100);
  state = visit(state, [21,22,24], 101, 200);
  state = visit(state, [25,26], 201, 202);
  state = throwAt(state, 25, 203);
  state = throwAt(state, 26, 204);
  assert.deepEqual(state.result.winnerIds, ["a", "b"]);
  assert.equal(state.result.tie, true);
  state = start("battle", 500);
  state = throwAt(state, 21, 1);
  state = tickVaultCracker(state, 500).state;
  state = confirmVaultCrackerTakeout(state, 500).state;
  state = throwAt(state, 21, 501);
  state = tickVaultCracker(state, 1000).state;
  assert.deepEqual(state.result, { winnerIds: ["a", "b"], reason: "mostCodes", tie: true });
});

test("collab and solo battle finish immediately upon cracking, clocks stop and stale events cannot score", () => {
  for (const mode of ["collab", "battle"]) {
    let state = start(mode, 1000, [players[0]]);
    state = visit(state, [21,22,24], 1, 50);
    const stale = submitVaultCrackerDart(state, { score: 25, visitId: 1, dartIndex: 0 }, 60);
    assert.equal(stale.state, state);
    state = throwAt(state, 25, 60);
    state = throwAt(state, 26, 70);
    assert.equal(state.status, "finished");
    assert.deepEqual(state.result.winnerIds, ["a"]);
    assert.equal(tickVaultCracker(state, 5000).state, state);
    assert.equal(throwAt(state, 21, 71), state);
  }
});

test("reset clears vaults and rotates visit identity; quit stops scoring and timers", () => {
  let state = start();
  state = throwAt(state, 21, 10);
  const reset = resetVaultCracker(state, { codes }).state;
  assert.equal(reset.status, "ready");
  assert.equal(reset.visit.id, state.visit.id + 1);
  assert.equal(reset.vaults.shared.codeIndex, 0);
  assert.equal(reset.vaults.shared.remainingMs, VAULT_CRACKER_CLOCK_MS);
  state = beginVaultCracker(reset, 20).state;
  assert.equal(submitVaultCrackerDart(state, { score: 21, visitId: 1 }, 21).state, state);
  state = quitVaultCracker(state, 25).state;
  assert.equal(state.status, "quit");
  assert.equal(state.vaults.shared.elapsedMs, 5);
  assert.equal(tickVaultCracker(state, 6000).state, state);
  assert.equal(throwAt(state, 21, 27), state);
});

test("bot chooses legal attainable route and shared sampler can miss instead of forcing exact points", () => {
  assert.equal(chooseVaultCrackerBotTarget(12, 1), "S12");
  const target = chooseVaultCrackerBotTarget(151, 3);
  const match = /^([SDT])(\d+)$/.exec(target);
  const score = { S: 1, D: 2, T: 3 }[match[1]] * Number(match[2]);
  assert.ok(isReachableVaultCrackerTotal(151 - score, 2));
  assert.equal(chooseVaultCrackerBotTarget(0, 3), null);
  const miss = sampleVaultCrackerBotDart({ need: 20, dartsRemaining: 1, level: 1, random: () => 0 });
  assert.equal(miss.target, "S20");
  assert.equal(miss.score, 0);
  assert.equal(miss.segment, "MISS");
  assert.equal(sampleVaultCrackerBotDart({ need: 20, dartsRemaining: 1, level: 11, random: () => 1 }).score, 20);
});

test("timeout battle selects most cracked codes ignoring uncompleted partial progress", () => {
  let state = start("battle", 100);
  state = throwAt(state, 21, 1);
  state = throwAt(state, 22, 2);
  state = tickVaultCracker(state, 100).state;
  state = confirmVaultCrackerTakeout(state, 100).state;
  state = throwAt(state, 21, 101);
  state = throwAt(state, 20, 102);
  state = tickVaultCracker(state, 200).state;
  assert.deepEqual(state.result, { winnerIds: ["a"], reason: "mostCodes", tie: false });
});

test("solo Battle is a genuine race against time, not an automatic win on timeout", () => {
  let state = start("battle", 100, [players[0]]);
  state = throwAt(state, 21, 1);
  state = tickVaultCracker(state, 100).state;
  assert.equal(state.vaults.a.codeIndex, 1);
  assert.deepEqual(state.result, { winnerIds: [], reason: "timeout", tie: false });
});