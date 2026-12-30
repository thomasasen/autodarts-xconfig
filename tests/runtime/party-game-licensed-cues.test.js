import test from "node:test";
import assert from "node:assert/strict";
import { createRetroCombatAudio } from "../../src/features/retro-combat/audio.js";
import { createVaultCrackerAudio } from "../../src/features/vault-cracker/audio.js";
import { createCannonClashAudio } from "../../src/features/cannon-clash/audio.js";
import { PARTY_SOUND_ASSETS } from "../../src/shared/party-games/licensed-audio.js";
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(){const starts=[],stops=[];class AudioContext{state="running";currentTime=4;sampleRate=8000;destination={};resume(){return Promise.resolve();}close(){return Promise.resolve();}
  createGain(){return {gain:{value:1,setTargetAtTime(){},cancelScheduledValues(){}},connect(){},disconnect(){}};}
  decodeAudioData(bytes){return Promise.resolve({duration:1,encoded:Buffer.from(bytes).toString("base64")});}
  createBuffer(channels,length,rate){const data=new Float32Array(length);return {duration:length/rate,getChannelData:()=>data};}
  createBufferSource(){const voice={buffer:null,playbackRate:{value:1},connect(){},disconnect(){},start(at=4){starts.push({key:voice.buffer?.encoded,at});},stop(){stops.push(voice.buffer?.encoded);}};return voice;}
 }
 return {windowRef:{AudioContext},starts,stops};}
const used=(f,assets)=>f.starts.map(start=>Object.entries(assets).find(([,v])=>v===start.key)?.[0]??"original");
test("Retro accepted cue names select exact licensed bytes and final voices sequence without overlap",async()=>{
 const f=fixture(),assets=PARTY_SOUND_ASSETS.retro,audio=createRetroCombatAudio(f.windowRef,{tracks:[]});await audio.unlock();
 audio.effect("begin");await flush();audio.effect("perfect");await flush();audio.effect("recovery");await flush();await audio.announce("Finish her!");await audio.announce("Finish him!");await audio.victory({flawless:true,matchEnded:true});
 assert.deepEqual(used(f,assets),["begin","perfect","recovery","her","him","flawless","gameover"]);assert.equal(f.starts.at(-1).at-f.starts.at(-2).at,1.12);
 await audio.victory({flawless:false,matchEnded:true});assert.equal(used(f,assets).at(-1),"gameover");await audio.victory({flawless:true,matchEnded:false});assert.equal(used(f,assets).at(-1),"flawless");const count=f.starts.length;audio.update({sfxEnabled:false});audio.effect("perfect");await audio.announce("Finish her!");await flush();assert.equal(f.starts.length,count);audio.dispose();
});
test("Vault start, hit, miss, safe opening and actual winner use exact assets once; safe opens before winner",async()=>{
 const f=fixture(),assets=PARTY_SOUND_ASSETS.vault,audio=createVaultCrackerAudio(f.windowRef);await audio.unlock();audio.handle({type:"gameStarted",sequence:1});await flush();audio.handle({type:"dartScored",score:20,sequence:2});audio.handle({type:"dartScored",score:0,sequence:3});const batch=[{type:"vaultCracked",sequence:4},{type:"gameFinished",result:{winnerIds:["a"],reason:"cracked"},sequence:5}];audio.handle(batch);audio.handle(batch);assert.deepEqual(used(f,assets),["ready","dart","miss","vault","victory"]);assert.equal(f.starts.at(-1).at-f.starts.at(-2).at,1.12);audio.resetSession();audio.updateCountdown({status:"playing",mode:"collab",vaults:{shared:{status:"active",remainingMs:30000}}});assert.equal(used(f,assets).at(-1),"warning");audio.dispose();
});
test("Cannon exact licensed shot and ON FIRE cue replace original, provided licensed victory cue replaces original",async()=>{
 const f=fixture(),assets=PARTY_SOUND_ASSETS.cannon,audio=createCannonClashAudio(f.windowRef);await audio.unlock();audio.handle({type:"shot",durationMs:500});audio.handle({type:"impact",score:60,fire:true,won:true});const list=used(f,assets);assert.equal(list.filter(key=>key==="shot").length,1);assert.equal(list.filter(key=>key==="fire").length,1);assert.equal(list.filter(key=>key==="victory").length,1);assert.ok(list.filter(key=>key==="original").length>=2);audio.dispose();
});
