import {GOLF_AUDIO_RESOURCE_DESCRIPTOR,validateMiniGolfAudioPack} from "./audio-pack.js";
import {readMiniGolfResource} from "./resource.js";

// A chosen local File is held only in this lobby's memory. Never persist or
// upload its contents, infer a disk path, or use a GM resource/network fallback.
export function createMiniGolfLocalAudio({descriptor=GOLF_AUDIO_RESOURCE_DESCRIPTOR}={}){
 let raw=null,status="unavailable",epoch=0;
 function getState(){return {status,loaded:raw!==null};}
 function clear(){epoch++;raw=null;status="unavailable";}
 function getResourceText(name){return name===descriptor.name?raw:null;}
 async function importFile(file){
  clear();const token=epoch;
  if(file?.size!==descriptor.bytes||typeof file.text!=="function"){status="size";return {ok:false,status,data:null};}
  status="loading";let text;
  try{text=await file.text();}catch{if(token===epoch)status="unavailable-or-invalid";
   return {ok:false,status:token===epoch?status:"cancelled",data:null};}
  if(token!==epoch)return {ok:false,status:"cancelled",data:null};
  const result=await readMiniGolfResource(()=>text,descriptor,validateMiniGolfAudioPack);
  if(token!==epoch)return {ok:false,status:"cancelled",data:null};
  status=result.status;if(result.ok)raw=text;
  return {ok:result.ok,status,data:null};
 }
 return {importFile,getState,getResourceText,clear};
}
