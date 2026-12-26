import { createFeatureMountHarness } from "../shared/feature-mount-harness.js";
import { extractMatchId, isMatchRoute, resolveBrowserZoomFactor } from "./logic.js";

const FEATURE_KEY = "browser-display";
const CONFIG_KEY = "browserDisplay";

export function mountBrowserDisplay(context = {}) {
  const documentRef = context.documentRef || (typeof document !== "undefined" ? document : null);
  const windowRef = context.windowRef || (globalThis.window !== undefined ? globalThis.window : null);
  const config = context.config || null;
  // Fullscreen is confirmed for this match only once the browser accepted
  // the request (already active or the request promise resolved).
  let lastMatchId = null;
  // A request for this match is in flight or was denied; only a user
  // gesture may retry it, because programmatic requests commonly fail
  // without transient activation.
  let pendingMatchId = null;

  if (!documentRef || !windowRef) return () => {};

  const readConfig = () => config?.getFeatureConfig?.(CONFIG_KEY) || {};
  const restoreZoom = () => {
    documentRef.documentElement?.style?.removeProperty?.("zoom");
  };

  function requestFullscreenFor(matchId) {
    pendingMatchId = matchId;
    let result;
    try {
      result = documentRef.documentElement?.requestFullscreen?.();
    } catch (_) {
      // Synchronous denial: stay pending until a user gesture retries.
      return;
    }
    Promise.resolve(result).then(
      () => {
        if (pendingMatchId === matchId) {
          lastMatchId = matchId;
          pendingMatchId = null;
        }
      },
      () => {
        // Denied (e.g. no user activation): keep pending for a gesture retry.
      }
    );
  }

  function update() {
    const featureConfig = readConfig();
    if (!featureConfig.enabled) {
      restoreZoom();
      lastMatchId = null;
      pendingMatchId = null;
      return;
    }
    const factor = resolveBrowserZoomFactor(featureConfig.zoomPercent);
    if (factor === null) {
      restoreZoom();
    } else {
      documentRef.documentElement?.style?.setProperty?.("zoom", String(factor));
    }
    if (!featureConfig.fullscreenOnGameStart) return;
    const pathname = windowRef.location?.pathname || "";
    if (!isMatchRoute(pathname)) {
      lastMatchId = null;
      pendingMatchId = null;
      return;
    }
    const matchId = extractMatchId(pathname);
    if (!matchId || matchId === lastMatchId || matchId === pendingMatchId) return;
    if (documentRef.fullscreenElement) {
      lastMatchId = matchId;
      pendingMatchId = null;
      return;
    }
    requestFullscreenFor(matchId);
  }

  function retryFullscreenOnGesture() {
    if (!pendingMatchId) return;
    const featureConfig = readConfig();
    if (!featureConfig.enabled || !featureConfig.fullscreenOnGameStart) return;
    const pathname = windowRef.location?.pathname || "";
    if (!isMatchRoute(pathname)) return;
    const matchId = extractMatchId(pathname);
    if (!matchId || matchId === lastMatchId || matchId !== pendingMatchId) return;
    pendingMatchId = null;
    update();
  }

  const harness = createFeatureMountHarness(context, {
    isSupported: () => true,
    checkHealth: () => {
      const featureConfig = readConfig();
      if (!featureConfig.enabled) return true;
      const factor = resolveBrowserZoomFactor(featureConfig.zoomPercent);
      const applied = documentRef.documentElement?.style?.getPropertyValue?.("zoom") || "";
      return factor === null ? applied === "" : applied === String(factor);
    },
    repairHealth: () => {
      update();
      return true;
    },
    update,
  });
  if (!harness) return () => {};

  // SPA navigations via pushState/replaceState do not fire popstate.
  let restoreHistory = null;
  const historyRef = windowRef.history;
  if (historyRef && typeof historyRef.pushState === "function" && typeof historyRef.replaceState === "function") {
    const originalPushState = historyRef.pushState;
    const originalReplaceState = historyRef.replaceState;
    let active = true;
    const patchedPushState = (...args) => {
      const result = Reflect.apply(originalPushState, historyRef, args);
      if (active) harness.schedule();
      return result;
    };
    const patchedReplaceState = (...args) => {
      const result = Reflect.apply(originalReplaceState, historyRef, args);
      if (active) harness.schedule();
      return result;
    };
    historyRef.pushState = patchedPushState;
    historyRef.replaceState = patchedReplaceState;
    restoreHistory = () => {
      active = false;
      if (historyRef.pushState === patchedPushState) historyRef.pushState = originalPushState;
      if (historyRef.replaceState === patchedReplaceState) historyRef.replaceState = originalReplaceState;
    };
  }

  harness.registerListeners([
    { key: `${FEATURE_KEY}:popstate`, target: windowRef, type: "popstate", handler: () => harness.schedule() },
    { key: `${FEATURE_KEY}:hashchange`, target: windowRef, type: "hashchange", handler: () => harness.schedule() },
    { key: `${FEATURE_KEY}:fullscreen-gesture-pointer`, target: windowRef, type: "pointerdown", handler: retryFullscreenOnGesture },
    { key: `${FEATURE_KEY}:fullscreen-gesture-key`, target: windowRef, type: "keydown", handler: retryFullscreenOnGesture },
  ]);
  harness.schedule();

  return harness.createCleanup(() => {
    restoreHistory?.();
    restoreZoom();
  });
}

export const initializeBrowserDisplay = mountBrowserDisplay;
export const initialize = mountBrowserDisplay;
export const mount = mountBrowserDisplay;
