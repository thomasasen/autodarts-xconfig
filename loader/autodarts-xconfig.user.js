// ==UserScript==
// @name         autodarts-xconfig
// @namespace    https://github.com/thomasasen/autodarts-xconfig
// @version      3.16.0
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
// @grant        GM_getResourceText
// @resource     mini-golf-art-v1 https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.16.0/docs/party-games/media/mini-golf-art-v1.json#sha256=b6b45cc169a3659c0880f58c1dcfd7dba4c04204c5fd6e34af1881c32cdd78ba
// @resource     arcade-help-cannon-clash-v1 https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.16.0/docs/party-games/media/help/cannon-clash-v2.json#sha256=1e49b37b5258bc79843e2d38637abb7eeac641465d97411f19f2625ad07bf5a8
// @resource     arcade-help-vault-cracker-v1 https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.16.0/docs/party-games/media/help/vault-cracker-v2.json#sha256=20ce95696badf9be578e3a353a7c3186493780d3142760195a17fc42cfffce80
// @resource     arcade-help-retro-combat-v1 https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.16.0/docs/party-games/media/help/retro-combat-v2.json#sha256=c7b0fc138310551f02a4bb38d7da931aa1d420be9a87277dadc7c815909d8bf3
// @resource     arcade-help-mini-golf-v1 https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.16.0/docs/party-games/media/help/mini-golf-v2.json#sha256=e1bc4da5588b9c12170bc65b7e1d8cb1474c385216495c8515bb4213a328b7b9
// @connect      raw.githubusercontent.com
// @connect      api.autodarts.com
// @downloadURL  https://github.com/thomasasen/autodarts-xconfig/releases/latest/download/autodarts-xconfig.user.js
// @updateURL    https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/main/dist/autodarts-xconfig.meta.js
// ==/UserScript==

/* global GM_getResourceText */
import { initializeTampermonkeyRuntime } from "../src/runtime/bootstrap-runtime.js";

(async function bootstrapUserscript() {
  "use strict";

  const windowRef = globalThis.window !== undefined ? globalThis.window : null;
  if (!windowRef) {
    return;
  }

  const documentRef = windowRef.document || null;
  try {
    let getResourceText = null;
    if (typeof GM_getResourceText === "function") {
      getResourceText = GM_getResourceText;
    } else if (typeof GM !== "undefined") {
      getResourceText = GM.getResourceText?.bind(GM);
    }
    await initializeTampermonkeyRuntime({
      windowRef,
      documentRef,
      gmRequest: typeof GM_xmlhttpRequest === "function" ? GM_xmlhttpRequest : null,
      getResourceText,
    });
  } catch (error) {
    console.error("[autodarts-xconfig] userscript bootstrap failed", error);
  }
})();

