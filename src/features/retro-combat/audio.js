import { createPartyStreamMusic } from "../../shared/party-games/stream-music.js";
import { PARTY_MUSIC_STREAMS, PARTY_SOUND_ASSETS } from "../../shared/party-games/licensed-audio.js";
import { RETRO_MUSIC, RETRO_ANNOUNCER } from "./assets.js";

const KEY = "autodarts-xconfig.retro-combat.audio";
const clamp = (n) => Math.min(1, Math.max(0, n));
export function createRetroCombatAudio(windowRef, { tracks = PARTY_MUSIC_STREAMS.retro, effects = PARTY_SOUND_ASSETS.retro } = {}) {
  let prefs = { musicEnabled: true, musicVolume: .28, sfxEnabled: true, sfxVolume: .72 };
  try { const saved=JSON.parse(windowRef?.localStorage?.getItem(KEY)||"null"); for (const k of ["musicEnabled","sfxEnabled"]) if(typeof saved?.[k]==="boolean") prefs[k]=saved[k];for(const k of ["musicVolume","sfxVolume"]) if(Number.isFinite(saved?.[k]))prefs[k]=clamp(saved[k]); } catch { /* Optional local storage */ }
  let ctx=null, musicGain=null, effectGain=null, voice=null, currentStage=null, requestedStage=null, epoch=0, disposed=false;
  let streamStage=null;
  const localGain=stage=>stage==="foundry"?.861:stage==="temple"?.989:1;
  const stream=typeof windowRef?.Audio==="function"&&tracks.length?createPartyStreamMusic(windowRef,{tracks,rotationKey:KEY+".rotation",fallback:{start:()=>localMusic(streamStage),stop:localStopMusic,setVolume:value=>{if(musicGain)musicGain.gain.setTargetAtTime(value*localGain(streamStage),ctx.currentTime,.03);}}}):null;
  const buffers=new Map();let announceEpoch=0, transientEpoch=0;const announceVoices=new Set(),transients=new Set(),effectBuffers=new Map();
  async function unlock() {
    if(disposed)return false;
    try {
      if(!ctx){const AudioContext=windowRef?.AudioContext||windowRef?.webkitAudioContext;if(!AudioContext)return false;ctx=new AudioContext();musicGain=ctx.createGain();effectGain=ctx.createGain();musicGain.connect(ctx.destination);effectGain.connect(ctx.destination);refresh();}
      if(ctx.state!=="running")await ctx.resume();
      return ctx.state==="running"&&!disposed;
    } catch {return false;}
  }
  function refresh(){if(!ctx)return;musicGain.gain.setTargetAtTime(prefs.musicEnabled?prefs.musicVolume*.65*localGain(currentStage??requestedStage):0,ctx.currentTime,.03);effectGain.gain.setTargetAtTime(prefs.sfxEnabled?prefs.sfxVolume:0,ctx.currentTime,.02);}
  function localStopMusic(){epoch++;requestedStage=null;currentStage=null;if(voice){try{voice.stop();voice.disconnect();}catch { /* already stopped */ }voice=null;}}
  async function localMusic(stage) {
    if(!RETRO_MUSIC[stage]||disposed)return false;
    if(currentStage===stage&&voice)return true;
    if(requestedStage===stage)return false;
    localStopMusic();requestedStage=stage;const token=epoch;
    if(!await unlock()||token!==epoch||!prefs.musicEnabled){if(token===epoch)requestedStage=null;return false;}
    try {let buffer=buffers.get(stage);
      if(!buffer){const bytes=Uint8Array.from(globalThis.atob(RETRO_MUSIC[stage]),c=>c.charCodeAt(0)).buffer;buffer=await ctx.decodeAudioData(bytes);if(!disposed)buffers.set(stage,buffer);}
      if(disposed||token!==epoch||!prefs.musicEnabled)return false;
      const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.loopStart=0;source.loopEnd=buffer.duration;source.connect(musicGain);source.start(0);voice=source;currentStage=stage;requestedStage=null;refresh();return true;
    }catch{if(token===epoch)requestedStage=null;return false;}
  }
  function stopMusic(){stream?.stop();localStopMusic();}
  function newMatch(){stopMusic();streamStage=null;}
  function music(stage){if(!stream)return localMusic(stage);if(disposed||!prefs.musicEnabled||!RETRO_MUSIC[stage])return Promise.resolve(false);if(streamStage!==stage){stream.newSession();streamStage=stage;}stream.setVolume(prefs.musicVolume*.65);return stream.start();}
  function duck(seconds=.8){if(stream){stream.duck(seconds);return;}if(!ctx||!prefs.musicEnabled)return;const t=ctx.currentTime;musicGain.gain.cancelScheduledValues(t);musicGain.gain.setTargetAtTime(prefs.musicVolume*.65*localGain(currentStage)*.42,t,.035);musicGain.gain.setTargetAtTime(prefs.musicVolume*.65*localGain(currentStage),t+seconds,.15);}
  function tone(freq,end,seconds,volume,type="sine") {if(!ctx||ctx.state!=="running"||!prefs.sfxEnabled)return;const t=ctx.currentTime,g=ctx.createGain(),o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+seconds);g.gain.setValueAtTime(Math.max(.001,volume),t);g.gain.exponentialRampToValueAtTime(.001,t+seconds);o.connect(g);g.connect(effectGain);transients.add(o);o.start(t);o.stop(t+seconds);o.onended=()=>{transients.delete(o);try{o.disconnect();g.disconnect();}catch{ /* no-op */ }};}
  function noise(seconds,frequency,volume,kind="bandpass") {if(!ctx||ctx.state!=="running"||!prefs.sfxEnabled)return;const len=Math.ceil(ctx.sampleRate*seconds),buffer=ctx.createBuffer(1,len,ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/len,2);const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();source.buffer=buffer;filter.type=kind;filter.frequency.value=frequency;gain.gain.value=volume;source.connect(filter);filter.connect(gain);gain.connect(effectGain);transients.add(source);source.start();source.onended=()=>{transients.delete(source);source.disconnect();filter.disconnect();gain.disconnect();};}
  async function decodeCue(name,encoded){if(!encoded||!ctx)return null;const cacheKey=name+":"+encoded.length;let buffer=effectBuffers.get(cacheKey);if(!buffer){buffer=await ctx.decodeAudioData(Uint8Array.from(globalThis.atob(encoded),c=>c.charCodeAt(0)).buffer);if(!disposed)effectBuffers.set(cacheKey,buffer);}return buffer;}
  async function playLicensed(kind){const token=transientEpoch;if(!effects[kind]||!ctx||ctx.state!=="running"||!prefs.sfxEnabled||disposed)return;try{const buffer=await decodeCue(kind,effects[kind]);if(!buffer||disposed||token!==transientEpoch||!prefs.sfxEnabled)return;const source=ctx.createBufferSource();source.buffer=buffer;source.connect(effectGain);transients.add(source);source.onended=()=>{transients.delete(source);source.disconnect();};source.start();}catch { /* optional sound */ }}
  function effect(kind){if(effects[kind]){if(kind==="perfect"||kind==="begin")duck(1.3);void playLicensed(kind);return;}switch(kind){case "step":tone(72,40,.12,.17);noise(.12,600,.08);break;case "dash":noise(.25,1350,.23);break;case "chip":tone(156,95,.09,.18);noise(.075,2300,.12);break;case "impact":tone(105,40,.25,.58);noise(.18,1900,.43);break;case "perfect":tone(98,36,.58,.75);noise(.48,850,.55);tone(460,700,.32,.13,"triangle");duck(.45);break;case "big":tone(96,34,.5,.75);noise(.42,850,.55);duck(.35);break;case "miss":noise(.25,1800,.13);break;case "recovery":tone(420,680,.5,.14,"triangle");tone(630,840,.6,.1,"triangle");break;case "projectile":noise(.38,1050,.36);tone(180,74,.38,.15,"triangle");break;case "finisher":duck(2.4);tone(75,28,1.2,.62);noise(1.3,720,.44);break;case "victory":tone(225,340,.45,.2,"triangle");break;default:break;}}
  function cancelTransient(){announceEpoch++;transientEpoch++;for(const source of [...transients,...announceVoices]){try{source.stop();source.disconnect();}catch { /* already stopped */ }}transients.clear();announceVoices.clear();if(ctx&&musicGain){musicGain.gain.cancelScheduledValues(ctx.currentTime);refresh();}}
  async function announceSequence(keys){const token=++announceEpoch;if(!prefs.sfxEnabled||!ctx||ctx.state!=="running"||disposed)return false;
    try{const streams=await Promise.all(keys.map(key=>decodeCue(key,effects[key]??RETRO_ANNOUNCER[key])));if(disposed||token!==announceEpoch||!prefs.sfxEnabled||streams.some(a=>!a))return false;
      for(const source of announceVoices){try{source.stop();source.disconnect();}catch { /* ended */ }}announceVoices.clear();
      const duration=streams.reduce((sum,buffer)=>sum+buffer.duration+.12,0);duck(duration);let at=ctx.currentTime;
      for(const buffer of streams){const source=ctx.createBufferSource();source.buffer=buffer;source.connect(effectGain);announceVoices.add(source);source.onended=()=>{announceVoices.delete(source);source.disconnect();};source.start(at);at+=buffer.duration+.12;}return true;
    }catch{return false;}}
  function announce(text){return announceSequence([/her/i.test(text)?"her":"him"]);}
  function victory({flawless=false,matchEnded=false}={}){const keys=[];if(flawless&&effects.flawless)keys.push("flawless");if(matchEnded&&effects.gameover)keys.push("gameover");if(keys.length)return announceSequence(keys);effect("victory");return Promise.resolve(true);}
  function update(partial){for(const k of ["musicEnabled","sfxEnabled"])if(typeof partial[k]==="boolean")prefs[k]=partial[k];for(const k of ["musicVolume","sfxVolume"])if(Number.isFinite(partial[k]))prefs[k]=clamp(partial[k]);refresh();stream?.setVolume(prefs.musicVolume*.65);if(!prefs.sfxEnabled)cancelTransient();if(!prefs.musicEnabled)stopMusic();try{windowRef?.localStorage?.setItem(KEY,JSON.stringify(prefs));}catch{ /* optional */ }}
  return {unlock,music,stopMusic,newMatch,effect,announce,victory,cancelTransient,duck,update,getPreferences:()=>({...prefs}),dispose(){disposed=true;cancelTransient();stopMusic();stream?.dispose();buffers.clear();effectBuffers.clear();try{ctx?.close()?.catch?.(()=>{});}catch { /* optional */ }}};
}
