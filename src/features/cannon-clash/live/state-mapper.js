// Defensive mapper from a raw Autodarts match-state payload to the
// domain-shaped state the overlay/HUD already render.
//
// The Cannon Clash state shape has NOT been captured from a real match
// yet, so this mapper is deliberately conservative: it only produces a
// state when the payload carries a recognisable Cannon Clash signature
// AND satisfies the domain contract (2-8 players, teams partitioning
// the players exactly once, attainable dart scores). Anything else
// returns null and the caller keeps the offline demo.

import { isAttainableDartScore } from "../../../domain/cannon-clash-rules.js";

export const CANNON_CLASH_VARIANT_NAMES = ["cannon clash", "cannonclash", "cannon-clash"];

const DEFAULT_XP_PER_PLAYER = 180;
const DEFAULT_DARTS_PER_VISIT = 3;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function variantValue(raw) {
  const candidates = [raw?.variant, raw?.gameVariant, raw?.variantName, raw?.settings?.variant, raw?.match?.variant];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }
  return "";
}

function isCannonClashVariant(raw) {
  return CANNON_CLASH_VARIANT_NAMES.includes(variantValue(raw).toLowerCase());
}

function playerIdOf(player, fallbackIndex) {
  if (typeof player === "string") {
    return player;
  }
  if (!isRecord(player)) {
    return `player-${fallbackIndex + 1}`;
  }
  return String(player.id ?? player.userId ?? player.playerId ?? `player-${fallbackIndex + 1}`);
}

function playerNameOf(player, fallbackIndex) {
  if (typeof player === "string") {
    return player;
  }
  if (!isRecord(player)) {
    return `Spieler ${fallbackIndex + 1}`;
  }
  return String(player.name ?? player.displayName ?? player.userName ?? `Spieler ${fallbackIndex + 1}`).trim();
}

function normalizePlayers(raw) {
  const list = raw?.players ?? raw?.match?.players;
  if (!Array.isArray(list) || list.length < MIN_PLAYERS || list.length > MAX_PLAYERS) {
    return null;
  }
  const players = list.map((player, index) => ({
    id: playerIdOf(player, index),
    name: playerNameOf(player, index),
  }));
  const ids = new Set(players.map((player) => player.id));
  if (ids.size !== players.length || players.some((player) => !player.id || !player.name)) {
    return null;
  }
  return players;
}

function teamIdsOf(side) {
  if (Array.isArray(side)) {
    return side.map((entry) => (typeof entry === "string" ? entry : playerIdOf(entry, 0))).filter(Boolean);
  }
  if (isRecord(side)) {
    const ids = side.playerIds ?? side.players;
    if (Array.isArray(ids)) {
      return ids.map((entry) => (typeof entry === "string" ? entry : playerIdOf(entry, 0))).filter(Boolean);
    }
    if (typeof side.playerId === "string") {
      return [side.playerId];
    }
  }
  return null;
}

// Returns { blue, red } only when both sides are present and the union
// partitions the player set exactly once (disjoint, no duplicates, full
// coverage). Otherwise null.
function resolveTeams(teamsRaw, players) {
  if (!isRecord(teamsRaw) || !teamsRaw.blue || !teamsRaw.red) {
    return null;
  }
  const blue = teamIdsOf(teamsRaw.blue);
  const red = teamIdsOf(teamsRaw.red);
  if (!blue || !red || !blue.length || !red.length) {
    return null;
  }
  const all = [...blue, ...red];
  const playerIds = new Set(players.map((player) => player.id));
  if (new Set(all).size !== all.length || all.length !== playerIds.size || !all.every((id) => playerIds.has(id))) {
    return null;
  }
  return { blue, red };
}

// XP must be a real, finite, non-negative number when present; a missing
// field falls back to full HP. Anything else invalidates the frame.
function teamXpOf(side, fallback) {
  if (!isRecord(side) || side.xp === undefined && side.score === undefined && side.health === undefined && side.remainingXp === undefined) {
    return fallback;
  }
  const xp = side.xp ?? side.score ?? side.health ?? side.remainingXp;
  if (typeof xp !== "number" || !Number.isFinite(xp) || xp < 0) {
    return null;
  }
  return xp;
}

function dartEntriesOf(visit) {
  if (Array.isArray(visit.darts)) {
    return visit.darts;
  }
  if (Array.isArray(visit.throws)) {
    return visit.throws;
  }
  return [];
}

// Returns undefined when no visit is present (between visits), null when
// a visit is present but invalid (the whole frame must be rejected).
function currentVisitOf(raw, teams, dartsPerVisit, visitSequence) {
  const visit = raw?.currentVisit ?? raw?.visit ?? raw?.currentTurn ?? null;
  if (!isRecord(visit)) {
    return undefined;
  }
  const dartsRaw = dartEntriesOf(visit);
  const darts = dartsRaw
    .map((dart) => (typeof dart === "number" ? dart : Number(dart?.score ?? dart?.value ?? Number.NaN)));
  if (darts.length > dartsPerVisit || !darts.every((score) => isAttainableDartScore(score))) {
    return null;
  }
  const playerId = visit.playerId ?? visit.player?.id ?? visit.player?.userId ?? raw?.currentPlayerId ?? raw?.currentPlayer?.id ?? null;
  if (!playerId || (!teams.blue.includes(playerId) && !teams.red.includes(playerId))) {
    return null;
  }
  const team = teams.blue.includes(playerId) ? "blue" : "red";
  return {
    visitId: typeof visit.visitId === "string" ? visit.visitId : `live-visit-${visitSequence}`,
    team,
    playerId,
    darts,
    visitTotal: darts.reduce((sum, value) => sum + value, 0),
    endedReason: null,
  };
}

function opponent(team) {
  return team === "blue" ? "red" : "blue";
}

function winnerIdOf(raw) {
  if (typeof raw.winner === "string") {
    return raw.winner;
  }
  return isRecord(raw.winner) ? raw.winner.id ?? raw.winner.playerId : null;
}

function teamOfPlayer(playerId, teamIds) {
  if (playerId && teamIds.blue.includes(playerId)) {
    return "blue";
  }
  if (playerId && teamIds.red.includes(playerId)) {
    return "red";
  }
  return null;
}

function matchPhaseOf(finished, currentVisit) {
  if (finished) { return "finished"; }
  return currentVisit ? "visit" : "awaitingVisit";
}

export function mapMatchStateToDomainState(raw, { visitSequence = 0 } = {}) {
  if (!isRecord(raw) || !isCannonClashVariant(raw)) {
    return null;
  }
  const players = normalizePlayers(raw);
  if (!players) {
    return null;
  }
  let teamIds = resolveTeams(raw.teams, players);
  if (!teamIds && !isRecord(raw.teams) && players.length === 2) {
    // No team structure at all: assume one castle per player.
    teamIds = { blue: [players[0].id], red: [players[1].id] };
  }
  if (!teamIds) {
    return null;
  }
  const xpPerPlayer = Number.isInteger(raw.xpPerPlayer) && raw.xpPerPlayer >= 1
    ? raw.xpPerPlayer
    : DEFAULT_XP_PER_PLAYER;
  const maxXp = Number.isInteger(raw.maxXp) && raw.maxXp > 0
    ? raw.maxXp
    : players.length * xpPerPlayer;
  const blueXp = teamXpOf(isRecord(raw.teams) ? raw.teams.blue : undefined, maxXp);
  const redXp = teamXpOf(isRecord(raw.teams) ? raw.teams.red : undefined, maxXp);
  if (blueXp === null || redXp === null) {
    return null;
  }
  const dartsPerVisit = Number.isInteger(raw.dartsPerVisit) && raw.dartsPerVisit > 0 ? raw.dartsPerVisit : DEFAULT_DARTS_PER_VISIT;
  const finished = Boolean(raw.finished) || raw.phase === "finished" || Boolean(raw.winner);
  const visitResult = currentVisitOf(raw, teamIds, dartsPerVisit, visitSequence);
  if (visitResult === null && !finished) {
    return null;
  }
  const winnerId = winnerIdOf(raw);
  const winnerTeam = teamOfPlayer(winnerId, teamIds);
  // Do not infer the final shot; only keep an explicit winning visit provided
  // by the server, with the opponent's castle confirmed destroyed.
  const finalVisitConfirmed = finished && visitResult?.team === winnerTeam &&
    (winnerTeam === "blue" ? redXp === 0 : winnerTeam === "red" && blueXp === 0);
  const currentVisit = (!finished || finalVisitConfirmed) ? (visitResult ?? null) : null;

  const currentPlayerId = currentVisit?.playerId
    ?? raw.currentPlayerId
    ?? (isRecord(raw.currentPlayer) ? raw.currentPlayer.id ?? raw.currentPlayer.userId : null)
    ?? null;
  const currentTeam = teamOfPlayer(currentPlayerId, teamIds);

  const nextPlayerIndexFor = (ids, team) => {
    if (!currentTeam || team !== currentTeam || !currentPlayerId) {
      return 0;
    }
    const index = ids.indexOf(currentPlayerId);
    return index >= 0 ? index : 0;
  };

  return {
    gameId: typeof raw.matchId === "string" ? raw.matchId : "live-match",
    generation: 1,
    phase: matchPhaseOf(finished, currentVisit),
    playerCount: players.length,
    dartsPerVisit,
    xpPerPlayer,
    players: players.map((player) => ({
      ...player,
      team: teamIds.blue.includes(player.id) ? "blue" : "red",
    })),
    teams: {
      blue: { playerIds: teamIds.blue.slice(), xp: blueXp, maxXp, nextPlayerIndex: nextPlayerIndexFor(teamIds.blue, "blue") },
      red: { playerIds: teamIds.red.slice(), xp: redXp, maxXp, nextPlayerIndex: nextPlayerIndexFor(teamIds.red, "red") },
    },
    // Domain semantics: activeTeam is the side to play NEXT, so during a
    // visit it is the opponent; between visits it is the current side.
    activeTeam: currentVisit ? opponent(currentVisit.team) : (currentTeam ?? "blue"),
    visitSequence,
    dartSequence: 0,
    eventSequence: 0,
    currentVisit,
    winner: finished ? (winnerTeam ?? null) : null,
  };
}

export function liveAnnouncementForPlayerChange(previous, next) {
  if (!previous || !next || next.phase === "finished") {
    return null;
  }
  const previousPlayerId = previous.currentVisit?.playerId;
  const nextPlayerId = next.currentVisit?.playerId;
  if (!previousPlayerId && nextPlayerId) {
    const player = next.players?.find((entry) => entry.id === nextPlayerId);
    return `Nächster Spieler: ${player?.name ?? "Spieler"}`;
  }
  if (previousPlayerId && nextPlayerId && previousPlayerId !== nextPlayerId) {
    const player = next.players?.find((entry) => entry.id === nextPlayerId);
    return `Nächster Spieler: ${player?.name ?? "Spieler"}`;
  }
  return null;
}
