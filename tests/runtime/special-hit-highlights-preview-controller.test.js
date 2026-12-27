import test from "node:test";
import assert from "node:assert/strict";

import { createSpecialHitHighlightsPreviewController } from "../../src/features/xconfig-ui/special-hit-highlights-preview-controller.js";
import {
  SPECIAL_HIT_HIGHLIGHTS_PREVIEW_INTERVAL_MS,
  SPECIAL_HIT_HIGHLIGHTS_PREVIEW_ROW_SELECTOR,
  SPECIAL_HIT_HIGHLIGHTS_PREVIEW_SEGMENT_SELECTOR,
} from "../../src/features/xconfig-ui/special-hit-highlights-preview-contract.js";

function createFakeRow() {
  const segmentNode = { textContent: "" };
  const attributes = new Map();
  return {
    segmentNode,
    attributes,
    querySelector(selector) {
      return selector === SPECIAL_HIT_HIGHLIGHTS_PREVIEW_SEGMENT_SELECTOR ? segmentNode : null;
    },
    setAttribute(name, value) {
      attributes.set(name, String(value));
    },
  };
}

function createHarness() {
  const row = createFakeRow();
  let rowVisible = true;
  const documentRef = {
    querySelector(selector) {
      return selector === SPECIAL_HIT_HIGHLIGHTS_PREVIEW_ROW_SELECTOR && rowVisible ? row : null;
    },
  };
  let intervalCallback = null;
  let intervalMs = null;
  let clearCount = 0;
  const windowRef = {
    setInterval(callback, ms) {
      intervalCallback = callback;
      intervalMs = ms;
      return 42;
    },
    clearInterval() {
      clearCount += 1;
      intervalCallback = null;
    },
  };
  const controller = createSpecialHitHighlightsPreviewController({
    documentRef,
    windowRef,
    getFeatures: () => [],
    classifyThrowTextRef: (segment) => ({ kind: "test", segment, label: segment }),
    applyHitDecorationRef: () => {},
    clearHitDecorationRef: () => {},
    ensureAnimeLoadedRef: async () => null,
    getAnimeRef: () => null,
  });
  return {
    controller,
    row,
    setRowVisible(visible) {
      rowVisible = visible;
    },
    tick() {
      assert.ok(intervalCallback, "interval must be running");
      intervalCallback();
    },
    get intervalMs() {
      return intervalMs;
    },
    get cleared() {
      return clearCount > 0;
    },
  };
}

test("special-hit preview retries a transiently missing row instead of freezing", () => {
  const harness = createHarness();
  harness.controller.start();
  assert.equal(harness.row.segmentNode.textContent, "T20");
  assert.equal(harness.intervalMs, SPECIAL_HIT_HIGHLIGHTS_PREVIEW_INTERVAL_MS);

  // Simulate a re-render: the row node is temporarily detached for one tick.
  harness.setRowVisible(false);
  harness.tick();
  assert.equal(harness.cleared, false, "a single failed tick must not stop the preview");
  assert.equal(harness.row.segmentNode.textContent, "T20", "failed tick must not advance the step");

  harness.setRowVisible(true);
  harness.tick();
  assert.equal(harness.row.segmentNode.textContent, "D19", "preview must resume on the next tick");

  harness.tick();
  assert.equal(harness.row.segmentNode.textContent, "BULL");
});

test("special-hit preview stops after repeated failures", () => {
  const harness = createHarness();
  harness.controller.start();
  harness.setRowVisible(false);
  for (let i = 0; i < 10 && !harness.cleared; i += 1) {
    harness.tick();
  }
  assert.equal(harness.cleared, true, "persistent failure must eventually stop the interval");
});
