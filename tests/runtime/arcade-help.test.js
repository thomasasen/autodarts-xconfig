import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {ARCADE_HELP_ASSETS, ARCADE_HELP_NEXT_ASSETS} from "../../src/shared/party-games/arcade-help-assets.js";
import {ARCADE_HELP_TEXT} from "../../src/shared/party-games/arcade-help-text.js";
import {readArcadeHelpCards} from "../../src/shared/party-games/arcade-help.js";
import {buildUserscriptHeader} from "../../scripts/userscript-build-config.mjs";

test("eight exact approved PNG cards are external, pinned and linked from the canonical game docs",async()=>{
 const readme=await readFile("README.md","utf8");let count=0;
 for(const [key,d] of Object.entries(ARCADE_HELP_ASSETS)){
  const next=ARCADE_HELP_NEXT_ASSETS[key],stableRaw=await readFile(d.path,"utf8"),raw=await readFile(next.path,"utf8"),docs=await readFile(`docs/party-games/games/${key}.md`,"utf8");assert.equal(Buffer.byteLength(stableRaw),d.bytes);assert.equal(createHash("sha256").update(stableRaw).digest("hex"),d.sha256);assert.equal((await readArcadeHelpCards(key,()=>stableRaw)).length,2);assert.equal(Buffer.byteLength(raw),next.bytes);assert.equal(createHash("sha256").update(raw).digest("hex"),next.sha256);const reads=[];const cards=await readArcadeHelpCards(key,name=>{reads.push(name);return raw;});assert.deepEqual(reads,[d.name]);assert.equal(cards.length,2);
  for(const [i,c] of cards.entries()){const filename=["cannon-clash","mini-golf"].includes(key)&&i===0?key+"-r5-01.png":`${key}${next.version==="2"?"-round1":""}-0${i+1}.png`,bytes=await readFile(`docs/party-games/media/help/${filename}`);assert.deepEqual(Buffer.from(c.split(",")[1],"base64"),bytes);assert.equal(bytes.readUInt32BE(16),1920);assert.equal(bytes.readUInt32BE(20),1080);assert.ok(readme.includes(`docs/party-games/media/help/${filename}`));assert.ok(docs.includes(`../media/help/${filename}`));count++;}assert.ok(readme.includes(`docs/party-games/games/${key}.md#spielererklaerung`));assert.ok(docs.includes('<a id="spielererklaerung"></a>'));
 }assert.equal(count,8);
});
test("help resource is strict and stable public metadata never links future files",async()=>{
 const key="cannon-clash",d=ARCADE_HELP_ASSETS[key],raw=await readFile(d.path,"utf8");const invalid=raw.replace("xc-arcade-help","xc-arcade-HELP");assert.equal(raw.length,invalid.length);assert.equal(await readArcadeHelpCards(key,()=>invalid),null);assert.equal(await readArcadeHelpCards(key,()=>""),null);assert.equal(await readArcadeHelpCards("unknown",()=>{throw Error("should not read");}),null);assert.equal(await readArcadeHelpCards(key,()=>raw,null),null);
 const stable=buildUserscriptHeader("3.15.0"),future=buildUserscriptHeader("3.15.1");const candidate=buildUserscriptHeader("3.16.0");for(const a of Object.values(ARCADE_HELP_NEXT_ASSETS)){assert.ok(candidate.includes(`v3.16.0/${a.path}#sha256=${a.sha256}`));if(a.version==="2"){assert.ok(!future.includes(a.path));const pack=await readFile(a.path,"utf8");assert.equal(await readArcadeHelpCards(Object.keys(ARCADE_HELP_NEXT_ASSETS).find(k=>ARCADE_HELP_NEXT_ASSETS[k]===a),()=>pack.replace("xc-arcade-help","xc-arcade-HELP")),null);}}for(const a of Object.values(ARCADE_HELP_ASSETS)){assert.ok(!stable.includes(a.name));assert.ok(future.includes(`v3.15.1/${a.path}#sha256=${a.sha256}`));}
});

test("two complete semantic help cards for every game without loading remote resources",()=>{
 assert.deepEqual(Object.keys(ARCADE_HELP_TEXT).sort(),Object.keys(ARCADE_HELP_ASSETS).sort());
 for(const cards of Object.values(ARCADE_HELP_TEXT)){
  assert.equal(cards.length,2);
  for(const card of cards){
   assert.ok(card.title.length>12&&card.alt.length>25&&card.note.length>25);
   assert.equal(card.steps.length,3);
   for(const [title,description] of card.steps)assert.ok(title.length>4&&description.length>20);
  }
 }
 assert.match(ARCADE_HELP_TEXT["vault-cracker"][1].note,/8 Sekunden.*6 Sekunden/);
 assert.match(ARCADE_HELP_TEXT["cannon-clash"][0].steps[0][1],/2 bis 8.*Mensch oder Bot.*gleich groß/);
 assert.match(ARCADE_HELP_TEXT["cannon-clash"][0].steps[1][1],/Classic.*Fair.*Taktik.*Fair.*Dauer/);
 assert.match(ARCADE_HELP_TEXT["cannon-clash"][0].steps[2][1],/Private LAN-IP.*Am Dartboard starten.*Ohne Board ausprobieren.*Probeturnus.*ohne Wertung/);
 assert.match(ARCADE_HELP_TEXT["mini-golf"][1].steps[1][1],/MISS.*Ball bleibt liegen/);
 assert.match(ARCADE_HELP_TEXT["retro-combat"][1].steps[1][1],/Keine vierte Dart-Eingabe/);
});