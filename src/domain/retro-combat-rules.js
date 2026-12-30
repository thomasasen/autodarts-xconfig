import { SEGMENT_ORDER } from "../shared/dartboard-geometry.js";

export const RETRO_COMBAT_FIGHTERS = Object.freeze(["tidal", "quake", "volt", "tempest", "monolith", "inferno", "thorn", "wraith"]);
export const RETRO_COMBAT_FIGHTER_PRESENTATION = Object.freeze({ tidal: "him", quake: "him", volt: "him", tempest: "her", monolith: "him", inferno: "him", thorn: "her", wraith: "her" });
export const RETRO_COMBAT_STAGES = Object.freeze(["foundry", "temple"]);
export const RETRO_COMBAT_DIFFICULTIES = Object.freeze({ easy: 3, medium: 2, hard: 1 });
export const RETRO_COMBAT_BEST_OF = Object.freeze([1, 3, 5, 7, 9]);
export const RETRO_COMBAT_BALANCE = Object.freeze({
  attack: Object.freeze([7, 12, 20]),
  recovery: Object.freeze([4, 7, 11]),
  ringTier: Object.freeze({ S: 1, D: 2, T: 3 }),
  chip: Object.freeze({ S: 1, D: 2, T: 3 }),
  perfectComboDamage: 10,
  outerBullHeal: 4,
  bullseye: Object.freeze({ damage: 8, heal: 4 }),
});
export const RETRO_COMBAT_DARTS = 3;

function randomStep(seed) {
  const next = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(next ^ (next >>> 15), 1 | next);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: next, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

function validSeed(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError("Invalid Retro Combat seed");
  return seed;
}

function randomPicker(seed) {
  let current = validSeed(seed);
  return {
    pick(pool) {
      const result = randomStep(current);
      current = result.seed;
      return pool[Math.floor(result.value * pool.length)];
    },
    get seed() { return current; },
  };
}

export function generateRetroCombatTargets(difficulty, seed) {
  if (!Object.hasOwn(RETRO_COMBAT_DIFFICULTIES, difficulty)) throw new RangeError("Invalid difficulty");
  const rng = randomPicker(seed);
  const available = new Set(SEGMENT_ORDER);
  function group() {
    const values = [];
    if (difficulty === "easy") {
      const adjacent = SEGMENT_ORDER.map((number, i) => [number, SEGMENT_ORDER[(i + 1) % SEGMENT_ORDER.length]])
        .filter((pair) => pair.every((number) => available.has(number)));
      values.push(...rng.pick(adjacent));
      values.forEach((number) => available.delete(number));
    }
    while (values.length < RETRO_COMBAT_DIFFICULTIES[difficulty]) {
      const number = rng.pick([...available]);
      values.push(number);
      available.delete(number);
    }
    return values.sort((a, b) => a - b);
  }
  return { attack: group(), recovery: group(), seed: rng.seed };
}

export function normalizeRetroCombatSegment(segment) {
  if (segment === "MISS") return { segment, number: 0, ring: "M" };
  if (segment === "SB") segment = "S25";
  if (segment === "DB") segment = "D25";
  const match = typeof segment === "string" && /^([SDT])([1-9]|1\d|20|25)$/.exec(segment);
  if (!match || (match[2] === "25" && match[1] === "T")) return null;
  return { segment, number: Number(match[2]), ring: match[1] };
}

function normalizePlayers(players) {
  if (!Array.isArray(players) || players.length !== 2) throw new RangeError("Two participants required");
  const roster = players.map((player) => {
    if (!player || typeof player.id !== "string" || !player.id.trim() || typeof player.name !== "string" || !player.name.trim() ||
      !RETRO_COMBAT_FIGHTERS.includes(player.fighter) || !["human", "bot"].includes(player.kind)) throw new RangeError("Invalid participant");
    if (player.kind === "human") return { id: player.id, name: player.name, fighter: player.fighter, kind: player.kind };
    if (!Number.isInteger(player.botLevel) || player.botLevel < 1 || player.botLevel > 11 ||
      !["fast", "realistic"].includes(player.speed ?? "realistic")) throw new RangeError("Invalid bot");
    return { id: player.id, name: player.name, fighter: player.fighter, kind: player.kind, botLevel: player.botLevel, speed: player.speed ?? "realistic" };
  });
  if (roster[0].id === roster[1].id) throw new RangeError("Duplicate participant ID");
  return roster;
}

export function createRetroCombatState({ players, difficulty = "easy", bestOf = 1, seed, generation = 1 }) {
  if (!Object.hasOwn(RETRO_COMBAT_DIFFICULTIES, difficulty) || !RETRO_COMBAT_BEST_OF.includes(bestOf) ||
    !Number.isSafeInteger(generation) || generation < 1) throw new RangeError("Invalid Retro Combat settings");
  const initial = randomStep(validSeed(seed));
  const firstStarter = Math.floor(initial.value * 2);
  return { players: normalizePlayers(players), difficulty, bestOf, seed, rngState: initial.seed, generation, firstStarter,
    status: "waiting-board-empty", round: 0, wins: [0, 0], health: [100, 100], activePlayerIndex: firstStarter,
    stage: null, stagePool: [], visit: null, visitCounter: 0, roundWinner: null, matchWinner: null, finisherPending: false, finisherPlayed: false, seen: [] };
}

function startVisit(state, activePlayerIndex) {
  const { seed, ...targets } = generateRetroCombatTargets(state.difficulty, state.rngState);
  const id = state.visitCounter + 1;
  return { ...state, activePlayerIndex, rngState: seed, status: "active-visit", visitCounter: id, visit: {
    id, targets, darts: [], streak: { kind: null, count: 0 }, before: { health: [...state.health], wins: [...state.wins] },
  } };
}

function startRound(state) {
  const rng = randomPicker(state.rngState);
  const pool = state.stagePool.length ? state.stagePool : [...RETRO_COMBAT_STAGES];
  const stage = rng.pick(pool.filter((entry) => entry !== state.stage));
  return startVisit({ ...state, round: state.round + 1, health: [100, 100], roundWinner: null, matchWinner: null, finisherPending: false, finisherPlayed: false,
    stage, stagePool: pool.filter((entry) => entry !== stage), rngState: rng.seed }, (state.firstStarter + state.round) % 2);
}

function result(state, events = []) { return { state, events }; }
function validEvent(state, event) {
  return event && event.generation === state.generation && typeof event.id === "string" && event.id.length > 0 &&
    !state.seen.includes(event.id);
}
function recorded(state, event) { return { ...state, seen: [...state.seen, event.id] }; }
function playerMatches(state, event) {
  const player = state.players[state.activePlayerIndex];
  return event.visitId === state.visit?.id && event.playerId === player.id && event.source === player.kind;
}

function finishEvent(state, mode, segment = null) {
  const playerIndex = state.activePlayerIndex;
  return { type: "finisher-triggered", mode, segment, playerIndex, fighter: state.players[playerIndex].fighter,
    defeatedFighter: state.players[1 - playerIndex].fighter, round: state.round, visitId: state.visit.id };
}

function finisherAvailable(state) {
  const playerIndex = state.activePlayerIndex;
  const defeatedFighter = state.players[1 - playerIndex].fighter;
  return { type: "finisher-available", playerIndex, fighter: state.players[playerIndex].fighter, defeatedFighter,
    prompt: RETRO_COMBAT_FIGHTER_PRESENTATION[defeatedFighter] === "her" ? "FINISH HER" : "FINISH HIM",
    round: state.round, visitId: state.visit.id };
}

/** Progress concerns accepted scoring darts, never the cosmetic finisher. */
export function getRetroCombatPerfectComboProgress(state) {
  const darts = state.visit?.darts ?? [];
  const targets = state.visit?.targets.attack ?? [];
  const attacks = darts.filter(dart => dart.kind === "attack");
  const hitTargets = new Set(attacks.map(dart => dart.number));
  const missingTargets = targets.filter(number => !hitTargets.has(number));
  const achieved = darts.length === RETRO_COMBAT_DARTS && darts.at(-1)?.perfectCombo === true;
  const possible = state.status === "active-visit" && darts.length < RETRO_COMBAT_DARTS &&
    attacks.length === darts.length && missingTargets.length <= RETRO_COMBAT_DARTS - darts.length;
  return { hits: attacks.length, missingTargets, possible, achieved };
}

function applyDart(state, parsed) {
  const player = state.activePlayerIndex;
  const rival = 1 - player;
  const { targets, streak } = state.visit;
  const matched = targets.attack.includes(parsed.number) ? "attack" : targets.recovery.includes(parsed.number) ? "recovery" : "neutral";
  const bull = parsed.number === 25;
  const ringTier = RETRO_COMBAT_BALANCE.ringTier[parsed.ring] ?? 0;
  const fullRecovery = matched === "recovery" && state.health[player] === 100;
  const count = matched === "neutral" || fullRecovery ? 0 : streak.kind === matched ? streak.count + 1 : 1;
  const level = count === 0 ? 0 : state.difficulty === "hard" ? ringTier : Math.max(ringTier, count);
  const bonus = bull ? (parsed.ring === "D" ? "bullseye" : "outer-bull")
    : level === 3 ? "triple" : level === 2 ? "double" : null;
  const kind = bull ? "bull" : matched === "neutral" && ringTier > 0 ? "chip" : matched;
  const health = [...state.health];
  const wins = [...state.wins];
  const effect = level === 0 ? 0 : RETRO_COMBAT_BALANCE[matched][level - 1];
  const requestedDamage = kind === "attack" ? effect : kind === "chip" ? RETRO_COMBAT_BALANCE.chip[parsed.ring]
    : bonus === "bullseye" ? RETRO_COMBAT_BALANCE.bullseye.damage : 0;
  const requestedHealing = kind === "recovery" ? effect : bonus === "outer-bull" ? RETRO_COMBAT_BALANCE.outerBullHeal
    : bonus === "bullseye" ? RETRO_COMBAT_BALANCE.bullseye.heal : 0;
  const baseDamage = Math.min(health[rival], requestedDamage);
  const combo = getRetroCombatPerfectComboProgress(state);
  const perfectCombo = kind === "attack" && state.visit.darts.length === RETRO_COMBAT_DARTS - 1 &&
    combo.possible && combo.missingTargets.every(number => number === parsed.number);
  const perfectComboDamage = perfectCombo ? Math.min(health[rival] - baseDamage, RETRO_COMBAT_BALANCE.perfectComboDamage) : 0;
  const damage = baseDamage + perfectComboDamage;
  const healing = Math.min(100 - health[player], requestedHealing);
  health[rival] -= damage;
  health[player] += healing;
  const delta = kind === "recovery" || bonus === "outer-bull" ? healing : damage;
  const dart = { ...parsed, kind, level, delta, damage, baseDamage, perfectCombo, perfectComboDamage, healing, bonus, fullRecovery,
    ringTier, streakCount: count, actionCause: level === 0 ? null : ringTier >= count ? "ring" : "combo" };
  const events = [{ type: "dart", ...dart, playerIndex: player }];
  if (bonus) events.push({ type: "big-hit", bonus, kind, level, damage, baseDamage, perfectCombo, perfectComboDamage, healing, playerIndex: player,
    ringTier, streakCount: count, actionCause: dart.actionCause });
  const darts = [...state.visit.darts, dart];
  const ko = health[rival] === 0;
  if (ko) {
    wins[player] += 1;
    events.push({ type: "round-ko", playerIndex: player, round: state.round });
  }
  const matchWon = ko && wins[player] >= Math.floor(state.bestOf / 2) + 1;
  if (matchWon) events.push({ type: "match-won", playerIndex: player });
  const finisherPending = ko && darts.length < RETRO_COMBAT_DARTS;
  const finisherPlayed = ko && !finisherPending;
  const ended = ko || darts.length === RETRO_COMBAT_DARTS;
  if (finisherPending) events.push(finisherAvailable(state));
  if (finisherPlayed) events.push(finishEvent(state, "automatic"));
  if (ended && !finisherPending) events.push({ type: "takeout-required", visitId: state.visit.id });
  return result({ ...state, health, wins, visit: { ...state.visit, darts, streak: { kind: count ? matched : null, count } },
    roundWinner: ko ? player : null, matchWinner: matchWon ? player : null, finisherPending, finisherPlayed,
    status: finisherPending ? "waiting-finisher" : ended ? "waiting-takeout" : "active-visit" }, events);
}

function applyFinisher(state, parsed) {
  const dart = { ...parsed, kind: "finisher", level: 0, delta: 0, damage: 0, baseDamage: 0, perfectCombo: false, perfectComboDamage: 0, healing: 0, bonus: null,
    fullRecovery: false, ringTier: 0, streakCount: 0, actionCause: null };
  return result({ ...state, finisherPending: false, finisherPlayed: true, status: "waiting-takeout",
    visit: { ...state.visit, darts: [...state.visit.darts, dart] } },
  [{ type: "dart", ...dart, playerIndex: state.activePlayerIndex }, finishEvent(state, "dart", parsed.segment),
    { type: "takeout-required", visitId: state.visit.id }]);
}
export function reduceRetroCombat(state, event) {
  if (!validEvent(state, event)) return result(state);
  if (event.type === "begin") {
    if (state.status !== "waiting-board-empty" || event.empty !== true) return result(state);
    const next = startRound(recorded(state, event));
    return result(next, [{ type: "round-start", round: next.round }, { type: "visit-start", visitId: next.visit.id }]);
  }
  if (event.type === "dart") {
    const parsed = normalizeRetroCombatSegment(event.segment);
    if (!parsed || !["active-visit", "waiting-finisher"].includes(state.status) || !playerMatches(state, event) ||
      event.dartIndex !== state.visit.darts.length) return result(state);
    const accepted = recorded(state, event);
    return state.status === "waiting-finisher" ? applyFinisher(accepted, parsed) : applyDart(accepted, parsed);
  }
  if (event.type === "takeout") {
    const earlyTakeout = state.status === "active-visit" && state.visit.darts.length > 0 && event.confirmed === true;
    if ((!earlyTakeout && !["waiting-takeout", "waiting-finisher"].includes(state.status)) || event.empty !== true || !playerMatches(state, event)) return result(state);
    const accepted = recorded({ ...state, finisherPending: false, finisherPlayed: state.finisherPending || state.finisherPlayed }, event);
    const events = state.finisherPending ? [finishEvent(state, "automatic"), { type: "takeout-required", visitId: state.visit.id }] : [];
    events.push({ type: "takeout-confirmed", visitId: state.visit.id, early: earlyTakeout });
    if (state.matchWinner !== null) return result({ ...accepted, status: "series-over" }, events);
    const next = state.roundWinner === null ? startVisit(accepted, 1 - state.activePlayerIndex) : startRound(accepted);
    if (state.roundWinner !== null) events.push({ type: "round-start", round: next.round });
    return result(next, [...events, { type: "visit-start", visitId: next.visit.id }]);
  }
  if (event.type === "correct-last" || event.type === "undo-last") {
    if (!["active-visit", "waiting-finisher", "waiting-takeout"].includes(state.status) || !playerMatches(state, event) ||
      !state.visit.darts.length) return result(state);
    const scoringDarts = state.visit.darts.filter((dart) => dart.kind !== "finisher");
    const cosmeticExists = scoringDarts.length !== state.visit.darts.length;
    // The controller must explicitly attest that physical extras were safely synchronized.
    if (event.dartIndex !== scoringDarts.length - 1 || (cosmeticExists && event.confirmed !== true)) return result(state);
    const parsed = event.type === "correct-last" ? normalizeRetroCombatSegment(event.segment) : null;
    if (event.type === "correct-last" && !parsed) return result(state);
    const accepted = recorded(state, event);
    let next = { ...accepted, ...state.visit.before, status: "active-visit", roundWinner: null, matchWinner: null, finisherPending: false, finisherPlayed: false,
      generation: state.generation + 1, visit: { ...state.visit, darts: [], streak: { kind: null, count: 0 } } };
    const darts = scoringDarts.slice(0, -1);
    darts.forEach((dart) => { next = applyDart(next, normalizeRetroCombatSegment(dart.segment)).state; });
    if (parsed) next = applyDart(next, parsed).state;
    return result(next, [{ type: "visit-rebuilt", visitId: next.visit.id }]);
  }
  if (event.type === "pause" && ["active-visit", "waiting-finisher", "waiting-takeout"].includes(state.status)) {
    return result({ ...recorded(state, event), status: "paused", pausedFrom: state.status, generation: state.generation + 1 }, [{ type: "paused" }]);
  }
  if (event.type === "resume" && state.status === "paused" && event.confirmed === true) {
    return result({ ...recorded(state, event), status: state.pausedFrom, pausedFrom: null, generation: state.generation + 1 }, [{ type: "resumed" }]);
  }
  if (event.type === "quit" && event.confirmed === true && !["quit", "series-over"].includes(state.status)) {
    return result({ ...recorded(state, event), status: "quit", finisherPending: false, generation: state.generation + 1 }, [{ type: "quit" }]);
  }
  if (event.type === "rematch" || event.type === "reset") {
    if (event.confirmed !== true || (event.type === "rematch" && state.status !== "series-over")) return result(state);
    return result(createRetroCombatState({ players: state.players, difficulty: state.difficulty, bestOf: state.bestOf,
      seed: randomStep(state.rngState).seed, generation: state.generation + 1 }), [{ type: "reset" }]);
  }
  return result(state);
}
