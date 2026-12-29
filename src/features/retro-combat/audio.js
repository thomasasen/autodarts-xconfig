import { RETRO_MUSIC, RETRO_ANNOUNCER } from "./assets.js";

const KEY = "autodarts-xconfig.retro-combat.audio";
const clamp = (n) => Math.min(1, Math.max(0, n));
export function createRetroCombatAudio(windowRef) {
  let prefs = { musicEnabled: true, musicVolume: .28, sfxEnabled: true, sfxVolume: .72 };
  try { const saved=JSON.parse(windowRef?.localStorage?.getItem(KEY)||"null"); for (const k of ["musicEnabled","sfxEnabled"]) if(typeof saved?.[k]==="boolean") prefs[k]=saved[k];for(const k of ["musicVolume","sfxVolume"]) if(Number.isFinite(saved?.[k]))prefs[k]=clamp(saved[k]); } catch { /* Optional local storage */ }
  let ctx=null, musicGain=null, effectGain=null, voice=null, currentStage=null, requestedStage=null, epoch=0, disposed=false;
  const buffers=new Map();const announcers=new Map();let announceVoice=null, announceEpoch=0;const transients=new Set();
  async function unlock() {
    if(disposed)return false;
    try {
      if(!ctx){const AudioContext=windowRef?.AudioContext||windowRef?.webkitAudioContext;if(!AudioContext)return false;ctx=new AudioContext();musicGain=ctx.createGain();effectGain=ctx.createGain();musicGain.connect(ctx.destination);effectGain.connect(ctx.destination);refresh();}
      if(ctx.state!=="running")await ctx.resume();
      return ctx.state==="running"&&!disposed;
    } catch {return false;}
  }
  function refresh(){if(!ctx)return;musicGain.gain.setTargetAtTime(prefs.musicEnabled?prefs.musicVolume:0,ctx.currentTime,.03);effectGain.gain.setTargetAtTime(prefs.sfxEnabled?prefs.sfxVolume:0,ctx.currentTime,.02);}
  function stopMusic(){epoch++;requestedStage=null;currentStage=null;if(voice){try{voice.stop();voice.disconnect();}catch { /* already stopped */ }voice=null;}}
  async function music(stage) {
    if(!RETRO_MUSIC[stage]||disposed)return false;
    if(currentStage===stage&&voice)return true;
    if(requestedStage===stage)return false;
    stopMusic();requestedStage=stage;const token=epoch;
    if(!await unlock()||token!==epoch||!prefs.musicEnabled){if(token===epoch)requestedStage=null;return false;}
    try {let buffer=buffers.get(stage);
      if(!buffer){const bytes=Uint8Array.from(globalThis.atob(RETRO_MUSIC[stage]),c=>c.charCodeAt(0)).buffer;buffer=await ctx.decodeAudioData(bytes);if(!disposed)buffers.set(stage,buffer);}
      if(disposed||token!==epoch||!prefs.musicEnabled)return false;
      const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.loopStart=0;source.loopEnd=buffer.duration;source.connect(musicGain);source.start(0);voice=source;currentStage=stage;requestedStage=null;refresh();return true;
    }catch{if(token===epoch)requestedStage=null;return false;}
  }
  function duck(seconds=.8){if(!ctx||!prefs.musicEnabled)return;const t=ctx.currentTime;musicGain.gain.cancelScheduledValues(t);musicGain.gain.setTargetAtTime(prefs.musicVolume*.42,t,.035);musicGain.gain.setTargetAtTime(prefs.musicVolume,t+seconds,.15);}
  function tone(freq,end,seconds,volume,type="sine") {if(!ctx||ctx.state!=="running"||!prefs.sfxEnabled)return;const t=ctx.currentTime,g=ctx.createGain(),o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+seconds);g.gain.setValueAtTime(Math.max(.001,volume),t);g.gain.exponentialRampToValueAtTime(.001,t+seconds);o.connect(g);g.connect(effectGain);transients.add(o);o.start(t);o.stop(t+seconds);o.onended=()=>{transients.delete(o);try{o.disconnect();g.disconnect();}catch{ /* no-op */ }};}
  function noise(seconds,frequency,volume,kind="bandpass") {if(!ctx||ctx.state!=="running"||!prefs.sfxEnabled)return;const len=Math.ceil(ctx.sampleRate*seconds),buffer=ctx.createBuffer(1,len,ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/len,2);const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();source.buffer=buffer;filter.type=kind;filter.frequency.value=frequency;gain.gain.value=volume;source.connect(filter);filter.connect(gain);gain.connect(effectGain);transients.add(source);source.start();source.onended=()=>{transients.delete(source);source.disconnect();filter.disconnect();gain.disconnect();};}
  function effect(kind){switch(kind){case "step":tone(72,40,.12,.17);noise(.12,600,.08);break;case "dash":noise(.25,1350,.23);break;case "impact":tone(105,40,.25,.58);noise(.18,1900,.43);break;case "big":tone(96,34,.5,.75);noise(.42,850,.55);duck(.35);break;case "miss":noise(.25,1800,.13);break;case "recovery":tone(420,680,.5,.14,"triangle");tone(630,840,.6,.1,"triangle");break;case "projectile":noise(.38,1050,.36);tone(180,74,.38,.15,"triangle");break;case "finisher":duck(2.4);tone(75,28,1.2,.62);noise(1.3,720,.44);break;case "victory":tone(225,340,.45,.2,"triangle");break;default:break;}}
  function cancelTransient(){announceEpoch++;for(const source of transients){try{source.stop();}catch { /* already stopped */ }}transients.clear();if(announceVoice){try{announceVoice.stop();}catch { /* ended */ }announceVoice=null;}if(ctx&&musicGain){musicGain.gain.cancelScheduledValues(ctx.currentTime);refresh();}}
  async function announce(text){const token=++announceEpoch;if(!prefs.sfxEnabled||!ctx||ctx.state!=="running"||disposed)return;duck(1.6);const key=/her/i.test(text)?"her":"him";try{let buffer=announcers.get(key);if(!buffer){const bytes=Uint8Array.from(globalThis.atob(RETRO_ANNOUNCER[key]),c=>c.charCodeAt(0)).buffer;buffer=await ctx.decodeAudioData(bytes);if(disposed)return;announcers.set(key,buffer);}if(disposed||token!==announceEpoch||!prefs.sfxEnabled)return;if(announceVoice){try{announceVoice.stop();}catch { /* ended */ }}const source=ctx.createBufferSource();source.buffer=buffer;source.connect(effectGain);source.onended=()=>{source.disconnect();if(announceVoice===source)announceVoice=null;};announceVoice=source;source.start();}catch{ /* audio unavailable */ }}
  function update(partial){for(const k of ["musicEnabled","sfxEnabled"])if(typeof partial[k]==="boolean")prefs[k]=partial[k];for(const k of ["musicVolume","sfxVolume"])if(Number.isFinite(partial[k]))prefs[k]=clamp(partial[k]);refresh();if(!prefs.musicEnabled)stopMusic();try{windowRef?.localStorage?.setItem(KEY,JSON.stringify(prefs));}catch{ /* optional */ }}
  return {unlock,music,stopMusic,effect,announce,cancelTransient,duck,update,getPreferences:()=>({...prefs}),dispose(){disposed=true;cancelTransient();stopMusic();buffers.clear();announcers.clear();try{announceVoice?.stop();ctx?.close()?.catch?.(()=>{});}catch { /* optional */ }}};
}
