import test from "node:test";
import assert from "node:assert/strict";

import {
  AUTH_BRIDGE_EVENT,
  AUTH_BRIDGE_TEARDOWN_EVENT,
  buildAuthBridgeScriptText,
  extractBearerToken,
  extractMatchIdFromUrl,
  installAuthBridge,
  isAutodartsApiUrl,
} from "../../src/features/cannon-clash/live/auth-bridge.js";
import { createCannonClashApiClient } from "../../src/features/cannon-clash/live/api-client.js";
import {
  liveAnnouncementForPlayerChange,
  mapMatchStateToDomainState,
} from "../../src/features/cannon-clash/live/state-mapper.js";
import { createCannonClashLiveAdapter } from "../../src/features/cannon-clash/live/live-adapter.js";
import { createCannonClashController } from "../../src/features/cannon-clash/logic.js";
import { FakeDocument, createFakeWindow } from "./fake-dom.js";

function cannonClashRawState(overrides = {}) {
  return {
    variant: "Cannon Clash",
    matchId: "match-1",
    players: [
      { id: "u1", name: "Alice" },
      { id: "u2", name: "Ben" },
    ],
    teams: {
      blue: { playerIds: ["u1"], xp: 360 },
      red: { playerIds: ["u2"], xp: 334 },
    },
    currentVisit: { playerId: "u1", darts: [20, 5] },
    currentPlayerId: "u1",
    ...overrides,
  };
}

test("extractBearerToken accepts Bearer and plain tokens, rejects other schemes", () => {
  assert.equal(extractBearerToken("Bearer abc123"), "abc123");
  assert.equal(extractBearerToken("abc123"), "abc123");
  assert.equal(extractBearerToken("Basic abc123"), "");
  assert.equal(extractBearerToken("Token abc123"), "");
  assert.equal(extractBearerToken(""), "");
});

test("extractMatchIdFromUrl reads the match id from API URLs and survives bad encoding", () => {
  assert.equal(
    extractMatchIdFromUrl("https://api.autodarts.com/gs/v0/matches/abc-123/state"),
    "abc-123",
  );
  assert.equal(extractMatchIdFromUrl("https://api.autodarts.com/gs/v0/lobbies/x"), "");
  assert.equal(extractMatchIdFromUrl("https://api.autodarts.com/gs/v0/matches/%zz/state"), "%zz");
});

test("isAutodartsApiUrl only matches the API host", () => {
  assert.equal(isAutodartsApiUrl("https://api.autodarts.com/gs/v0/matches/x"), true);
  assert.equal(isAutodartsApiUrl("https://play.autodarts.com/match/x"), false);
  assert.equal(isAutodartsApiUrl("garbage"), false);
});

test("buildAuthBridgeScriptText wraps fetch and XHR, host-gates capture and supports teardown", () => {
  const script = buildAuthBridgeScriptText();
  assert.match(script, /window\.fetch/);
  assert.match(script, /XMLHttpRequest/);
  assert.match(script, /isApiUrl\(requestUrl\)/);
  assert.match(script, /xcCcAuthBridge\(\);\n\}\)\(\);/);
  assert.match(script, new RegExp(AUTH_BRIDGE_TEARDOWN_EVENT));
  assert.doesNotMatch(script, /console\.log/);
});

test("installAuthBridge injects a script, forwards captures and tears down on unsubscribe", () => {
  const documentRef = new FakeDocument();
  const windowRef = createFakeWindow();
  const captures = [];
  const teardowns = [];
  windowRef.addEventListener?.(AUTH_BRIDGE_TEARDOWN_EVENT, () => teardowns.push(true));
  const unsubscribe = installAuthBridge({
    documentRef,
    windowRef,
    onCapture: (detail) => captures.push(detail),
  });
  const script = documentRef.body.children.find((node) => node.tagName === "SCRIPT");
  assert.ok(script, "bridge script element appended");
  assert.match(script.textContent, /xcCcAuthBridge/);
  windowRef.dispatchEvent({ type: AUTH_BRIDGE_EVENT, detail: { token: "tok", matchId: "m-1" } });
  assert.deepEqual(captures, [{ token: "tok", matchId: "m-1" }]);
  unsubscribe();
  assert.equal(teardowns.length, 1);
  assert.equal(documentRef.body.children.includes(script), false);
  windowRef.dispatchEvent({ type: AUTH_BRIDGE_EVENT, detail: { token: "tok2" } });
  assert.equal(captures.length, 1);
});

test("installAuthBridge is a no-op when the signal is already aborted", () => {
  const documentRef = new FakeDocument();
  const windowRef = createFakeWindow();
  const controller = new AbortController();
  controller.abort();
  const childrenBefore = documentRef.body.children.length;
  const unsubscribe = installAuthBridge({ documentRef, windowRef, signal: controller.signal, onCapture: () => {} });
  assert.equal(documentRef.body.children.length, childrenBefore);
  unsubscribe();
});

test("api client fetches match state with the captured token", async () => {
  const calls = [];
  const client = createCannonClashApiClient({
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return { ok: true, json: async () => ({ variant: "Cannon Clash" }) };
    },
    getToken: () => "secret-token",
  });
  const data = await client.fetchMatchState("match/1");
  assert.deepEqual(data, { variant: "Cannon Clash" });
  assert.equal(calls[0].url, "https://api.autodarts.com/gs/v0/matches/match%2F1/state");
  assert.equal(calls[0].init.headers.Authorization, "Bearer secret-token");
});

test("api client returns null without token, on HTTP errors and on fetch failure", async () => {
  const noToken = createCannonClashApiClient({ fetchImpl: async () => ({ ok: true }), getToken: () => "" });
  assert.equal(await noToken.fetchMatchState("m"), null);
  const httpError = createCannonClashApiClient({
    fetchImpl: async () => ({ ok: false, status: 404 }),
    getToken: () => "tok",
  });
  assert.equal(await httpError.fetchMatchState("m"), null);
  const throwing = createCannonClashApiClient({
    fetchImpl: async () => { throw new Error("offline"); },
    getToken: () => "tok",
  });
  assert.equal(await throwing.fetchMatchState("m"), null);
});

test("api client falls back to gmRequest when fetch fails", async () => {
  const gmCalls = [];
  const client = createCannonClashApiClient({
    fetchImpl: async () => { throw new Error("CORS"); },
    gmRequest: (request) => {
      gmCalls.push(request);
      request.onload({ status: 200, response: { variant: "Cannon Clash" } });
    },
    getToken: () => "tok",
  });
  assert.deepEqual(await client.fetchMatchState("m-9"), { variant: "Cannon Clash" });
  assert.equal(gmCalls[0].url, "https://api.autodarts.com/gs/v0/matches/m-9/state");
});

test("api client aborts a hanging fetch after the timeout instead of stalling forever", async () => {
  let sawSignal = false;
  const client = createCannonClashApiClient({
    timeoutMs: 20,
    fetchImpl: (url, init) => new Promise((resolve, reject) => {
      sawSignal = init?.signal instanceof AbortSignal;
      init?.signal?.addEventListener?.("abort", () => reject(new Error("aborted")));
    }),
    getToken: () => "tok",
  });
  assert.equal(await client.fetchMatchState("m-1"), null);
  assert.equal(sawSignal, true);
});

test("api client passes a timeout to gmRequest and resolves null on abort", async () => {
  const gmCalls = [];
  const client = createCannonClashApiClient({
    timeoutMs: 1234,
    gmRequest: (request) => {
      gmCalls.push(request);
      request.onabort();
    },
    getToken: () => "tok",
  });
  assert.equal(await client.fetchMatchState("m-2"), null);
  assert.equal(gmCalls[0].timeout, 1234);
  assert.equal(typeof gmCalls[0].onabort, "function");
});

test("mapper converts a Cannon Clash payload to a domain-shaped state", () => {
  const state = mapMatchStateToDomainState(cannonClashRawState());
  assert.ok(state);
  assert.equal(state.phase, "visit");
  assert.equal(state.currentVisit.playerId, "u1");
  assert.deepEqual(state.currentVisit.darts, [20, 5]);
  assert.equal(state.currentVisit.visitTotal, 25);
  assert.equal(state.teams.blue.xp, 360);
  assert.equal(state.teams.red.xp, 334);
  assert.equal(state.teams.blue.maxXp, 360);
  assert.equal(state.players[0].team, "blue");
  assert.equal(state.activeTeam, "red");
});

test("mapper rejects non-Cannon-Clash and malformed payloads", () => {
  assert.equal(mapMatchStateToDomainState(null), null);
  assert.equal(mapMatchStateToDomainState({ variant: "X01", players: [] }), null);
  assert.equal(mapMatchStateToDomainState({ variant: "Cannon Clash" }), null);
});

test("mapper requires teams to partition the players exactly once", () => {
  // Missing red side must not fall back to "all players".
  assert.equal(mapMatchStateToDomainState(cannonClashRawState({
    teams: { blue: { playerIds: ["u1"], xp: 360 } },
  })), null);
  // Overlapping teams.
  assert.equal(mapMatchStateToDomainState(cannonClashRawState({
    teams: { blue: { playerIds: ["u1"] }, red: { playerIds: ["u1", "u2"] } },
  })), null);
  // Uncovered player.
  assert.equal(mapMatchStateToDomainState(cannonClashRawState({
    teams: { blue: { playerIds: ["u1"] }, red: { playerIds: ["u2"] } },
    players: [{ id: "u1", name: "A" }, { id: "u2", name: "B" }, { id: "u3", name: "C" }],
  })), null);
  // Duplicate player ids.
  assert.equal(mapMatchStateToDomainState(cannonClashRawState({
    players: [{ id: "u1", name: "A" }, { id: "u1", name: "B" }],
  })), null);
});

test("mapper validates player bounds, names, darts and XP against the domain contract", () => {
  assert.equal(mapMatchStateToDomainState(cannonClashRawState({
    players: [{ id: "u1", name: "A" }],
    teams: { blue: { playerIds: ["u1"] }, red: { playerIds: ["u2"] } },
  })), null);
  assert.equal(mapMatchStateToDomainState(cannonClashRawState({
    players: [{ id: "u1", name: "" }, { id: "u2", name: "B" }],
  })), null);
  assert.equal(mapMatchStateToDomainState(cannonClashRawState({
    currentVisit: { playerId: "u1", darts: [61] },
  })), null);
  assert.equal(mapMatchStateToDomainState(cannonClashRawState({
    currentVisit: { playerId: "u1", darts: [20, 20, 20, 20] },
  })), null);
  assert.equal(mapMatchStateToDomainState(cannonClashRawState({
    teams: { blue: { playerIds: ["u1"], xp: -5 }, red: { playerIds: ["u2"], xp: 10 } },
  })), null);
  // A missing XP field falls back to full HP instead of failing the frame.
  assert.equal(mapMatchStateToDomainState(cannonClashRawState({
    teams: { blue: { playerIds: ["u1"] }, red: { playerIds: ["u2"] } },
  })).teams.blue.xp, 360);
});

test("mapper marks finished matches and derives next player announcements", () => {
  const finished = mapMatchStateToDomainState(cannonClashRawState({ finished: true, winner: "u2" }));
  assert.equal(finished.phase, "finished");
  assert.equal(finished.winner, "red");
  assert.equal(finished.currentVisit, null);

  const first = mapMatchStateToDomainState(cannonClashRawState());
  const second = mapMatchStateToDomainState(cannonClashRawState({
    currentVisit: { playerId: "u2", darts: [] },
    currentPlayerId: "u2",
  }));
  assert.match(liveAnnouncementForPlayerChange(first, second), /Nächster Spieler: Ben/);
  // First visit starting from an awaiting state is announced too.
  const awaiting = mapMatchStateToDomainState(cannonClashRawState({ currentVisit: undefined, currentPlayerId: "u1" }));
  assert.match(liveAnnouncementForPlayerChange(awaiting, first), /Nächster Spieler: Alice/);
});

test("controller setLiveState replaces state read-only and clears undo", () => {
  const renders = [];
  const controller = createCannonClashController({ reducedMotion: true, onRender: (view) => renders.push(view) });
  controller.startDemo();
  controller.nextTurn();
  controller.applyScore(20);
  assert.equal(controller.canUndo(), true);
  const liveState = mapMatchStateToDomainState(cannonClashRawState());
  controller.setLiveState(liveState, { announcement: "Live-Match erkannt" });
  assert.equal(controller.getState(), liveState);
  assert.equal(controller.canUndo(), false);
  assert.equal(renders.at(-1).live, true);
  assert.equal(renders.at(-1).announcement, "Live-Match erkannt");
});

function manualScheduler() {
  const queue = [];
  return {
    queue,
    schedule(fn) {
      queue.push(fn);
      return queue.length;
    },
    unschedule(handle) {
      queue.splice(handle - 1, 1);
    },
    async runNext() {
      const fn = queue.shift();
      assert.ok(fn, "expected a scheduled poll");
      await fn();
    },
  };
}

test("live adapter polls, maps and feeds the controller", async () => {
  const controller = createCannonClashController({ reducedMotion: true });
  const scheduler = manualScheduler();
  const adapter = createCannonClashLiveAdapter({
    controller,
    apiClient: { fetchMatchState: async () => cannonClashRawState() },
    getToken: () => "tok",
    getMatchId: () => "match-1",
    schedule: scheduler.schedule,
    unschedule: scheduler.unschedule,
  });
  adapter.start();
  await scheduler.runNext();
  assert.equal(adapter.isLive(), true);
  assert.equal(controller.getState().currentVisit.playerId, "u1");
  adapter.stop();
  assert.equal(adapter.isLive(), false);
});

test("live adapter stays inactive without a token or match id", async () => {
  const controller = createCannonClashController({ reducedMotion: true });
  const changes = [];
  const scheduler = manualScheduler();
  const adapter = createCannonClashLiveAdapter({
    controller,
    apiClient: { fetchMatchState: async () => cannonClashRawState() },
    getToken: () => "",
    getMatchId: () => "match-1",
    onLiveChange: (active) => changes.push(active),
    schedule: scheduler.schedule,
    unschedule: scheduler.unschedule,
  });
  adapter.start();
  await scheduler.runNext();
  assert.equal(adapter.isLive(), false);
  assert.deepEqual(changes, []);
  assert.equal(controller.getState(), null);
  adapter.stop();
});

test("live adapter deactivates after a failure budget instead of freezing", async () => {
  const controller = createCannonClashController({ reducedMotion: true });
  const scheduler = manualScheduler();
  let calls = 0;
  const adapter = createCannonClashLiveAdapter({
    controller,
    apiClient: {
      fetchMatchState: async () => {
        calls += 1;
        return calls === 1 ? cannonClashRawState() : null;
      },
    },
    getToken: () => "tok",
    getMatchId: () => "match-1",
    schedule: scheduler.schedule,
    unschedule: scheduler.unschedule,
  });
  adapter.start();
  await scheduler.runNext();
  assert.equal(adapter.isLive(), true);
  for (let index = 0; index < 4; index += 1) {
    await scheduler.runNext();
  }
  assert.equal(adapter.isLive(), true, "still live within the failure budget");
  await scheduler.runNext();
  assert.equal(adapter.isLive(), false, "deactivated after the failure budget");
  adapter.stop();
});

test("live adapter backs off exponentially while fetches keep failing", async () => {
  const controller = createCannonClashController({ reducedMotion: true });
  const delays = [];
  const pending = new Map();
  let nextHandle = 1;
  const adapter = createCannonClashLiveAdapter({
    controller,
    apiClient: { fetchMatchState: async () => null },
    getToken: () => "tok",
    getMatchId: () => "match-1",
    pollIntervalMs: 1500,
    schedule: (fn, ms) => {
      delays.push(ms);
      const handle = nextHandle;
      nextHandle += 1;
      pending.set(handle, fn);
      return handle;
    },
    unschedule: (handle) => pending.delete(handle),
  });
  adapter.start();
  for (let i = 0; i < 5; i += 1) {
    const next = pending.entries().next();
    assert.ok(!next.done, "expected a scheduled poll");
    pending.delete(next.value[0]);
    next.value[1]();
    // The poll is fired with `void`, so flush its async continuation.
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  // Initial poll at base interval, then doubling, capped at 8x.
  assert.deepEqual(delays, [1500, 3000, 6000, 12000, 12000, 12000]);
  adapter.stop();
});

test("live adapter stop/start does not create duplicate polling chains", async () => {
  const controller = createCannonClashController({ reducedMotion: true });
  const scheduler = manualScheduler();
  let calls = 0;
  const adapter = createCannonClashLiveAdapter({
    controller,
    apiClient: {
      fetchMatchState: async () => {
        calls += 1;
        return cannonClashRawState();
      },
    },
    getToken: () => "tok",
    getMatchId: () => "match-1",
    schedule: scheduler.schedule,
    unschedule: scheduler.unschedule,
  });
  adapter.start();
  adapter.stop();
  adapter.start();
  assert.equal(scheduler.queue.length, 1, "exactly one pending poll after restart");
  await scheduler.runNext();
  assert.equal(calls, 1);
  adapter.stop();
});

test("live controller animates only confirmed new darts, never duplicate polls or corrections", () => {
  const renders = [];
  const controller = createCannonClashController({ reducedMotion: true, onRender: (view) => renders.push(view) });
  const snapshot = (darts, xp, overrides = {}) => mapMatchStateToDomainState(cannonClashRawState({
    teams: { blue: { playerIds: ["u1"], xp: 360 }, red: { playerIds: ["u2"], xp } },
    currentVisit: { playerId: "u1", visitId: "v1", darts },
    ...overrides,
  }));
  const explosionCount = () => renders.filter((view) => view.explosion).length;
  controller.setLiveState(snapshot([20], 340));
  assert.equal(explosionCount(), 0, "joining a running match is not a new dart");
  controller.setLiveState(snapshot([20, 5], 335));
  assert.equal(explosionCount(), 1);
  assert.equal(renders.find((view) => view.explosion).explosion.appliedDamage, 5);
  assert.ok(renders.filter((view) => view.explosion).every((view) => view.live));
  controller.setLiveState(snapshot([20, 5], 335));
  assert.equal(explosionCount(), 1, "identical poll does not replay");
  controller.setLiveState(snapshot([20, 0], 340));
  assert.equal(explosionCount(), 1, "correction does not invent an impact");
  controller.setLiveState(snapshot([20, 0, 60], 280));
  assert.equal(explosionCount(), 2);
  assert.equal(controller.canUndo(), false);
  controller.setLiveState(snapshot([20, 0, 60], 280, { matchId: "match-2" }));
  assert.equal(explosionCount(), 2, "new match is never retroactively animated");
});

test("live controller rejects inconsistent damage and handles a confirmed winning dart", () => {
  const renders = [];
  const controller = createCannonClashController({ reducedMotion: true, onRender: (view) => renders.push(view) });
  const snapshot = (darts, xp, other = {}) => mapMatchStateToDomainState(cannonClashRawState({
    teams: { blue: { playerIds: ["u1"], xp: 360 }, red: { playerIds: ["u2"], xp } },
    currentVisit: { playerId: "u1", visitId: "v1", darts }, ...other,
  }));
  controller.setLiveState(snapshot([], 90));
  controller.setLiveState(snapshot([20], 30)); // inconsistent delta
  assert.equal(renders.filter((view) => view.explosion).length, 0);
  const final = snapshot([20, 60], 0, { finished: true, winner: "u1" });
  assert.equal(final.currentVisit.visitTotal, 80);
  controller.setLiveState(final);
  const explosions = renders.filter((view) => view.explosion);
  assert.equal(explosions.length, 1);
  assert.equal(explosions[0].explosion.appliedDamage, 30);
  assert.equal(explosions[0].sceneState.winner, "blue");
});

test("live adapter retains a stable synthetic visit ID, and animates a new dart once", async () => {
  const renders = [];
  const controller = createCannonClashController({ reducedMotion: true, onRender: (view) => renders.push(view) });
  const scheduler = manualScheduler();
  const snapshots = [
    cannonClashRawState({ currentVisit: { playerId: "u1", darts: [20] }, teams: { blue: { playerIds: ["u1"], xp: 360 }, red: { playerIds: ["u2"], xp: 340 } } }),
    cannonClashRawState({ currentVisit: { playerId: "u1", darts: [20, 5] }, teams: { blue: { playerIds: ["u1"], xp: 360 }, red: { playerIds: ["u2"], xp: 335 } } }),
  ];
  let index = 0;
  const adapter = createCannonClashLiveAdapter({ controller, apiClient: { fetchMatchState: async () => snapshots[Math.min(index++, 1)] },
    getToken: () => "tok", getMatchId: () => "actual-match", schedule: scheduler.schedule, unschedule: scheduler.unschedule });
  adapter.start();
  await scheduler.runNext();
  const visitId = controller.getState().currentVisit.visitId;
  await scheduler.runNext();
  await scheduler.runNext();
  assert.equal(controller.getState().gameId, "actual-match");
  assert.equal(controller.getState().currentVisit.visitId, visitId);
  assert.equal(renders.filter((view) => view.explosion).length, 1);
  adapter.stop();
});

test("auth bridge subscribers share one page hook and only last unsubscribe tears it down", () => {
  const documentRef = new FakeDocument();
  const windowRef = createFakeWindow();
  const first = [], second = [], teardown = [];
  const controller = new AbortController();
  windowRef.addEventListener(AUTH_BRIDGE_TEARDOWN_EVENT, () => teardown.push(true));
  const a = installAuthBridge({ documentRef, windowRef, signal: controller.signal, onCapture: detail => first.push(detail) });
  const b = installAuthBridge({ documentRef, windowRef, onCapture: detail => second.push(detail) });
  assert.equal(documentRef.body.children.filter(node => node.tagName === "SCRIPT").length, 1);
  windowRef.dispatchEvent({ type: AUTH_BRIDGE_EVENT, detail: { token: "mock-one" } });
  controller.abort(); a();
  assert.equal(teardown.length, 0);
  assert.equal(documentRef.body.children.filter(node => node.tagName === "SCRIPT").length, 1);
  windowRef.dispatchEvent({ type: AUTH_BRIDGE_EVENT, detail: { token: "mock-two" } });
  assert.deepEqual(first, [{ token: "mock-one" }]);
  assert.deepEqual(second, [{ token: "mock-one" }, { token: "mock-two" }]);
  b(); b();
  assert.equal(teardown.length, 1);
  assert.equal(documentRef.body.children.filter(node => node.tagName === "SCRIPT").length, 0);
  const c = installAuthBridge({ documentRef, windowRef });
  assert.equal(documentRef.body.children.filter(node => node.tagName === "SCRIPT").length, 1);
  c();
  assert.equal(teardown.length, 2);
});

test("auth bridge lifecycle is independent across page windows", () => {
  const docA = new FakeDocument(), docB = new FakeDocument();
  const winA = createFakeWindow(), winB = createFakeWindow();
  const teardownA = [], teardownB = [];
  winA.addEventListener(AUTH_BRIDGE_TEARDOWN_EVENT, () => teardownA.push(true));
  winB.addEventListener(AUTH_BRIDGE_TEARDOWN_EVENT, () => teardownB.push(true));
  const a = installAuthBridge({ documentRef: docA, windowRef: winA });
  const b = installAuthBridge({ documentRef: docB, windowRef: winB });
  a();
  assert.equal(teardownA.length, 1);
  assert.equal(teardownB.length, 0);
  assert.ok(docB.body.children.some(node => node.tagName === "SCRIPT"));
  b();
  assert.equal(teardownB.length, 1);
});
