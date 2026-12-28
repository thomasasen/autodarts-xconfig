import test from "node:test";
import assert from "node:assert/strict";
import { boardEndpoint, normalizeBoardState, createBoardCursor, createBoardAdapter, loadBoardPreference, saveBoardPreference, BOARD_PREFERENCE_KEY } from "../../src/features/cannon-clash/live/board-adapter.js";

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

test("local board preference rejects public, malformed and inaccessible storage", () => {
  const values = new Map();
  const windowRef = {localStorage: {getItem:(key) => values.get(key) ?? null, setItem:(key,value) => values.set(key,value)}};
  assert.equal(loadBoardPreference(windowRef), "");
  assert.equal(saveBoardPreference(windowRef, "192.168.1.3:3180"), true);
  assert.equal(loadBoardPreference(windowRef), "192.168.1.3");
  assert.equal(saveBoardPreference(windowRef, "1.1.1.1"), false);
  assert.equal(loadBoardPreference(windowRef), "192.168.1.3");
  values.set(BOARD_PREFERENCE_KEY, "localhost");
  assert.equal(loadBoardPreference(windowRef), "");
  assert.equal(loadBoardPreference({get localStorage(){throw new Error("blocked");}}), "");
});
test("board watchdog aborts unresponsive GM request and gives specific diagnosis", async () => {
  let aborted = 0;
  let message = "";
  const adapter = createBoardAdapter({
    input:"192.168.1.2",
    gmRequest: () => ({abort(){aborted += 1;}}),
    onReady(){}, onDart(){}, onTakeout(){},
    onFault(text){message = text;},
    requestTimeoutMs:10,
  });
  adapter.start();
  try {
    await new Promise((resolve) => setTimeout(resolve, 30));
    assert.equal(aborted, 1);
    assert.match(message, /Keine Antwort des Board Managers/);
  } finally { adapter.stop(); }
});

// Minimal state observations from HomeDarts' public Board Manager 2.1.0
// recordings (fields and scores, not copied integration logic):
// https://github.com/Dennis-Otto/homedarts-for-autodarts/blob/main/tests/fixtures/board_manager_2.1.0_frames.jsonl
// and .../board_manager_2.1.0_misses.jsonl
function flatDart(segmentName, segmentNumber, multiplier, coordsX, coordsY, extra = {}) {
  return {segmentName,segmentNumber,multiplier,coordsX,coordsY,failed:false,bouncer:false,...extra};
}
function flatState(throws, event = "throwDetected", status = "throw") {
  return {connected:true,running:true,event,status,throws};
}
test("recorded Board Manager 2.1.0 flat throws, stale event and confirmed takeout", () => {
  const {cursor, events} = cursorHarness();
  const a = flatDart("S17",17,1,0.16970101555959682,-0.42866444019645455);
  const b = flatDart("S16",16,1,-0.32243822229745045,-0.20487697387500203);
  const c = flatDart("S12",12,1,0.1,0.5);
  cursor.accept(flatState([], "started"));
  cursor.accept(flatState([a], "takeoutFinished"));
  cursor.accept(flatState([a]));
  cursor.accept(flatState([a,b]));
  cursor.accept(flatState([a,b,c], "throwDetected", "takeout"));
  cursor.accept(flatState([a,b,c], "takeoutStarted", "takeoutInProgress"));
  cursor.accept(flatState([], "takeoutFinished"));
  assert.deepEqual(events, ["ready",17,16,12,"next"]);
});
test("recorded 2.1.0 outside misses and bouncer are zero, invalid score data rejected", () => {
  const {cursor, events} = cursorHarness();
  const miss = flatDart("M14",14,0,-1.29,0.52,{bed:"Outside"});
  const bull = flatDart("Bull",25,2,-0.02,0.02,{bed:"Double"});
  const failed = flatDart("Miss",0,0,0,0,{failed:true,bouncer:true,bed:"Outside"});
  cursor.accept(flatState([], "started"));
  cursor.accept(flatState([miss]));
  cursor.accept(flatState([miss,bull]));
  cursor.accept(flatState([miss,bull,failed], "throwDetected","takeout"));
  cursor.accept(flatState([], "takeoutFinished"));
  assert.deepEqual(events, ["ready",0,50,0,"next"]);
  assert.equal(normalizeBoardState(flatState([flatDart("T20",20,2,0,0)])), null);
  assert.equal(normalizeBoardState(flatState([flatDart("T20",20,3,0,0,{failed:true})])), null);
  assert.equal(normalizeBoardState({connected:true,running:true,event:"started",status:"throw"}), null);
  assert.equal(normalizeBoardState(state([dart("T20")], "Takeout finished")), null);
});
test("recorded Board Manager 2.0.2 stopped state is not a ready board", () => {
  // https://github.com/Dennis-Otto/homedarts-for-autodarts/blob/main/tests/fixtures/board_manager/2.0.2/state.json
  const stopped = {connected:true,running:false,status:"Stopped",event:"Stopped",numThrows:0,throws:[]};
  const {cursor, events} = cursorHarness();
  cursor.accept(stopped);
  assert.deepEqual(events, ["fault"]);
});

// Actual updated local Board Manager state, observed after an upgrade and
// reboot on 28 December 2026. No host/IP, credentials or board ID retained.
test("updated physical Board Manager reports three Fused throws exactly once with consistent points", () => {
  const {cursor, events} = cursorHarness();
  const actual = {bed:"singleOuter",bouncer:false,cheated:false,coordsX:-0.01364034077178828,
    coordsY:0.7326887964621375,failed:false,method:"Fused",multiplier:1,points:20,
    segmentName:"S20",segmentNumber:20};
  cursor.accept({connected:true,event:"started",running:true,status:"throw",throws:[]});
  const second = {bed:"singleInner",bouncer:false,cheated:false,coordsX:0.20047365566802725,
    coordsY:0.4679513074154425,failed:false,method:"Fused",multiplier:1,points:1,
    segmentName:"S1",segmentNumber:1};
  const third = {bed:"singleInner",bouncer:false,cheated:false,coordsX:0.2810177833882943,
    coordsY:0.17546736201183058,failed:false,method:"Fused",multiplier:1,points:4,
    segmentName:"S4",segmentNumber:4};
  cursor.accept(flatState([actual]));
  cursor.accept(flatState([actual]));
  cursor.accept(flatState([actual,second]));
  cursor.accept(flatState([actual,second,third], "throwDetected", "takeout"));
  cursor.accept(flatState([actual,second,third], "throwDetected", "takeout"));
  cursor.accept(flatState([actual,second,third], "takeoutStarted", "takeoutInProgress"));
  cursor.accept(flatState([actual,second,third], "takeoutStarted", "takeoutInProgress"));
  cursor.accept(flatState([], "takeoutFinished"));
  cursor.accept(flatState([], "takeoutFinished"));
  assert.deepEqual(events, ["ready",20,1,4,"next"]);
  assert.equal(events.slice(1,4).reduce((sum, score) => sum + score, 0), 25);
  assert.equal(normalizeBoardState(flatState([{...actual, points:60}])), null);
  assert.equal(normalizeBoardState(flatState([{...actual, cheated:true}])), null);
});
