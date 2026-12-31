import test from "node:test";
import assert from "node:assert/strict";
import {arcadeSfxFixture,fixtureText} from "../fixtures/arcade-sfx.js";
import {arcadeSound,arcadeSoundStatus,clearArcadeSounds,importArcadeSounds} from "../../src/shared/party-games/arcade-local-sfx.js";
import {createCannonClashAudio} from "../../src/features/cannon-clash/audio.js";
import {createVaultCrackerAudio} from "../../src/features/vault-cracker/audio.js";
import {createRetroCombatAudio} from "../../src/features/retro-combat/audio.js";
function makeWindow(){
 const starts=[],nodes=[],storage=new Map();
 class AudioContext{
  state="suspended";currentTime=8;sampleRate=8000;destination={};
  async resume(){this.state="running";}async close(){this.state="closed";}
  createGain(){return {gain:{value:1},connect(){},disconnect(){}};}
  createBuffer(channels,length,rate){const data=new Float32Array(length);return{duration:length/rate,data,getChannelData:()=>data};}
  async decodeAudioData(bytes){return{duration:.8,code:new Uint8Array(bytes)[0]};}
  createBufferSource(){const node={playbackRate:{value:1},connect(to){node.gain=to.gain;},disconnect(){},start(at=0){starts.push({at,buffer:node.buffer,gain:node.gain?.value});},stop(){node.stopped=true;}};nodes.push(node);return node;}
 }
 class OfflineAudioContext{async decodeAudioData(bytes){const b=new DataView(bytes);return{duration:(b.getUint32(40,true)/2)/b.getUint32(24,true),numberOfChannels:1,fixture:true};}}
 const win={AudioContext,OfflineAudioContext,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};return{win,starts,nodes,storage};
}
async function loaded(win){const f=arcadeSfxFixture();assert.equal(await importArcadeSounds(win,f.file,f.descriptor),true);return f;}
const select=(win,key)=>arcadeSound(win,key);
test("private pack digest, exact eight cues, independent windows, cancellation and reset fail closed",async()=>{
 const {win,storage}=makeWindow(),f=await loaded(win);assert.equal(arcadeSoundStatus(win),"verified");assert.equal(Object.keys(f.value.cues).filter(k=>select(win,k)?.fixture).length,8);assert.equal(arcadeSound(makeWindow().win,"retro-hit"),undefined);assert.equal(storage.size,0);
 const bad=fixtureText(f.text.replace("retro-hit","retro-foo"));assert.equal(await importArcadeSounds(win,bad.file,bad.descriptor),false);assert.equal(select(win,"retro-hit"),undefined);assert.equal(await importArcadeSounds(win,f.file,{...f.descriptor,sha256:"0".repeat(64)}),false);
 await loaded(win);let resolve;const pending=importArcadeSounds(win,{size:f.descriptor.bytes,text:()=>new Promise(r=>resolve=r)},f.descriptor);clearArcadeSounds(win);resolve(f.text);assert.equal(await pending,false);assert.equal(arcadeSoundStatus(win),"original");assert.equal(select(win,"retro-hit"),undefined);
 for(const change of [p=>p.cues["retro-hit"].sourceId="123",p=>p.cues["retro-hit"].durationMs=12001,p=>p.cues["retro-hit"].mime="text/html",p=>p.cues["retro-hit"].durationMs=2000,p=>p.cues["vault-code"]=p.cues["vault-bust"]]){const p=structuredClone(f.value);change(p);const b=fixtureText(JSON.stringify(p));assert.equal(await importArcadeSounds(win,b.file,b.descriptor),false);}
});
test("Cannon exactly replaces approved effects, preserves weak/flight/fire and ordered impact gains",async()=>{
 const {win,starts,nodes}=makeWindow();await loaded(win);const assets=Object.fromEntries(["shot","flight","small","medium","big","splash","collapse","fire","turn","victory"].map((n,i)=>[n,btoa(String.fromCharCode(i))]));const audio=createCannonClashAudio(win,{assets});await audio.unlock();audio.handle({type:"shot",durationMs:600});assert.equal(starts[0].buffer,select(win,"cannon-shot"));assert.equal(starts[1].buffer.code,1);audio.handle({type:"impact",score:10});assert.equal(starts.at(-1).buffer.code,2);audio.handle({type:"impact",score:20});const medium=starts.at(-1);audio.handle({type:"impact",score:60,fire:true,won:true});const [strong,fire,collapse,victory]=starts.slice(-4);assert.equal(medium.buffer,strong.buffer);assert.equal(strong.buffer,select(win,"cannon-impact"));assert.ok(medium.gain<strong.gain);assert.equal(fire.buffer.code,7);assert.equal(collapse.buffer,select(win,"cannon-collapse"));assert.equal(victory.at,8.9);audio.handle({type:"miss"});assert.equal(starts.at(-1).buffer,select(win,"cannon-water"));audio.handle({type:"cancel"});assert.ok(nodes.every(n=>n.stopped));clearArcadeSounds(win);audio.handle({type:"shot",durationMs:500});assert.equal(starts.at(-2).buffer.code,0);audio.dispose();
});
test("Vault only bust and door swap, no duplicate impact or rejected code effect",async()=>{
 const {win,starts}=makeWindow();await loaded(win);const audio=createVaultCrackerAudio(win,{assets:{}});await audio.unlock();audio.handle({type:"codeOpened",sequence:1});assert.notEqual(starts.at(-1).buffer,select(win,"vault-bust"));assert.equal(starts.at(-1).buffer.fixture,undefined);audio.handle([{type:"dartScored",score:20,sequence:2},{type:"visitEnded",reason:"bust",sequence:3}]);assert.equal(starts.length,2);assert.equal(starts.at(-1).buffer,select(win,"vault-bust"));audio.handle([{type:"vaultCracked",sequence:4},{type:"gameFinished",sequence:5,result:{winnerIds:[1]}}]);assert.equal(starts.at(-2).buffer,select(win,"vault-door"));assert.ok(Math.abs(starts.at(-1).at-(8+select(win,"vault-door").duration+.12))<1e-8);audio.dispose();
});
test("Retro fist once, kick and block unchanged, special adds one quiet accent at contact only",async()=>{
 const {win,starts,nodes}=makeWindow();await loaded(win);const audio=createRetroCombatAudio(win,{effects:{},tracks:[]});await audio.unlock();audio.effect("impact",{pose:"highpunch",level:1});audio.effect("impact",{pose:"highpunch",level:2});assert.equal(starts.length,2);assert.equal(starts[0].buffer,select(win,"retro-hit"));assert.equal(starts[1].buffer,select(win,"retro-hit"));assert.ok(starts[0].gain<starts[1].gain);audio.effect("impact",{pose:"lowkick"});audio.effect("block",{pose:"highpunch"});assert.ok(starts.slice(-2).every(s=>!s.buffer.fixture));audio.effect("combo-impact",{fighter:"tidal"});assert.equal(starts.length,6);assert.ok(!starts[4].buffer.fixture);assert.equal(starts[5].buffer,select(win,"retro-special"));assert.equal(starts[4].at,starts[5].at);assert.ok(starts[5].gain<starts[4].gain);audio.cancelTransient();assert.ok(nodes.every(n=>n.stopped));audio.dispose();
});
