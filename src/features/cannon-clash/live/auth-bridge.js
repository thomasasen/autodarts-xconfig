// Page-context bridge for the Autodarts API.
//
// The userscript runs in an isolated world and cannot see the headers of
// the requests the Autodarts app itself makes. A small script injected
// into the page context wraps fetch / XMLHttpRequest and reports the
// captured Bearer token and match IDs back via a window CustomEvent.
// Capture is strictly limited to the Autodarts API host, and only the
// token / match id are forwarded — never URLs or headers. Token values
// are never logged.

export const AUTH_BRIDGE_EVENT = "xc-cc-auth-captured";
export const AUTH_BRIDGE_TEARDOWN_EVENT = "xc-cc-auth-teardown";
export const AUTH_BRIDGE_FLAG = "__xcCcAuthBridgeInstalled";
export const AUTODARTS_API_HOST = "api.autodarts.com";

export function extractBearerToken(value) {
  const raw = String(value ?? "").trim();
  if (!raw || /^basic\s+/i.test(raw)) {
    return "";
  }
  if (/^[a-z-]+\s+/i.test(raw) && !/^bearer\s+/i.test(raw)) {
    return "";
  }
  return raw.replace(/^bearer\s+/i, "").trim();
}

export function isAutodartsApiUrl(value) {
  try {
    const url = new URL(String(value ?? ""));
    return url.host.toLowerCase() === AUTODARTS_API_HOST;
  } catch {
    return false;
  }
}

export function extractMatchIdFromUrl(value) {
  const match = /\/matches\/([^/?#]+)/.exec(String(value ?? ""));
  if (!match) {
    return "";
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

// Runs only in the page context (injected as a script element). Kept
// dependency-free and defensive: any failure must not affect the host app.
function xcCcAuthBridge() {
  const EVENT_NAME = "xc-cc-auth-captured";
  const TEARDOWN_EVENT = "xc-cc-auth-teardown";
  const FLAG = "__xcCcAuthBridgeInstalled";
  const API_HOST = "api.autodarts.com";
  const META_KEY = "__xcCcAuthMeta";
  const normalize = (value) => String(value == null ? "" : value).trim();
  const extractToken = (value) => {
    const raw = normalize(value);
    if (!raw || /^basic\s+/i.test(raw)) return "";
    if (/^[a-z-]+\s+/i.test(raw) && !/^bearer\s+/i.test(raw)) return "";
    return normalize(raw.replace(/^bearer\s+/i, ""));
  };
  const isApiUrl = (url) => {
    try {
      return new URL(normalize(url), location.href).host.toLowerCase() === API_HOST;
    } catch {
      return false;
    }
  };
  const extractMatchId = (url) => {
    const match = /\/matches\/([^/?#]+)/.exec(String(url ?? ""));
    if (!match) return "";
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  };
  const emit = (authorization, requestUrl) => {
    // Only ever capture credentials for the Autodarts API host.
    if (!isApiUrl(requestUrl)) return;
    const token = extractToken(authorization);
    const matchId = extractMatchId(requestUrl);
    if (!token && !matchId) return;
    try {
      window.dispatchEvent(new CustomEvent(EVENT_NAME, {
        detail: { token, matchId },
      }));
    } catch {
      // Never break the host app.
    }
  };

  if (window[FLAG]) return;
  window[FLAG] = true;

  const originals = {};
  const xhrPrototype = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
  if (xhrPrototype && typeof xhrPrototype.open === "function") {
    originals.xhrOpen = xhrPrototype.open;
    originals.xhrSetRequestHeader = xhrPrototype.setRequestHeader;
    originals.xhrSend = xhrPrototype.send;
    xhrPrototype.open = function xcCcBridgeOpen(method, url) {
      this[META_KEY] = { requestUrl: normalize(url || ""), authorization: "" };
      return originals.xhrOpen.apply(this, arguments);
    };
    if (typeof originals.xhrSetRequestHeader === "function") {
      xhrPrototype.setRequestHeader = function xcCcBridgeSetRequestHeader(name, value) {
        try {
          const meta = this[META_KEY] || { requestUrl: "", authorization: "" };
          if (String(name || "").toLowerCase() === "authorization") {
            meta.authorization = normalize(value || "");
            this[META_KEY] = meta;
            emit(meta.authorization, meta.requestUrl);
          }
        } catch { /* ignore */ }
        return originals.xhrSetRequestHeader.apply(this, arguments);
      };
    }
    if (typeof originals.xhrSend === "function") {
      xhrPrototype.send = function xcCcBridgeSend() {
        try {
          const meta = this[META_KEY];
          if (meta) emit(meta.authorization, meta.requestUrl);
        } catch { /* ignore */ }
        return originals.xhrSend.apply(this, arguments);
      };
    }
  }

  if (typeof window.fetch === "function") {
    originals.fetch = window.fetch;
    window.fetch = function xcCcBridgeFetch(input, init) {
      try {
        const url = typeof input === "string" ? input : (input || undefined)?.url || "";
        if (isApiUrl(url)) {
          let authorization = "";
          if ((init || undefined)?.headers) {
            if (typeof Headers !== "undefined" && init.headers instanceof Headers) {
              authorization = init.headers.get("authorization") || "";
            } else if (Array.isArray(init.headers)) {
              const entry = init.headers.find((pair) => Array.isArray(pair) && String(pair[0]).toLowerCase() === "authorization");
              authorization = entry ? entry[1] : "";
            } else if (typeof init.headers === "object") {
              for (const key of Object.keys(init.headers)) {
                if (key.toLowerCase() === "authorization") {
                  authorization = init.headers[key];
                  break;
                }
              }
            }
          }
          if (!authorization && input && typeof input === "object" && input.headers) {
            try {
              authorization = typeof input.headers.get === "function" ? (input.headers.get("authorization") || "") : "";
            } catch { /* ignore */ }
          }
          emit(authorization, url);
        }
      } catch { /* ignore */ }
      return originals.fetch.apply(this, arguments);
    };
  }

  window.addEventListener(TEARDOWN_EVENT, () => {
    try {
      if (originals.fetch) window.fetch = originals.fetch;
      if (xhrPrototype && originals.xhrOpen) {
        xhrPrototype.open = originals.xhrOpen;
        xhrPrototype.setRequestHeader = originals.xhrSetRequestHeader;
        xhrPrototype.send = originals.xhrSend;
      }
      window[FLAG] = false;
    } catch { /* ignore */ }
  }, { once: true });
}

export function buildAuthBridgeScriptText() {
  return `(() => {\n${xcCcAuthBridge.toString()}\nxcCcAuthBridge();\n})();\n`;
}

// A single page-context bridge serves every local party-game subscriber.
// Tokens remain exclusively in subscriber memory; no cross-page cache.
const activeBridges = new WeakMap();

// Injects the bridge once per page window and forwards captures to onCapture.
// Only the last unsubscribe unwraps fetch/XHR. No-op when the DOM is unavailable
// or the signal already aborted.
export function installAuthBridge({ documentRef, windowRef, signal, onCapture } = {}) {
  if (signal?.aborted) {
    return () => {};
  }
  if (!documentRef || !windowRef || typeof documentRef.createElement !== "function" || !documentRef.body) {
    return () => {};
  }
  const handler = (event) => {
    const detail = event?.detail;
    if (detail && (detail.token || detail.matchId)) {
      onCapture?.(detail);
    }
  };
  windowRef.addEventListener?.(AUTH_BRIDGE_EVENT, handler);
  let bridge = activeBridges.get(windowRef);
  if (!bridge) {
    bridge = { count: 0, script: null };
    activeBridges.set(windowRef, bridge);
  }
  bridge.count += 1;
  if (!bridge.script) {
    try {
      const script = documentRef.createElement("script");
      script.textContent = buildAuthBridgeScriptText();
      script.setAttribute?.("data-xc-cc-auth-bridge", "true");
      documentRef.body.appendChild(script);
      bridge.script = script;
    } catch { /* a later subscriber can retry injection */ }
  }
  let unsubscribed = false;
  const onAbort = () => unsubscribe();
  signal?.addEventListener?.("abort", onAbort);
  function unsubscribe() {
    if (unsubscribed) {
      return;
    }
    unsubscribed = true;
    signal?.removeEventListener?.("abort", onAbort);
    windowRef.removeEventListener?.(AUTH_BRIDGE_EVENT, handler);
    bridge.count -= 1;
    if (bridge.count !== 0) return;
    activeBridges.delete(windowRef);
    try {
      if (typeof windowRef.CustomEvent === "function") {
        windowRef.dispatchEvent?.(new windowRef.CustomEvent(AUTH_BRIDGE_TEARDOWN_EVENT));
      } else {
        windowRef.dispatchEvent?.({ type: AUTH_BRIDGE_TEARDOWN_EVENT });
      }
    } catch { /* ignore */ }
    try { bridge.script?.remove?.(); } catch { /* ignore */ }
  }
  return unsubscribe;
}
