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

function harness({ players = [first, second], input = "192.168.1.2", windowRef, roundMode = "classic" } = {}) {
  let state = createRetroCombatState({ players, difficulty: "easy", bestOf: 3, seed: 387, roundMode });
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
    get state() { return state; }, setHealth(health) { state = { ...state, health, visit: { ...state.visit, before: { ...state.visit.before, health: [...health] } } }; }, get aborted() { return aborted; },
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
    const attack = dart(`T${h.state.visit.targets.attack[0]}`), leftover = dart("D25", 3);
    h.respond(frame([attack])); h.poll();
    assert.equal(h.state.status, "waiting-finisher");
    assert.equal(h.state.roundWinner, 0);
    const cosmetic=dart("S"+h.state.finisherTarget,2);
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

test("early physical clear after KO skips finisher; never creates extra scored dart", () => {
  const h = harness();
  try {
    h.respond(frame()); h.poll();h.setHealth([100, 1]);
    const attack = dart(`T${h.state.visit.targets.attack[0]}`);
    h.respond(frame([attack])); h.poll();
    assert.equal(h.state.status, "waiting-finisher");
    h.respond(frame([], "Takeout finished")); h.poll();
    assert.equal(h.state.round, 2);
    assert.equal(h.events.filter(e => e.type === "finisher-triggered").length, 0);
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

function localCorrection(h, dartIndex, segment) {
  const snapshot = h.live.getCorrectionState();
  assert.ok(snapshot && !snapshot.pending);
  return h.live.correctDart({dartIndex, segment, visitId: snapshot.visitId, generation: snapshot.generation});
}
test("manual corrections rebuild all physical slots on a fresh unchanged poll, invalidate and restore perfect combo without duplicate cues", () => {
  const h=harness();
  try {
    h.respond(frame()); h.poll();
    const [a,b,c]=h.state.visit.targets.attack;
    const entries=[dart("D"+a),dart("T"+b,2),dart("S"+c,3)];
    h.respond(frame(entries)); h.poll();
    const perfect=h.state;
    assert.equal(perfect.visit.darts[2].perfectCombo,true);
    const oldGeneration=perfect.generation;
    assert.equal(localCorrection(h,0,"MISS"),true);
    assert.equal(h.live.getCorrectionState().pending,true);
    assert.equal(localCorrectionBlocked(h,2,"MISS"),false);
    // Response to the request already outstanding at confirmation is not enough.
    h.respond(frame(entries)); h.poll();
    assert.equal(h.state,perfect);
    h.respond(frame(entries)); h.poll();
    assert.equal(h.state.generation,oldGeneration+1);
    assert.equal(h.state.visit.darts[2].perfectCombo,false);
    assert.deepEqual(h.live.getCorrectionState().segments,["MISS","T"+b,"S"+c]);
    assert.equal(localCorrection(h,0,"D"+a),true);
    h.respond(frame(entries)); h.poll(); h.respond(frame(entries)); h.poll();
    assert.deepEqual(h.state.health,perfect.health);
    assert.deepEqual(h.state.wins,perfect.wins);
    assert.deepEqual(h.state.visit,perfect.visit);
    assert.equal(h.events.filter(e=>e.type==="visit-rebuilt").length,2);
    assert.equal(h.events.filter(e=>e.type==="dart").length,3);
    h.respond(frame([], "Takeout finished")); h.poll();
    assert.equal(h.live.getCorrectionState(),null);
    assert.equal(h.state.activePlayerIndex,1);
  } finally { h.live.dispose(); }
});
function localCorrectionBlocked(h,dartIndex,segment) {
  const {visitId,generation}=h.live.getCorrectionState();
  return h.live.correctDart({visitId,generation,dartIndex,segment});
}
test("correction invalidating a KO replays every accepted physical tail; restoring it does not duplicate wins or finisher", () => {
  const h=harness();
  try {
    h.respond(frame()); h.poll(); h.setHealth([100,7]);
    const [a,b]=h.state.visit.targets.attack;
    const attack=dart("S"+a), finisher=dart("S"+b,2), tail=dart("D25",3);
    h.respond(frame([attack,finisher,tail])); h.poll();
    assert.deepEqual(h.state.wins,[1,0]);
    assert.equal(h.state.visit.darts.length,2);
    assert.equal(h.live.getCorrectionState().segments.length,3);
    assert.equal(localCorrection(h,0,"MISS"),true);
    h.respond(frame([attack,finisher,tail])); h.poll(); h.respond(frame([attack,finisher,tail])); h.poll();
    assert.deepEqual(h.state.wins,[1,0]);
    assert.equal(h.state.visit.darts.length,3);
    assert.equal(h.state.visit.darts[0].kind,"blocked");
    assert.equal(h.state.visit.darts[1].kind,"attack");
    assert.equal(h.state.visit.darts[2].kind,"finisher-miss");
    assert.equal(localCorrection(h,1,"MISS"),true);
    h.respond(frame([attack,finisher,tail])); h.poll(); h.respond(frame([attack,finisher,tail])); h.poll();
    assert.deepEqual(h.state.wins,[0,0]); assert.equal(h.state.roundWinner,null); assert.equal(h.state.health[1],7);
    assert.equal(localCorrection(h,0,"S"+a),true);
    h.respond(frame([attack,finisher,tail])); h.poll(); h.respond(frame([attack,finisher,tail])); h.poll();
    assert.deepEqual(h.state.wins,[1,0]); assert.equal(h.state.roundWinner,0);
    assert.equal(h.events.filter(e=>e.type==="round-ko").length,1);
    assert.equal(h.events.filter(e=>e.type==="finisher-triggered").length,1);
  } finally { h.live.dispose(); }
});
test("approved same-position upstream correction succeeds only on a fresh matching snapshot; unsolicited or extra physical activity fails closed", () => {
  for (const variant of ["approved","unapproved","different-position","extra","clear"]) {
    const h=harness();
    try {
      h.respond(frame()); h.poll();
      const entry=dart("S18"); h.respond(frame([entry])); h.poll();
      if(variant!=="unapproved") {
        assert.equal(localCorrection(h,0,"D9"),true);
        h.respond(frame([entry])); h.poll();
      }
      const changed=variant==="different-position"?dart("D9",2):dart("D9");
      const next=variant==="extra"?frame([entry,dart("S5",2)]):variant==="clear"?frame([],"Takeout finished"):frame([changed]);
      h.respond(next);
      assert.equal(h.live.getStatus().status,variant==="approved"?"playing":"fault",variant);
      assert.equal(h.state.visit.darts[0].segment,variant==="approved"?"D9":"S18",variant);
      assert.equal(h.state.activePlayerIndex,0);
      assert.equal(h.events.filter(e=>e.type==="dart").length,1);
    } finally { h.live.dispose(); }
  }
});


test("manual retro pause requires an explicitly resumed unchanged physical visit", () => {
  const h=harness(), a=dart("S18"), b=dart("D9",2);
  try {
    h.respond(frame());h.poll();h.respond(frame([a]));h.poll();
    assert.equal(h.live.pauseManually(),true);
    assert.equal(h.state.status,"paused");assert.equal(h.live.getStatus().manualPaused,true);
    assert.equal(h.live.getCorrectionState(),null);
    h.respond(frame([a]));h.poll();
    assert.equal(h.live.resumeManually(),true);
    h.respond(frame([a]));h.poll();assert.equal(h.state.status,"paused");
    h.respond(frame([a]));h.poll();assert.equal(h.state.status,"active-visit");
    assert.equal(h.live.getStatus().manualPaused,false);
    h.respond(frame([a,b]));
    assert.deepEqual(h.state.visit.darts.map(d=>d.segment),["S18","D9"]);
  }finally{h.live.dispose();}
});

test("fair paired exchange may retain the same player after physically confirmed takeout without double-scoring", () => {
  const h=harness({roundMode:"exchange"});
  try {
    h.respond(frame());h.poll();
    const opener=h.state.activePlayerIndex;
    function acceptedVisit(){
      const darts=[dart("S18",1),dart("D9",2),dart("T6",3)];
      for(let i=1;i<=3;i++){h.respond(frame(darts.slice(0,i)));h.poll();}
      assert.equal(h.state.visit.darts.length,3);
      h.respond(frame(darts,"Takeout started","Takeout in progress"));h.poll();
      h.respond(frame([],"Takeout finished"));h.poll();
    }
    acceptedVisit();const reply=h.state.activePlayerIndex;assert.equal(reply,1-opener);
    const replyVisit=h.state.visit.id;
    acceptedVisit();
    assert.equal(h.state.activePlayerIndex,reply,"the responder now opens the next paired exchange");
    assert.notEqual(h.state.visit.id,replyVisit);
    assert.equal(h.state.visit.darts.length,0); assert.equal(h.live.getStatus().owner,"human");
    h.respond(frame([],"Takeout finished"));h.poll();
    assert.equal(h.state.activePlayerIndex,reply);
    h.respond(frame([dart("S18",1)]));
    assert.deepEqual(h.state.visit.darts.map(d=>d.segment),["S18"]);
  }finally{h.live.dispose();}
});
