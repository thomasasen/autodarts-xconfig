/* global window, document, RetroProduction, history */
import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright";

const fixtureUrl = "https://play.autodarts.com/fixture";
const imageUrl = "https://experiences.autodarts.com/public/retro-combat/fixture/media/cover.jpg";
const field = key => `[data-rc="${key}"]`;
const legacyFrame = (throws = [], event = "Throw detected", status = "Throw") =>
  ({ connected: true, running: true, status, event, numThrows: throws.length, throws });
const dart = (name, x) => ({ segment: { name }, coords: { x, y: 1 } });

test("actual Retro Combat registration tile: opt-in, exact physical snapshots and route-isolated teardown", { timeout: 60_000 }, async () => {
  const bundle = await build({ entryPoints: ["src/features/retro-combat/index.js"], bundle: true,
    write: false, format: "iife", globalName: "RetroProduction", platform: "browser" });
  const browser = await chromium.launch({ headless: true, args: ["--mute-audio"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  const unexpected = [], errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url === fixtureUrl) return route.fulfill({ contentType: "text/html",
      body: `<html><body><main><button id="native"><img src="${imageUrl}" alt="Retro Combat"></button></main></body></html>` });
    if (url === imageUrl) return route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg"/>' });
    unexpected.push(url); return route.abort();
  });
  const tile = page.locator("[data-xc-rc-local-tile]");
  const shell = page.locator(".rc-shell");
  const requests = () => page.evaluate(() => window.requests.length);
  const waitRequest = n => page.waitForFunction(count => window.requests.length >= count, n);
  const respond = raw => page.evaluate(raw => {
    const request = window.requests.at(-1);
    request.onload({ status: 200, responseText: JSON.stringify(raw), finalUrl: request.url });
  }, raw);
  try {
    await page.goto(fixtureUrl);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() => {
      window.requests = []; window.aborts = 0;
      const options = { documentRef: document, windowRef: window,
        gmRequest(request) { window.requests.push(request); return { abort() { window.aborts++; } }; } };
      RetroProduction.mountRetroCombat({ ...options, config: { getFeatureConfig: () => ({ enabled: false }) } });
      window.disabledTileCount = document.querySelectorAll("[data-xc-rc-local-tile]").length;
      window.unmount = RetroProduction.mountRetroCombat({ ...options, config: { getFeatureConfig: () => ({ enabled: true }) } });
    });
    assert.equal(await page.evaluate(() => window.disabledTileCount), 0);
    assert.equal(await tile.count(), 1);
    assert.equal(await page.locator("#native").count(), 1);
    assert.equal(await shell.isVisible(), false);
    await tile.click();
    assert.equal(await shell.isVisible(), true);
    assert.equal(await requests(), 0);
    await shell.locator(field("board-ip")).fill("192.168.1.50");
    await shell.locator(field("board-start")).click();
    await waitRequest(1);
    assert.deepEqual(await page.evaluate(() => { const r = window.requests[0]; return { url:r.url, method:r.method, anonymous:r.anonymous, redirect:r.redirect }; }),
      { url:"http://192.168.1.50:3180/api/state", method:"GET", anonymous:true, redirect:"error" });
    await respond(legacyFrame()); await waitRequest(2);
    assert.equal(await shell.locator(field("sim")).isVisible(), false);
    assert.equal(await shell.locator(field("takeout")).isDisabled(), true);
    const a = dart("S18", 1), b = dart("D9", 2);
    await respond(legacyFrame([a])); await waitRequest(3);
    await respond(legacyFrame([a])); await waitRequest(4);
    assert.deepEqual(await shell.locator(field("darts")).locator("span").allTextContents(), ["S18", "–", "–"]);
    await respond(legacyFrame([a,b])); await waitRequest(5);
    assert.deepEqual(await shell.locator(field("darts")).locator("span").allTextContents(), ["S18", "D9", "–"]);
    // Early takeout after two exactly captured, same-score different-ring
    // darts remains a real handoff and never opens manual scoring controls.
    await respond(legacyFrame([], "Takeout finished")); await waitRequest(6);
    assert.deepEqual(await shell.locator(field("darts")).locator("span").allTextContents(), ["–", "–", "–"]);
    assert.equal(await shell.locator(field("sim")).isVisible(), false);
    assert.equal(await shell.locator(field("takeout")).isDisabled(), true);
    await page.evaluate(() => history.pushState({}, "", "/matches/fixture"));
    assert.equal(await shell.isVisible(), false);
    const count = await requests();
    assert.ok(await page.evaluate(() => window.aborts >= 1));
    await respond(legacyFrame([dart("T20", 3)]));
    await page.waitForTimeout(700);
    assert.equal(await requests(), count);
    await page.evaluate(() => window.unmount());
    assert.equal(await tile.count(), 0);
    assert.equal(await page.locator("#native").count(), 1);
    assert.equal(await shell.count(), 0);
    assert.deepEqual(unexpected, []);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
