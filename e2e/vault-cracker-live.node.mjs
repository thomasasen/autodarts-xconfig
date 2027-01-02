/* global process, window, document, VaultFixture, AudioBufferSourceNode, history, location, getComputedStyle */
// Explicit, offline browser regression: node --test e2e/vault-cracker-live.node.mjs
// Requires Playwright and esbuild from this repo, or AD_NODE_MODULES for an
// isolated worktree. No real Autodarts account, board, or network is accessed.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import path from "node:path";
import { PARTY_MUSIC_STREAMS } from "../src/shared/party-games/licensed-audio.js";

const dependencies = process.env.AD_NODE_MODULES
  ? createRequire(path.join(path.dirname(path.resolve(process.env.AD_NODE_MODULES)), "package.json"))
  : createRequire(import.meta.url);
const { build } = dependencies("esbuild");
const { chromium } = dependencies("playwright");
const entry = path.resolve("src/features/vault-cracker/index.js");
const executablePath = process.env.AD_BROWSER_EXECUTABLE || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find(existsSync);
const fixtureUrl = "https://play.autodarts.com/fixture";
const imageUrl = "https://experiences.autodarts.com/public/vault-cracker/fixture/media/cover.jpg";

const legacyDart = (name, x) => ({ segment: { name }, coords: { x, y: 1 } });
const legacy = (throws = [], event = "Throw detected", status = "Throw") =>
  ({ connected: true, running: true, status, event, numThrows: throws.length, throws });
const modernDart = (segmentName, segmentNumber, multiplier, coordsX) => ({ segmentName, segmentNumber,
  multiplier, points: segmentNumber * multiplier, coordsX, coordsY: 1, failed: false, bouncer: false, cheated: false });
const modern = (throws = [], event = "throwDetected", status = "throw") =>
  ({ connected: true, running: true, event, status, throws });

test("production local tile: board failure/music gate, exact scoring, responsive takeout, native-match isolation and cleanup", { timeout: 75_000 }, async () => {
  const result = await build({ entryPoints: [entry], bundle: true, write: false, format: "iife", globalName: "VaultFixture", platform: "browser" });
  const browser = await chromium.launch({ headless: true, args: ["--mute-audio"], ...(executablePath ? { executablePath } : {}) });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
    const unexpectedNetwork = [], pageErrors = [];
    const playlistUrls = new Set(PARTY_MUSIC_STREAMS.vault.map(track => track.url));
    const blockedPlaylistRequests = [], playlistResponses = [];
    page.on("response", response => { if (playlistUrls.has(response.url())) playlistResponses.push(response.url()); });
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.route("**/*", route => {
      const url = route.request().url();
      if (url === fixtureUrl) return route.fulfill({ contentType: "text/html", body: `<html><body><main style="width:340px"><button id="native-tile" type="button"><img alt="Vault Cracker" src="${imageUrl}"></button></main></body></html>` });
      if (url === imageUrl) return route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180"/></svg>' });
      // Offline fixture: classify only exact configured music GETs, but never
      // allow them onto the network. The original local fallback must play.
      if (playlistUrls.has(url) && route.request().method() === "GET" && route.request().resourceType() === "media") {
        blockedPlaylistRequests.push(url);
        return route.abort();
      }
      unexpectedNetwork.push(url); return route.abort();
    });
    await page.goto(fixtureUrl);
    await page.addScriptTag({ content: result.outputFiles[0].text });
    await page.evaluate(() => {
      // Fixed RNG only in this isolated browser fixture: easy codes 21,22,... .
      Math.random = () => 0;
      window.musicStarts = 0;
      const originalSourceStart = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer?.duration > 20) window.musicStarts += 1;
        return Reflect.apply(originalSourceStart, this, args);
      };
      window.mockRequests = [];
      window.mockAborts = 0;
      window.unmountVault = VaultFixture.mountVaultCracker({ documentRef: document, windowRef: window,
        config: { getFeatureConfig: () => ({ enabled: true }) },
        gmRequest(options) { window.mockRequests.push(options); return { abort() { window.mockAborts += 1; } }; } });
    });
    const localTile = page.locator('[data-xc-vc-local-tile="true"]');
    const shell = page.locator(".vc-shell"), field = key => shell.locator(`[data-vc="${key}"]`);
    const textOf = key => field(key).textContent();
    const waitText = async (key, value) => page.waitForFunction(({ key, value }) => document.querySelector(`[data-vc="${key}"]`)?.textContent === value, { key, value });
    const waitStatus = status => page.waitForFunction(status => document.querySelector(".vc-shell")?.dataset.boardStatus === status, status);
    const requestCount = () => page.evaluate(() => window.mockRequests.length);
    assert.equal(await localTile.count(), 1);
    assert.equal(await page.locator("#native-tile").count(), 1);
    assert.equal(await shell.isVisible(), false);
    assert.equal(await requestCount(), 0);
    await localTile.click();
    assert.equal(await field("lobby").isVisible(), true);
    const musicToggle = shell.getByRole("button", { name: "Musik an" });
    assert.equal(await musicToggle.getAttribute("aria-pressed"), "true");
    await musicToggle.click(); assert.equal(await shell.getByRole("button", { name: "Musik aus" }).getAttribute("aria-pressed"), "false");
    assert.equal(await shell.getByRole("button", { name: "Ton an" }).getAttribute("aria-pressed"), "false");
    await shell.getByRole("button", { name: "Musik aus" }).click();
    assert.equal(await requestCount(), 0);
    await field("board-ip").evaluate(el=>el.closest("details").open=true);await field("board-ip").fill("192.168.1.50"); // illustrative, injected transport only
    await field("board-start").click();
    await waitStatus("starting");
    assert.equal(await field("sim-controls").isVisible(), false);
    assert.equal(await field("takeout").isDisabled(), true);
    assert.equal(await requestCount(), 1);
    assert.deepEqual(await page.evaluate(() => { const r = window.mockRequests[0]; return { url: r.url, method: r.method, anonymous: r.anonymous, redirect: r.redirect, auth: Boolean(r.headers.Authorization) }; }),
      { url: "http://192.168.1.50:3180/api/state", method: "GET", anonymous: true, redirect: "error", auth: false });

    let handled = 0;
    async function snapshot(raw) {
      await page.waitForFunction(index => window.mockRequests.length > index, handled);
      await page.evaluate(({ index, raw }) => { const r = window.mockRequests[index]; r.onload({ status: 200, finalUrl: r.url, responseText: JSON.stringify(raw) }); }, { index: handled++, raw });
    }
    async function fail() {
      await page.waitForFunction(index => window.mockRequests.length > index, handled);
      await page.evaluate(index => window.mockRequests[index].onerror(), handled++);
    }
    // Failure before readiness must not allow the music toggle to resurrect
    // a long-running Code Red voice. Count decoded music sources only, not SFX.
    await snapshot({ connected: false, running: true, status: "Throw", throws: [] });
    await waitStatus("fault");
    await page.waitForTimeout(900);
    const failedMusicStarts = await page.evaluate(() => window.musicStarts);
    await shell.getByRole("button", { name: "Musik an" }).click();
    await shell.getByRole("button", { name: "Musik aus" }).click();
    await page.waitForTimeout(900);
    assert.equal(await page.evaluate(() => window.musicStarts), failedMusicStarts,
      "faulted ready state cannot start a new music voice");
    assert.equal(await requestCount(), handled, "failed startup cannot keep polling");
    await shell.getByRole("button", { name: "Schließen" }).click();
    await localTile.click();
    await field("board-ip").evaluate(el=>el.closest("details").open=true);await field("board-ip").fill("192.168.1.50");
    await field("board-start").click();
    await waitStatus("starting");
    await snapshot(legacy([legacyDart("S1", 1)])); // pre-existing dart: not counted
    assert.equal(await textOf("need"), "21");
    await snapshot(legacy([], "Takeout finished"));
    await waitStatus("playing");
    // Positive control: music instrumentation must detect a real, enabled
    // long buffer on the explicitly restarted, connected local game.
    await page.waitForFunction(count => window.musicStarts > count, failedMusicStarts);
    assert.equal(await textOf("target"), "21");
    assert.equal(await textOf("player"), "Spieler 1");

    const a = legacyDart("S20", 1);
    await snapshot(legacy([a])); await waitText("need", "1");
    assert.equal(await field("darts").locator(".vc-dart.is-scored").count(), 1);
    assert.equal(await shell.locator(".vc-impact-tag.is-hit").count(), 1);
    await snapshot(legacy([a])); // duplicate snapshot, no double score
    assert.equal(await textOf("need"), "1");
    await page.waitForTimeout(800); assert.equal(await field("impact").isVisible(), false);
    await fail(); await waitStatus("paused");
    const pausedClock = await textOf("clock");
    // Observe real clock advancing while domain time remains frozen.
    await page.waitForTimeout(1100);
    assert.equal(await textOf("clock"), pausedClock);
    await snapshot(legacy([a])); await waitStatus("playing");
    assert.equal(await textOf("need"), "1");
    assert.equal(await field("darts").locator(".vc-dart.is-scored").count(), 1);
    const b = legacyDart("S1", 2), c = legacyDart("S20", 3);
    await snapshot(legacy([a, b])); await waitText("target", "22");
    assert.equal(await textOf("need"), "22");
    assert.equal(await textOf("opened"), "1 / 5");
    assert.equal(await shell.locator(".vc-impact-tag.is-unlock").count(), 1); assert.equal(await shell.locator("[data-vc-clamp].is-retracted").count(), 1);
    await snapshot(legacy([a, b, c], "Throw detected", "Takeout")); await waitText("need", "2");
    assert.equal(await textOf("player"), "Spieler 1");
    await waitText("turn-banner-title", "PFEILE ABZIEHEN");
    await page.waitForTimeout(800);
    // Starting the real game may enter fullscreen. Exit and await the DOM
    // transition before resizing this test window for responsive geometry.
    await page.evaluate(async () => {
      if (document.fullscreenElement) await document.exitFullscreen();
    });
    await page.waitForFunction(() => document.fullscreenElement === null);
    for (const [width, height] of [[1920, 1080], [1280, 720], [1024, 600]]) {
      await page.setViewportSize({ width, height });
      const geometry = await shell.evaluate(node => {
        const box = selector => {
          const element = node.querySelector(selector);
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return { x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height,
            font: Number.parseFloat(style.fontSize), visible: style.visibility !== "hidden" && style.display !== "none" && rect.height > 0 };
        };
        return { scrollHeight: node.scrollHeight, clientHeight: node.clientHeight,
          stage: box(".vc-approved-stage"), clock: box('[data-vc="clock"]'), footer: box(".vc-stage-footer"),
          tray: box(".vc-control-tray"), banner: box('[data-vc="turn-banner"]'), title: box('[data-vc="turn-banner-title"]') };
      });
      const diagnostic = `${width}x${height}: ${JSON.stringify(geometry)}`;
      assert.ok(geometry.scrollHeight <= geometry.clientHeight + 1, `shell scroll ${diagnostic}`);
      for (const name of ["stage", "clock", "footer", "tray", "banner", "title"]) {
        const box = geometry[name];
        assert.ok(box.visible && box.x >= -1 && box.y >= -1 && box.right <= width + 1 && box.bottom <= height + 1,
          `clipped ${name} ${diagnostic}`);
      }
      assert.ok(geometry.title.font >= 14 && geometry.clock.font >= 18, `unreadable stage status ${diagnostic}`);
      assert.equal(await textOf("turn-banner-title"), "PFEILE ABZIEHEN", diagnostic);
    }
    await snapshot(legacy([a, b, c], "Takeout started", "Takeout in progress"));
    assert.equal(await textOf("player"), "Spieler 1");
    await snapshot(legacy([], "Takeout finished")); await waitText("player", "Spieler 2");
    await snapshot(legacy([], "Takeout finished"));
    assert.equal(await textOf("player"), "Spieler 2");
    const x = modernDart("T20", 20, 3, 1), y = modernDart("S1", 1, 1, 2), z = modernDart("S2", 2, 1, 3);
    await snapshot(modern([x])); await waitText("need", "ZU VIEL");
    assert.equal(await field("bust-display").isVisible(), true);
    assert.equal(await shell.locator(".vc-impact-tag.is-bust").count(), 1);
    await snapshot(modern([x, y]));
    assert.equal(await shell.locator(".vc-impact-tag.is-tracked").count(), 1);
    await snapshot(modern([x, y, z], "throwDetected", "takeout"));
    assert.equal(await field("darts").locator(".vc-dart.is-scored").count(), 1);
    assert.equal(await field("darts").locator(".vc-dart.is-ignored").count(), 2);
    assert.equal(await textOf("player"), "Spieler 2");
    await snapshot(modern([x, y, z], "takeoutStarted", "takeoutInProgress"));
    await snapshot(modern([], "takeoutFinished")); await waitText("player", "Spieler 1");
    await snapshot(modern([modernDart("MISS", 0, 0, 4)]));
    assert.equal(await shell.locator(".vc-impact-tag.is-miss").count(), 1); assert.equal(await textOf("need"), "22");
    await page.waitForFunction(index => window.mockRequests.length > index, handled);
    const beforeClose = await requestCount();
    const beforeRouteAborts = await page.evaluate(() => window.mockAborts);
    // Actual SPA route transition while an independent board request is in flight.
    const routeProbe = await page.evaluate(() => {
      const node = document.querySelector(".vc-shell");
      const before = { hidden: node.hidden, status: node.dataset.boardStatus, pathname: location.pathname };
      history.pushState(null, "", "/matches/fixture");
      return { before, hidden: node.hidden, status: node.dataset.boardStatus, pathname: location.pathname,
        origin: location.origin, children: node.childElementCount, display: getComputedStyle(node).display, aborts: window.mockAborts };
    });
    try { await shell.waitFor({ state: "hidden", timeout: 1500 }); }
    catch (error) { throw new Error(`Native route did not close local board: ${JSON.stringify(routeProbe)}`, { cause: error }); }
    assert.equal(await shell.isVisible(), false);
    assert.ok(await page.evaluate(count => window.mockAborts > count, beforeRouteAborts));
    await page.waitForTimeout(750);
    assert.equal(await requestCount(), beforeClose, "native match route must stop board repolling");
    // Even a manually retained local tile may not start a parallel game on a match route.
    await localTile.click();
    await field("board-ip").evaluate(el=>el.closest("details").open=true);await field("board-ip").fill("192.168.1.50");
    await field("board-start").click();
    assert.match(await textOf("board-notice"), /native Lobby oder das native Match verlassen/);
    assert.equal(await field("lobby").isVisible(), true);
    await field("start").click();
    assert.match(await textOf("board-notice"), /native Lobby oder das native Match verlassen/);
    assert.equal(await field("lobby").isVisible(), true);
    assert.equal(await requestCount(), beforeClose);
    await page.evaluate(() => history.pushState(null, "", "/fixture"));
    await page.waitForTimeout(650);
    assert.equal(await requestCount(), beforeClose, "returning to safe route never restarts automatically");
    await field("board-start").click();
    await waitStatus("starting");
    await page.waitForFunction(count => window.mockRequests.length > count, beforeClose);
    const beforeFinalClose = await requestCount();
    await shell.getByRole("button", { name: "Schließen" }).click();
    assert.equal(await shell.isVisible(), false);
    await page.waitForTimeout(700);
    assert.equal(await requestCount(), beforeFinalClose);
    assert.equal(await localTile.count(), 1);
    assert.equal(await page.locator("#native-tile").count(), 1);
    await page.evaluate(() => window.unmountVault());
    assert.equal(await localTile.count(), 0);
    assert.equal(await shell.count(), 0);
    assert.equal(await page.locator("#native-tile").count(), 1);
    assert.ok(playlistUrls.size > 0, "offline playlist positive control is not empty");
    assert.deepEqual(new Set(blockedPlaylistRequests), playlistUrls, "each configured track was attempted and blocked before local fallback");
    assert.deepEqual(playlistResponses, [], "no configured music file was fetched");
    assert.deepEqual(unexpectedNetwork, []);
    assert.deepEqual(pageErrors, []);
  } finally { await browser.close(); }
});
