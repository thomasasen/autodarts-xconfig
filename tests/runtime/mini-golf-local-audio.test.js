import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createMiniGolfLocalAudio} from "../../src/features/mini-golf/local-audio.js";
import {GOLF_AUDIO_CUE_IDS,GOLF_MUSIC_IDS} from "../../src/features/mini-golf/audio-pack.js";
function fixture(){const entry=(sourceId,music=false)=>({mime:"audio/wav",base64:"AQID",bytes:3,durationMs:music?2000:100,sourceId,creator:"Synthetic test only"}),pack={schema:"xc-mini-golf-audio",version:"1",cues:Object.fromEntries(Object.entries(GOLF_AUDIO_CUE_IDS).map(([k,id])=>[k,entry(id)])),music:GOLF_MUSIC_IDS.map(id=>({...entry(id,true),id:"music-"+id,title:"Synthetic test only",loopStartMs:0,loopEndMs:2000}))},raw=JSON.stringify(pack);return {raw,descriptor:{name:"mini-golf-audio-v1",version:"1",bytes:Buffer.byteLength(raw),sha256:createHash("sha256").update(raw).digest("hex")}};}
const file=(raw)=>({size:Buffer.byteLength(raw),text:async()=>raw});
test("local pack requires exact bytes/digest, is memory-only and exposes no audio in UI result",async()=>{
 const {raw,descriptor}=fixture(),local=createMiniGolfLocalAudio({descriptor});assert.deepEqual(local.getState(),{status:"unavailable",loaded:false});assert.equal(local.getResourceText(descriptor.name),null);
 assert.deepEqual(await local.importFile(file(raw)),{ok:true,status:"verified",data:null});assert.deepEqual(local.getState(),{status:"verified",loaded:true});assert.equal(local.getResourceText("unknown"),null);assert.equal(local.getResourceText(descriptor.name),raw);
 const altered=raw.replace("Synthetic","synthetic");assert.equal(Buffer.byteLength(altered),descriptor.bytes);assert.deepEqual(await local.importFile(file(altered)),{ok:false,status:"digest",data:null});assert.equal(local.getResourceText(descriptor.name),null);
 let read=false;assert.equal((await local.importFile({size:descriptor.bytes+1,text:async()=>{read=true;return raw;}})).status,"size");assert.equal(read,false);
});
test("clear or a replacement invalidates a delayed file read and never revives cleared bytes",async()=>{
 const {raw,descriptor}=fixture(),local=createMiniGolfLocalAudio({descriptor});let finish;const pending=local.importFile({size:descriptor.bytes,text:()=>new Promise(r=>finish=r)});local.clear();finish(raw);assert.equal((await pending).status,"cancelled");assert.equal(local.getResourceText(descriptor.name),null);
 let fail;const old=local.importFile({size:descriptor.bytes,text:()=>new Promise((_,r)=>fail=r)});assert.equal((await local.importFile(file(raw))).ok,true);fail(Error("old file"));assert.equal((await old).status,"cancelled");assert.equal(local.getResourceText(descriptor.name),raw);local.clear();assert.deepEqual(local.getState(),{status:"unavailable",loaded:false});
});
