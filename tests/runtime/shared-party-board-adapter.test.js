import test from "node:test";
import assert from "node:assert/strict";
import { createBoardAdapter } from "../../src/shared/party-games/board-adapter.js";

const dart = (name, x = 1) => ({ segment: { name }, coords: { x, y: 1 } });
const state = (throws = [], event = "Throw detected", status = "Throw") =>
  ({ connected: true, running: true, status, event, numThrows: throws.length, throws });

function harness({ reconnectAttempts = 2 } = {}) {
  const events = [];
  const requests = [];
  const pending = new Map();
  let sequence = 0;
  const adapter = createBoardAdapter({
    input: "192.168.1.2", reconnectAttempts,
    gmRequest(options) { requests.push(options); return { abort() {} }; },
    schedule(callback) { pending.set(++sequence, callback); return sequence; },
    unschedule(id) { pending.delete(id); },
    onReady() { events.push("ready"); },
    onDart(score) { events.push(score); },
    onTakeout() { events.push("next"); },
    onPause() { events.push("pause"); },
    onResume() { events.push("resume"); },
    onFault() { events.push("fault"); },
  });
  function respond(raw) {
    const request = requests.at(-1);
    request.onload({ status: 200, finalUrl: request.url, responseText: JSON.stringify(raw) });
  }
  function poll() {
    const [id, callback] = pending.entries().next().value;
    pending.delete(id);
    callback();
  }
  adapter.start();
  return { adapter, events, requests, pending, respond, poll,
    fail() { requests.at(-1).onerror(); } };
}

test("shared adapter resumes only an identical snapshot and keeps accepted darts exactly once", () => {
  const h = harness();
  const a = dart("S18"), b = dart("S18", 2), c = dart("D5", 3);
  try {
    h.respond(state()); h.poll();
    h.respond(state([a])); h.poll();
    h.fail(); h.poll();
    h.respond(state([a])); h.poll();
    h.respond(state([a, b])); h.poll();
    h.respond(state([a, b, c], "Throw detected", "Takeout")); h.poll();
    h.respond(state([a, b, c], "Takeout detected", "Takeout in progress")); h.poll();
    h.respond(state([], "Takeout finished")); h.poll();
    h.respond(state([], "Takeout finished"));
    assert.deepEqual(h.events, ["ready", 18, "pause", "resume", 18, 10, "next"]);
  } finally { h.adapter.stop(); }
});

test("recovery does not infer extra darts, a correction or a missed takeout", () => {
  const a = dart("T20");
  for (const changed of [state([a, dart("S1", 2)]), state([dart("S20")]), state([], "Takeout finished"),
    state([a], "Takeout started", "Takeout in progress")]) {
    const h = harness();
    try {
      h.respond(state()); h.poll();
      h.respond(state([a])); h.poll();
      h.fail(); h.poll();
      h.respond(changed);
      assert.deepEqual(h.events, ["ready", 60, "pause", "fault"]);
      assert.equal(h.pending.size, 0);
      h.respond(state([a]));
      assert.deepEqual(h.events, ["ready", 60, "pause", "fault"]);
    } finally { h.adapter.stop(); }
  }
});

test("transport retry budget is bounded; fault stops polling without scoring", () => {
  const h = harness();
  try {
    h.respond(state()); h.poll();
    h.fail(); h.poll();
    h.fail(); h.poll();
    h.fail();
    assert.deepEqual(h.events, ["ready", "pause", "fault"]);
    assert.equal(h.pending.size, 0);
    assert.equal(h.requests.length, 4);
  } finally { h.adapter.stop(); }
});

test("security and invalid snapshot faults do not enter retry; default remains fail-stop", () => {
  for (const response of [{status:403}, { status:200, finalUrl:"http://8.8.8.8/api/state" },
    { status:200, responseText:"not JSON" }, {status:200, responseText:JSON.stringify({...state(),connected:false})}]) {
    const h = harness();
    try {
      h.respond(state()); h.poll();
      h.requests.at(-1).onload(response);
      assert.deepEqual(h.events, ["ready", "fault"]);
      assert.equal(h.pending.size, 0);
    } finally { h.adapter.stop(); }
  }
  const h = harness({ reconnectAttempts: 0 });
  try {
    h.respond(state()); h.poll(); h.fail();
    assert.deepEqual(h.events, ["ready", "fault"]);
    assert.equal(h.pending.size, 0);
  } finally { h.adapter.stop(); }
});

test("stop during pause cancels retries and ignores stale callbacks", () => {
  const h = harness();
  h.respond(state()); h.poll(); h.fail();
  h.adapter.stop();
  h.respond(state([dart("S20")]));
  assert.deepEqual(h.events, ["ready", "pause"]);
  assert.equal(h.pending.size, 0);
});
