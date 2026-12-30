/* global process, Buffer, document, window, AudioContext, MiniGolfAudioQA, File */
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {GOLF_AUDIO_RESOURCE_DESCRIPTOR,GOLF_AUDIO_CUE_IDS,GOLF_MUSIC_IDS} from "../src/features/mini-golf/audio-pack.js";

test("actual public WebAudio plays original Foley exactly once without decoding a recording",{timeout:20000},async()=>{
 const bundle=await build({entryPoints:["src/features/mini-golf/audio.js"],bundle:true,format:"iife",write:false,globalName:"MiniGolfAudioQA",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]}),page=await browser.newPage();
 try{
  const errors=[],network=[];page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",route=>{network.push(route.request().url());return route.abort();});await page.setContent('<button id="go">Start</button>');
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(()=>{
   window.played=[];window.cues=[];window.decodes=0;const decode=AudioContext.prototype.decodeAudioData;AudioContext.prototype.decodeAudioData=function(...args){window.decodes++;return decode.apply(this,args);};const original=AudioContext.prototype.createBufferSource;
   AudioContext.prototype.createBufferSource=function(){const node=original.call(this),start=node.start.bind(node);node.start=(...args)=>{const b=node.buffer,d=b.getChannelData(0);let peak=0;for(const x of d)peak=Math.max(peak,Math.abs(x));window.played.push({duration:b.duration,channels:b.numberOfChannels,peak});return start(...args);};return node;};
   const audio=MiniGolfAudioQA.createMiniGolfAudio(window,{emit:cue=>window.cues.push(cue)});window.audio=audio;
   document.getElementById("go").onclick=async()=>{await audio.unlock();audio.beginShot({quiet:true,wind:0,strike:0,hold:0,roll:150,movement:{shot:{bed:"miss"},steps:0,events:[]}});audio.updateShot(700);audio.updateShot(800);};
  });
  await page.locator("#go").click();await page.waitForFunction(()=>window.played.length===1);
  const miss=await page.evaluate(()=>({p:window.played[0],c:window.cues}));assert.deepEqual(miss.c,["whiff"]);assert.equal(miss.p.channels,1);assert.ok(Math.abs(miss.p.duration-.6791875)<.015,JSON.stringify(miss.p));assert.ok(miss.p.peak>0&&miss.p.peak<.76,JSON.stringify(miss.p));assert.equal(await page.evaluate(()=>window.decodes),0);
  await page.evaluate(()=>{window.audio.beginShot({quiet:false,wind:100,strike:100,hold:30,roll:1000,movement:{shot:{bed:"inner"},steps:100,events:[]}});window.audio.updateShot(200);});
  assert.deepEqual(await page.evaluate(()=>window.cues),["whiff","impact"]);assert.ok(Math.abs((await page.evaluate(()=>window.played[1].duration))-.16)<.005);
  await page.evaluate(()=>window.audio.dispose());assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 }finally{await browser.close();}
});

// The public fixture generates nonmusical original isolated noise pulses in
// memory. The optional private test reads only an explicitly named local file.
function syntheticPack(){
 const entry=(id,music=false)=>{const rate=8000,durationMs=music?1200:200,samples=rate*durationMs/1000,b=Buffer.alloc(44+samples*2);b.write("RIFF",0);b.writeUInt32LE(b.length-8,4);b.write("WAVEfmt ",8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write("data",36);b.writeUInt32LE(samples*2,40);let random=1234;for(let i=0;i<samples;i++){random=(Math.imul(random,1664525)+1013904223)>>>0;const fade=Math.min(1,i/40,(samples-i)/40);b.writeInt16LE(Math.round((random/0x100000000-.5)*6000*fade),44+i*2);}return {mime:"audio/wav",base64:b.toString("base64"),bytes:b.length,durationMs,sourceId:id,creator:"Original test pulse"};};
 const pack={schema:"xc-mini-golf-audio",version:"1",cues:Object.fromEntries(Object.entries(GOLF_AUDIO_CUE_IDS).map(([cue,id])=>[cue,entry(id)])),music:GOLF_MUSIC_IDS.map(id=>({...entry(id,true),id:"music-"+id,title:"Test loop (nonmusical)",loopStartMs:0,loopEndMs:1200}))},raw=JSON.stringify(pack);return {raw,desc:{name:"mini-golf-audio-v1",version:"1",bytes:Buffer.byteLength(raw),sha256:createHash("sha256").update(raw).digest("hex")}};
}
async function verifyPack(raw,desc){
 const pack=JSON.parse(raw);
 assert.equal(Buffer.byteLength(raw),desc.bytes);assert.equal(createHash("sha256").update(raw).digest("hex"),desc.sha256);
 const source='export * from "./src/features/mini-golf/audio.js";export * from "./src/features/mini-golf/audio-pack.js";export * from "./src/features/mini-golf/local-audio.js";';
 const bundle=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,format:"iife",write:false,globalName:"MiniGolfAudioQA",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]}),page=await browser.newPage();
 try{
  const errors=[],network=[];page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",r=>r.request().url()==="https://mini-golf.test/"?r.fulfill({contentType:"text/html",body:'<button id="go">Start</button>'}):(network.push(r.request().url()),r.abort()));await page.goto("https://mini-golf.test/");await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(({raw,pack,desc})=>{window.played=[];window.cues=[];window.resourceReads=[];const original=AudioContext.prototype.createBufferSource;
   AudioContext.prototype.createBufferSource=function(){const n=original.call(this),start=n.start.bind(n);n.start=(...args)=>{window.played.push({duration:n.buffer.duration,channels:n.buffer.numberOfChannels,loop:n.loop,loopStart:n.loopStart,loopEnd:n.loopEnd});return start(...args);};return n;};
   const local=MiniGolfAudioQA.createMiniGolfLocalAudio({descriptor:desc});window.local=local;window.audio=MiniGolfAudioQA.createMiniGolfAudio(window,{resourceDescriptor:desc,getResourceText:name=>{window.resourceReads.push(name);return local.getResourceText(name);},emit:cue=>window.cues.push(cue)});window.audio.setMusicEnabled(false);
   document.getElementById("go").onclick=async()=>{window.importResult=await local.importFile(new File([raw],"local-audio.json",{type:"application/json"}));const ctx=new AudioContext(),entries=[...Object.values(pack.cues),...pack.music];window.decoded=[];for(const e of entries){const b=await MiniGolfAudioQA.decodeMiniGolfAudioEntry(ctx,e);window.decoded.push(b?{duration:b.duration,channels:b.numberOfChannels}:null);}await ctx.close();await window.audio.unlock();window.audio.start();};
  },{raw,pack,desc});await page.locator("#go").click();await page.waitForFunction(()=>window.audio.getResourceState().cues.length===7&&window.cues.includes("start"));
  const actual=await page.evaluate(()=>({state:window.audio.getResourceState(),decoded:window.decoded,reads:window.resourceReads}));assert.deepEqual(actual.reads,[desc.name]);assert.deepEqual(await page.evaluate(()=>window.importResult),{ok:true,status:"verified",data:null});assert.equal(actual.state.status,"verified");assert.equal(actual.state.musicAvailable,5);assert.equal(pack.music.length,5);assert.equal(actual.decoded.length,12);assert.ok(actual.decoded.every(x=>x&&x.duration>0&&[1,2].includes(x.channels)));assert.deepEqual(actual.state.cues.slice().sort(),Object.keys(GOLF_AUDIO_CUE_IDS).sort());assert.deepEqual(actual.state.missingMusic,GOLF_MUSIC_IDS.filter(id=>!pack.music.some(t=>t.sourceId===id)));
  await page.evaluate(()=>{window.audio.beginShot({quiet:true,wind:0,strike:0,hold:0,roll:150,movement:{shot:{bed:"miss"},steps:0,events:[]}});window.audio.updateShot(700);window.audio.updateShot(800);window.audio.beginShot({quiet:false,wind:100,strike:100,hold:20,roll:300,movement:{shot:{bed:"inner"},steps:100,events:[{type:"wall",step:10},{type:"bumper",step:20},{type:"water",step:50},{type:"cup",step:90}]}});window.audio.updateShot(1000);});
  const cues=await page.evaluate(()=>window.cues.slice());assert.equal(cues.filter(c=>c==="whiff").length,1);for(const cue of ["start","impact","metal","water","cup"])assert.equal(cues.filter(c=>c===cue).length,1,JSON.stringify(cues));
  for(const entry of pack.music){await page.evaluate(id=>{window.audio.setMusicTrack(id);window.audio.setMusicEnabled(true);},entry.id);await page.waitForFunction(id=>window.audio.getResourceState().musicTrack===id&&window.audio.getResourceState().musicPlaying,entry.id);const played=await page.evaluate(()=>window.played.filter(x=>x.loop).at(-1));assert.ok(Math.abs(played.loopStart*1000-entry.loopStartMs)<80);assert.ok(Math.abs(played.loopEnd*1000-entry.loopEndMs)<80);await page.evaluate(()=>window.audio.setMusicEnabled(false));}
  await page.evaluate(()=>{window.audio.winner();window.audio.winner();});assert.equal(await page.evaluate(()=>window.cues.filter(c=>c==="winner").length),1);await page.evaluate(()=>window.audio.dispose());assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 }finally{await browser.close();}
}

test("public synthetic original pulse pack validates via local file and decodes all cue/loop slots",{timeout:45000},async()=>{const {raw,desc}=syntheticPack();await verifyPack(raw,desc);});
test("optional private exact user-selected local pack validates and plays each cue/loop",{timeout:45000,skip:!process.env.MINI_GOLF_PRIVATE_AUDIO_PACK},async()=>{await verifyPack(await readFile(process.env.MINI_GOLF_PRIVATE_AUDIO_PACK,"utf8"),GOLF_AUDIO_RESOURCE_DESCRIPTOR);});