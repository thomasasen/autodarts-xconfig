import test from "node:test";
import assert from "node:assert/strict";
import { BOT_PROFILES, sampleBotDart } from "../../src/shared/party-games/bot-engine.js";
import { sampleGolfBotShot } from "../../src/shared/party-games/mini-golf-bot.js";

function random(seed) {
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return ((seed >>> 0) + 0.5) / 4294967296;
  };
}

const aims = [
  ["T20", { number: 20, bed: "triple" }],
  ["S20", { number: 20, bed: "outer" }],
  ["D20", { number: 20, bed: "double" }],
  ["S25", { number: 25, bed: "sb" }],
  ["D25", { number: 25, bed: "db" }],
];

function golfSegment(shot) {
  if (shot.bed === "miss") return "MISS";
  const ring = { inner: "S", outer: "S", single: "S", triple: "T", double: "D", sb: "S", db: "D" }[shot.bed];
  return ring + shot.number;
}

test("all eleven bot strengths independently calibrated, hit rates/variance and cross-game geometry remain genuine", (t) => {
  let previousPpr = 0;
  let previousTripleRate = 0;
  let previousBullRate = 0;
  for (const profile of BOT_PROFILES) {
    // Separate xorshift stream from R4 (LCG). A paired common stream across
    // levels controls random noise in the precision comparison.
    const rng = random(0xb13f0a27);
    const visits = 50000;
    let sum = 0;
    let triples = 0;
    let misses = 0;
    let max = 0;
    let min = Infinity;
    let sumSquaredVisit = 0;
    for (let i = 0; i < visits; i += 1) {
      let total = 0;
      for (let j = 0; j < 3; j += 1) {
        const dart = sampleBotDart({ level: profile.level, target: "T20", random: rng });
        total += dart.score;
        triples += Number(dart.segment === "T20");
        misses += Number(dart.segment === "MISS");
      }
      sum += total;
      sumSquaredVisit += total * total;
      min = Math.min(min, total);
      max = Math.max(max, total);
    }
    const ppr = sum / visits;
    const deviation = Math.sqrt(sumSquaredVisit / visits - ppr * ppr);
    const tripleRate = triples / (visits * 3);
    assert.ok(Math.abs(profile.targetPpr - ppr) < 3, `L${profile.level} PPR: ${ppr}`);
    assert.ok(ppr > previousPpr);
    assert.ok(tripleRate > previousTripleRate);
    assert.ok(deviation > 0 && max > min, "no forced three-dart totals");
    previousPpr = ppr;
    previousTripleRate = tripleRate;
    const aimRates = [];
    for (let i = 0; i < aims.length; i += 1) {
      const [aim, golfAim] = aims[i];
      const seed = (0x4af21c7d ^ Math.imul(i + 1, 0x9e3779b9)) >>> 0;
      const shared = random(seed);
      const golf = random(seed);
      const count = 20000;
      let hits = 0;
      for (let n = 0; n < count; n += 1) {
        const standard = sampleBotDart({ level: profile.level, target: aim, random: shared });
        const actual = sampleGolfBotShot({ level: profile.level, target: golfAim, random: golf });
        assert.equal(golfSegment(actual), standard.segment, `L${profile.level} ${aim} scatter mismatch`);
        hits += Number(standard.segment === aim);
      }
      if (aim === "D25") {
        assert.ok(hits / count > previousBullRate, "bull accuracy must improve across levels");
        previousBullRate = hits / count;
      }
      aimRates.push(`${aim} ${(hits / count * 100).toFixed(1)}%`);
    }
    t.diagnostic(`Level ${profile.level}: PPR ${ppr.toFixed(2)}, SD ${deviation.toFixed(2)}, range ${min}–${max}, T20 miss ${(misses / (visits * 3) * 100).toFixed(2)}%; ${aimRates.join("; ")}`);
  }
});
