// Screen wake lock prevents the display from sleeping, not the board hardware.
export function createScreenWakeSession(documentRef, element) {
  const request = documentRef.defaultView?.navigator?.wakeLock;
  let active = false, disposed = false, epoch = 0, pending = false, lock = null;
  const visible = () => documentRef.visibilityState !== "hidden";
  function status(value) { if (element.dataset) element.dataset.partyWakeLock = value; }
  function release(held) {
    if (!held) return;
    try { Promise.resolve(held.release()).catch(() => {}); } catch { /* Optional display feature. */ }
  }
  function drop() {
    const held = lock;
    lock = null;
    release(held);
  }
  function obtain() {
    if (!active || disposed || !visible() || pending || lock) return;
    if (typeof request?.request !== "function") { status("unsupported"); return; }
    const token = epoch;
    pending = true;
    status("pending");
    function settle(held) {
      pending = false;
      if (token !== epoch || !active || disposed || !visible()) {
        release(held);
        if (active && !disposed && visible()) obtain();
        return;
      }
      if (!held || held.released) { status("denied"); return; }
      lock = held;
      status("active");
      held.addEventListener?.("release", () => {
        if (lock !== held) return;
        lock = null;
        status(visible() ? "released" : "hidden");
      }, { once: true });
    }
    try { Promise.resolve(request.request("screen")).then(settle, () => settle(null)); }
    catch { settle(null); }
  }
  function changed() {
    if (!active || disposed) return;
    if (!visible()) { epoch++; drop(); status("hidden"); }
    else obtain();
  }
  documentRef.addEventListener("visibilitychange", changed);
  function enter(event) {
    if (disposed || !event?.isTrusted) return;
    if (!active) { active = true; epoch++; }
    if (visible()) obtain(); else status("hidden");
  }
  function leave() { active = false; epoch++; drop(); status("idle"); }
  function dispose() { if (disposed) {return;} disposed = true; leave(); documentRef.removeEventListener("visibilitychange", changed); }
  return { enter, leave, dispose };
}
