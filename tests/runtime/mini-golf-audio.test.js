import {test} from "node:test";
import assert from "node:assert/strict";
import {createMiniGolfAudio,golfAudioTimeline} from "../../src/features/mini-golf/audio.js";
function shot(events=[],bed="single",quiet=false){return {quiet,wind:100,strike:100,hold:30,roll:1000,movement:{shot:{bed},steps:100,events}};}
test("audio follows strike, roll and physics event times in animation",()=>{
 const t=golfAudioTimeline(shot([{type:"wall",step:10},{type:"bumper",step:20},{type:"water",step:50},{type:"cup",step:100}]));
 assert.deepEqual(t.map(({at,cue})=>[at,cue]),[[200,"impact"],[230,"roll"],[330,"dull"],[430,"metal"],[730,"water"],[1230,"cup"]]);
});
test("miss only plays whiff; reduced motion still emits relevant result",()=>{
 assert.deepEqual(golfAudioTimeline(shot([],"miss")).map(e=>e.cue),["whiff"]);
 assert.deepEqual(golfAudioTimeline(shot([{type:"cup",step:100}],"single",true)).map(({at,cue})=>[at,cue]),[[0,"impact"],[0,"roll"],[1000,"cup"]]);
});
test("frames and repeated adjacent collisions deduplicate; cancellations prevent stale cues",()=>{
 const cues=[],audio=createMiniGolfAudio({}, {emit:c=>cues.push(c)});
 audio.beginShot(shot([{type:"wall",step:10},{type:"wall",step:11},{type:"cup",step:100}]));
 audio.updateShot(340);audio.updateShot(340);audio.cancelShot();audio.updateShot(1230);
 assert.deepEqual(cues,["impact","roll","dull"]);
 audio.winner();audio.winner();assert.equal(cues.at(-1),"applause");assert.equal(cues.filter(c=>c==="applause").length,1);
 audio.reset();audio.winner();assert.equal(cues.filter(c=>c==="applause").length,2);
 audio.setEnabled(false);audio.beginShot(shot([],"miss"));assert.equal(cues.at(-1),"applause");audio.dispose();
});

function foleyContext(){
 const plays=[],decodes=[],stops=[];
 class FakeContext{
  constructor(){this.sampleRate=8000;this.state="running";this.destination={};}
  createGain(){return {gain:{value:0},connect(){}};}
  createDynamicsCompressor(){return {threshold:{},ratio:{},attack:{},release:{},connect(){}};}
  decodeAudioData(bytes){decodes.push(bytes);return Promise.reject(Error("No recording in public game"));}
  createBuffer(channels,length){const data=new Float32Array(length);return {getChannelData:()=>data,length,channels};}
  createBufferSource(){return {buffer:null,connect(){},disconnect(){},start(){plays.push(this.buffer);},stop(){stops.push(this.buffer);}};}
  close(){return Promise.resolve();}
 }
 return {window:{AudioContext:FakeContext},plays,decodes,stops};
}
test("public miss is original procedural Foley, no recording decode, exactly one cue",async()=>{
 const {window,plays,decodes}=foleyContext(),cues=[],audio=createMiniGolfAudio(window,{emit:c=>cues.push(c)});
 await audio.unlock();audio.beginShot(shot([],"miss"));audio.updateShot(700);audio.updateShot(900);
 assert.equal(decodes.length,0);assert.deepEqual(cues,["whiff"]);assert.equal(plays.length,1);assert.equal(plays[0].channels,1);assert.ok(plays[0].getChannelData().some(x=>Math.abs(x)>0));
 audio.beginShot(shot([],"single"));audio.updateShot(200);assert.equal(plays.length,2);audio.dispose();
});
test("original fallback cancels pending timeline and remains silent when muted",async()=>{
 const c=foleyContext(),cues=[],audio=createMiniGolfAudio(c.window,{emit:x=>cues.push(x)});await audio.unlock();audio.beginShot(shot());audio.cancelShot();audio.updateShot(700);assert.deepEqual(cues,[]);
 audio.beginShot(shot([],"miss"));assert.deepEqual(cues,["whiff"]);audio.setEnabled(false);audio.beginShot(shot([],"miss"));assert.equal(c.plays.length,1);assert.equal(c.stops.length,1);assert.equal(c.decodes.length,0);audio.dispose();
});