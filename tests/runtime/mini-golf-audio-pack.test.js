import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createMiniGolfAudio} from "../../src/features/mini-golf/audio.js";
import {GOLF_AUDIO_CUE_IDS,GOLF_MUSIC_IDS,validateMiniGolfAudioPack} from "../../src/features/mini-golf/audio-pack.js";

function fixture(){
 const entry=(id,n,music=false)=>({mime:"audio/mpeg",base64:Buffer.from([n,2,3]).toString("base64"),bytes:3,durationMs:music?2000:200,sourceId:id,creator:"Test creator"});
 const cues=Object.fromEntries(Object.entries(GOLF_AUDIO_CUE_IDS).map(([cue,id],i)=>[cue,entry(id,i+1)]));
 const music=GOLF_MUSIC_IDS.map((id,i)=>({...entry(id,20+i,true),id:"music-"+id,title:"Test track",loopStartMs:100,loopEndMs:1900}));
 return {schema:"xc-mini-golf-audio",version:"1",cues,music};
}
function descriptor(pack){const text=JSON.stringify(pack);return {text,descriptor:{name:"mini-golf-audio-v1",version:"1",bytes:Buffer.byteLength(text),sha256:createHash("sha256").update(text).digest("hex")}};}
async function until(fn){for(let i=0;i<100;i++){if(fn())return;await new Promise(r=>setTimeout(r,5));}assert.fail("async audio condition not reached");}
function context(){
 const plays=[],stops=[],decodes=[];
 class FakeContext{
  constructor(){this.sampleRate=8000;this.state="running";this.destination={};}
  createGain(){return {gain:{value:0},connect(){}};}
  createDynamicsCompressor(){return {threshold:{},ratio:{},attack:{},release:{},connect(){}};}
  decodeAudioData(bytes){const a=new Uint8Array(bytes),id=a[0];decodes.push(id);return Promise.resolve({id,duration:id>=20?2:.2,numberOfChannels:1});}
  createBuffer(channels,length){const data=new Float32Array(length);return {getChannelData:()=>data,length,id:"fallback"};}
  createBufferSource(){return {buffer:null,connect(){},disconnect(){},start(_offset=0,from=0){plays.push({id:this.buffer.id,loop:!!this.loop,from,loopStart:this.loopStart,loopEnd:this.loopEnd});},stop(){stops.push(this.buffer.id);}};}
  close(){return Promise.resolve();}
 }
 return {window:{AudioContext:FakeContext},plays,stops,decodes};
}
const miss={quiet:true,wind:0,strike:0,hold:0,roll:150,movement:{shot:{bed:"miss"},steps:0,events:[]}};
test("audio pack accepts only all 7 exact cue IDs and 5 exact music IDs with bounded internal audio data",()=>{
 const pack=fixture();assert.equal(validateMiniGolfAudioPack(pack),true);const partial=structuredClone(pack);partial.music.pop();assert.equal(validateMiniGolfAudioPack(partial),true);partial.music.push(partial.music[0]);assert.equal(validateMiniGolfAudioPack(partial),false);
 for(const mutate of [p=>p.cues.whiff.sourceId="other",p=>p.cues.whiff.bytes=4,p=>p.music[0].loopEndMs=3000,p=>p.music[0].id="music-unknown",p=>p.music.push(p.music[0]),p=>p.cues.start.url="https://invalid.example",p=>p.music[0].mime="text/javascript"]){const copy=structuredClone(pack);mutate(copy);assert.equal(validateMiniGolfAudioPack(copy),false);}
});
test("verified resource loads exact cues, lazily decodes one background track, and keeps music and SFX independent",async()=>{
 const p=fixture(),d=descriptor(p),c=context(),cues=[],names=[],audio=createMiniGolfAudio(c.window,{resourceDescriptor:d.descriptor,getResourceText:name=>{names.push(name);return d.text;},emit:cue=>cues.push(cue)});
 await audio.unlock();await until(()=>audio.getResourceState().status==="verified");
 assert.deepEqual(names,["mini-golf-audio-v1"]);assert.deepEqual(c.decodes.filter(x=>typeof x==="number").sort((a,b)=>a-b),[1,2,3,4,5,6,7]);
 assert.equal(audio.getMusicTracks().length,5);assert.equal(audio.setMusicTrack("invalid"),false);assert.equal(audio.setMusicTrack("music-500008"),true);
 audio.start();await until(()=>c.plays.some(x=>x.loop));assert.deepEqual(c.plays.find(x=>x.loop),{id:20,loop:true,from:.1,loopStart:.1,loopEnd:1.9});
 assert.equal(c.decodes.filter(x=>typeof x==="number"&&x>=20).length,1);assert.deepEqual(cues,["start"]);
 audio.beginShot(miss);audio.updateShot(700);assert.equal(c.plays.filter(x=>x.id===2).length,1);
 audio.setEnabled(false);audio.beginShot(miss);assert.equal(c.plays.filter(x=>x.id===2).length,1);assert.equal(audio.getResourceState().musicPlaying,true);
 audio.setEnabled(true);audio.setMusicEnabled(false);assert.equal(audio.getResourceState().musicPlaying,false);
 audio.beginShot(miss);assert.equal(c.plays.filter(x=>x.id===2).length,2);
 audio.setMusicTrack("music-145285");audio.setMusicEnabled(true);await until(()=>c.plays.some(x=>x.id===21&&x.loop));assert.equal(c.decodes.filter(x=>typeof x==="number"&&x>=20).length,2);
 audio.setPaused(true);assert.equal(audio.getResourceState().musicPlaying,false);audio.setPaused(false);await until(()=>audio.getResourceState().musicPlaying);
 audio.winner();audio.winner();assert.equal(audio.getResourceState().musicPlaying,false);assert.equal(c.plays.filter(x=>x.id===7).length,1);assert.equal(cues.filter(x=>x==="winner").length,1);audio.dispose();
});
test("invalid resource digest falls back to original procedural Foley, no music and no stale pending cue on disposal",async()=>{
 const d=descriptor(fixture()),c=context(),audio=createMiniGolfAudio(c.window,{resourceDescriptor:{...d.descriptor,sha256:"0".repeat(64)},getResourceText:()=>d.text});
 await audio.unlock();await until(()=>audio.getResourceState().status==="digest");audio.beginShot(miss);await until(()=>c.plays.some(x=>x.id==="fallback"));assert.equal(c.plays.filter(x=>x.id==="fallback").length,1);assert.deepEqual(c.decodes,[]);assert.equal(c.plays.some(x=>x.loop),false);audio.dispose();
 let resolve;const pending=context(),b=createMiniGolfAudio(pending.window,{resourceDescriptor:d.descriptor,getResourceText:()=>new Promise(r=>resolve=r)});
 await b.unlock();await until(()=>typeof resolve==="function");b.start();b.beginShot(miss);b.dispose();resolve(d.text);await new Promise(r=>setTimeout(r,30));assert.deepEqual(pending.plays,[]);
});

test("missing selected music stays explicitly partial; all available exact cues and four tracks remain usable",async()=>{
 const p=fixture();p.music.pop();const d=descriptor(p),c=context(),audio=createMiniGolfAudio(c.window,{resourceDescriptor:d.descriptor,getResourceText:()=>d.text});
 await audio.unlock();await until(()=>audio.getResourceState().status==="partial");assert.deepEqual(audio.getResourceState().missingMusic,["507552"]);assert.equal(audio.getResourceState().musicAvailable,4);assert.equal(audio.getResourceState().cues.length,7);
 audio.start();await until(()=>audio.getResourceState().musicPlaying);audio.dispose();
});
