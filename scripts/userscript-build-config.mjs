import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { build as compile, transform } from "esbuild";
import { ART_RESOURCE } from "../src/features/mini-golf/art.js";
import { ARCADE_HELP_ASSETS, ARCADE_HELP_NEXT_ASSETS } from "../src/shared/party-games/arcade-help-assets.js";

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

// Keep readable source. Compile the new Mini Golf module graph together,
// but leave its existing shared dependencies to the canonical outer build.
const miniGolfPath=/[\\/]src[\\/](?:features[\\/]mini-golf[\\/]|domain[\\/]mini-golf-|shared[\\/]party-games[\\/]mini-golf-).*\.js$/;
function reusePartyDependencies(){
  return {name:"reuse-party-dependencies",setup(inner){
    inner.onResolve({filter:/^\./},request=>{
      const absolute=path.resolve(request.resolveDir,request.path);
      return miniGolfPath.test(absolute)?undefined:{path:absolute,external:true};
    });
  }};
}
async function compileMiniGolf(args){
  const result=await compile({entryPoints:[args.path],bundle:true,format:"esm",platform:"browser",target:USERSCRIPT_BROWSER_TARGETS,minify:true,write:false,charset:"utf8",legalComments:"none",plugins:[reusePartyDependencies()]});
  return {contents:result.outputFiles[0].text,loader:"js",resolveDir:path.dirname(args.path)};
}
export function userscriptScopedPlugins(){
  return [{name:"mini-golf-scoped-minify",setup(build){
    build.onLoad({filter:/[\\/]src[\\/]features[\\/]mini-golf[\\/]index\.js$/},compileMiniGolf);
    // Compact only non-media configuration UI modules; leave media and game code unchanged.
    build.onLoad({filter:/[\\/]src[\\/]features[\\/]xconfig-ui[\\/](?:shell-view|copy|action-controller|index|theme-background|render-controller|descriptors|update-check|autodarts-dart-designer-controller|shell-style|turn-score-preview-adapter|lifecycle-controller|layout-utils|feature-card-preview)\.js$/},async args=>({contents:(await transform(await readFile(args.path,"utf8"),{loader:"js",minifyIdentifiers:true,minifySyntax:true,charset:"utf8",legalComments:"none",target:USERSCRIPT_BROWSER_TARGETS})).code,loader:"js",resolveDir:path.dirname(args.path)}));
    // Three non-media configuration serializers/normalizers; no property mangling.
    build.onLoad({filter:/[\\/]src[\\/]config[\\/](?:feature-config-spec|config-transfer|runtime-config)\.js$/},async args=>({contents:(await transform(await readFile(args.path,"utf8"),{loader:"js",minifyIdentifiers:true,minifySyntax:true,charset:"utf8",legalComments:"none",target:USERSCRIPT_BROWSER_TARGETS})).code,loader:"js",resolveDir:path.dirname(args.path)}));
    // Exact paired non-media modules and the new standalone help UI.
    // Same compatible syntax/identifier transform; no property mangling.
    const compact= async args=>({contents:(await transform(await readFile(args.path,"utf8"),{loader:"js",minifyIdentifiers:true,minifySyntax:true,charset:"utf8",legalComments:"none",target:USERSCRIPT_BROWSER_TARGETS})).code,loader:"js",resolveDir:path.dirname(args.path)});
    build.onLoad({filter:/[\\/]src[\\/](?:shared[\\/]dartboard-svg|core[\\/](?:game-state-store|bootstrap)|config[\\/]config-store|shared[\\/]party-games[\\/](?:arcade-help|arcade-local-sfx|audio-credits))\.js$/},compact);
    build.onLoad({filter:/[\\/]src[\\/]features[\\/](?:x01-checkout-(?:context|route)|themes[\\/]game-layout[\\/]screen-profiles)\.js$/},compact);
    // The four shared non-media helpers used by Mini Golf keep their source/API;
    // only local identifiers and syntax are compressed, not other game modules.
    build.onLoad({filter:/[\\/]src[\\/]shared[\\/]party-games[\\/](?:board-adapter|player-editor|player-roster|bot-engine)\.js$/},async args=>({contents:(await transform(await readFile(args.path,"utf8"),{loader:"js",minifyIdentifiers:true,minifySyntax:true,charset:"utf8",legalComments:"none",target:USERSCRIPT_BROWSER_TARGETS})).code,loader:"js",resolveDir:path.dirname(args.path)}));
  }}];
}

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

export const MINI_GOLF_ART_RESOURCE_PATH="docs/party-games/media/mini-golf-art-v1.json";
export function buildUserscriptHeader(packageVersion) {
  const version = String(packageVersion || "").trim() || "0.0.0";
  const downloadUrl = resolveUserscriptDownloadUrl(version);
  const artResource=compareSemver(version,"3.15.0")>=0?`// @grant        GM_getResourceText\n// @resource     ${ART_RESOURCE.name} https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v${version}/${MINI_GOLF_ART_RESOURCE_PATH}#sha256=${ART_RESOURCE.sha256}\n`:"";
  // v3.15.0 is immutable and does not contain these resources. A future release
  // version must include all pinned files before publishing its metadata.
  let helpResources="";
  if(compareSemver(version,"3.15.0")>0){
    const resources=compareSemver(version,"3.15.1")>0?ARCADE_HELP_NEXT_ASSETS:ARCADE_HELP_ASSETS;
    helpResources=Object.values(resources).map(d=>`// @resource     ${d.name} https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v${version}/${d.path}#sha256=${d.sha256}\n`).join("");
  }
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
${artResource}${helpResources}// @connect      raw.githubusercontent.com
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
