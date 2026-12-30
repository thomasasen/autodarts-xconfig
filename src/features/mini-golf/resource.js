const MAX_RESOURCE_BYTES=12_000_000;
const HEX=/^[0-9a-f]{64}$/;
export function exactKeys(value,keys){return value&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));}
export async function readMiniGolfResource(getResourceText,descriptor,validator){
 const fallback=status=>({ok:false,status,data:null});
 if(typeof getResourceText!=="function")return fallback("unavailable");
 if(!descriptor||!/^mini-golf-(?:art|audio)-v[1-9]\d*$/.test(descriptor.name)||typeof descriptor.version!=="string"||!descriptor.version||descriptor.version.length>64||!Number.isInteger(descriptor.bytes)||descriptor.bytes<=0||descriptor.bytes>MAX_RESOURCE_BYTES||!HEX.test(descriptor.sha256))return fallback("descriptor");
 let timer;
 try{
  const raw=await Promise.race([Promise.resolve().then(()=>getResourceText(descriptor.name)),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("resource timeout")),2000);})]);
  if(typeof raw!=="string"||raw.length>descriptor.bytes||raw.length===0)return fallback("missing-or-size");
  const bytes=new TextEncoder().encode(raw);if(bytes.byteLength!==descriptor.bytes)return fallback("size");
  const hash=Array.from(new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
  if(hash!==descriptor.sha256)return fallback("digest");
  const value=JSON.parse(raw);
  if(value?.version!==descriptor.version)return fallback("version");
  const data=await validator(value);return data?{ok:true,status:"verified",data:data===true?value:data}:fallback("schema");
 }catch{return fallback("unavailable-or-invalid");}finally{clearTimeout(timer);}
}
export function readDataUrl(entry,mime,maxBytes){
 if(!exactKeys(entry,["mime","bytes","data"])||entry.mime!==mime||!Number.isInteger(entry.bytes)||entry.bytes<1||entry.bytes>maxBytes||typeof entry.data!=="string")return null;
 const prefix="data:"+mime+";base64,";
 if(!entry.data.startsWith(prefix))return null;
 const b=entry.data.slice(prefix.length);
 if(b.length!==Math.ceil(entry.bytes/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(b))return null;
 try{const raw=atob(b);if(raw.length!==entry.bytes)return null;
  return entry.data;}catch{return null;}
}
