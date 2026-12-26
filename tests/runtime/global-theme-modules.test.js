import test from "node:test";
import assert from "node:assert/strict";

import { createRuntimeConfig } from "../../src/config/runtime-config.js";
import { createDomGuards } from "../../src/core/dom-guards.js";
import { createListenerRegistry } from "../../src/core/listener-registry.js";
import { createObserverRegistry } from "../../src/core/observer-registry.js";
import { mountThemeGlobalBackground } from "../../src/features/themes/global-background/index.js";
import { STYLE_ID as BACKGROUND_STYLE_ID } from "../../src/features/themes/global-background/style.js";
import { mountThemeGlobalTypography } from "../../src/features/themes/global-typography/index.js";
import {
  REMAINING_SCORE_SIZE_VAR,
  STYLE_ID as TYPOGRAPHY_STYLE_ID,
  buildThemeGlobalTypographyStyleText,
} from "../../src/features/themes/global-typography/style.js";
import { buildThemeVisualSettingsCss } from "../../src/features/themes/shared/theme-visuals.js";
import { maintainMatchStyleOrder } from "../../src/features/themes/shared/match-style-order.js";
import { mountTurnDartDisplay } from "../../src/features/turn-dart-display/index.js";
import {
  MODERN_TURN_DART_PLACEHOLDER_CLASS,
  MODERN_TURN_DART_ROW_CLASS,
  MODERN_TURN_DART_SURFACE_CLASS,
  TURN_DART_DISPLAY_STYLE_ID,
  buildTurnDartDisplayStyleText,
} from "../../src/features/turn-dart-display/style.js";
import { FakeDocument, FakeEvent, createFakeWindow } from "./fake-dom.js";
import { createModernX01Fixture } from "./modern-x01-fixture.js";

function createImmediateSchedulerFactory() {
  return (callback) => ({ schedule: callback, cancel() {} });
}

function mountContext(config, documentRef, windowRef) {
  return {
    config,
    documentRef,
    windowRef,
    domGuards: createDomGuards({ documentRef }),
    gameState: { subscribe() { return () => {}; } },
    registries: {
      observers: createObserverRegistry(),
      listeners: createListenerRegistry(),
    },
    helpers: { createRafScheduler: createImmediateSchedulerFactory() },
  };
}

test("theme overrides follow new host styles without repeatedly swapping owned styles", () => {
  const documentRef = new FakeDocument();
  const background = documentRef.createElement("style");
  background.id = "ad-ext-theme-global-background-style";
  const typography = documentRef.createElement("style");
  typography.id = "ad-ext-theme-global-typography-style";
  documentRef.head.appendChild(background);
  documentRef.head.appendChild(typography);
  maintainMatchStyleOrder(background);
  assert.deepEqual(documentRef.head.children, [background, typography]);
  const host = documentRef.createElement("link");
  host.setAttribute("rel", "stylesheet");
  documentRef.head.appendChild(host);
  maintainMatchStyleOrder(background);
  maintainMatchStyleOrder(typography);
  assert.deepEqual(documentRef.head.children, [host, background, typography]);
  for (let iteration = 0; iteration < 3; iteration++) {
    maintainMatchStyleOrder(background);
    maintainMatchStyleOrder(typography);
  }
  assert.deepEqual(documentRef.head.children, [host, background, typography]);
});

test("global background, typography and turn darts build isolated CSS", () => {
  const typographyCss = buildThemeGlobalTypographyStyleText({
    fontPreset: "fragment-mono",
    remainingScoreSize: "very-large",
    applyTo: ["scores", "names"],
    accentColor: "#9fdb58",
    scoreColor: "#f7f8fa",
    secondaryTextColor: "#d9e0ea",
    throwLabelColor: "#aab5c5",
    activePlayerTintIntensity: 20,
    turnDartStyle: "gradient",
  });
  assert.match(typographyCss, /Fragment\+Mono/);
  assert.match(typographyCss, /\.ad-ext-player-name/);
  assert.match(typographyCss, /ad-ext-player-active/);
  assert.match(
    typographyCss,
    /main \.overflow-clip\.bg-raspberry-slush-diagonal:has\(\.font-number\.overflow-hidden\)/
  );
  assert.doesNotMatch(
    typographyCss,
    /main \.overflow-clip:has\(\.bg-mono-white\.rounded-full\)/
  );
  assert.match(typographyCss, /color: #F7F8FA !important/);
  assert.match(typographyCss, /color: #D9E0EA !important/);
  assert.match(typographyCss, /color: #AAB5C5 !important/);
  assert.match(typographyCss, /background-color: #9FDB58 !important/);
  assert.doesNotMatch(typographyCss, /img\[alt="Dart"\]/);
  assert.match(typographyCss, new RegExp(`${REMAINING_SCORE_SIZE_VAR}: clamp\\(`));
  assert.match(
    typographyCss,
    /main \.overflow-clip:has\(\.font-number\.overflow-hidden\) \.font-number\.overflow-hidden/
  );
  assert.doesNotMatch(typographyCss, /\.text-6xl/);

  const backgroundCss = buildThemeVisualSettingsCss({
    backgroundOpacity: 20,
    playerFieldTransparency: 10,
  });
  assert.match(backgroundCss, /main \.overflow-clip:has\(\.font-number\.overflow-hidden\)/);
  assert.doesNotMatch(backgroundCss, /:has\(\[role="button"\]\)/);
  assert.match(backgroundCss, /main \.grid > \.relative\.isolate\.overflow-hidden/);
  assert.match(backgroundCss, /background: rgba\(8, 12, 24, 0\.900\) !important/);

  const dartCss = buildTurnDartDisplayStyleText({
    turnDartStyle: "gradient",
    turnDartColor: "#22c55e",
    turnDartGradientColor: "#ef4444",
    turnDartSizePercent: 135,
    turnDartShineEnabled: true,
  });
  assert.match(dartCss, /img\[alt="Dart"\]/);
  const encodedTurnDartSvg = dartCss.match(/data:image\/svg\+xml,([^")]+)/)?.[1] || "";
  assert.match(decodeURIComponent(encodedTurnDartSvg), /stop-color="#22C55E"/);
  assert.doesNotMatch(dartCss, /font-family: "Fragment Mono"/);

  const designerDartCss = buildTurnDartDisplayStyleText({
    turnDartStyle: "designer",
    turnDartDesignerImageDataUrl: "data:image/webp;base64,QUJDRA==",
    turnDartSizePercent: 115,
    turnDartShineEnabled: false,
  });
  assert.match(designerDartCss, /data:image\/webp;base64,QUJDRA==/);
  assert.match(designerDartCss, /background-size: contain !important/);
  assert.match(designerDartCss, /filter: none !important/);
});

test("global typography keeps modern match font scopes independent", () => {
  const buildScopeCss = (scope) => buildThemeGlobalTypographyStyleText({
    fontPreset: "fragment-mono",
    applyTo: [scope],
  });

  const scoresCss = buildScopeCss("scores");
  assert.match(scoresCss, /main \.overflow-clip \.font-number\.overflow-hidden/);
  assert.match(scoresCss, /main \.bg-surface-surface > \.font-number/);
  assert.doesNotMatch(scoresCss, /:first-child \.font-number/);
  assert.doesNotMatch(scoresCss, /main \.font-display/);

  const throwsCss = buildScopeCss("throws");
  assert.match(throwsCss, /main \.bg-surface-surface > :first-child \.font-number/);
  assert.match(throwsCss, /main \.text-checkout-suggestion/);
  assert.doesNotMatch(throwsCss, /\.font-number\.overflow-hidden/);
  assert.doesNotMatch(throwsCss, /main \.font-display/);

  const namesCss = buildScopeCss("names");
  assert.match(namesCss, /main \.font-display/);
  assert.doesNotMatch(namesCss, /\.font-number/);
  assert.doesNotMatch(namesCss, /\.text-checkout-suggestion/);
});

test("turn dart display replaces native modern inline darts without styling checkout hints", () => {
  const fixture = createModernX01Fixture({ throws: [], route: [] });
  const config = createRuntimeConfig({
    featureToggles: { turnDartDisplay: true },
    features: {
      turnDartDisplay: {
        enabled: true,
        turnDartStyle: "preset",
        turnDartAssetKey: "german-giant",
        turnDartSizePercent: 135,
        turnDartShineEnabled: true,
      },
    },
  });

  const cleanup = mountTurnDartDisplay(
    mountContext(config, fixture.documentRef, fixture.windowRef)
  );
  const styleText = String(
    fixture.documentRef.getElementById(TURN_DART_DISPLAY_STYLE_ID)?.textContent || ""
  );
  const placeholders = fixture.rows.map(({ row }) => {
    return Array.from(row.children).find((node) => node.getAttribute("aria-hidden") === "true");
  });

  assert.equal(fixture.turn.classList.contains(MODERN_TURN_DART_SURFACE_CLASS), true);
  fixture.rows.forEach(({ row }) => {
    assert.equal(row.classList.contains(MODERN_TURN_DART_ROW_CLASS), true);
  });
  placeholders.forEach((placeholder) => {
    assert.equal(placeholder.classList.contains(MODERN_TURN_DART_PLACEHOLDER_CLASS), true);
  });
  assert.match(styleText, new RegExp(`\\.${MODERN_TURN_DART_PLACEHOLDER_CLASS} > svg`));
  assert.match(styleText, /background-size: 96% auto !important/);
  assert.doesNotMatch(
    styleText,
    new RegExp(`\\.${MODERN_TURN_DART_PLACEHOLDER_CLASS} \\{[^}]*opacity: 1 !important`, "s")
  );
  assert.match(styleText, /\.text-checkout-suggestion, \.text-checkout-setup/);

  const originalPlaceholder = placeholders[0];
  const replacementPlaceholder = fixture.documentRef.createElement("span");
  replacementPlaceholder.setAttribute("aria-hidden", "true");
  originalPlaceholder.remove();
  fixture.rows[0].row.appendChild(replacementPlaceholder);
  fixture.documentRef.__mutationObservers[0].callback([
    {
      type: "childList",
      target: fixture.rows[0].row,
      addedNodes: [replacementPlaceholder],
      removedNodes: [originalPlaceholder],
    },
  ]);

  assert.equal(originalPlaceholder.classList.contains(MODERN_TURN_DART_PLACEHOLDER_CLASS), false);
  assert.equal(
    replacementPlaceholder.classList.contains(MODERN_TURN_DART_PLACEHOLDER_CLASS),
    true
  );
  placeholders[0] = replacementPlaceholder;

  cleanup();
  assert.equal(fixture.turn.classList.contains(MODERN_TURN_DART_SURFACE_CLASS), false);
  fixture.rows.forEach(({ row }) => {
    assert.equal(row.classList.contains(MODERN_TURN_DART_ROW_CLASS), false);
  });
  placeholders.forEach((placeholder) => {
    assert.equal(placeholder.classList.contains(MODERN_TURN_DART_PLACEHOLDER_CLASS), false);
  });
  assert.equal(fixture.documentRef.getElementById(TURN_DART_DISPLAY_STYLE_ID), null);
});

test("remaining score size profiles are responsive, score-only and auto stays native", () => {
  const autoCss = buildThemeGlobalTypographyStyleText({
    fontPreset: "system",
    applyTo: ["scores"],
    remainingScoreSize: "auto",
  });
  assert.doesNotMatch(autoCss, new RegExp(REMAINING_SCORE_SIZE_VAR));
  assert.doesNotMatch(autoCss, /container-type: inline-size/);

  for (const profile of ["small", "standard", "large", "very-large"]) {
    const css = buildThemeGlobalTypographyStyleText({
      fontPreset: "system",
      applyTo: ["names"],
      remainingScoreSize: profile,
    });
    assert.match(css, /clamp\([^;]+cqi[^;]+dvh[^;]+\)/, profile);
    assert.match(css, /\.ad-ext-player-score/, profile);
    assert.match(css, /\.font-number\.overflow-hidden/, profile);
    assert.match(css, /font-size: calc\(var\(--ad-ext-theme-remaining-score-font-size\) \* var\(--adx-text-scale, 1\)\) !important/, profile);
    assert.doesNotMatch(css, /\.ad-ext-player-name[^}]+font-size/s, profile);
    assert.doesNotMatch(css, /\.ad-ext-turn-points[^}]+font-size/s, profile);
  }
});

test("player name and throw sizes scale via zoom and stay native at 100", () => {
  const nativeCss = buildThemeGlobalTypographyStyleText({
    fontPreset: "system",
    applyTo: ["scores"],
    playerNameSize: 100,
    throwScoreSize: 100,
  });
  assert.doesNotMatch(nativeCss, /zoom:/);

  const scaledCss = buildThemeGlobalTypographyStyleText({
    fontPreset: "system",
    applyTo: ["scores"],
    playerNameSize: 120,
    throwScoreSize: 85,
  });
  assert.match(scaledCss, /main \.font-display[^}]*zoom: 1\.2 !important/s);
  assert.match(scaledCss, /main \.bg-surface-surface > :first-child \.font-number[^}]*zoom: 0\.85 !important/s);
  assert.doesNotMatch(scaledCss, /\.font-number \*/);
});

test("global typography updates remaining score size at runtime and restores auto", () => {
  const documentRef = new FakeDocument();
  const windowRef = createFakeWindow({
    documentRef,
    href: "https://play.autodarts.com/matches/test",
  });
  const config = createRuntimeConfig({
    featureToggles: { "themes.globalTypography": true },
    features: {
      themes: {
        globalTypography: {
          enabled: true,
          fontPreset: "system",
          remainingScoreSize: "very-large",
        },
      },
    },
  });
  const cleanup = mountThemeGlobalTypography(mountContext(config, documentRef, windowRef));
  const styleNode = documentRef.getElementById(TYPOGRAPHY_STYLE_ID);
  assert.match(String(styleNode?.textContent || ""), /min\(34cqi, 14dvh\)/);

  config.update({ features: { themes: { globalTypography: { remainingScoreSize: "small" } } } });
  windowRef.dispatchEvent(new FakeEvent("resize", { bubbles: false, target: windowRef }));
  assert.match(String(styleNode?.textContent || ""), /min\(22cqi, 8dvh\)/);

  config.update({ features: { themes: { globalTypography: { remainingScoreSize: "auto" } } } });
  windowRef.dispatchEvent(new FakeEvent("resize", { bubbles: false, target: windowRef }));
  assert.doesNotMatch(String(styleNode?.textContent || ""), new RegExp(REMAINING_SCORE_SIZE_VAR));

  config.setFeatureEnabled("themes.globalTypography", false);
  windowRef.dispatchEvent(new FakeEvent("resize", { bubbles: false, target: windowRef }));
  assert.equal(documentRef.getElementById(TYPOGRAPHY_STYLE_ID), null);
  cleanup();
});

test("typography watchdog restores missing or replaced CSS without recreating active glow effects", () => {
  for (const glowMode of ["off", "pulse"]) {
    const f = createModernX01Fixture();
    const config = createRuntimeConfig({ features: { themes: { globalTypography: {
      enabled: true, fontPreset: "system", scoreColor: "#ABCDEF", glowMode, glowIntensity: 50,
    } } } });
    const ctx = mountContext(config, f.documentRef, f.windowRef);
    let health = null;
    const snapshot = { phase: "ready", generation: 1 };
    ctx.turnLifecycle = { refresh: () => snapshot, ensureCurrent: () => snapshot, register: () => () => {} };
    ctx.watchdog = { register(entry) { health = entry; return () => { health = null; }; } };
    const cleanup = mountThemeGlobalTypography(ctx);
    const expected = f.documentRef.getElementById(TYPOGRAPHY_STYLE_ID).textContent;
    const glow = f.card.querySelector(".ad-xconfig-player-glow");
    assert.equal(health.check(snapshot), true);

    f.documentRef.getElementById(TYPOGRAPHY_STYLE_ID).remove();
    assert.equal(health.check(snapshot), false);
    health.repair(snapshot);
    assert.equal(f.documentRef.getElementById(TYPOGRAPHY_STYLE_ID).textContent, expected);
    assert.equal(f.card.querySelector(".ad-xconfig-player-glow"), glow);

    f.documentRef.getElementById(TYPOGRAPHY_STYLE_ID).textContent = "/* replaced by another extension */";
    assert.equal(health.check(snapshot), false);
    health.repair(snapshot);
    assert.equal(health.check(snapshot), true);
    assert.equal(f.documentRef.getElementById(TYPOGRAPHY_STYLE_ID).textContent, expected);

    f.documentRef.getElementById(TYPOGRAPHY_STYLE_ID).remove();
    const wrongNode = f.node(f.documentRef.head, "div");
    wrongNode.id = TYPOGRAPHY_STYLE_ID;
    assert.equal(health.check(snapshot), false);
    health.repair(snapshot);
    assert.equal(f.documentRef.getElementById(TYPOGRAPHY_STYLE_ID).tagName.toLowerCase(), "style");
    assert.equal(health.check(snapshot), true);

    config.setFeatureEnabled("themes.globalTypography", false);
    health.repair(snapshot);
    assert.equal(f.documentRef.getElementById(TYPOGRAPHY_STYLE_ID), null);
    assert.equal(f.card.querySelector(".ad-xconfig-player-glow"), null);
    assert.equal(health.check(snapshot), true);
    cleanup();
    assert.equal(health, null);
  }
});

test("global modules mount independently on matches and clean up after a route change", () => {
  const documentRef = new FakeDocument();
  const windowRef = createFakeWindow({
    documentRef,
    href: "https://play.autodarts.com/matches/test",
  });
  const config = createRuntimeConfig({
    featureToggles: {
      "themes.globalBackground": true,
      "themes.globalTypography": false,
      turnDartDisplay: true,
    },
    features: {
      themes: {
        globalBackground: {
          enabled: true,
          backgroundImageDataUrl: "data:image/png;base64,AAAA",
        },
        globalTypography: { enabled: false },
      },
      turnDartDisplay: {
        enabled: true,
        turnDartStyle: "solid",
        turnDartColor: "#ffffff",
      },
    },
  });

  const cleanups = [
    mountThemeGlobalBackground(mountContext(config, documentRef, windowRef)),
    mountThemeGlobalTypography(mountContext(config, documentRef, windowRef)),
    mountTurnDartDisplay(mountContext(config, documentRef, windowRef)),
  ];
  assert.ok(documentRef.getElementById(BACKGROUND_STYLE_ID));
  assert.equal(documentRef.getElementById(TYPOGRAPHY_STYLE_ID), null);
  assert.ok(documentRef.getElementById(TURN_DART_DISPLAY_STYLE_ID));

  windowRef.history.pushState({}, "", "/lobbies");
  windowRef.dispatchEvent(new FakeEvent("popstate", { bubbles: false, target: windowRef }));
  assert.equal(documentRef.getElementById(BACKGROUND_STYLE_ID), null);
  assert.equal(documentRef.getElementById(TURN_DART_DISPLAY_STYLE_ID), null);

  cleanups.forEach((cleanup) => cleanup());
});
