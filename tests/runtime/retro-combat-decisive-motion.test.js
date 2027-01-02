import test from "node:test";
import assert from "node:assert/strict";
import { createDecisiveMotionPlan, decisiveSceneElapsed, decisiveContactHoldMs, isDecisiveImpact } from "../../src/features/retro-combat/decisive-motion.js";

const impact = ({ action = "signature", health = [0, 100], player = 1, damage = 10, event = {}, roundWinner = player } = {}) => ({
  action, player, damage, event: { type: "dart", kind: "attack", ...event },
  snapshot: { health, roundWinner }
});

test("only effective accepted attack taking enemy HP to exactly zero is decisive", () => {
  for (const action of ["signature", "melee", "jump", "perfect"]) {
    assert.equal(isDecisiveImpact(impact({ action })), true);
  }
  assert.equal(isDecisiveImpact(impact({ player: 0, health: [100, 0] })), true);
  for (const job of [
    impact({ damage: 0, event: { rawDamage: 20 } }),
    impact({ damage: -10 }),
    impact({ damage: Infinity }),
    impact({ health: [10, 100] }),
    impact({ health: [-1, 100] }),
    impact({ event: { type: "round-ko" } }),
    impact({ event: { kind: "blocked" } }),
    impact({ event: { kind: "recovery" } }),
    impact({ action: "finish" }),
    impact({ action: "prompt" }),
    impact({ action: "perfect-heal" }),
    impact({ player: 2 }),
    impact({ health: [null, 100] })
  ]) assert.equal(isDecisiveImpact(job), false);
  assert.equal(isDecisiveImpact(null), false);
  assert.equal(isDecisiveImpact(impact(), true), false);
});

test("combo split: exactly the base or positive capped bonus can own the transition", () => {
  const base = { action: "melee", damage: 20, event: { perfectCombo: false } };
  const bonus = { action: "perfect", damage: 10, event: { perfectCombo: true } };
  // Third dart's base leaves 10 HP, separate positive bonus reaches zero.
  assert.equal(isDecisiveImpact(impact({ ...base, health: [10, 100] })), false);
  assert.equal(isDecisiveImpact(impact(bonus)), true);
  // Alternate case: base already reached zero and bonus was capped away.
  assert.equal(isDecisiveImpact(impact(base)), true);
  assert.equal(isDecisiveImpact(impact({ ...bonus, damage: 0 })), false);
});

test("Fair accepts actual depletion, but not raw damage to an already-empty bar", () => {
  const event = { provisional: true, rawDamage: 20 };
  assert.equal(isDecisiveImpact(impact({ event, roundWinner: null })), true);
  assert.equal(isDecisiveImpact(impact({ event, roundWinner: 0 })), true);
  assert.equal(isDecisiveImpact(impact({ event, roundWinner: 1 })), true);
  assert.equal(isDecisiveImpact(impact({ event, damage: 0, roundWinner: null })), false);
});

test("hold is short, distinct and entirely outside the slow window", () => {
  assert.deepEqual([1, 2, 3].map(decisiveContactHoldMs), [130, 145, 160]);
  const plan = createDecisiveMotionPlan({ contactMs: 740, holdMs: 160, sceneLength: 1600 });
  assert.deepEqual(plan, { at: 900, span: 520, extra: 200, length: 1800 });
  for (const elapsed of [0, 739, 740, 800, 900]) {
    assert.equal(decisiveSceneElapsed(elapsed, plan), elapsed);
  }
  assert.equal(decisiveSceneElapsed(1620, plan), 1420);
  assert.equal(decisiveSceneElapsed(1800, plan), 1600);
  assert.equal(decisiveSceneElapsed(1000, null), 1000);
});

test("eased playback strictly advances scene time, returning to normal without speed jump", () => {
  const plan = createDecisiveMotionPlan({ contactMs: 740, holdMs: 160, sceneLength: 1600 });
  const start = plan.at, end = start + plan.span + plan.extra;
  const speed = elapsed => (decisiveSceneElapsed(elapsed + .01, plan) - decisiveSceneElapsed(elapsed - .01, plan)) / .02;
  assert.ok(Math.abs(speed(start) - 1) < 1e-6);
  assert.ok(Math.abs(speed(end) - 1) < 1e-6);
  assert.ok(Math.abs(speed((start + end) / 2) - (1 - 400 / 720)) < 1e-6);
  let min = Infinity, max = 0;
  for (let t = start; t <= end; t++) {
    min = Math.min(min, speed(t)); max = Math.max(max, speed(t));
  }
  assert.ok(min > .42 && min < .5);
  assert.ok(max <= 1.000001);
  for (let t = 0; t < plan.length; t += 16) {
    assert.ok(decisiveSceneElapsed(t + 16, plan) > decisiveSceneElapsed(t, plan));
  }
});

test("small moving spans are bounded and invalid/empty plans do not stretch", () => {
  const compact = createDecisiveMotionPlan({ contactMs: 100, holdMs: 130, sceneLength: 330 });
  assert.deepEqual(compact, { at: 230, span: 100, extra: 40, length: 370 });
  assert.equal(decisiveSceneElapsed(370, compact), 330);
  assert.equal(createDecisiveMotionPlan({ contactMs: 400, sceneLength: 400 }), null);
  assert.equal(createDecisiveMotionPlan({ contactMs: -1, sceneLength: 400 }), null);
  assert.equal(createDecisiveMotionPlan({ contactMs: 100, sceneLength: 400, extraMs: 0 }), null);
  assert.equal(createDecisiveMotionPlan({ contactMs: 100, sceneLength: NaN }), null);
});
