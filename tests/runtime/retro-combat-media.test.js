import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { RETRO_MUSIC } from "../../src/features/retro-combat/assets.js";
import { buildUserscriptHeader, buildUserscriptBanner } from "../../scripts/userscript-build-config.mjs";

const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const expected = {
  foundry: [281574, "327dcd6864854d61d1710a4adb62521fd45dc821b01d7e8014305f71ac7e1d4c"],
  temple: [207695, "7c74fbdabd2a124838cac2aa067aa5a358c5b27e933ec374310178dfd34177b0"],
  catacombs: [236274, "c85e42510b11d6998fdda70d4c51061e5399d3e74634269c62813c5e64a27903"],
  harbor: [217558, "eb29d86f2e128ece96bf32eed47790675ea5f0367945765359718fa15566773a"],
  courtyard: [198602, "23703bfdc9e3b6aaaac68404a28deb404e2d7024874d72fb96b8b0375f510c11"],
};

test("all five Retro original arena recordings have the exact approved product bytes", () => {
  assert.deepEqual(Object.keys(RETRO_MUSIC).sort(), Object.keys(expected).sort());
  for (const [arena,[size,sha]] of Object.entries(expected)) {
    const bytes=Buffer.from(RETRO_MUSIC[arena],"base64");
    assert.equal(bytes.length,size,arena);
    assert.equal(bytes.subarray(0,4).toString("ascii"),"OggS",arena);
    assert.equal(digest(bytes),sha,arena);
  }
});

test("both complete original music source archives are pinned and linked from full payload only", async () => {
  for (const [name,size,sha] of [
    ["retro-combat-arena-music-source.zip",5570772,"8846831e1fcce753d356d5cc279f92719fc52a775bcaa12f28dfab578ee3d295"],
    ["retro-combat-forge-circuit-source.zip",6162206,"b165d71d427727be9dc36ff097e76e2ee3be6dc438e642f855bce0fdb8fce9a8"],
  ]) {
    const bytes=await readFile(new URL(`../../docs/party-games/games/${name}`,import.meta.url));
    assert.equal(bytes.length,size,name); assert.equal(digest(bytes),sha,name);
    const header=buildUserscriptHeader("3.12.0"),banner=buildUserscriptBanner("3.12.0");
    assert.ok(banner.startsWith(header));assert.ok(banner.includes(`/v3.12.0/docs/party-games/games/${name}`));
    assert.doesNotMatch(header,/Retro Combat|GPL-2.0-only/);
    assert.match(banner,/Retro Combat original arena music \/ embedded audio data: GPL-2.0-only/);
  }
});

test("Retro demo and poster are the exact reviewed public-facing simulated gameplay files",async()=>{
  const media=[
    ["retro-combat-demo-v3.12.0.mp4",13863695,"5e299d744731597931d6db0d877fa757028968110cdb3b809d10e154239a580b"],
    ["retro-combat-demo-v3.12.0.png",1272328,"dbcda969b86375b441d826d8039ef397d20c720e7b201d6aea3737d3feb678ea"],
  ];
  for(const [name,size,sha] of media){const bytes=await readFile(new URL(`../../docs/party-games/media/${name}`,import.meta.url));assert.equal(bytes.length,size,name);assert.equal(digest(bytes),sha,name);}
});