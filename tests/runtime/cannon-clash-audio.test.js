import test from "node:test";
import assert from "node:assert/strict";
import { createCannonClashAudio } from "../../src/features/cannon-clash/audio.js";
import { createCannonClashController } from "../../src/features/cannon-clash/logic.js";

function fixture() {
  const starts = [], nodes = [];
  const storage = new Map();
  class AudioContext {
    state = "suspended";
    currentTime = 8;
    destination = {};
    async resume() { this.state = "running"; }
    async close() { this.state = "closed"; }
    createGain() { return { gain: { value: 1 }, connect() {}, disconnect() {} }; }
    async decodeAudioData(bytes) { return { duration: .8, code: new Uint8Array(bytes)[0] }; }
    createBufferSource() {
      const node = {
        playbackRate: { value: 1 }, stopped: false, connect() {}, disconnect() {},
        start(at) { starts.push({ at, code: node.buffer.code, rate: node.playbackRate.value }); },
        stop() { node.stopped = true; },
      };
      nodes.push(node);
      return node;
    }
  }
  const windowRef = { AudioContext, localStorage: { getItem: (k) => storage.get(k), setItem: (k,v) => storage.set(k,v) } };
  const assets = Object.fromEntries(["shot","flight","small","medium","big","splash","collapse","fire","turn","victory"].map((n,i)=>[n,btoa(String.fromCharCode(i))]));
  return { windowRef, assets, starts, nodes };
}

test("sound unlock, flight scaling, hit-stop timing, mute and preference persistence", async () => {
  const f = fixture();
  const audio = createCannonClashAudio(f.windowRef, { assets: f.assets });
  audio.handle({type:"shot",durationMs:600});
  assert.equal(f.starts.length,0);
  assert.equal(await audio.unlock(),true);
  audio.handle({type:"shot",durationMs:600});
  assert.deepEqual(f.starts.map(s=>s.code),[0,1]);
  assert.ok(Math.abs(f.starts[1].rate - 4/3)<1e-8);
  audio.handle({type:"impact",score:60,fire:true,won:true});
  assert.deepEqual(f.starts.slice(2).map(s=>s.code),[4,7,6,9]);
  assert.equal(f.starts.at(-1).at,8.9);
  assert.ok(f.nodes.slice(0,2).every(n=>n.stopped));
  audio.update({volume:.35,muted:true});
  assert.ok(f.nodes.every(n=>n.stopped));
  audio.handle({type:"turn"});
  assert.equal(f.starts.length,6);
  assert.deepEqual(createCannonClashAudio(f.windowRef).getPreferences(),{volume:.35,muted:true});
  audio.dispose();
});

test("reduced motion immediate impacts and splash, cancellation stops scheduled sources", async () => {
  const f=fixture();
  const audio=createCannonClashAudio(f.windowRef,{assets:f.assets});
  await audio.unlock();
  audio.handle({type:"miss",reducedMotion:false});
  assert.equal(f.starts[0].at,8);
  audio.handle({type:"impact",score:20,reducedMotion:true});
  assert.ok(f.nodes[0].stopped);
  assert.equal(f.starts[1].code,3);
  audio.handle({type:"impact",score:60,won:true,reducedMotion:true});
  assert.equal(f.starts.at(-1).at,8.15);
  assert.equal(f.starts.some(s=>s.code===6),false,"reduced motion omits collapse sound");
  audio.handle({type:"cancel"});
  assert.ok(f.nodes.every(n=>n.stopped));
  audio.dispose();
});

test("controller emits one shot per queued dart, at impact only after flight and hit-stop", () => {
  const sounds=[];
  const frames=[];
  const game=createCannonClashController({requestFrame:fn=>{frames.push(fn);return frames.length;},cancelFrame:()=>{},onSound:e=>sounds.push(e)});
  game.startDemo();
  game.startVisit();
  sounds.length=0;
  game.applyScore(20);
  game.applyScore(60);
  assert.equal(sounds.length,0);
  frames.shift()(0);
  game.queue.step(0);
  game.queue.step(599);
  assert.deepEqual(sounds.map(e=>e.type),["shot"]);
  game.queue.step(600);
  assert.deepEqual(sounds.map(e=>e.type),["shot","impact","shot"]);
  game.queue.step(1400);
  assert.equal(sounds.length,3);
  game.queue.step(1490);
  assert.deepEqual(sounds.map(e=>e.type),["shot","impact","shot","impact"]);
  assert.equal(sounds.at(-1).fire,true);
  game.undo();
  assert.equal(sounds.at(-1).type,"cancel");
  game.reset();
  assert.equal(sounds.at(-1).type,"cancel");
});

test("controller emits no shot under reduced motion, miss and win are distinct", () => {
  const sounds=[];
  const game=createCannonClashController({reducedMotion:true,onSound:e=>sounds.push(e)});
  game.startMatch([{id:"a",name:"A"},{id:"b",name:"B"}],{blue:["a"],red:["b"]},60);
  game.startVisit();
  sounds.length=0;
  game.applyScore(0);
  assert.deepEqual(sounds.map(e=>e.type),["miss"]);
  game.applyScore(60);
  game.applyScore(60);
  assert.equal(sounds.at(-1).type,"impact");
  assert.equal(sounds.at(-1).won,true);
  assert.equal(sounds.at(-1).reducedMotion,true);
  assert.equal(sounds.some(e=>e.type==="shot"),false);
});
