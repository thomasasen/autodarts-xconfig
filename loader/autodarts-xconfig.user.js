// ==UserScript==
// @name         autodarts-xconfig
// @namespace    https://github.com/thomasasen/autodarts-xconfig
// @version      3.15.0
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
// @resource     mini-golf-art-v1 https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.15.0/docs/party-games/media/mini-golf-art-v1.json#sha256=b6b45cc169a3659c0880f58c1dcfd7dba4c04204c5fd6e34af1881c32cdd78ba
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

