// Decorative, event-keyed feedback. Authoritative content is already visible
// before any native animation starts; no completion affects gameplay.
const frames = [
  { opacity: 0, transform: "scaleX(.35)" },
  { opacity: 1, transform: "scaleX(1)", offset: .3 },
  { opacity: 0, transform: "scaleX(1)" }
];

export function createGolfPresentation({ root, motion }) {
  const channels = new Map();
  function cue(channel, key, selector, duration) {
    const previous = channels.get(channel);
    if (previous?.key === key) {
      if (previous.element?.isConnected === false) {
        previous.handle?.cancel();
        channels.set(channel, { key });
      }
      return;
    }
    previous?.handle?.cancel();
    const element = key ? root.querySelector?.(selector) : null;
    const handle = element ? motion.animate(element, frames, { duration, easing: "ease-out", fill: "none" }) : null;
    channels.set(channel, { key, element, handle });
  }
  function reset() {
    motion.cancelAll();
    channels.clear();
  }
  function update({ kind, target, bed, holeIndex, playerIndex, strokes, holed, swinging, displayStatus, final, paused }) {
    if (paused) { reset(); return; }
    const acceptedStrokeSuffix = kind === "actual" ? ":" + strokes : "";
    const targetKey = !final && target && bed !== "miss" && ["actual", "recommendation"].includes(kind)
      ? `${kind}:${target.text}:${bed}:${holeIndex}:${playerIndex}${acceptedStrokeSuffix}` : null;
    const acknowledged = !final && !swinging && holed && /^(HOLE IN ONE!|LOCH GESCHAFFT)(?:$|\s)/.test(displayStatus);
    const holeKey = acknowledged ? `${holeIndex}:${playerIndex}:${strokes}` : null;
    cue("aim", targetKey, ".mg-target-cue", 280);
    cue("hole", holeKey, ".mg-hole-cue", 520);
    cue("result", final ? "final" : null, ".mg-result-cue", 620);
  }
  return { update, reset };
}