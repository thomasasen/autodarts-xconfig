import test from "node:test";
import assert from "node:assert/strict";

import { initializeCannonClash } from "../../src/features/cannon-clash/index.js";
import {
  ATTAINABLE_DART_SCORES,
  ballPositionAt,
  createAlternatingDemoTeams,
  createAnimationQueue,
  createCannonClashController,
  createConfettiPieces,
  DEMO_ROSTER,
  explosionRadiusForScore,
  flightForEvent,
  nextAttainableScore,
  randomAttainableScore,
  shakeClassForScore,
} from "../../src/features/cannon-clash/logic.js";
import { buildCannonClashOverlay, renderOverlay } from "../../src/features/cannon-clash/overlay.js";
import {
  DEMO_TILE_ATTRIBUTE,
  createCannonClashTileReplacer,
  findCannonClashTileButton,
} from "../../src/features/cannon-clash/tile-replacer.js";
import { buildStyleText } from "../../src/features/cannon-clash/style.js";
import { FakeDocument, FakeEvent, createFakeWindow } from "./fake-dom.js";

function createDomGuards() {
  const styles = new Map();
  return {
    styles,
    ensureStyle(id, text) {
      styles.set(id, text);
    },
    removeNodeById(id) {
      styles.delete(id);
    },
  };
}

function findByTestId(node, testId) {
  if (!node || typeof node !== "object") {
    return null;
  }
  if (node.getAttribute?.("data-testid") === testId) {
    return node;
  }
  for (const child of node.children || []) {
    const found = findByTestId(child, testId);
    if (found) {
      return found;
    }
  }
  return null;
}

function findButton(root, label) {
  let found = null;
  const walk = (node) => {
    if (!node || found) {
      return;
    }
    if (node.tagName === "BUTTON" && node.textContent === label) {
      found = node;
      return;
    }
    (node.children || []).forEach(walk);
  };
  walk(root);
  return found;
}

function correctionCellScore(cell) {
  const label = cell.textContent;
  if (label === "MISS") return 0;
  if (label === "BULL") return 50;
  if (label.startsWith("D")) return Number(label.slice(1)) * 2;
  if (label.startsWith("T")) return Number(label.slice(1)) * 3;
  return Number(label);
}

function collectText(node) {
  if (!node || typeof node !== "object") {
    return "";
  }
  let text = String(node.textContent || "");
  (node.children || []).forEach((child) => {
    text += collectText(child);
  });
  return text;
}

function mount(enabled = true) {
  const documentRef = new FakeDocument();
  const windowRef = createFakeWindow({ documentRef });
  const domGuards = createDomGuards();
  const cleanup = initializeCannonClash({
    documentRef,
    windowRef,
    domGuards,
    config: { getFeatureConfig: () => ({ enabled, debug: false }) },
  });
  return { documentRef, windowRef, domGuards, cleanup };
}

test("cannon-clash stays unmounted when disabled", () => {
  const { documentRef, cleanup } = mount(false);
  assert.equal(findByTestId(documentRef.body, "cannon-clash-overlay"), null);
  cleanup();
});

test("cannon-clash mounts a demo overlay with full XP bars", () => {
  const { documentRef, domGuards, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  assert.ok(root);
  assert.equal(domGuards.styles.size, 1);
  const labels = [...collectText(root)].join("");
  assert.match(labels, /360 \/ 360 XP/);
  assert.match(labels, /Demo – kein Live-Spiel/);
  cleanup();
  assert.equal(findByTestId(documentRef.body, "cannon-clash-overlay"), null);
});

function buildHostTile(documentRef, { alt = "Cannon Clash", src = "https://experiences.autodarts.com/public/cannon-clash/abc123/media/cover.jpg" } = {}) {
  const button = documentRef.createElement("button");
  button.setAttribute("class", "host-tile");
  const img = documentRef.createElement("img");
  img.setAttribute("alt", alt);
  img.setAttribute("src", src);
  button.appendChild(img);
  documentRef.body.appendChild(button);
  return button;
}

test("tile replacer swaps the native Cannon Clash tile for the demo tile", () => {
  const documentRef = new FakeDocument();
  const windowRef = createFakeWindow({ documentRef });
  const original = buildHostTile(documentRef);
  let opened = 0;
  const replacer = createCannonClashTileReplacer({ documentRef, windowRef, onOpen: () => { opened += 1; } });
  replacer.apply();
  const demoTiles = documentRef.querySelectorAll(`[${DEMO_TILE_ATTRIBUTE}="true"]`);
  assert.equal(demoTiles.length, 1);
  assert.equal(demoTiles[0].parentNode, documentRef.body);
  assert.equal(demoTiles[0].nextElementSibling, original);
  // The cover shows castles, cannons and a header, not just the arena.
  const artKeys = [];
  const walk = (node) => {
    if (node?.getAttribute?.("data-art")) {
      artKeys.push(node.getAttribute("data-art"));
    }
    (node?.children || []).forEach(walk);
  };
  walk(demoTiles[0]);
  ["arena-background", "castle-blue-intact", "castle-red-intact", "cannon-base-blue", "cannon-base-red", "cannon-barrel"].forEach((key) => {
    assert.equal(artKeys.includes(key), true, `missing tile art ${key}`);
  });
  assert.match(collectText(demoTiles[0]), /CANNON CLASH/);
  assert.equal(original.style.getPropertyValue("display"), "none");
  assert.match(collectText(demoTiles[0]), /CANNON CLASH/);
  assert.match(collectText(demoTiles[0]), /DEMO/);
  demoTiles[0].click();
  assert.equal(opened, 1);
  // Idempotent: a second pass does not duplicate the demo tile.
  replacer.apply();
  assert.equal(documentRef.querySelectorAll(`[${DEMO_TILE_ATTRIBUTE}="true"]`).length, 1);
  replacer.restore();
  assert.equal(documentRef.querySelectorAll(`[${DEMO_TILE_ATTRIBUTE}="true"]`).length, 0);
  assert.equal(original.style.getPropertyValue("display"), "");
});

test("tile replacer ignores tiles without the cannon-clash cover slug", () => {
  const documentRef = new FakeDocument();
  const windowRef = createFakeWindow({ documentRef });
  buildHostTile(documentRef, { alt: "Cannon Clash", src: "https://example.com/other/cover.jpg" });
  assert.equal(findCannonClashTileButton(documentRef), null);
  const replacer = createCannonClashTileReplacer({ documentRef, windowRef });
  replacer.apply();
  assert.equal(documentRef.querySelectorAll(`[${DEMO_TILE_ATTRIBUTE}="true"]`).length, 0);
});

test("cannon-clash demo fires three simulated darts and ends the visit", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  findButton(root, "Start battle").click();
  findButton(root, "Next").click();
  const slots = root.querySelectorAll(".xc-cc-hud-slot");
  assert.equal(slots.length, 3);
  slots.forEach((slot) => {
    assert.equal(slot.disabled, false);
    slot.click();
  });
  assert.equal(findButton(root, "Next").disabled, false);
  assert.match(collectText(root), /VISIT TOTAL \d+/);
  assert.match(findByClass(root, "xc-cc-live").textContent, /Nächster Wurf: Ben/);
  cleanup();
});

test("ballPositionAt follows a parabolic arc peaking above the straight line", () => {
  const from = { x: 100, y: 300 };
  const to = { x: 300, y: 300 };
  assert.deepEqual(ballPositionAt(from, to, 0), { x: 100, y: 300 });
  assert.deepEqual(ballPositionAt(from, to, 1), { x: 300, y: 300 });
  assert.equal(ballPositionAt(from, to, 0.5).y, 180);
});

test("flightForEvent only creates flights for scoring darts", () => {
  assert.equal(flightForEvent({ type: "dartFired", score: 0, team: "blue" }), null);
  assert.equal(flightForEvent({ type: "visitStarted" }), null);
  const flight = flightForEvent({ type: "dartFired", score: 60, team: "blue", visitId: "visit-1", dartIndex: 1 });
  assert.equal(flight.from.x, 293);
  assert.equal(flight.from.y, 376);
  assert.equal(flight.to.x, 755);
  assert.equal(flight.to.y, 370);
  assert.equal(flight.durationMs, 800);
});

test("animation queue serializes flights and cancels on demand", () => {
  const callbacks = new Map();
  let nextId = 1;
  const completed = [];
  const queue = createAnimationQueue({
    requestFrame: (callback) => {
      const id = nextId;
      nextId += 1;
      callbacks.set(id, callback);
      return id;
    },
    cancelFrame: (id) => callbacks.delete(id),
    onFlightComplete: (flight) => completed.push(flight.score),
  });
  queue.enqueue(flightForEvent({ type: "dartFired", score: 20, team: "blue", visitId: "visit-1", dartIndex: 1 }));
  queue.enqueue(flightForEvent({ type: "dartFired", score: 40, team: "blue", visitId: "visit-1", dartIndex: 2 }));
  assert.equal(queue.pendingCount, 2);
  const firstCallback = [...callbacks.values()][0];
  firstCallback(1000);
  firstCallback(1000 + 600);
  assert.deepEqual(completed, [20]);
  assert.equal(queue.pendingCount, 1);
  queue.cancelAll();
  assert.equal(queue.pendingCount, 0);
});

test("controller drives the domain and reports renders for scoring darts", () => {
  const renders = [];
  const controller = createCannonClashController({
    reducedMotion: true,
    onRender: (view) => renders.push(view),
  });
  controller.startDemo();
  controller.startVisit();
  const result = controller.applyScore(60);
  assert.equal(result.state.teams.red.xp, 660);
  assert.ok(renders.length > 0);
  assert.equal(renders.at(-1).state.teams.red.xp, 660);
});

function makeDemoState(overrides = {}) {
  return {
    phase: "visit",
    dartsPerVisit: 3,
    winner: null,
    players: [
      { id: "p1", name: "Alice" },
      { id: "p2", name: "Ben" },
      { id: "p3", name: "Cara" },
      { id: "p4", name: "Dan" },
    ],
    teams: {
      blue: { xp: 720, maxXp: 720 },
      red: { xp: 660, maxXp: 720 },
    },
    currentVisit: { visitId: "visit-1", playerId: "p1", team: "blue", darts: [{ score: 60 }] },
    ...overrides,
  };
}

function makeExplosion(score = 60) {
  return flightForEvent({ type: "dartFired", score, team: "blue", visitId: "visit-1", dartIndex: 1 });
}

test("reduced-motion queue drains synchronously without a frame source", () => {
  const completed = [];
  const queue = createAnimationQueue({
    reducedMotion: true,
    onFlightComplete: (flight) => completed.push(flight.score),
  });
  queue.enqueue(makeExplosion(20));
  queue.enqueue(makeExplosion(40));
  assert.deepEqual(completed, [20, 40]);
  assert.equal(queue.pendingCount, 0);
  assert.equal(queue.activeFlight, null);
});

test("cancelAll during an active flight prevents its completion", () => {
  const callbacks = new Map();
  let nextId = 1;
  const completed = [];
  const queue = createAnimationQueue({
    requestFrame: (callback) => {
      const id = nextId;
      nextId += 1;
      callbacks.set(id, callback);
      return id;
    },
    cancelFrame: (id) => callbacks.delete(id),
    onFlightComplete: (flight) => completed.push(flight.score),
  });
  queue.enqueue(makeExplosion(20));
  const first = [...callbacks.values()][0];
  first(1000);
  assert.equal(queue.pendingCount, 1);
  queue.cancelAll();
  first(1000 + 10000);
  assert.deepEqual(completed, []);
  assert.equal(queue.pendingCount, 0);
});

test("enqueueEvents only queues flights for scoring darts", () => {
  const queue = createAnimationQueue({ requestFrame: () => 1, cancelFrame: () => {} });
  queue.enqueueEvents([
    { type: "visitStarted", visitId: "visit-1" },
    { type: "dartFired", score: 0, team: "blue", visitId: "visit-1", dartIndex: 1 },
    { type: "dartFired", score: 25, team: "blue", visitId: "visit-1", dartIndex: 2 },
  ]);
  assert.equal(queue.pendingCount, 1);
  queue.cancelAll();
});

test("juice helpers scale with score and confetti is deterministic", () => {
  assert.ok(explosionRadiusForScore(20) < explosionRadiusForScore(60));
  assert.equal(explosionRadiusForScore(0), 14);
  assert.equal(shakeClassForScore(0), "");
  assert.equal(shakeClassForScore(10), "xc-cc-scene--shake-light");
  assert.equal(shakeClassForScore(20), "xc-cc-scene--shake");
  assert.equal(shakeClassForScore(60), "xc-cc-scene--shake-strong");
  const pieces = createConfettiPieces(28);
  assert.equal(pieces.length, 28);
  assert.deepEqual(pieces, createConfettiPieces(28));
  assert.ok(pieces.every((piece) => piece.leftPercent >= 0 && piece.leftPercent < 100 && piece.durationMs > 0));
  assert.equal(createConfettiPieces(999).length, 64);
});

test("renderOverlay explosion shakes the scene and hits the target castle", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(overlay, { state: makeDemoState(), explosion: makeExplosion(60) });
  assert.equal(overlay.elements.explosion.getAttribute("transform"), "translate(755 370)");
  assert.ok(overlay.elements.explosionInner.classList.contains("xc-cc-explosion--active"));
  assert.equal(overlay.elements.explosion.classList.contains("xc-cc-explosion--active"), false);
  assert.ok(overlay.elements.scene.classList.contains("xc-cc-scene--shake-strong"));
  assert.ok(overlay.elements.castleRedArt.classList.contains("xc-cc-castle--hit"));
  assert.match(collectText(overlay.root), /BIG HIT · 60/);
});

test("renderOverlay explosion respects reduced motion", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(overlay, { state: makeDemoState(), explosion: makeExplosion(60), reducedMotion: true });
  assert.equal(overlay.elements.explosionInner.classList.contains("xc-cc-explosion--active"), false);
  assert.equal(overlay.elements.scene.classList.contains("xc-cc-scene--shake-strong"), false);
  assert.equal(overlay.elements.castleRedArt.classList.contains("xc-cc-castle--hit"), false);
});

test("renderOverlay flight shows a trailing ghost behind the ball", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  const flight = makeExplosion(20);
  const position = ballPositionAt(flight.from, flight.to, 0.5, flight.lift);
  renderOverlay(overlay, {
    state: makeDemoState(),
    flight: { ...flight, progress: 0.5, position },
  });
  assert.equal(overlay.elements.ball.getAttribute("cx"), String(position.x));
  const firstGhost = overlay.elements.trail[0];
  assert.equal(firstGhost.getAttribute("cx") < position.x, true);
  assert.notEqual(firstGhost.style.getPropertyValue?.("display"), "none");
});

test("renderOverlay win spawns confetti unless reduced motion is on", () => {
  const winState = makeDemoState({ phase: "finished", winner: "blue", currentVisit: null });
  const overlay = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(overlay, { state: winState });
  assert.equal(overlay.elements.confetti.children.length, 28);
  assert.ok(overlay.elements.banner.classList.contains("xc-cc-banner--win"));
  renderOverlay(overlay, { state: winState });
  assert.equal(overlay.elements.confetti.children.length, 28);

  const reducedOverlay = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(reducedOverlay, { state: winState, reducedMotion: true });
  assert.equal(reducedOverlay.elements.confetti.children.length, 0);
  assert.equal(reducedOverlay.elements.banner.classList.contains("xc-cc-banner--win"), false);
});

test("renderOverlay without a state clears juice and confetti", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  const winState = makeDemoState({ phase: "finished", winner: "red", currentVisit: null });
  renderOverlay(overlay, { state: winState });
  assert.equal(overlay.elements.confetti.children.length, 28);
  renderOverlay(overlay, { state: null });
  assert.equal(overlay.elements.confetti.children.length, 0);
  assert.equal(overlay.elements.ball.style.getPropertyValue?.("display"), "none");
});

test("controller reports reducedMotion and an explosion synchronously when motion is reduced", () => {
  const renders = [];
  const controller = createCannonClashController({
    reducedMotion: true,
    onRender: (view) => renders.push(view),
  });
  controller.startDemo();
  controller.startVisit();
  controller.applyScore(20);
  const explosionRender = renders.find((view) => view.explosion);
  assert.ok(explosionRender);
  assert.equal(explosionRender.reducedMotion, true);
  assert.equal(explosionRender.explosion.score, 20);
});

test("overlay scene mounts the pack arena, castles and drifting cloud layers", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  const ids = new Set();
  const artKeys = [];
  let cloudLayers = 0;
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.getAttribute?.("id")) ids.add(node.getAttribute("id"));
    if (node.getAttribute?.("data-art")) artKeys.push(node.getAttribute("data-art"));
    if (node.classList?.contains?.("xc-cc-cloud-layer")) cloudLayers += 1;
    (node.children || []).forEach(walk);
  };
  walk(overlay.root);
  ["xc-cc-ball", "xc-cc-explosion"].forEach((id) => {
    assert.equal(ids.has(id), true, `missing gradient ${id}`);
  });
  assert.equal(artKeys.includes("arena-background"), true);
  assert.equal(artKeys.includes("castle-blue-intact"), true);
  assert.equal(artKeys.includes("castle-red-intact"), true);
  assert.equal(cloudLayers, 2);
  const text = buildStyleText();
  assert.match(text, /xc-cc-cloud-drift-slow/);
  assert.match(text, /xc-cc-hud-panels/);
  assert.match(text, /xc-cc-lobby/);
  assert.match(text, /inset:0/);
});

test("style text defines shake, confetti and reduced-motion fallbacks", () => {
  const text = buildStyleText();
  assert.match(text, /@keyframes xc-cc-shake-strong/);
  assert.match(text, /@keyframes xc-cc-confetti-fall/);
  assert.match(text, /@keyframes xc-cc-banner-win/);
  assert.match(text, /@media \(prefers-reduced-motion: reduce\)/);
});

test("controller rejects unattainable scores without throwing or changing state", () => {
  const renders = [];
  const controller = createCannonClashController({ reducedMotion: true, onRender: (view) => renders.push(view) });
  controller.startDemo();
  controller.startVisit();
  const before = controller.getState();
  const result = controller.applyScore(31);
  assert.equal(result.state, before);
  assert.equal(result.error, "Ungültiger Dartwert: 31");
  assert.equal(renders.at(-1).notice, "Ungültiger Dartwert: 31");
  assert.equal(renders.at(-1).error, true);
  assert.equal(controller.getState().currentVisit.darts.length, 0);
  const ok = controller.applyScore(21);
  assert.equal(ok.state.currentVisit.darts.length, 1);
});

test("controller reports take-out with zero darts instead of silently discarding", () => {
  const renders = [];
  const controller = createCannonClashController({ reducedMotion: true, onRender: (view) => renders.push(view) });
  controller.startDemo();
  controller.startVisit();
  const before = controller.getState();
  const result = controller.endVisit();
  assert.equal(result.state, before);
  assert.deepEqual(result.events, []);
  assert.equal(renders.at(-1).notice, "Take-Out: kein Dart geworfen");
  controller.applyScore(20);
  controller.applyScore(20);
  controller.applyScore(20);
  assert.equal(controller.endVisit().events.length, 0);
});

test("controller reports last-dart corrections and rejects invalid corrections", () => {
  const renders = [];
  const controller = createCannonClashController({ reducedMotion: true, onRender: (view) => renders.push(view) });
  controller.startDemo();
  controller.startVisit();
  controller.applyScore(20);
  const corrected = controller.replaceLastDart(40);
  assert.equal(corrected.state.currentVisit.darts.at(-1), 40);
  assert.equal(renders.at(-1).notice, "Korrektur: 20 → 40");
  const before = controller.getState();
  const invalid = controller.replaceLastDart(61);
  assert.equal(invalid.state, before);
  assert.equal(invalid.error, "Ungültiger Dartwert: 61");
});

test("controller honours a reducedMotion getter that changes over time", () => {
  let reduced = true;
  const renders = [];
  const controller = createCannonClashController({
    reducedMotion: () => reduced,
    onRender: (view) => renders.push(view),
  });
  controller.startDemo();
  controller.startVisit();
  controller.applyScore(20);
  assert.equal(renders.filter((view) => view.explosion).length, 1);
  reduced = false;
  controller.applyScore(25);
  assert.equal(renders.filter((view) => view.explosion).length, 1);
  assert.equal(controller.queue.pendingCount, 1);
});

test("HUD derives the next team and player from state after a visit", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  findButton(root, "Start battle").click();
  findButton(root, "Next").click();
  root.querySelectorAll(".xc-cc-hud-slot").forEach((slot) => slot.click());
  findButton(root, "Next").click();
  assert.match(collectText(root), /▶ Ben/);
  cleanup();
});

test("the player who is not at bat is greyed out in the HUD", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  findButton(root, "Start battle").click();
  const panels = root.querySelectorAll(".xc-cc-hud-panel");
  const [bluePanel, , redPanel] = panels;
  assert.equal(bluePanel.classList.contains("xc-cc-hud-panel--inactive"), false);
  assert.equal(redPanel.classList.contains("xc-cc-hud-panel--inactive"), true);
  findButton(root, "Next").click();
  root.querySelectorAll(".xc-cc-hud-slot").forEach((slot) => slot.click());
  findButton(root, "Next").click();
  assert.equal(bluePanel.classList.contains("xc-cc-hud-panel--inactive"), true);
  assert.equal(redPanel.classList.contains("xc-cc-hud-panel--inactive"), false);
  cleanup();
});

test("renderOverlay shows the hit banner for an explosion on an unchanged state", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  const state = makeDemoState();
  renderOverlay(overlay, { state });
  assert.equal(overlay.elements.banner.textContent, "");
  renderOverlay(overlay, { state, explosion: makeExplosion(60) });
  assert.match(overlay.elements.banner.textContent, /BIG HIT · 60/);
  const flight = makeExplosion(20);
  renderOverlay(overlay, { state, flight: { ...flight, progress: 0.5, position: ballPositionAt(flight.from, flight.to, 0.5, flight.lift) } });
  assert.equal(overlay.elements.banner.textContent, "");
});

test("cannons use the three-layer pack artwork with a pivoted barrel", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  assert.equal(overlay.elements.barrelBlue.getAttribute("transform"), "translate(116 125) rotate(-35) translate(-116 -125)");
  assert.equal(overlay.elements.barrelRed.getAttribute("transform"), "translate(116 125) rotate(-35) translate(-116 -125)");
  const artKeys = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.getAttribute?.("data-art")) artKeys.push(node.getAttribute("data-art"));
    (node.children || []).forEach(walk);
  };
  walk(overlay.root);
  ["arena-background", "cloud-layer", "castle-blue-intact", "castle-red-intact", "cannon-base-blue", "cannon-base-red", "cannon-barrel", "cannon-foreground", "hit-effect", "spark-burst", "smoke-puff", "victory-crown", "defeat-emblem"].forEach((key) => {
    assert.equal(artKeys.includes(key), true, `missing art ${key}`);
  });
});

test("only the active team's barrel is raised, the other rests lowered", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(overlay, { state: makeDemoState() });
  assert.equal(overlay.elements.barrelBlue.getAttribute("transform"), "translate(116 125) rotate(-35) translate(-116 -125)");
  assert.equal(overlay.elements.barrelRed.getAttribute("transform"), "translate(116 125) rotate(8) translate(-116 -125)");
  renderOverlay(overlay, {
    state: makeDemoState({ activeTeam: "red", currentVisit: null, phase: "visit" }),
  });
  assert.equal(overlay.elements.barrelBlue.getAttribute("transform"), "translate(116 125) rotate(8) translate(-116 -125)");
  assert.equal(overlay.elements.barrelRed.getAttribute("transform"), "translate(116 125) rotate(-35) translate(-116 -125)");
});

function artKeyOf(holder) {
  return holder?.children?.[0]?.getAttribute?.("data-art") ?? null;
}

test("renderOverlay swaps castle artwork by XP fraction and flags critical", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(overlay, {
    state: makeDemoState({
      teams: { blue: { xp: 720, maxXp: 720 }, red: { xp: 360, maxXp: 720 } },
    }),
  });
  assert.equal(artKeyOf(overlay.elements.castleRedArt), "castle-red-medium");
  assert.equal(artKeyOf(overlay.elements.castleBlueArt), "castle-blue-intact");
  renderOverlay(overlay, {
    state: makeDemoState({
      teams: { blue: { xp: 720, maxXp: 720 }, red: { xp: 100, maxXp: 720 } },
    }),
  });
  assert.equal(artKeyOf(overlay.elements.castleRedArt), "castle-red-critical");
  renderOverlay(overlay, {
    state: makeDemoState({
      teams: { blue: { xp: 720, maxXp: 720 }, red: { xp: 0, maxXp: 720 } },
    }),
  });
  assert.equal(artKeyOf(overlay.elements.castleRedArt), "castle-red-ruin");
});

test("style text defines recoil, smoke, damage numbers and stage-change animations", () => {
  const text = buildStyleText();
  assert.match(text, /@keyframes xc-cc-cannon-recoil/);
  assert.match(text, /@keyframes xc-cc-smoke-puff/);
  assert.match(text, /@keyframes xc-cc-effect-pop/);
  assert.match(text, /@keyframes xc-cc-damage-float/);
  assert.match(text, /@keyframes xc-cc-castle-stage-change/);
  assert.match(text, /\.xc-cc-damage--large\{font-size:38px/);
  assert.match(text, /\.xc-cc-hud-bar--critical/);
  assert.match(text, /\.xc-cc-cloud--slow\{animation:xc-cc-cloud-drift-slow/);
});

test("banner pill is only shown while banner text is visible", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  assert.equal(overlay.elements.bannerPill.style.getPropertyValue?.("display"), "none");
  renderOverlay(overlay, { state: makeDemoState(), explosion: makeExplosion(60) });
  assert.match(overlay.elements.banner.textContent, /BIG HIT · 60!/);
  assert.equal(overlay.elements.bannerPill.style.getPropertyValue?.("display"), "inline");
  renderOverlay(overlay, { state: makeDemoState({ currentVisit: null, phase: "visit", activeTeam: "red" }) });
  assert.equal(overlay.elements.banner.textContent, "");
  assert.equal(overlay.elements.bannerPill.style.getPropertyValue?.("display"), "none");
});

test("renderOverlay scales the explosion core and positions it via the outer group only", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(overlay, { state: makeDemoState(), explosion: makeExplosion(60) });
  assert.equal(overlay.elements.explosionCore.getAttribute("r"), String(explosionRadiusForScore(60)));
  assert.equal(overlay.elements.explosionCore.getAttribute("r"), "35");
  renderOverlay(overlay, { state: makeDemoState(), explosion: null });
  assert.equal(overlay.elements.explosionInner.classList.contains("xc-cc-explosion--active"), false);
  assert.equal(overlay.elements.explosion.style.getPropertyValue?.("display"), "none");
});

test("style text scopes explosion animation to the inner group and fixes transform pivots", () => {
  const text = buildStyleText();
  assert.match(text, /\.xc-cc-explosion--active\{animation:xc-cc-explosion-pop/);
  assert.match(text, /\.xc-cc-banner\{[^}]*transform-box:fill-box/);
  assert.match(text, /\.xc-cc-flag\{[^}]*transform-box:fill-box/);
  assert.match(text, /\.xc-cc-castle--hit\{[^}]*transform-box:fill-box/);
  assert.match(text, /\.xc-cc-cannon--active\{filter:drop-shadow/);
});

function findByClass(node, className) {
  if (!node || typeof node !== "object") return null;
  if ((node.classList?.contains?.(className)) === true) return node;
  for (const child of node.children || []) {
    const found = findByClass(child, className);
    if (found) return found;
  }
  return null;
}

test("mounted demo shows the lobby first and the HUD after starting a battle", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  assert.ok(root);
  assert.ok(findButton(root, "Start battle"));
  assert.ok(findButton(root, "Main menu"));
  assert.equal(findButton(root, "Shuffle teams"), null);
  assert.match(collectText(root), /Alice/);
  assert.match(collectText(root), /Ben/);
  assert.match(collectText(root), /SPIELER 1/);
  // Starting a battle hides the lobby and enables the HUD controls.
  findButton(root, "Start battle").click();
  const live = findByClass(root, "xc-cc-live");
  assert.ok(live);
  assert.equal(live.getAttribute("aria-live"), "polite");
  assert.equal(findButton(root, "Next").disabled, false);
  assert.equal(findButton(root, "Take-Out"), null);
  assert.equal(findButton(root, "Correct dart"), null);
  assert.ok(findButton(root, "Beenden"));
  assert.match(collectText(root), /360 \/ 360 XP/);
  assert.match(collectText(root), /Demo – kein Live-Spiel/);
  findButton(root, "Next").click();
  assert.equal(findButton(root, "Next").disabled, false);
  assert.match(live.textContent, /Alice, Dart 1 von 3/);
  const slots = [...root.querySelectorAll?.(".xc-cc-hud-slot") ?? []];
  if (slots.length === 3) {
    assert.equal(slots[0].disabled, false);
    slots[0].click();
    assert.equal(slots[0].disabled, false);
  }
  cleanup();
});

test("correct-dart popover picks a value from the attainable grid", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  findButton(root, "Start battle").click();
  findButton(root, "Next").click();
  const slot = root.querySelectorAll(".xc-cc-hud-slot")[0];
  slot.click();
  const before = Number(slot.textContent);
  slot.click();
  const popover = root.querySelectorAll(".xc-cc-correction")[0];
  assert.ok(popover);
  assert.equal(popover.classList.contains("xc-cc-correction--hidden"), false);
  const cells = [...popover.querySelectorAll(".xc-cc-correction__cell")];
  assert.equal(cells.length, 9);
  const target = cells.find((cell) => !cell.disabled && correctionCellScore(cell) !== before);
  assert.ok(target);
  target.click();
  assert.equal(popover.classList.contains("xc-cc-correction--hidden"), true);
  assert.equal(slot.classList.contains("xc-cc-hud-slot--correcting"), false);
  assert.equal(Number(slot.textContent), correctionCellScore(target));
  assert.match(collectText(root), new RegExp(`${360 - correctionCellScore(target)} / 360 XP`));
  cleanup();
});

test("correct-dart popover shows the board-field neighbours around the current dart", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  findButton(root, "Start battle").click();
  findButton(root, "Next").click();
  const slot = root.querySelectorAll(".xc-cc-hud-slot")[0];
  slot.click();
  const before = Number(slot.textContent);
  slot.click();
  const popover = root.querySelectorAll(".xc-cc-correction")[0];
  assert.equal(popover.classList.contains("xc-cc-correction--hidden"), false);
  const cells = [...popover.querySelectorAll(".xc-cc-correction__cell")];
  assert.equal(cells.length, 9);
  assert.equal(correctionCellScore(cells[4]), before);
  assert.equal(cells[4].disabled, true);
  assert.equal(popover.querySelectorAll(".xc-cc-correction__header")[0].textContent, `Ändere: ${cells[4].textContent}`);
  assert.equal(slot.classList.contains("xc-cc-hud-slot--correcting"), true);
  assert.ok(popover.querySelectorAll(".xc-cc-correction__connector")[0]);
  cells.forEach((cell, index) => {
    if (index === 4) return;
    // A different field can score the same value (e.g. D8 = 16);
    // such cells are disabled, all others are enabled.
    assert.equal(cell.disabled, correctionCellScore(cell) === before);
    assert.equal(ATTAINABLE_DART_SCORES.includes(correctionCellScore(cell)), true);
    assert.equal(cell.textContent, cell.getAttribute("aria-label"));
  });
  cleanup();
});

test("clicking outside the correction popover closes it", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  findButton(root, "Start battle").click();
  findButton(root, "Next").click();
  const slot = root.querySelectorAll(".xc-cc-hud-slot")[0];
  slot.click();
  slot.click();
  const popover = root.querySelectorAll(".xc-cc-correction")[0];
  assert.equal(popover.classList.contains("xc-cc-correction--hidden"), false);
  assert.equal(slot.classList.contains("xc-cc-hud-slot--correcting"), true);
  // A press inside the popover keeps it open.
  documentRef.dispatchEvent(new FakeEvent("mousedown", { target: popover }));
  assert.equal(popover.classList.contains("xc-cc-correction--hidden"), false);
  // A press outside the popover (e.g. on the scene) closes it.
  documentRef.dispatchEvent(new FakeEvent("mousedown", { target: root }));
  assert.equal(popover.classList.contains("xc-cc-correction--hidden"), true);
  assert.equal(slot.classList.contains("xc-cc-hud-slot--correcting"), false);
  cleanup();
});

test("correct-dart popover accepts a free two-digit value and rejects invalid ones", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  findButton(root, "Start battle").click();
  findButton(root, "Next").click();
  const slot = root.querySelectorAll(".xc-cc-hud-slot")[0];
  slot.click();
  const before = Number(slot.textContent);
  slot.click();
  const popover = root.querySelectorAll(".xc-cc-correction")[0];
  const input = popover.querySelectorAll(".xc-cc-correction__input")[0];
  assert.ok(input);
  input.value = "61";
  input.dispatchEvent(new FakeEvent("keydown", { key: "Enter" }));
  assert.equal(Number(slot.textContent), before);
  assert.equal(popover.classList.contains("xc-cc-correction--hidden"), false);
  assert.match(popover.querySelectorAll(".xc-cc-correction__error")[0].textContent, /Nur erreichbare Werte/);
  input.value = "60";
  input.dispatchEvent(new FakeEvent("keydown", { key: "Enter" }));
  assert.equal(Number(slot.textContent), 60);
  assert.equal(popover.classList.contains("xc-cc-correction--hidden"), true);
  assert.match(collectText(root), /300 \/ 360 XP/);
  cleanup();
});

test("board simulation only draws attainable dart scores", () => {
  let seed = 0;
  const random = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let index = 0; index < 200; index += 1) {
    const score = randomAttainableScore(random);
    assert.equal(ATTAINABLE_DART_SCORES.includes(score), true, `score ${score}`);
  }
  assert.equal(randomAttainableScore(() => 0.999, 60) !== 60, true);
  assert.equal(randomAttainableScore(() => 0), 0);
});

test("nextAttainableScore steps deterministically through the attainable set", () => {
  assert.equal(nextAttainableScore(0), 1);
  assert.equal(nextAttainableScore(20), 25);
  assert.equal(nextAttainableScore(60), 0);
});

test("controller reset restores XP with the same teams and correct-dart steps", () => {
  const controller = createCannonClashController({ reducedMotion: true, onRender: () => {} });
  controller.startDemo();
  controller.startVisit();
  controller.applyScore(20);
  assert.equal(controller.getState().teams.red.xp, 700);
  controller.replaceLastDart(nextAttainableScore(20));
  assert.equal(controller.getState().teams.red.xp, 695); // 20 -> 25
  controller.reset();
  assert.equal(controller.getState().teams.red.xp, 720);
  assert.deepEqual(controller.getState().teams.blue.playerIds, ["p1", "p3"]);
  assert.deepEqual(controller.getState().teams.red.playerIds, ["p2", "p4"]);
});

test("controller undo deletes the last dart, including a visit-ending third dart", () => {
  const controller = createCannonClashController({ reducedMotion: true, onRender: () => {} });
  controller.startDemo();
  controller.startVisit();
  controller.applyScore(20);
  controller.applyScore(30);
  assert.equal(controller.getState().teams.red.xp, 670);
  assert.equal(controller.canUndo(), true);
  controller.undo();
  assert.deepEqual(controller.getState().currentVisit.darts, [20]);
  assert.equal(controller.getState().teams.red.xp, 700);
  controller.applyScore(30);
  controller.applyScore(10);
  assert.equal(controller.getState().currentVisit, null);
  controller.undo();
  assert.deepEqual(controller.getState().currentVisit.darts, [20, 30]);
  assert.equal(controller.getState().teams.red.xp, 670);
  // startVisit is a no-op while the visit is open; undo stays available.
  controller.startVisit();
  assert.equal(controller.canUndo(), true);
  controller.undo();
  assert.deepEqual(controller.getState().currentVisit.darts, [20]);
  controller.undo();
  assert.deepEqual(controller.getState().currentVisit.darts, []);
  assert.equal(controller.canUndo(), false);
  const before = controller.getState();
  assert.equal(controller.undo().state, before);
});

test("mounted Rückgängig deletes the last dart and enables/disables correctly", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  findButton(root, "Start battle").click();
  assert.equal(findButton(root, "Rückgängig").disabled, true);
  findButton(root, "Next").click();
  const slot = root.querySelectorAll(".xc-cc-hud-slot")[0];
  slot.click();
  assert.equal(findButton(root, "Rückgängig").disabled, false);
  findButton(root, "Rückgängig").click();
  assert.equal(slot.textContent, "—");
  assert.match(collectText(root), /360 \/ 360 XP/);
  assert.equal(findButton(root, "Rückgängig").disabled, true);
  cleanup();
});

test("controller nextTurn ends a set early with a take-out announcement", () => {
  const renders = [];
  const controller = createCannonClashController({ reducedMotion: true, onRender: (view) => renders.push(view) });
  controller.startDemo();
  controller.nextTurn();
  assert.equal(controller.getState().currentVisit.playerId, "p1");
  controller.applyScore(20);
  controller.nextTurn();
  assert.equal(controller.getState().currentVisit.playerId, "p2");
  assert.deepEqual(controller.getState().currentVisit.darts, []);
  assert.match(renders.at(-1).announcement ?? "", /TAKE-OUT · Nächster: Ben/);
  assert.equal(controller.getState().teams.red.xp, 700);
});

test("mounted Next ends the current set and Beenden returns to the lobby", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  findButton(root, "Start battle").click();
  findButton(root, "Next").click();
  const slots = root.querySelectorAll(".xc-cc-hud-slot");
  slots[0].click();
  assert.equal(findButton(root, "Next").disabled, false);
  findButton(root, "Next").click();
  assert.match(collectText(root), /TAKE-OUT · Nächster: Ben/);
  assert.equal(root.querySelectorAll(".xc-cc-hud-slot")[0].textContent, "—");
  assert.match(collectText(root), /▶ Ben/);
  findButton(root, "Beenden").click();
  assert.equal(root.querySelectorAll(".xc-cc-confirm")[0].classList.contains("xc-cc-confirm--hidden"), false);
  assert.equal(root.querySelectorAll(".xc-cc-lobby")[0].classList.contains("xc-cc-lobby--hidden"), true);
  findButton(root, "Ja, beenden").click();
  assert.equal(root.querySelectorAll(".xc-cc-lobby")[0].classList.contains("xc-cc-lobby--hidden"), false);
  assert.match(collectText(root), /360 \/ 360 XP/);
  cleanup();
});

test("Beenden asks for confirmation and Abbrechen keeps the battle", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  findButton(root, "Start battle").click();
  assert.equal(findButton(root, "Reset"), null);
  findButton(root, "Beenden").click();
  assert.equal(root.querySelectorAll(".xc-cc-confirm")[0].classList.contains("xc-cc-confirm--hidden"), false);
  findButton(root, "Abbrechen").click();
  assert.equal(root.querySelectorAll(".xc-cc-confirm")[0].classList.contains("xc-cc-confirm--hidden"), true);
  assert.equal(root.querySelectorAll(".xc-cc-lobby")[0].classList.contains("xc-cc-lobby--hidden"), true);
  cleanup();
});

test("lobby player names can be edited before starting a battle", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  findButton(root, "Alice").click();
  const input = root.querySelectorAll(".xc-cc-lobby-rename")[0];
  assert.ok(input);
  assert.equal(input.value, "Alice");
  input.value = "Thomas";
  input.dispatchEvent(new FakeEvent("keydown", { key: "Enter" }));
  assert.match(collectText(root), /Thomas/);
  findButton(root, "Start battle").click();
  assert.match(collectText(root), /Thomas/);
  assert.equal(findButton(root, "Cara"), null);
  cleanup();
});

test("controller startMatch uses the selected players and teams", () => {
  const controller = createCannonClashController({ reducedMotion: true, onRender: () => {} });
  const players = DEMO_ROSTER.slice(0, 2).map((player) => ({ id: player.id, name: player.name }));
  const result = controller.startMatch(players, createAlternatingDemoTeams(players));
  assert.equal(result.state.playerCount, 2);
  assert.equal(result.state.teams.blue.maxXp, 360);
  assert.deepEqual(result.state.teams.blue.playerIds, ["p1"]);
  assert.deepEqual(result.state.teams.red.playerIds, ["p2"]);
});
