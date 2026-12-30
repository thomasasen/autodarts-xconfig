import test from "node:test";
import assert from "node:assert/strict";
import { createRetroFullscreenSession } from "../../src/features/retro-combat/fullscreen-session.js";

function fixture() {
  const doc = new EventTarget();
  doc.fullscreenElement = null; doc.fullscreenEnabled = true;
  let requests = 0, exits = 0, grant, reject;
  const element = { requestFullscreen(){ requests++; return new Promise((resolve, refuse)=>{grant=resolve;reject=refuse;}); } };
  function show(value) { doc.fullscreenElement = value; doc.dispatchEvent(new Event("fullscreenchange")); }
  doc.exitFullscreen = () => { exits++; show(null); return Promise.resolve(); };
  const session = createRetroFullscreenSession(doc,element);
  return {doc,element,session,show,grant:()=>{show(element);grant();},reject:()=>reject(new Error("denied")),counts:()=>[requests,exits]};
}
const activation = {isTrusted:true};
const flush = () => Promise.resolve();
test("trusted start owns only its own fullscreen, manual exit never reacquires",async()=>{
 const f=fixture();f.session.enter({isTrusted:false});assert.deepEqual(f.counts(),[0,0]);
 f.session.enter(activation);assert.deepEqual(f.counts(),[1,0]);f.grant();await flush();
 f.show(null);const foreign={};f.show(foreign);f.session.leave();f.session.dispose();assert.equal(f.doc.fullscreenElement,foreign);assert.deepEqual(f.counts(),[1,0]);
});
test("already-fullscreen, disabled, unsupported and denied are quiet fallbacks",async()=>{
 const f=fixture();const foreign={};f.show(foreign);f.session.enter(activation);f.session.leave();assert.deepEqual(f.counts(),[0,0]);assert.equal(f.doc.fullscreenElement,foreign);
 f.show(null);f.doc.fullscreenEnabled=false;f.session.enter(activation);assert.deepEqual(f.counts(),[0,0]);f.doc.fullscreenEnabled=true;
 const fn=f.element.requestFullscreen;f.element.requestFullscreen=undefined;f.session.enter(activation);assert.deepEqual(f.counts(),[0,0]);f.element.requestFullscreen=fn;
 f.session.enter(activation);f.reject();await flush();f.session.dispose();assert.deepEqual(f.counts(),[1,0]);
});
test("close exits granted own fullscreen exactly once; stale pending grant cleaned",async()=>{
 const f=fixture();f.session.enter(activation);f.grant();await flush();f.session.leave();f.session.dispose();assert.deepEqual(f.counts(),[1,1]);
 const g=fixture();g.session.enter(activation);g.session.dispose();g.grant();await flush();assert.equal(g.doc.fullscreenElement,null);assert.deepEqual(g.counts(),[1,1]);
});
