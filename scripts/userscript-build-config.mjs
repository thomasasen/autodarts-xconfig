import { readFileSync } from "node:fs";

export const USERSCRIPT_ASSET_LOADERS = Object.freeze({
  ".png": "dataurl",
  ".jpg": "dataurl",
  ".jpeg": "dataurl",
  ".gif": "dataurl",
  ".webp": "dataurl",
  ".mp3": "dataurl",
});

export const USERSCRIPT_BROWSER_TARGETS = Object.freeze(["chrome111", "firefox121"]);
export const USERSCRIPT_MINIFY_WHITESPACE = true;

export const USERSCRIPT_UPDATE_URL =
  "https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/main/dist/autodarts-xconfig.meta.js";
export const USERSCRIPT_LEGACY_DOWNLOAD_URL =
  "https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/main/dist/autodarts-xconfig.user.js";
export const USERSCRIPT_RELEASE_DOWNLOAD_URL =
  "https://github.com/thomasasen/autodarts-xconfig/releases/latest/download/autodarts-xconfig.user.js";

function compareSemver(left, right) {
  const leftParts = String(left || "").split(".").map(Number);
  const rightParts = String(right || "").split(".").map(Number);
  for (let index = 0; index < 3; index += 1) {
    const difference = (leftParts[index] || 0) - (rightParts[index] || 0);
    if (difference !== 0) {
      return difference;
    }
  }
  return 0;
}

export function resolveUserscriptDownloadUrl(version) {
  return compareSemver(version, "2.9.2") >= 0
    ? USERSCRIPT_RELEASE_DOWNLOAD_URL
    : USERSCRIPT_LEGACY_DOWNLOAD_URL;
}

export function buildUserscriptHeader(packageVersion) {
  const version = String(packageVersion || "").trim() || "0.0.0";
  const downloadUrl = resolveUserscriptDownloadUrl(version);
  return `// ==UserScript==
// @name         autodarts-xconfig
// @namespace    https://github.com/thomasasen/autodarts-xconfig
// @version      ${version}
// @description  Modular, side-effect resistant Tampermonkey runtime for Autodarts enhancements.
// @author       Thomas Asen
// @license      MIT
// @match        https://play.autodarts.com/*
// @exclude      https://play.autodarts.com/boards
// @exclude      https://play.autodarts.com/boards/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        GM.getValue
// @grant        GM.setValue
// @connect      raw.githubusercontent.com
// @connect      api.autodarts.com
// @downloadURL  ${downloadUrl}
// @updateURL    ${USERSCRIPT_UPDATE_URL}
// ==/UserScript==
`;
}

// Keep update metadata byte-compatible while attaching the separate media
// notice to every full runtime payload (never to the lightweight meta file).
export function buildUserscriptBanner(version) {
  const sourceBase = `https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v${version}/docs/party-games/music/code-red`;
  const retroSourceBase = `https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v${version}/docs/party-games/games`;
  const license = readFileSync(new URL("../docs/party-games/music/code-red/CODE-RED-GPL-2.txt", import.meta.url), "utf8").replaceAll("\r\n", "\n");
  return `${buildUserscriptHeader(version)}// MIT applies to project code. Separate Code Red soundtrack / embedded audio data: GPL-2.0-only (TimGM6mb samples: Tim Brechbill / David Bolton).\n// Separate media source and notices: ${sourceBase}/README.md\n// Complete corresponding source: ${sourceBase}/Code-Red-Complete-Source.zip\n// Separate Retro Combat original arena music / embedded audio data: GPL-2.0-only (same licensed SoundFont; program code stays MIT).\n// Retro Combat media notices: ${retroSourceBase}/retro-combat-assets.md\n// Complete corresponding source: ${retroSourceBase}/retro-combat-arena-music-source.zip\n// Foundry Forge Circuit complete corresponding source: ${retroSourceBase}/retro-combat-forge-circuit-source.zip\n/* Separate Code Red media license (not the MIT program code):\n${license}\n*/\n`;
}
