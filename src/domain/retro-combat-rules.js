import { SEGMENT_ORDER } from "../shared/dartboard-geometry.js";

export const RETRO_COMBAT_FIGHTERS = Object.freeze(["tidal", "quake", "volt", "tempest", "monolith", "inferno", "thorn", "wraith"]);
export const RETRO_COMBAT_FIGHTER_PRESENTATION = Object.freeze({ tidal: "him", quake: "him", volt: "him", tempest: "her", monolith: "him", inferno: "him", thorn: "her", wraith: "her" });
export const RETRO_COMBAT_STAGES = Object.freeze(["foundry", "temple"]);
export const RETRO_COMBAT_DIFFICULTIES = Object.freeze({ easy: 3, medium: 3, hard: 3 });
export const RETRO_COMBAT_BEST_OF = Object.freeze([1, 3, 5, 7, 9]);
export const RETRO_COMBAT_BALANCE = Object.freeze({
  attack: Object.freeze([7, 12, 20]),
  recovery: Object.freeze([4, 7, 11]),
  ringTier: Object.freeze({ S: 1, D: 2, T: 3 }),
  perfectComboDamage: 10,
  perfectComboHealing: 10,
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
      const pool = difficulty === "hard" ? [...available].filter(number => values.every(n => { const i = SEGMENT_ORDER.indexOf(n); return number !== SEGMENT_ORDER[(i + 1) % 20] && number !== SEGMENT_ORDER[(i + 19) % 20]; })) : [...available];
      const number = rng.pick(pool);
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
    stage: null, stagePool: [], visit: null, visitCounter: 0, roundWinner: null, matchWinner: null, finisherPending: false, finisherPlayed: false, finisherTarget: null, seen: [] };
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
  return startVisit({ ...state, round: state.round + 1, health: [100, 100], roundWinner: null, matchWinner: null, finisherPending: false, finisherPlayed: false, finisherTarget: null,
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
    prompt: RETRO_COMBAT_FIGHTER_PRESENTATION[defeatedFighter] === "her" ? "FINISH HER" : "FINISH HIM", target: state.finisherTarget,
    round: state.round, visitId: state.visit.id };
}

/** Progress concerns distinct accepted scoring darts, never cosmetic finisher attempts. */
export function getRetroCombatComboProgress(state, kind = "attack") {
  const darts = state.visit?.darts ?? [];
  const targets = state.visit?.targets[kind] ?? [];
  const hits = new Set(darts.filter(dart => dart.kind === kind).map(dart => dart.number));
  const missingTargets = targets.filter(number => !hits.has(number));
  const achieved = kind === "attack" ? darts.some(dart => dart.perfectCombo) : darts.some(dart => dart.perfectRecovery);
  const possible = state.status === "active-visit" && darts.length < RETRO_COMBAT_DARTS &&
    hits.size === darts.length && missingTargets.length <= RETRO_COMBAT_DARTS - darts.length;
  return { hits: hits.size, missingTargets, possible, achieved };
}
export function getRetroCombatPerfectComboProgress(state) { return getRetroCombatComboProgress(state, "attack"); }
const BASIC_MOVES = Object.freeze(["highpunch", "jumpkick", "roundhouse", "lowkick"]);
function chooseMove(state) {
  const key = (state.seed ^ Math.imul(state.visit.id, 0x9e3779b9) ^ Math.imul(state.visit.darts.length + 1, 0x85ebca6b)) >>> 0;
  return BASIC_MOVES[Math.floor(randomStep(key).value * BASIC_MOVES.length)];
}
function applyDart(state, parsed) {
  const player = state.activePlayerIndex, rival = 1 - player;
  const { targets, streak } = state.visit;
  const matched = targets.attack.includes(parsed.number) ? "attack" : targets.recovery.includes(parsed.number) ? "recovery" : "neutral";
  const duplicate = matched !== "neutral" && state.visit.darts.some(dart => dart.kind === matched && dart.number === parsed.number);
  const kind = matched === "neutral" ? "blocked" : matched;
  const ringTier = RETRO_COMBAT_BALANCE.ringTier[parsed.ring] ?? 0;
  const fullRecovery = kind === "recovery" && state.health[player] === 100;
  const count = kind === "blocked" ? 0 : streak.kind === kind ? streak.count + 1 : 1;
  const level = count === 0 ? 0 : state.difficulty === "hard" ? ringTier : Math.max(ringTier, count);
  const bonus = level === 3 ? "triple" : level === 2 ? "double" : null;
  const health = [...state.health], wins = [...state.wins];
  const effect = level === 0 ? 0 : RETRO_COMBAT_BALANCE[kind][level - 1];
  const baseDamage = Math.min(health[rival], kind === "attack" ? effect : 0);
  const baseHealing = Math.min(100 - health[player], kind === "recovery" ? effect : 0);
  const combo = getRetroCombatComboProgress(state, kind);
  const qualifies = kind !== "blocked" && state.visit.darts.length === RETRO_COMBAT_DARTS - 1 &&
    combo.possible && combo.missingTargets.length === 1 && combo.missingTargets[0] === parsed.number;
  const perfectCombo = qualifies && kind === "attack", perfectRecovery = qualifies && kind === "recovery";
  const perfectComboDamage = perfectCombo ? Math.min(health[rival] - baseDamage, RETRO_COMBAT_BALANCE.perfectComboDamage) : 0;
  const perfectRecoveryHealing = perfectRecovery ? Math.min(100 - health[player] - baseHealing, RETRO_COMBAT_BALANCE.perfectComboHealing) : 0;
  const damage = baseDamage + perfectComboDamage, healing = baseHealing + perfectRecoveryHealing;
  health[rival] -= damage; health[player] += healing;
  const dart = { ...parsed, kind, duplicate, move: chooseMove(state), level, delta: kind === "recovery" ? healing : damage, damage, baseDamage, perfectCombo, perfectComboDamage,
    healing, baseHealing, perfectRecovery, perfectRecoveryHealing, bonus, fullRecovery, ringTier, streakCount: count, actionCause: level === 0 ? null : ringTier >= count ? "ring" : "combo" };
  const events = [{ type: "dart", ...dart, playerIndex: player }];
  if (bonus) events.push({ type: "big-hit", ...dart, playerIndex: player });
  const darts = [...state.visit.darts, dart], ko = health[rival] === 0;
  if (ko) { wins[player] += 1; events.push({ type: "round-ko", playerIndex: player, round: state.round }); }
  const matchWon = ko && wins[player] >= Math.floor(state.bestOf / 2) + 1;
  if (matchWon) events.push({ type: "match-won", playerIndex: player });
  const finisherPending = ko && darts.length < RETRO_COMBAT_DARTS;
  const finisherTarget = finisherPending ? targets.attack.find(number => !darts.some(d => d.kind === "attack" && d.number === number)) ?? targets.attack[0] : null;
  const ended = ko || darts.length === RETRO_COMBAT_DARTS;
  const next = { ...state, health, wins, visit: { ...state.visit, darts, streak: { kind: count ? kind : null, count } },
    roundWinner: ko ? player : null, matchWinner: matchWon ? player : null, finisherPending, finisherPlayed: false, finisherTarget,
    status: finisherPending ? "waiting-finisher" : ended ? "waiting-takeout" : "active-visit" };
  if (finisherPending) events.push(finisherAvailable(next));
  if (ko && !finisherPending) events.push({type:"finisher-skipped", playerIndex:player});
  if (ended && !finisherPending) events.push({ type: "takeout-required", visitId: state.visit.id });
  return result(next, events);
}
function applyFinisher(state, parsed) {
  const success = parsed.number === state.finisherTarget;
  const dart = { ...parsed, kind: success ? "finisher" : "finisher-miss", move: chooseMove(state), level: 0, delta: 0, damage: 0, baseDamage: 0, perfectCombo: false, perfectComboDamage: 0, healing: 0, bonus: null,
    fullRecovery: false, ringTier: 0, streakCount: 0, actionCause: null };
  const darts = [...state.visit.darts, dart], exhausted = darts.length === RETRO_COMBAT_DARTS, pending = !success && !exhausted;
  const events = [{ type: "dart", ...dart, playerIndex: state.activePlayerIndex }];
  if(success) events.push(finishEvent(state, "dart", parsed.segment));
  else if(exhausted) events.push({type:"finisher-skipped",playerIndex:state.activePlayerIndex});
  if(!pending) events.push({ type: "takeout-required", visitId: state.visit.id });
  return result({ ...state, finisherPending: pending, finisherPlayed: success, finisherTarget: pending ? state.finisherTarget : null, status: pending ? "waiting-finisher" : "waiting-takeout", visit: { ...state.visit, darts } }, events);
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
    const accepted = recorded({ ...state, finisherPending: false, finisherTarget: null }, event);
    const events = state.finisherPending ? [{type:"finisher-skipped",playerIndex:state.activePlayerIndex}, { type: "takeout-required", visitId: state.visit.id }] : [];
    events.push({ type: "takeout-confirmed", visitId: state.visit.id, early: earlyTakeout });
    if (state.matchWinner !== null) return result({ ...accepted, status: "series-over" }, events);
    const next = state.roundWinner === null ? startVisit(accepted, 1 - state.activePlayerIndex) : startRound(accepted);
    if (state.roundWinner !== null) events.push({ type: "round-start", round: next.round });
    return result(next, [...events, { type: "visit-start", visitId: next.visit.id }]);
  }
  if (event.type === "correct-physical-visit") {
    if (event.confirmed !== true || event.source !== "human" || !playerMatches(state, event) ||
      !["active-visit", "waiting-finisher", "waiting-takeout"].includes(state.status) ||
      !Array.isArray(event.segments) || event.segments.length < state.visit.darts.length ||
      event.segments.length < 1 || event.segments.length > RETRO_COMBAT_DARTS) return result(state);
    const parsedDarts = event.segments.map(normalizeRetroCombatSegment);
    if (parsedDarts.some(dart => !dart)) return result(state);
    let next = { ...recorded(state, event), ...state.visit.before, status: "active-visit",
      roundWinner: null, matchWinner: null, finisherPending: false, finisherPlayed: false, finisherTarget: null,
      generation: state.generation + 1, visit: { ...state.visit, darts: [], streak: { kind: null, count: 0 } } };
    // Replay the physical list, not the old scoring list: a changed KO can
    // make a former cosmetic/ignored dart score, or vice versa.
    for (const parsed of parsedDarts) {
      if (next.status === "waiting-takeout") break;
      next = (next.status === "waiting-finisher" ? applyFinisher(next, parsed) : applyDart(next, parsed)).state;
    }
    return result(next, [{ type: "visit-rebuilt", visitId: next.visit.id }]);
  }
  if (event.type === "correct-last" || event.type === "undo-last") {
    if (!["active-visit", "waiting-finisher", "waiting-takeout"].includes(state.status) || !playerMatches(state, event) ||
      !state.visit.darts.length) return result(state);
    const scoringDarts = state.visit.darts.filter((dart) => !dart.kind.startsWith("finisher"));
    const cosmeticExists = scoringDarts.length !== state.visit.darts.length;
    // The controller must explicitly attest that physical extras were safely synchronized.
    if (event.dartIndex !== scoringDarts.length - 1 || (cosmeticExists && event.confirmed !== true)) return result(state);
    const parsed = event.type === "correct-last" ? normalizeRetroCombatSegment(event.segment) : null;
    if (event.type === "correct-last" && !parsed) return result(state);
    const accepted = recorded(state, event);
    let next = { ...accepted, ...state.visit.before, status: "active-visit", roundWinner: null, matchWinner: null, finisherPending: false, finisherPlayed: false, finisherTarget: null,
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
    return result({ ...recorded(state, event), status: "quit", finisherPending: false, finisherTarget: null, generation: state.generation + 1 }, [{ type: "quit" }]);
  }
  if (event.type === "rematch" || event.type === "reset") {
    if (event.confirmed !== true || (event.type === "rematch" && state.status !== "series-over")) return result(state);
    return result(createRetroCombatState({ players: state.players, difficulty: state.difficulty, bestOf: state.bestOf,
      seed: randomStep(state.rngState).seed, generation: state.generation + 1 }), [{ type: "reset" }]);
  }
  return result(state);
}
