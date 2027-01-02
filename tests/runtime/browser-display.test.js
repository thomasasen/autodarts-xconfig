import test from "node:test";
import assert from "node:assert/strict";
import { createModernX01Fixture } from "./modern-x01-fixture.js";
import { FakeEvent } from "./fake-dom.js";
import { createDomGuards } from "../../src/core/dom-guards.js";
import { createListenerRegistry } from "../../src/core/listener-registry.js";
import { createObserverRegistry } from "../../src/core/observer-registry.js";
import { mountBrowserDisplay } from "../../src/features/browser-display/index.js";
import {
  extractMatchId,
  isMatchRoute,
  resolveBrowserZoomFactor,
} from "../../src/features/browser-display/logic.js";

function context(fixture, configurations) {
  const listeners = new Set();
  const ctx = {
    ...fixture,
    config: { getFeatureConfig: (key) => configurations[key] },
    domGuards: createDomGuards({ documentRef: fixture.documentRef }),
    registries: { observers: createObserverRegistry(), listeners: createListenerRegistry() },
    gameState: {
      getSnapshot: () => ({}),
      subscribe: (fn) => {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
    },
    helpers: { createRafScheduler: (fn) => ({ schedule: fn, cancel() {} }) },
  };
  ctx.refresh = () => listeners.forEach((listener) => listener());
  return ctx;
}

test("browser display logic resolves zoom factors and match routes", () => {
  assert.equal(resolveBrowserZoomFactor(125), 1.25);
  assert.equal(resolveBrowserZoomFactor(100), null);
  assert.equal(resolveBrowserZoomFactor(0), null);
  assert.equal(resolveBrowserZoomFactor("bad"), null);
  assert.equal(isMatchRoute("/matches/abc"), true);
  assert.equal(isMatchRoute("/matches"), false);
  assert.equal(isMatchRoute("/play"), false);
  assert.equal(extractMatchId("/matches/abc-123"), "abc-123");
  assert.equal(extractMatchId("/play"), null);
  assert.equal(extractMatchId("/matches/abc-123/detail"), "abc-123");
  assert.equal(extractMatchId("/matches/%C3%A4"), "%C3%A4");
  assert.equal(extractMatchId("/matches/"), null);
  assert.equal(extractMatchId("/x/matches/abc"), null);
  assert.equal(extractMatchId("/matches//abc"), null);
  assert.equal(extractMatchId(null), null);
  assert.equal(extractMatchId(0), null);
});

test("browser display applies zoom percent and restores it on cleanup", () => {
  const f = createModernX01Fixture();
  const ctx = context(f, {
    browserDisplay: { enabled: true, zoomPercent: 125, fullscreenOnGameStart: false },
  });
  const stop = mountBrowserDisplay(ctx);
  assert.equal(f.documentRef.documentElement.style.getPropertyValue("zoom"), "1.25");
  stop();
  assert.equal(f.documentRef.documentElement.style.getPropertyValue("zoom"), "");
});

test("browser display stays native when disabled or at 100 percent", () => {
  const disabled = createModernX01Fixture();
  const stopDisabled = mountBrowserDisplay(context(disabled, {
    browserDisplay: { enabled: false, zoomPercent: 125, fullscreenOnGameStart: false },
  }));
  assert.equal(disabled.documentRef.documentElement.style.getPropertyValue("zoom"), "");
  stopDisabled();

  const native = createModernX01Fixture();
  const stopNative = mountBrowserDisplay(context(native, {
    browserDisplay: { enabled: true, zoomPercent: 100, fullscreenOnGameStart: false },
  }));
  assert.equal(native.documentRef.documentElement.style.getPropertyValue("zoom"), "");
  stopNative();
});

test("browser display swallows a rejected fullscreen request", async () => {
  const f = createModernX01Fixture();
  let calls = 0;
  f.documentRef.documentElement.requestFullscreen = () => {
    calls += 1;
    return Promise.reject(new Error("Fullscreen denied"));
  };
  const unhandledRejections = [];
  const onUnhandledRejection = (reason) => unhandledRejections.push(reason);
  process.on("unhandledRejection", onUnhandledRejection);
  try {
    const ctx = context(f, {
      browserDisplay: { enabled: true, zoomPercent: 100, fullscreenOnGameStart: true },
    });
    const stop = mountBrowserDisplay(ctx);
    assert.equal(calls, 1);
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(unhandledRejections, []);
    stop();
  } finally {
    process.off("unhandledRejection", onUnhandledRejection);
  }
});

test("browser display requests fullscreen once per match", () => {
  const f = createModernX01Fixture();
  let calls = 0;
  f.documentRef.documentElement.requestFullscreen = () => {
    calls += 1;
  };
  const ctx = context(f, {
    browserDisplay: { enabled: true, zoomPercent: 100, fullscreenOnGameStart: true },
  });
  const stop = mountBrowserDisplay(ctx);
  assert.equal(calls, 1);
  ctx.refresh();
  assert.equal(calls, 1);
  f.windowRef.location.pathname = "/matches/another-match";
  f.windowRef.dispatchEvent(new FakeEvent("popstate"));
  assert.equal(calls, 2);
  stop();
});

test("browser display retries a denied fullscreen request on the next user gesture", async () => {
  const f = createModernX01Fixture();
  let calls = 0;
  f.documentRef.documentElement.requestFullscreen = () => {
    calls += 1;
    return calls === 1 ? Promise.reject(new Error("Fullscreen denied")) : Promise.resolve();
  };
  const ctx = context(f, {
    browserDisplay: { enabled: true, zoomPercent: 100, fullscreenOnGameStart: true },
  });
  const stop = mountBrowserDisplay(ctx);
  assert.equal(calls, 1);
  await new Promise((resolve) => setImmediate(resolve));
  // Denied: a plain re-schedule must not re-request, only a gesture may.
  f.windowRef.dispatchEvent(new FakeEvent("popstate"));
  assert.equal(calls, 1);
  f.windowRef.dispatchEvent(new FakeEvent("pointerdown"));
  assert.equal(calls, 2);
  await new Promise((resolve) => setImmediate(resolve));
  f.windowRef.dispatchEvent(new FakeEvent("pointerdown"));
  assert.equal(calls, 2);
  stop();
});

test("browser display reacts to pushState navigation and restores history on cleanup", () => {
  const f = createModernX01Fixture();
  const originalPushState = f.windowRef.history.pushState;
  const originalReplaceState = f.windowRef.history.replaceState;
  let calls = 0;
  f.documentRef.documentElement.requestFullscreen = () => {
    calls += 1;
  };
  const ctx = context(f, {
    browserDisplay: { enabled: true, zoomPercent: 100, fullscreenOnGameStart: true },
  });
  const stop = mountBrowserDisplay(ctx);
  assert.equal(calls, 1);
  assert.notEqual(f.windowRef.history.pushState, originalPushState);
  f.windowRef.history.pushState({}, "", "/matches/pushed-match");
  assert.equal(calls, 2);
  stop();
  assert.equal(f.windowRef.history.pushState, originalPushState);
  assert.equal(f.windowRef.history.replaceState, originalReplaceState);
});

test("browser display forgets the confirmed match when disabled and re-requests after re-enabling", async () => {
  const f = createModernX01Fixture();
  let calls = 0;
  f.documentRef.documentElement.requestFullscreen = () => {
    calls += 1;
  };
  const configurations = {
    browserDisplay: { enabled: true, zoomPercent: 100, fullscreenOnGameStart: true },
  };
  const ctx = context(f, configurations);
  const stop = mountBrowserDisplay(ctx);
  assert.equal(calls, 1);
  await new Promise((resolve) => setImmediate(resolve));
  configurations.browserDisplay.enabled = false;
  f.windowRef.dispatchEvent(new FakeEvent("popstate"));
  assert.equal(calls, 1);
  configurations.browserDisplay.enabled = true;
  f.windowRef.dispatchEvent(new FakeEvent("popstate"));
  assert.equal(calls, 2);
  stop();
});
