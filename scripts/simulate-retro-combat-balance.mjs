import { createRetroCombatState, reduceRetroCombat } from "../src/domain/retro-combat-rules.js";
import { sampleRetroCombatBotDart } from "../src/shared/party-games/retro-combat-bot.js";

const MATCHES = 100;
const VISIT_CAP = 500;
function randomGenerator(seed) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
function simulate(difficulty, level, seed) {
  const random = randomGenerator(seed);
  const players = ["tidal", "inferno"].map((fighter, index) => ({
    id: String(index), name: fighter, fighter, kind: "bot", botLevel: level,
  }));
  let state = createRetroCombatState({ difficulty, bestOf: 1, seed, players });
  let id = 0;
  let throws = 0, attacks = 0, healed = 0, blocked = 0, bonuses = 0, finishers = 0, finisherMisses = 0, attackCombos = 0, healCombos = 0, healingHits = 0;
  function dispatch(type, extra = {}) {
    state = reduceRetroCombat(state, { id: String(++id), generation: state.generation, type,
      visitId: state.visit?.id, dartIndex: state.visit?.darts.length, source: "bot",
      playerId: state.players[state.activePlayerIndex].id, ...extra }).state;
  }
  dispatch("begin", { empty: true });
  while (state.status !== "series-over" && state.visitCounter <= VISIT_CAP) {
    if (state.status === "waiting-takeout") dispatch("takeout", { empty: true });
    else {
      const { segment } = sampleRetroCombatBotDart(state, random);
      dispatch("dart", { segment });
      const dart = state.visit.darts.at(-1);
      if (dart.kind === "finisher") { finishers++; continue; }
      if (dart.kind === "finisher-miss") { finisherMisses++; continue; }
      throws += 1;
      attacks += Number(dart.kind === "attack");
      healed += dart.healing;
      blocked += Number(dart.kind === "blocked");
      healingHits += Number(dart.kind === "recovery");
      attackCombos += Number(dart.perfectCombo);
      healCombos += Number(dart.perfectRecovery);
      bonuses += Number(dart.bonus !== null);
    }
  }
  return { complete: state.status === "series-over", visits: Math.min(state.visitCounter, VISIT_CAP),
    winner: state.matchWinner, starter: state.firstStarter, throws, attacks, healed, blocked, bonuses, finishers, finisherMisses, attackCombos, healCombos, healingHits };
}
const rows = [];
for (const difficulty of ["easy", "medium", "hard"]) {
  for (let level = 1; level <= 11; level++) {
    const matches = Array.from({ length: MATCHES }, (_, i) => simulate(difficulty, level, 100000 * level + 7919 * i + 1));
    const completed = matches.filter((m) => m.complete);
    const visits = completed.map((m) => m.visits).sort((a, b) => a - b);
    const sum = (field) => matches.reduce((total, match) => total + match[field], 0);
    rows.push({ difficulty, level, completed: completed.length, p50: visits[Math.floor(visits.length * 0.5)],
      p90: visits[Math.floor(visits.length * 0.9)], max: visits.at(-1),
      starterWins: completed.filter((m) => m.winner === m.starter).length,
      attackPct: (100 * sum("attacks") / sum("throws")).toFixed(1), blockedPct: (100 * sum("blocked") / sum("throws")).toFixed(1),
      healPct: (100 * sum("healingHits") / sum("throws")).toFixed(1), bonusPct: (100 * sum("bonuses") / sum("throws")).toFixed(1), attackCombos: sum("attackCombos"), healCombos: sum("healCombos"), successfulFinishers: sum("finishers"), missedFinishers: sum("finisherMisses"), avgHeal: (sum("healed") / MATCHES).toFixed(1) });
  }
}
console.table(rows);
