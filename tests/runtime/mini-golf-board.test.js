import test from "node:test";
import assert from "node:assert/strict";
import {normalizeMiniGolfBoardDart as normalize, createMiniGolfBoardController} from "../../src/features/mini-golf/board.js";

const flat = (n, bed, prefix = "S", x = 0.1, y = 0.4) => ({
  bed, segmentName: prefix + n, segmentNumber: n, multiplier: {S:1,T:3,D:2}[prefix],
  points: n * {S:1,T:3,D:2}[prefix], coordsX:x, coordsY:y, cheated:false, failed:false,
});
const nested = (n, bed, prefix = "S", x = 0.1, y = 0.4) => ({
  segment:{bed, name:prefix+n, number:n, multiplier:{S:1,T:3,D:2}[prefix]},
  coords:{x,y}, bouncer:false,
});
const snapshot = (throws = [], event = "throwDetected", status = "throw") => ({
  connected:true,running:true,event,status,throws,
});
test("all 80 regular beds in both protocol shapes, using explicit bed not score", () => {
  for (let n=1;n<=20;n++) for (const [bed, prefix, canonical] of [
    ["SingleInner","S","inner"],["SingleOuter","S","outer"],["Triple","T","triple"],["Double","D","double"],
  ]) for (const raw of [flat(n,bed[0].toLowerCase()+bed.slice(1),prefix),nested(n,bed,prefix)]) {
    assert.deepEqual(normalize(raw),{number:n,bed:canonical,segment:prefix+n});
  }
});
test("physical samples distinguish inner and outer; invalid/missing or conflicting metadata fail closed", () => {
  const raw={bed:"singleOuter",bouncer:false,cheated:false,coordsX:-0.01364034077178828,
    coordsY:0.7326887964621375,failed:false,method:"Fused",multiplier:1,points:20,segmentName:"S20",segmentNumber:20};
  assert.deepEqual(normalize(raw),{number:20,bed:"outer",segment:"S20"});
  assert.deepEqual(normalize(nested(16,"SingleInner","S",-0.368672100739552,-0.31659362240059824)),
    {number:16,bed:"inner",segment:"S16"});
  for(const entry of [{...raw,bed:undefined},{...raw,bed:"single"},{...raw,bed:"triple"},{...raw,bed:"unknown"},
    {...raw,coordsX:NaN},{...raw,points:60},{...raw,cheated:true},{...raw,failed:true},{...raw,segment:{name:"S19"}}]) {
    assert.equal(normalize(entry),null);
  }
  assert.deepEqual(normalize({...raw,bed:undefined},true),{number:20,bed:"single",segment:"S20"});
  assert.deepEqual(normalize(raw,true),{number:20,bed:"single",segment:"S20"});
  assert.deepEqual(normalize(nested(16,"SingleInner"),true),{number:16,bed:"single",segment:"S16"});
  assert.equal(normalize({...raw,bed:"double"},true),null);
});
test("bull and miss are explicit, invalid scoring cannot pass", () => {
  assert.deepEqual(normalize(flat(25,"innerBull","D")),{number:25,bed:"db",segment:"D25"});
  assert.deepEqual(normalize(nested(25,"OuterBull","S")),{number:25,bed:"sb",segment:"S25"});
  const miss={bed:"miss",segmentName:"MISS",segmentNumber:0,multiplier:0,points:0,coordsX:0,coordsY:0,bouncer:true,failed:true};
  assert.deepEqual(normalize(miss),{number:0,bed:"miss",segment:"MISS"});
  assert.equal(normalize({...miss,multiplier:1}),null);
  assert.equal(normalize({...nested(25,"OuterBull","S"),segment:{name:"S25",number:20,multiplier:1,bed:"OuterBull"}}),null);
});
function harness(options={}) {
  const events=[],requests=[],pending=new Map();let sequence=0;
  const controller=createMiniGolfBoardController({
    gmRequest(request){requests.push(request);return{abort(){}};},
    schedule(fn){pending.set(++sequence,fn);return sequence;},unschedule(id){pending.delete(id);},
    onReady(){events.push("ready");},onDart(dart){events.push(dart);},onTakeout(){events.push("next");},
    onFault(message,code){events.push({fault:message,code});},onPause(){events.push("pause");},onResume(){events.push("resume");},
    ...options,
  });
  const reply=raw=>requests.at(-1).onload({status:200,finalUrl:requests.at(-1).url,responseText:JSON.stringify(raw)});
  const poll=()=>{const [key,fn]=pending.entries().next().value;pending.delete(key);fn();};
  const cycle=raw=>{reply(raw);poll();};
  controller.start("192.168.1.2");
  return {controller,events,requests,pending,reply,poll,cycle};
}
test("no phantom darts: duplicate snapshots, early takeout, next dart after clear, GET only",()=>{
  const h=harness();
  const a=flat(20,"singleOuter"), b=flat(20,"singleInner"), c=flat(1,"singleOuter");
  try{
    h.cycle(snapshot([a])); // preloaded board must not start
    h.cycle(snapshot([],"takeoutFinished"));
    h.cycle(snapshot([a]));h.cycle(snapshot([a]));
    h.cycle(snapshot([a,b]));h.cycle(snapshot([a,b],"takeoutStarted","takeoutInProgress"));
    h.cycle(snapshot([b],"takeoutStarted","takeoutInProgress"));
    h.cycle(snapshot([],"takeoutFinished"));h.cycle(snapshot([],"takeoutFinished"));
    h.cycle(snapshot([c],"takeoutFinished"));
    assert.deepEqual(h.events,["ready",normalize(a),normalize(b),"next",normalize(c)]);
    assert.ok(h.requests.every(request=>request.method==="GET"&&request.anonymous===true&&request.redirect==="error"));
  }finally{h.controller.stop();}
});
test("missing and contradictory bed halt strictly with no stroke or timer",()=>{
  for (const raw of [flat(20,undefined),flat(20,"double")]) {
    const h=harness();try{h.cycle(snapshot());h.reply(snapshot([raw]));
      assert.equal(h.events[0],"ready");assert.ok(h.events[1].fault);assert.equal(h.events.length,2);
      assert.equal(h.pending.size,0);
    }finally{h.controller.stop();}
  }
});
test("bed-only change is correction, never another dart; requires explicit approval and same coordinates",()=>{
  const a=flat(20,"singleInner"), b=flat(20,"singleOuter");
  for(const allowed of [true,false]){
    let corrections=0;
    const h=harness({onCorrection(before,after){corrections++;assert.equal(before[0].bed,"inner");assert.equal(after[0].bed,"outer");return allowed;}});
    try{
      h.cycle(snapshot());h.cycle(snapshot([a]));h.reply(snapshot([b]));
      assert.equal(corrections,1);
      assert.deepEqual(h.events.slice(0,2),["ready",normalize(a)]);
      if(allowed){assert.equal(h.events.length,2);h.poll();h.reply(snapshot([],"takeoutFinished"));assert.equal(h.events.at(-1),"next");}
      else {assert.ok(h.events.at(-1).fault);assert.equal(h.pending.size,0);}
    }finally{h.controller.stop();}
  }
  let called=false;
  const h=harness({onCorrection(){called=true;return true;}});
  try{h.cycle(snapshot());h.cycle(snapshot([a]));h.reply(snapshot([{...b,coordsX:0.8}]));assert.equal(called,false);assert.ok(h.events.at(-1).fault);}
  finally{h.controller.stop();}
});
test("interruption recovery never infers missing throws or bed-only changes",()=>{
  const h=harness(), a=flat(20,"singleInner");
  try{h.cycle(snapshot());h.cycle(snapshot([a]));h.requests.at(-1).onerror();h.poll();
    h.reply(snapshot([{...a,bed:"singleOuter"}]));
    assert.deepEqual(h.events.slice(0,3),["ready",normalize(a),"pause"]);assert.ok(h.events.at(-1).fault);
  }finally{h.controller.stop();}
});
