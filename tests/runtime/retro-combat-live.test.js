import test from "node:test";
import assert from "node:assert/strict";
import { FakeDocument, createFakeWindow } from "./fake-dom.js";
import { createRetroCombatState } from "../../src/domain/retro-combat-rules.js";
import { createRetroCombatLiveController } from "../../src/features/retro-combat/live/board-controller.js";
import { normalizeBoardState } from "../../src/shared/party-games/board-adapter.js";

const human = (id, fighter) => ({ id, name: id, kind: "human", fighter });
const bot = (id, fighter) => ({ id, name: id, kind: "bot", fighter, botLevel: 11, speed: "realistic" });
const dart = (name, x = 1) => ({ segment: { name }, coords: { x, y: 1 } });
const frame = (throws = [], event = "Throw detected", status = "Throw") =>
  ({ connected: true, running: true, status, event, numThrows: throws.length, throws });
const modernDart = (segmentName, segmentNumber, multiplier, coordsX) => ({ segmentName, segmentNumber,
  multiplier, points: segmentNumber * multiplier, coordsX, coordsY: 1, failed: false, bouncer: false, cheated: false });
const modernFrame = (throws = [], event = "throwDetected", status = "throw") =>
  ({ connected: true, running: true, event, status, throws });
const first = human("alice", "tidal"), second = human("ben", "quake");

function harness({ players = [first, second], input = "192.168.1.2", windowRef } = {}) {
  let state = createRetroCombatState({ players, difficulty: "easy", bestOf: 3, seed: 387 });
  const events = [], requests = [], pending = new Map(), statuses = [];
  let sequence = 0, clock = 0, aborted = 0;
  const live = createRetroCombatLiveController({ input, windowRef, getState: () => state,
    apply(result) { state = result.state; events.push(...result.events); },
    now: () => clock, random: () => 0.99, onStatus: (value) => statuses.push(value),
    gmRequest(options) { requests.push(options); return { abort() { aborted++; } }; },
    schedule(callback, delay) { pending.set(++sequence, { callback, delay }); return sequence; },
    unschedule(id) { pending.delete(id); },
  });
  function respond(raw) {
    const request = requests.at(-1);
    request.onload({ status: 200, finalUrl: request.url, responseText: JSON.stringify(raw) });
  }
  function tick(isPoll) {
    const job = [...pending.entries()].find(([, item]) => (item.delay === 500) === isPoll);
    assert.ok(job, isPoll ? "expected board polling" : "expected bot action");
    pending.delete(job[0]); clock += job[1].delay; job[1].callback();
  }
  live.start();
  return { live, events, requests, pending, statuses, respond, poll() { tick(true); }, botTick() { tick(false); },
    get state() { return state; }, setHealth(health) { state = { ...state, health }; }, get aborted() { return aborted; },
    fail() { requests.at(-1).onerror(); } };
}

test("shared normalization preserves exact rings and existing score-first semantics, including zero and bull aliases", () => {
  const snapshot = normalizeBoardState(frame([dart("S18"), dart("D9", 2), dart("T6", 3)]));
  assert.deepEqual(snapshot.darts.map(({ score, segment }) => [score, segment]), [[18, "S18"], [18, "D9"], [18, "T6"]]);
  assert.deepEqual(normalizeBoardState(frame([dart("OUT"), dart("BULL", 2), dart("OUTER BULL", 3)])).darts.map(d => d.segment),
    ["MISS", "D25", "S25"]);
  assert.deepEqual(normalizeBoardState(modernFrame([modernDart("S20", 20, 1, 0), modernDart("D10", 10, 2, 0.2)])).darts.map(d => d.segment),
    ["S20", "D10"]);
});

test("waits for empty board; tracks exact same-score different-ring physical darts and confirmed early takeout", () => {
  const h = harness();
  try {
    assert.equal(h.requests.length, 1);
    const request = h.requests[0];
    assert.equal(request.url, "http://192.168.1.2:3180/api/state");
    assert.equal(request.method, "GET");
    assert.equal(request.anonymous, true);
    assert.equal(request.redirect, "error");
    assert.equal(request.headers.Authorization, undefined);
    h.respond(frame([dart("S1")])); h.poll();
    assert.equal(h.state.status, "waiting-board-empty");
    h.respond(frame([], "Takeout finished")); h.poll();
    assert.equal(h.live.getStatus().owner, "human");
    const a = dart("S18"), b = dart("D9", 2);
    h.respond(frame([a])); h.poll();
    h.respond(frame([a])); h.poll();
    h.respond(frame([a, b])); h.poll();
    assert.deepEqual(h.state.visit.darts.map(d => d.segment), ["S18", "D9"]);
    h.respond(frame([a, b], "Takeout started", "Takeout in progress")); h.poll();
    assert.equal(h.state.activePlayerIndex, 0);
    h.respond(frame([], "Takeout finished")); h.poll();
    assert.equal(h.state.activePlayerIndex, 1);
    assert.equal(h.state.visit.darts.length, 0);
    h.respond(frame([], "Takeout finished"));
    assert.equal(h.state.activePlayerIndex, 1);
  } finally { h.live.dispose(); }
});

test("transport failure pauses, unchanged recovery resumes, changed snapshot fails closed", () => {
  const h = harness();
  try {
    h.respond(frame()); h.poll();
    const a = dart("S18"), b = dart("D9", 2);
    h.respond(frame([a])); h.poll(); h.fail();
    assert.equal(h.live.getStatus().status, "paused");
    assert.equal(h.state.status, "paused");
    h.poll(); h.respond(frame([a])); h.poll();
    assert.equal(h.live.getStatus().status, "playing");
    assert.equal(h.state.status, "active-visit");
    assert.equal(h.state.visit.darts.length, 1);
    h.fail(); h.poll(); h.respond(frame([a, b]));
    assert.equal(h.live.getStatus().status, "fault");
    assert.equal(h.state.status, "paused");
    assert.equal(h.state.visit.darts.length, 1);
    assert.equal(h.pending.size, 0);
  } finally { h.live.dispose(); }
});

test("real takeout hands to bot; no physical writes; bot completion requires fresh empty snapshot", () => {
  const h = harness({ players: [first, bot("bot", "quake")] });
  try {
    h.respond(frame()); h.poll();
    h.respond(frame([dart("S1")])); h.poll();
    h.respond(frame([], "Takeout finished"));
    assert.equal(h.live.getStatus().owner, "bot");
    assert.equal(h.state.activePlayerIndex, 1);
    for (let i = 0; i < 6 && h.live.getStatus().owner === "bot"; i++) h.botTick();
    assert.equal(h.live.getStatus().owner, "handoff");
    assert.equal(h.state.activePlayerIndex, 0);
    h.poll(); h.respond(frame([], "Takeout finished"));
    assert.equal(h.live.getStatus().owner, "human");
    assert.ok(h.requests.every(r => r.method === "GET" && r.anonymous === true));
  } finally { h.live.dispose(); }
});

test("unexpected physical darts during bot turn stop safely without scoring or later callbacks", () => {
  const h = harness({ players: [bot("bot", "tidal"), second] });
  try {
    h.respond(frame()); h.poll();
    assert.equal(h.live.getStatus().owner, "bot");
    const old = [...h.pending.values()].map(item => item.callback);
    h.respond(frame([dart("T20")]));
    assert.equal(h.live.getStatus().status, "fault");
    assert.equal(h.state.visit.darts.length, 0);
    old.forEach(callback => callback());
    assert.equal(h.state.visit.darts.length, 0);
    assert.equal(h.pending.size, 0);
  } finally { h.live.dispose(); }
});

test("invalid address, all-bot game and native match never open board transport", () => {
  for (const options of [{ input: "8.8.8.8" }, { players: [bot("a", "tidal"), bot("b", "quake")] },
    { windowRef: { location: { origin: "https://play.autodarts.com", pathname: "/matches/example" } } }]) {
    const h = harness(options);
    try { assert.equal(h.requests.length, 0); assert.equal(h.live.getStatus().status, "fault"); }
    finally { h.live.dispose(); }
  }
});

test("dispose aborts an in-flight snapshot and cannot score late response", () => {
  const h = harness();
  h.respond(frame()); h.poll();
  h.live.dispose();
  assert.equal(h.aborted, 1);
  h.respond(frame([dart("T20")]));
  assert.equal(h.state.visit.darts.length, 0);
  assert.equal(h.pending.size, 0);
});

test("KO on dart one, one cosmetic finisher, physical third tracked without score; only clear starts next round", () => {
  const h = harness();
  try {
    h.respond(frame()); h.poll();
    h.setHealth([100, 1]);
    const attack = dart(`T${h.state.visit.targets.attack[0]}`), cosmetic = dart("S1", 2), leftover = dart("D25", 3);
    h.respond(frame([attack])); h.poll();
    assert.equal(h.state.status, "waiting-finisher");
    assert.equal(h.state.roundWinner, 0);
    h.respond(frame([attack, cosmetic, leftover], "Throw detected", "Takeout")); h.poll();
    assert.equal(h.state.status, "waiting-takeout");
    assert.equal(h.state.activePlayerIndex, 0);
    assert.deepEqual(h.state.wins, [1, 0]);
    assert.deepEqual(h.state.visit.darts.map(d => d.kind), ["attack", "finisher"]);
    assert.equal(h.events.filter(e => e.type === "finisher-triggered").length, 1);
    h.respond(frame([attack, cosmetic, leftover], "Takeout started", "Takeout in progress")); h.poll();
    h.respond(frame([], "Takeout finished"));
    assert.equal(h.state.round, 2);
    assert.notEqual(h.state.activePlayerIndex, 0);
    assert.equal(h.live.getStatus().owner, "human");
    assert.deepEqual(h.state.wins, [1, 0]);
  } finally { h.live.dispose(); }
});

test("early physical clear after KO triggers one automatic finisher; never creates extra scored dart", () => {
  const h = harness();
  try {
    h.respond(frame()); h.poll();h.setHealth([100, 1]);
    const attack = dart(`T${h.state.visit.targets.attack[0]}`);
    h.respond(frame([attack])); h.poll();
    assert.equal(h.state.status, "waiting-finisher");
    h.respond(frame([], "Takeout finished")); h.poll();
    assert.equal(h.state.round, 2);
    assert.equal(h.events.filter(e => e.type === "finisher-triggered").length, 1);
    assert.equal(h.events.filter(e => e.type === "dart").length, 1);
  } finally { h.live.dispose(); }
});

test("route change to native match synchronously aborts and cannot restart polling", () => {
  const windowRef = createFakeWindow({ documentRef: new FakeDocument(), href: "https://play.autodarts.com/lobbies" });
  windowRef.setInterval = () => 1;
  windowRef.clearInterval = () => {};
  const initialPush = windowRef.history.pushState;
  const h = harness({ windowRef });
  try {
    h.respond(frame()); h.poll();
    windowRef.history.pushState(null, "", "/matches/fixture");
    assert.equal(h.live.getStatus().status, "fault");
    assert.equal(h.aborted, 1);
    assert.equal(windowRef.history.pushState, initialPush);
    const count = h.requests.length;
    h.respond(frame([dart("T20")]));
    assert.equal(h.state.visit.darts.length, 0);
    windowRef.history.pushState(null, "", "/lobbies");
    assert.equal(h.live.start(), false);
    assert.equal(h.requests.length, count);
    assert.equal(h.pending.size, 0);
  } finally { h.live.dispose(); }
});
