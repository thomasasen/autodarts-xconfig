import {readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import path from "node:path";
import {fileURLToPath} from "node:url";
const repo=fileURLToPath(new URL("../",import.meta.url));
const root=process.argv[2];if(!root)throw new Error("Usage: node scripts/prepare-mini-golf-art-resource.mjs <verified local derivative directory> [--check]");
const check=process.argv.includes("--check");
const specs={alpine:["alpine-1280-q52.webp",1280,720],tropical:["tropical-1280.webp",1280,720],canyon:["canyon-1280.webp",1280,720],clockwork:["garden-1280.webp",1280,720],neon:["neon-1280-q80.webp",1280,720],grass:["turf-256.webp",256,256],wood:["timber-256.webp",256,256],rock:["granite-256.webp",256,256],golfer:["golfer-176x4.webp",352,352],mask:["golfer-mask-176x4.png",352,352]};
const mimeOf=file=>file.endsWith(".png")?"image/png":"image/webp";
const uri=(file,b)=>"data:"+mimeOf(file)+";base64,"+b.toString("base64");
const read=file=>readFile(path.join(root,file));
const images={};for(const [k,[file,width,height]] of Object.entries(specs)){const b=await read(file);images[k]={mime:mimeOf(file),bytes:b.length,width,height,data:uri(file,b)};}
const name="mini-golf-art-v1",pack=JSON.stringify({version:name,images});
const bytes=Buffer.byteLength(pack),sha256=createHash("sha256").update(pack).digest("hex");
const f=async name=>uri(name,await read(name));
const fallback={alpine:await f("alpine-512.webp"),materialAtlas:await f("materials-128x3.webp"),golfer:await f("golfer-128x4.webp"),mask:await f("golfer-mask-128x4.png")};
const module="// Original generated media: compact embedded offline fallback, high detail in verified versioned pack.\nexport const ART_RESOURCE="+JSON.stringify({name,version:name,bytes,sha256})+";\nexport const FALLBACK_ART="+JSON.stringify(fallback)+";\n";
for(const [rel,contents] of [["docs/party-games/media/mini-golf-art-v1.json",pack],["src/features/mini-golf/art.js",module]]){const target=path.join(repo,rel);if(check){if((await readFile(target,"utf8"))!==contents)throw new Error("Generated artifact differs: "+rel);}else await writeFile(target,contents);}
console.log(JSON.stringify({version:name,bytes,sha256,fallbackBytes:Buffer.byteLength(JSON.stringify(fallback)),check}));
