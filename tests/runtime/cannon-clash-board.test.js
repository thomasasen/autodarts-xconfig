import test from "node:test";
import assert from "node:assert/strict";
import { boardEndpoint, normalizeBoardState, createBoardCursor, createBoardAdapter } from "../../src/features/cannon-clash/live/board-adapter.js";

const dart = (name, x = 1) => ({ segment: { name }, coords: { x, y: 1 } });
const state = (throws = [], event = "Throw detected", status = "Throw") =>
  ({ connected: true, running: true, status, event, numThrows: throws.length, throws });

test("board endpoint permits only canonical private IPv4 addresses and fixed port and path", () => {
  for (const host of ["10.0.0.2", "172.16.0.1", "172.31.255.1", "192.168.1.1:3180"]) {
    assert.match(boardEndpoint(host), /^http:\/\/.*:3180\/api\/state$/);
  }
  for (const host of ["8.8.8.8", "192.168.1.256", "192.168.1.01", "172.32.0.1",
    "192.168.1.1:80", "192.168.1.1@8.8.8.8", "192.168.1.1/path",
    "http://192.168.1.1", "localhost", "127.0.0.1", "::1"]) assert.equal(boardEndpoint(host), null);
});

test("board state accepts known darts and explicit empty counts only", () => {
  assert.deepEqual(normalizeBoardState(state([dart("T20"), dart("D5"), dart("MISS")])).darts.map((d) => d.score), [60, 10, 0]);
  assert.equal(normalizeBoardState({connected:true,running:true,status:"Throw",event:"Started",numThrows:0}).phase,"ready");
  assert.equal(normalizeBoardState(state([dart("unknown")])), null);
  assert.equal(normalizeBoardState({ ...state(), numThrows: 1 }), null);
  assert.equal(normalizeBoardState({ ...state(), connected: false }), null);
});

function cursorHarness() {
  const events = [];
  const cursor = createBoardCursor({
    onReady: () => events.push("ready"), onDart: (score) => events.push(score),
    onTakeout: () => events.push("next"), onFault: () => events.push("fault"),
  });
  return { cursor, events };
}

test("board cursor waits for empty start and scores ordered distinct throws once", () => {
  const { cursor, events } = cursorHarness();
  const t = dart("T20");
  const s = dart("S20", 2);
  cursor.accept(state([t]));
  assert.deepEqual(events, []);
  cursor.accept(state([], "Takeout finished"));
  cursor.accept(state([t]));
  cursor.accept(state([t]));
  cursor.accept(state([t, s]));
  cursor.accept(state([], "Takeout started", "Takeout in progress"));
  cursor.accept(state([], "Takeout finished"));
  cursor.accept(state([], "Takeout finished"));
  cursor.accept(state([t]));
  assert.deepEqual(events, ["ready", 60, 20, "next", 60]);
});

test("board cursor rejects corrections and absent confirmed takeout", () => {
  for (const invalid of [state([dart("S1")]), state([]), state([dart("T20"), dart("D1")], "Takeout started", "Takeout in progress")]) {
    const { cursor, events } = cursorHarness();
    cursor.accept(state());
    cursor.accept(state([dart("T20")]));
    cursor.accept(invalid);
    cursor.accept(state([dart("S2")]));
    assert.deepEqual(events, ["ready", 60, "fault"]);
  }
});

test("board adapter uses anonymous fixed GET, stops and rejects redirects", () => {
  const events = [];
  const requests = [];
  const timers = [];
  const adapter = createBoardAdapter({
    input: "192.168.1.2",
    gmRequest: (options) => { requests.push(options); return { abort() {} }; },
    schedule: (callback) => { timers.push(callback); return timers.length; }, unschedule() {},
    onReady: () => events.push("ready"), onDart: (score) => events.push(score),
    onTakeout: () => events.push("next"), onFault: () => events.push("fault"),
  });
  adapter.start();
  assert.equal(requests[0].method, "GET");
  assert.equal(requests[0].anonymous, true);
  assert.equal(requests[0].redirect, "error");
  assert.equal(requests[0].headers.Authorization, undefined);
  requests[0].onload({status:200, finalUrl: requests[0].url, responseText: JSON.stringify(state())});
  timers[0]();
  requests[1].onload({status:200, finalUrl:"http://8.8.8.8/api/state", responseText: JSON.stringify(state([dart("T20")]))});
  adapter.stop();
  assert.deepEqual(events, ["ready", "fault"]);
  assert.equal(timers.length, 1);
});

// Captured from a physical three-dart visit, 28 December 2026.
// The third dart arrives with status Takeout before Takeout started.
test("board cursor consumes the real three-dart Takeout transition exactly once", () => {
  const { cursor, events } = cursorHarness();
  const a = { bouncer: false, coords: { x: -0.368672100739552, y: -0.31659362240059824 },
    segment: { bed: "SingleInner", multiplier: 1, name: "S16", number: 16 } };
  const b = { bouncer: false, coords: { x: 0.12598714823013998, y: 0.042904365985786404 },
    segment: { bed: "SingleInner", multiplier: 1, name: "S13", number: 13 } };
  const c = { bouncer: false, coords: { x: -0.07304585442811472, y: 0.40226006158434147 },
    segment: { bed: "SingleInner", multiplier: 1, name: "S5", number: 5 } };
  cursor.accept({ connected: true, running: true, status: "Throw", event: "Started", numThrows: 0 });
  cursor.accept(state([a]));
  cursor.accept(state([a, b]));
  cursor.accept(state([a, b, c], "Throw detected", "Takeout"));
  cursor.accept(state([a, b, c], "Throw detected", "Takeout"));
  cursor.accept(state([a, b, c], "Takeout started", "Takeout in progress"));
  cursor.accept({ connected: true, running: true, status: "Throw", event: "Takeout finished", numThrows: 0 });
  assert.deepEqual(events, ["ready", 16, 13, 5, "next"]);
  assert.equal(events.slice(1, 4).reduce((sum, score) => sum + score, 0), 34);
  assert.equal(normalizeBoardState(state([a, b], "Throw detected", "Takeout")), null);
});

// Second physical visit: two distinct S18 hits followed by early takeout.
// Equal field names must not deduplicate separate detected darts.
test("board cursor consumes real consecutive S18 throws and early takeout", () => {
  const { cursor, events } = cursorHarness();
  const a = { bouncer: false, coords: { x: 0.2618208976615821, y: 0.3118121161806499 },
    segment: { bed: "SingleInner", multiplier: 1, name: "S18", number: 18 } };
  const b = { bouncer: false, coords: { x: 0.22532421352120338, y: 0.2404656900876052 },
    segment: { bed: "SingleInner", multiplier: 1, name: "S18", number: 18 } };
  cursor.accept({ connected: true, running: true, status: "Throw", event: "Takeout finished", numThrows: 0 });
  cursor.accept(state([a]));
  cursor.accept(state([a, b]));
  cursor.accept(state([a, b]));
  cursor.accept(state([a, b], "Takeout started", "Takeout in progress"));
  cursor.accept({ connected: true, running: true, status: "Throw", event: "Takeout finished", numThrows: 0 });
  assert.deepEqual(events, ["ready", 18, 18, "next"]);
});
