// ==UserScript==
// @name         autodarts-xconfig
// @namespace    https://github.com/thomasasen/autodarts-xconfig
// @version      3.15.1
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
// @resource     mini-golf-art-v1 https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.15.1/docs/party-games/media/mini-golf-art-v1.json#sha256=b6b45cc169a3659c0880f58c1dcfd7dba4c04204c5fd6e34af1881c32cdd78ba
// @resource     arcade-help-cannon-clash-v1 https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.15.1/docs/party-games/media/help/cannon-clash-v1.json#sha256=1115f0cb577f4aa5b5260d89d1490fb70927e9bb5fd44e71066f0fc4b181ae30
// @resource     arcade-help-vault-cracker-v1 https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.15.1/docs/party-games/media/help/vault-cracker-v1.json#sha256=73fc57e0b78319b1564243c79b733670736c625b0b28b6ecdaf0b6b425deaa9b
// @resource     arcade-help-retro-combat-v1 https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.15.1/docs/party-games/media/help/retro-combat-v1.json#sha256=010b96c8ac242ea1830ea20b60b8d1f098ca2bb5c7b4210bd56bbd8ecab94644
// @resource     arcade-help-mini-golf-v1 https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.15.1/docs/party-games/media/help/mini-golf-v1.json#sha256=f9df725b9d3bf416d42ab75ed2fa7e6090df1f2bdfd5d230cc759eea19e44df2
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

