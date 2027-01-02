// Read-only by default: verify all canonical PNGs against the packaged lossless WebPs.
// Run from the repository root with an explicit trusted FFmpeg (libwebp) executable. --write explicitly
// regenerates the runtime derivatives, never alters the original artwork.
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdtempSync,readFileSync,readdirSync,unlinkSync,renameSync,mkdirSync,rmdirSync,realpathSync,statSync} from "node:fs";
import path from "node:path";

import {TURN_DART_ASSET_FILES,TURN_DART_RUNTIME_FILES} from "../src/shared/turn-dart-assets.manifest.js";
const root=path.resolve("src/assets/turn-darts");
const write=process.argv.includes("--write");
const supplied=process.argv.find(arg=>arg.startsWith("--ffmpeg="))?.slice("--ffmpeg=".length);
if(!supplied||!path.isAbsolute(supplied))throw new Error("Provide an absolute trusted FFmpeg executable via --ffmpeg=<absolute path>");
const ffmpegPath=realpathSync(supplied);
if(!statSync(ffmpegPath).isFile())throw new Error("FFmpeg path must be a regular file");
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
function ff(args){const result=spawnSync(ffmpegPath,["-hide_banner","-loglevel","error",...args],{maxBuffer:32*1024*1024,shell:false,windowsHide:true});
  if(result.error||result.status!==0)throw new Error(result.error?.message||result.stderr.toString()||"FFmpeg failed");
  return result.stdout;
}
function decode(file){return ff(["-i",file,"-frames:v","1","-pix_fmt","rgba","-f","rawvideo","-"]);}
function verifyVisiblePixels(a,b){
  if(a.length!==b.length||a.length%4!==0)throw new Error("Decoded RGBA dimensions differ");
  let hidden=0;
  for(let i=0;i<a.length;i+=4){
    const rgbaDifferent=a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3];
    if(!rgbaDifferent)continue;
    if(a[i+3]!==b[i+3]||a[i+3]!==0)throw new Error("Visible pixels or alpha differ at byte "+i);
    hidden++;
  }
  return hidden;
}
let totalOriginal=0,totalRuntime=0;
const temporary=write?mkdtempSync(path.join(root,".derive-")):null;
try{
  const verified=[];
  for(const [key,file] of Object.entries(TURN_DART_ASSET_FILES)){
    const original=path.join(root,file),runtime=path.join(root,TURN_DART_RUNTIME_FILES[key]);
    const optimized=temporary?path.join(temporary,path.basename(runtime)):runtime;
    if(write)ff(["-n","-i",original,"-c:v","libwebp","-lossless","1","-compression_level","6","-pix_fmt","bgra","-frames:v","1",optimized]);
    const png=readFileSync(original), webp=readFileSync(optimized);
    const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
    const decoded=decode(original);
    if(decoded.length!==width*height*4)throw new Error("Unexpected original dimensions: "+file);
    const hidden=verifyVisiblePixels(decoded,decode(optimized));
    if(webp.length>=png.length)throw new Error("No size improvement: "+file);
    totalOriginal+=png.length;totalRuntime+=webp.length;
    verified.push({runtime,optimized});
    console.log(JSON.stringify({key,width,height,original:png.length,runtime:webp.length,originalSha256:sha(png),runtimeSha256:sha(webp),visibleDifferences:0,alphaDifferences:0,hiddenRgbDifferences:hidden}));
  }
  if(write){
    mkdirSync(path.join(root,"runtime"),{recursive:true});
    for(const entry of verified)renameSync(entry.optimized,entry.runtime);
  }
  console.log(JSON.stringify({totalOriginal,totalRuntime,saved:totalOriginal-totalRuntime,base64Saved:Math.ceil(totalOriginal*4/3)-Math.ceil(totalRuntime*4/3),verified:verified.length}));
}finally{if(temporary){for(const file of readdirSync(temporary)){unlinkSync(path.join(temporary,file));}rmdirSync(temporary);}}
