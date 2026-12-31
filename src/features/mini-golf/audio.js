import {readMiniGolfResource} from "./resource.js";
import {GOLF_AUDIO_CUE_IDS,GOLF_MUSIC_IDS,GOLF_AUDIO_RESOURCE_DESCRIPTOR,validateMiniGolfAudioPack,decodeMiniGolfAudioEntry} from "./audio-pack.js";
// Audio follows the displayed motion, never the authoritative board/reducer.
// Original non-musical foley; optional user-provided, already decoded samples can
// replace individual cues. No downloads or network audio in this module.
const EVENTS={wall:"dull",bumper:"metal",slingshot:"metal",spinner:"metal",water:"water",cup:"cup",tunnel:"dull",out:"dull"};
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export function golfAudioTimeline(motion){
 const {movement,quiet,wind,strike,hold,roll}=motion;
 if(movement.shot.bed==="miss")return [{at:0,cue:"whiff",duration:.679}];
 const contact=quiet?0:wind+strike;
 const rolling=contact+(quiet?0:hold);
 const timeline=[{at:contact,cue:"impact"},{at:rolling,cue:"roll",duration:roll/1000}];
 for(const event of movement.events){const cue=EVENTS[event.type];if(cue)timeline.push({at:quiet?roll:rolling+clamp(event.step/Math.max(1,movement.steps),0,1)*roll,cue});}
 return timeline.sort((a,b)=>a.at-b.at);
}
function renderFoley(ctx,cue,length){
 const durations={start:.24,whiff:.36,impact:.16,metal:.21,dull:.14,cup:.42,water:.33,applause:2.1,roll:1};
 const duration=clamp(length??durations[cue]??.2,.06,2.4),rate=ctx.sampleRate;
 const buffer=ctx.createBuffer(1,Math.ceil(duration*rate),rate),data=buffer.getChannelData(0);
 let low=0,previous=0,seed=182429;
 for(let i=0;i<data.length;i++){
  const t=i/rate; seed=(Math.imul(seed,1664525)+1013904223)|0;const n=seed/2147483648;
  low+=.032*(n-low);const high=n-previous;previous=n;
  const fade=Math.min(1,t/.008,(duration-t)/.025),decay=Math.exp(-t*14);
  let value;
  switch(cue){
   case "roll":value=(low*1.4+n*.12)*Math.pow(1-t/duration,1.1)*.26*.708;break;
   case "whiff":value=high*.22*Math.sin(Math.PI*t/duration)**2;break;
   case "impact":value=(n*.34+Math.sin(2*Math.PI*138*t)*.44)*Math.exp(-t*49);break;
   case "metal":value=(Math.sin(2*Math.PI*1837*t)+.64*Math.sin(2*Math.PI*2719*t)+.32*n)*.2*Math.exp(-t*19);break;
   case "dull":value=(low*1.1+Math.sin(2*Math.PI*95*t)*.43+n*.15)*.63*Math.exp(-t*36);break;
   case "cup":{const r=t%.097;value=(n*.26+Math.sin(2*Math.PI*(510-120*t)*r)*.35)*Math.exp(-r*45)*Math.exp(-t*5);break;}
   case "water":value=(n*.24+Math.sin(2*Math.PI*(470*t+340*t*t))*.38)*Math.exp(-t*17);break;
   case "applause":{const e=(Math.sin(t*143)+Math.sin(t*109)+Math.sin(t*61))*.16;value=(high*.2+low*.7)*(.3+Math.max(0,e))*Math.min(1,t/.23,(duration-t)/.45);break;}
   default:value=(low*.8+n*.15)*decay*.25;
  }
  data[i]=clamp(value*fade,-.76,.76);
 }
 return buffer;
}

export function createMiniGolfAudio(windowRef,{samples={},emit=null,getResourceText,resourceDescriptor=GOLF_AUDIO_RESOURCE_DESCRIPTOR,onResourceStatus}={}){
 let ctx=null,bus=null,musicBus=null,paused=false,enabled=true,volume=.64,disposed=false,started=false,won=false,timeline=[],cursor=0;
 let lastCue=new Map(),voiceEpoch=0;
 const voices=new Map(),recordedCues=new Map(),failedMusic=new Set();
 let resourceLoad=null,resourceAttempted=false,resourceStatus="unavailable",tracks=[];
 let musicEnabled=true,musicVolume=.45,musicChoice="random",activeTrackId=null,musicSource=null,musicPending=false,musicEpoch=0,musicCache=null;
 function stopVoices(predicate=()=>true){
  voiceEpoch++;
  for(const [node,cue] of voices)if(predicate(cue)){try{node.stop();}catch{/* Already ended. */}voices.delete(node);}
 }
 function stopMusic(){
  musicEpoch++;musicPending=false;
  if(musicSource){try{musicSource.stop();}catch{/* Already ended. */}musicSource=null;}
 }
 function getResourceState(){return {status:resourceStatus,cues:[...recordedCues.keys()],musicAvailable:tracks.length-failedMusic.size,unplayableMusic:[...failedMusic],missingMusic:GOLF_MUSIC_IDS.filter(id=>!tracks.some(t=>t.sourceId===id)),musicTrack:activeTrackId,musicPlaying:!!musicSource};}
 function notifyResource(){if(!disposed)try{onResourceStatus?.(getResourceState());}catch{/* Optional UI listener. */}}
 function getMusicTracks(){return tracks.map(({id,sourceId,creator,title})=>({id,sourceId,creator,title}));}
 function findMusic(){
  if(musicChoice!=="random")return tracks.find(t=>t.id===musicChoice&&!failedMusic.has(t.id));
  const options=tracks.filter(t=>!failedMusic.has(t.id));if(!options.length)return null;
  return options.find(t=>t.id===activeTrackId)??options[Math.min(options.length-1,Math.floor(Math.random()*options.length))];
 }
 function startMusic(){
  if(ctx?.state!=="running"||!started||disposed||paused||won||!musicEnabled||musicSource||musicPending)return;
  const entry=findMusic();if(!entry)return;
  const epoch=musicEpoch;activeTrackId=entry.id;musicPending=true;
  const pending=musicCache?.id===entry.id?Promise.resolve(musicCache.buffer):decodeMiniGolfAudioEntry(ctx,entry);
  void pending.then(buffer=>{
   if(epoch!==musicEpoch||disposed||paused||!musicEnabled||!started)return;
   musicPending=false;
   if(!buffer){failedMusic.add(entry.id);resourceStatus="partial";notifyResource();if(musicChoice==="random")startMusic();
     return;}
   try{
    musicCache={id:entry.id,buffer};
    const node=ctx.createBufferSource();node.buffer=buffer;node.loop=true;
    node.loopStart=Math.min(buffer.duration,entry.loopStartMs/1000);node.loopEnd=Math.min(buffer.duration,entry.loopEndMs/1000);
    if(node.loopEnd-node.loopStart<.5)throw new Error("Invalid loop");
    node.connect(musicBus);node.onended=()=>{if(musicSource===node)musicSource=null;
      node.disconnect();};
    musicSource=node;node.start(0,node.loopStart);notifyResource();
   }catch{musicSource=null;failedMusic.add(entry.id);resourceStatus="partial";notifyResource();if(musicChoice==="random")startMusic();}
  }).catch(()=>{if(epoch===musicEpoch){musicPending=false;failedMusic.add(entry.id);resourceStatus="partial";notifyResource();}});
 }
 function prepareResource(){
  if(resourceAttempted||!ctx||!resourceDescriptor||typeof getResourceText!=="function")return;
  resourceAttempted=true;resourceStatus="loading";notifyResource();
  resourceLoad=readMiniGolfResource(getResourceText,resourceDescriptor,validateMiniGolfAudioPack).then(async result=>{
   if(disposed)return;
   if(!result.ok){resourceStatus=result.status;return;}
   const decoded=await Promise.all(Object.entries(result.data.cues).map(async ([cue,entry])=>[cue,await decodeMiniGolfAudioEntry(ctx,entry)]));
   if(disposed)return;
   for(const [cue,buffer] of decoded)if(buffer)recordedCues.set(cue,buffer);
   tracks=result.data.music;
   resourceStatus=recordedCues.size===Object.keys(GOLF_AUDIO_CUE_IDS).length&&tracks.length===GOLF_MUSIC_IDS.length?"verified":"partial";
  }).catch(()=>{if(!disposed)resourceStatus="unavailable-or-invalid";}).finally(()=>{resourceLoad=null;notifyResource();startMusic();});
 }
 async function unlock(){
  if(disposed)return false;
  try{
   if(!ctx){const Ctor=windowRef?.AudioContext||windowRef?.webkitAudioContext;if(!Ctor)return false;
    ctx=new Ctor();
    bus=ctx.createGain();bus.gain.value=volume;musicBus=ctx.createGain();musicBus.gain.value=.42*musicVolume;
    const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-12;compressor.ratio.value=8;compressor.attack.value=.005;compressor.release.value=.14;
    bus.connect(compressor);musicBus.connect(compressor);compressor.connect(ctx.destination);prepareResource();
   }
   if(ctx.state!=="running")await ctx.resume();
   return !disposed&&ctx.state==="running";
  }catch{return false;}
 }
 function bufferFor(cue){return samples[cue]??recordedCues.get(cue);}
 function play(cue,duration){
  if(disposed||paused||!enabled)return;
  if(Object.hasOwn(GOLF_AUDIO_CUE_IDS,cue)&&!samples[cue]&&!recordedCues.has(cue)&&resourceLoad){
   const epoch=voiceEpoch;void resourceLoad.then(()=>{if(epoch===voiceEpoch)play(cue,duration);});return;
  }
  emit?.(cue,duration);if(ctx?.state!=="running")return;
  try{const node=ctx.createBufferSource();node.buffer=bufferFor(cue)??renderFoley(ctx,cue,duration);node.connect(bus);voices.set(node,cue);
   node.onended=()=>{voices.delete(node);node.disconnect();};node.start();
  }catch{/* Sound remains optional. */}
 }
 function start(){if(disposed||started)return;
  started=true;won=false;void unlock().then(ok=>{if(!ok||disposed||paused||!started)return;
   play("start");startMusic();});}
 function cancelShot(){timeline=[];cursor=0;lastCue.clear();stopVoices();}
 function beginShot(motion){timeline=[];cursor=0;lastCue.clear();stopVoices(cue=>cue==="roll");timeline=golfAudioTimeline(motion);updateShot(0);}
 function updateShot(elapsed){if(paused||disposed)return;
  while(cursor<timeline.length&&timeline[cursor].at<=elapsed){const e=timeline[cursor++];if(e.at-(lastCue.get(e.cue)??-Infinity)<55)continue;
   lastCue.set(e.cue,e.at);play(e.cue,e.duration);}}
 function winner(){
  if(won||disposed||paused)return;
  won=true;stopMusic();
  const finish=()=>play(bufferFor("winner")?"winner":"applause");
  if(resourceLoad){const epoch=voiceEpoch;void resourceLoad.then(()=>{if(epoch===voiceEpoch&&won)finish();});}else finish();
 }
 function setPaused(value){paused=Boolean(value);if(paused){stopVoices();stopMusic();}else startMusic();}
 function reset(){cancelShot();stopMusic();started=false;won=false;paused=false;activeTrackId=null;}
 function setEnabled(value){enabled=Boolean(value);if(!enabled)stopVoices();}
 function setVolume(value){if(Number.isFinite(value)){volume=clamp(value,0,1)*.64;if(bus)bus.gain.value=volume;}}
 function setMusicEnabled(value){musicEnabled=Boolean(value);if(!musicEnabled)stopMusic();else startMusic();}
 function setMusicVolume(value){if(Number.isFinite(value)){musicVolume=clamp(value,0,1);if(musicBus)musicBus.gain.value=.42*musicVolume;}}
 function setMusicTrack(value){if(value!=="random"&&!GOLF_MUSIC_IDS.some(id=>value==="music-"+id))return false;
  musicChoice=value;activeTrackId=null;stopMusic();startMusic();return true;}
 function dispose(){if(disposed)return;
  disposed=true;cancelShot();stopMusic();musicCache=null;tracks=[];recordedCues.clear();try{void ctx?.close()?.catch(()=>{});}catch{/* Optional audio. */}}
 return {unlock,start,beginShot,updateShot,cancelShot,winner,setPaused,setEnabled,setVolume,setMusicEnabled,setMusicVolume,setMusicTrack,getResourceState,getMusicTracks,reset,dispose};
}
