import {arcadeSound} from "../../shared/party-games/arcade-local-sfx.js";
import { createPartyStreamMusic } from "../../shared/party-games/stream-music.js";
import { PARTY_MUSIC_STREAMS, PARTY_SOUND_ASSETS } from "../../shared/party-games/licensed-audio.js";
import { RETRO_MUSIC, RETRO_ANNOUNCER } from "./assets.js";
import { createRetroDucking,renderRetroAmbience,renderRetroFoley,resolveRetroFoley } from "./sound-design.js";

const KEY = "autodarts-xconfig.retro-combat.audio";
const clamp = (n) => Math.min(1, Math.max(0, n));
const MAX_FOLEY_BUFFERS=128;
export function createRetroCombatAudio(windowRef, { tracks = PARTY_MUSIC_STREAMS.retro, effects = PARTY_SOUND_ASSETS.retro,
  now=windowRef?.performance?.now?.bind(windowRef.performance)??(()=>performance.now()),
  schedule=windowRef?.setTimeout?.bind(windowRef)??setTimeout, unschedule=windowRef?.clearTimeout?.bind(windowRef)??clearTimeout,
} = {}) {
  let prefs = { musicEnabled: true, musicVolume: .28, sfxEnabled: true, sfxVolume: .72 };
  try { const saved=JSON.parse(windowRef?.localStorage?.getItem(KEY)||"null"); for (const k of ["musicEnabled","sfxEnabled"]) {if(typeof saved?.[k]==="boolean") prefs[k]=saved[k];}for(const k of ["musicVolume","sfxVolume"]) if(Number.isFinite(saved?.[k]))prefs[k]=clamp(saved[k]); } catch { /* Optional local storage */ }
  let ctx=null, musicGain=null,effectGain=null,voiceGain=null,ambienceGain=null,masterGain=null;
  let voice=null,currentStage=null,requestedStage=null,activeStage=null,epoch=0,disposed=false,streamStage=null;
  let localOffset=0,localStarted=0,resumeStage=null,resumeOffset=0,ambient=null,ambientEpoch=0,priority=1;
  const localGain=stage=>{
    if(stage==="foundry"){return .861;}
    return stage==="temple"?.989:1;
  };
  const baseMusic=()=>prefs.musicEnabled?prefs.musicVolume*.65:0;
  const buffers=new Map(),foleyBuffers=new Map(),effectBuffers=new Map(),cueDurations=new Map(),ambienceBuffers=new Map();
  let announceEpoch=0,transientEpoch=0;
  const announceVoices=new Set(),transients=new Set();
  const stream=typeof windowRef?.Audio==="function"&&tracks.length?createPartyStreamMusic(windowRef,{tracks,rotationKey:KEY+".rotation",schedule,unschedule,
    fallback:{start:()=>localMusic(streamStage),stop:localStopMusic,setVolume:value=>setGain(musicGain,value*localGain(streamStage),.018)}}):null;
  const ducking=createRetroDucking({now,schedule,unschedule,onGain:refreshMusic});
  function setGain(node,value,time=.02){if(!node||!ctx){return;}const g=node.gain;if(typeof g.setTargetAtTime==="function")g.setTargetAtTime(value,ctx.currentTime,time);else g.value=value;}
  function configurePeakPath(){
    // The local music/HTML stream is deliberately independent of the FX limiter (no cross-origin media node).
    // Reserve its worst-case peak at the actual master gain; never maximize all buses on top of it.
    masterGain=ctx.createGain();masterGain.gain.value=1;
    let input=masterGain;
    masterGain.connect(ctx.destination);
    if(typeof ctx.createWaveShaper==="function"){
      const limiter=ctx.createWaveShaper(),curve=new Float32Array(2049);
      for(let i=0;i<curve.length;i++){const x=i/(curve.length-1)*2-1;curve[i]=Math.sign(x)*Math.min(1,Math.abs(x)<=.79?Math.abs(x):.79+.21*Math.tanh((Math.abs(x)-.79)/.21));}
      limiter.curve=curve;limiter.oversample="2x";limiter.connect(masterGain);input=limiter;
    }
    if(typeof ctx.createDynamicsCompressor==="function"){
      const compressor=ctx.createDynamicsCompressor();
      compressor.threshold.value=-11;compressor.knee.value=6;compressor.ratio.value=8;compressor.attack.value=.003;compressor.release.value=.14;
      compressor.connect(input);input=compressor;
    }
    // Keep source nodes separate so speech can remain intelligible, while ambience stays unobtrusive.
    effectGain.connect(input);voiceGain.connect(input);ambienceGain.connect(input);musicGain.connect(ctx.destination);
  }
  async function unlock(){
    if(disposed)return false;
    try{
      if(!ctx){const AudioContext=windowRef?.AudioContext||windowRef?.webkitAudioContext;if(!AudioContext){return false;}ctx=new AudioContext();
        musicGain=ctx.createGain();effectGain=ctx.createGain();voiceGain=ctx.createGain();ambienceGain=ctx.createGain();
        for(const n of [musicGain,effectGain,voiceGain,ambienceGain])n.gain.value=0;
        configurePeakPath();refresh();
      }
      if(ctx.state!=="running")await ctx.resume();
      if(ctx.state==="running"&&!disposed){for(const key of ["begin","perfect","flawless","gameover","him","her","recovery"])void decodeCue(key,effects[key]??RETRO_ANNOUNCER[key]).catch(()=>{});}
      return ctx.state==="running"&&!disposed;
    }catch{return false;}
  }
  function refreshMusic(gain=ducking.gain){
    const value=baseMusic()*gain;
    setGain(musicGain,value*localGain(currentStage??requestedStage??streamStage),.018);stream?.setVolume(value);
  }
  function refresh(){
    if(!ctx)return;
    const reserve=Math.min(.65,baseMusic());
    setGain(masterGain,Math.max(.16,.84-reserve),.015);
    setGain(effectGain,prefs.sfxEnabled?prefs.sfxVolume*priority:0,.018);
    setGain(voiceGain,prefs.sfxEnabled?prefs.sfxVolume*.95:0,.012);
    setGain(ambienceGain,prefs.musicEnabled&&prefs.sfxEnabled?prefs.sfxVolume*.2*priority:0,.04);
    refreshMusic();
  }
  function localStopMusic(remember=true){
    epoch++;
    if(voice&&remember&&Number.isFinite(voice.buffer?.duration)&&voice.buffer.duration>0){
      resumeStage=currentStage;resumeOffset=(localOffset+Math.max(0,ctx.currentTime-localStarted))%voice.buffer.duration;
    }
    requestedStage=null;currentStage=null;
    if(voice){try{voice.stop();voice.disconnect();}catch { /* already stopped */ }voice=null;}
  }
  function decodeLocal(stage){
    if(!ctx||!RETRO_MUSIC[stage])return Promise.resolve(null);
    let promise=buffers.get(stage);
    if(!promise){
      const bytes=Uint8Array.from(globalThis.atob(RETRO_MUSIC[stage]),c=>c.codePointAt(0)).buffer;
      promise=ctx.decodeAudioData(bytes);buffers.set(stage,promise);
      promise.catch(()=>{if(buffers.get(stage)===promise)buffers.delete(stage);});
    }
    return promise;
  }
  async function localMusic(stage){
    if(!RETRO_MUSIC[stage]||disposed)return false;
    if(currentStage===stage&&voice)return true;
    if(requestedStage===stage)return false;
    localStopMusic();requestedStage=stage;const token=epoch;
    if(!await unlock()||token!==epoch||!prefs.musicEnabled){if(token===epoch){requestedStage=null;}return false;}
    try {const buffer=await decodeLocal(stage);
      if(!buffer||disposed||token!==epoch||!prefs.musicEnabled)return false;
      const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.loopStart=0;source.loopEnd=buffer.duration;source.connect(musicGain);
      localOffset=resumeStage===stage&&buffer.duration>0?resumeOffset%buffer.duration:0;localStarted=ctx.currentTime;
      source.start(0,localOffset);voice=source;currentStage=stage;requestedStage=null;refresh();return true;
    }catch{if(token===epoch){requestedStage=null;}return false;}
  }
  function stopAmbience(){ambientEpoch++;if(ambient){try{ambient.stop();ambient.disconnect();}catch{ /* already ended */ }ambient=null;}}
  async function ambience(stage){
    if(!prefs.musicEnabled||!prefs.sfxEnabled||!stage||disposed)return false;
    if(ambient&&ambient.stage===stage)return true;
    stopAmbience();const token=ambientEpoch;
    if(!await unlock()||token!==ambientEpoch||disposed||activeStage!==stage||!prefs.sfxEnabled||!prefs.musicEnabled)return false;
    try{
      let buffer=ambienceBuffers.get(stage);if(!buffer){const data=renderRetroAmbience(stage,ctx.sampleRate);buffer=ctx.createBuffer(1,data.length,ctx.sampleRate);buffer.getChannelData(0).set(data);ambienceBuffers.set(stage,buffer);}
      const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.loopStart=0;source.loopEnd=buffer.duration;source.stage=stage;source.connect(ambienceGain);ambient=source;source.start();return true;
    }catch{return false;}
  }
  function stopMusic(){stopAmbience();activeStage=null;stream?.stop();localStopMusic();ducking.reset();}
  function newMatch(){stopMusic();streamStage=null;resumeStage=null;resumeOffset=0;}
  function music(stage){
    if(disposed||!RETRO_MUSIC[stage])return Promise.resolve(false);
    activeStage=stage;void ambience(stage);
    if(prefs.musicEnabled)void unlock().then(ok=>{if(ok&&!disposed&&activeStage===stage&&prefs.musicEnabled)void decodeLocal(stage).catch(()=>{});});
    if(!stream)return localMusic(stage);
    if(!prefs.musicEnabled)return Promise.resolve(false);
    if(streamStage!==stage){stream.newSession();streamStage=stage;}
    refreshMusic();return stream.start();
  }
  function duck(seconds=.8){if(!disposed&&prefs.musicEnabled)ducking.duck(seconds);}
  async function decodeCue(name,encoded){
    if(!encoded||!ctx)return null;
    const cacheKey=name+":"+encoded.length;let promise=effectBuffers.get(cacheKey);
    if(!promise){
      promise=ctx.decodeAudioData(Uint8Array.from(globalThis.atob(encoded),c=>c.codePointAt(0)).buffer).then(buffer=>{if(!disposed&&Number.isFinite(buffer?.duration)){cueDurations.set(name,buffer.duration);}return buffer;});
      effectBuffers.set(cacheKey,promise);
      promise.catch(()=>{if(effectBuffers.get(cacheKey)===promise)effectBuffers.delete(cacheKey);});
    }
    return promise;
  }
  function playTransient(buffer,level,durationLimit=Infinity){
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=level;source.connect(gain);gain.connect(effectGain);
    transients.add(source);source.onended=()=>{transients.delete(source);try{source.disconnect();gain.disconnect();}catch{ /* no-op */ }};
    if(Number.isFinite(durationLimit)){const duration=Math.min(buffer.duration,durationLimit);fadeTail(gain,duration,level);source.start(0,0,duration);}else source.start();
  }
  function playFoley(kind,meta,{gainScale=1,durationLimit=Infinity}={}){
    if(ctx?.state!=="running"||!prefs.sfxEnabled||disposed)return false;
    const spec=resolveRetroFoley(kind,meta);if(!spec)return false;
    try{
      const local=spec.family==="impact"&&spec.pose==="highpunch"?arcadeSound(windowRef,"retro-hit"):null;
      let buffer=local??foleyBuffers.get(spec.key);
      if(!buffer){
        const data=renderRetroFoley(spec,ctx.sampleRate);if(!data)return false;
        buffer=ctx.createBuffer(1,data.length,ctx.sampleRate);buffer.getChannelData(0).set(data);
        if(foleyBuffers.size>=MAX_FOLEY_BUFFERS)foleyBuffers.delete(foleyBuffers.keys().next().value);
        foleyBuffers.set(spec.key,buffer);
      }
      playTransient(buffer,spec.gain*gainScale,durationLimit);
      const accent=["combo-impact","finisher-impact"].includes(spec.family)&&arcadeSound(windowRef,"retro-special");if(accent){playTransient(accent,.3);}return true;
    }catch{return false;}
  }
  function fadeTail(node,duration,level){
    const at=ctx.currentTime,fade=Math.min(.08,duration*.35);const param=node.gain;
    if(typeof param.setValueAtTime==="function"&&typeof param.linearRampToValueAtTime==="function"){
      param.setValueAtTime(level,at);param.setValueAtTime(level,at+duration-fade);param.linearRampToValueAtTime(0,at+duration);
    }
  }
  async function playRecovery(meta){
    const token=transientEpoch,calledAt=now(),windowMs=Number.isFinite(meta.durationMs)?meta.durationMs:800;
    const remaining=()=>Math.min(.54,Math.max(0,(windowMs-(now()-calledAt)-8)/1000));
    if(ctx?.state!=="running"||!prefs.sfxEnabled||disposed)return false;
    try{
      const buffer=await decodeCue("recovery",effects.recovery);
      if(disposed||token!==transientEpoch||!prefs.sfxEnabled)return false;
      const durationLimit=remaining();if(durationLimit<.08)return false;
      if(!buffer)return playFoley("recovery",meta,{durationLimit});
      const duration=Math.min(durationLimit,buffer.duration);const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=buffer;gain.gain.value=.78;fadeTail(gain,duration,.78);source.connect(gain);gain.connect(effectGain);
      transients.add(source);source.onended=()=>{transients.delete(source);try{source.disconnect();gain.disconnect();}catch{/* no-op */}};source.start(0,0,duration);
      if(meta.fighter){playFoley("recovery",meta,{gainScale:.23,durationLimit});}return true;
    }catch{const durationLimit=remaining();if(!disposed&&token===transientEpoch&&prefs.sfxEnabled&&durationLimit>=.08){return playFoley("recovery",meta,{durationLimit});}return false;}
  }
  async function playLicensed(kind){
    const token=transientEpoch;
    if(!effects[kind]||ctx?.state!=="running"||!prefs.sfxEnabled||disposed)return false;
    try{const buffer=await decodeCue(kind,effects[kind]);if(!buffer||disposed||token!==transientEpoch||!prefs.sfxEnabled)return false;
      const source=ctx.createBufferSource();source.buffer=buffer;source.connect(effectGain);transients.add(source);source.onended=()=>{transients.delete(source);source.disconnect();};source.start();return true;
    }catch{return false;}
  }
  function effect(kind,meta={}){
    if(kind==="perfect"&&(effects.perfect||RETRO_ANNOUNCER.perfect)){void announceSequence(["perfect"]);return;}
    if(kind==="begin"||kind==="round"){if(effects.begin||RETRO_ANNOUNCER.begin)void announceSequence(["begin"]);else {playFoley("round",meta);}return;}
    // Preserve the approved recovery sample, shortened with a soft tail; optional quiet elemental texture.
    if(kind==="recovery"&&effects.recovery){void playRecovery(meta);return;}
    if(effects[kind]){void playLicensed(kind);return;}
    playFoley(kind,meta);
  }
  function stopVoices(){
    for(const source of announceVoices){try{source.stop();source.disconnect();}catch { /* already ended */ }}
    announceVoices.clear();priority=1;refresh();
  }
  function cancelTransient(){
    announceEpoch++;transientEpoch++;
    for(const source of transients){try{source.stop();source.disconnect();}catch { /* already stopped */ }}
    transients.clear();stopVoices();ducking.reset();
  }
  async function announceSequence(keys){
    const token=++announceEpoch;if(!prefs.sfxEnabled||disposed)return false;
    try{
      if(ctx?.state!=="running"&&!await unlock())return false;
      if(disposed||token!==announceEpoch||!prefs.sfxEnabled)return false;
      const streams=await Promise.all(keys.map(key=>decodeCue(key,effects[key]??RETRO_ANNOUNCER[key])));
      if(disposed||token!==announceEpoch||!prefs.sfxEnabled||streams.some(a=>!a))return false;
      stopVoices();priority=.46;refresh();
      const duration=streams.reduce((sum,buffer)=>sum+buffer.duration,0)+.12*Math.max(0,streams.length-1);duck(duration+.1);let at=ctx.currentTime;
      for(const buffer of streams){
        const source=ctx.createBufferSource();source.buffer=buffer;source.connect(voiceGain);announceVoices.add(source);
        source.onended=()=>{announceVoices.delete(source);source.disconnect();if(!announceVoices.size){priority=1;refresh();}};
        source.start(at);at+=buffer.duration+.12;
      }
      return true;
    }catch{return false;}
  }
  function announce(text){return announceSequence([/her/i.test(text)?"her":"him"]);}
  function announcementLeadMs(text){const key=/her/i.test(text)?"her":"him";return Math.max(1300,Math.ceil((cueDurations.get(key)??1.18)*1000)+120);}
  function victory({flawless=false,matchEnded=false}={}){const keys=[];if(flawless&&effects.flawless){keys.push("flawless");}if(matchEnded&&effects.gameover){keys.push("gameover");}if(keys.length){return announceSequence(keys);}effect("victory");return Promise.resolve(true);}
  function update(partial){
    for(const k of ["musicEnabled","sfxEnabled"])if(typeof partial[k]==="boolean")prefs[k]=partial[k];
    for(const k of ["musicVolume","sfxVolume"])if(Number.isFinite(partial[k]))prefs[k]=clamp(partial[k]);
    refresh();
    if(!prefs.sfxEnabled){cancelTransient();stopAmbience();}
    else if(activeStage&&prefs.musicEnabled)void ambience(activeStage);
    if(!prefs.musicEnabled)stopMusic();
    try{windowRef?.localStorage?.setItem(KEY,JSON.stringify(prefs));}catch { /* optional */ }
  }
  return {unlock,music,stopMusic,newMatch,effect,announce,announcementLeadMs,victory,cancelTransient,duck,update,getPreferences:()=>({...prefs}),
    dispose(){disposed=true;cancelTransient();stopMusic();stream?.dispose();ducking.dispose();buffers.clear();effectBuffers.clear();cueDurations.clear();foleyBuffers.clear();ambienceBuffers.clear();try{ctx?.close()?.catch?.(()=>{});}catch { /* optional */ }}};
}
