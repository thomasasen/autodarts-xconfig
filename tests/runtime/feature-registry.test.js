import test from "node:test";
import assert from "node:assert/strict";

import {
  createFeatureRegistry,
  defaultFeatureDefinitions,
} from "../../src/features/feature-registry.js";

test("feature registry ignores duplicate feature keys deterministically", () => {
  const registry = createFeatureRegistry({
    definitions: [
      ...defaultFeatureDefinitions,
      {
        featureKey: "checkout-score-highlight",
        configKey: "checkoutScoreHighlight",
        title: "Duplicate",
        initialize: () => () => {},
      },
    ],
  });

  const features = registry.getDefinitions();

  // board-surround is legacy-config-only (no initializer) and is filtered out.
  const mountableCount = defaultFeatureDefinitions.filter(
    (definition) => typeof definition.initialize === "function"
  ).length;
  assert.equal(features.length, mountableCount);
  assert.equal(features.some((feature) => feature.featureKey === "board-surround"), false);
  assert.equal(defaultFeatureDefinitions.some((definition) => definition.featureKey === "board-surround"), true);
  assert.equal(features.find((feature) => feature.featureKey === "checkout-score-highlight")?.title, "Finishbaren Restscore hervorheben");
});

test("feature registry lists runtime metadata against snapshots", () => {
  const registry = createFeatureRegistry();
  const listed = registry.listFeatures({
    features: {
      "checkout-score-highlight": {
        enabled: true,
        mounted: true,
        config: { effect: "scale" },
      },
      "checkout-target-highlights": {
        enabled: false,
        mounted: false,
        config: { effect: "pulse" },
      },
    },
  });

  // board-surround is legacy-config-only (no initializer) and is filtered out.
  const mountableCount = defaultFeatureDefinitions.filter(
    (definition) => typeof definition.initialize === "function"
  ).length;
  assert.equal(listed.length, mountableCount);
  assert.equal(listed.some((feature) => feature.featureKey === "board-surround"), false);
  const checkout = listed.find((feature) => feature.featureKey === "checkout-score-highlight");
  assert.ok(checkout);
  assert.equal(checkout.enabled, true);
  assert.equal(checkout.mounted, true);
  assert.deepEqual(checkout.variants, ["x01"]);
  assert.equal(typeof checkout.startupTiming, "string");
  assert.equal(listed.some((feature) => feature.featureKey === "tv-board-zoom"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "active-player-sweep"), false);
  assert.equal(listed.some((feature) => feature.featureKey === "special-hit-highlights"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "cricket-target-highlighter"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "cricket-grid-status-effects"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "dartboard-marker-highlight"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "dart-marker-replacer"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "take-out-darts-alert"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "single-bull-hit-sound"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "turn-score-counter"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "x01-remaining-score-bar"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "winner-celebration-effect"), false);
  assert.equal(listed.some((feature) => feature.featureKey === "theme-global-background"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "theme-global-typography"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "theme-game-layout"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "theme-global-presets"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "turn-dart-display"), true);
  assert.equal(listed.some((feature) => feature.featureKey === "theme-x01"), false);
  assert.equal(
    listed.find((feature) => feature.featureKey === "checkout-target-highlights")?.enabled,
    false
  );
});

test("feature registry wires per-feature debug helper based on config.debug", () => {
  const calls = [];
  const logger = {
    info: (...args) => calls.push(["info", ...args]),
    warn: (...args) => calls.push(["warn", ...args]),
    error: (...args) => calls.push(["error", ...args]),
  };
  const registry = createFeatureRegistry({
    logger,
    definitions: [
      {
        featureKey: "debug-check",
        configKey: "debugCheck",
        initialize: (context) => {
          context.featureDebug.log("mount");
          return () => context.featureDebug.log("unmount");
        },
      },
    ],
  });

  const [definition] = registry.getDefinitions();
  assert.equal(definition.startupTiming, "deferred");
  const cleanup = definition.mount({
    config: {
      getFeatureConfig: () => ({ debug: true }),
    },
    logger,
  });
  cleanup();

  assert.equal(
    calls.some((entry) => entry.join(" ").includes("[autodarts-xconfig:debug-check] mount")),
    true
  );
  assert.equal(
    calls.some((entry) => entry.join(" ").includes("[autodarts-xconfig:debug-check] unmount")),
    true
  );
});
