import test from "node:test";
import assert from "node:assert/strict";

import { resolveFeatureCardPreview } from "../../src/features/xconfig-ui/feature-card-preview.js";
import { XCONFIG_SECTION_DEFINITIONS } from "../../src/features/xconfig-ui/sections.js";

// Features that intentionally have no screenshot preview. `resolveFeatureCardPreview`
// returns `url: ""` for them and the card renders its live content instead.
// Every other featureKey in XCONFIG_SECTION_DEFINITIONS must resolve a non-empty url.
const FEATURES_WITHOUT_PREVIEW_URL = new Set([
  // Cricket layout is rendered as a live cricket-table card, not a screenshot.
  "cricket-layout",
]);

const sectionFeatureKeys = XCONFIG_SECTION_DEFINITIONS.flatMap(
  (section) => section.featureKeys
);
const uniqueFeatureKeys = [...new Set(sectionFeatureKeys)];

test("section definitions expose unique feature keys", () => {
  assert.ok(uniqueFeatureKeys.length > 0);
  assert.equal(uniqueFeatureKeys.length, sectionFeatureKeys.length);
});

for (const featureKey of uniqueFeatureKeys) {
  test(`feature card preview resolves a url for ${featureKey}`, () => {
    const preview = resolveFeatureCardPreview({ featureKey });
    assert.ok(preview && typeof preview === "object", `preview for ${featureKey} must be an object`);
    if (FEATURES_WITHOUT_PREVIEW_URL.has(featureKey)) {
      assert.equal(
        preview.url,
        "",
        `${featureKey} is intentionally preview-less and must keep returning url: ""`
      );
      assert.equal(preview.kind, "cricket-table");
      return;
    }
    assert.equal(typeof preview.url, "string", `preview url for ${featureKey} must be a string`);
    assert.notEqual(
      preview.url.trim(),
      "",
      `preview url for ${featureKey} must not be empty`
    );
  });
}

test("browser-display reuses the theme-game-layout preview", () => {
  const browserDisplay = resolveFeatureCardPreview({ featureKey: "browser-display" });
  const themeGameLayout = resolveFeatureCardPreview({ featureKey: "theme-game-layout" });
  assert.notEqual(browserDisplay.url.trim(), "");
  assert.equal(browserDisplay.url, themeGameLayout.url);
});
