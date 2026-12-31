const exactKeys=(value,keys)=>value&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
async function decode(ctx,entry){const raw=atob(entry.base64);if(raw.length!==entry.bytes){return null;}const buffer=await ctx.decodeAudioData(Uint8Array.from(raw,c=>c.codePointAt(0)).buffer);return buffer&&[1,2].includes(buffer.numberOfChannels)&&Math.abs(buffer.duration*1000-entry.durationMs)<=Math.max(80,entry.durationMs*.005)?buffer:null;}

// Only a privately supplied, reviewed pack may be pinned here. No payload or URL.
export const ARCADE_SFX_DESCRIPTOR=Object.freeze({bytes:82747,sha256:"041ad868598e8b0fc2da9a024b61a7e30c5b8d8f7b72c9350ff4b5192ac416db"});
export const ARCADE_SFX_IDS=Object.freeze({"retro-hit":"166698","retro-special":"276688","cannon-shot":"326182","cannon-impact":"315300","cannon-collapse":"38428","cannon-water":"147014","vault-bust":"182545","vault-door":"88618"});
const entries=["mime","base64","bytes","durationMs","sourceId","creator"],stores=new WeakMap();
function getStore(win){let state=stores.get(win);if(!state){state={epoch:0,buffers:new Map(),status:"original"};stores.set(win,state);}return state;}
export function arcadeSound(win,key){return stores.get(win)?.buffers.get(key);}
export function clearArcadeSounds(win){const state=getStore(win);state.epoch++;state.buffers.clear();state.status="original";}
export function arcadeSoundStatus(win){return stores.get(win)?.status??"original";}
function validEntry(entry,id){return exactKeys(entry,entries)&&["audio/mpeg","audio/ogg","audio/wav"].includes(entry.mime)&&entry.sourceId===id&&typeof entry.creator==="string"&&entry.creator.trim()&&entry.creator.length<=120&&Number.isInteger(entry.bytes)&&entry.bytes>0&&entry.bytes<=512000&&Number.isInteger(entry.durationMs)&&entry.durationMs>=40&&entry.durationMs<=12000&&typeof entry.base64==="string"&&entry.base64.length===Math.ceil(entry.bytes/3)*4&&/^[A-Za-z0-9+/]+={0,2}$/.test(entry.base64);}
export async function importArcadeSounds(win,file,descriptor=ARCADE_SFX_DESCRIPTOR){
 clearArcadeSounds(win);const state=getStore(win),token=state.epoch;
 const fail=()=>{if(token===state.epoch){state.status="invalid";}return false;};
 if(!descriptor||file?.size!==descriptor.bytes||file.size>6_000_000||typeof file.text!=="function")return fail();
 state.status="loading";
 try{
  const raw=await file.text(),bytes=new TextEncoder().encode(raw);
  if(bytes.length!==descriptor.bytes||token!==state.epoch)return fail();
  const digest=Array.from(new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
  if(digest!==descriptor.sha256||token!==state.epoch)return fail();
  const pack=JSON.parse(raw),keys=Object.keys(ARCADE_SFX_IDS);
  if(!exactKeys(pack,["schema","version","cues"])||pack.schema!=="xc-arcade-sfx"||pack.version!=="1"||!exactKeys(pack.cues,keys)||!keys.every(key=>validEntry(pack.cues[key],ARCADE_SFX_IDS[key])))return fail();
  const Decoder=win.OfflineAudioContext||win.webkitOfflineAudioContext;if(!Decoder)return fail();
  const ctx=new Decoder(1,1,48000),decoded=await Promise.all(keys.map(key=>decode(ctx,pack.cues[key])));
  if(token!==state.epoch||decoded.some(buffer=>!buffer))return fail();
  state.buffers=new Map(keys.map((key,i)=>[key,decoded[i]]));state.status="verified";return true;
 }catch{return fail();}
}
