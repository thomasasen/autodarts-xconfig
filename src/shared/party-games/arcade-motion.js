const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const noMotion = () => ({ cancel() {}, finished: Promise.resolve() });

// Decorative only: callers must put the authoritative state in the DOM before
// starting motion. Never wait for completion to advance game rules or clocks.
export function createArcadeMotionScope({ backend = "native", document = globalThis.document } = {}) {
  const active = new Map();
  const reduced = () => document?.defaultView?.matchMedia?.(MOTION_QUERY)?.matches === true;
  function cancelAll() {
    for (const handle of active.values()) handle.cancel();
    active.clear();
  }
  function animate(element, keyframes, timing) {
    active.get(element)?.cancel();
    if (!element || backend === "off" || reduced()) return noMotion();
    let animation;
    try {
      animation = typeof backend === "function"
        ? backend(element, keyframes, timing)
        : element.animate?.(keyframes, timing);
    } catch { return noMotion(); }
    if (!animation?.cancel || !animation.finished) return noMotion();
    let cancelled = false;
    let settle;
    const finished = new Promise(resolve => { settle = resolve; });
    const forget = () => {
      if (active.get(element) === handle) active.delete(element);
      settle();
    };
    const handle = {
      finished,
      cancel() {
        if (cancelled) return;
        cancelled = true;
        try { animation.cancel(); } catch { /* Decorative backends cannot block game cleanup. */ } finally { forget(); }
      }
    };
    active.set(element, handle);
    Promise.resolve(animation.finished).then(forget, forget);
    return handle;
  }
  return { animate, cancelAll };
}
