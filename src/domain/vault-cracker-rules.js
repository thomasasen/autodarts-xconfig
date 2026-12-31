export const VAULT_CRACKER_MIN_PLAYERS = 1;
export const VAULT_CRACKER_MAX_PLAYERS = 8;
export const VAULT_CRACKER_DARTS_PER_VISIT = 3;
export const VAULT_CRACKER_CODE_COUNT = 5;
export const VAULT_CRACKER_CLOCK_MS = 300_000;
// Scored virtual time is identical for every bot; only visual playback speed varies.
export const VAULT_CRACKER_BOT_DART_MS = 8_000;
export const VAULT_CRACKER_BOT_TAKEOUT_MS = 6_000;
export const VAULT_CRACKER_DIFFICULTIES = Object.freeze({
  easy: Object.freeze([21, 65]), medium: Object.freeze([51, 100]), hard: Object.freeze([75, 151]),
});

const SCORE_VALUES = Object.freeze([...new Set([
  ...Array.from({ length: 20 }, (_, i) => i + 1),
  ...Array.from({ length: 20 }, (_, i) => (i + 1) * 2),
  ...Array.from({ length: 20 }, (_, i) => (i + 1) * 3), 25, 50,
])].sort((a, b) => a - b));
const reachable = [new Set([0])];
for (let darts = 1; darts <= VAULT_CRACKER_DARTS_PER_VISIT; darts += 1) {
  reachable.push(new Set([...reachable[darts - 1], ...SCORE_VALUES.flatMap((score) =>
    [...reachable[darts - 1]].map((total) => total + score))]));
}

// Includes any legal sum of up to N darts, independent of X01 checkout rules.
export function isReachableVaultCrackerTotal(total, darts = VAULT_CRACKER_DARTS_PER_VISIT) {
  return Number.isInteger(total) && Number.isInteger(darts) && darts >= 0 && darts <= VAULT_CRACKER_DARTS_PER_VISIT &&
    reachable[darts].has(total);
}

export function isVaultCrackerDartScore(score) {
  return Number.isInteger(score) && (score === 0 || SCORE_VALUES.includes(score));
}

export function generateVaultCrackerCodes(difficulty, random = Math.random) {
  const range = Object.hasOwn(VAULT_CRACKER_DIFFICULTIES, difficulty) ? VAULT_CRACKER_DIFFICULTIES[difficulty] : null;
  if (!range) throw new RangeError("Invalid Vault Cracker difficulty");
  const pool = Array.from({ length: range[1] - range[0] + 1 }, (_, i) => range[0] + i)
    .filter((code) => isReachableVaultCrackerTotal(code));
  return Array.from({ length: VAULT_CRACKER_CODE_COUNT }, () => {
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value > 1) throw new RangeError("Invalid random value");
    return pool.splice(Math.min(pool.length - 1, Math.floor(value * pool.length)), 1)[0];
  });
}

function normalizePlayers(players) {
  if (!Array.isArray(players) || players.length < VAULT_CRACKER_MIN_PLAYERS || players.length > VAULT_CRACKER_MAX_PLAYERS) {
    throw new RangeError("Vault Cracker requires 1–8 players");
  }
  const ids = new Set();
  return players.map((player, index) => {
    if (!player || typeof player !== "object" || Array.isArray(player)) throw new RangeError("Invalid participant");
    const { id = `p${index + 1}`, name = `Player ${index + 1}`, kind = "human", ...rest } = player;
    if (typeof id !== "string" || !id.trim() || ids.has(id) || typeof name !== "string" || !name.trim() ||
      !["human", "bot"].includes(kind)) throw new RangeError("Invalid participant");
    ids.add(id);
    // Only copy participant fields needed by the local game and bot scheduler.
    return { id, name, kind, ...(rest.botLevel !== undefined ? { botLevel: rest.botLevel } : {}),
      ...(rest.speed !== undefined ? { speed: rest.speed } : {}), ...(rest.source !== undefined ? { source: rest.source } : {}) };
  });
}

function newVault(clockMs) {
  return { codeIndex: 0, remainingMs: clockMs, elapsedMs: 0, status: "active" };
}

function newVisit(id) {
  return { id, darts: [], total: 0, busted: false, ended: false };
}

export function createVaultCrackerState({ players, mode = "collab", difficulty = "easy", codes, clockMs = VAULT_CRACKER_CLOCK_MS },
  { random = Math.random } = {}) {
  if (!["collab", "battle"].includes(mode)) throw new RangeError("Invalid Vault Cracker mode");
  const range = Object.hasOwn(VAULT_CRACKER_DIFFICULTIES, difficulty) ? VAULT_CRACKER_DIFFICULTIES[difficulty] : null;
  if (!range || !Number.isSafeInteger(clockMs) || clockMs <= 0) throw new RangeError("Invalid Vault Cracker settings");
  const sequence = codes ?? generateVaultCrackerCodes(difficulty, random);
  if (!Array.isArray(sequence) || sequence.length !== VAULT_CRACKER_CODE_COUNT || new Set(sequence).size !== sequence.length ||
    sequence.some((code) => code < range[0] || code > range[1] || !isReachableVaultCrackerTotal(code))) {
    throw new RangeError("Invalid Vault Cracker codes");
  }
  const roster = normalizePlayers(players);
  const keys = mode === "collab" ? ["shared"] : roster.map((player) => player.id);
  return { mode, difficulty, codes: [...sequence], clockMs, players: roster, status: "ready", activePlayerIndex: 0,
    activePlayerId: roster[0].id, vaults: Object.fromEntries(keys.map((id) => [id, newVault(clockMs)])),
    visit: newVisit(1), lastNow: null, result: null, pendingResult: null, eventSequence: 0 };
}

export function getActiveVault(state) {
  return state.vaults[state.mode === "collab" ? "shared" : state.activePlayerId];
}

function copy(state) {
  return { ...state, vaults: Object.fromEntries(Object.entries(state.vaults).map(([id, vault]) => [id, { ...vault }])),
    visit: { ...state.visit, darts: [...state.visit.darts] } };
}

function noOp(state) { return { state, events: [] }; }
function emit(state, events, type, data = {}) {
  state.eventSequence += 1;
  events.push({ type, sequence: state.eventSequence, ...data });
}

function monotonic(state, now) {
  if (!Number.isFinite(now) || now < 0) throw new RangeError("Vault Cracker requires a finite monotonic clock");
  return Math.max(state.lastNow ?? now, now);
}

function finish(state, events, winnerIds, reason) {
  state.status = "finished";
  state.pendingResult = null;
  state.visit.ended = true;
  state.result = { winnerIds, reason, tie: winnerIds.length > 1 && state.mode === "battle" };
  emit(state, events, "gameFinished", { result: state.result });
}

// A clinch is a proof about all remaining contenders, not a prediction.
// An incomplete contestant may still open all five codes; an active
// contestant's elapsed time can only increase under the monotonic clock.
function guaranteedBattleWinner(state) {
  if (state.mode !== "battle" || state.players.length < 2) return null;
  const active = state.players.filter((p) => state.vaults[p.id].status === "active");
  if (!active.length) return null;
  const cracked = state.players.filter((p) => state.vaults[p.id].status === "cracked");
  if (cracked.length) {
    const shortest = Math.min(...cracked.map((p) => state.vaults[p.id].elapsedMs));
    const leaders = cracked.filter((p) => state.vaults[p.id].elapsedMs === shortest);
    // Equality is intentionally NOT sufficient: a same-time crack can tie.
    if (leaders.length === 1 && active.every((p) => state.vaults[p.id].elapsedMs > shortest)) {
      return { winnerIds: [leaders[0].id], reason: "clinchedFastestCrack", tie: false };
    }
    return null;
  }
  if (active.length !== 1) return null;
  const leader = active[0];
  const count = state.vaults[leader.id].codeIndex;
  if (state.players.every((p) => p.id === leader.id || state.vaults[p.id].codeIndex < count)) {
    return { winnerIds: [leader.id], reason: "clinchedMostCodes", tie: false };
  }
  return null;
}

function clinch(state, events, result) {
  state.pendingResult = result;
  endScoring(state, events, "clinched");
  emit(state, events, "winnerClinched", { result });
}
function finishIfResolved(state, events) {
  if (state.pendingResult) return;
  const vaults = Object.values(state.vaults);
  if (state.mode === "collab") {
    if (vaults[0].status === "cracked") finish(state, events, state.players.map((p) => p.id), "cracked");
    if (vaults[0].status === "timed-out") finish(state, events, [], "timeout");
    return;
  }
  // Stop early only when every remaining contender is mathematically eliminated.
  if (vaults.some((vault) => vault.status === "active")) {
    const guaranteed = guaranteedBattleWinner(state);
    if (guaranteed) clinch(state, events, guaranteed);
    return;
  }
  // In a solo Battle there is no opponent to outrank; beat the clock or lose.
  if (state.players.length === 1 && vaults[0].status === "timed-out") {
    finish(state, events, [], "timeout"); return;
  }
  const cracked = state.players.filter((p) => state.vaults[p.id].status === "cracked");
  if (cracked.length) {
    const shortest = Math.min(...cracked.map((p) => state.vaults[p.id].elapsedMs));
    finish(state, events, cracked.filter((p) => state.vaults[p.id].elapsedMs === shortest).map((p) => p.id), "fastestCrack");
  } else {
    const most = Math.max(...vaults.map((vault) => vault.codeIndex));
    finish(state, events, state.players.filter((p) => state.vaults[p.id].codeIndex === most).map((p) => p.id), "mostCodes");
  }
}

function endScoring(state, events, reason) {
  if (state.visit.ended) return;
  state.visit.ended = true;
  emit(state, events, "visitEnded", { visitId: state.visit.id, playerId: state.activePlayerId, reason });
}

// Human time uses the caller's monotonic clock; accepted bot actions use
// explicit fixed virtual costs instead of their playback or callback delays.
// A paused or already decided vault never consumes additional time.
function isBotTurn(state) { return state.players[state.activePlayerIndex]?.kind === "bot"; }
function settle(state, events, now, botCost = 0) {
  const currentNow = monotonic(state, now);
  const delta = currentNow - (state.lastNow ?? currentNow);
  state.lastNow = currentNow;
  const vault = getActiveVault(state);
  if (state.status !== "playing" || state.pendingResult || vault.status !== "active") return;
  const consumed = Math.min(vault.remainingMs, isBotTurn(state) ? botCost : delta);
  vault.remainingMs -= consumed;
  vault.elapsedMs += consumed;
  if (vault.remainingMs === 0) {
    vault.status = "timed-out";
    endScoring(state, events, "timeout");
    emit(state, events, "vaultTimedOut", { playerId: state.activePlayerId, codeIndex: vault.codeIndex });
  }
  finishIfResolved(state, events);
}

export function beginVaultCracker(state, now) {
  if (state.status !== "ready") return noOp(state);
  const next = copy(state);
  next.lastNow = monotonic(next, now);
  next.status = "playing";
  const events = [];
  emit(next, events, "gameStarted", { playerId: next.activePlayerId, visitId: next.visit.id });
  return { state: next, events };
}

export function tickVaultCracker(state, now) {
  if (state.status !== "playing" || state.pendingResult || isBotTurn(state)) return noOp(state);
  if (monotonic(state, now) === state.lastNow) return noOp(state);
  const next = copy(state);
  const events = [];
  settle(next, events, now);
  return { state: next, events };
}

export function submitVaultCrackerDart(state, dart, now) {
  if (state.status !== "playing") return noOp(state);
  const { score, playerId, visitId, dartIndex, source } = dart ?? {};
  if ((isBotTurn(state) && (state.visit.ended || state.visit.botTakeoutCharged)) ||
    (source !== undefined && source !== state.players[state.activePlayerIndex]?.kind) ||
    !isVaultCrackerDartScore(score) || (playerId !== undefined && playerId !== state.activePlayerId) ||
    (visitId !== undefined && visitId !== state.visit.id) ||
    (dartIndex !== undefined && dartIndex !== state.visit.darts.length) || state.visit.darts.length >= VAULT_CRACKER_DARTS_PER_VISIT) {
    return noOp(state);
  }
  const next = copy(state);
  const events = [];
  const bot=isBotTurn(next);
  settle(next, events, now, bot && !next.visit.ended ? VAULT_CRACKER_BOT_DART_MS : 0);
  if (next.status !== "playing" || (bot && (next.visit.ended || next.pendingResult))) return { state: next, events };
  const visit = next.visit;
  const vault = getActiveVault(next);
  const scored = !visit.ended && vault.status === "active";
  const index = visit.darts.length;
  visit.darts.push({ score, scored });
  emit(next, events, scored ? "dartScored" : "dartTracked", { score, scored, dartIndex: index, visitId: visit.id, playerId: next.activePlayerId });
  if (!scored) return { state: next, events };
  visit.total += score;
  const target = next.codes[vault.codeIndex];
  if (visit.total > target) {
    visit.busted = true;
    endScoring(next, events, "bust");
  } else if (visit.total === target) {
    vault.codeIndex += 1;
    visit.total = 0;
    emit(next, events, "codeOpened", { code: target, codeIndex: vault.codeIndex, playerId: next.activePlayerId, visitId: visit.id });
    if (vault.codeIndex === VAULT_CRACKER_CODE_COUNT) {
      vault.status = "cracked";
      vault.crackedBy = next.activePlayerId;
      endScoring(next, events, "cracked");
      emit(next, events, "vaultCracked", { playerId: next.activePlayerId, elapsedMs: vault.elapsedMs });
    }
    finishIfResolved(next, events);
  }
  if (visit.darts.length === VAULT_CRACKER_DARTS_PER_VISIT) endScoring(next, events, "threeDarts");
  return { state: next, events };
}

// Physical bot handoff needs to know whether the scored takeout time makes
// an outcome irreversible before it permits the next verified board owner.
// This preparatory transition is idempotent and never changes the visit owner.
export function prepareVaultCrackerBotTakeout(state, now, visitId = state.visit.id) {
  if (state.status !== "playing" || !isBotTurn(state) || visitId !== state.visit.id ||
      state.visit.botTakeoutCharged || (!state.visit.ended && !state.visit.darts.length)) return noOp(state);
  const next=copy(state), events=[];
  next.visit.botTakeoutCharged=true;
  endScoring(next, events, "takeout");
  settle(next,events,now,VAULT_CRACKER_BOT_TAKEOUT_MS);
  return {state:next,events};
}

export function confirmVaultCrackerTakeout(state, now, visitId = state.visit.id) {
  if (state.status !== "playing" || visitId !== state.visit.id || (!state.visit.ended && !state.visit.darts.length)) return noOp(state);
  const prepared=prepareVaultCrackerBotTakeout(state,now,visitId);
  const next=copy(prepared.state), events=[...prepared.events];
  settle(next, events, now);
  if (next.status !== "playing") return { state: next, events };
  if (next.pendingResult) {
    finish(next, events, next.pendingResult.winnerIds, next.pendingResult.reason);
    return { state: next, events };
  }
  endScoring(next, events, "takeout");
  const count = next.players.length;
  for (let offset = 1; offset <= count; offset++) {
    const index = (next.activePlayerIndex + offset) % count;
    const playerId = next.players[index].id;
    if (next.mode === "battle" && next.vaults[playerId].status !== "active") continue;
    next.activePlayerIndex = index;
    next.activePlayerId = playerId;
    next.visit = newVisit(next.visit.id + 1);
    emit(next, events, "turnChanged", { playerId, visitId: next.visit.id });
    break;
  }
  return { state: next, events };
}

export function pauseVaultCracker(state, now) {
  if (state.status !== "playing") return noOp(state);
  const next = copy(state);
  const events = [];
  settle(next, events, now);
  if (next.status === "playing") {
    next.status = "paused";
    emit(next, events, "gamePaused");
  }
  return { state: next, events };
}

export function resumeVaultCracker(state, now) {
  if (state.status !== "paused") return noOp(state);
  const next = copy(state);
  next.lastNow = monotonic(next, now);
  next.status = "playing";
  const events = [];
  emit(next, events, "gameResumed");
  return { state: next, events };
}

export function resetVaultCracker(state, { random = Math.random, codes } = {}) {
  const next = createVaultCrackerState({ players: state.players, mode: state.mode, difficulty: state.difficulty,
    clockMs: state.clockMs, codes }, { random });
  // Never reuse a previous visit identity even across restarts.
  next.visit.id = state.visit.id + 1;
  next.eventSequence = state.eventSequence;
  const events = [];
  emit(next, events, "gameReset");
  return { state: next, events };
}

export function quitVaultCracker(state, now) {
  if (["finished", "quit"].includes(state.status)) return noOp(state);
  const next = copy(state);
  const events = [];
  if (next.status === "playing") settle(next, events, now);
  if (next.status !== "finished") {
    next.status = "quit";
    next.visit.ended = true;
    emit(next, events, "gameQuit");
  }
  return { state: next, events };
}
