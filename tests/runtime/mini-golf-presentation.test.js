import test from "node:test";
import assert from "node:assert/strict";
import { createGolfPresentation } from "../../src/features/mini-golf/presentation.js";

function fixture() {
  const elements = new Map(["target", "hole", "result"].map(key => [`.mg-${key}-cue`, { key, isConnected: true }]));
  const calls = [];
  const scope = {
    animate(element, frames, timing) {
      const call = { element, frames, timing, cancelled: false };
      calls.push(call);
      return { cancel() { call.cancelled = true; } };
    },
    cancelAll() { for (const call of calls) call.cancelled = true; }
  };
  const presentation = createGolfPresentation({root:{querySelector:selector=>elements.get(selector)},motion:scope});
  const base = {kind:"recommendation",target:{text:"D2"},bed:"double",holeIndex:0,playerIndex:0,strokes:0,displayStatus:"DEIN WURF"};
  const update = patch => presentation.update({...base,...patch});
  return { elements, calls, presentation, update };
}

test("target accent is one-shot per exact semantic change, including bed and actual stroke", () => {
  const f=fixture();
  f.update(); f.update(); f.update({displayStatus:"AUSHOLEN"});
  assert.equal(f.calls.length,1);
  f.update({kind:"actual",strokes:1}); f.update({kind:"actual",strokes:1,swinging:true});
  assert.equal(f.calls.length,2); assert.equal(f.calls[0].cancelled,true);
  f.update({kind:"actual",strokes:2});
  assert.equal(f.calls.length,3); assert.equal(f.calls[1].cancelled,true);
  f.update({kind:"actual",target:{text:"MISS"},bed:"miss",strokes:3});
  assert.equal(f.calls.length,3); assert.equal(f.calls[2].cancelled,true);
  f.update({kind:"waiting",target:null}); assert.equal(f.calls.length,3);
  f.update({target:{text:"S3"},bed:"inner-single"}); f.update({target:{text:"S3"},bed:"outer-single"});
  assert.equal(f.calls.length,5);
  for(const call of f.calls){assert.equal(call.timing.fill,"none");assert.ok(call.timing.duration<=620);assert.equal(call.frames[0].opacity,0);assert.equal(call.frames.at(-1).opacity,0);}
});

test("acknowledgement requires a confirmed hole and finished swing, result edge once, reset cancels",()=>{
  const f=fixture();
  f.update({kind:"waiting",target:null,displayStatus:"LOCH GESCHAFFT"});
  f.update({kind:"waiting",target:null,displayStatus:"LOCH GESCHAFFT",holed:true,swinging:true});
  assert.equal(f.calls.length,0);
  f.update({kind:"waiting",target:null,displayStatus:"HOCH GESCHAFFT",holed:true});
  f.update({kind:"waiting",target:null,displayStatus:"HOLE IN ONE! · PFEILE ENTNEHMEN",holed:true,strokes:1});
  f.update({kind:"waiting",target:null,displayStatus:"HOLE IN ONE! · PFEILE ENTNEHMEN",holed:true,strokes:1});
  assert.deepEqual(f.calls.map(c=>c.element.key),["hole"]);
  f.update({kind:"waiting",target:null,final:true}); f.update({kind:"waiting",target:null,final:true});
  assert.deepEqual(f.calls.map(c=>c.element.key),["hole","result"]); assert.ok(f.calls[0].cancelled);
  f.presentation.reset(); assert.ok(f.calls[1].cancelled);
  f.update({kind:"waiting",target:null,final:true}); assert.equal(f.calls.length,3);
});

test("pause and replaced node cancel without chasing every render",()=>{
  const f=fixture();f.update();const current=f.elements.get(".mg-target-cue");current.isConnected=false;
  f.elements.set(".mg-target-cue",{key:"new",isConnected:true});f.update();assert.equal(f.calls.length,1);assert.ok(f.calls[0].cancelled);
  f.update({paused:true}); assert.equal(f.calls.length,1);
  f.update(); assert.equal(f.calls.length,2);
  f.presentation.reset();assert.ok(f.calls[1].cancelled);
});