import { currentNativeLobbyId } from "../../../shared/party-games/player-roster.js";

// The established native match route is /matches/<id> (see browser-display
// logic and modern match fixtures). The /matches index is not an active match.
// A native lobby is separately recognized by the validated lobby UUID parser.
export function isNativeGameActive(location) {
  return location?.origin === "https://play.autodarts.com" && /^\/matches\/[^/]+/.test(String(location.pathname || ""));
}

export function isNativeRouteBlocked(location) {
  return isNativeGameActive(location) || Boolean(currentNativeLobbyId(location));
}

function routeState(location) {
  const match = isNativeGameActive(location);
  const lobbyId = currentNativeLobbyId(location);
  return { blocked: match || Boolean(lobbyId), match, lobbyId, pathname: String(location?.pathname || "") };
}

function wrapHistoryMethod(original, check) {
  return function (...args) {
    const result = Reflect.apply(original, this, args);
    check();
    return result;
  };
}

// Observe the exact route without making requests or navigating. History hooks
// provide synchronous isolation on SPA transitions; event and periodic checks
// cover back/forward and navigation APIs bypassing the History wrappers.
export function observeNativeGameRoute({ windowRef, onChange = () => {}, intervalMs = 250 } = {}) {
  let active = true;
  let previous = null;
  const check = () => {
    if (!active) return;
    const next = routeState(windowRef?.location);
    if (previous?.pathname === next.pathname && previous.blocked === next.blocked && previous.lobbyId === next.lobbyId) return;
    previous = next;
    onChange(next);
  };
  const history = windowRef?.history;
  const restorers = [];
  for (const method of ["pushState", "replaceState"]) {
    const original = history?.[method];
    if (typeof original !== "function") continue;
    const patched = wrapHistoryMethod(original, check);
    // Browser-hosted History can be patched by other independent modules.
    // Preserve their current wrapper and restore only if ours still owns it.
    try {
      history[method] = patched;
      if (history[method] === patched) {
        restorers.push(() => { if (history[method] === patched) history[method] = original; });
      }
    } catch { /* Event and periodic checks remain available. */ }
  }
  windowRef?.addEventListener?.("popstate", check);
  windowRef?.addEventListener?.("hashchange", check);
  const timer = windowRef?.setInterval?.(check, intervalMs);
  check();
  return () => {
    if (!active) return;
    active = false;
    windowRef?.removeEventListener?.("popstate", check);
    windowRef?.removeEventListener?.("hashchange", check);
    if (timer != null) windowRef?.clearInterval?.(timer);
    for (const restore of restorers) restore();
  };
}
