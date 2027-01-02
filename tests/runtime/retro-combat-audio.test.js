import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { RETRO_RECORDED_PCM } from "../../src/features/retro-combat/recorded-foley-assets.js";
import { createRetroCombatAudio } from "../../src/features/retro-combat/audio.js";
import { RETRO_FOLEY_FIGHTERS,RETRO_FOLEY_POSES,createRetroDucking,recordedFoleyFamily,renderRetroAmbience,renderRetroFoley,resolveRetroFoley,retroSoundHash } from "../../src/features/retro-combat/sound-design.js";

const digest=data=>createHash("sha256").update(Buffer.from(data.buffer,data.byteOffset,data.byteLength)).digest("hex");
const max=data=>data.reduce((v,s)=>Math.max(v,Math.abs(s)),0);
const rms=data=>Math.sqrt(data.reduce((v,s)=>v+s*s,0)/data.length);
function variantMeta(meta){const picked=new Map();for(let i=0;i<30&&picked.size<3;i++){const m={...meta,variantKey:i};picked.set(resolveRetroFoley("impact",m).variant,m);}return [...picked.values()];}

test("legacy sound hashes remain exact for BMP, astral symbols and isolated surrogates",()=>{ assert.deepEqual([null,"","ascii","\u00e4\u00f6\u00fc","\u{1f600}","\u{10437}","\ud800","\udc00","x\u{1f600}y","\u0301",123].map(retroSoundHash),[2166136261,2166136261,301489840,3969328665,931276136,58839948,75617567,75204895,1505793045,68021900,1916298011]); });

test("four perceptually separated attack families, deterministic 3 variants and ordered ring peaks",()=>{
  const families=new Set();
  for(const pose of RETRO_FOLEY_POSES){
    const voices=new Set();
    for(const meta of variantMeta({pose,fighter:"inferno"})){
      const spec=resolveRetroFoley("impact",meta),data=renderRetroFoley(spec,24000);
      assert.equal(digest(data),digest(renderRetroFoley(spec,24000))); assert.ok(data.length>1000);
      assert.ok(max(data)>.65 && max(data)<=.701);
      assert.ok(rms(data)>.025); assert.ok(Math.abs(data[0])<.001&&Math.abs(data.at(-1))<.001);
      voices.add(digest(data));families.add(digest(data));
    }
    assert.equal(voices.size,3);
    const gains=[1,2,3].map(level=>{const spec=resolveRetroFoley("impact",{pose,level,variantKey:1});return max(renderRetroFoley(spec,24000))*spec.gain;});
    assert.ok(gains[0]<gains[1]&&gains[1]<gains[2]&&gains[2]<.59);
    const actualRing=["S","D","T"].map(ring=>resolveRetroFoley("impact",{pose,level:3,ring,variantKey:1}).gain);
    assert.ok(actualRing[0]<actualRing[1]&&actualRing[1]<actualRing[2]&&actualRing[2]<=.82);
  }
  assert.equal(RETRO_FOLEY_POSES.length,4);assert.equal(families.size,12);
});

test("high, low and jump blocks have distinct dry signatures and no attack strength scaling",()=>{
  const hashes=new Set();for(const pose of ["roundhouse","lowkick","jumpkick"]){const spec=resolveRetroFoley("block",{pose,level:3});
    assert.equal(spec.gain,resolveRetroFoley("block",{pose,level:1}).gain);
    const b=renderRetroFoley(spec,24000);assert.ok(b.length<7000);assert.ok(max(b)<=.701);hashes.add(digest(b));}
  assert.equal(hashes.size,3);
});

test("eight unique elemental sound sequences and shorter heal cues are bounded and non-silent",()=>{
  assert.equal(RETRO_FOLEY_FIGHTERS.length,8);
  for(const family of ["charge","projectile","combo-impact","combo-tail","finisher-charge","finisher-projectile","finisher-impact","finisher-tail"]){
    const hashes=new Set();for(const fighter of RETRO_FOLEY_FIGHTERS){const spec=resolveRetroFoley(family,{fighter,level:3});const data=renderRetroFoley(spec,24000);
      assert.ok(rms(data)>.008&&max(data)<=.701);hashes.add(digest(data));}
    assert.equal(hashes.size,8,family);
  }
  for(const [family,time] of [["recovery",.54],["perfect-heal",.82],["ko",.50],["daze",.35]]){
    const spec=resolveRetroFoley(family),data=renderRetroFoley(spec,24000);assert.equal(data.length,Math.round(time*24000));assert.ok(rms(data)>.007);
  }
  assert.ok(resolveRetroFoley("combo-impact",{level:3}).gain>resolveRetroFoley("impact",{level:3}).gain);
  assert.equal(resolveRetroFoley("unknown"),null);
});

test("two distinct quiet ambience loops are bounded and their seam has no outlier sample jump",()=>{
  const foundry=renderRetroAmbience("foundry",24000),temple=renderRetroAmbience("temple",24000);
  assert.equal(foundry.length,96000);assert.notEqual(digest(foundry),digest(temple));
  for(const a of [foundry,temple]){
    assert.ok(rms(a)>.002&&rms(a)<.09);assert.ok(max(a)<.24);
    const seam=Math.abs(a[0]-a.at(-1));assert.ok(seam<.02,seam);
  }
});
function clock(){let now=0,id=0;const timers=new Map();function schedule(fn,ms){timers.set(++id,{fn,at:now+ms});return id;}
  function unschedule(i){timers.delete(i);}function advance(ms){const end=now+ms;while(true){const next=[...timers.entries()].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>end)break;now=next[1].at;timers.delete(next[0]);next[1].fn();}now=end;}
  return{now:()=>now,timers,schedule,unschedule,advance};
}
test("music ducking is −7.54dB, ramps in 40ms, extends on overlapping cues and releases smoothly in 180ms",()=>{
  const c=clock(),events=[],d=createRetroDucking({...c,onGain:g=>events.push(g)});
  d.duck(.10);assert.equal(d.gain,1);c.advance(20);assert.ok(d.gain<1&&d.gain>.42);c.advance(20);assert.ok(Math.abs(d.gain-.42)<1e-10);
  assert.ok(Math.abs(20*Math.log10(d.gain)+7.535)<.01);
  c.advance(70);d.duck(.17);c.advance(200);assert.ok(d.gain<1);c.advance(80);assert.ok(d.gain>.42&&d.gain<1);c.advance(130);assert.equal(d.gain,1);
  d.duck(2);c.advance(40);d.reset();assert.equal(d.gain,1);assert.equal(c.timers.size,0);d.dispose();assert.ok(events.length>10);
});

const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture({deferVoice=false}={}){
  const c=clock(),sources=[],starts=[],nodes=[],media=[],storage=new Map(),decodeRequests=[];
  const param=(value=1)=>({value,automation:[],setTargetAtTime(v){this.value=v;},setValueAtTime(v,at){this.automation.push([v,at]);},linearRampToValueAtTime(v,at){this.automation.push([v,at]);}});
  function node(kind){const n={kind,connections:[],connect(target){this.connections.push(target);return target;},disconnect(){this.connections=[];}};nodes.push(n);return n;}
  class AudioContext{
    constructor(){this.state="suspended";this.destination=node("destination");this.sampleRate=24000;}
    get currentTime(){return c.now()/1000;}
    async resume(){this.state="running";}async close(){this.state="closed";}
    createGain(){return Object.assign(node("gain"),{gain:param()});}
    createWaveShaper(){return node("limiter");}
    createDynamicsCompressor(){return Object.assign(node("compressor"),{threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()});}
    createBuffer(channels,length,rate){const data=new Float32Array(length);return{duration:length/rate,data,getChannelData(){return data;}};}
    decodeAudioData(bytes){
      const size=bytes.byteLength,duration=size>100000?30:.95;
      if(deferVoice&&size<100000){return new Promise(resolve=>decodeRequests.push(()=>resolve({duration,size})));}
      return Promise.resolve({duration,size});
    }
    createBufferSource(){let timer;const n=Object.assign(node("source"),{loop:false,stopped:false,
      start(at=0,offset=0,duration=n.buffer?.duration??0){starts.push({source:n,at,offset,duration,clock:c.now()});if(!n.loop)timer=c.schedule(()=>{n.stopped=true;n.onended?.();},Math.max(0,at*1000-c.now())+duration*1000);},
      stop(){if(n.stopped)return;n.stopped=true;if(timer)c.unschedule(timer);n.onended?.();}
    });sources.push(n);return n;}
  }
  class Audio extends EventTarget{constructor(){super();media.push(this);this.currentTime=0;this.duration=60;this.volume=1;this.paused=true;this.src="";}
    play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}removeAttribute(){this.src="";}load(){}fire(event){this.dispatchEvent(new Event(event));}}
  const effects=Object.fromEntries(["begin","perfect","flawless","gameover","him","her","recovery"].map((k,i)=>[k,btoa(String.fromCharCode(i))]));
  const windowRef={AudioContext,Audio,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
  const audio=createRetroCombatAudio(windowRef,{effects,tracks:[{url:"https://fixture.invalid/a",gain:.5},{url:"https://fixture.invalid/b",gain:.25}],...c});
  return{audio,c,sources,starts,nodes,media,storage,decodeRequests};
}
test("predecoded voice sequence owns the speech bus, smoothly ducks music, and round 2/3 cues work without restarting stream",async()=>{
  const f=fixture();assert.equal(await f.audio.unlock(),true);await f.audio.music("foundry");await flush();
  assert.equal(f.media.length,1);assert.equal(f.media[0].volume,.28*.65*.5);
  f.audio.effect("begin");await flush();const begin=f.starts.at(-1).source;assert.ok(begin.buffer.size<100000);assert.equal(f.audio.announcementLeadMs("Finish Him"),1300);assert.equal(f.audio.announcementLeadMs("Finish Her"),1300);
  f.c.advance(20);assert.ok(f.media[0].volume<.28*.65*.5&&f.media[0].volume>.28*.65*.5*.42);
  f.c.advance(20);assert.ok(Math.abs(f.media[0].volume-.28*.65*.5*.42)<.001);f.c.advance(1500);
  assert.equal(f.media[0].volume,.28*.65*.5);
  for(let i=0;i<2;i++){f.audio.effect("round");await flush();f.c.advance(1400);}
  assert.equal(f.starts.filter(s=>s.source.buffer?.size===1).length,3);assert.equal(f.media.length,1);
  f.audio.effect("perfect");await flush();f.c.advance(40);f.audio.effect("combo-impact",{fighter:"tidal"});
  const shot=f.starts.at(-1).source;assert.ok(shot.buffer.data);assert.ok(shot.connections[0].gain.value>.8);
  f.audio.cancelTransient();assert.equal(shot.stopped,true);assert.equal(f.media[0].volume,.28*.65*.5);
  f.audio.dispose();
});
test("late voice decode after cancel/mute is ignored; ambience only one per active stage; preferences persisted",async()=>{
  const f=fixture({deferVoice:true});await f.audio.unlock();await f.audio.music("foundry");await flush();
  const loop=f.sources.find(s=>s.loop);assert.ok(loop);f.audio.effect("perfect");
  f.audio.cancelTransient();for(const resolve of f.decodeRequests)resolve();await flush();
  assert.equal(f.starts.filter(s=>s.source.buffer?.size===1).length,0);
  await f.audio.music("foundry");await flush();assert.equal(f.sources.filter(s=>s.loop&&!s.stopped).length,1);
  await f.audio.music("temple");await flush();assert.equal(loop.stopped,true);assert.equal(f.sources.filter(s=>s.loop&&!s.stopped).length,1);
  f.audio.effect("block",{pose:"lowkick"});const block=f.starts.at(-1).source;f.audio.update({sfxEnabled:false});assert.equal(block.stopped,true);
  assert.equal(f.sources.filter(s=>s.loop&&!s.stopped).length,0);
  const count=f.starts.length;f.audio.effect("impact");assert.equal(f.starts.length,count);
  f.audio.update({sfxEnabled:true,sfxVolume:.42});await flush();assert.equal(f.sources.filter(s=>s.loop&&!s.stopped).length,1);
  f.audio.update({musicEnabled:false});assert.equal(f.sources.filter(s=>s.loop&&!s.stopped).length,0);
  assert.ok(f.media.every(m=>m.paused));assert.equal(JSON.parse(f.storage.get("autodarts-xconfig.retro-combat.audio")).musicEnabled,false);
  f.audio.dispose();assert.equal(f.c.timers.size,0);
});

test("stream failure falls back locally, smooth duck survives fallback, and pause resumes same local offset",async()=>{
  const f=fixture();await f.audio.unlock();await f.audio.music("foundry");await flush();
  f.media[0].fire("error");await flush();f.media[1].fire("error");await flush();await flush();
  const voice=f.sources.find(s=>s.loop&&s.buffer?.size>100000);assert.ok(voice);
  const musicGain=voice.connections[0];assert.ok(musicGain.gain.value>0);
  f.audio.duck(.5);f.c.advance(20);const part=musicGain.gain.value;f.c.advance(20);assert.ok(musicGain.gain.value<part);
  f.c.advance(5000);f.audio.stopMusic();const count=f.starts.length;await f.audio.music("foundry");await flush();
  const restored=f.starts.slice(count).find(s=>s.source.buffer?.size>100000);assert.ok(restored);assert.ok(restored.offset>4&&restored.offset<6);
  f.audio.dispose();assert.equal(f.c.timers.size,0);
});

test("recovery retains licensed sample with short faded playback and quieter fighter texture; reduced motion, mute and undo stay bounded",async()=>{
  const f=fixture();await f.audio.unlock();await flush();f.audio.effect("recovery",{fighter:"tidal",durationMs:790});await flush();
  const [licensed,texture]=f.starts;assert.ok(licensed.source.buffer.size===1);assert.ok(texture.source.buffer.data);assert.equal(licensed.duration,.54);assert.equal(texture.duration,.54);
  assert.ok(texture.source.connections[0].gain.value<licensed.source.connections[0].gain.value*.2);assert.equal(licensed.source.connections[0].gain.automation.at(-1)[0],0);
  f.c.advance(550);assert.ok(licensed.source.stopped&&texture.source.stopped);
  f.audio.effect("recovery",{fighter:"volt",durationMs:400});await flush();assert.ok(f.starts.at(-1).duration<.4);assert.notEqual(digest(texture.source.buffer.data),digest(f.starts.at(-1).source.buffer.data));
  const active=f.starts.slice(-2);f.audio.cancelTransient();assert.ok(active.every(x=>x.source.stopped));
  const count=f.starts.length;f.audio.effect("recovery",{fighter:"volt"});f.audio.update({sfxEnabled:false});await flush();assert.equal(f.starts.length,count);f.audio.dispose();
});
test("recorded contact material matches declared provenance for all 24 variants and resamples synchronously",()=>{
 const provenance=JSON.parse(readFileSync(new URL("../../docs/party-games/games/retro-combat-foley.json",import.meta.url),"utf8"));
 assert.equal(provenance.variants.length,24);assert.equal(Object.values(RETRO_RECORDED_PCM).flat().length,24);assert.equal(provenance.sources[0].license,"CC BY 3.0 US");
 const hashes=new Set();for(const [kind,pose] of [["impact","highpunch"],["impact","roundhouse"],["impact","lowkick"],["impact","jumpkick"],["block","roundhouse"],["block","lowkick"],["block","jumpkick"],["land","jumpkick"]]){
  const metas=variantMeta({pose,fighter:"inferno"});for(const meta of metas){const spec=resolveRetroFoley(kind,{...meta,level:2,ring:"D"});const key=recordedFoleyFamily(spec),bytes=Buffer.from(RETRO_RECORDED_PCM[key][spec.variant],"base64");const sha=createHash("sha256").update(bytes).digest("hex");hashes.add(sha);
   const entry=provenance.variants.find(x=>x.family===key&&x.variant===spec.variant);assert.equal(sha,entry.pcmSha256);const data=renderRetroFoley(spec,24000);assert.equal(data.length,bytes.length/2);for(let i=0;i<data.length;i++)assert.ok(Math.abs(data[i]-bytes.readInt16LE(i*2)/32767)<1e-7);
   const scaled=renderRetroFoley(spec,48000);assert.equal(scaled.length,data.length*2);assert.ok(max(scaled)<=.701&&max(scaled)>.65);assert.ok(Math.abs(scaled[0])<.001&&Math.abs(scaled.at(-1))<.001);
  }
 }assert.equal(hashes.size,24);
 const sourceFile=readFileSync(new URL("../../src/features/retro-combat/recorded-foley-assets.js",import.meta.url));assert.equal(createHash("sha256").update(sourceFile).digest("hex"),provenance.moduleSha256);
 assert.ok(provenance.spectrum.every(v=>v.maxBinPct<10&&v.low80Pct<40));
});