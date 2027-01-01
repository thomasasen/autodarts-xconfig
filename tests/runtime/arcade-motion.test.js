import test from "node:test";
import assert from "node:assert/strict";
import { createArcadeMotionScope } from "../../src/shared/party-games/arcade-motion.js";

function fixture() {
  let reduced = false;
  const started = [];
  const document = {defaultView:{matchMedia:()=>({matches:reduced})}};
  const backend = () => {
    let complete, reject;
    const finished = new Promise((resolve, rej)=>{complete=resolve;reject=rej;});
    const item = {cancelCount:0, finished, complete, cancel(){this.cancelCount++;reject(new Error("cancelled"));}};
    started.push(item);
    return item;
  };
  return {document, backend, started, reduce(){reduced=true;}};
}
const frames = [{opacity:0.6},{opacity:1}];
const timing = {duration:100,fill:"none"};

test("same element replaces its effect without deleting the newer handle", async()=>{
  const f=fixture(), scope=createArcadeMotionScope(f), el={};
  const a=scope.animate(el,frames,timing), b=scope.animate(el,frames,timing);
  await a.finished;
  assert.equal(f.started[0].cancelCount,1);
  scope.cancelAll(); await b.finished;
  assert.equal(f.started[1].cancelCount,1);
  scope.cancelAll(); assert.equal(f.started[1].cancelCount,1);
});
test("completed animations no longer retained; cancellation scoped to active elements",async()=>{
  const f=fixture(), scope=createArcadeMotionScope(f);
  const a=scope.animate({},frames,timing), b=scope.animate({},frames,timing);
  f.started[0].complete(); await a.finished;
  scope.cancelAll(); await b.finished;
  assert.equal(f.started[0].cancelCount,0); assert.equal(f.started[1].cancelCount,1);
});
test("reduced motion and disabled/missing native support do not animate",async()=>{
  const f=fixture(), scope=createArcadeMotionScope(f), el={};
  const a=scope.animate(el,frames,timing);f.reduce();
  await scope.animate(el,frames,timing).finished;await a.finished;
  assert.equal(f.started.length,1);assert.equal(f.started[0].cancelCount,1);
  await createArcadeMotionScope({backend:"off"}).animate({},frames,timing).finished;
  await createArcadeMotionScope().animate({},frames,timing).finished;
});
test("native default calls only element.animate and errors leave visible static state",async()=>{
  const f=fixture(), scope=createArcadeMotionScope({document:f.document});
  const a=scope.animate({animate(k,t){assert.equal(k,frames);assert.equal(t,timing);return f.backend();}},frames,timing);
  scope.cancelAll();await a.finished;
  await scope.animate({animate(){throw new Error("unsupported");}},frames,timing).finished;
  assert.equal(f.started.length,1);
});

test("a failing injected cancellation cannot prevent other cleanup",async()=>{
  const f=fixture();
  const scope=createArcadeMotionScope({...f,backend(){const item=f.backend();if(f.started.length===1){const original=item.cancel;item.cancel=function(){original.call(this);throw new Error("backend failure");};}return item;}});
  const a=scope.animate({},frames,timing), b=scope.animate({},frames,timing);
  assert.doesNotThrow(()=>scope.cancelAll());
  await Promise.all([a.finished,b.finished]);
  assert.deepEqual(f.started.map(item=>item.cancelCount),[1,1]);
  scope.cancelAll();a.cancel();b.cancel();
  assert.deepEqual(f.started.map(item=>item.cancelCount),[1,1]);
});
