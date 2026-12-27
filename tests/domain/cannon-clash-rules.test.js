import test from "node:test";
import assert from "node:assert/strict";

import {
  CANNON_CLASH_DARTS_PER_VISIT,
  CANNON_CLASH_MAX_PLAYERS,
  CANNON_CLASH_MIN_PLAYERS,
  CANNON_CLASH_XP_PER_PLAYER,
  applyDart,
  classifyAmmoClass,
  createInitialState,
  endVisit,
  getOpponentTeam,
  isAttainableDartScore,
  normalizeCannonClashConfig,
  replaceLastDart,
  resetGame,
  startVisit,
} from "../../src/domain/cannon-clash-rules.js";

function makePlayers(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: `p${index + 1}`,
    name: `Player ${index + 1}`,
  }));
}

function explicitTeams(blueIds, redIds) {
  return { blue: blueIds, red: redIds };
}

function initialState(count = 4, config) {
  const players = makePlayers(count);
  const blue = players.filter((_, index) => index % 2 === 0).map((player) => player.id);
  const red = players.filter((_, index) => index % 2 === 1).map((player) => player.id);
  return createInitialState({ players, teams: explicitTeams(blue, red), config });
}

function playVisit(state, scores) {
  let current = startVisit(state).state;
  for (const score of scores) {
    current = applyDart(current, score).state;
  }
  return current;
}

function deepFreeze(value) {
  if (value && typeof value === "object") {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

test("constants match the verified rules", () => {
  assert.equal(CANNON_CLASH_MIN_PLAYERS, 2);
  assert.equal(CANNON_CLASH_MAX_PLAYERS, 8);
  assert.equal(CANNON_CLASH_DARTS_PER_VISIT, 3);
  assert.equal(CANNON_CLASH_XP_PER_PLAYER, 180);
  assert.equal(getOpponentTeam("blue"), "red");
  assert.equal(getOpponentTeam("red"), "blue");
});

test("createInitialState builds balanced teams at totalPlayers x 180 XP", () => {
  const { state, events } = initialState(4);
  assert.equal(state.phase, "lobby");
  assert.equal(state.teams.blue.xp, 720);
  assert.equal(state.teams.red.xp, 720);
  assert.equal(state.teams.blue.maxXp, 720);
  assert.equal(state.activeTeam, "blue");
  assert.equal(state.currentVisit, null);
  assert.deepEqual(state.players.map((player) => player.team), ["blue", "red", "blue", "red"]);
  assert.deepEqual(state.players.map((player) => player.lobbyIndex), [0, 1, 2, 3]);
  assert.equal(events.length, 1);
  assert.equal(events[0].type, "gameCreated");
  assert.equal(events[0].sequence, 1);
});

test("createInitialState accepts 2, 5, 7 and 8 players with correct maxXp", () => {
  for (const count of [2, 5, 7, 8]) {
    const { state } = initialState(count);
    assert.equal(state.teams.blue.maxXp, count * 180);
    assert.equal(state.teams.red.maxXp, count * 180);
  }
});

test("createInitialState rejects 1 and 9 players", () => {
  assert.throws(() => initialState(1), RangeError);
  assert.throws(() => initialState(9), RangeError);
});

test("createInitialState rejects invalid rosters and team partitions", () => {
  assert.throws(() => createInitialState({
    players: makePlayers(4),
    teams: explicitTeams(["p1", "p2", "p3"], ["p4"]),
  }), RangeError);
  assert.throws(() => createInitialState({
    players: makePlayers(4),
    teams: explicitTeams(["p1", "p3"], ["p2", "p9"]),
  }), RangeError);
  assert.throws(() => createInitialState({
    players: makePlayers(4),
    teams: explicitTeams(["p1", "p2", "p3", "p4"], ["p1"]),
  }), RangeError);
  assert.throws(() => createInitialState({
    players: [...makePlayers(3), { id: "p1", name: "Duplicate" }],
    teams: explicitTeams(["p1", "p3"], ["p2", "p4"]),
  }), RangeError);
  assert.throws(() => createInitialState({
    players: [{ id: "p1", name: "" }, { id: "p2", name: "Two" }],
    teams: explicitTeams(["p1"], ["p2"]),
  }), RangeError);
});

test("normalizeCannonClashConfig ships no invented ammo classes", () => {
  assert.deepEqual(normalizeCannonClashConfig(), {
    dartsPerVisit: 3,
    xpPerPlayer: 180,
    ammoClasses: [],
  });
  assert.deepEqual(normalizeCannonClashConfig({}).ammoClasses, []);
  assert.throws(() => normalizeCannonClashConfig({ ammoClasses: [{ id: "x", min: 10, max: 5 }] }), RangeError);
  assert.throws(() => normalizeCannonClashConfig({ ammoClasses: [
    { id: "a", min: 1, max: 10 },
    { id: "b", min: 10, max: 20 },
  ] }), RangeError);
});

test("startVisit fires blue first and rotates within each team", () => {
  let state = initialState(4).state;
  const seen = [];
  for (let visit = 0; visit < 5; visit += 1) {
    const started = startVisit(state);
    seen.push(`${started.state.currentVisit.team}:${started.state.currentVisit.playerId}`);
    assert.equal(started.events[0].type, "visitStarted");
    state = endVisit(started.state).state;
  }
  assert.deepEqual(seen, ["blue:p1", "red:p2", "blue:p3", "red:p4", "blue:p1"]);
});

test("startVisit is a no-op during an open visit and returns the same reference", () => {
  const started = startVisit(initialState(4).state);
  const again = startVisit(started.state);
  assert.equal(again.state, started.state);
  assert.deepEqual(again.events, []);
});

test("applyDart damages the opposing team immediately", () => {
  const started = startVisit(initialState(4).state);
  const { state, events } = applyDart(started.state, 20);
  assert.equal(state.teams.red.xp, 700);
  assert.equal(state.teams.blue.xp, 720);
  assert.equal(state.phase, "visit");
  assert.deepEqual(events.map((event) => event.type), ["dartFired", "castleDamaged"]);
  assert.equal(events[1].appliedDamage, 20);
  assert.equal(events[1].overkill, 0);
});

test("a zero dart consumes a slot without damage", () => {
  const started = startVisit(initialState(4).state);
  const { state, events } = applyDart(started.state, 0);
  assert.equal(state.teams.red.xp, 720);
  assert.deepEqual(state.currentVisit.darts, [0]);
  assert.deepEqual(events.map((event) => event.type), ["dartFired", "dartNoDamage"]);
});

test("the third dart auto-closes the visit", () => {
  const state = playVisit(initialState(4).state, [20, 20, 20]);
  assert.equal(state.phase, "awaitingVisit");
  assert.equal(state.currentVisit, null);
  assert.equal(state.teams.red.xp, 660);
});

test("applyDart after three darts or after a win is a no-op", () => {
  const closed = playVisit(initialState(4).state, [20, 20, 20]);
  const extra = applyDart(closed, 20);
  assert.equal(extra.state, closed);
  assert.deepEqual(extra.events, []);
});

test("overkill win clamps XP at zero and orders gameWon before visitEnded", () => {
  const { state: started } = initialState(2, { xpPerPlayer: 5 });
  let current = startVisit(started).state;
  current = applyDart(current, 5).state;
  assert.equal(current.teams.red.xp, 5);
  const { state, events } = applyDart(current, 60);
  assert.equal(state.teams.red.xp, 0);
  assert.equal(state.phase, "finished");
  assert.equal(state.winner, "blue");
  assert.deepEqual(events.map((event) => event.type), [
    "dartFired",
    "castleDamaged",
    "gameWon",
    "visitEnded",
  ]);
  assert.equal(events[1].xpBefore, 5);
  assert.equal(events[1].xpAfter, 0);
  assert.equal(events[1].appliedDamage, 5);
  assert.equal(events[1].overkill, 55);
  const afterWin = applyDart(state, 20);
  assert.equal(afterWin.state, state);
  assert.deepEqual(afterWin.events, []);
});

test("unattainable dart scores throw before any state change", () => {
  const started = startVisit(initialState(4).state);
  for (const bad of [31, 41, 44, 52, 59, 61, -1, 2.5, "20", Number.NaN]) {
    assert.equal(isAttainableDartScore(bad), false);
    assert.throws(() => applyDart(started.state, bad), RangeError);
    assert.throws(() => replaceLastDart(started.state, bad), RangeError);
  }
  assert.equal(started.state.teams.red.xp, 720);
});

test("attainable scores cover singles, doubles, triples and bull", () => {
  for (const good of [0, 1, 20, 25, 2, 40, 50, 3, 42, 60]) {
    assert.equal(isAttainableDartScore(good), true);
  }
});

test("early takeout skips the remaining darts for 0, 1 and 2 darts", () => {
  const cases = [[[], 3], [[20], 2], [[20, 20], 1]];
  for (const [scores, skipped] of cases) {
    const started = startVisit(initialState(4).state);
    let state = started.state;
    for (const score of scores) {
      state = applyDart(state, score).state;
    }
    const { state: closed, events } = endVisit(state);
    assert.equal(closed.phase, "awaitingVisit");
    assert.equal(closed.currentVisit, null);
    assert.equal(events[0].type, "visitEnded");
    assert.equal(events[0].reason, "earlyTakeout");
    assert.equal(events[0].dartsSkipped, skipped);
  }
  const closed = playVisit(initialState(4).state, [20, 20, 20]);
  assert.equal(endVisit(closed).state, closed);
});

test("replaceLastDart recomputes XP for the current visit", () => {
  let state = startVisit(initialState(4).state).state;
  state = applyDart(state, 20).state;
  const corrected = replaceLastDart(state, 40);
  assert.equal(corrected.state.teams.red.xp, 680);
  assert.deepEqual(corrected.state.currentVisit.darts, [40]);
  assert.equal(corrected.events[0].type, "dartCorrected");
  const toZero = replaceLastDart(corrected.state, 0);
  assert.equal(toZero.state.teams.red.xp, 720);
  assert.equal(toZero.state.teams.red.xp, toZero.state.teams.red.maxXp);
});

test("replaceLastDart is a no-op on an empty visit or after the visit ended", () => {
  const started = startVisit(initialState(4).state);
  assert.equal(replaceLastDart(started.state, 40).state, started.state);
  const closed = playVisit(initialState(4).state, [20, 20, 20]);
  assert.equal(replaceLastDart(closed, 40).state, closed);
});

test("replaceLastDart can revoke a would-be win only before visitEnded and can create one", () => {
  let state = startVisit(initialState(2, { xpPerPlayer: 10 }).state).state;
  state = applyDart(state, 15).state;
  assert.equal(state.teams.red.xp, 5);
  const corrected = replaceLastDart(state, 60);
  assert.equal(corrected.state.phase, "finished");
  assert.equal(corrected.state.winner, "blue");
  assert.deepEqual(corrected.events.map((event) => event.type), [
    "dartCorrected",
    "gameWon",
    "visitEnded",
  ]);
});

test("injected ammo classes are honoured and gaps produce no ammoClass event", () => {
  const ammoClasses = [
    { id: "low", min: 1, max: 10 },
    { id: "high", min: 51, max: 60 },
  ];
  const { state: started } = initialState(4, { ammoClasses });
  let state = startVisit(started).state;
  let result = applyDart(state, 5);
  assert.equal(result.events[1].type, "ammoClass");
  assert.equal(result.events[1].id, "low");
  state = result.state;
  result = applyDart(state, 25);
  assert.deepEqual(result.events.map((event) => event.type), ["dartFired", "castleDamaged"]);
  result = applyDart(state, 60);
  assert.equal(result.events[1].id, "high");
  assert.equal(classifyAmmoClass(0, ammoClasses), null);
  assert.equal(classifyAmmoClass(11, ammoClasses), null);
  assert.deepEqual(classifyAmmoClass(60, ammoClasses), { id: "high", min: 51, max: 60 });
});

test("transitions never mutate a frozen input state", () => {
  const frozen = deepFreeze(startVisit(initialState(4).state).state);
  const snapshot = JSON.stringify(frozen);
  const result = applyDart(frozen, 20);
  assert.equal(JSON.stringify(frozen), snapshot);
  assert.equal(result.state.teams.red.xp, 700);
  assert.notEqual(result.state, frozen);
});

test("resetGame preserves the roster and restores full XP with a new generation", () => {
  const played = playVisit(initialState(4).state, [60, 60, 60]);
  const { state, events } = resetGame(played);
  assert.equal(state.phase, "lobby");
  assert.equal(state.teams.blue.xp, 720);
  assert.equal(state.teams.red.xp, 720);
  assert.equal(state.generation, played.generation + 1);
  assert.deepEqual(state.teams.blue.playerIds, played.teams.blue.playerIds);
  assert.deepEqual(state.teams.red.playerIds, played.teams.red.playerIds);
  assert.equal(events[0].type, "gameReset");
  assert.equal(events[0].generation, state.generation);
});

test("event sequences strictly increase across visits", () => {
  let state = initialState(4).state;
  const sequences = [];
  for (let visit = 0; visit < 3; visit += 1) {
    const started = startVisit(state);
    sequences.push(...started.events.map((event) => event.sequence));
    state = started.state;
    for (let dart = 0; dart < 3; dart += 1) {
      const result = applyDart(state, 20);
      sequences.push(...result.events.map((event) => event.sequence));
      state = result.state;
    }
  }
  assert.deepEqual(sequences, Array.from({ length: sequences.length }, (_, index) => index + 2));
});

test("deterministic random visits keep all invariants until a winner emerges", () => {
  let seed = 42;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const attainable = [0, 1, 5, 20, 25, 40, 50, 60];
  let { state } = initialState(4);
  let lastSequence = 0;
  for (let step = 0; step < 500 && state.phase !== "finished"; step += 1) {
    if (state.phase === "lobby" || state.phase === "awaitingVisit") {
      const started = startVisit(state);
      started.events.forEach((event) => {
        assert.ok(event.sequence > lastSequence);
        lastSequence = event.sequence;
      });
      state = started.state;
    }
    const score = attainable[Math.floor(random() * attainable.length)];
    const result = applyDart(state, score);
    result.events.forEach((event) => {
      assert.ok(event.sequence > lastSequence);
      lastSequence = event.sequence;
    });
    state = result.state;
    for (const team of ["blue", "red"]) {
      assert.ok(state.teams[team].xp >= 0 && state.teams[team].xp <= state.teams[team].maxXp);
    }
    if (state.currentVisit) {
      assert.equal(state.currentVisit.visitTotal, state.currentVisit.darts.reduce((sum, dart) => sum + dart, 0));
    }
  }
  assert.equal(state.phase, "finished");
  assert.ok(state.winner === "blue" || state.winner === "red");
});
