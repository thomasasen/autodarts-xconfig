import test from "node:test";
import assert from "node:assert/strict";

import {
  createHardResetRuntimeConfig,
  createRecommendedRuntimeConfig,
  createRuntimeConfig,
  normalizeRuntimeConfig,
} from "../../src/config/runtime-config.js";
import { defaultFeatureDefinitions } from "../../src/features/feature-registry.js";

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

test("partial modern typography updates preserve independent background and dart module toggles", () => {
  for (const enabled of [true, false]) {
    const runtime = createRuntimeConfig({ featureToggles: { turnDartDisplay: !enabled, "themes.globalBackground": !enabled }, features: { turnDartDisplay: { enabled: !enabled }, themes: { globalBackground: { enabled: !enabled } } } });
    runtime.update({ features: { themes: { globalTypography: { enabled, glowMode: "pulse", fontPreset: "system" } } }, featureToggles: { "themes.globalTypography": enabled } });
    assert.equal(runtime.isFeatureEnabled("turnDartDisplay"), !enabled);
    assert.equal(runtime.getFeatureConfig("turnDartDisplay").enabled, !enabled);
    assert.equal(runtime.isFeatureEnabled("themes.globalBackground"), !enabled);
  }
});

test("partial legacy combined typography updates still split their actual background and dart fields", () => {
  const runtime = createRuntimeConfig();
  runtime.update({ features: { themes: { globalTypography: { enabled: true, backgroundOpacity: 55, turnDartStyle: "solid" } } } });
  assert.equal(runtime.getFeatureConfig("themes.globalBackground").backgroundOpacity, 55);
  assert.equal(runtime.getFeatureConfig("turnDartDisplay").turnDartStyle, "solid");
  assert.equal(runtime.isFeatureEnabled("turnDartDisplay"), true);
});

test("runtime config exposes a monotonic revision for cache invalidation", () => {
  const runtimeConfig = createRuntimeConfig();

  assert.equal(runtimeConfig.getRevision(), 0);
  runtimeConfig.setFeatureEnabled("checkoutScoreHighlight", true);
  assert.equal(runtimeConfig.getRevision(), 1);
  runtimeConfig.update({
    features: {
      checkoutScoreHighlight: {
        effect: "blink",
      },
    },
  });
  assert.equal(runtimeConfig.getRevision(), 2);
});

function getStoredFeatureConfig(storedConfig, configKey) {
  if (String(configKey || "").startsWith("themes.")) {
    const themeKey = String(configKey).split(".")[1];
    return storedConfig.features?.themes?.[themeKey] || null;
  }

  return storedConfig.features?.[configKey] || null;
}

test("normalizeRuntimeConfig contains wave-2 feature defaults", () => {
  const config = normalizeRuntimeConfig();

  assert.equal(typeof config.features.checkoutTargetHighlights, "object");
  assert.equal(typeof config.features.tvBoardZoom, "object");
  assert.equal(typeof config.features.checkoutSuggestionStyles, "object");
  assert.equal(config.features.checkoutSuggestionStyles.colorNumbers, false);
  assert.equal(typeof config.features.avgTrendArrow, "object");
  assert.equal(config.features.activePlayerSweep, undefined);
  assert.equal(typeof config.features.specialHitHighlights, "object");
  assert.equal(typeof config.features.cricketTargetHighlighter, "object");
  assert.equal(typeof config.features.cricketGridStatusEffects, "object");
  assert.equal(typeof config.features.dartboardMarkerHighlight, "object");
  assert.equal(typeof config.features.dartMarkerReplacer, "object");
  assert.equal(typeof config.features.takeOutDartsAlert, "object");
  assert.equal(typeof config.features.singleBullHitSound, "object");
  assert.equal(typeof config.features.turnScoreCounter, "object");
  assert.equal(typeof config.features.x01RemainingScoreBar, "object");
  assert.equal(config.features.winnerCelebrationEffect, undefined);
  assert.equal(typeof config.features.themes, "object");
  assert.equal(typeof config.features.themes.globalBackground, "object");
  assert.equal(typeof config.features.themes.globalTypography, "object");
  assert.equal(typeof config.features.themes.globalPresets, "object");
  assert.equal(typeof config.features.turnDartDisplay, "object");
  assert.equal(config.featureToggles.checkoutTargetHighlights, false);
  assert.equal(config.featureToggles.tvBoardZoom, false);
  assert.equal(config.featureToggles.activePlayerSweep, undefined);
  assert.equal(config.featureToggles.specialHitHighlights, false);
  assert.equal(config.featureToggles.cricketTargetHighlighter, false);
  assert.equal(config.featureToggles.cricketGridStatusEffects, false);
  assert.equal(config.featureToggles.dartboardMarkerHighlight, false);
  assert.equal(config.featureToggles.dartMarkerReplacer, false);
  assert.equal(config.featureToggles.takeOutDartsAlert, false);
  assert.equal(config.featureToggles.singleBullHitSound, false);
  assert.equal(config.featureToggles.turnScoreCounter, false);
  assert.equal(config.featureToggles.x01RemainingScoreBar, false);
  assert.equal(config.featureToggles.winnerCelebrationEffect, undefined);
  assert.equal(config.featureToggles["themes.globalBackground"], false);
  assert.equal(config.featureToggles["themes.globalTypography"], false);
  assert.equal(config.featureToggles.turnDartDisplay, false);
  assert.equal(config.featureToggles["themes.x01"], undefined);
  assert.equal(config.features.specialHitHighlights.colorTheme, "kind-signal");
  assert.equal(config.features.specialHitHighlights.animationStyle, "pop-hit");
  assert.equal(config.features.cricketTargetHighlighter.showOpenObjectives, false);
  assert.equal(config.features.cricketTargetHighlighter.irrelevantBoardDimStyle, "smoke");
  assert.equal(config.features.cricketTargetHighlighter.dimIrrelevantBoardTargets, true);
  assert.equal(config.features.dartMarkerReplacer.enableShadow, true);
  assert.equal(config.features.dartMarkerReplacer.enableWobble, true);
  assert.equal(config.features.dartMarkerReplacer.sizePercent, 120);
  assert.equal(config.features.x01RemainingScoreBar.colorTheme, "checkout-focus");
  assert.equal(config.features.x01RemainingScoreBar.barSize, "standard");
  assert.equal(config.features.x01RemainingScoreBar.effect, "bar-pulse");
  assert.equal(config.features.turnScoreCounter.durationMs, 3000);
  assert.equal(config.features.turnScoreCounter.countEffect, "smooth-count");
  assert.equal(config.features.turnScoreCounter.flashOnChange, true);
  assert.equal(config.features.turnScoreCounter.flashMode, "on-change");
  assert.equal(config.features.checkoutTargetHighlights.visualPreset, "soft-pulse");
  assert.equal(config.features.checkoutTargetHighlights.segmentStyle, "surface-outline");
  assert.equal(config.features.checkoutTargetHighlights.singleRing, "both");
  assert.equal(config.features.checkoutTargetHighlights.colorTheme, "amber");
  assert.equal(config.features.checkoutTargetHighlights.targetSelectionMode, "next");
  assert.equal(config.features.tvBoardZoom.checkoutZoomTarget, "finish-only");
  assert.equal(config.features.tvBoardZoom.t20SetupZoomEnabled, true);
});

test("createHardResetRuntimeConfig disables every feature and clears theme images", () => {
  const config = createHardResetRuntimeConfig({
    features: {
      themes: {
        globalBackground: {
          backgroundImageDataUrl: "data:image/png;base64,GGGG",
          backgroundAssetKey: "cyberpunk",
        },
        globalTypography: {
        },
      },
      turnDartDisplay: {
        turnDartImageDataUrl: "data:image/png;base64,DDDD",
        turnDartDesignerImageDataUrl: "data:image/webp;base64,EEEE",
        turnDartDesignerConfig: TURN_DART_DESIGNER_CONFIG,
      },
    },
  });

  defaultFeatureDefinitions.forEach((definition) => {
    assert.equal(config.featureToggles[definition.configKey], false, definition.configKey);
    assert.equal(getStoredFeatureConfig(config, definition.configKey).enabled, false, definition.configKey);
  });

  assert.equal(config.features.checkoutScoreHighlight.enabled, false);
  assert.equal(config.features.checkoutScoreHighlight.effect, "grow-only");
  assert.equal(config.features.checkoutTargetHighlights.enabled, false);
  assert.equal(config.features.tvBoardZoom.enabled, false);
  assert.equal(config.features.specialHitHighlights.enabled, false);
  assert.equal(config.features.cricketGridStatusEffects.enabled, false);
  assert.equal(config.features.themes.globalBackground.enabled, false);
  assert.equal(config.features.themes.globalBackground.backgroundImageDataUrl, "");
  assert.equal(config.features.themes.globalBackground.backgroundAssetKey, "");
  assert.equal(config.features.themes.globalTypography.enabled, false);
  assert.equal(config.features.turnDartDisplay.turnDartImageDataUrl, "");
  assert.equal(config.features.turnDartDisplay.turnDartDesignerImageDataUrl, "");
  assert.equal(config.features.turnDartDisplay.turnDartDesignerConfig, null);
  assert.equal(config.features.themes.x01, undefined);
});

test("createRecommendedRuntimeConfig applies the documented recommended profile and preserves theme images", () => {
  const config = createRecommendedRuntimeConfig({
    features: {
      themes: {
        globalBackground: {
          backgroundImageDataUrl: "data:image/png;base64,GGGG",
        },
        globalTypography: {
        },
      },
      turnDartDisplay: {
        turnDartImageDataUrl: "data:image/png;base64,DDDD",
        turnDartDesignerImageDataUrl: "data:image/webp;base64,EEEE",
        turnDartDesignerConfig: TURN_DART_DESIGNER_CONFIG,
      },
    },
  });

  defaultFeatureDefinitions.forEach((definition) => {
    const expectedEnabled = false;
    assert.equal(config.featureToggles[definition.configKey], expectedEnabled, definition.configKey);
    assert.equal(
      getStoredFeatureConfig(config, definition.configKey).enabled,
      expectedEnabled,
      definition.configKey
    );
  });

  assert.equal(config.features.checkoutScoreHighlight.enabled, false);
  assert.equal(config.features.checkoutScoreHighlight.effect, "fade-blink");
  assert.equal(config.features.checkoutScoreHighlight.colorTheme, "56, 189, 248");
  assert.equal(config.features.checkoutTargetHighlights.visualPreset, "fast-blink");
  assert.equal(config.features.checkoutTargetHighlights.colorTheme, "violet");
  assert.equal(config.features.checkoutTargetHighlights.segmentStyle, "surface-outline");
  assert.equal(config.features.tvBoardZoom.checkoutZoomEnabled, true);
  assert.equal(config.features.tvBoardZoom.t20SetupZoomEnabled, true);
  assert.equal(config.features.checkoutSuggestionStyles.style, "stripe");
  assert.equal(config.features.checkoutSuggestionStyles.labelText, "CHECKOUT");
  assert.equal(config.features.checkoutSuggestionStyles.colorTheme, "amber");
  assert.equal(config.features.avgTrendArrow.durationMs, 500);
  assert.equal(config.features.specialHitHighlights.colorTheme, "kind-signal");
  assert.equal(config.features.specialHitHighlights.animationStyle, "electric-jolt");
  assert.equal(config.features.cricketTargetHighlighter.irrelevantBoardDimStyle, "smoke");
  assert.equal(config.features.cricketTargetHighlighter.displayProfile, "calm");
  assert.equal(config.features.cricketGridStatusEffects.displayProfile, "calm");
  assert.equal(config.features.cricketGridStatusEffects.rowWave, false);
  assert.equal(config.features.cricketGridStatusEffects.intensity, "subtle");
  assert.equal(config.features.cricketGridStatusEffects.colorTheme, "standard");
  assert.equal(config.features.cricketGridStatusEffects.pressureOverlay, false);
  assert.equal(config.features.dartboardMarkerHighlight.effect, "size-pulse");
  assert.equal(config.features.dartboardMarkerHighlight.opacityPercent, 100);
  assert.equal(config.features.dartboardMarkerHighlight.outline, "weiss");
  assert.equal(config.features.dartMarkerReplacer.hideOriginalMarkers, true);
  assert.equal(config.features.dartMarkerReplacer.enableWobble, true);
  assert.equal(config.features.dartMarkerReplacer.sizePercent, 120);
  assert.equal(config.features.dartMarkerReplacer.design, "germangiant");
  assert.equal(config.features.dartMarkerReplacer.impactStyle, "dramatic");
  assert.equal(config.features.takeOutDartsAlert.imageSize, "large");
  assert.equal(config.features.singleBullHitSound.volume, 0.9);
  assert.equal(config.features.turnScoreCounter.durationMs, 1000);
  assert.equal(config.features.turnScoreCounter.countEffect, "smooth-count");
  assert.equal(config.features.turnScoreCounter.flashOnChange, false);
  assert.equal(config.features.x01RemainingScoreBar.colorTheme, "gradient-by-progress");
  assert.equal(config.features.x01RemainingScoreBar.barSize, "breit");
  assert.equal(config.features.x01RemainingScoreBar.effect, "previous-score-trail");
  assert.equal(config.features.botBoardStyle.scope, "all-match-boards");
  assert.equal(config.features.themes.globalBackground.enabled, false);
  assert.equal(config.features.themes.globalTypography.enabled, false);
  assert.equal(config.features.themes.globalTypography.fontPreset, "aldrich");
  assert.deepEqual(config.features.themes.globalTypography.applyTo, ["scores", "throws", "names"]);
  assert.equal(config.features.turnDartDisplay.turnDartStyle, "image");
  assert.equal(config.features.turnDartDisplay.turnDartSizePercent, 135);
  assert.equal(
    config.features.themes.globalBackground.backgroundImageDataUrl,
    "data:image/png;base64,GGGG"
  );
  assert.equal(
    config.features.turnDartDisplay.turnDartImageDataUrl,
    "data:image/png;base64,DDDD"
  );
  assert.equal(
    config.features.turnDartDisplay.turnDartDesignerImageDataUrl,
    "data:image/webp;base64,EEEE"
  );
  assert.deepEqual(
    config.features.turnDartDisplay.turnDartDesignerConfig,
    TURN_DART_DESIGNER_CONFIG
  );
  assert.equal(config.features.themes.x01, undefined);
});

test("createRuntimeConfig removes retired game theme configs", () => {
  const config = createRuntimeConfig({
    featureToggles: { "themes.x01TwoPlayer": true },
    features: { themes: { x01TwoPlayer: { enabled: true, showAvg: false } } },
  }).getNormalized();
  assert.equal(config.featureToggles["themes.x01TwoPlayer"], undefined);
  assert.equal(config.features.themes.x01TwoPlayer, undefined);
});

test("createRuntimeConfig normalizes wave-2 feature options", () => {
  const runtimeConfig = createRuntimeConfig({
    features: {
      checkoutTargetHighlights: {
        visualPreset: "SIGNAL",
        segmentStyle: "SURFACE-ONLY",
        effect: "GLOW",
        singleRing: "INNER",
        targetSelectionMode: "ALL",
      },
      tvBoardZoom: {
        zoomLevel: "2.15",
        zoomSpeed: "SCHNELL",
        checkoutZoomTarget: "ROUTE-FIRST",
        t20SetupZoomEnabled: "false",
      },
      checkoutSuggestionStyles: {
        style: "STRIPE",
        labelText: "finish",
        colorNumbers: "true",
      },
      avgTrendArrow: {
        durationMs: "500",
        size: "gro" + "\u00df",
      },
      specialHitHighlights: {
        colorTheme: "EMBER-RUSH",
        animationStyle: "CHARGE-RELEASE",
      },
      cricketTargetHighlighter: {
        showOpenTargets: "false",
        showDeadTargets: "false",
        irrelevantBoardDimStyle: "MASK",
        dimIrrelevantBoardTargets: "false",
        colorTheme: "HIGH-CONTRAST",
        intensity: "STRONG",
      },
      cricketGridStatusEffects: {
        rowWave: "false",
        badgeBeacon: "true",
        markProgress: "false",
        threatEdge: "true",
        scoringLane: "false",
        deadRowCollapse: "true",
        deltaChips: "false",
        hitSpark: "true",
        roundTransitionWipe: "false",
        opponentPressureOverlay: "true",
        colorTheme: "HIGH-CONTRAST",
        intensity: "STRONG",
      },
      dartboardMarkerHighlight: {
        size: "9",
        color: "rgb(248, 113, 113)",
        effect: "PULSE",
        opacityPercent: "65",
        outline: "SCHWARZ",
      },
      dartMarkerReplacer: {
        design: "YELLOW",
        animateDarts: "false",
        sizePercent: "115",
        hideOriginalMarkers: "true",
        enableShadow: "false",
        enableWobble: "false",
        flightSpeed: "CINEMATIC",
      },
      takeOutDartsAlert: {
        imageSize: "LARGE",
        pulseAnimation: "false",
        pulseScale: "1.08",
      },
      singleBullHitSound: {
        volume: "0.75",
        cooldownMs: "1000",
        pollIntervalMs: "1200",
      },
      turnScoreCounter: {
        durationMs: "1000",
        countEffect: "ODOMETER",
        flashOnChange: "false",
        flashMode: "PERMANENT",
      },
      x01RemainingScoreBar: {
        colorTheme: "ICE-CIRCUIT",
        thresholdColorMode: "TRAFFIC-LIGHT",
        barSize: "EXTRABREIT",
        effect: "GLASS-CHARGE",
      },
      themes: {
        globalTypography: {
          enabled: "true",
          fontPreset: "fragment-mono",
          applyTo: "scores-and-names",
          accentColor: "#abc",
          scoreColor: "#123456",
          secondaryTextColor: "#fed",
          throwLabelColor: "#0F0f0f",
          activePlayerTintIntensity: "20",
          backgroundDisplayMode: "tile",
          backgroundOpacity: "70",
          playerFieldTransparency: "45",
          backgroundImageDataUrl: "data:image/png;base64,GGGG",
          backgroundAssetKey: "matrix",
          turnDartStyle: "GRADIENT",
          turnDartTextTemplate: "Wurf #",
          turnDartColor: "#def",
          turnDartGradientColor: "#123456",
          turnDartSizePercent: "135",
          turnDartImageDataUrl: "data:image/png;base64,DDDD",
        },
        x01: {
          showAvg: "false",
          backgroundDisplayMode: "FIT",
          backgroundOpacity: "40",
          playerFieldTransparency: "30",
          backgroundImageDataUrl: "data:image/png;base64,AAAA",
        },
        shanghai: {
          showAvg: "0",
          backgroundDisplayMode: "tile",
          backgroundOpacity: "70",
          playerFieldTransparency: "45",
          backgroundImageDataUrl: "invalid-url",
        },
        bermuda: {
          backgroundDisplayMode: "stretch",
          backgroundOpacity: "55",
          playerFieldTransparency: "15",
        },
        cricket: {
          showAvg: "true",
          backgroundDisplayMode: "center",
          backgroundOpacity: "85",
          playerFieldTransparency: "5",
        },
        bullOff: {
          contrastPreset: "HIGH",
          backgroundDisplayMode: "fill",
          backgroundOpacity: "25",
          playerFieldTransparency: "10",
        },
      },
    },
  });

  assert.equal(runtimeConfig.getFeatureConfig("checkoutTargetHighlights").visualPreset, "fast-blink");
  assert.equal(runtimeConfig.getFeatureConfig("checkoutTargetHighlights").segmentStyle, "surface-only");
  assert.equal(runtimeConfig.getFeatureConfig("checkoutTargetHighlights").singleRing, "both");
  assert.equal(runtimeConfig.getFeatureConfig("checkoutTargetHighlights").targetSelectionMode, "all");
  assert.equal(runtimeConfig.getFeatureConfig("tvBoardZoom").zoomLevel, 2.15);
  assert.equal(runtimeConfig.getFeatureConfig("tvBoardZoom").zoomSpeed, "schnell");
  assert.equal(runtimeConfig.getFeatureConfig("tvBoardZoom").checkoutZoomTarget, "route-first");
  assert.equal(runtimeConfig.getFeatureConfig("tvBoardZoom").t20SetupZoomEnabled, false);
  assert.equal(runtimeConfig.getFeatureConfig("checkoutSuggestionStyles").style, "stripe");
  assert.equal(runtimeConfig.getFeatureConfig("checkoutSuggestionStyles").labelText, "FINISH");
  assert.equal(runtimeConfig.getFeatureConfig("checkoutSuggestionStyles").colorNumbers, true);
  assert.equal(runtimeConfig.getFeatureConfig("avgTrendArrow").durationMs, 500);
  assert.equal(runtimeConfig.getFeatureConfig("avgTrendArrow").size, "gross");
  assert.equal(runtimeConfig.getFeatureConfig("specialHitHighlights").colorTheme, "ember-rush");
  assert.equal(
    runtimeConfig.getFeatureConfig("specialHitHighlights").animationStyle,
    "pop-hit"
  );
  assert.equal(runtimeConfig.getFeatureConfig("cricketTargetHighlighter").showOpenObjectives, false);
  assert.equal(runtimeConfig.getFeatureConfig("cricketTargetHighlighter").showDeadObjectives, false);
  assert.equal(runtimeConfig.getFeatureConfig("cricketTargetHighlighter").irrelevantBoardDimStyle, "mask");
  assert.equal(
    runtimeConfig.getFeatureConfig("cricketTargetHighlighter").dimIrrelevantBoardTargets,
    true
  );
  assert.equal(runtimeConfig.getFeatureConfig("cricketTargetHighlighter").colorTheme, "high-contrast");
  assert.equal(runtimeConfig.getFeatureConfig("cricketTargetHighlighter").intensity, "strong");
  assert.equal(runtimeConfig.getFeatureConfig("cricketGridStatusEffects").rowWave, false);
  assert.equal(runtimeConfig.getFeatureConfig("cricketGridStatusEffects").badgeBeacon, true);
  assert.equal(runtimeConfig.getFeatureConfig("cricketGridStatusEffects").markProgress, false);
  assert.equal(runtimeConfig.getFeatureConfig("cricketGridStatusEffects").pressureEdge, true);
  assert.equal(runtimeConfig.getFeatureConfig("cricketGridStatusEffects").scoringStripe, false);
  assert.equal(runtimeConfig.getFeatureConfig("cricketGridStatusEffects").deadRowMuted, true);
  assert.equal(runtimeConfig.getFeatureConfig("cricketGridStatusEffects").pressureOverlay, true);
  assert.equal(runtimeConfig.getFeatureConfig("cricketGridStatusEffects").colorTheme, "high-contrast");
  assert.equal(runtimeConfig.getFeatureConfig("cricketGridStatusEffects").intensity, "strong");
  assert.equal(runtimeConfig.getFeatureConfig("dartboardMarkerHighlight").size, 9);
  assert.equal(
    runtimeConfig.getFeatureConfig("dartboardMarkerHighlight").color,
    "rgb(248, 113, 113)"
  );
  assert.equal(runtimeConfig.getFeatureConfig("dartboardMarkerHighlight").effect, "size-pulse");
  assert.equal(runtimeConfig.getFeatureConfig("dartboardMarkerHighlight").opacityPercent, 65);
  assert.equal(runtimeConfig.getFeatureConfig("dartboardMarkerHighlight").outline, "schwarz");
  assert.equal(runtimeConfig.getFeatureConfig("dartMarkerReplacer").design, "yellow");
  assert.equal(runtimeConfig.getFeatureConfig("dartMarkerReplacer").animateDarts, false);
  assert.equal(runtimeConfig.getFeatureConfig("dartMarkerReplacer").sizePercent, 138);
  assert.equal(runtimeConfig.getFeatureConfig("dartMarkerReplacer").hideOriginalMarkers, true);
  assert.equal(runtimeConfig.getFeatureConfig("dartMarkerReplacer").enableShadow, false);
  assert.equal(runtimeConfig.getFeatureConfig("dartMarkerReplacer").enableWobble, false);
  assert.equal(runtimeConfig.getFeatureConfig("dartMarkerReplacer").flightSpeed, "cinematic");
  assert.equal(runtimeConfig.getFeatureConfig("takeOutDartsAlert").imageSize, "large");
  assert.equal(runtimeConfig.getFeatureConfig("takeOutDartsAlert").pulseAnimation, false);
  assert.equal(runtimeConfig.getFeatureConfig("takeOutDartsAlert").pulseScale, 1.08);
  assert.equal(runtimeConfig.getFeatureConfig("singleBullHitSound").volume, 0.75);
  assert.equal(runtimeConfig.getFeatureConfig("singleBullHitSound").cooldownMs, 1000);
  assert.equal(runtimeConfig.getFeatureConfig("singleBullHitSound").pollIntervalMs, 1200);
  assert.equal(runtimeConfig.getFeatureConfig("turnScoreCounter").durationMs, 1000);
  assert.equal(runtimeConfig.getFeatureConfig("turnScoreCounter").countEffect, "rolling-digits");
  assert.equal(runtimeConfig.getFeatureConfig("turnScoreCounter").flashOnChange, false);
  assert.equal(runtimeConfig.getFeatureConfig("turnScoreCounter").flashMode, "permanent");
  assert.equal(runtimeConfig.getFeatureConfig("x01RemainingScoreBar").colorTheme, "ice-circuit");
  assert.equal(runtimeConfig.getFeatureConfig("x01RemainingScoreBar").barSize, "extrabreit");
  assert.equal(runtimeConfig.getFeatureConfig("x01RemainingScoreBar").effect, "glass-light-sweep");
  assert.equal(runtimeConfig.getFeatureConfig("themes.globalTypography").enabled, true);
  assert.equal(runtimeConfig.getFeatureConfig("themes.globalTypography").fontPreset, "fragment-mono");
  assert.deepEqual(runtimeConfig.getFeatureConfig("themes.globalTypography").applyTo, ["scores", "names"]);
  assert.equal(runtimeConfig.getFeatureConfig("themes.globalTypography").accentColor, "#AABBCC");
  assert.equal(runtimeConfig.getFeatureConfig("themes.globalTypography").scoreColor, "#123456");
  assert.equal(
    runtimeConfig.getFeatureConfig("themes.globalTypography").secondaryTextColor,
    "#FFEEDD"
  );
  assert.equal(
    runtimeConfig.getFeatureConfig("themes.globalTypography").throwLabelColor,
    "#0F0F0F"
  );
  assert.equal(
    runtimeConfig.getFeatureConfig("themes.globalTypography").activePlayerTintIntensity,
    20
  );
  assert.equal(
    runtimeConfig.getFeatureConfig("themes.globalBackground").backgroundDisplayMode,
    "tile"
  );
  assert.equal(runtimeConfig.getFeatureConfig("themes.globalBackground").backgroundOpacity, 70);
  assert.equal(
    runtimeConfig.getFeatureConfig("themes.globalBackground").playerFieldTransparency,
    45
  );
  assert.equal(
    runtimeConfig.getFeatureConfig("themes.globalBackground").backgroundImageDataUrl,
    "data:image/png;base64,GGGG"
  );
  assert.equal(
    runtimeConfig.getFeatureConfig("themes.globalBackground").backgroundAssetKey,
    "matrix"
  );
  assert.equal(runtimeConfig.getFeatureConfig("turnDartDisplay").turnDartStyle, "gradient");
  assert.equal(
    runtimeConfig.getFeatureConfig("turnDartDisplay").turnDartTextTemplate,
    "Wurf #"
  );
  assert.equal(runtimeConfig.getFeatureConfig("turnDartDisplay").turnDartColor, "#DDEEFF");
  assert.equal(
    runtimeConfig.getFeatureConfig("turnDartDisplay").turnDartGradientColor,
    "#123456"
  );
  assert.equal(runtimeConfig.getFeatureConfig("turnDartDisplay").turnDartSizePercent, 135);
  assert.equal(
    runtimeConfig.getFeatureConfig("turnDartDisplay").turnDartImageDataUrl,
    "data:image/png;base64,DDDD"
  );
  assert.equal(runtimeConfig.getNormalized().features.themes.x01, undefined);
});

test("createRuntimeConfig migrates legacy tv-board-zoom levels to the matching reduced level", () => {
  const mappings = [
    [2.35, 1.35],
    [2.75, 1.75],
    [3.15, 2.15],
  ];

  mappings.forEach(([legacyLevel, expectedLevel]) => {
    const runtimeConfig = createRuntimeConfig({
      features: { tvBoardZoom: { zoomLevel: legacyLevel } },
    });
    assert.equal(runtimeConfig.getFeatureConfig("tvBoardZoom").zoomLevel, expectedLevel);
  });
});

test("createRuntimeConfig normalizes turn-score-counter speed presets and legacy durations", () => {
  assert.equal(
    createRuntimeConfig({ features: { turnScoreCounter: { durationMs: 260 } } })
      .getFeatureConfig("turnScoreCounter")
      .durationMs,
    1000
  );
  assert.equal(
    createRuntimeConfig({ features: { turnScoreCounter: { durationMs: 416 } } })
      .getFeatureConfig("turnScoreCounter")
      .durationMs,
    1000
  );
  assert.equal(
    createRuntimeConfig({ features: { turnScoreCounter: { durationMs: 650 } } })
      .getFeatureConfig("turnScoreCounter")
      .durationMs,
    1000
  );
  assert.equal(
    createRuntimeConfig({ features: { turnScoreCounter: { durationMs: 1300 } } })
      .getFeatureConfig("turnScoreCounter")
      .durationMs,
    1000
  );
  assert.equal(
    createRuntimeConfig({ features: { turnScoreCounter: { durationMs: 1000 } } })
      .getFeatureConfig("turnScoreCounter")
      .durationMs,
    1000
  );
  assert.equal(
    createRuntimeConfig({ features: { turnScoreCounter: { durationMs: 2000 } } })
      .getFeatureConfig("turnScoreCounter")
      .durationMs,
    3000
  );
  assert.equal(
    createRuntimeConfig({ features: { turnScoreCounter: { durationMs: 1400 } } })
      .getFeatureConfig("turnScoreCounter")
      .durationMs,
    5000
  );
  assert.equal(
    createRuntimeConfig({ features: { turnScoreCounter: { durationMs: 3000 } } })
      .getFeatureConfig("turnScoreCounter")
      .durationMs,
    3000
  );
  assert.equal(
    createRuntimeConfig({ features: { turnScoreCounter: { durationMs: 2250 } } })
      .getFeatureConfig("turnScoreCounter")
      .durationMs,
    5000
  );
  assert.equal(
    createRuntimeConfig({ features: { turnScoreCounter: { durationMs: "nope" } } })
      .getFeatureConfig("turnScoreCounter")
      .durationMs,
    3000
  );
});

test("createRuntimeConfig maps legacy checkout-target-highlights effects to visual presets", () => {
  const steadyConfig = createRuntimeConfig({
    features: {
      checkoutTargetHighlights: {
        effect: "GLOW",
      },
    },
  });
  const signalConfig = createRuntimeConfig({
    features: {
      checkoutTargetHighlights: {
        effect: "blink",
      },
    },
  });

  assert.equal(steadyConfig.getFeatureConfig("checkoutTargetHighlights").visualPreset, "slow-glow");
  assert.equal(signalConfig.getFeatureConfig("checkoutTargetHighlights").visualPreset, "fast-blink");
});

test("normalized feature configs expose a boolean debug flag for every registered script", () => {
  const runtimeConfig = createRuntimeConfig();

  defaultFeatureDefinitions.forEach((definition) => {
    if (definition.configKey === "themes.globalPresets") {
      return;
    }
    const normalizedFeatureConfig = runtimeConfig.getFeatureConfig(definition.configKey);
    assert.equal(
      typeof normalizedFeatureConfig.debug,
      "boolean",
      `missing debug boolean for ${definition.configKey}`
    );
  });
});

test("special-hit-highlights falls back to defaults for invalid theme/style values", () => {
  const runtimeConfig = createRuntimeConfig({
    features: {
      specialHitHighlights: {
        colorTheme: "invalid-theme",
        animationStyle: "invalid-animation",
      },
    },
  });

  assert.equal(runtimeConfig.getFeatureConfig("specialHitHighlights").colorTheme, "kind-signal");
  assert.equal(
    runtimeConfig.getFeatureConfig("specialHitHighlights").animationStyle,
    "pop-hit"
  );
});

test("special-hit-highlights keeps default kind-signal when only legacy hitColorMode is provided", () => {
  const runtimeConfig = createRuntimeConfig({
    features: {
      specialHitHighlights: {
        hitColorMode: "theme-presets",
      },
    },
  });

  assert.equal(runtimeConfig.getFeatureConfig("specialHitHighlights").colorTheme, "kind-signal");
});

test("createRuntimeConfig migrates supported legacy keys and drops removed feature keys", () => {
  const runtimeConfig = createRuntimeConfig({
    featureToggles: {
      checkoutScorePulse: true,
      checkoutScoreHighlight: false,
      turnStartSweep: true,
      winnerFireworks: true,
    },
    features: {
      checkoutScorePulse: {
        enabled: true,
        effect: "blink",
        colorTheme: "56,189,248",
      },
      checkoutScoreHighlight: {
        effect: "glow-only",
      },
      turnPointsCount: {
        enabled: true,
        countEffect: "odometer",
      },
      turnStartSweep: {
        durationMs: 620,
      },
      winnerFireworks: {
        style: "cannon",
      },
    },
  });
  const normalized = runtimeConfig.getNormalized();

  assert.equal(runtimeConfig.isFeatureEnabled("checkoutScorePulse"), false);
  assert.equal(runtimeConfig.isFeatureEnabled("winnerFireworks"), false);
  assert.equal(normalized.features.checkoutScorePulse, undefined);
  assert.equal(normalized.features.turnPointsCount, undefined);
  assert.equal(normalized.features.turnStartSweep, undefined);
  assert.equal(normalized.features.winnerFireworks, undefined);
  assert.equal(normalized.featureToggles.checkoutScorePulse, undefined);
  assert.equal(normalized.featureToggles.turnStartSweep, undefined);
  assert.equal(normalized.featureToggles.winnerFireworks, undefined);
  assert.equal(normalized.features.checkoutScoreHighlight.enabled, true);
  assert.equal(normalized.features.checkoutScoreHighlight.effect, "glow-only");
  assert.equal(normalized.features.checkoutScoreHighlight.colorTheme, "56, 189, 248");
  assert.equal(normalized.features.turnScoreCounter.enabled, true);
  assert.equal(normalized.features.turnScoreCounter.countEffect, "rolling-digits");
  assert.equal(normalized.features.activePlayerSweep, undefined);
  assert.equal(normalized.features.winnerCelebrationEffect, undefined);
});

test("special-hit-highlights maps retired animation styles to one-shot replacements", () => {
  const pulseConfig = createRuntimeConfig({
    features: {
      specialHitHighlights: {
        animationStyle: "neon-pulse",
      },
    },
  });
  const turnConfig = createRuntimeConfig({
    features: {
      specialHitHighlights: {
        animationStyle: "flip-edge",
      },
    },
  });

  assert.equal(pulseConfig.getFeatureConfig("specialHitHighlights").animationStyle, "glow-pop");
  assert.equal(turnConfig.getFeatureConfig("specialHitHighlights").animationStyle, "flip-spin");
});

test("cricket highlighter dim style supports enum values and legacy boolean mapping", () => {
  const defaults = createRuntimeConfig();
  assert.equal(defaults.getFeatureConfig("cricketTargetHighlighter").irrelevantBoardDimStyle, "smoke");
  assert.equal(defaults.getFeatureConfig("cricketTargetHighlighter").dimIrrelevantBoardTargets, true);

  const explicitOff = createRuntimeConfig({
    features: {
      cricketTargetHighlighter: {
        irrelevantBoardDimStyle: "off",
      },
    },
  });
  assert.equal(explicitOff.getFeatureConfig("cricketTargetHighlighter").irrelevantBoardDimStyle, "off");
  assert.equal(explicitOff.getFeatureConfig("cricketTargetHighlighter").dimIrrelevantBoardTargets, false);

  const invalidStyle = createRuntimeConfig({
    features: {
      cricketTargetHighlighter: {
        irrelevantBoardDimStyle: "unknown-style",
      },
    },
  });
  assert.equal(invalidStyle.getFeatureConfig("cricketTargetHighlighter").irrelevantBoardDimStyle, "smoke");
  assert.equal(invalidStyle.getFeatureConfig("cricketTargetHighlighter").dimIrrelevantBoardTargets, true);

  const legacyDisabled = createRuntimeConfig({
    features: {
      cricketTargetHighlighter: {
        dimIrrelevantBoardTargets: false,
      },
    },
  });
  assert.equal(legacyDisabled.getFeatureConfig("cricketTargetHighlighter").irrelevantBoardDimStyle, "off");
  assert.equal(legacyDisabled.getFeatureConfig("cricketTargetHighlighter").dimIrrelevantBoardTargets, false);

  const legacyEnabled = createRuntimeConfig({
    features: {
      cricketTargetHighlighter: {
        dimIrrelevantBoardTargets: true,
      },
    },
  });
  assert.equal(legacyEnabled.getFeatureConfig("cricketTargetHighlighter").irrelevantBoardDimStyle, "smoke");
  assert.equal(legacyEnabled.getFeatureConfig("cricketTargetHighlighter").dimIrrelevantBoardTargets, true);
});

test("runtime config removes retired game theme fields", () => {
  const runtimeConfig = createRuntimeConfig({
    features: {
      themes: {
        x01: {
          showAvg: false,
          retiredBackgroundFlag: "legacy-value",
        },
      },
    },
  });

  const normalized = runtimeConfig.getNormalized();
  assert.equal(normalized.features.themes.x01, undefined);
});

test("x01-remaining-score-bar falls back to thresholdColorMode when colorTheme is missing", () => {
  const runtimeConfig = createRuntimeConfig({
    features: {
      x01RemainingScoreBar: {
        colorTheme: "",
        thresholdColorMode: "danger-endgame",
      },
    },
  });

  assert.equal(runtimeConfig.getFeatureConfig("x01RemainingScoreBar").colorTheme, "danger-endgame");
});

test("x01-remaining-score-bar accepts the checkout-zone-blue design", () => {
  const runtimeConfig = createRuntimeConfig({
    features: {
      x01RemainingScoreBar: {
        colorTheme: "checkout-zone-blue",
      },
    },
  });

  assert.equal(
    runtimeConfig.getFeatureConfig("x01RemainingScoreBar").colorTheme,
    "checkout-zone-blue"
  );
});

test("x01-remaining-score-bar maps legacy effect keys to the reduced effect set", () => {
  const runtimeConfig = createRuntimeConfig({
    features: {
      x01RemainingScoreBar: {
        effect: "spark-trail",
      },
    },
  });

  assert.equal(runtimeConfig.getFeatureConfig("x01RemainingScoreBar").effect, "previous-score-trail");
});

test("x01-remaining-score-bar maps retired electric aliases to fast-signal-sweep", () => {
  const runtimeConfig = createRuntimeConfig({
    features: {
      x01RemainingScoreBar: {
        effect: "ELECTRIC-SURGE",
      },
    },
  });

  assert.equal(runtimeConfig.getFeatureConfig("x01RemainingScoreBar").effect, "fast-signal-sweep");
  const arcBurstConfig = createRuntimeConfig({
    features: {
      x01RemainingScoreBar: {
        effect: "arc-burst",
      },
    },
  });
  assert.equal(arcBurstConfig.getFeatureConfig("x01RemainingScoreBar").effect, "fast-signal-sweep");
});

test("special-hit-highlights accepts electric-jolt as animation style option", () => {
  const runtimeConfig = createRuntimeConfig({
    features: {
      specialHitHighlights: {
        animationStyle: "ELECTRIC-ARC",
      },
    },
  });

  assert.equal(runtimeConfig.getFeatureConfig("specialHitHighlights").animationStyle, "electric-jolt");
});

test("turn-score-counter maps legacy flashPermanent flag to permanent flash mode", () => {
  const runtimeConfig = createRuntimeConfig({
    features: {
      turnScoreCounter: {
        flashPermanent: true,
      },
    },
  });

  assert.equal(runtimeConfig.getFeatureConfig("turnScoreCounter").flashMode, "permanent");
});

test("x01-remaining-score-bar drops retired design preset fields from normalized config", () => {
  const runtimeConfig = createRuntimeConfig({
    features: {
      x01RemainingScoreBar: {
        designPreset: "liquid-glass",
        colorTheme: "checkout-focus",
      },
    },
  });

  const featureConfig = runtimeConfig.getFeatureConfig("x01RemainingScoreBar");
  assert.equal(Object.hasOwn(featureConfig, "designPreset"), false);

  const normalized = runtimeConfig.getNormalized();
  assert.equal(
    Object.hasOwn(normalized.features.x01RemainingScoreBar, "designPreset"),
    false
  );
});
