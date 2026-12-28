/* global window, document */
/**
 * Reproducible README captures from the actual xConfig shell renderer.
 *
 * Run: node scripts/capture-xconfig-docs.mjs
 * Requires: npm ci, npx playwright install chromium, ffmpeg
 * Set FFMPEG_PATH to the absolute path of a trusted FFmpeg executable
 * when it is not installed at /usr/bin/ffmpeg (including on Windows).
 *
 * These are isolated UI fixtures, not screenshots of a live Autodarts account.
 * No user data, private browser session or invented controls are involved.
 */
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { USERSCRIPT_ASSET_LOADERS } from "./userscript-build-config.mjs";

// Never resolve a subprocess executable via the repository/current PATH.
const ffmpegPath = process.env.FFMPEG_PATH || (process.platform === "win32" ? "" : "/usr/bin/ffmpeg");
if (!path.isAbsolute(ffmpegPath)) {
  throw new Error("Set FFMPEG_PATH to the absolute path of a trusted FFmpeg executable.");
}
const outputDirectory = path.resolve("docs/screenshots");
const fixtures = [
  ["xconfig-overview-design", '[data-adxconfig-section="template"]'],
  ["xconfig-overview-allmodes", '[data-adxconfig-section="all-modes"]'],
  ["xconfig-overview-x01", '[data-adxconfig-section="x01"]'],
  ["xconfig-overview-cricket", '[data-adxconfig-section="cricket-tactics"]'],
  ["xconfig-overview-party", '[data-adxconfig-section="party-games"]'],
  ["xconfig-card-wurfanzeige", '.ad-xconfig-card[data-feature-key="turn-score-counter"]'],
  ["xconfig-card-board-markers", '.ad-xconfig-card[data-feature-key="dartboard-marker-highlight"]'],
  ["xconfig-card-x01-score", '.ad-xconfig-card[data-feature-key="checkout-score-highlight"]'],
  ["xconfig-card-cricket-table", '.ad-xconfig-card[data-feature-key="cricket-layout"]'],
];
const dialogs = [
  ["xconfig-settings-wurfanzeige", "turn-score-counter"],
  ["xconfig-settings-design-gallery", "theme-global-presets"],
  ["xconfig-settings-background", "theme-global-background"],
  ["xconfig-settings-screen-profiles", "theme-game-layout"],
  ["xconfig-settings-live-picture", "live-board-enhancement"],
  ["xconfig-settings-dartboard-design", "bot-board-style"],
];
const expectedCardCounts = Object.freeze({
  total: 21,
  design: 4,
  allModes: 8,
  x01: 5,
  cricketTactics: 2,
  partyGames: 2,
});

// Capture each scrollable dialog up to the next complete setting block.
// The image is an intentional excerpt; never cut through an option or switch.
// Labels are resolved against the actual rendered DOM rather than hardcoded pixels.
const DIALOG_CROP_BEFORE = Object.freeze({
  "xconfig-settings-wurfanzeige": "Dart-Symbole gestalten",
  "xconfig-settings-design-gallery": "Atmosphäre",
  "xconfig-settings-background": "25 %",
  "xconfig-settings-screen-profiles": "Board-Anteil (%)",
});

const bundle = await build({
  stdin: {
    contents: `
      import { buildShellContent } from "./src/features/xconfig-ui/shell-view.js";
      import { styleText } from "./src/features/xconfig-ui/shell-style.js";
      import { featureCatalog } from "./src/shared/feature-catalog.js";
      import { getFeatureConfigSpec } from "./src/config/feature-config-spec.js";
      window.docsCapture = { buildShellContent, styleText,
        features: featureCatalog
          .filter((feature) => feature.featureKey !== "board-surround")
          .map((feature) => ({
            ...feature, enabled: false, mounted: false,
            config: getFeatureConfigSpec(feature.configKey)?.normalizeConfig() || {}
          })) };
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  target: "chrome111",
  loader: USERSCRIPT_ASSET_LOADERS,
});
const temporary = await mkdtemp(path.join(tmpdir(), "xconfig-doc-images-"));
const browser = await chromium.launch({ headless: true });
try {
  await mkdir(outputDirectory, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1250 }, deviceScaleFactor: 1 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.route("**/*", (route) => route.abort());
  await page.setContent(
    '<!doctype html><html lang="de"><head><meta charset="utf-8"></head><body><section id="ad-xconfig-panel-host"></section></body></html>'
  );
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.evaluate(() => {
    const api = window.docsCapture;
    const css = document.createElement("style");
    css.textContent = `${api.styleText}
      html,body{margin:0;padding:0;background:#0e1420;color:#f4f6fa;}
      #ad-xconfig-panel-host{display:block!important;position:relative!important;}`;
    document.head.append(css);
    api.render = (key = "") => {
      document.getElementById("ad-xconfig-panel-host").replaceChildren(
        api.buildShellContent(
          document,
          {
            activeSettingsFeatureKey: key,
            updateStatus: {},
            settingsTransfer: {},
          },
          api.features
        )
      );
    };
    api.render();
  });

  const cardCounts = await page.evaluate(() => ({
    total: document.querySelectorAll(".ad-xconfig-card").length,
    design: document.querySelectorAll('[data-adxconfig-section="template"] .ad-xconfig-card').length,
    allModes: document.querySelectorAll('[data-adxconfig-section="all-modes"] .ad-xconfig-card').length,
    x01: document.querySelectorAll('[data-adxconfig-section="x01"] .ad-xconfig-card').length,
    cricketTactics: document.querySelectorAll('[data-adxconfig-section="cricket-tactics"] .ad-xconfig-card').length,
    partyGames: document.querySelectorAll('[data-adxconfig-section="party-games"] .ad-xconfig-card').length,
  }));
  for (const [key, expected] of Object.entries(expectedCardCounts)) {
    if (cardCounts[key] !== expected) {
      throw new Error(`Expected ${expected} ${key} UI cards, found ${cardCounts[key]}`);
    }
  }

  async function capture(fileName, selector) {
    const locator = page.locator(selector).first();
    await locator.waitFor({ state: "visible" });
    const pngPath = path.join(temporary, `${fileName}.png`);
    const webpPath = path.join(outputDirectory, `${fileName}.webp`);
    const cropBefore = DIALOG_CROP_BEFORE[fileName] || "";
    let cropHeight = 0;
    if (cropBefore) {
      cropHeight = await locator.evaluate((modal, text) => {
        const normalize = (value) => String(value || "").replace(/\s+/g, " ").trim();
        const matches = [...modal.querySelectorAll("*")]
          .filter((node) => node.childElementCount === 0 && normalize(node.textContent) === text)
          .map((node) => Math.floor(node.getBoundingClientRect().top - modal.getBoundingClientRect().top))
          .filter((top) => top > 450 && top < modal.clientHeight);
        return matches.length ? Math.max(...matches) - 14 : 0;
      }, cropBefore);
      if (cropHeight < 450 || cropHeight > 1120) {
        throw new Error(`No safe screenshot boundary for ${fileName} before "${cropBefore}" (${cropHeight}px)`);
      }
    }
    await locator.screenshot({ path: pngPath, animations: "disabled", timeout: 15000 });
    const result = spawnSync(
      ffmpegPath,
      [
        "-hide_banner", "-loglevel", "error", "-y", "-i", pngPath,
        ...(cropHeight ? ["-vf", `crop=iw:${cropHeight}:0:0`] : []),
        "-frames:v", "1", "-c:v", "libwebp", "-quality", "79",
        "-compression_level", "6", "-preset", "picture", webpPath,
      ],
      { encoding: "utf8", maxBuffer: 2 * 1024 * 1024 }
    );
    if (result.error || result.status !== 0) {
      throw new Error(`WebP conversion failed for ${fileName}: ${result.error || result.stderr}`);
    }
    const bytes = (await readFile(webpPath)).byteLength;
    console.log(`${fileName}.webp: ${Math.round(bytes / 1024)} KiB`);
  }

  for (const [fileName, selector] of fixtures) await capture(fileName, selector);
  for (const [fileName, featureKey] of dialogs) {
    await page.evaluate((key) => window.docsCapture.render(key), featureKey);
    await capture(fileName, ".ad-xconfig-modal");
  }

  // The narrow view is validated, but intentionally not committed as a second
  // large duplicate screenshot set.
  await page.setViewportSize({ width: 390, height: 980 });
  await page.evaluate(() => window.docsCapture.render("dartboard-marker-highlight"));
  const modal = page.locator(".ad-xconfig-modal");
  await modal.waitFor({ state: "visible" });
  const overflow = await modal.evaluate((node) => node.scrollWidth - node.clientWidth);
  if (overflow > 2) throw new Error(`Narrow grouped modal overflows horizontally by ${overflow}px`);
  console.log("Mobile 390px grouped-dialog horizontal overflow: none");
} finally {
  await browser.close();
  await rm(temporary, { recursive: true, force: true });
}
