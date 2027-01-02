// Presentation-only motion. The reducer remains the source of accepted damage,
// including the separately capped base and perfect-combo bonus strikes.
export function isDecisiveImpact(job, reducedMotion = false) {
  if (reducedMotion || job?.event?.type !== "dart" || job.event.kind !== "attack") return false;
  if (!["melee", "jump", "signature", "perfect"].includes(job.action)) return false;
  const { player, damage, snapshot } = job;
  if ((player !== 0 && player !== 1) || !Number.isFinite(damage) || damage <= 0 ||
      snapshot?.health?.[1 - player] !== 0) return false;
  // Fair may show provisional zero, then recover during a reply. This still
  // marks the accepted depletion; the animation must not imply final round victory.
  return true;
}

export function decisiveContactHoldMs(level) {
  return level >= 3 ? 160 : level === 2 ? 145 : 130;
}

// Shorten the actual impact hold separately; only the moving follow-through is
// stretched. Bound the extension so speed never falls below 3/7 of normal.
export function createDecisiveMotionPlan({
  contactMs, holdMs = 0, sceneLength, movingSpanMs = 520, extraMs = 200
}) {
  const values = [contactMs, holdMs, sceneLength, movingSpanMs, extraMs];
  if (!values.every(Number.isFinite) || values.some(value => value < 0)) return null;
  const at = contactMs + holdMs;
  const span = Math.min(movingSpanMs, sceneLength - at);
  if (span <= 0 || extraMs <= 0) return null;
  const extra = Math.min(extraMs, span * .4);
  return { at, span, extra, length: sceneLength + extra };
}

// Integrate v(t) = 1 - k*sin²(pi*t/duration). At both boundaries v=1,
// with zero acceleration, so ordinary motion joins the ramp continuously.
// The integral maps duration=span+extra back to exactly span scene milliseconds.
export function decisiveSceneElapsed(elapsed, plan) {
  if (!plan || elapsed <= plan.at) return elapsed;
  const duration = plan.span + plan.extra;
  const post = elapsed - plan.at;
  if (post >= duration) return elapsed - plan.extra;
  const k = 2 * plan.extra / duration;
  const phase = 2 * Math.PI * post / duration;
  return plan.at + post - k * (post / 2 - duration * Math.sin(phase) / (4 * Math.PI));
}
