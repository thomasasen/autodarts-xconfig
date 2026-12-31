import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {ARCADE_HELP_ASSETS} from "../../src/shared/party-games/arcade-help-assets.js";
import {readArcadeHelpCards} from "../../src/shared/party-games/arcade-help.js";
import {buildUserscriptHeader} from "../../scripts/userscript-build-config.mjs";

test("eight exact approved PNG cards are external, pinned and linked from the canonical game docs",async()=>{
 const readme=await readFile("README.md","utf8");let count=0;
 for(const [key,d] of Object.entries(ARCADE_HELP_ASSETS)){
  const raw=await readFile(d.path,"utf8"),docs=await readFile(`docs/party-games/games/${key}.md`,"utf8");assert.equal(Buffer.byteLength(raw),d.bytes);assert.equal(createHash("sha256").update(raw).digest("hex"),d.sha256);const reads=[];const cards=await readArcadeHelpCards(key,name=>{reads.push(name);return raw;});assert.deepEqual(reads,[d.name]);assert.equal(cards.length,2);
  for(const [i,c] of cards.entries()){const filename=`${key}-0${i+1}.png`,bytes=await readFile(`docs/party-games/media/help/${filename}`);assert.deepEqual(Buffer.from(c.split(",")[1],"base64"),bytes);assert.equal(bytes.readUInt32BE(16),1920);assert.equal(bytes.readUInt32BE(20),1080);assert.ok(readme.includes(`docs/party-games/media/help/${filename}`));assert.ok(docs.includes(`../media/help/${filename}`));count++;}assert.ok(readme.includes(`docs/party-games/games/${key}.md#spielererklaerung`));assert.ok(docs.includes('<a id="spielererklaerung"></a>'));
 }assert.equal(count,8);
});
test("help resource is strict and stable public metadata never links future files",async()=>{
 const key="cannon-clash",d=ARCADE_HELP_ASSETS[key],raw=await readFile(d.path,"utf8");const invalid=raw.replace("xc-arcade-help","xc-arcade-HELP");assert.equal(raw.length,invalid.length);assert.equal(await readArcadeHelpCards(key,()=>invalid),null);assert.equal(await readArcadeHelpCards(key,()=>""),null);assert.equal(await readArcadeHelpCards("unknown",()=>{throw Error("should not read");}),null);assert.equal(await readArcadeHelpCards(key,()=>raw,null),null);
 const stable=buildUserscriptHeader("3.15.0"),future=buildUserscriptHeader("3.15.1");for(const a of Object.values(ARCADE_HELP_ASSETS)){assert.ok(!stable.includes(a.name));assert.ok(future.includes(`v3.15.1/${a.path}#sha256=${a.sha256}`));}
});
