import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { XCONFIG_PREVIEW_ASSET_FILES } from "../../src/shared/xconfig-preview-assets.manifest.js";
import { xconfigDescriptors } from "../../src/features/xconfig-ui/descriptors.js";
import { groupPresentationDocumentation } from "../../src/features/xconfig-ui/presentation-groups.js";
import {
  buildModuleFinderSection,
  buildRecommendedDefaultsSection,
  buildXConfigOverviewSection,
  buildFeaturesDocSection,
  buildReadmeFeatureSection,
} from "../../src/features/xconfig-ui/copy.js";
import { createRecommendedFeatureConfig } from "../../src/config/feature-config-spec.js";
import { defaultFeatureDefinitions } from "../../src/features/feature-registry.js";
import { getXConfigSectionMeta } from "../../src/features/xconfig-ui/sections.js";

const readmePath = path.resolve(process.cwd(), "README.md");
const featuresDocPath = path.resolve(process.cwd(), "docs", "FEATURES.md");
const dartRuleModulesDocPath = path.resolve(process.cwd(), "docs", "DART-RULE-MODULES.md");
const dartRulesReferenceDocPath = path.resolve(process.cwd(), "docs", "DART-RULES-REFERENCE.md");
const dartRuleAuditDocPath = path.resolve(process.cwd(), "docs", "DART-RULE-AUDIT.md");
const architectureDocPath = path.resolve(process.cwd(), "docs", "TECHNICAL-ARCHITECTURE.md");
const migrationStatusDocPath = path.resolve(
  process.cwd(),
  "docs",
  "archive",
  "migration-v1",
  "MIGRATION-STATUS.md"
);
const releaseQaDocPath = path.resolve(
  process.cwd(),
  "docs",
  "archive",
  "migration-v1",
  "RELEASE-QA-REPORT.md"
);
const runtimeEntrypointsDocPath = path.resolve(process.cwd(), "docs", "RUNTIME-ENTRYPOINTS.md");
const performanceAuditDocPath = path.resolve(process.cwd(), "docs", "PERFORMANCE-AUDIT.md");
const deprecatedOverviewScreenshotPattern = /ad-xconfig\.png/;
const staleXConfigUiScreenshotPattern = /ad-xconfig-(?:themen|animationen|header)\.png/;
const mojibakePattern =
  /\u00C3\u00A4|\u00C3\u00B6|\u00C3\u00BC|\u00C3\u009F|\u00C3\u0084|\u00C3\u0096|\u00C3\u009C/;
const featureDefinitionByKey = new Map(
  defaultFeatureDefinitions.map((definition) => [definition.featureKey, definition])
);
const orderedFeatureEntries = groupPresentationDocumentation(xconfigDescriptors
  .map((descriptor) => ({
    descriptor,
    definition: featureDefinitionByKey.get(descriptor.featureKey) || null,
  }))
  .filter((entry) => entry.definition));
function resolveRecommendedConfig(featureKey) {
  const definition = featureDefinitionByKey.get(String(featureKey || "").trim());
  return definition?.configKey ? createRecommendedFeatureConfig(definition.configKey) : null;
}
const overviewCounts = {
  totalModules: orderedFeatureEntries.length,
  animationModules: orderedFeatureEntries.filter(
    ({ descriptor }) => getXConfigSectionMeta(descriptor.featureKey).sectionId !== "template"
  ).length,
  themeModules: orderedFeatureEntries.filter(
    ({ descriptor }) => getXConfigSectionMeta(descriptor.featureKey).sectionId === "template"
  ).length,
  themeImageLimit: "1,5 MiB",
};

function readText(filePath) {
  return readFileSync(filePath, "utf8").replaceAll("\r\n", "\n");
}

function escapeRegExp(text) {
  return String(text || "").replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}

test("README references the canonical userscript install target", () => {
  const readme = readText(readmePath);
  const badgeMatch = /\[!\[Installieren\]\([^)]+\)\]\(([^)]+)\)/.exec(readme);

  assert.ok(badgeMatch, "missing install badge target");
  assert.equal(
    badgeMatch[1],
    "https://github.com/thomasasen/autodarts-xconfig/releases/latest/download/autodarts-xconfig.user.js"
  );
  assert.doesNotMatch(badgeMatch[1], /autodarts-xconfig\.meta\.js/);
  assert.doesNotMatch(badgeMatch[1], /autodarts-xconfig-loader\.user\.js/);
  assert.doesNotMatch(readme, /\]\([^)]*autodarts-xconfig\.meta\.js[^)]*\)/);
  assert.match(readme, /autodarts-xconfig\.meta\.js[^\n]+automatische Update-Prüfung/);
});

test("README explains the real fresh-install profile without overwriting existing settings", () => {
  const readme = readText(readmePath);

  assert.match(readme, /wirklich frischen Installation[^\n]+Empfohlene Standards/);
  assert.match(readme, /ausgewogene Presets vorbereitet; alle Module bleiben zunächst ausgeschaltet/);
  assert.match(readme, /bestehende Konfiguration bleibt dagegen unverändert/);
  assert.doesNotMatch(readme, /Alle Themes sind zuerst ausgeschaltet/);
});

test("README screenshot paths exist in docs/screenshots", () => {
  const readme = readText(readmePath);
  const imageMatches = Array.from(readme.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g));

  assert.ok(imageMatches.length >= 8);

  imageMatches.forEach((match) => {
    if (/^(https?:|data:)/.test(match[1])) {
      return;
    }
    const screenshotPath = path.resolve(process.cwd(), match[1]);
    assert.equal(
      existsSync(screenshotPath),
      true,
      `missing screenshot: ${match[1]}`
    );
  });
});

test("README removes stale tab and header screenshots", () => {
  const readme = readText(readmePath);

  assert.doesNotMatch(readme, staleXConfigUiScreenshotPattern);
});

test("README and FEATURES no longer reference the deprecated AD xConfig overview screenshot", () => {
  const readme = readText(readmePath);
  const featuresDoc = readText(featuresDocPath);

  assert.doesNotMatch(readme, deprecatedOverviewScreenshotPattern);
  assert.doesNotMatch(featuresDoc, deprecatedOverviewScreenshotPattern);
});

test("xConfig presentation counts reflect grouped cards while registry descriptors remain stable", () => {
  assert.equal(xconfigDescriptors.length, 27);
  assert.equal(overviewCounts.totalModules, 22);
  assert.equal(overviewCounts.animationModules, 18);
  assert.equal(overviewCounts.themeModules, 4);
});

test("README and FEATURES share the generated xConfig overview copy", () => {
  const readme = readText(readmePath);
  const featuresDoc = readText(featuresDocPath);
  const readmeOverviewCopy = buildXConfigOverviewSection("Im Überblick", overviewCounts).trim();
  const featuresOverviewCopy = buildXConfigOverviewSection(
    "Hinweise zur Konfiguration",
    overviewCounts
  ).trim();

  assert.match(readme, new RegExp(escapeRegExp(readmeOverviewCopy)));
  assert.match(featuresDoc, new RegExp(escapeRegExp(featuresOverviewCopy)));
});

test("FEATURES contains the full generated recommended profile and README links to it", () => {
  const readme = readText(readmePath);
  const featuresDoc = readText(featuresDocPath);
  const recommendedDefaultsCopy = buildRecommendedDefaultsSection(
    "Empfohlene Standards",
    xconfigDescriptors,
    resolveRecommendedConfig
  ).trim();

  assert.match(readme, /docs\/FEATURES\.md#empfohlene-standards/);
  assert.doesNotMatch(readme, new RegExp(escapeRegExp(recommendedDefaultsCopy)));
  assert.match(featuresDoc, /<a id="empfohlene-standards"><\/a>/);
  assert.match(featuresDoc, new RegExp(escapeRegExp(recommendedDefaultsCopy)));
});

test("README and FEATURES keep beginner-facing German text free of mojibake", () => {
  const readme = readText(readmePath);
  const featuresDoc = readText(featuresDocPath);

  assert.doesNotMatch(readme, mojibakePattern);
  assert.doesNotMatch(featuresDoc, mojibakePattern);
  assert.match(readme, /Zurücksetzen/);
  assert.match(readme, /Neu prüfen/);
  assert.match(readme, /Änderungen/);
  assert.match(readme, /öffnest du/);
  assert.match(readme, /für/);
});

test("README contains a visible install badge", () => {
  const readme = readText(readmePath);

  assert.match(readme, /!\[Installieren\]\(https:\/\/img\.shields\.io\/badge\//);
});

test("README and FEATURES contain every stable xConfig module anchor", () => {
  const readme = readText(readmePath);
  const featuresDoc = readText(featuresDocPath);

  xconfigDescriptors.forEach((descriptor) => {
    const anchorIds = [descriptor.readmeAnchor, ...(descriptor.readmeAnchorAliases || [])];
    anchorIds.forEach((anchorId) => {
      const anchorPattern = new RegExp(`<a id="${escapeRegExp(anchorId)}"></a>`);
      assert.match(readme, anchorPattern, `missing README anchor ${anchorId}`);
      assert.match(featuresDoc, anchorPattern, `missing FEATURES anchor ${anchorId}`);
    });
  });
});

test("README contains the generated module finder with every module exactly once", () => {
  const readme = readText(readmePath);
  const expectedFinder = buildModuleFinderSection("Modul-Finder", orderedFeatureEntries).trim();

  assert.match(readme, new RegExp(escapeRegExp(expectedFinder)));
  orderedFeatureEntries.forEach(({ descriptor }) => {
    const linkPattern = new RegExp(
      String.raw`\]\(#${escapeRegExp(descriptor.readmeAnchor)}\)`,
      "g"
    );
    assert.equal(
      Array.from(expectedFinder.matchAll(linkPattern)).length,
      1,
      `module finder entry count for ${descriptor.featureKey}`
    );
  });
});

test("every xConfig field carries UI and docs descriptions", () => {
  xconfigDescriptors.forEach((descriptor) => {
    assert.ok(descriptor.description, `missing card description for ${descriptor.featureKey}`);
    descriptor.fields.forEach((field) => {
      const fieldId = field.key || field.action;
      assert.ok(field.description, `missing UI description for ${descriptor.featureKey}.${fieldId}`);
      assert.ok(
        field.docsDescription,
        `missing README description for ${descriptor.featureKey}.${fieldId}`
      );
      assert.ok(
        field.featuresDescription,
        `missing FEATURES description for ${descriptor.featureKey}.${fieldId}`
      );
    });
  });
});

test("every xConfig select option carries UI and docs descriptions", () => {
  xconfigDescriptors.forEach((descriptor) => {
    descriptor.fields
      .filter((field) => field.control === "select")
      .forEach((field) => {
        assert.ok(Array.isArray(field.options) && field.options.length > 0);
        field.options.forEach((option) => {
          const optionValue = String(option.value ?? "");
          const optionId = `${descriptor.featureKey}.${field.key}.${optionValue || "<empty>"}`;
          assert.ok(option.description, `missing UI option description for ${optionId}`);
          assert.ok(option.docsDescription, `missing README option description for ${optionId}`);
          assert.ok(option.featuresDescription, `missing FEATURES option description for ${optionId}`);
        });
      });
  });
});

test("README contains concise generated xConfig feature summaries", () => {
  const readme = readText(readmePath);

  orderedFeatureEntries.forEach(({ descriptor, definition }) => {
    assert.ok(definition, `missing feature definition for ${descriptor.featureKey}`);
    const expectedSection = buildReadmeFeatureSection(descriptor, definition).trim();
    assert.match(
      readme,
      new RegExp(escapeRegExp(expectedSection)),
      `README drift for ${descriptor.featureKey}`
    );
  });

  assert.doesNotMatch(readme, /\*\*Einstellungen einfach erklärt\*\*/);
  assert.ok(readme.split("\n").length < 700, "README exceeds the concise line budget");
});

test("Templates Global keeps font option details in FEATURES and out of the README summary", () => {
  const descriptor = xconfigDescriptors.find(
    (entry) => entry.featureKey === "theme-global-typography"
  );
  assert.ok(descriptor);
  const definition = featureDefinitionByKey.get("theme-global-typography");
  assert.ok(definition);

  const readmeSection = buildReadmeFeatureSection(descriptor, definition);
  const featuresSection = buildFeaturesDocSection(descriptor, definition);
  assert.doesNotMatch(readmeSection, /`Schriftart`:/);
  assert.doesNotMatch(readmeSection, /`Aldrich`:/);
  assert.match(featuresSection, /`Schriftart`:/);
  assert.match(featuresSection, /\s{2}- `Aldrich`:/);
  assert.match(featuresSection, /\s{2}- `Inconsolata`:/);
});

test("FEATURES doc screenshot paths exist in docs/screenshots", () => {
  const featuresDoc = readText(featuresDocPath);
  const imageMatches = Array.from(featuresDoc.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g));

  assert.ok(imageMatches.length >= 16);

  imageMatches.forEach((match) => {
    const screenshotPath = path.resolve(process.cwd(), "docs", match[1]);
    assert.equal(
      existsSync(screenshotPath),
      true,
      `missing screenshot in FEATURES.md: ${match[1]}`
    );
  });
});

test("FEATURES removes stale tab and header screenshots", () => {
  const featuresDoc = readText(featuresDocPath);

  assert.doesNotMatch(featuresDoc, staleXConfigUiScreenshotPattern);
});

test("FEATURES doc contains the generated xConfig feature sections and all setting explanations", () => {
  const featuresDoc = readText(featuresDocPath);

  orderedFeatureEntries.forEach(({ descriptor, definition }) => {
    assert.ok(definition, `missing feature definition for ${descriptor.featureKey}`);
    const expectedSection = buildFeaturesDocSection(descriptor, definition).trim();
    assert.match(
      featuresDoc,
      new RegExp(escapeRegExp(expectedSection)),
      `FEATURES drift for ${descriptor.featureKey}`
    );
  });
});

test("docs/screenshots contains no duplicate files by content hash", () => {
  const screenshotsDir = path.resolve(process.cwd(), "docs", "screenshots");
  const screenshotFiles = readdirSync(screenshotsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.resolve(screenshotsDir, entry.name));

  const filesByHash = new Map();
  screenshotFiles.forEach((filePath) => {
    const hash = crypto
      .createHash("sha256")
      .update(readFileSync(filePath))
      .digest("hex");
    const list = filesByHash.get(hash) || [];
    list.push(path.basename(filePath));
    filesByHash.set(hash, list);
  });

  const duplicates = Array.from(filesByHash.values()).filter((group) => group.length > 1);
  assert.equal(duplicates.length, 0, `duplicate screenshots found: ${JSON.stringify(duplicates)}`);
});

test("xConfig preview asset manifest points only to existing runtime WebPs", () => {
  Object.entries(XCONFIG_PREVIEW_ASSET_FILES).forEach(([featureKey, fileName]) => {
    const screenshotPath = path.resolve(process.cwd(), "src", "assets", "xconfig-previews", fileName);
    assert.equal(
      existsSync(screenshotPath),
      true,
      `missing runtime preview for ${featureKey}: ${fileName}`
    );
  });
});

test("xConfig preview manifest covers the key animation/theme cards with visual backgrounds", () => {
  const requiredPreviewFeatureKeys = [
    "theme-global-background",
    "theme-global-typography",
    "theme-global-presets",
    "theme-game-layout",
    "turn-dart-display",
    "checkout-score-highlight",
    "x01-bust-active-player-highlight",
    "checkout-target-highlights",
    "tv-board-zoom",
    "checkout-suggestion-styles",
    "avg-trend-arrow",
    "special-hit-highlights",
    "cricket-target-highlighter",
    "cricket-grid-status-effects",
    "dartboard-marker-highlight",
    "dart-marker-replacer",
    "take-out-darts-alert",
    "single-bull-hit-sound",
    "turn-score-counter",
  ];

  requiredPreviewFeatureKeys.forEach((featureKey) => {
    assert.equal(
      Object.hasOwn(XCONFIG_PREVIEW_ASSET_FILES, featureKey),
      true,
      `missing preview mapping for ${featureKey}`
    );
  });
});

test("dart rule audit documents exist", () => {
  [dartRuleModulesDocPath, dartRulesReferenceDocPath, dartRuleAuditDocPath].forEach((filePath) => {
    assert.equal(existsSync(filePath), true, `missing dart rule doc: ${path.basename(filePath)}`);
  });
});

test("dart rule docs mention the audited core modules and rule topics", () => {
  const modulesDoc = readText(dartRuleModulesDocPath);
  const referenceDoc = readText(dartRulesReferenceDocPath);
  const auditDoc = readText(dartRuleAuditDocPath);

  assert.match(modulesDoc, /src\/domain\/x01-rules\.js/);
  assert.match(modulesDoc, /src\/domain\/cricket-rules\.js/);
  assert.match(referenceDoc, /Double-Out|Double Out/);
  assert.match(referenceDoc, /Cut-Throat|Cut Throat/);
  assert.match(auditDoc, /checkout-score-highlight/);
  assert.match(auditDoc, /tv-board-zoom/);
});

test("release architecture and QA docs mention public action API and release status", () => {
  const architectureDoc = readText(architectureDocPath);
  const migrationDoc = readText(migrationStatusDocPath);
  const releaseQaDoc = readText(releaseQaDocPath);

  assert.match(architectureDoc, /runFeatureAction\(featureKey, actionId\)/);
  assert.match(architectureDoc, /applyRecommendedDefaults\(\)/);
  assert.match(architectureDoc, /v1\.1\.0/);
  assert.match(migrationDoc, /v1\.1\.0/);
  assert.match(releaseQaDoc, /Winner Celebration Effect/);
  assert.match(releaseQaDoc, /Release-QA-Report/);
});

test("runtime audit docs exist and cover entry points plus findings", () => {
  [runtimeEntrypointsDocPath, performanceAuditDocPath].forEach((filePath) => {
    assert.equal(existsSync(filePath), true, `missing runtime audit doc: ${path.basename(filePath)}`);
  });

  const runtimeEntrypointsDoc = readText(runtimeEntrypointsDocPath);
  const performanceAuditDoc = readText(performanceAuditDocPath);

  assert.match(runtimeEntrypointsDoc, /Bootstrap/i);
  assert.match(runtimeEntrypointsDoc, /Mutation Observer/i);
  assert.match(runtimeEntrypointsDoc, /Game State/i);
  assert.doesNotMatch(runtimeEntrypointsDoc, /active-player-sweep|winner-celebration-effect/);

  assert.match(performanceAuditDoc, /Findings/i);
  assert.match(performanceAuditDoc, /Changes Applied/i);
  assert.match(performanceAuditDoc, /Verification/i);
  assert.match(performanceAuditDoc, /duplicate game-state wakeups/i);
});

test("README and generated feature reference resolve local links, anchors and HTML images", () => {
  const sourceFiles = [readmePath, featuresDocPath];
  const explicitAnchors = (text) =>
    new Set([...text.matchAll(/<a\s+id="([^"]+)"\s*><\/a>/g)].map((match) => match[1]));
  const headingAnchors = (text) => {
    const used = new Map();
    return new Set(
      [...text.matchAll(/^#{1,6}\s+(.+)$/gm)].map((match) => {
        const base = match[1]
          .trim()
          .toLocaleLowerCase("de")
          .replace(/[^\p{L}\p{N} _-]/gu, "")
          .replace(/\s+/g, "-");
        const count = used.get(base) || 0;
        used.set(base, count + 1);
        return count ? `${base}-${count}` : base;
      })
    );
  };

  for (const source of sourceFiles) {
    const text = readText(source);
    const targets = [
      ...text.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g),
      ...text.matchAll(/<(?:img|source)\b[^>]*\b(?:src|srcset)="([^"]+)"/g),
    ];
    for (const match of targets) {
      const rawTarget = match[1].trim();
      if (/^(https?:|data:|mailto:)/i.test(rawTarget)) {
        continue;
      }
      const [relativePath, anchor = ""] = rawTarget.split("#", 2);
      const resolved = relativePath ? path.resolve(path.dirname(source), relativePath) : source;
      assert.ok(existsSync(resolved), `broken local link in ${path.basename(source)}: ${rawTarget}`);
      if (!anchor || !resolved.endsWith(".md")) {
        continue;
      }
      const targetText = readText(resolved);
      const decoded = decodeURIComponent(anchor);
      assert.ok(
        explicitAnchors(targetText).has(decoded) || headingAnchors(targetText).has(decoded),
        `broken Markdown anchor in ${path.basename(source)}: ${rawTarget}`
      );
    }
  }
});

test("README and FEATURES do not link to superseded xConfig shell screenshots", () => {
  for (const source of [readmePath, featuresDocPath]) {
    assert.doesNotMatch(
      readText(source),
      /docs\/screenshots\/ad-xconfig-(?:kachel|einstellungen|theme-background|overview-v3)\.png|screenshots\/ad-xconfig-(?:kachel|einstellungen|theme-background|overview-v3)\.png/
    );
  }
});
