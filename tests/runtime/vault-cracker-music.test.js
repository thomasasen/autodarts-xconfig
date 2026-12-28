import test from "node:test";
import assert from "node:assert/strict";
import { createVaultCrackerMusic } from "../../src/features/vault-cracker/music.js";

// The runtime must forward the supplied encoded bytes exactly, without any
// synthesized substitute. A tiny synthetic fixture tests transport only;
// the approved Ogg asset itself is separately verified by the asset owner.
const bytes = Uint8Array.of(79, 103, 103, 83, 0, 1, 200, 255);
const encoded = btoa(String.fromCharCode(...bytes));
const decoded = { duration: 24.75 };

function fixture({ deferredResume = false, deferredDecode = false } = {}) {
  const nodes = [], gains = [], contexts = [], decodeCalls = [], resumes = [], decodes = [];
  const storage = new Map();
  class AudioContext {
    currentTime = 0;
    state = "suspended";
    destination = {};
    constructor() { contexts.push(this); }
    resume() {
      if (!deferredResume) { this.state = "running"; return Promise.resolve(); }
      return new Promise((resolve, reject) => resumes.push({ resolve: () => { this.state = "running"; resolve(); }, reject }));
    }
    async close() { this.state = "closed"; }
    decodeAudioData(data) {
      decodeCalls.push(new Uint8Array(data));
      if (!deferredDecode) return Promise.resolve(decoded);
      return new Promise((resolve, reject) => decodes.push({ resolve: () => resolve(decoded), reject }));
    }
    createGain() {
      const ramps = [];
      const gain = { released: false, connect() {}, disconnect() { gain.released = true; }, gain: {
        value: 1, setValueAtTime(value, at) { this.value = value; ramps.push(["set", value, at]); },
        linearRampToValueAtTime(value, at) { ramps.push(["ramp", value, at]); this.value = value; },
        cancelScheduledValues(at) { ramps.push(["cancel", at]); },
      }, ramps };
      gains.push(gain);
      return gain;
    }
    createBufferSource() {
      const node = { released: false, stops: [], startArgs: null, connect() {}, disconnect() { node.released = true; },
        start(...args) { node.startArgs = args; }, stop(...args) { node.stops.push(args); } };
      nodes.push(node);
      return node;
    }
  }
  return { windowRef: { AudioContext, localStorage: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) } },
    nodes, gains, contexts, decodeCalls, resumes, decodes, storage };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));
function approx(actual, expected) { assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`); }

test("explicit start decodes exact Ogg bytes, one seamless loop voice, pause offset, fade down, reset and dispose", async () => {
  const f = fixture();
  const music = createVaultCrackerMusic(f.windowRef, { encoded });
  assert.equal(f.contexts.length, 0, "no autoplay before a user gesture");
  assert.equal(await music.start(), true);
  assert.equal(f.decodeCalls.length, 1);
  assert.deepEqual(f.decodeCalls[0], bytes);
  assert.equal(f.nodes.length, 1);
  assert.equal(f.nodes[0].buffer, decoded);
  assert.equal(f.nodes[0].loop, true);
  assert.equal(f.nodes[0].loopStart, 0);
  assert.equal(f.nodes[0].loopEnd, decoded.duration);
  assert.deepEqual(f.nodes[0].startArgs, [0, 0]);
  assert.deepEqual(f.gains[1].ramps, [["set", 0, 0], ["ramp", 1, 0.16]]);
  assert.equal(await music.start(), true);
  assert.equal(f.nodes.length, 1, "duplicate start does not overlap");
  f.contexts[0].currentTime = 6;
  music.pause();
  assert.deepEqual(f.gains[1].ramps.at(-1), ["ramp", 0, 6.2]);
  approx(f.nodes[0].stops[0][0], 6.2);
  assert.equal(await music.start(), true);
  assert.equal(f.nodes[0].released, true, "cut previously fading voice before restart");
  assert.deepEqual(f.nodes[1].startArgs, [6, 6]);
  assert.equal(f.decodeCalls.length, 1, "same decoded exact asset reused");
  music.stop();
  assert.equal(await music.start(), true);
  assert.deepEqual(f.nodes[2].startArgs, [6, 0], "stop resets playhead");
  music.dispose();
  assert.equal(f.nodes[2].released, true);
  assert.equal(f.contexts[0].state, "closed");
  assert.equal(await music.start(), false);
});

test("separate persisted music switch and quiet default gain; enabling alone does not start sound", async () => {
  const f = fixture();
  const music = createVaultCrackerMusic(f.windowRef, { encoded: `data:audio/ogg;base64,${encoded}` });
  assert.deepEqual(music.getPreferences(), { enabled: true, volume: 0.22 });
  music.update({ enabled: false, volume: 0.4 });
  assert.equal(await music.start(), false);
  assert.equal(f.contexts.length, 0);
  assert.deepEqual(createVaultCrackerMusic(f.windowRef, { encoded }).getPreferences(), { enabled: false, volume: 0.4 });
  assert.deepEqual([...f.storage.keys()], ["autodarts-xconfig.vault-cracker.music"]);
  music.update({ enabled: true });
  assert.equal(f.contexts.length, 0);
  await music.start();
  assert.deepEqual(f.decodeCalls[0], bytes);
  approx(f.gains[0].gain.value, 0.4 * 0.65);
  music.update({ enabled: false, volume: 5 });
  assert.deepEqual(music.getPreferences(), { enabled: false, volume: 1 });
  assert.equal(f.nodes[0].stops.length, 1);
  music.dispose();
});

test("late autoplay rejection after stop cannot spawn a voice or interrupt a new session", async () => {
  const f = fixture({ deferredResume: true });
  const music = createVaultCrackerMusic(f.windowRef, { encoded });
  const first = music.start();
  assert.equal(music.start(), first, "concurrent starts share one attempt");
  music.stop();
  const second = music.start();
  assert.equal(f.resumes.length, 2);
  f.resumes[1].resolve();
  assert.equal(await second, true);
  f.resumes[0].reject(Error("old activation denied"));
  assert.equal(await first, false);
  assert.equal(f.nodes.length, 1);
  assert.equal(f.nodes[0].released, false, "old rejection does not stop new loop");
  music.dispose();
});

test("pending decode is shared across restarted session, canceled session never plays", async () => {
  const f = fixture({ deferredDecode: true });
  const music = createVaultCrackerMusic(f.windowRef, { encoded: bytes });
  const first = music.start();
  await flush();
  assert.equal(f.decodes.length, 1);
  assert.deepEqual(f.decodeCalls[0], bytes);
  music.stop();
  f.decodes[0].resolve();
  assert.equal(await first, false);
  assert.equal(f.nodes.length, 0, "late decode after stop never plays");
  assert.equal(await music.start(), true);
  assert.equal(f.decodeCalls.length, 1, "decoded immutable asset may be reused on next explicit gesture");
  music.dispose();
});

test("decode failure stays silent; only explicit retry may decode again", async () => {
  const f = fixture({ deferredDecode: true });
  const music = createVaultCrackerMusic(f.windowRef, { encoded });
  const first = music.start();
  await flush();
  f.decodes[0].reject(Error("unsupported Ogg"));
  assert.equal(await first, false);
  await flush();
  assert.equal(f.nodes.length, 0);
  assert.equal(f.decodeCalls.length, 1, "no automatic retry");
  const second = music.start();
  await flush();
  assert.equal(f.decodeCalls.length, 2);
  f.decodes[1].resolve();
  assert.equal(await second, true);
  music.dispose();
});

test("unavailable browser audio and persistent storage failures stay silent", async () => {
  const music = createVaultCrackerMusic({ localStorage: { getItem() { throw Error("denied"); }, setItem() { throw Error("denied"); } } }, { encoded });
  assert.equal(await music.start(), false);
  music.pause();
  music.stop();
  assert.deepEqual(music.update({ volume: -1 }), { enabled: true, volume: 0 });
  music.dispose();
});

test("restart while decode is pending shares exact asset and dispose cancels late decode", async () => {
  const f = fixture({ deferredDecode: true });
  const music = createVaultCrackerMusic(f.windowRef, { encoded });
  const first = music.start();
  await flush();
  music.stop();
  const second = music.start();
  await flush();
  assert.equal(f.decodes.length, 1);
  f.decodes[0].resolve();
  assert.equal(await first, false);
  assert.equal(await second, true);
  assert.equal(f.nodes.length, 1);
  music.dispose();
  const another = fixture({ deferredDecode: true });
  const disposed = createVaultCrackerMusic(another.windowRef, { encoded });
  const pending = disposed.start();
  await flush();
  disposed.dispose();
  another.decodes[0].resolve();
  assert.equal(await pending, false);
  assert.equal(another.nodes.length, 0);
});
