import test from "node:test";
import assert from "node:assert/strict";
import { createBoardAdapter, boardManagerUrl, RECOGNITION_STOPPED } from "../../src/shared/party-games/board-adapter.js";

const dart = (name, x = 1) => ({ segment: { name }, coords: { x, y: 1 } });
const state = (throws = [], event = "Throw detected", status = "Throw") =>
  ({ connected: true, running: true, status, event, numThrows: throws.length, throws });

function harness({ reconnectAttempts = 2 } = {}) {
  const events = [];
  const faults=[];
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
    onFault(message,code) { events.push("fault"); faults.push({message,code}); },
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
  return { adapter, events, faults, requests, pending, respond, poll,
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


test("Board Manager link uses only validated private IPv4 and fixed Home port",()=>{
  assert.equal(boardManagerUrl("192.168.1.50:3180"),"http://192.168.1.50:3180/");
  assert.equal(boardManagerUrl("10.2.3.4"),"http://10.2.3.4:3180/");
  for(const x of ["127.0.0.1","8.8.8.8","http://192.168.1.50/","192.168.1.50:80","192.168.1.50/path","192.168.01.50","192.168.1.50@evil.example","192.168.1.50?x=1",""])assert.equal(boardManagerUrl(x),null,x);
});

test("recognition-stopped reason only for explicitly connected, inactive board; fail closed before and after ready",()=>{
  for(const initial of [true,false]){const h=harness();try{if(!initial){h.respond(state());h.poll();}h.respond({connected:true,running:false,status:"stopped",event:"stopped"});assert.equal(h.faults[0].code,RECOGNITION_STOPPED);assert.deepEqual(h.events,initial?["fault"]:["ready","fault"]);assert.equal(h.pending.size,0);assert.ok(h.requests.every(r=>r.method==="GET"&&r.url.endsWith("/api/state")));}finally{h.adapter.stop();}}
  for(const raw of [{connected:false,running:false},{running:false},{connected:true,running:true,status:"stopped"},{connected:true,running:true,status:"throw"}]){const h=harness();try{h.respond(raw);assert.equal(h.faults[0].code,undefined);}finally{h.adapter.stop();}}
  const h=harness();try{h.respond(state());h.poll();h.fail();h.poll();h.respond({connected:true,running:false,status:"stopped"});assert.equal(h.faults[0].code,RECOGNITION_STOPPED);assert.deepEqual(h.events,["ready","pause","fault"]);assert.equal(h.pending.size,0);}finally{h.adapter.stop();}
});


test("manual pause waits for explicit resume and a strictly newer identical observation", () => {
  const h = harness();
  const a = dart("S18"), b = dart("D5", 2);
  try {
    assert.equal(h.adapter.pauseManual(), false);
    h.respond(state()); h.poll(); h.respond(state([a])); h.poll();
    assert.equal(h.adapter.pauseManual(), true);
    assert.deepEqual(h.events, ["ready",18,"pause"]);
    h.respond(state([a])); h.poll();
    assert.deepEqual(h.events, ["ready",18,"pause"]);
    assert.equal(h.adapter.resumeManual(), true);
    assert.equal(h.adapter.resumeManual(), false);
    h.respond(state([a])); h.poll(); // response initiated before resume
    assert.deepEqual(h.events, ["ready",18,"pause"]);
    h.respond(state([a])); h.poll();
    assert.deepEqual(h.events, ["ready",18,"pause","resume"]);
    h.respond(state([a,b]));
    assert.deepEqual(h.events, ["ready",18,"pause","resume",10]);
  } finally { h.adapter.stop(); }
});
test("manual pause is fail-closed for a changed dart, takeout, recognition loss or transport gap", () => {
  const a=dart("S18");
  for (const change of [state([dart("D9")]), state([a,dart("S1",2)]), state([],"Takeout finished"), {connected:true,running:false,status:"stopped"},null]) {
    const h=harness();
    try {
      h.respond(state()); h.poll(); h.respond(state([a])); h.poll();
      assert.equal(h.adapter.pauseManual(),true);
      if (change) h.respond(change); else h.fail();
      assert.deepEqual(h.events,["ready",18,"pause","fault"]);
      assert.equal(h.adapter.resumeManual(),false);
      assert.equal(h.pending.size,0);
    } finally { h.adapter.stop(); }
  }
});
