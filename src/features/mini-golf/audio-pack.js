import {exactKeys} from "./resource.js";

// The released game contains no recordings or music. A user-selected local pack
// must match the pinned byte count and SHA-256; no URLs,
// executable content or unknown cues are allowed in the resource payload.
export const GOLF_AUDIO_CUE_IDS=Object.freeze({start:"498456",whiff:"658104",impact:"94133",metal:"658118",cup:"96699",water:"45622",winner:"442128"});
export const GOLF_MUSIC_IDS=Object.freeze(["500008","145285","486763","275479","507552"]);
export const GOLF_AUDIO_RESOURCE_DESCRIPTOR=Object.freeze({"name":"mini-golf-audio-v1","version":"1","bytes":3002375,"sha256":"232194fba72103c49cb4924792269182225279aa61523c84cec60aef5d68bfad"});
const ENTRY_KEYS=["mime","base64","bytes","durationMs","sourceId","creator"];
const MUSIC_KEYS=[...ENTRY_KEYS,"id","title","loopStartMs","loopEndMs"];
const BASE64=/^[A-Za-z0-9+/]+={0,2}$/;
function validEntry(entry,sourceId,music){
 const maxBytes=music?3_000_000:512_000,maxMs=music?300_000:20_000;
 if(!exactKeys(entry,music?MUSIC_KEYS:ENTRY_KEYS)||!["audio/mpeg","audio/ogg","audio/wav"].includes(entry.mime)||entry.sourceId!==sourceId||typeof entry.creator!=="string"||!entry.creator.trim()||entry.creator.length>120||!Number.isInteger(entry.bytes)||entry.bytes<1||entry.bytes>maxBytes||!Number.isInteger(entry.durationMs)||entry.durationMs<(music?1000:40)||entry.durationMs>maxMs||typeof entry.base64!=="string"||entry.base64.length!==Math.ceil(entry.bytes/3)*4||!BASE64.test(entry.base64))return false;
 const singlePadding=entry.base64.endsWith("=")?1:0;
 const padding=entry.base64.endsWith("==")?2:singlePadding;
 if(padding!==(3-entry.bytes%3)%3)return false;
 return !music||typeof entry.title==="string"&&entry.title.length<=120&&entry.id==="music-"+sourceId&&Number.isInteger(entry.loopStartMs)&&Number.isInteger(entry.loopEndMs)&&entry.loopStartMs>=0&&entry.loopEndMs<=entry.durationMs&&entry.loopEndMs-entry.loopStartMs>=1000;
}
export function validateMiniGolfAudioPack(value){
 if(!exactKeys(value,["schema","version","cues","music"])||value.schema!=="xc-mini-golf-audio"||value.version!=="1"||!exactKeys(value.cues,Object.keys(GOLF_AUDIO_CUE_IDS))||!Array.isArray(value.music)||value.music.length>GOLF_MUSIC_IDS.length)return false;
 if(!Object.entries(GOLF_AUDIO_CUE_IDS).every(([cue,id])=>validEntry(value.cues[cue],id,false)))return false;
 const ids=value.music.map(entry=>entry?.sourceId);return new Set(ids).size===ids.length&&value.music.every(entry=>GOLF_MUSIC_IDS.includes(entry?.sourceId)&&validEntry(entry,entry.sourceId,true));
}
export async function decodeMiniGolfAudioEntry(ctx,entry){
 try{
  if(!ctx?.decodeAudioData)return null;
  const raw=globalThis.atob(entry.base64);if(raw.length!==entry.bytes)return null;
  const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.codePointAt(i);
  const buffer=await ctx.decodeAudioData(bytes.buffer);
  if(!buffer||!Number.isFinite(buffer.duration)||Math.abs(buffer.duration*1000-entry.durationMs)>Math.max(80,entry.durationMs*.005)||![1,2].includes(buffer.numberOfChannels))return null;
  return buffer;
 }catch{return null;}
}
