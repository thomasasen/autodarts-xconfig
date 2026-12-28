import { SEGMENT_ORDER, RING_RATIOS, polar } from "../dartboard-geometry.js";

// Calibrated against the shared board geometry for a T20 target, not a
// claim about Autodarts' proprietary bot distribution.
const SIGMAS = [0.5385, 0.30575, 0.15742, 0.10083, 0.07893, 0.06575, 0.0561, 0.04831, 0.04199, 0.03643, 0.03146];
export const BOT_PROFILES = Object.freeze(SIGMAS.map((sigma, index) =>
  Object.freeze({ level: index + 1, targetPpr: (index + 2) * 10, label: `${(index + 2) * 10}+`, sigma })));
export const BOT_SPEEDS = Object.freeze(["fast", "realistic"]);

function unit(random) {
  return Math.max(Number.EPSILON, Math.min(1 - Number.EPSILON, Number(random()) || Number.EPSILON));
}

function targetPoint(target) {
  if (target === "D25") return { x: 0, y: 0 };
  if (target === "S25") return { x: 0, y: -0.053334 };
  const match = /^([SDT])([1-9]|1\d|20)$/.exec(target);
  if (!match) throw new RangeError("Invalid bot target");
  const ring = RING_RATIOS;
  const singleOrDoubleRadius = match[1] === "D" ? (ring.doubleInner + ring.doubleOuter) / 2
    : (ring.tripleOuter + ring.doubleInner) / 2;
  const radius = match[1] === "T" ? (ring.tripleInner + ring.tripleOuter) / 2 : singleOrDoubleRadius;
  return polar(radius, SEGMENT_ORDER.indexOf(Number(match[2])) * 18);
}

export function classifyBotPoint(x, y) {
  const ring = RING_RATIOS;
  const radius = Math.hypot(x, y);
  if (radius > ring.doubleOuter) return { segment: "MISS", score: 0 };
  if (radius < ring.outerBullInner) return { segment: "D25", score: 50 };
  if (radius < ring.outerBullOuter) return { segment: "S25", score: 25 };
  const angle = (Math.atan2(x, -y) * 180 / Math.PI + 369) % 360;
  const number = SEGMENT_ORDER[Math.floor(angle / 18)];
  const singleOrTriple = radius >= ring.tripleInner && radius <= ring.tripleOuter ? 3 : 1;
  const multiplier = radius >= ring.doubleInner ? 2 : singleOrTriple;
  return { segment: `${["", "S", "D", "T"][multiplier]}${number}`, score: multiplier * number };
}

export function sampleBotDart({ level, target = "T20", random = Math.random }) {
  const profile = BOT_PROFILES[level - 1];
  if (!profile || !Number.isInteger(level)) throw new RangeError("Invalid bot level");
  const point = targetPoint(target);
  const radius = Math.sqrt(-2 * Math.log(unit(random))) * profile.sigma;
  const angle = unit(random) * 2 * Math.PI;
  const x = point.x + radius * Math.cos(angle);
  const y = point.y + radius * Math.sin(angle);
  return { target, ...classifyBotPoint(x, y) };
}

export function botDelay(speed, betweenVisits = false, random = Math.random) {
  const fast = speed === "fast";
  const realistic = betweenVisits ? [1000, 2000] : [1000, 2500];
  const [min, max] = fast ? [250, 500] : realistic;
  return Math.round(min + unit(random) * (max - min));
}

// Scheduler owns no game state. Game reducer is authoritative, visit identity
// and generation prevent callbacks from a previous game or visit.
export function createBotTurnCoordinator({ getTurn, onDart, onEnd, isAnimating = () => false,
  schedule = setTimeout, unschedule = clearTimeout, random = Math.random }) {
  let timer = null;
  let generation = 0;
  let activeKey = null;
  const stop = () => {
    generation += 1;
    activeKey = null;
    if (timer !== null) unschedule(timer);
    timer = null;
  };
  function sync() {
    const turn = getTurn();
    if (turn?.kind !== "bot") { stop(); return; }
    if (activeKey === turn.key) return;
    stop();
    activeKey = turn.key;
    const epoch = generation;
    function enqueue(delay) {
      let consumed = false;
      timer = schedule(() => {
        if (consumed || epoch !== generation) return;
        consumed = true;
        timer = null;
        tick();
      }, delay);
    }
    function tick() {
      const next = getTurn();
      if (epoch !== generation || next?.kind !== "bot" || next.key !== turn.key) return;
      if (isAnimating()) { enqueue(50); return; }
      if (next.ended) {
        stop();
        onEnd(next);
        return;
      }
      const result = sampleBotDart({ level: next.level, target: next.target ?? "T20", random });
      onDart({ ...result, source: "bot", playerId: next.playerId, visitId: next.visitId, dartIndex: next.dartIndex });
      if (epoch !== generation) return;
      const after = getTurn();
      if (after?.key !== turn.key) { sync(); return; }
      enqueue(botDelay(after.speed, after.ended, random));
    }
    enqueue(botDelay(turn.speed, false, random));
  }
  return { sync, stop };
}
