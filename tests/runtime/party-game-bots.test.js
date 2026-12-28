import test from "node:test";
import assert from "node:assert/strict";
import { BOT_PROFILES, sampleBotDart, classifyBotPoint, botDelay, createBotTurnCoordinator } from "../../src/shared/party-games/bot-engine.js";
import { currentNativeLobbyId, nativeLobbyCandidates, localPlayer, balancedTeams, shuffleRoster } from "../../src/shared/party-games/player-roster.js";
import { createCannonClashApiClient } from "../../src/features/cannon-clash/live/api-client.js";

function seeded(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed + 0.5) / 4294967296; };
}
test("11 local bot levels calibrated across 50,000 visits each", () => {
  let previous = 0;
  for (const profile of BOT_PROFILES) {
    const random = seeded(123456);
    const scores = new Set();
    let sum = 0;
    for (let i = 0; i < 150000; i++) {
      const dart = sampleBotDart({ level: profile.level, random });
      assert.match(dart.segment, /^(MISS|[SDT](?:[1-9]|1\d|20)|[SD]25)$/);
      assert.ok(Number.isInteger(dart.score) && dart.score >= 0 && dart.score <= 60);
      scores.add(dart.score);
      sum += dart.score;
    }
    const ppr = sum / 50000;
    assert.ok(Math.abs(ppr - profile.targetPpr) <= 3, `L${profile.level}: ${ppr}`);
    assert.ok(ppr > previous);
    assert.ok(scores.size > 3);
    previous = ppr;
  }
});
test("bot geometry hits legitimate targets and speeds do not affect scoring", () => {
  assert.deepEqual(classifyBotPoint(0, -0.453), { segment: "T20", score: 60 });
  assert.deepEqual(classifyBotPoint(0, 0), { segment: "D25", score: 50 });
  assert.deepEqual(classifyBotPoint(1, 0), { segment: "MISS", score: 0 });
  for (const target of ["S1", "T19", "D20", "D25", "S25"]) {
    const result = sampleBotDart({ level: 11, target, random: () => 0.999999 });
    assert.equal(result.segment, target);
  }
  assert.equal(botDelay("fast", false, () => 0.5), 375);
  assert.equal(botDelay("realistic", false, () => 0.5), 1750);
});
test("bot coordinator scores three darts once, respects animation and cancels stale timers", () => {
  const timers = [];
  const events = [];
  let turn = { kind: "bot", key: "v1", playerId: "p1", visitId: "v1", level: 11, speed: "fast", dartIndex: 0 };
  let busy = true;
  const coordinator = createBotTurnCoordinator({
    getTurn: () => turn,
    isAnimating: () => busy,
    onDart(event) { events.push(event); turn = {...turn, dartIndex: turn.dartIndex + 1, ended: turn.dartIndex === 2}; },
    onEnd() { events.push("end"); turn = null; },
    schedule: (callback) => { timers.push(callback); return timers.length; },
    unschedule() {},
    random: seeded(7),
  });
  coordinator.sync();
  coordinator.sync();
  assert.equal(timers.length, 1);
  timers.shift()();
  assert.equal(events.length, 0);
  busy = false;
  const firstDart = timers.shift();
  firstDart();
  firstDart();
  assert.equal(events.length, 1);
  timers.shift()();
  timers.shift()();
  timers.shift()();
  assert.deepEqual(events.slice(0, 3).map((e) => e.dartIndex), [0, 1, 2]);
  assert.equal(events[3], "end");
  assert.equal(timers.length, 0);
  turn = {kind: "bot", key: "v2", playerId: "p2", visitId: "v2", level: 1, speed: "realistic", dartIndex: 0};
  coordinator.sync();
  const stale = timers.shift();
  coordinator.stop();
  coordinator.sync();
  const live = timers.shift();
  stale();
  assert.equal(events.length, 4);
  live();
  assert.equal(events.length, 5);
  coordinator.stop();
  timers.shift()();
  assert.equal(events.length, 5);
});
test("native selection requires current trusted route, strict candidate format and explicit local typing", async () => {
  const uuid = "00000000-0000-0000-0000-000000000001";
  assert.equal(currentNativeLobbyId(new URL(`https://play.autodarts.com/lobby/${uuid}`)), uuid);
  assert.equal(currentNativeLobbyId(new URL(`https://example.com/lobby/${uuid}`)), null);
  assert.equal(currentNativeLobbyId(new URL(`https://play.autodarts.com/matches/${uuid}`)), null);
  assert.equal(nativeLobbyCandidates({players:[{name:"A",remote:true}]}), null);
  assert.equal(nativeLobbyCandidates({players:[{displayName:"A"}]}), null);
  assert.deepEqual(nativeLobbyCandidates({players:[{name:"A",email:"private",token:"private"},{name:"A",cpuPPR:60}]}),
    [{name:"A",suggestedLevel:null},{name:"A",suggestedLevel:5}]);
  const roster = [localPlayer("a","A"), localPlayer("b","A","bot",11,"fast"), localPlayer("c","C")];
  assert.deepEqual(balancedTeams(roster), {blue:["a","c"],red:["b"]});
  assert.deepEqual(shuffleRoster(roster, () => 0).map((p) => p.id), ["b","c","a"]);
  assert.throws(() => localPlayer("x", "X", "bot", 12));
  const calls = [];
  const client = createCannonClashApiClient({
    getToken: () => "synthetic-token",
    fetchImpl: async (url, init) => { calls.push({url, init}); return {ok:true,json:async () => ({players:[]})}; },
  });
  assert.equal(await client.fetchLobby("../other"), null);
  assert.deepEqual(await client.fetchLobby(uuid), {players:[]});
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, `https://api.autodarts.com/gs/v0/lobbies/${uuid}`);
  assert.equal(calls[0].init.method, "GET");
  assert.equal(calls[0].init.redirect, "error");
});
