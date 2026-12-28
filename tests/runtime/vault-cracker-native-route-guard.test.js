import test from "node:test";
import assert from "node:assert/strict";
import { isNativeGameActive, isNativeRouteBlocked, observeNativeGameRoute } from "../../src/features/vault-cracker/live/native-route-guard.js";
import { FakeDocument, createFakeWindow } from "./fake-dom.js";

const origin = "https://play.autodarts.com";
const uuid = "12345678-1234-1234-1234-123456789abc";
const location = (path) => new URL(`${origin}${path}`);

test("trusted native match detail route blocks, match index and unrelated lookalikes do not", () => {
  for (const path of [`/matches/${uuid}`, "/matches/modern-match", `/matches/${uuid}/details`]) {
    assert.equal(isNativeGameActive(location(path)), true);
    assert.equal(isNativeRouteBlocked(location(path)), true);
  }
  for (const path of ["/matches", "/matches/", "/match/unknown", "/matches-other/unknown", "/lobbies", "/"]){
    assert.equal(isNativeGameActive(location(path)), false);
    assert.equal(isNativeRouteBlocked(location(path)), false);
  }
  assert.equal(isNativeGameActive(new URL(`https://unrelated.invalid/matches/${uuid}`)), false);
  assert.equal(isNativeGameActive(location(`/lobby/${uuid}`)), false);
  assert.equal(isNativeRouteBlocked(location(`/lobby/${uuid}`)), true);
  assert.equal(isNativeRouteBlocked(location("/lobby/not-a-uuid")), false);
});

test("observer synchronously detects native route via push/replace, deduplicates and restores on teardown", () => {
  const windowRef = createFakeWindow({ documentRef: new FakeDocument(), href: `${origin}/lobbies` });
  let timerCallback = null;
  let cancelled = false;
  windowRef.setInterval = (callback, ms) => { assert.equal(ms, 250); timerCallback = callback; return 42; };
  windowRef.clearInterval = (id) => { assert.equal(id, 42); cancelled = true; };
  const originalPush = windowRef.history.pushState;
  const originalReplace = windowRef.history.replaceState;
  const states = [];
  const stop = observeNativeGameRoute({ windowRef, onChange: (state) => states.push(state) });
  assert.equal(states.at(-1).blocked, false);
  windowRef.history.pushState(null, "", `/matches/${uuid}`);
  assert.equal(states.at(-1).match, true);
  assert.equal(states.length, 2);
  windowRef.history.replaceState(null, "", `/matches/${uuid}?tab=score`);
  assert.equal(states.length, 2);
  windowRef.history.replaceState(null, "", `/lobby/${uuid}`);
  assert.equal(states.at(-1).lobbyId, uuid);
  windowRef.location.pathname = "/lobbies";
  windowRef.dispatchEvent({ type: "popstate" });
  assert.equal(states.at(-1).blocked, false);
  windowRef.location.pathname = `/matches/${uuid}`;
  timerCallback();
  assert.equal(states.at(-1).blocked, true);
  stop(); stop();
  assert.equal(cancelled, true);
  assert.equal(windowRef.history.pushState, originalPush);
  assert.equal(windowRef.history.replaceState, originalReplace);
  const count = states.length;
  windowRef.history.pushState(null, "", "/lobbies");
  timerCallback();
  windowRef.dispatchEvent({ type: "popstate" });
  assert.equal(states.length, count);
});

test("observer preserves another feature's later History wrapper and disables its own callback", () => {
  const windowRef = createFakeWindow({ documentRef: new FakeDocument(), href: `${origin}/lobbies` });
  windowRef.setInterval = () => 1;
  windowRef.clearInterval = () => {};
  const states = [];
  const stop = observeNativeGameRoute({ windowRef, onChange: (state) => states.push(state) });
  const ours = windowRef.history.pushState;
  const other = function (...args) { return Reflect.apply(ours, this, args); };
  windowRef.history.pushState = other;
  stop();
  assert.equal(windowRef.history.pushState, other);
  windowRef.history.pushState(null, "", `/matches/${uuid}`);
  assert.equal(states.length, 1);
});
