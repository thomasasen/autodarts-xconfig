export const CANNON_CLASH_MIN_PLAYERS = 2;
export const CANNON_CLASH_MAX_PLAYERS = 8;
export const CANNON_CLASH_DARTS_PER_VISIT = 3;
export const CANNON_CLASH_XP_PER_PLAYER = 180;
export const CANNON_CLASH_TEAMS = Object.freeze(["blue", "red"]);

const ATTAINABLE_DART_SCORES = new Set([
  0,
  ...Array.from({ length: 20 }, (_, index) => index + 1),
  25,
  ...Array.from({ length: 20 }, (_, index) => (index + 1) * 2),
  50,
  ...Array.from({ length: 20 }, (_, index) => (index + 1) * 3),
]);

export function isAttainableDartScore(score) {
  return Number.isInteger(score) && ATTAINABLE_DART_SCORES.has(score);
}

function fail(message) {
  throw new RangeError(message);
}

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

export function getOpponentTeam(team) {
  return team === "blue" ? "red" : "blue";
}

export function normalizeCannonClashConfig(config = {}) {
  if (config === null || typeof config !== "object" || Array.isArray(config)) {
    fail("cannon-clash config must be an object");
  }

  const dartsPerVisit = Object.hasOwn(config, "dartsPerVisit")
    ? config.dartsPerVisit
    : CANNON_CLASH_DARTS_PER_VISIT;
  const xpPerPlayer = Object.hasOwn(config, "xpPerPlayer")
    ? config.xpPerPlayer
    : CANNON_CLASH_XP_PER_PLAYER;

  if (!Number.isInteger(dartsPerVisit) || dartsPerVisit < 1 || dartsPerVisit > 10) {
    fail("cannon-clash dartsPerVisit must be an integer between 1 and 10");
  }
  if (!Number.isInteger(xpPerPlayer) || xpPerPlayer < 1) {
    fail("cannon-clash xpPerPlayer must be a positive integer");
  }

  const ammoClasses = Object.hasOwn(config, "ammoClasses")
    ? config.ammoClasses
    : [];
  if (!Array.isArray(ammoClasses)) {
    fail("cannon-clash ammoClasses must be an array");
  }

  const normalizedAmmoClasses = ammoClasses.map((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      fail("cannon-clash ammoClasses entries must be objects");
    }
    if (typeof entry.id !== "string" || !entry.id.trim()) {
      fail("cannon-clash ammoClasses entries need a non-empty id");
    }
    if (!Number.isInteger(entry.min) || !Number.isInteger(entry.max)) {
      fail("cannon-clash ammoClasses entries need integer min and max");
    }
    if (entry.min < 1 || entry.max < entry.min || entry.max > 60) {
      fail("cannon-clash ammoClasses entries need 1 <= min <= max <= 60");
    }
    return { id: entry.id.trim(), min: entry.min, max: entry.max };
  });

  for (let index = 1; index < normalizedAmmoClasses.length; index += 1) {
    if (normalizedAmmoClasses[index].min <= normalizedAmmoClasses[index - 1].max) {
      fail("cannon-clash ammoClasses must be sorted and non-overlapping");
    }
  }

  return { dartsPerVisit, xpPerPlayer, ammoClasses: normalizedAmmoClasses };
}

export function classifyAmmoClass(score, ammoClasses = []) {
  if (!Number.isInteger(score) || score <= 0) {
    return null;
  }
  const match = (Array.isArray(ammoClasses) ? ammoClasses : []).find(
    (entry) => Number.isInteger(entry?.min) && Number.isInteger(entry?.max) &&
      score >= entry.min && score <= entry.max
  );
  return match ? { id: match.id, min: match.min, max: match.max } : null;
}

function noOp(state) {
  return { state, events: [] };
}

function nextSequence(state) {
  return state.eventSequence + 1;
}

function withSequence(nextState, event) {
  const sequence = nextSequence(nextState);
  nextState.eventSequence = sequence;
  return { ...event, sequence };
}

function validatePlayerList(players) {
  if (!Array.isArray(players) || players.length < CANNON_CLASH_MIN_PLAYERS ||
    players.length > CANNON_CLASH_MAX_PLAYERS) {
    fail(`cannon-clash needs ${CANNON_CLASH_MIN_PLAYERS}-${CANNON_CLASH_MAX_PLAYERS} players`);
  }
  const seen = new Set();
  return players.map((player, lobbyIndex) => {
    if (!player || typeof player !== "object" || Array.isArray(player)) {
      fail("cannon-clash players must be objects with id and name");
    }
    if (typeof player.id !== "string" || !player.id.trim()) {
      fail("cannon-clash players need a non-empty id");
    }
    if (typeof player.name !== "string" || !player.name.trim()) {
      fail("cannon-clash players need a non-empty name");
    }
    if (seen.has(player.id)) {
      fail(`cannon-clash duplicate player id: ${player.id}`);
    }
    seen.add(player.id);
    return { id: player.id, name: player.name, lobbyIndex };
  });
}

function validateTeams(teams, normalizedPlayers) {
  if (!teams || typeof teams !== "object" || Array.isArray(teams)) {
    fail("cannon-clash teams must be an object with blue and red id arrays");
  }
  const byId = new Map(normalizedPlayers.map((player) => [player.id, player]));
  const teamIds = {};
  const seen = new Set();
  for (const team of CANNON_CLASH_TEAMS) {
    if (!Array.isArray(teams[team]) || teams[team].length === 0) {
      fail(`cannon-clash team ${team} must be a non-empty id array`);
    }
    teamIds[team] = teams[team].map((id) => {
      if (typeof id !== "string" || !byId.has(id)) {
        fail(`cannon-clash team ${team} contains unknown player id: ${String(id)}`);
      }
      if (seen.has(id)) {
        fail(`cannon-clash player assigned to multiple teams: ${id}`);
      }
      seen.add(id);
      return id;
    });
  }
  if (seen.size !== normalizedPlayers.length) {
    fail("cannon-clash teams must partition all players exactly once");
  }
  if (Math.abs(teamIds.blue.length - teamIds.red.length) > 1) {
    fail("cannon-clash team sizes must differ by at most one");
  }
  return teamIds;
}

export function createInitialState(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    fail("cannon-clash createInitialState needs an input object");
  }
  const config = normalizeCannonClashConfig(input.config ?? {});
  const players = validatePlayerList(input.players);
  const teamIds = validateTeams(input.teams, players);
  const generation = Number.isInteger(input.generation) && input.generation >= 1
    ? input.generation
    : 1;
  const maxXp = players.length * config.xpPerPlayer;

  const state = {
    gameId: typeof input.gameId === "string" && input.gameId.trim()
      ? input.gameId
      : `game-${generation}`,
    generation,
    phase: "lobby",
    playerCount: players.length,
    dartsPerVisit: config.dartsPerVisit,
    xpPerPlayer: config.xpPerPlayer,
    ammoClasses: cloneJson(config.ammoClasses),
    players: players.map((player) => ({
      ...player,
      team: teamIds.blue.includes(player.id) ? "blue" : "red",
    })),
    teams: {
      blue: { playerIds: teamIds.blue.slice(), xp: maxXp, maxXp, nextPlayerIndex: 0 },
      red: { playerIds: teamIds.red.slice(), xp: maxXp, maxXp, nextPlayerIndex: 0 },
    },
    activeTeam: "blue",
    visitSequence: 0,
    dartSequence: 0,
    eventSequence: 0,
    currentVisit: null,
    winner: null,
  };

  const events = [withSequence(state, {
    type: "gameCreated",
    playerCount: state.playerCount,
    teams: { blue: teamIds.blue.slice(), red: teamIds.red.slice() },
    maxXp,
    startingTeam: "blue",
  })];

  return { state, events };
}

export function startVisit(state) {
  if (!state || (state.phase !== "lobby" && state.phase !== "awaitingVisit") || state.currentVisit !== null) {
    return noOp(state);
  }

  const nextState = cloneJson(state);
  const team = nextState.activeTeam;
  const teamState = nextState.teams[team];
  const playerId = teamState.playerIds[teamState.nextPlayerIndex];
  teamState.nextPlayerIndex = (teamState.nextPlayerIndex + 1) % teamState.playerIds.length;
  nextState.activeTeam = getOpponentTeam(team);
  nextState.visitSequence += 1;
  nextState.currentVisit = {
    visitId: `visit-${nextState.visitSequence}`,
    team,
    playerId,
    darts: [],
    visitTotal: 0,
    endedReason: null,
  };
  nextState.phase = "visit";

  const player = nextState.players.find((entry) => entry.id === playerId);
  const events = [withSequence(nextState, {
    type: "visitStarted",
    visitId: nextState.currentVisit.visitId,
    team,
    playerId,
    playerName: player?.name ?? "",
    dartsRemaining: nextState.dartsPerVisit,
  })];
  return { state: nextState, events };
}

function closeVisit(nextState, events, reason, extra = {}) {
  const visit = nextState.currentVisit;
  nextState.phase = reason === "win" ? "finished" : "awaitingVisit";
  nextState.currentVisit = null;
  events.push(withSequence(nextState, {
    type: "visitEnded",
    visitId: visit.visitId,
    team: visit.team,
    playerId: visit.playerId,
    dartsThrown: visit.darts.length,
    dartsSkipped: Math.max(0, nextState.dartsPerVisit - visit.darts.length),
    reason,
    visitTotal: visit.visitTotal,
    ...extra,
  }));
}

function validateScore(score) {
  if (!isAttainableDartScore(score)) {
    fail(`cannon-clash dart score is not attainable: ${String(score)}`);
  }
}

export function applyDart(state, score) {
  validateScore(score);
  if (!state || state.phase !== "visit" || !state.currentVisit ||
    state.currentVisit.darts.length >= state.dartsPerVisit) {
    return noOp(state);
  }

  const nextState = cloneJson(state);
  const visit = nextState.currentVisit;
  const dartIndex = visit.darts.length + 1;
  nextState.dartSequence += 1;
  visit.darts.push(score);
  visit.visitTotal += score;

  const events = [withSequence(nextState, {
    type: "dartFired",
    visitId: visit.visitId,
    dartIndex,
    team: visit.team,
    playerId: visit.playerId,
    score,
    visitTotalSoFar: visit.visitTotal,
    dartsRemainingAfter: Math.max(0, nextState.dartsPerVisit - visit.darts.length),
  })];

  if (score > 0) {
    const ammoClass = classifyAmmoClass(score, nextState.ammoClasses);
    if (ammoClass) {
      events.push(withSequence(nextState, {
        type: "ammoClass",
        visitId: visit.visitId,
        dartIndex,
        team: visit.team,
        playerId: visit.playerId,
        score,
        ...ammoClass,
      }));
    }

    const targetTeam = getOpponentTeam(visit.team);
    const target = nextState.teams[targetTeam];
    const xpBefore = target.xp;
    const xpAfter = Math.max(0, xpBefore - score);
    target.xp = xpAfter;
    const appliedDamage = xpBefore - xpAfter;
    events.push(withSequence(nextState, {
      type: "castleDamaged",
      visitId: visit.visitId,
      dartIndex,
      team: visit.team,
      playerId: visit.playerId,
      targetTeam,
      score,
      damage: score,
      appliedDamage,
      xpBefore,
      xpAfter,
      overkill: score - appliedDamage,
      destroyed: xpAfter === 0,
    }));

    if (xpAfter === 0) {
      nextState.winner = visit.team;
      events.push(withSequence(nextState, {
        type: "gameWon",
        visitId: visit.visitId,
        dartIndex,
        winnerTeam: visit.team,
        loserTeam: targetTeam,
        winningDartScore: score,
        finalXp: xpAfter,
      }));
      visit.endedReason = "win";
      closeVisit(nextState, events, "win");
      return { state: nextState, events };
    }
  } else {
    events.push(withSequence(nextState, {
      type: "dartNoDamage",
      visitId: visit.visitId,
      dartIndex,
      team: visit.team,
      playerId: visit.playerId,
    }));
  }

  if (visit.darts.length >= nextState.dartsPerVisit) {
    visit.endedReason = "completed";
    closeVisit(nextState, events, "completed");
  }

  return { state: nextState, events };
}

export function endVisit(state, reason = "earlyTakeout") {
  if (reason !== "earlyTakeout") {
    fail(`cannon-clash endVisit only supports earlyTakeout, got: ${String(reason)}`);
  }
  if (!state || state.phase !== "visit" || !state.currentVisit ||
    state.currentVisit.darts.length >= state.dartsPerVisit) {
    return noOp(state);
  }

  const nextState = cloneJson(state);
  nextState.currentVisit.endedReason = "earlyTakeout";
  const events = [];
  closeVisit(nextState, events, "earlyTakeout");
  return { state: nextState, events };
}

export function replaceLastDart(state, score) {
  validateScore(score);
  if (!state || state.phase !== "visit" || !state.currentVisit ||
    state.currentVisit.darts.length === 0) {
    return noOp(state);
  }

  const nextState = cloneJson(state);
  const visit = nextState.currentVisit;
  const dartIndex = visit.darts.length;
  const previousScore = visit.darts[dartIndex - 1];
  if (previousScore === score) {
    return noOp(state);
  }

  const targetTeam = getOpponentTeam(visit.team);
  const target = nextState.teams[targetTeam];
  // Rebuild XP for this visit only: xpBeforeVisit is what the target had
  // before any dart of the current visit was applied.
  const xpBeforeVisit = target.xp + visit.visitTotal;
  visit.darts[dartIndex - 1] = score;
  visit.visitTotal = visit.visitTotal - previousScore + score;
  const xpAfter = Math.max(0, xpBeforeVisit - visit.visitTotal);
  const appliedDamage = Math.max(0, xpBeforeVisit - xpAfter);

  const events = [withSequence(nextState, {
    type: "dartCorrected",
    visitId: visit.visitId,
    dartIndex,
    team: visit.team,
    playerId: visit.playerId,
    previousScore,
    score,
    visitTotal: visit.visitTotal,
    targetTeam,
    xpBefore: xpBeforeVisit,
    xpAfter,
    appliedDamage,
    overkill: Math.max(0, visit.visitTotal - xpBeforeVisit),
  })];

  if (xpAfter === 0) {
    target.xp = xpAfter;
    nextState.winner = visit.team;
    events.push(withSequence(nextState, {
      type: "gameWon",
      visitId: visit.visitId,
      dartIndex,
      winnerTeam: visit.team,
      loserTeam: targetTeam,
      winningDartScore: score,
      finalXp: xpAfter,
    }));
    visit.endedReason = "win";
    closeVisit(nextState, events, "win");
    return { state: nextState, events };
  }

  target.xp = xpAfter;
  return { state: nextState, events };
}

export function resetGame(state) {
  if (!state || !Array.isArray(state.players) || !state.teams) {
    fail("cannon-clash resetGame needs a state created by createInitialState");
  }
  const generation = (Number.isInteger(state.generation) ? state.generation : 1) + 1;
  const { state: nextState } = createInitialState({
    players: state.players.map((player) => ({ id: player.id, name: player.name })),
    teams: {
      blue: state.teams.blue.playerIds.slice(),
      red: state.teams.red.playerIds.slice(),
    },
    config: {
      dartsPerVisit: state.dartsPerVisit,
      xpPerPlayer: state.xpPerPlayer,
      ammoClasses: cloneJson(state.ammoClasses ?? []),
    },
    generation,
    gameId: `game-${generation}`,
  });
  nextState.phase = "lobby";
  nextState.eventSequence = 0;
  const events = [withSequence(nextState, { type: "gameReset", generation })];
  return { state: nextState, events };
}
