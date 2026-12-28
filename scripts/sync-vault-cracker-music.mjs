// Deterministic embedding of the exact approved media asset. No network or synthesis.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
const rawUrl = new URL("../src/assets/vault-cracker/Code-Red-Loop.ogg", import.meta.url);
const moduleUrl = new URL("../src/features/vault-cracker/music-asset.js", import.meta.url);
const approvedSha = "263726b2f8ee183c84875c5a63da78f94dc29de05136ce7748c445fb6d909f53";
const raw = await readFile(rawUrl);
if (raw.length !== 515234 || createHash("sha256").update(raw).digest("hex") !== approvedSha) {
  throw new Error("Code Red media does not match the approved 515234-byte SHA-256");
}
const generated = `// SPDX-License-Identifier: GPL-2.0-only\n// Separate Code Red media data, not project code.\n// Generated from src/assets/vault-cracker/Code-Red-Loop.ogg. Do not edit by hand.\n// Separate media provenance/terms: docs/party-games/music/code-red/README.md\nexport const VAULT_CRACKER_MUSIC_OGG = "${raw.toString("base64")}";\n`;
if (process.argv.includes("--write")) await writeFile(moduleUrl, generated, "utf8");
else if (await readFile(moduleUrl, "utf8") !== generated) throw new Error("Code Red embedded asset is stale; run sync-vault-cracker-music.mjs --write for the approved hash only");
console.log(`Code Red exact offline asset verified (${raw.length} bytes, SHA-256 ${approvedSha}).`);
