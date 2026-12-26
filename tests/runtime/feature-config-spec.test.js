import test from "node:test";
import assert from "node:assert/strict";

import { defaultConfig } from "../../src/config/default-config.js";
import {
  createDefaultConfigFromFeatureSpecs,
  createRecommendedFeatureConfig,
  getFeatureConfigSpec,
  listFeatureConfigSpecs,
} from "../../src/config/feature-config-spec.js";
import { defaultFeatureDefinitions } from "../../src/features/feature-registry.js";
import {
  featureCatalog,
  getFeatureCatalogEntryByConfigKey,
  getFeatureCatalogEntryByFeatureKey,
} from "../../src/shared/feature-catalog.js";

function getDefaultFeatureConfig(configKey) {
  if (String(configKey || "").startsWith("themes.")) {
    const themeKey = String(configKey).split(".")[1];
    return defaultConfig.features?.themes?.[themeKey] || null;
  }

  return defaultConfig.features?.[configKey] || null;
}

const DEFAULT_TURN_DART_CONFIG = Object.freeze({
  turnDartStyle: "original",
  turnDartAssetKey: "german-giant",
  turnDartTextTemplate: "",
  turnDartColor: "#FFFFFF",
  turnDartGradientColor: "#F97316",
  turnDartSizePercent: 115,
  turnDartShineEnabled: true,
  turnDartImageDataUrl: "",
  turnDartDesignerImageDataUrl: "",
  turnDartDesignerConfig: null,
});

const TURN_DART_DESIGNER_CONFIG = Object.freeze({
  version: 1,
  parts: Object.freeze({
    flightShape: Object.freeze({ tabIndex: 0, tabLabel: "Flight-Form", optionIndex: 0, optionLabel: "Standard" }),
    flight: Object.freeze({ tabIndex: 1, tabLabel: "Flight", optionIndex: 8, optionLabel: "Red" }),
    shaft: Object.freeze({ tabIndex: 2, tabLabel: "Schaft", optionIndex: 1, optionLabel: "Blue" }),
    barrel: Object.freeze({ tabIndex: 3, tabLabel: "Barrel", optionIndex: 10, optionLabel: "Silver 2" }),
    point: Object.freeze({ tabIndex: 4, tabLabel: "Spitze", optionIndex: 1, optionLabel: "Gold" }),
  }),
});

const RENAMED_FEATURES = Object.freeze([
  ["checkout-score-highlight", "checkoutScoreHighlight", "checkout-score-pulse", "checkoutScorePulse"],
  ["x01-remaining-score-bar", "x01RemainingScoreBar", "x01-score-progress", "x01ScoreProgress"],
  ["checkout-target-highlights", "checkoutTargetHighlights", "checkout-board-targets", "checkoutBoardTargets"],
  ["checkout-suggestion-styles", "checkoutSuggestionStyles", "style-checkout-suggestions", "styleCheckoutSuggestions"],
  ["avg-trend-arrow", "avgTrendArrow", "average-trend-arrow", "averageTrendArrow"],
  ["special-hit-highlights", "specialHitHighlights", "triple-double-bull-hits", "tripleDoubleBullHits"],
  ["cricket-target-highlighter", "cricketTargetHighlighter", "cricket-highlighter", "cricketHighlighter"],
  ["cricket-grid-status-effects", "cricketGridStatusEffects", "cricket-grid-fx", "cricketGridFx"],
  ["dartboard-marker-highlight", "dartboardMarkerHighlight", "dart-marker-emphasis", "dartMarkerEmphasis"],
  ["dart-marker-replacer", "dartMarkerReplacer", "dart-marker-darts", "dartMarkerDarts"],
  ["take-out-darts-alert", "takeOutDartsAlert", "remove-darts-notification", "removeDartsNotification"],
  ["single-bull-hit-sound", "singleBullHitSound", "single-bull-sound", "singleBullSound"],
  ["turn-score-counter", "turnScoreCounter", "turn-points-count", "turnPointsCount"],
]);

test("feature config spec regenerates the published default config exactly", () => {
  assert.deepEqual(createDefaultConfigFromFeatureSpecs(), defaultConfig);
});

test("feature config spec stays aligned with catalog and registry order", () => {
  const specEntries = listFeatureConfigSpecs();

  assert.deepEqual(
    specEntries.map((entry) => entry.featureKey),
    featureCatalog.map((entry) => entry.featureKey)
  );
  assert.deepEqual(
    specEntries.map((entry) => entry.configKey),
    defaultFeatureDefinitions.map((entry) => entry.configKey)
  );

  specEntries.forEach((entry) => {
    const configSpec = getFeatureConfigSpec(entry.configKey);
    assert.ok(configSpec, `missing config spec for ${entry.configKey}`);
    assert.equal(typeof configSpec.normalizeConfig, "function", entry.configKey);
    assert.equal(typeof configSpec.createDefaultConfig, "function", entry.configKey);
    assert.equal(typeof configSpec.createRecommendedConfig, "function", entry.configKey);
    assert.deepEqual(configSpec.createDefaultConfig(), getDefaultFeatureConfig(entry.configKey));
  });
});

test("all default and recommended feature profiles remain disabled", () => {
  listFeatureConfigSpecs().forEach((entry) => {
    assert.equal(entry.createDefaultConfig().enabled, false, entry.configKey);
    assert.equal(createRecommendedFeatureConfig(entry.configKey).enabled, false, entry.configKey);
  });
});

test("renamed feature catalog entries expose one canonical key with legacy aliases", () => {
  RENAMED_FEATURES.forEach(([featureKey, configKey, legacyFeatureKey, legacyConfigKey]) => {
    const canonicalEntry = getFeatureCatalogEntryByFeatureKey(featureKey);
    assert.ok(canonicalEntry, featureKey);
    assert.equal(canonicalEntry.featureKey, featureKey);
    assert.equal(canonicalEntry.configKey, configKey);
    assert.equal(getFeatureCatalogEntryByFeatureKey(legacyFeatureKey), canonicalEntry);
    assert.equal(getFeatureCatalogEntryByConfigKey(legacyConfigKey), canonicalEntry);
    assert.equal(getFeatureConfigSpec(legacyConfigKey), getFeatureConfigSpec(configKey));
  });

  RENAMED_FEATURES.forEach(([, , legacyFeatureKey]) => {
    assert.equal(
      featureCatalog.some((entry) => entry.featureKey === legacyFeatureKey),
      false,
      legacyFeatureKey
    );
  });
});

test("TV zoom style keeps existing configs on standard and accepts cinematic", () => {
  const spec = getFeatureConfigSpec("tvBoardZoom");
  assert.equal(spec.createDefaultConfig().zoomStyle, "standard");
  assert.equal(createRecommendedFeatureConfig("tvBoardZoom").zoomStyle, "standard");
  assert.equal(spec.normalizeConfig({ zoomSpeed: "langsam" }).zoomStyle, "standard");
  assert.equal(spec.normalizeConfig({ zoomStyle: " CINEMATIC " }).zoomStyle, "cinematic");
  assert.equal(spec.normalizeConfig({ zoomStyle: "invalid" }).zoomStyle, "standard");
});

test("feature config spec carries remove-key rules for retired config fields", () => {
  assert.deepEqual(getFeatureConfigSpec("x01RemainingScoreBar")?.removeKeys, ["designPreset"]);
  assert.deepEqual(getFeatureConfigSpec("checkoutScoreHighlight")?.removeKeys, []);
});

test("dart marker replacer impact style defaults and normalization stay compatible", () => {
  const spec = getFeatureConfigSpec("dartMarkerReplacer");
  assert.equal(spec.createDefaultConfig().impactStyle, "classic");
  assert.equal(spec.normalizeConfig({ impactStyle: "natural" }).impactStyle, "natural");
  assert.equal(spec.normalizeConfig({ impactStyle: "dramatic" }).impactStyle, "dramatic");
  assert.equal(spec.normalizeConfig({ impactStyle: "invalid" }).impactStyle, "classic");
  for (const key of ["realisticDirection", "flatPerspective"]) {
    assert.equal(spec.createDefaultConfig()[key], false);
    assert.equal(createRecommendedFeatureConfig("dartMarkerReplacer")[key], false);
    assert.equal(spec.normalizeConfig({ [key]: true })[key], true);
    assert.equal(spec.normalizeConfig({ [key]: "true" })[key], true);
    assert.equal(spec.normalizeConfig({ [key]: "false" })[key], false);
    assert.equal(spec.normalizeConfig({ [key]: "invalid" })[key], false);
  }
  assert.equal(spec.createDefaultConfig().perspectiveStrength, "mild");
  assert.equal(createRecommendedFeatureConfig("dartMarkerReplacer").perspectiveStrength, "mild");
  assert.equal(spec.normalizeConfig({ flatPerspective: true }).perspectiveStrength, "mild");
  assert.equal(spec.normalizeConfig({ perspectiveStrength: " STRONG " }).perspectiveStrength, "strong");
  assert.equal(spec.normalizeConfig({ perspectiveStrength: "invalid" }).perspectiveStrength, "mild");
  assert.deepEqual(spec.normalizeConfig({ orthogonalFlights: true }), spec.normalizeConfig(),
    "old saved flight-cross settings are discarded after the revert");
});

test("bot board style defaults and normalization stay restricted to the bundled choices", () => {
  const spec = getFeatureConfigSpec("botBoardStyle");

  assert.ok(spec);
  assert.deepEqual(spec.createDefaultConfig(), {
    enabled: false,
    design: "winmau-blade-6-tc",
    scope: "bot-turns",
    debug: false,
  });
  assert.deepEqual(
    spec.normalizeConfig({
      enabled: "aktiv",
      design: "target-tor",
      scope: "all-match-boards",
    }),
    {
      enabled: true,
      design: "target-tor",
      scope: "all-match-boards",
      debug: false,
    }
  );
  assert.deepEqual(
    spec.normalizeConfig({ enabled: true, design: "unknown", scope: "everywhere" }),
    {
      enabled: true,
      design: "winmau-blade-6-tc",
      scope: "bot-turns",
      debug: false,
    }
  );
});

test("x01 bust active player highlight defaults and normalization stay stable", () => {
  const spec = getFeatureConfigSpec("x01BustActivePlayerHighlight");

  assert.ok(spec);
  assert.deepEqual(spec.createDefaultConfig(), {
    enabled: false,
    effectTarget: "player-card",
    crackCount: 2,
    soundEnabled: true,
    debug: false,
  });
  assert.deepEqual(createRecommendedFeatureConfig("x01BustActivePlayerHighlight"), {
    enabled: false,
    effectTarget: "player-card",
    crackCount: 2,
    soundEnabled: true,
    debug: false,
  });
  assert.deepEqual(
    spec.normalizeConfig({
      enabled: "aktiv",
      effectTarget: "board",
      crackCount: 2,
      shakeEnabled: "false",
      soundEnabled: "true",
      debug: "true",
    }),
    {
      enabled: true,
      effectTarget: "board",
      crackCount: 2,
      soundEnabled: true,
      debug: true,
    }
  );
  assert.deepEqual(
    spec.normalizeConfig({
      enabled: "inaktiv",
      debug: "no",
    }),
    {
      enabled: false,
      effectTarget: "player-card",
      crackCount: 2,
      soundEnabled: true,
      debug: false,
    }
  );
  assert.equal(
    spec.normalizeConfig({ effectTarget: "unsupported" }).effectTarget,
    "player-card"
  );
  assert.equal(spec.normalizeConfig({ effectTarget: "impact" }).effectTarget, "impact");
});

test("createRecommendedFeatureConfig returns the documented recommended defaults", () => {
  assert.deepEqual(createRecommendedFeatureConfig("themes.globalTypography"), {
    enabled: false,
    communityPresetKey: "",
    glowMode: "off",
    glowColor: "",
    glowIntensity: 30,
    fontPreset: "aldrich",
    remainingScoreSize: "auto",
    playerNameSize: 100,
    throwScoreSize: 100,
    applyTo: ["scores", "throws", "names"],
    accentColor: "#00D9FF",
    scoreColor: "#FFFFFF",
    secondaryTextColor: "#DCE9FF",
    throwLabelColor: "#8FA9C2",
    activePlayerTintIntensity: 20,
    debug: false,
  });
  assert.deepEqual(createRecommendedFeatureConfig("themes.globalBackground"), {
    enabled: false,
    communityPresetKey: "",
    applyMenuBackground: false,
    backgroundDisplayMode: "fill",
    backgroundOpacity: 10,
    playerFieldTransparency: 10,
    backgroundImageDataUrl: "",
    backgroundAssetKey: "",
    debug: false,
  });
  assert.deepEqual(createRecommendedFeatureConfig("turnDartDisplay"), {
    enabled: false,
    ...DEFAULT_TURN_DART_CONFIG,
    turnDartStyle: "image",
    turnDartGradientColor: "#00D9FF",
    turnDartSizePercent: 135,
    debug: false,
  });
  assert.deepEqual(createRecommendedFeatureConfig("checkoutTargetHighlights"), {
    enabled: false,
    visualPreset: "fast-blink",
    segmentStyle: "surface-outline",
    singleRing: "both",
    targetSelectionMode: "next",
    colorTheme: "violet",
    debug: false,
  });
  assert.deepEqual(createRecommendedFeatureConfig("specialHitHighlights"), {
    enabled: false,
    colorTheme: "kind-signal",
    animationStyle: "electric-jolt",
    debug: false,
  });
  assert.deepEqual(createRecommendedFeatureConfig("dartboardMarkerHighlight"), {
    enabled: false,
    size: 6,
    color: "rgb(49, 130, 206)",
    effect: "size-pulse",
    opacityPercent: 100,
    outline: "weiss",
    debug: false,
  });
  assert.deepEqual(createRecommendedFeatureConfig("dartMarkerReplacer"), {
    enabled: false,
    design: "germangiant",
    animateDarts: true,
    sizePercent: 120,
    hideOriginalMarkers: true,
    realisticDirection: false,
    flatPerspective: false,
    perspectiveStrength: "mild",
    impactStyle: "dramatic",
    enableShadow: true,
    enableShadowBlur: true,
    enableWobble: true,
    enableFlightBlur: true,
    flightSpeed: "standard",
    debug: false,
  });
  assert.deepEqual(createRecommendedFeatureConfig("singleBullHitSound"), {
    enabled: false,
    volume: 0.9,
    cooldownMs: 700,
    pollIntervalMs: 0,
    debug: false,
  });
});

test("theme global typography defaults and normalization stay stable", () => {
  assert.deepEqual(getDefaultFeatureConfig("themes.globalTypography"), {
    enabled: false,
    communityPresetKey: "",
    glowMode: "off",
    glowColor: "",
    glowIntensity: 30,
    fontPreset: "system",
    remainingScoreSize: "auto",
    playerNameSize: 100,
    throwScoreSize: 100,
    applyTo: ["scores"],
    accentColor: "",
    scoreColor: "",
    secondaryTextColor: "",
    throwLabelColor: "",
    activePlayerTintIntensity: 15,
    debug: false,
  });

  const spec = getFeatureConfigSpec("themes.globalTypography");
  assert.ok(spec);

  assert.deepEqual(
    spec.normalizeConfig({
      enabled: "true",
      fontPreset: "fragment-mono",
      remainingScoreSize: "large",
      applyTo: ["scores", "names"],
      accentColor: "#9fdb58",
      scoreColor: "#123456",
      secondaryTextColor: "#abc",
      throwLabelColor: "#dEf012",
      activePlayerTintIntensity: "20",
      backgroundDisplayMode: "fit",
      backgroundOpacity: "40",
      playerFieldTransparency: "30",
      backgroundImageDataUrl: "data:image/png;base64,AAAA",
      backgroundAssetKey: "cyberpunk",
      turnDartStyle: "gradient",
      turnDartAssetKey: "german-giant",
      turnDartTextTemplate: "Wurf #",
      turnDartColor: "#f97316",
      turnDartGradientColor: "#abc",
      turnDartSizePercent: "135",
      turnDartShineEnabled: "false",
      turnDartImageDataUrl: "data:image/webp;base64,BBBB",
      debug: "true",
    }),
    {
      enabled: true,
      fontPreset: "fragment-mono",
      remainingScoreSize: "large",
      playerNameSize: 100,
      throwScoreSize: 100,
      communityPresetKey: "",
      glowMode: "off",
      glowColor: "",
      glowIntensity: 30,
      applyTo: ["scores", "names"],
      accentColor: "#9FDB58",
      scoreColor: "#123456",
      secondaryTextColor: "#AABBCC",
      throwLabelColor: "#DEF012",
      activePlayerTintIntensity: 20,
      debug: true,
    }
  );

  assert.deepEqual(
    spec.normalizeConfig({
      enabled: "true",
      fontPreset: "fragment-mono",
      remainingScoreSize: "very-large",
      applyTo: "scores-and-names",
      accentColor: "#abc",
      scoreColor: "",
      secondaryTextColor: "#123123",
      throwLabelColor: "#456",
      activePlayerTintIntensity: "10",
      backgroundDisplayMode: "tile",
      backgroundOpacity: "70",
      playerFieldTransparency: "45",
      backgroundImageDataUrl: "invalid",
      backgroundAssetKey: "ice",
      turnDartStyle: "image",
      turnDartAssetKey: "german-giant",
      turnDartTextTemplate: "Dart #",
      turnDartColor: "#123456",
      turnDartGradientColor: "#456",
      turnDartSizePercent: "100",
      turnDartShineEnabled: "true",
      turnDartImageDataUrl: "data:image/svg+xml;base64,CCCC",
      debug: "false",
    }),
    {
      enabled: true,
      fontPreset: "fragment-mono",
      remainingScoreSize: "very-large",
      playerNameSize: 100,
      throwScoreSize: 100,
      communityPresetKey: "",
      glowMode: "off",
      glowColor: "",
      glowIntensity: 30,
      applyTo: ["scores", "names"],
      accentColor: "#AABBCC",
      scoreColor: "",
      secondaryTextColor: "#123123",
      throwLabelColor: "#445566",
      activePlayerTintIntensity: 10,
      debug: false,
    }
  );

  assert.deepEqual(
    spec.normalizeConfig({
      enabled: "no",
      fontPreset: "missing-font",
      remainingScoreSize: "oversized",
      applyTo: "everything",
      accentColor: "rgb(0,0,0)",
      scoreColor: "#12",
      secondaryTextColor: "blue",
      throwLabelColor: "#12345g",
      activePlayerTintIntensity: "11",
      backgroundDisplayMode: "wallpaper",
      backgroundOpacity: "12",
      playerFieldTransparency: "88",
      backgroundImageDataUrl: "https://example.invalid/bg.png",
      backgroundAssetKey: "missing-preset",
      turnDartStyle: "rainbow",
      turnDartAssetKey: "missing-dart",
      turnDartTextTemplate: ` ${"x".repeat(60)}\nignored`,
      turnDartColor: "red",
      turnDartGradientColor: "#12",
      turnDartSizePercent: "99",
      turnDartShineEnabled: "invalid",
      turnDartImageDataUrl: "https://example.invalid/dart.png",
      debug: "no",
    }),
    {
      enabled: false,
      fontPreset: "system",
      remainingScoreSize: "auto",
      playerNameSize: 100,
      throwScoreSize: 100,
      communityPresetKey: "",
      glowMode: "off",
      glowColor: "",
      glowIntensity: 30,
      applyTo: ["scores"],
      accentColor: "",
      scoreColor: "",
      secondaryTextColor: "",
      throwLabelColor: "",
      activePlayerTintIntensity: 15,
      debug: false,
    }
  );

  for (const remainingScoreSize of ["auto", "small", "standard", "large", "very-large"]) {
    assert.equal(
      spec.normalizeConfig({ remainingScoreSize }).remainingScoreSize,
      remainingScoreSize
    );
  }
  assert.equal(spec.normalizeConfig({}).remainingScoreSize, "auto");
});

test("turn dart display normalizes a complete Autodarts designer selection", () => {
  const spec = getFeatureConfigSpec("turnDartDisplay");
  const normalized = spec.normalizeConfig({
    turnDartStyle: "designer",
    turnDartDesignerImageDataUrl: "data:image/webp;base64,AAAA",
    turnDartDesignerConfig: TURN_DART_DESIGNER_CONFIG,
  });

  assert.equal(normalized.turnDartStyle, "designer");
  assert.equal(normalized.turnDartDesignerImageDataUrl, "data:image/webp;base64,AAAA");
  assert.deepEqual(normalized.turnDartDesignerConfig, TURN_DART_DESIGNER_CONFIG);
  assert.equal(
    spec.normalizeConfig({
      turnDartStyle: "designer",
      turnDartDesignerConfig: { version: 1, parts: {} },
    }).turnDartDesignerConfig,
    null
  );
});

test("retired game themes no longer expose config specs", () => {
  assert.equal(getDefaultFeatureConfig("themes.gotcha"), null);
  assert.equal(getFeatureConfigSpec("themes.gotcha"), null);
  assert.equal(getFeatureConfigSpec("themes.bullOff"), null);
});

test("game layout defaults and player transition settings normalize safely", () => {
  assert.deepEqual(getDefaultFeatureConfig("themes.gameLayout"), {
    enabled: false,
    screenProfile: "legacy",
    boardShare: 55,
    textScale: 100,
    showAverages: true,
    showStatistics: true,
    playerOrder: "fixed",
    playerTransitionEffect: "flip-resize",
    showLegStarter: false,
    debug: false,
  });
  const spec = getFeatureConfigSpec("themes.gameLayout");
  assert.deepEqual(
    spec.normalizeConfig({
      enabled: 1,
      playerOrder: "active-first",
      playerTransitionEffect: "lane-flip",
      showLegStarter: "yes",
      debug: "yes",
      ignored: true,
    }),
    {
      enabled: true,
      playerOrder: "active-first",
      screenProfile: "legacy",
      boardShare: 55,
      textScale: 100,
      showAverages: true,
      showStatistics: true,
      playerTransitionEffect: "lane-flip",
      showLegStarter: true,
      debug: true,
    }
  );
  assert.equal(
    spec.normalizeConfig({ playerTransitionEffect: "smooth-flip" }).playerTransitionEffect,
    "smooth-flip"
  );
  assert.deepEqual(
    spec.normalizeConfig({
      enabled: false,
      playerOrder: "unexpected",
      playerTransitionEffect: "unexpected",
      showLegStarter: "no",
      debug: false,
    }),
    {
      enabled: false,
      playerOrder: "fixed",
      screenProfile: "legacy",
      boardShare: 55,
      textScale: 100,
      showAverages: true,
      showStatistics: true,
      playerTransitionEffect: "flip-resize",
      showLegStarter: false,
      debug: false,
    }
  );
  assert.deepEqual(spec.normalizeConfig({}), {
    enabled: false,
    playerOrder: "fixed",
    screenProfile: "legacy",
    boardShare: 55,
    textScale: 100,
    showAverages: true,
    showStatistics: true,
    playerTransitionEffect: "flip-resize",
    showLegStarter: false,
    debug: false,
  });
});
