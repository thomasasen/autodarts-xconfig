import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { VAULT_CRACKER_MUSIC_OGG } from "../../src/features/vault-cracker/music-asset.js";
import { buildUserscriptHeader, buildUserscriptBanner } from "../../scripts/userscript-build-config.mjs";

test("the offline Code Red music is exactly the user-approved Ogg asset", async () => {
  const raw = await readFile(new URL("../../src/assets/vault-cracker/Code-Red-Loop.ogg", import.meta.url));
  const embedded = Buffer.from(VAULT_CRACKER_MUSIC_OGG, "base64");
  assert.equal(embedded.length, 515234);
  assert.equal(embedded.subarray(0, 4).toString("ascii"), "OggS");
  assert.equal(createHash("sha256").update(embedded).digest("hex"), "263726b2f8ee183c84875c5a63da78f94dc29de05136ce7748c445fb6d909f53");
  assert.deepEqual(embedded, raw);
});

test("full userscript carries separate media notice without changing update metadata", () => {
  const header = buildUserscriptHeader("3.10.4");
  const banner = buildUserscriptBanner("3.10.4");
  assert.ok(banner.startsWith(header));
  assert.doesNotMatch(header, /Code Red|GPL-2.0-only/);
  assert.match(banner.slice(header.length), /Code Red soundtrack \/ embedded audio data: GPL-2.0-only/);
  assert.match(banner.slice(header.length), /MIT applies to project code/);
  assert.match(banner.slice(header.length), /\/v3\.10\.4\/docs\/party-games\/music\/code-red\/Code-Red-Complete-Source\.zip/);
  assert.match(banner.slice(header.length), /GNU GENERAL PUBLIC LICENSE/);
  assert.match(banner.slice(header.length), /Version 2, June 1991/);
});

test("corresponding media source is complete and independently available alongside the program", async () => {
  const zip = await readFile(new URL("../../docs/party-games/music/code-red/Code-Red-Complete-Source.zip", import.meta.url));
  assert.equal(zip.length, 5572225);
  assert.equal(createHash("sha256").update(zip).digest("hex"), "a1f27ba0f8b22770fa3a03eb02383195c000f25b9f445fbabe33cda38c118bd9");
});
