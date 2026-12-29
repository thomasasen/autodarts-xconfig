import test from "node:test";
import assert from "node:assert/strict";
import { createVaultCrackerAudio, renderVaultCrackerCueBuffers } from "../../src/features/vault-cracker/audio.js";

function fixture({ blocked = false } = {}) {
  const starts = [], nodes = [], gains = [], buffers = [], contexts = [];
  const storage = new Map();
  let resumeBlocked = blocked;
  class AudioContext {
    state = "suspended";
    currentTime = 8;
    sampleRate = 8000;
    destination = {};
    constructor() { contexts.push(this); }
    async resume() {
      if (resumeBlocked) throw Error("User activation required");
      this.state = "running";
    }
    async close() { this.state = "closed"; }
    createGain() {
      const gain = { gain: { value: 1 }, released: false, connect() {}, disconnect() { gain.released = true; } };
      gains.push(gain);
      return gain;
    }
    createBuffer(channels, length, sampleRate) {
      assert.equal(channels, 1);
      const samples = new Float32Array(length);
      const buffer = { duration: length / sampleRate, samples, getChannelData: () => samples };
      buffers.push(buffer);
      return buffer;
    }
    createBufferSource() {
      const node = { stopped: false, released: false, connect() {}, disconnect() { node.released = true; },
        start(at) { starts.push({ at, duration: node.buffer.duration }); }, stop() { node.stopped = true; } };
      nodes.push(node);
      return node;
    }
  }
  return { windowRef: { AudioContext, localStorage: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) } },
    starts, nodes, gains, buffers, contexts, storage, unblock: () => { resumeBlocked = false; } };
}

test("original sound buffers are bounded, deterministic and distinct; scores do not replay", async () => {
  const f = fixture();
  const audio = createVaultCrackerAudio(f.windowRef);
  audio.handle({ type: "dartScored", score: 20, sequence: 1 });
  assert.equal(f.contexts.length, 0, "no context before a gesture");
  assert.equal(await audio.unlock(), true);
  assert.ok(f.buffers.length >= 8);
  assert.ok(f.buffers.every((buffer) => buffer.duration < 1 && buffer.samples.some((sample) => sample !== 0) &&
    buffer.samples.every((sample) => Number.isFinite(sample) && Math.abs(sample) <= 1)));
  const second = fixture();
  await createVaultCrackerAudio(second.windowRef).unlock();
  f.buffers.forEach((buffer, index) => assert.deepEqual(buffer.samples, second.buffers[index].samples));
  audio.handle({ type: "dartScored", score: 20, sequence: 1 });
  assert.equal(f.starts.length, 0, "locked cue must not replay");
  audio.handle({ type: "dartScored", score: 0, sequence: 2 });
  audio.handle({ type: "dartScored", score: 20, sequence: 3 });
  audio.handle({ type: "codeOpened", sequence: 4 });
  assert.equal(f.starts.length, 3);
  assert.equal(new Set(f.starts.map((entry) => entry.duration)).size, 3);
  assert.ok(f.nodes.slice(0, 2).every((node) => node.stopped && node.released));
  audio.handle({ type: "codeOpened", sequence: 4 });
  audio.handle({ type: "dartTracked", score: 20, sequence: 5 });
  assert.equal(f.starts.length, 4, "unscored physical dart has its own neutral cue; duplicate remains silent");
  audio.handle({ type: "visitEnded", reason: "bust", sequence: 6 });
  audio.handle({ type: "gameFinished", result: { reason: "cracked" }, sequence: 7 });
  assert.equal(f.starts.length, 6);
  assert.ok(f.starts.every((entry) => entry.at === 8));
  audio.dispose();
});

test("countdown warns at most once per clock threshold and never catches up a blocked cue", async () => {
  const f = fixture({ blocked: true });
  const audio = createVaultCrackerAudio(f.windowRef);
  assert.equal(await audio.unlock(), false);
  const state = { status: "playing", mode: "battle", activePlayerId: "a", vaults: {
    a: { status: "active", remainingMs: 30000 }, b: { status: "active", remainingMs: 30000 },
  } };
  audio.updateCountdown(state);
  audio.handle({ type: "dartScored", sequence: 1, score: 20 });
  f.unblock();
  assert.equal(await audio.unlock(), true);
  audio.updateCountdown(state);
  audio.handle({ type: "dartScored", sequence: 1, score: 20 });
  assert.equal(f.starts.length, 0);
  state.activePlayerId = "b";
  audio.updateCountdown(state);
  audio.updateCountdown(state);
  assert.equal(f.starts.length, 1);
  f.nodes.at(-1).onended();
  state.vaults.b.remainingMs = 9900;
  audio.updateCountdown(state);
  state.vaults.b.remainingMs = 9300;
  audio.updateCountdown(state);
  assert.equal(f.starts.length, 2);
  f.nodes.at(-1).onended();
  state.status = "paused";
  state.vaults.b.remainingMs = 4000;
  audio.updateCountdown(state);
  assert.equal(f.starts.length, 2);
  state.status = "playing";
  audio.updateCountdown(state);
  assert.equal(f.starts.length, 3);
  state.vaults.b.remainingMs = 0;
  audio.updateCountdown(state);
  assert.equal(f.starts.length, 3, "timeout event handles terminal alarm");
  audio.handle({ type: "gameReset", sequence: 2 });
  state.vaults.b.remainingMs = 30000;
  audio.updateCountdown(state);
  assert.equal(f.starts.length, 4, "new game may warn at same threshold");
  audio.dispose();
});

test("mute, volume, voice cap, lifecycle and storage are isolated to Vault Cracker", async () => {
  const f = fixture();
  const audio = createVaultCrackerAudio(f.windowRef);
  await audio.unlock();
  for (let sequence = 1; sequence <= 5; sequence += 1) audio.handle({ type: "dartScored", score: 20, sequence });
  assert.equal(f.starts.length, 5);
  assert.equal(f.nodes.filter((node) => !node.stopped).length, 1);
  audio.update({ volume: 0.35, muted: true });
  assert.ok(f.nodes.every((node) => node.stopped && node.released));
  assert.ok(f.gains.slice(1).every((gain) => gain.released));
  assert.deepEqual(createVaultCrackerAudio(f.windowRef).getPreferences(), { muted: true, volume: 0.35 });
  assert.deepEqual([...f.storage.keys()], ["autodarts-xconfig.vault-cracker.audio"]);
  audio.handle({ type: "turnChanged", sequence: 6 });
  audio.update({ muted: false, volume: 2 });
  assert.deepEqual(audio.getPreferences(), { muted: false, volume: 1 });
  audio.handle({ type: "turnChanged", sequence: 6 });
  assert.equal(f.starts.length, 5, "muted events are consumed");
  audio.handle({ type: "vaultCracked", sequence: 7 });
  assert.equal(f.starts.length, 6);
  audio.handle({ type: "gamePaused", sequence: 8 });
  assert.ok(f.nodes.at(-1).stopped);
  audio.dispose();
  assert.equal(await audio.unlock(), false);
  assert.equal(f.contexts[0].state, "closed");
  audio.handle({ type: "vaultCracked", sequence: 9 });
  assert.equal(f.starts.length, 6);
});

test("missing audio or denied storage never interferes with gameplay", async () => {
  const audio = createVaultCrackerAudio({ localStorage: { getItem() { throw Error("denied"); }, setItem() { throw Error("denied"); } } });
  assert.equal(await audio.unlock(), false);
  audio.handle({ type: "codeOpened", sequence: 1 });
  assert.deepEqual(audio.update({ muted: true }), { muted: true, volume: 0.6 });
  audio.dispose();
});

test("fresh reducer after quit restarts sequence and countdown without replay", async () => {
  const f = fixture();
  const audio = createVaultCrackerAudio(f.windowRef);
  await audio.unlock();
  const state = { status: "playing", mode: "collab", vaults: { shared: { status: "active", remainingMs: 30000 } } };
  audio.handle({ type: "dartScored", score: 20, sequence: 10 });
  f.nodes.at(-1).onended();
  audio.updateCountdown(state);
  audio.handle({ type: "gameQuit", sequence: 11 });
  assert.ok(f.nodes.every((node) => node.released));
  audio.handle({ type: "gameStarted", sequence: 1 });
  audio.handle({ type: "dartScored", score: 20, sequence: 2 });
  audio.updateCountdown(state);
  assert.equal(f.starts.length, 2, "unreset sequence and old threshold remain suppressed");
  audio.resetSession();
  audio.handle({ type: "gameStarted", sequence: 1 });
  audio.handle({ type: "dartScored", score: 20, sequence: 2 });
  f.nodes.at(-1).onended();
  audio.updateCountdown(state);
  assert.equal(f.starts.length, 4, "new reducer's sequence and warnings work again");
  audio.dispose();
});

test("one distinct matching sound per reducer dispatch, including bust, tracked and terminal outcomes", async () => {
  const f = fixture();
  const audio = createVaultCrackerAudio(f.windowRef);
  await audio.unlock();
  const cues = renderVaultCrackerCueBuffers(f.contexts[0]);
  const expected = ["dart", "miss", "code", "bust", "tracked", "timeout", "victory", "victory", "victory"];
  const batches = [
    [{ type: "dartScored", score: 20, sequence: 1 }],
    [{ type: "dartScored", score: 0, sequence: 2 }],
    [{ type: "dartScored", score: 21, sequence: 3 }, { type: "codeOpened", sequence: 4 }],
    [{ type: "dartScored", score: 60, sequence: 5 }, { type: "visitEnded", reason: "bust", sequence: 6 }],
    [{ type: "dartTracked", score: 20, sequence: 7 }],
    [{ type: "vaultTimedOut", sequence: 8 }, { type: "gameFinished", result: { reason: "timeout" }, sequence: 9 }],
    [{ type: "dartScored", score: 25, sequence: 10 }, { type: "codeOpened", sequence: 11 },
      { type: "vaultCracked", sequence: 12 }, { type: "gameFinished", result: { reason: "cracked" }, sequence: 13 }],
    [{ type: "gameFinished", result: { reason: "clinchedMostCodes" }, sequence: 14 }],
    [{ type: "gameFinished", result: { reason: "clinchedFastestCrack" }, sequence: 15 }],
  ];
  for (const [index, batch] of batches.entries()) {
    audio.handle(batch);
    assert.equal(f.starts.length, index + 1, "one sound per dart/outcome");
    assert.deepEqual(f.nodes.at(-1).buffer.samples, cues.get(expected[index]).samples);
    audio.handle(batch);
    assert.equal(f.starts.length, index + 1, "repeated snapshot is silent");
    assert.equal(f.nodes.filter((node) => !node.stopped).length, 1, "rapid snapshots never layer voices");
  }
  const state = { status: "playing", mode: "collab", vaults: { shared: { status: "active", remainingMs: 10000 } } };
  audio.updateCountdown(state);
  assert.equal(f.starts.length, batches.length, "clock warning never interrupts outcome");
  f.nodes.at(-1).onended();
  audio.updateCountdown(state);
  assert.equal(f.starts.length, batches.length, "suppressed clock warning is not queued later");
  for (const [name, buffer] of cues) {
    let min = Infinity, max = -Infinity;
    for (const sample of buffer.samples) { min = Math.min(min, sample); max = Math.max(max, sample); }
    assert.ok(Number.isFinite(min) && Number.isFinite(max) && min < 0 && max > 0 && min >= -1 && max <= 1, name);
  }
  const fingerprints = [...cues.values()].map((buffer) => Buffer.from(buffer.samples.buffer).toString("base64"));
  assert.equal(new Set(fingerprints).size, cues.size, "all original cue waveforms are distinct");
  audio.dispose();
});
