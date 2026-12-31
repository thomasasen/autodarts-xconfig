import test from "node:test";
import assert from "node:assert/strict";
import {createScreenWakeSession} from "../../src/shared/party-games/screen-wake-session.js";
import {arcadeShortcut} from "../../src/shared/party-games/arcade-keys.js";

function fixture() {
  const doc=new EventTarget(), element={dataset:{}}, pending=[], held=[];
  doc.visibilityState="visible";
  doc.defaultView={navigator:{wakeLock:{request(kind){assert.equal(kind,"screen");return new Promise((resolve,reject)=>pending.push({resolve,reject}));}}}};
  const session=createScreenWakeSession(doc,element);
  function grant(index){ const lock=new EventTarget(); lock.released=false;lock.release=()=>{lock.released=true;lock.dispatchEvent(new Event("release"));return Promise.resolve()};held.push(lock);pending[index].resolve(lock);return lock; }
  function visible(value){doc.visibilityState=value?"visible":"hidden";doc.dispatchEvent(new Event("visibilitychange"));}
  return {doc,element,pending,session,grant,visible,held};
}
const tick=()=>Promise.resolve();
test("wake lock only after trusted start; release hidden, reacquire on visible, release on leave",async()=>{
 const f=fixture();f.session.enter({isTrusted:false});assert.equal(f.pending.length,0);
 f.session.enter({isTrusted:true});assert.equal(f.pending.length,1);const first=f.grant(0);await tick();
 assert.equal(f.element.dataset.partyWakeLock,"active");f.visible(false);assert.equal(first.released,true);
 f.visible(true);assert.equal(f.pending.length,2);const second=f.grant(1);await tick();
 f.session.leave();assert.equal(second.released,true);assert.equal(f.element.dataset.partyWakeLock,"idle");
 f.visible(false);f.visible(true);assert.equal(f.pending.length,2);f.session.dispose();
});
test("late wake grant is released; denied and unsupported degrade to explicit status",async()=>{
 const f=fixture();f.session.enter({isTrusted:true});f.session.dispose();const late=f.grant(0);await tick();assert.equal(late.released,true);
 const g=fixture();g.session.enter({isTrusted:true});g.pending[0].reject(new Error("denied"));await tick();assert.equal(g.element.dataset.partyWakeLock,"denied");g.session.dispose();
 const d=new EventTarget(),e={dataset:{}};const s=createScreenWakeSession(d,e);s.enter({isTrusted:true});assert.equal(e.dataset.partyWakeLock,"unsupported");s.dispose();
});
test("arcade keyboard ignores modified, repeated, composing and text-input shortcuts",()=>{
 assert.equal(arcadeShortcut({key:"p"}),"pause");assert.equal(arcadeShortcut({key:"C"}),"correct");assert.equal(arcadeShortcut({key:"q"}),"quit");assert.equal(arcadeShortcut({key:"h"}),"help");
 for (const event of [{key:"p",repeat:true},{key:"p",ctrlKey:true},{key:"c",metaKey:true},{key:"h",altKey:true},{key:"h",isComposing:true},{key:"p",defaultPrevented:true},{key:"q",target:{closest:()=>({})}},{key:"Escape"},{key:"constructor"}]) assert.equal(arcadeShortcut(event),null);
});
