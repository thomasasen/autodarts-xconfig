import { createScreenWakeSession } from "../../shared/party-games/screen-wake-session.js";

// A local game owns only the element fullscreen request it initiated from Start.
// A denied request or a user-initiated exit leaves the existing overlay intact.
export function createRetroFullscreenSession(documentRef, element) {
  let pending = null, owned = false, disposed = false;
  const wake = createScreenWakeSession(documentRef, element);
  function exitOwned() {
    if (documentRef.fullscreenElement !== element || typeof documentRef.exitFullscreen !== "function") return;
    try { Promise.resolve(documentRef.exitFullscreen()).catch(() => {}); } catch { /* Optional display feature */ }
  }
  function changed() {
    if (documentRef.fullscreenElement !== element) {
      owned = false;
      if (pending?.entered) pending.lost = true;
    } else if (pending && !pending.lost) {
      pending.entered = true;
      if (pending.cancelled) { pending.lost = true; exitOwned(); }
      else owned = true;
    }
  }
  documentRef.addEventListener("fullscreenchange", changed);
  function settle(attempt, granted) {
    if (pending !== attempt) return;
    pending = null;
    if (!granted || attempt.lost || documentRef.fullscreenElement !== element) return;
    if (attempt.cancelled || disposed) exitOwned();
    else owned = true;
  }
  function enter(event) {
    wake.enter(event);
    if (disposed || !event?.isTrusted || pending || owned || documentRef.fullscreenElement ||
      documentRef.fullscreenEnabled === false || typeof element.requestFullscreen !== "function") return;
    const attempt = { entered: false, lost: false, cancelled: false };
    pending = attempt;
    // Do not defer this call: browsers require transient user activation.
    try { Promise.resolve(element.requestFullscreen()).then(() => settle(attempt, true), () => settle(attempt, false)); }
    catch { settle(attempt, false); }
  }
  function leave() {
    wake.leave();
    if (pending) pending.cancelled = true;
    const shouldExit = owned || pending?.entered;
    owned = false;
    if (shouldExit) {
      if (pending) pending.lost = true;
      exitOwned();
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true; leave(); wake.dispose();
    documentRef.removeEventListener("fullscreenchange", changed);
  }
  return { enter, leave, dispose };
}
