import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {readMiniGolfResource,readDataUrl} from "../../src/features/mini-golf/resource.js";
import {ART_RESOURCE,FALLBACK_ART} from "../../src/features/mini-golf/art.js";
import {validateMiniGolfArtPack} from "../../src/features/mini-golf/art-loader.js";
const raw=await readFile(new URL("../../docs/party-games/media/mini-golf-art-v1.json",import.meta.url),"utf8");
const fixture=JSON.parse(raw);
const descriptor=(version,value)=>({...ART_RESOURCE,version,bytes:Buffer.byteLength(value),sha256:createHash("sha256").update(value).digest("hex")});
test("exact versioned media pack matches descriptor and is called once, no network",async()=>{
 let reads=0;const r=await readMiniGolfResource(name=>{assert.equal(name,ART_RESOURCE.name);reads++;return raw;},ART_RESOURCE,()=>true);
 assert.equal(r.ok,true);assert.equal(r.data.version,ART_RESOURCE.version);assert.equal(reads,1);assert.equal(Buffer.byteLength(raw),ART_RESOURCE.bytes);
 assert.equal(createHash("sha256").update(raw).digest("hex"),ART_RESOURCE.sha256);
 assert.ok(Object.values(FALLBACK_ART).every(v=>v.startsWith("data:image/")));
});
test("missing, same-length corruption, wrong version and path descriptor fail closed",async()=>{
 assert.equal((await readMiniGolfResource(null,ART_RESOURCE,()=>true)).status,"unavailable");
 assert.equal((await readMiniGolfResource(()=>raw.slice(0,-1),ART_RESOURCE,()=>true)).status,"size");
 assert.equal((await readMiniGolfResource(()=>raw.slice(0,-2)+"x}",ART_RESOURCE,()=>true)).status,"digest");
 assert.equal((await readMiniGolfResource(()=>raw,descriptor("other-version",raw),()=>true)).status,"version");
 assert.equal((await readMiniGolfResource(()=>raw,{...ART_RESOURCE,name:"../../secrets"},()=>true)).status,"descriptor");
});
test("strict image schema rejects foreign paths, SVG, incorrect decoded dimensions, unknown keys",async()=>{
 const good=await validateMiniGolfArtPack(fixture,null,uri=>{const e=Object.values(fixture.images).find(e=>e.data===uri);return {naturalWidth:e.width,naturalHeight:e.height};});
 assert.equal(Object.keys(good).length,10);
 for(const variant of [
 {...fixture,images:{...fixture.images,alpine:{...fixture.images.alpine,data:"https://example.invalid/a.webp"}}},
 {...fixture,images:{...fixture.images,alpine:{...fixture.images.alpine,mime:"image/svg+xml"}}},
 {...fixture,images:{...fixture.images,other:{}}},
 {...fixture,images:{...fixture.images,alpine:{...fixture.images.alpine,width:42}}}
 ])assert.equal(await validateMiniGolfArtPack(variant,null,()=>({naturalWidth:42,naturalHeight:42})),null);
 assert.equal(await validateMiniGolfArtPack(fixture,null,()=>({naturalWidth:1,naturalHeight:1})),null);
 assert.equal(readDataUrl({mime:"image/webp",bytes:1,data:"data:image/webp;base64,AAAA"},"image/webp",100),null);
});

test("UTF-8 exact-byte resource identity accepts non-ASCII licensed metadata",async()=>{
 const raw=JSON.stringify({version:"1",creator:"Música & Grüße"});const d={...descriptor("1",raw),name:"mini-golf-audio-v1"};
 const r=await readMiniGolfResource(()=>raw,d,()=>true);assert.equal(r.ok,true);assert.equal(r.data.creator,"Música & Grüße");
});