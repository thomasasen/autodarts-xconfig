import test from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { isReachableVaultCrackerTotal, VAULT_CRACKER_DIFFICULTIES } from "../../src/domain/vault-cracker-rules.js";
import { BOT_PROFILES, sampleBotDart } from "../../src/shared/party-games/bot-engine.js";
import { chooseVaultCrackerBotTarget, sampleVaultCrackerBotDart } from "../../src/shared/party-games/vault-cracker-bot.js";

const aims = [
  ...["S", "D", "T"].flatMap((ring) => Array.from({ length: 20 }, (_, i) => ring + (i + 1))),
  "S25", "D25",
];

function aimScore(aim) {
  return Number(aim.substring(1)) * ({ S: 1, D: 2, T: 3 }[aim[0]]);
}

function independentRandom(seed) {
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return ((seed >>> 0) + 0.5) / 4294967296;
  };
}

function heldOutDistributions(level) {
  return new Map(aims.map((target, index) => {
    const rng = independentRandom(0x9e3779b9 ^ Math.imul(level, 0x85ebca6b) ^ Math.imul(index + 1, 0xc2b2ae35));
    const counts = new Uint16Array(61);
    for (let i = 0; i < 8192; i += 1) counts[sampleBotDart({ level, target, random: rng }).score] += 1;
    return [target, counts];
  }));
}

function evaluatePolicy(distributions, choose) {
  const values = Array.from({ length: 4 }, () => new Float64Array(152));
  for (const row of values) row[0] = 1;
  for (let darts = 1; darts <= 3; darts += 1) {
    for (let need = 1; need <= 151; need += 1) {
      const weights = distributions.get(choose(need, darts));
      for (let score = 0; score <= Math.min(60, need); score += 1) {
        values[darts][need] += weights[score] / 8192 * values[darts - 1][need - score];
      }
    }
  }
  return values;
}

function average(values, range) {
  const eligible = Array.from({ length: range[1] - range[0] + 1 }, (_, i) => range[0] + i)
    .filter((need) => isReachableVaultCrackerTotal(need));
  return eligible.reduce((sum, need) => sum + values[3][need], 0) / eligible.length;
}

test("all eleven adaptive policies use legal attainable aims and improve independent exact-code probabilities", (t) => {
  let totalDelta = 0;
  let cells = 0;
  for (const { level } of BOT_PROFILES) {
    const started = performance.now();
    for (let darts = 1; darts <= 3; darts += 1) {
      for (let need = 1; need <= 151; need += 1) {
        const aim = chooseVaultCrackerBotTarget(need, darts, level);
        assert.ok(aims.includes(aim));
        assert.ok(aimScore(aim) <= need);
        if (isReachableVaultCrackerTotal(need, darts)) {
          assert.ok(isReachableVaultCrackerTotal(need - aimScore(aim), darts - 1));
        }
      }
    }
    const preparationMs = performance.now() - started;
    const distributions = heldOutDistributions(level);
    const baseline = evaluatePolicy(distributions, (need, darts) => chooseVaultCrackerBotTarget(need, darts));
    const candidate = evaluatePolicy(distributions, (need, darts) => chooseVaultCrackerBotTarget(need, darts, level));
    const summary = Object.entries(VAULT_CRACKER_DIFFICULTIES).map(([name, range]) => {
      const before = average(baseline, range);
      const after = average(candidate, range);
      assert.ok(after >= before - 0.005, `L${level} ${name} independent regression: ${before} -> ${after}`);
      totalDelta += after - before;
      cells += 1;
      return `${name} ${(before * 100).toFixed(2)}→${(after * 100).toFixed(2)}%`;
    });
    t.diagnostic(`L${level}, cold policy + 453 checks ${preparationMs.toFixed(1)} ms: ${summary.join("; ")}`);
  }
  assert.ok(totalDelta / cells > 0.02, "mean absolute gain should exceed 2 percentage points");
  t.diagnostic(`mean independent gain ${(totalDelta / cells * 100).toFixed(2)} percentage points`);
});

test("strategy is context- and level-sensitive; actual miss and invalid state remain genuine", () => {
  assert.notEqual(chooseVaultCrackerBotTarget(39, 2, 1), chooseVaultCrackerBotTarget(39, 2, 7));
  assert.equal(chooseVaultCrackerBotTarget(39, 2, 7), "S19");
  assert.notEqual(chooseVaultCrackerBotTarget(39, 1, 7), "S19");
  assert.equal(chooseVaultCrackerBotTarget(0, 3, 5), null);
  assert.equal(chooseVaultCrackerBotTarget(20, 0, 5), null);
  assert.throws(() => chooseVaultCrackerBotTarget(20, 1, 0), RangeError);
  let liveCalls = 0;
  const dart = sampleVaultCrackerBotDart({ need: 20, dartsRemaining: 1, level: 1, random() { liveCalls += 1; return 0; } });
  assert.equal(dart.score, 0);
  assert.equal(dart.segment, "MISS");
  assert.equal(liveCalls, 2, "planner must not consume live scatter RNG");
});
