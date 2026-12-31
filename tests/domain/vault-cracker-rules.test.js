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
const humans=players.map(p=>({...p,kind:"human"}));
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
  let state = start("collab", 1000, humans);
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
  let state = start("battle", 1000, humans);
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
  let state = start("battle",VAULT_CRACKER_CLOCK_MS,humans);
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
  let state = start("battle",VAULT_CRACKER_CLOCK_MS,humans);
  state = visit(state, [21,22,24], 1, 100);
  state = visit(state, [21,22,24], 101, 200);
  state = visit(state, [25,26], 201, 202);
  state = throwAt(state, 25, 203);
  state = throwAt(state, 26, 204);
  assert.deepEqual(state.result.winnerIds, ["a", "b"]);
  assert.equal(state.result.tie, true);
  state = start("battle", 500, humans);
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
test("Battle incomplete unique winner clinches only after strictly overtaking the exhausted rival, then frozen takeout", () => {
  let s = start("battle", 1000, humans);
  s = visit(s, [21, 22, 24], 1, 10);
  s = visit(s, [21, 22, 24], 11, 20);
  s = tickVaultCracker(s, 1010).state;
  assert.equal(s.vaults.a.status, "timed-out");
  assert.equal(s.vaults.a.codeIndex, 3);
  assert.equal(s.vaults.b.codeIndex, 3);
  assert.equal(s.pendingResult, null); // tie still possible and B can win
  s = confirmVaultCrackerTakeout(s, 1020).state;
  assert.equal(s.activePlayerId, "b");
  const clinch = submitVaultCrackerDart(s, { score: 25 }, 1021);
  s = clinch.state;
  assert.equal(s.status, "playing");
  assert.equal(s.result, null);
  assert.equal(s.visit.ended, true);
  assert.deepEqual(s.pendingResult, { winnerIds: ["b"], reason: "clinchedMostCodes", tie: false });
  assert.equal(s.vaults.b.codeIndex, 4);
  assert.equal(s.vaults.b.status, "active");
  assert.equal(clinch.events.filter((e) => e.type === "winnerClinched").length, 1);
  const remaining = s.vaults.b.remainingMs;
  assert.equal(tickVaultCracker(s, 9999).state, s);
  const extra = submitVaultCrackerDart(s, { score: 26 }, 1050);
  s = extra.state;
  assert.deepEqual(extra.events.map(e => e.type), ["dartTracked"]);
  assert.equal(s.vaults.b.codeIndex, 4);
  assert.equal(s.vaults.b.remainingMs, remaining);
  assert.equal(s.visit.darts.at(-1).scored, false);
  assert.equal(confirmVaultCrackerTakeout(s, 1051, s.visit.id - 1).state, s);
  const finish = confirmVaultCrackerTakeout(s, 1060);
  assert.deepEqual(finish.events.map(e => e.type), ["gameFinished"]);
  assert.equal(finish.state.status, "finished");
  assert.equal(finish.state.pendingResult, null);
  assert.deepEqual(finish.state.result, { winnerIds: ["b"], reason: "clinchedMostCodes", tie: false });
  assert.equal(finish.state.vaults.b.codeIndex, 4);
  assert.equal(finish.state.vaults.b.remainingMs, remaining);
  assert.equal(confirmVaultCrackerTakeout(finish.state, 1061).state, finish.state);
});

// Explicit valid vault fixtures keep multi-contender proof tests independent
// of thousands of irrelevant simulated darts and clocks.
function battleFixture(rows, active = 0) {
  const roster = rows.map((row, i) => ({ id: String(i), name: "Player "+i }));
  const base = start("battle", 1000, roster);
  return { ...base, activePlayerIndex: active, activePlayerId: String(active),
    vaults: Object.fromEntries(rows.map(([status, codeIndex, elapsedMs], i) => [String(i), {
      status, codeIndex, elapsedMs, remainingMs: 1000 - elapsedMs,
    }])) };
}

test("all incomplete contenders are checked, behind/tied does not clinch, three/eight players", () => {
  const expired = (count) => ["timed-out", count, 1000];
  const active = (count) => ["active", count, 100];
  for (const count of [2,3]) {
    const s = battleFixture([active(count), expired(3)]);
    assert.equal(tickVaultCracker(s, 1).state.pendingResult, null);
  }
  for (const n of [3,8]) {
    const rows = [active(4), ...Array.from({ length:n-1 }, () => expired(3))];
    let s = battleFixture(rows);
    let next = tickVaultCracker(s, 1).state;
    assert.deepEqual(next.pendingResult?.winnerIds, ["0"]);
    rows[n-1] = active(0);
    s = battleFixture(rows);
    assert.equal(tickVaultCracker(s, 1).state.pendingResult, null); // another contender can crack
    rows[n-1] = expired(4);
    s = battleFixture(rows);
    assert.equal(tickVaultCracker(s, 1).state.pendingResult, null); // exact tie remains open
  }
  // An exhausted participant cannot clinch on code count alone if an active
  // player has any chance to match or fully crack.
  const behind = battleFixture([expired(4), active(0), expired(2)], 1);
  assert.equal(tickVaultCracker(behind, 1).state.pendingResult, null);
});

test("unique completed fastest winner clinches only when ALL active elapsed times are strictly greater", () => {
  const cracked = (elapsed) => ["cracked", 5, elapsed];
  const active = (elapsed, count=3) => ["active", count, elapsed];
  const expired = ["timed-out", 3, 1000];
  let s = battleFixture([cracked(200),active(199),active(201),expired],1);
  s = tickVaultCracker(s, 1).state;
  assert.equal(s.vaults["1"].elapsedMs, 200);
  assert.equal(s.pendingResult, null);
  const decided = tickVaultCracker(s, 2);
  assert.deepEqual(decided.state.pendingResult, { winnerIds:["0"], reason:"clinchedFastestCrack", tie:false });
  assert.equal(decided.state.vaults["1"].elapsedMs, 201);
  assert.equal(decided.state.activePlayerId, "1");
  assert.equal(decided.state.visit.ended, true);
  assert.equal(tickVaultCracker(decided.state,500).state,decided.state);
  assert.equal(confirmVaultCrackerTakeout(decided.state,500).state.result.reason,"clinchedFastestCrack");
  // A second active contender with equal/less elapsed time blocks clinching.
  s=battleFixture([cracked(200),active(201),active(200)],1);
  assert.equal(tickVaultCracker(s,1).state.pendingResult,null);
  s=battleFixture([cracked(200),active(201),active(199)],1);
  assert.equal(tickVaultCracker(s,1).state.pendingResult,null);
  // A tied pair of completed leaders is not a unique early winner.
  s=battleFixture([cracked(200),cracked(200),active(301)],2);
  assert.equal(tickVaultCracker(s,1).state.pendingResult,null);
  s=tickVaultCracker(s,1000).state;
  assert.deepEqual(s.result,{winnerIds:["0","1"],reason:"fastestCrack",tie:true});
  // Equality may really lead to an exact final tie at the same timestamp.
  s=battleFixture([cracked(200),active(200,4)],1);
  s=submitVaultCrackerDart(s,{score:26},0).state;
  assert.deepEqual(s.result,{winnerIds:["0","1"],reason:"fastestCrack",tie:true});
});

test("pending result survives pause/resume, solo/collab unchanged, reset discards proof", () => {
  let s=battleFixture([["active",4,100],["timed-out",3,1000]]);
  s=tickVaultCracker(s,1).state;
  const proof=s.pendingResult;
  s=pauseVaultCracker(s,200).state;
  assert.equal(s.status,"paused");
  assert.deepEqual(s.pendingResult,proof);
  assert.equal(confirmVaultCrackerTakeout(s,300).state,s);
  s=resumeVaultCracker(s,400).state;
  assert.deepEqual(s.pendingResult,proof);
  assert.equal(resetVaultCracker(s,{codes}).state.pendingResult,null);
  for(const mode of ["battle","collab"]){
    let solo=start(mode,1000,[players[0]]);
    solo=visit(solo,[21,22,24],1,10);
    solo=throwAt(solo,25,11);
    assert.equal(solo.pendingResult,null);
    assert.equal(solo.status,"playing");
    solo=throwAt(solo,26,12);
    assert.equal(solo.status,"finished");
    assert.equal(solo.pendingResult,null);
  }
});
