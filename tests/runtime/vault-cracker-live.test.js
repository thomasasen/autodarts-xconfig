import test from "node:test";
import assert from "node:assert/strict";
import { createVaultCrackerState, tickVaultCracker } from "../../src/domain/vault-cracker-rules.js";
import { arcadeHighlightEntries } from "../../src/shared/party-games/arcade-highlights.js";
import { createVaultCrackerLiveController } from "../../src/features/vault-cracker/live/board-controller.js";

const human = (id = "alice") => ({ id, name: id, kind: "human" });
const bot = (id = "bot", speed = "fast") => ({ id, name: id, kind: "bot", botLevel: 11, speed });
const dart = (name, x = 1) => ({ segment: { name }, coords: { x, y: 1 } });
const frame = (throws = [], event = "Throw detected", status = "Throw") =>
  ({ connected: true, running: true, status, event, numThrows: throws.length, throws });

function harness({ players = [human(), human("ben")], mode = "collab", clockMs = 300_000, codes = [21, 22, 23, 24, 25] } = {}) {
  let state = createVaultCrackerState({ players, mode, difficulty: "easy", codes, clockMs });
  let now = 0;
  const events = [], notices = [], requests = [], pending = new Map();
  let sequence = 0;
  const live = createVaultCrackerLiveController({ input: "192.168.1.2", getState: () => state,
    apply(result) { state = result.state; events.push(...result.events); },
    now: () => now, random: () => 0.99, onNotice: (message) => notices.push(message),
    gmRequest(options) { requests.push(options); return { abort() {} }; },
    schedule(callback, delay) { pending.set(++sequence, { callback, delay }); return sequence; },
    unschedule(id) { pending.delete(id); },
  });
  function respond(raw) {
    const request = requests.at(-1);
    request.onload({ status: 200, finalUrl: request.url, responseText: JSON.stringify(raw) });
  }
  function poll() {
    const job = [...pending.entries()].find(([, item]) => item.delay === 500);
    assert.ok(job, "expected scheduled board polling");
    pending.delete(job[0]); job[1].callback();
  }
  function botTick() {
    const job = [...pending.entries()].find(([, item]) => item.delay !== 500);
    assert.ok(job, "expected scheduled bot action");
    pending.delete(job[0]); now += job[1].delay; job[1].callback();
  }
  live.start();
  return { live, events, notices, requests, pending, respond, poll, botTick,
    get state() { return state; },
    setFixture(next) { state = { ...next, lastNow: now }; },
    fail() { requests.at(-1).onerror(); },
    advance(ms) { now += ms; const result = tickVaultCracker(state, now); state = result.state; events.push(...result.events); live.sync(); },
  };
}

test("live mode waits for empty start; one physical score per identity; bust leftovers tracked not scored", () => {
  const h = harness();
  try {
    h.respond(frame([dart("S20")])); h.poll();
    assert.equal(h.state.status, "ready");
    h.respond(frame([], "Takeout finished")); h.poll();
    assert.equal(h.state.status, "playing");
    const a = dart("T20"), b = dart("S1", 2), c = dart("S20", 3);
    h.respond(frame([a])); h.poll();
    h.respond(frame([a])); h.poll();
    h.respond(frame([a, b])); h.poll();
    h.respond(frame([a, b, c], "Throw detected", "Takeout")); h.poll();
    assert.equal(h.state.visit.busted, true);
    assert.deepEqual(h.state.visit.darts, [{ score: 60, scored: true }, { score: 1, scored: false }, { score: 20, scored: false }]);
    assert.equal(h.state.activePlayerId, "alice");
    h.respond(frame([a, b, c], "Takeout started", "Takeout in progress")); h.poll();
    h.respond(frame([], "Takeout finished")); h.poll();
    h.respond(frame([], "Takeout finished"));
    assert.equal(h.state.activePlayerId, "ben");
    assert.equal(h.state.visit.id, 2);
    assert.equal(h.events.filter((e) => e.type === "turnChanged").length, 1);
  } finally { h.live.dispose(); }
});

test("live recovery freezes clock, preserves accepted state, and never scores a changed recovery snapshot", () => {
  const h = harness();
  const a = dart("S20"), b = dart("S1", 2);
  try {
    h.respond(frame()); h.poll(); h.advance(1000);
    h.respond(frame([a])); h.poll(); h.fail();
    assert.equal(h.state.status, "paused");
    const remaining = h.state.vaults.shared.remainingMs;
    h.advance(2000); assert.equal(h.state.vaults.shared.remainingMs, remaining);
    h.poll(); h.respond(frame([a])); h.poll();
    assert.equal(h.state.status, "playing");
    assert.equal(h.state.visit.darts.length, 1);
    h.fail(); h.poll(); h.respond(frame([a, b]));
    assert.equal(h.live.getStatus().status, "fault");
    assert.equal(h.state.status, "paused");
    assert.equal(h.state.visit.darts.length, 1);
    assert.equal(h.pending.size, 0);
  } finally { h.live.dispose(); }
});

test("human takeout starts bot only when clear; bot internally ends and next human requires a fresh empty frame", () => {
  const h = harness({ players: [human(), bot(), human("ben")] });
  try {
    h.respond(frame()); h.poll();
    h.respond(frame([dart("S1")])); h.poll();
    h.respond(frame([], "Takeout finished"));
    assert.equal(h.state.activePlayerId, "bot");
    assert.equal(h.live.getStatus().owner, "bot");
    for (let i = 0; i < 5 && h.live.getStatus().owner === "bot"; i += 1) h.botTick();
    assert.equal(h.live.getStatus().owner, "handoff");
    assert.equal(h.state.activePlayerId, "ben");
    h.poll(); h.respond(frame([], "Takeout finished"));
    assert.equal(h.live.getStatus().owner, "human");
    assert.equal(h.state.visit.darts.length, 0);
    h.poll(); h.respond(frame([dart("S20")]));
    assert.equal(h.state.visit.darts.length, 1);
  } finally { h.live.dispose(); }
});

test("unexpected physical activity during bot visit pauses and cancels all remaining bot callbacks", () => {
  const h = harness({ players: [bot("bot", "realistic"), human()] });
  try {
    h.respond(frame()); h.poll();
    const stale = [...h.pending.values()].map(({ callback }) => callback);
    h.respond(frame([dart("S20")]));
    assert.equal(h.state.status, "paused");
    assert.equal(h.state.visit.darts.length, 0);
    assert.equal(h.live.getStatus().status, "fault");
    assert.equal(h.pending.size, 0);
    stale.forEach((callback) => callback());
    assert.equal(h.state.visit.darts.length, 0);
  } finally { h.live.dispose(); }
});

test("battle zero-dart timeout waits for fresh empty snapshots, not stale in-flight evidence", () => {
  const h = harness({ mode: "battle", clockMs: 10 });
  try {
    h.respond(frame()); h.poll(); // issued before timeout
    h.advance(11);
    assert.equal(h.state.activePlayerId, "alice");
    assert.equal(h.state.vaults.alice.status, "timed-out");
    h.respond(frame()); h.poll(); // old response cannot confirm emptiness
    assert.equal(h.state.activePlayerId, "alice");
    h.respond(frame()); h.poll(); // first fresh response
    assert.equal(h.state.activePlayerId, "alice");
    h.respond(frame());          // second fresh response
    assert.equal(h.state.activePlayerId, "ben");
    assert.equal(h.state.vaults.ben.remainingMs, 10);
    h.live.pause();
    assert.equal(h.state.status, "paused");
    assert.equal(h.pending.size, 0);
    h.live.quit();
    assert.equal(h.state.status, "quit");
  } finally { h.live.dispose(); }
});

test("delayed physical S20 after 10ms timeout belongs to expired player, not p2", () => {
  for (const oneFreshEmpty of [false, true]) {
    const h = harness({ mode: "battle", clockMs: 10 });
    try {
      h.respond(frame()); h.poll();
      h.advance(11);
      if (oneFreshEmpty) { h.respond(frame()); h.poll(); h.respond(frame()); h.poll(); }
      assert.equal(h.state.activePlayerId, "alice");
      const a = dart("S20");
      h.respond(frame([a])); h.poll();
      assert.equal(h.state.activePlayerId, "alice");
      assert.deepEqual(h.state.visit.darts, [{ score: 20, scored: false }]);
      assert.equal(h.state.vaults.ben.codeIndex, 0);
      assert.equal(h.state.vaults.ben.remainingMs, 10);
      h.respond(frame([a], "Takeout started", "Takeout in progress")); h.poll();
      h.respond(frame([], "Takeout finished"));
      assert.equal(h.state.activePlayerId, "ben");
      assert.equal(h.state.visit.darts.length, 0);
      assert.equal(h.state.vaults.ben.codeIndex, 0);
    } finally { h.live.dispose(); }
  }
});

test("battle clock for next player cannot run during delayed bot-to-human transition", () => {
  const h = harness({ mode: "battle", players: [bot(), human()], clockMs: 2000 });
  try {
    h.respond(frame()); h.poll(); // pending board read before bot handoff
    for (let i = 0; i < 5 && h.live.getStatus().owner === "bot"; i += 1) h.botTick();
    assert.equal(h.live.getStatus().owner, "handoff");
    assert.equal(h.state.activePlayerId, "alice");
    assert.equal(h.state.status, "paused");
    assert.equal(h.state.vaults.alice.remainingMs, 2000);
    h.advance(3000);
    h.respond(frame()); h.poll(); // old response does not release handoff
    assert.equal(h.live.getStatus().owner, "handoff");
    assert.equal(h.state.vaults.alice.remainingMs, 2000);
    h.advance(5000);
    h.respond(frame());
    assert.equal(h.live.getStatus().owner, "human");
    assert.equal(h.state.status, "playing");
    assert.equal(h.state.vaults.alice.remainingMs, 2000);
    h.advance(250);
    assert.equal(h.state.vaults.alice.remainingMs, 1750);
  } finally { h.live.dispose(); }
});

test("ambiguous takeout with no observed dart after timeout fails paused", () => {
  const h = harness({ mode: "battle", clockMs: 10 });
  try {
    h.respond(frame()); h.advance(11); h.poll();
    h.respond(frame([], "Takeout finished"));
    assert.equal(h.live.getStatus().status, "fault");
    assert.equal(h.state.activePlayerId, "alice");
    assert.equal(h.state.status, "paused");
    assert.equal(h.pending.size, 0);
  } finally { h.live.dispose(); }
});

test("all-bot physical game fails before opening a board request", () => {
  const h = harness({ players: [bot()] });
  try {
    assert.equal(h.live.getStatus().status, "fault");
    assert.equal(h.requests.length, 0);
    assert.equal(h.state.status, "ready");
  } finally { h.live.dispose(); }
});


const clinchCodes=[21,22,24,25,26];
function physicalVisit(h,names) {
  const darts=[];
  for(const name of names){darts.push(dart(name,darts.length+1));h.respond(frame([...darts]));h.poll();}
  h.respond(frame([],"Takeout finished"));h.poll();
}

test("live incomplete early winner remains pending through late physical darts and only finalizes clear",()=>{
 const h=harness({mode:"battle",clockMs:1000,codes:clinchCodes});
 try {
  h.respond(frame());h.poll();
  physicalVisit(h,["T7","D11","T8"]);
  physicalVisit(h,["T7","D11","T8"]);
  assert.equal(h.state.activePlayerId,"alice");
  h.advance(1000);
  assert.equal(h.state.vaults.alice.status,"timed-out");
  assert.equal(h.state.pendingResult,null);
  h.respond(frame());h.poll();h.respond(frame());h.poll();h.respond(frame());h.poll();
  assert.equal(h.state.activePlayerId,"ben");
  const a=dart("S25"),b=dart("D13",2);
  h.respond(frame([a]));h.poll();
  assert.equal(h.state.status,"playing");
  assert.equal(h.live.getStatus().owner,"human");
  assert.equal(h.state.pendingResult.reason,"clinchedMostCodes");
  assert.equal(h.state.vaults.ben.codeIndex,4);
  const remaining=h.state.vaults.ben.remainingMs;
  h.advance(500);
  assert.equal(h.state.vaults.ben.remainingMs,remaining);
  h.respond(frame([a,b]));h.poll();
  assert.equal(h.state.visit.darts.at(-1).scored,false);
  assert.equal(h.state.vaults.ben.codeIndex,4);
  h.respond(frame([],"Takeout finished"));
  assert.equal(h.state.status,"finished");
  assert.equal(h.state.result.reason,"clinchedMostCodes");
  assert.deepEqual(h.state.result.winnerIds,["ben"]);
  assert.equal(h.live.getStatus().status,"finished");
  assert.equal(h.events.filter(e=>e.type==="gameFinished").length,1);
 } finally {h.live.dispose();}
});

test("live completed winner becomes certain without a dart but waits two fresh observations or late-dart takeout",()=>{
 const h=harness({mode:"battle",clockMs:1000,codes:clinchCodes});
 try{
  h.respond(frame());h.poll();
  h.advance(20);physicalVisit(h,["T7","D11","T8"]);
  h.advance(10);physicalVisit(h,["MISS"]);
  h.advance(20);physicalVisit(h,["S25","D13"]);
  assert.equal(h.state.vaults.alice.status,"cracked");
  assert.equal(h.state.vaults.alice.elapsedMs,40);
  assert.equal(h.state.activePlayerId,"ben");
  h.advance(30); // 40ms == completed winner, cannot clinch
  assert.equal(h.state.pendingResult,null);
  h.advance(1);
  assert.equal(h.state.pendingResult.reason,"clinchedFastestCrack");
  assert.equal(h.state.status,"playing");
  assert.equal(h.state.visit.darts.length,0);
  h.respond(frame());h.poll(); // first request was already in flight
  assert.equal(h.state.status,"playing");
  h.respond(frame());h.poll();
  assert.equal(h.state.status,"playing"); // one fresh empty snapshot
  const late=dart("T7");
  h.respond(frame([late]));h.poll();
  assert.equal(h.state.activePlayerId,"ben");
  assert.equal(h.state.visit.darts[0].scored,false);
  h.respond(frame([],"Takeout finished"));
  assert.equal(h.state.status,"finished");
  assert.deepEqual(h.state.result.winnerIds,["alice"]);
  assert.equal(h.state.result.reason,"clinchedFastestCrack");
  assert.equal(h.state.vaults.ben.codeIndex,0);
 }finally{h.live.dispose();}
});

test("live clinched bot result awaits newly verified empty board before stopping transport",()=>{
 const h=harness({players:[human(),bot()],mode:"battle",clockMs:60000,codes:clinchCodes});
 try{
  h.respond(frame());h.poll();
  physicalVisit(h,["T7","D11","T8"]);
  assert.equal(h.live.getStatus().owner,"bot");
  for(let i=0;i<3;i++)h.botTick();
  assert.equal(h.state.vaults.bot.codeIndex,3);
  h.botTick(); // internal end, physical handoff
  assert.equal(h.live.getStatus().owner,"handoff");
  h.respond(frame());h.poll();h.respond(frame());h.poll();
  assert.equal(h.state.activePlayerId,"alice");assert.equal(h.live.getStatus().owner,"human");assert.equal(h.state.status,"playing");
  h.advance(60000);h.respond(frame());h.poll();h.respond(frame());h.poll();h.respond(frame());h.poll();
  assert.equal(h.state.activePlayerId,"bot");
  for(let i=0;i<3&&!h.state.pendingResult;i++)h.botTick(); // opens fourth, clinched
  assert.equal(h.state.vaults.bot.codeIndex,4);
  assert.equal(h.state.pendingResult.reason,"clinchedMostCodes");
  assert.equal(h.state.status,"playing");
  h.botTick(); // internal end must not finalize on stale empty evidence
  assert.equal(h.live.getStatus().owner,"handoff");
  assert.equal(h.state.status,"playing");
  h.respond(frame());h.poll();
  assert.equal(h.state.status,"playing"); // request predates handoff
  h.respond(frame());
  assert.equal(h.state.status,"finished");
  assert.equal(h.state.result.reason,"clinchedMostCodes");
  assert.equal(h.live.getStatus().status,"finished");
 }finally{h.live.dispose();}
});


test("bot end callback crossing a completed rival time freezes result and awaits fresh empty proof",()=>{
 const h=harness({players:[human(),bot()],mode:"battle",clockMs:20000,codes:clinchCodes});
 try {
  h.respond(frame());h.poll();
  physicalVisit(h,["S1"]);
  assert.equal(h.live.getStatus().owner,"bot");
  // The completed human needed 10000ms; bot has used 6000ms.
  // Fixed scored 6000ms takeout (not its ~497ms playback) proves the result.
  const s=h.state;
  h.setFixture({...s,vaults:{alice:{status:"cracked",codeIndex:5,elapsedMs:10000,remainingMs:10000},
    bot:{status:"active",codeIndex:2,elapsedMs:6000,remainingMs:14000}},
    visit:{...s.visit,ended:true,darts:[{score:0,scored:true},{score:0,scored:true},{score:0,scored:true}]}});
  h.botTick();
  assert.equal(h.state.status,"playing");
  assert.equal(h.state.pendingResult.reason,"clinchedFastestCrack");
  assert.ok(h.state.vaults.bot.elapsedMs===12000);
  assert.equal(h.live.getStatus().owner,"handoff");
  h.respond(frame());h.poll();
  assert.equal(h.state.status,"playing");
  h.respond(frame());
  assert.equal(h.state.status,"finished");
  assert.deepEqual(h.state.result.winnerIds,["alice"]);
 }finally{h.live.dispose();}
});


test("manual vault pause freezes timer and darts; resume requires a fresh unchanged board", () => {
  const h=harness(); const a=dart("S1"), b=dart("S2",2);
  try {
    h.respond(frame()); h.poll(); h.respond(frame([a])); h.poll();
    assert.equal(h.live.pauseManually(),true); assert.equal(h.state.status,"paused");
    assert.equal(h.live.getStatus().manualPaused,true);
    const paused=getActiveTime(h.state);
    h.advance(5000); h.respond(frame([a])); h.poll();
    assert.equal(getActiveTime(h.state),paused);
    assert.equal(h.live.resumeManually(),true);
    h.respond(frame([a])); h.poll();
    assert.equal(h.state.status,"paused");
    h.respond(frame([a])); h.poll(); assert.equal(h.state.status,"playing");
    assert.equal(h.live.getStatus().manualPaused,false);
    h.respond(frame([a,b])); assert.deepEqual(h.state.visit.darts.map(d=>d.score),[1,2]);
  } finally {h.live.dispose();}
});
function getActiveTime(state){ return state.vaults[state.mode==="collab"?"shared":state.activePlayerId]?.remainingMs ?? Object.values(state.vaults)[0].remainingMs; }


// Vault's existing fail-stop contract does not silently re-score changed physical
// snapshots. A disputed last code in an unfinished Battle is never a highlight.
test("changed physical dart that opened the fifth code faults with no optional highlight",()=>{
  const h=harness({mode:"battle",codes:[40,42,45,48,50]});
  try {
    h.respond(frame());h.poll();
    const active=h.state.activePlayerId;
    h.setFixture({...h.state,vaults:{...h.state.vaults,[active]:{...h.state.vaults[active],codeIndex:4}}});
    h.respond(frame([dart("D25")]));h.poll();
    assert.equal(h.state.vaults[active].status,"cracked");assert.equal(h.state.vaults[active].crackedBy,active);
    assert.equal(h.state.status,"playing");assert.deepEqual(arcadeHighlightEntries("vault",h.state),[]);
    h.respond(frame([dart("S25")]));
    assert.equal(h.live.getStatus().status,"fault");assert.equal(h.state.status,"paused");
    assert.deepEqual(arcadeHighlightEntries("vault",h.state),[]);
  } finally { h.live.dispose(); }
});


test("real board bot callbacks have equal scored time in both speeds and handoff delays never charge new human",()=>{
 for(const mode of ["collab","battle"]){
  const run=speed=>{const h=harness({players:[bot("bot",speed),human()],mode,clockMs:120000});try{
   h.respond(frame());h.poll();for(let i=0;i<6&&h.live.getStatus().owner==="bot";i++)h.botTick();
   assert.equal(h.live.getStatus().owner,"handoff");const before=mode==="collab"?h.state.vaults.shared:h.state.vaults.bot;
   const snapshot={elapsed:before.elapsedMs,code:before.codeIndex,remaining:before.remainingMs,scored:h.events.filter(e=>e.type==="dartScored").map(e=>e.score)};
   assert.equal(snapshot.elapsed,8000*snapshot.scored.length+6000);assert.equal(h.state.status,"paused");
   h.advance(60000);h.respond(frame());h.poll();h.advance(5000);h.respond(frame());
   assert.equal(h.live.getStatus().owner,"human");assert.equal(h.state.status,"playing");const humanVault=mode==="collab"?h.state.vaults.shared:h.state.vaults.alice;
   const humanTime=humanVault.elapsedMs;assert.equal(humanTime,mode==="collab"?snapshot.elapsed:0);
   h.advance(250);assert.equal((mode==="collab"?h.state.vaults.shared:h.state.vaults.alice).elapsedMs,humanTime+250);return snapshot;
  }finally{h.live.dispose();}};
  assert.deepEqual(run("fast"),run("realistic"));
 }
});
