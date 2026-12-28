import { isReachableVaultCrackerTotal } from "../../domain/vault-cracker-rules.js";
import { sampleBotDart } from "./bot-engine.js";

const targets = [
  ...Array.from({ length: 20 }, (_, i) => ({ target: `S${i + 1}`, score: i + 1, difficulty: 0 })),
  { target: "S25", score: 25, difficulty: 1 }, { target: "D25", score: 50, difficulty: 2 },
  ...Array.from({ length: 20 }, (_, i) => ({ target: `D${i + 1}`, score: 2 * (i + 1), difficulty: 1 })),
  ...Array.from({ length: 20 }, (_, i) => ({ target: `T${i + 1}`, score: 3 * (i + 1), difficulty: 1 })),
];

// Plan an attainable remainder with the actual darts left; no double-out
// restriction. The shared sampler determines the actual dart including misses.
export function chooseVaultCrackerBotTarget(need, dartsRemaining) {
  if (!Number.isInteger(need) || need < 1 || !Number.isInteger(dartsRemaining) || dartsRemaining < 1 || dartsRemaining > 3) return null;
  const safe = targets.filter((entry) => entry.score <= need);
  const feasible = safe.filter((entry) => isReachableVaultCrackerTotal(need - entry.score, dartsRemaining - 1));
  const pool = feasible.length ? feasible : safe;
  pool.sort((a, b) => Number(b.score === need) - Number(a.score === need) ||
    b.score - a.score || a.difficulty - b.difficulty);
  return pool[0]?.target ?? null;
}

export function sampleVaultCrackerBotDart({ need, dartsRemaining, level, random = Math.random }) {
  const target = chooseVaultCrackerBotTarget(need, dartsRemaining);
  return target ? sampleBotDart({ level, target, random }) : null;
}
