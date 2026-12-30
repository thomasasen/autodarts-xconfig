import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import path from "node:path";
import {ART_RESOURCE} from "../src/features/mini-golf/art.js";
import {MINI_GOLF_ART_RESOURCE_PATH} from "./userscript-build-config.mjs";
export async function checkMiniGolfArt({tag,remote=false,fetchImpl=globalThis.fetch}={}){
 if(!/^v\d+\.\d+\.\d+$/.test(tag))throw new Error("Mini Golf art requires an immutable version tag");
 const url=`https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/${tag}/${MINI_GOLF_ART_RESOURCE_PATH}`;
 let bytes;
 if(remote){
  const response=await fetchImpl(url,{signal:AbortSignal.timeout(30000)});
  if(!response.ok){throw new Error(`Tagged Mini Golf art unavailable: HTTP ${response.status}`);}
  bytes=Buffer.from(await response.arrayBuffer());
 }else{
  bytes=await readFile(new URL("../"+MINI_GOLF_ART_RESOURCE_PATH,import.meta.url));
 }
 const sha256=createHash("sha256").update(bytes).digest("hex");
 if(bytes.length!==ART_RESOURCE.bytes||sha256!==ART_RESOURCE.sha256){throw new Error("Mini Golf art checksum mismatch");}
 return {tag,url,bytes:bytes.length,sha256,remote};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){const i=process.argv.indexOf("--tag");console.log(JSON.stringify(await checkMiniGolfArt({tag:i>=0?process.argv[i+1]:null,remote:process.argv.includes("--remote")})));}
