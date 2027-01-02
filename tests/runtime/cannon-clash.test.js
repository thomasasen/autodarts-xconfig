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
  HIT_STOP_MIN_SCORE,
  HIT_STOP_MS,
  nextAttainableScore,
  randomAttainableScore,
  shakeClassForScore,
} from "../../src/features/cannon-clash/logic.js";
import { ART } from "../../src/features/cannon-clash/art.js";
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

function selectLobbyOption(root,label,value) {
  const field=root.querySelectorAll("select").find(node=>node.getAttribute("aria-label")===label);
  assert.ok(field,label);field.value=value;field.dispatchEvent(new FakeEvent("change"));
}
function chooseLegacyMode(root) {
  selectLobbyOption(root,"Punktewertung","classic");
  selectLobbyOption(root,"Spielabschluss","classic");
  selectLobbyOption(root,"Spielzeit","expert");
}
function startLegacyDemo(root) {
  chooseLegacyMode(root);
  findButton(root,"Ohne Board ausprobieren").click();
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

function mount(enabled = true, extra = {}) {
  const documentRef = new FakeDocument();
  const windowRef = createFakeWindow({ documentRef });
  const domGuards = createDomGuards();
  const cleanup = initializeCannonClash({
    documentRef,
    windowRef,
    domGuards,
    config: { getFeatureConfig: () => ({ enabled, debug: false }) },
    ...extra,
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

test("tile replacer adds the demo alongside the native Cannon Clash tile", () => {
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
  // The self-contained approved SVG is mounted once, retaining the native
  // host class, accessible button label and original official neighbor.
  const svg = demoTiles[0].children[0];
  assert.equal(svg.getAttribute("viewBox"), "0 0 1600 900");
  assert.equal(svg.getAttribute("preserveAspectRatio"), "xMidYMid meet");
  assert.equal(svg.getAttribute("aria-hidden"), "true");
  assert.equal(svg.children[0].getAttribute("data-art"), "menu-arcade-versus");
  assert.equal(demoTiles[0].children.length, 1, "no duplicate HTML badge");
  assert.match(demoTiles[0].getAttribute("aria-label"), /Cannon Clash \(Lokal\)/);
  assert.match(demoTiles[0].getAttribute("class"), /host-tile/);
  assert.equal(original.style.getPropertyValue("display"), "");
  const cover = ART["menu-arcade-versus"];
  assert.equal(cover.viewBox, "0 0 1600 900");
  assert.match(cover.inner, />VS<\/text>/);
  assert.match(cover.inner, />CANNON CLASH<\/text>/);
  assert.equal([...cover.inner.matchAll(/>LOKAL<\/text>/g)].length, 1);
  assert.match(cover.inner, /blue fantasy game carriage/);
  assert.match(cover.inner, /red fantasy game carriage/);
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
  startLegacyDemo(root);
  findButton(root, "Spiel starten").click();
  const slots = root.querySelectorAll(".xc-cc-hud-slot");
  assert.equal(slots.length, 4);
  assert.equal(slots[3].classList.contains("xc-cc-hud-slot--total"), true);
  slots.slice(0, 2).forEach((slot) => {
    assert.equal(slot.disabled, false);
    slot.click();
  });
  const thrownSum = slots.slice(0, 2).reduce((sum, slot) => sum + Number(slot.textContent), 0);
  assert.equal(slots[3].querySelectorAll(".xc-cc-hud-slot--total-value")[0].textContent, String(thrownSum));
  slots[2].click();
  // The completed visit stays on display until the darts are taken out.
  const completedSum = slots.slice(0, 3).reduce((sum, slot) => sum + Number(slot.textContent), 0);
  assert.equal(slots[3].querySelectorAll(".xc-cc-hud-slot--total-value")[0].textContent, String(completedSum));
  assert.equal(slots[0].disabled, true);
  assert.equal(findButton(root, "Nächster Spieler"), null);
  assert.equal(findButton(root, "Pfeile abgezogen").disabled, false);
  findButton(root, "Pfeile abgezogen").click();
  assert.match(findByClass(root, "xc-cc-live").textContent, /Nächster Spieler: Ben/);
  assert.equal(slots[0].textContent, "—");
  cleanup();
});

test("ballPositionAt follows a parabolic arc peaking above the straight line", () => {
  const from = { x: 100, y: 300 };
  const to = { x: 300, y: 300 };
  assert.deepEqual(ballPositionAt(from, to, 0), { x: 100, y: 300 });
  assert.deepEqual(ballPositionAt(from, to, 1), { x: 300, y: 300 });
  assert.equal(ballPositionAt(from, to, 0.5).y, 180);
});

test("flightForEvent launches misses from either team into the river", () => {
  for (const [team, from, to] of [["blue", {x:293,y:376},{x:450,y:424}],["red",{x:667,y:376},{x:510,y:424}]]) {
    const miss = flightForEvent({type:"dartFired",score:0,team});
    assert.deepEqual(miss.from,from);
    assert.deepEqual(miss.to,to);
    assert.equal(miss.durationMs,650);
    assert.ok(ballPositionAt(miss.from,miss.to,.5,miss.lift).y<miss.from.y);
  }
  assert.equal(flightForEvent({type:"dartFired",score:-1,team:"blue"}),null);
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

test("enqueueEvents queues misses and scoring darts, not visit events", () => {
  const queue = createAnimationQueue({ requestFrame: () => 1, cancelFrame: () => {} });
  queue.enqueueEvents([
    { type: "visitStarted", visitId: "visit-1" },
    { type: "dartFired", score: 0, team: "blue", visitId: "visit-1", dartIndex: 1 },
    { type: "dartFired", score: 25, team: "blue", visitId: "visit-1", dartIndex: 2 },
  ]);
  assert.equal(queue.pendingCount, 2);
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

test("scene SVG anchors the slice to the bottom so cannons stay visible above the HUD", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  assert.equal(overlay.elements.scene.getAttribute("preserveAspectRatio"), "xMidYMax slice");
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
  assert.equal(renders.at(-1).notice, "Pfeile abziehen: kein Dart geworfen");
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
    requestFrame: () => 1,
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
  startLegacyDemo(root);
  findButton(root, "Spiel starten").click();
  root.querySelectorAll(".xc-cc-hud-slot").forEach((slot) => slot.click());
  findButton(root, "Pfeile abgezogen").click();
  assert.match(collectText(root), /▶ Ben/);
  cleanup();
});

test("the player who is not at bat is greyed out in the HUD", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  startLegacyDemo(root);
  const panels = root.querySelectorAll(".xc-cc-hud-panel");
  const [bluePanel, , redPanel] = panels;
  assert.equal(bluePanel.classList.contains("xc-cc-hud-panel--inactive"), false);
  assert.equal(redPanel.classList.contains("xc-cc-hud-panel--inactive"), true);
  findButton(root, "Spiel starten").click();
  root.querySelectorAll(".xc-cc-hud-slot").forEach((slot) => slot.click());
  findButton(root, "Pfeile abgezogen").click();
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
  assert.equal(artKeyOf(overlay.elements.castleRedArt), "castle-red-damage-50");
  assert.equal(artKeyOf(overlay.elements.castleBlueArt), "castle-blue-intact");
  renderOverlay(overlay, {
    state: makeDemoState({
      teams: { blue: { xp: 720, maxXp: 720 }, red: { xp: 100, maxXp: 720 } },
    }),
  });
  assert.equal(artKeyOf(overlay.elements.castleRedArt), "castle-red-damage-80");
  renderOverlay(overlay, {
    state: makeDemoState({
      teams: { blue: { xp: 720, maxXp: 720 }, red: { xp: 0, maxXp: 720 } },
    }),
  });
  assert.equal(artKeyOf(overlay.elements.castleRedArt), "castle-red-ruin");
});

test("ten living castle stages follow each exact 10% loss boundary; zero is the separate ruin", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  for (const team of ["blue", "red"]) {
    for (let loss = 0; loss <= 100; loss += 1) {
      const teams = { blue: { xp: 100, maxXp: 100 }, red: { xp: 100, maxXp: 100 } };
      teams[team].xp = 100 - loss;
      renderOverlay(overlay, { state: makeDemoState({ teams }), reducedMotion: true });
      const stage = loss === 100 ? "ruin" : loss < 10 ? "intact" : `damage-${Math.floor(loss / 10) * 10}`;
      const key = `castle-${team}-${stage}`;
      assert.equal(artKeyOf(overlay.elements.castles[team].art), key, `${team}: ${loss}% loss`);
      assert.ok(ART[key], key);
      assert.equal(ART[key].viewBox, "0 0 480 360");
      assert.equal(overlay.elements.castles[team].cracks.getAttribute("clip-path"), `url(#xc-cc-art-${key}-damage)`);
      const flagCount = [...ART[key].inner.matchAll(/class="xc-cc-tower-flag"/g)].length;
      assert.equal(flagCount, loss < 20 ? 2 : loss < 40 ? 1 : 0);
    }
  }
  assert.match(buildStyleText(), /@keyframes xc-cc-tower-flag-wave/);
});

test("damaged artwork silhouettes monotonically approach the original ruin contour", () => {
  for (const team of ["blue", "red"]) {
    let previous = null;
    for (const stage of [...Array.from({ length: 9 }, (_, i) => `damage-${(i + 1) * 10}`), "ruin"]) {
      const inner = ART[`castle-${team}-${stage}`].inner;
      const outline = inner.match(/<clipPath id="[^"]+-damage"><path d="([^"V]+)/)[1];
      const coordinates = outline.match(/\d+/g).map(Number);
      if (previous) {
        assert.equal(coordinates.length, previous.length);
        for (let i = 0; i < coordinates.length; i += 2) {
          assert.equal(coordinates[i], previous[i]);
          assert.ok(coordinates[i + 1] >= previous[i + 1], `${team} ${stage} cannot restore masonry`);
        }
        assert.notDeepEqual(coordinates, previous, `${team} ${stage} must be a distinct damage image`);
      }
      previous = coordinates;
    }
  }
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
  assert.equal(overlay.elements.bannerPill.style.getPropertyValue?.("display"), "none", "dedicated BIG HIT badge replaces header");
  assert.equal(displayOf(overlay.elements.bigBadge), "block");
  renderOverlay(overlay, { state: makeDemoState({ currentVisit: null, phase: "visit", activeTeam: "red" }) });
  assert.equal(overlay.elements.banner.textContent, "");
  assert.equal(overlay.elements.bannerPill.style.getPropertyValue?.("display"), "none");
});

test("renderOverlay scales the explosion core and positions it via the outer group only", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(overlay, { state: makeDemoState(), explosion: makeExplosion(60) });
  assert.equal(overlay.elements.explosionCore.getAttribute("r"), String(explosionRadiusForScore(60)));
  assert.equal(overlay.elements.explosionCore.getAttribute("r"), "49");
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
  assert.ok(findButton(root, "Ohne Board ausprobieren"));
  assert.ok(findButton(root, "Hauptmenü"));
  assert.ok(findButton(root, "Teams mischen"));
  assert.match(collectText(root), /Alice/);
  assert.match(collectText(root), /Ben/);
  assert.match(collectText(root), /TEAM BLAU/);
  // Starting a battle hides the lobby and enables the HUD controls.
  startLegacyDemo(root);
  const live = findByClass(root, "xc-cc-live");
  assert.ok(live);
  assert.equal(live.getAttribute("aria-live"), "polite");
  assert.equal(findButton(root, "Spiel starten").disabled, false);
  assert.match(live.textContent, /Bereit.*Spiel starten/);
  assert.match(findByClass(root, "xc-cc-demo-info").textContent, /Spiel starten.*freien Dart-Slots/);
  const initialSlots = root.querySelectorAll(".xc-cc-hud-slot").slice(0, 3);
  assert.equal(initialSlots.length, 3);
  assert.ok(initialSlots.every(slot => slot.disabled));
  assert.equal(findButton(root, "Take-Out"), null);
  assert.equal(findButton(root, "Correct dart"), null);
  assert.ok(findButton(root, "Beenden"));
  assert.match(collectText(root), /360 \/ 360 XP/);
  assert.match(collectText(root), /Demo – kein Live-Spiel/);
  findButton(root, "Spiel starten").click();
  assert.equal(findButton(root, "Nächster Spieler").disabled, false);
  assert.equal(findButton(root, "Spiel starten"), null);
  assert.match(findByClass(root, "xc-cc-demo-info").textContent, /Klick auf einen freien Dart-Slot/);
  assert.ok(initialSlots.every(slot => !slot.disabled));
  assert.match(live.textContent, /Nächster Spieler: Alice/);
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
  startLegacyDemo(root);
  findButton(root, "Spiel starten").click();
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
  startLegacyDemo(root);
  findButton(root, "Spiel starten").click();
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
  startLegacyDemo(root);
  findButton(root, "Spiel starten").click();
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
  startLegacyDemo(root);
  findButton(root, "Spiel starten").click();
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
  startLegacyDemo(root);
  assert.equal(findButton(root, "Rückgängig").disabled, true);
  findButton(root, "Spiel starten").click();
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
  assert.match(renders.at(-1).announcement ?? "", /Vorzeitig abgezogen · Nächster: Ben/);
  assert.equal(controller.getState().teams.red.xp, 700);
});

test("controller nextTurn after a completed visit announces the next player", () => {
  const renders = [];
  const controller = createCannonClashController({ reducedMotion: true, onRender: (view) => renders.push(view) });
  controller.startDemo();
  controller.nextTurn();
  controller.applyScore(20);
  controller.applyScore(20);
  controller.applyScore(20);
  assert.equal(controller.getState().currentVisit, null);
  controller.nextTurn();
  assert.equal(controller.getState().currentVisit.playerId, "p2");
  assert.match(renders.at(-1).announcement ?? "", /Nächster Spieler: Ben/);
});

test("mounted Nächster Spieler ends the current set and Beenden returns to the lobby", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  startLegacyDemo(root);
  findButton(root, "Spiel starten").click();
  const slots = root.querySelectorAll(".xc-cc-hud-slot");
  slots[0].click();
  assert.equal(findButton(root, "Nächster Spieler").disabled, false);
  findButton(root, "Nächster Spieler").click();
  assert.match(collectText(root), /Vorzeitig abgezogen · Nächster: Ben/);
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

test("lobby start-XP presets and free input set the battle XP pool", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  assert.equal(findButton(root, "501").getAttribute("aria-pressed"), "false");
  findButton(root, "501").click();
  assert.equal(findButton(root, "501").getAttribute("aria-pressed"), "true");
  startLegacyDemo(root);
  assert.match(collectText(root), /1002 \/ 1002 XP/);
  findButton(root, "Beenden").click();
  findButton(root, "Ja, beenden").click();
  const input = root.querySelectorAll(".xc-cc-lobby-xp-input")[0];
  assert.ok(input);
  input.value = "400";
  input.dispatchEvent(new FakeEvent("keydown", { key: "Enter" }));
  startLegacyDemo(root);
  assert.match(collectText(root), /800 \/ 800 XP/);
  cleanup();
});

test("Beenden asks for confirmation and Abbrechen keeps the battle", () => {
  const { documentRef, cleanup } = mount();
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  startLegacyDemo(root);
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
  const input = root.querySelectorAll(".xc-cc-lobby-rename")[0];
  assert.ok(input);
  assert.equal(input.value, "Alice");
  input.value = "Thomas";
  input.dispatchEvent(new FakeEvent("input"));
  assert.equal(input.value,"Thomas");
  startLegacyDemo(root);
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

// ----- Wave 1 effects: ember trail, hit-stop, shockwave, castle smoke -----

function queueWithCallbacks() {
  const callbacks = new Map();
  let nextId = 1;
  return {
    callbacks,
    requestFrame: (callback) => {
      const id = nextId;
      nextId += 1;
      callbacks.set(id, callback);
      return id;
    },
    cancelFrame: (id) => callbacks.delete(id),
    // One-shot like real requestAnimationFrame: the fired callback is
    // removed before invocation, so a missing schedule() during the
    // freeze (or a missing cancelFrame) cannot hide behind stale entries.
    fireLast(timestamp) {
      const lastEntry = [...callbacks.entries()].at(-1);
      assert.ok(lastEntry, "expected a scheduled frame callback");
      callbacks.delete(lastEntry[0]);
      lastEntry[1](timestamp);
    },
  };
}

test("hit-stop freezes big hits briefly before completion", () => {
  const rig = queueWithCallbacks();
  const completed = [];
  const queue = createAnimationQueue({
    requestFrame: rig.requestFrame,
    cancelFrame: rig.cancelFrame,
    onFlightComplete: (flight) => completed.push(flight.score),
  });
  const flight = makeExplosion(HIT_STOP_MIN_SCORE);
  queue.enqueue(flight);
  rig.fireLast(1000); // flight starts
  // First frame at progress 1 sets freezeDeadline = timestamp + HIT_STOP_MS.
  rig.fireLast(1000 + flight.durationMs);
  assert.deepEqual(completed, []);
  assert.equal(queue.pendingCount, 1);
  assert.equal(rig.callbacks.size, 1, "freeze must schedule a new frame");
  rig.fireLast(1000 + flight.durationMs + HIT_STOP_MS - 1); // still freezing
  assert.deepEqual(completed, []);
  assert.equal(rig.callbacks.size, 1, "freeze must keep rescheduling");
  rig.fireLast(1000 + flight.durationMs + HIT_STOP_MS + 1); // freeze over
  assert.deepEqual(completed, [HIT_STOP_MIN_SCORE]);
  assert.equal(rig.callbacks.size, 0, "no frame remains after completion");
});

test("hit-stop does not delay smaller darts and cancelAll during freeze is safe", () => {
  const rig = queueWithCallbacks();
  const completed = [];
  const queue = createAnimationQueue({
    requestFrame: rig.requestFrame,
    cancelFrame: rig.cancelFrame,
    onFlightComplete: (flight) => completed.push(flight.score),
  });
  queue.enqueue(makeExplosion(40));
  rig.fireLast(1000);
  rig.fireLast(1000 + 10000);
  assert.deepEqual(completed, [40]);

  const bigFlight = makeExplosion(60);
  queue.enqueue(bigFlight);
  rig.fireLast(20000);
  rig.fireLast(20000 + bigFlight.durationMs + 10); // inside the freeze window
  assert.equal(rig.callbacks.size, 1, "freeze frame is pending");
  queue.cancelAll();
  assert.deepEqual(completed, [40]);
  assert.equal(queue.pendingCount, 0);
  assert.equal(rig.callbacks.size, 0, "cancelAll must cancel the pending freeze frame");
});

test("hit-stop is skipped entirely under reduced motion", () => {
  const rig = queueWithCallbacks();
  const completed = [];
  const queue = createAnimationQueue({
    requestFrame: rig.requestFrame,
    cancelFrame: rig.cancelFrame,
    reducedMotion: true,
    onFlightComplete: (flight) => completed.push(flight.score),
  });
  queue.enqueue(makeExplosion(60));
  assert.deepEqual(completed, [60]);
  assert.equal(rig.callbacks.size, 0, "reduced motion never schedules a frame");
});

test("setLiveState during a hit-stop freeze cancels the flight without an explosion", () => {
  const rig = queueWithCallbacks();
  const renders = [];
  const controller = createCannonClashController({
    requestFrame: rig.requestFrame,
    cancelFrame: rig.cancelFrame,
    onRender: (view) => renders.push(view),
  });
  controller.startDemo();
  controller.startVisit();
  controller.applyScore(60);
  const flight = makeExplosion(60);
  rig.fireLast(1000); // flight starts
  rig.fireLast(1000 + flight.durationMs); // progress 1 -> freeze begins
  assert.equal(renders.at(-1).explosion, null);
  assert.equal(rig.callbacks.size, 1, "freeze frame is pending");
  const liveState = makeDemoState();
  const result = controller.setLiveState(liveState);
  assert.equal(result.state, liveState);
  assert.equal(rig.callbacks.size, 0, "setLiveState cancels the pending freeze frame");
  assert.ok(renders.every((view) => view.explosion === null), "no explosion render after cancel");
});

function displayOf(node) {
  // FakeStyleDecl stores values via setProperty only; there is no
  // `display` accessor. Fall back to the `style` attribute when the
  // setDisplay() attribute branch was taken.
  if (typeof node.style?.getPropertyValue === "function") {
    const value = node.style.getPropertyValue("display");
    if (value) {
      return value;
    }
  }
  if (node.style?.display) {
    return node.style.display;
  }
  const match = node.getAttribute?.("style")?.match(/display:\s*([^;]+)/);
  return match ? match[1] : "";
}

function renderFlight(score, progress = 0.5, reducedMotion = false) {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  const flight = { ...makeExplosion(score), progress, position: ballPositionAt(makeExplosion(score).from, makeExplosion(score).to, progress, makeExplosion(score).lift) };
  renderOverlay(overlay, { state: makeDemoState(), flight, explosion: null, reducedMotion });
  return overlay;
}

test("ember trail shows for medium and large darts, not for small or reduced motion", () => {
  const large = renderFlight(45);
  const visibleLarge = large.elements.embers.filter((ember) => displayOf(ember) !== "none");
  assert.ok(visibleLarge.length > 0);
  assert.ok(visibleLarge.every((ember) => ember.classList.contains("xc-cc-ember--large")));

  const medium = renderFlight(25);
  const visibleMedium = medium.elements.embers.filter((ember) => displayOf(ember) !== "none");
  assert.ok(visibleMedium.length > 0);
  assert.ok(visibleMedium.every((ember) => ember.classList.contains("xc-cc-ember--medium")));

  const boundary = renderFlight(20);
  assert.ok(boundary.elements.embers.some((ember) => displayOf(ember) !== "none"), "score 20 shows embers");
  const belowBoundary = renderFlight(19);
  assert.equal(belowBoundary.elements.embers.filter((ember) => displayOf(ember) !== "none").length, 0);

  const atStart = renderFlight(45, 0);
  assert.equal(atStart.elements.embers.filter((ember) => displayOf(ember) !== "none").length, 0, "progress 0 hides embers");

  const small = renderFlight(10);
  assert.equal(small.elements.embers.filter((ember) => displayOf(ember) !== "none").length, 0);

  const reduced = renderFlight(45, 0.5, true);
  assert.equal(reduced.elements.embers.filter((ember) => displayOf(ember) !== "none").length, 0);
});

test("big hits trigger shockwave ring and flash, smaller ones do not", () => {
  const big = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(big, { state: makeDemoState(), flight: null, explosion: makeExplosion(60), reducedMotion: false });
  assert.equal(big.elements.shockwaveRing.classList.contains("xc-cc-shockwave--active"), true);
  assert.equal(displayOf(big.elements.flash), "inline");

  const small = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(small, { state: makeDemoState(), flight: null, explosion: makeExplosion(30), reducedMotion: false });
  assert.equal(small.elements.shockwaveRing.classList.contains("xc-cc-shockwave--active"), false);
  assert.equal(displayOf(small.elements.flash), "none");

  const boundary = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(boundary, { state: makeDemoState(), flight: null, explosion: makeExplosion(50), reducedMotion: false });
  assert.equal(boundary.elements.shockwaveRing.classList.contains("xc-cc-shockwave--active"), true, "score 50 triggers the shockwave");
  assert.equal(displayOf(boundary.elements.flash), "inline");

  const reduced = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(reduced, { state: makeDemoState(), flight: null, explosion: makeExplosion(60), reducedMotion: true });
  assert.equal(reduced.elements.shockwaveRing.classList.contains("xc-cc-shockwave--active"), false, "reduced motion never activates the shockwave");
  assert.equal(displayOf(reduced.elements.flash), "none");
});

test("critical castles glow and smoke, intact castles do not", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(overlay, {
    state: makeDemoState({ teams: { blue: { xp: 720, maxXp: 720 }, red: { xp: 100, maxXp: 720 } } }),
    reducedMotion: false,
  });
  assert.equal(overlay.elements.castleRedArt.classList.contains("xc-cc-castle--glowing"), true);
  assert.ok(overlay.elements.castleSmokeRed.every((node) => displayOf(node) === "inline"));
  assert.equal(overlay.elements.castleBlueArt.classList.contains("xc-cc-castle--glowing"), false);
  assert.ok(overlay.elements.castleSmokeBlue.every((node) => displayOf(node) === "none"));

  const ruin = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(ruin, {
    state: makeDemoState({ teams: { blue: { xp: 720, maxXp: 720 }, red: { xp: 0, maxXp: 720 } } }),
    reducedMotion: false,
  });
  assert.equal(ruin.elements.castleRedArt.classList.contains("xc-cc-castle--glowing"), false, "ruin must not glow");
  assert.ok(ruin.elements.castleSmokeRed.every((node) => displayOf(node) === "none"), "attaching to an existing ruin must not replay smoke");
});

test("explosions render damage numbers with tier classes and float, reduced motion omits the float", () => {
  const large = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(large, { state: makeDemoState(), flight: null, explosion: makeExplosion(60), reducedMotion: false });
  assert.equal(large.elements.damageNumber.textContent, "-60");
  assert.equal(displayOf(large.elements.damageNumber), "inline");
  assert.ok(large.elements.damageNumber.classList.contains("xc-cc-damage--large"));
  assert.ok(large.elements.damageNumber.classList.contains("xc-cc-damage--float"));

  const small = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(small, { state: makeDemoState(), flight: null, explosion: makeExplosion(10), reducedMotion: false });
  assert.equal(small.elements.damageNumber.textContent, "-10");
  assert.ok(small.elements.damageNumber.classList.contains("xc-cc-damage--small"));

  const reduced = buildCannonClashOverlay(new FakeDocument());
  renderOverlay(reduced, { state: makeDemoState(), flight: null, explosion: makeExplosion(60), reducedMotion: true });
  assert.equal(reduced.elements.damageNumber.textContent, "-60");
  assert.ok(!reduced.elements.damageNumber.classList.contains("xc-cc-damage--float"), "reduced motion omits the float pop");
});

test("damage number pop keyframes and gold large tier exist in the stylesheet", () => {
  const css = buildStyleText();
  assert.match(css, /@keyframes xc-cc-damage-float\{0%\{opacity:0;transform:translateY\(6px\) scale\(\.6\)\}/);
  assert.match(css, /\.xc-cc-damage--large\{font-size:38px;fill:#fbbf24\}/);
  assert.match(css, /@keyframes xc-cc-shockwave/);
  assert.match(css, /@keyframes xc-cc-flash/);
  assert.match(css, /@keyframes xc-cc-castle-smoke-puff/);
  assert.match(css, /\.xc-cc-castle--glowing/);
  assert.match(css, /\.xc-cc-ember--large/);
});

test("queued impacts draw XP-based cracks in order and undo/reset restore the exact length", () => {
  const overlay = buildCannonClashOverlay(new FakeDocument());
  const rig = queueWithCallbacks();
  const controller = createCannonClashController({ ...rig, onRender: (view) => renderOverlay(overlay, view) });
  const offset = (team) => Number(overlay.elements.castles[team].cracks.children[0].getAttribute("stroke-dashoffset"));
  controller.startDemo();
  controller.startVisit();
  controller.applyScore(20);
  controller.applyScore(40);
  assert.equal(offset("red"), 100);
  rig.fireLast(0);
  rig.fireLast(600);
  const first = offset("red");
  assert.ok(first < 100);
  rig.fireLast(1300);
  assert.ok(offset("red") < first);
  assert.equal(offset("blue"), 100);
  controller.undo();
  assert.equal(offset("red"), first);
  assert.equal(overlay.elements.castles.red.cracks.classList.contains("xc-cc-cracks--growing"), false);
  controller.applyScore(40);
  controller.replaceLastDart(0);
  assert.equal(controller.queue.pendingCount, 0);
  assert.equal(offset("red"), first);
  controller.reset();
  assert.equal(offset("red"), 100);
});

test("a stale barrel frame cannot reverse a rapid turn change", (t) => {
  const rig = queueWithCallbacks();
  const previous = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = rig.requestFrame;
  t.after(() => {
    if (previous === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = previous;
  });
  const overlay = buildCannonClashOverlay(new FakeDocument());
  const blue = makeDemoState();
  const red = makeDemoState({ activeTeam: "red", currentVisit: null });
  renderOverlay(overlay, { state: blue, reducedMotion: true });
  renderOverlay(overlay, { state: red });
  renderOverlay(overlay, { state: blue, undo: true });
  while (rig.callbacks.size) rig.fireLast(performance.now() + 500);
  assert.match(overlay.elements.barrelBlue.getAttribute("transform"), /rotate\(-35\)/);
  assert.match(overlay.elements.barrelRed.getAttribute("transform"), /rotate\(8\)/);
});

test("red can win too: only the defeated masonry falls, never a barrel or reduced-motion castle", () => {
  for (const reducedMotion of [false, true]) {
    const overlay = buildCannonClashOverlay(new FakeDocument());
    const { castles, crown, defeat, barrelBlue } = overlay.elements;
    const before = makeDemoState({ activeTeam: "red", currentVisit: null });
    const after = { ...before, phase: "finished", winner: "red", teams: { ...before.teams, blue: { xp: 0, maxXp: 720 } } };
    renderOverlay(overlay, { state: before, reducedMotion });
    const pivot = barrelBlue.getAttribute("transform");
    renderOverlay(overlay, { state: after, reducedMotion });
    assert.equal(artKeyOf(castles.blue.art), "castle-blue-ruin");
    assert.equal(castles.blue.falling.children.length, reducedMotion ? 0 : 1);
    assert.equal(castles.red.falling.children.length, 0);
    assert.equal(barrelBlue.getAttribute("transform"), pivot);
    assert.equal(crown.getAttribute("x"), "725");
    assert.equal(defeat.getAttribute("x"), "180");
    renderOverlay(overlay, { state: before, undo: true, reducedMotion });
    assert.equal(castles.blue.falling.children.length, 0);
    assert.equal(displayOf(defeat), "none");
    assert.equal(artKeyOf(castles.blue.art), "castle-blue-intact");
  }
});

test("the HUD retains a third miss, recomputes the streak on undo and clears it on take-out", (t) => {
  const { documentRef, cleanup } = mount();
  t.after(cleanup);
  const random = t.mock.method(Math, "random", () => 0.999);
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  startLegacyDemo(root);
  findButton(root, "Spiel starten").click();
  const slots = root.querySelectorAll(".xc-cc-hud-slot");
  const total = findByClass(root, "xc-cc-hud-slot--total-value");
  const fire = findByClass(root, "xc-cc-fire");
  const miss = findByClass(root, "xc-cc-miss");
  slots[0].click();
  slots[1].click();
  assert.match(collectText(fire), /ON FIRE ×2/);
  assert.equal(total.textContent, "120");
  random.mock.mockImplementation(() => 0);
  slots[2].click();
  assert.equal(displayOf(miss), "none", "splash waits for landing, not the HUD score");
  assert.equal(displayOf(fire), "none");
  assert.equal(total.textContent, "120");
  findButton(root, "Rückgängig").click();
  assert.equal(displayOf(miss), "none");
  assert.equal(displayOf(fire), "inline");
  assert.equal(total.getAttribute("data-count"), null);
  slots[2].click();
  findButton(root, "Pfeile abgezogen").click();
  assert.equal(displayOf(miss), "none");
  assert.equal(total.textContent, "0");
});

test("a winning dart stays in the visit total until undo, including overkill", (t) => {
  const { documentRef, cleanup } = mount();
  t.after(cleanup);
  t.mock.method(Math, "random", () => 0.999);
  const root = findByTestId(documentRef.body, "cannon-clash-overlay");
  const xp = findByClass(root, "xc-cc-lobby-xp-input");
  xp.value = "20";
  xp.dispatchEvent(new FakeEvent("keydown", { key: "Enter" }));
  startLegacyDemo(root);
  findButton(root, "Spiel starten").click();
  const total = findByClass(root, "xc-cc-hud-slot--total-value");
  findByClass(root, "xc-cc-hud-slot").click();
  assert.equal(total.textContent, "60");
  assert.match(collectText(root), /0 \/ 40 XP/);
  findButton(root, "Rückgängig").click();
  assert.equal(total.textContent, "0");
  assert.equal(total.getAttribute("data-count"), null);
});

test("independent board lobby uses snapshots to score and disables simulated controls", async () => {
  const requests = [];
  const { documentRef, cleanup } = mount(true, {
    gmRequest: (request) => { requests.push(request); return { abort() {} }; },
  });
  const result = (throws = [], event = "Throw detected", status = "Throw") => {
    const req = requests.shift();
    assert.ok(req);
    req.onload({ status: 200, finalUrl: req.url, responseText: JSON.stringify({
      connected: true, running: true, status, event, numThrows: throws.length, throws,
    }) });
  };
  try {
    const root = findByTestId(documentRef.body, "cannon-clash-overlay");
    assert.equal(requests.length, 0);
    const input = root.querySelectorAll(".xc-cc-lobby-input")[0];
    chooseLegacyMode(root);
    const startBoard = findButton(root, "Am Dartboard starten");
    input.value = "8.8.8.8";
    startBoard.click();
    assert.equal(requests.length, 0);
    input.value = "192.168.1.2";
    startBoard.click();
    result([], "Started");
    const slots = root.querySelectorAll(".xc-cc-hud-slot");
    assert.equal(slots[0].disabled, true);
    assert.equal(findButton(root, "Nächster Spieler").disabled, true);
    assert.match(collectText(root), /Board \(experimentell\)/);
    const observe = async (...snapshot) => {
      await new Promise((resolve) => setTimeout(resolve, 550));
      result(...snapshot);
    };
    const physicalDart = (name, x, y, number) => ({
      bouncer: false, coords: { x, y },
      segment: { bed: "SingleInner", multiplier: 1, name, number },
    });
    const first = [
      physicalDart("S16", -0.368672100739552, -0.31659362240059824, 16),
      physicalDart("S13", 0.12598714823013998, 0.042904365985786404, 13),
      physicalDart("S5", -0.07304585442811472, 0.40226006158434147, 5),
    ];
    await observe(first.slice(0, 1));
    assert.equal(slots[0].textContent, "16");
    await observe(first.slice(0, 2));
    await observe(first, "Throw detected", "Takeout");
    assert.equal(slots[2].textContent, "5");
    assert.match(collectText(root), /326 \/ 360 XP/);
    await observe(first, "Takeout started", "Takeout in progress");
    await observe([], "Takeout finished");
    assert.equal(slots[0].textContent, "—");
    const second = [
      physicalDart("S18", 0.2618208976615821, 0.3118121161806499, 18),
      physicalDart("S18", 0.22532421352120338, 0.2404656900876052, 18),
    ];
    await observe(second.slice(0, 1));
    await observe(second);
    assert.equal(slots[0].textContent, "18");
    assert.equal(slots[1].textContent, "18");
    assert.match(collectText(root), /324 \/ 360 XP/);
    assert.match(collectText(root), /326 \/ 360 XP/);
    await observe(second, "Takeout started", "Takeout in progress");
    await observe([], "Takeout finished");
    assert.equal(slots[0].textContent, "—");
    findButton(root, "Beenden").click();
    findButton(root, "Ja, beenden").click();
    assert.equal(startBoard.disabled, false);
    assert.equal(findButton(root, "Ohne Board ausprobieren").disabled, false);
  } finally { cleanup(); }
});

test("local roster adds bots and uses a bot visit after human takeout", async () => {
  const { documentRef, cleanup } = mount();
  try {
    const root = findByTestId(documentRef.body, "cannon-clash-overlay");
    const select = root.querySelectorAll("select").find((node) => node.getAttribute("aria-label") === "Teilnehmerart Spielerplatz 2");
    assert.equal(select.children.length,12);
    select.value = "5";
    select.dispatchEvent(new FakeEvent("change"));
    assert.match(collectText(root), /Level 5 · 60\+ PPR/);
    startLegacyDemo(root);
    findButton(root, "Nächster Spieler").click();
    // Empty visit is deliberately not advanced; simulate a human dart.
    const slots = root.querySelectorAll(".xc-cc-hud-slot");
    slots[0].click();
    findButton(root, "Nächster Spieler").click();
    assert.equal(findButton(root, "Nächster Spieler").disabled, true);
    assert.equal(slots[0].disabled, true);
    await new Promise((resolve) => setTimeout(resolve, 2700));
    assert.match(slots[0].textContent, /^\d+$/);
    findButton(root, "Beenden").click();
    findButton(root, "Ja, beenden").click();
    assert.equal(findButton(root, "Ohne Board ausprobieren").disabled, false);
  } finally { cleanup(); }
});

test("mounted situational bot uses Bull to finish low opposing XP instead of unconditional T20", async () => {
  const savedRandom=Math.random;Math.random=()=>.999999;
  let cleanup;
  try {
    const mounted=mount();cleanup=mounted.cleanup;
    const root=findByTestId(mounted.documentRef.body,"cannon-clash-overlay");
    selectLobbyOption(root,"Teilnehmerart Spielerplatz 1","1");
    selectLobbyOption(root,"Bot-Tempo Spieler 1","fast");
    chooseLegacyMode(root);
    const xp=root.querySelectorAll(".xc-cc-lobby-xp-input")[0];
    xp.value="1";xp.dispatchEvent(new FakeEvent("blur"));
    findButton(root,"Ohne Board ausprobieren").click();
    // The production coordinator's independent scatter draw is deliberately
    // almost centered on its selected aim in this deterministic fixture.
    await new Promise(resolve=>setTimeout(resolve,750));
    const slots=root.querySelectorAll(".xc-cc-hud-slot");
    assert.ok(["25","50"].includes(slots[0].textContent),slots[0].textContent);
    assert.match(collectText(root),/TEAM BLAU GEWINNT/i);
  } finally {cleanup?.();Math.random=savedRandom;}
});

test("mounted Level 2 Classic bot uses the verified R5 strategic Bull aim over multiple visits",async()=>{
 const savedRandom=Math.random;Math.random=()=>.999999;
 let cleanup;
 try{
  const mounted=mount();cleanup=mounted.cleanup;
  const root=findByTestId(mounted.documentRef.body,"cannon-clash-overlay");
  selectLobbyOption(root,"Teilnehmerart Spielerplatz 1","2");selectLobbyOption(root,"Bot-Tempo Spieler 1","fast");
  chooseLegacyMode(root);const xp=root.querySelectorAll(".xc-cc-lobby-xp-input")[0];
  xp.value="30";xp.dispatchEvent(new FakeEvent("blur"));
  findButton(root,"Ohne Board ausprobieren").click();
  await new Promise(resolve=>setTimeout(resolve,750));
  const slots=root.querySelectorAll(".xc-cc-hud-slot");assert.equal(slots[0].textContent,"25");
  assert.doesNotMatch(collectText(root),/TEAM BLAU GEWINNT/i);
 }finally{cleanup?.();Math.random=savedRandom;}
});

test("native lobby import previews names and explicitly selected types without cloud writes", async () => {
  const documentRef = new FakeDocument();
  const uuid = "00000000-0000-0000-0000-000000000001";
  const windowRef = createFakeWindow({documentRef, href: `https://play.autodarts.com/lobby/${uuid}`});
  const requests = [];
  windowRef.fetch = async (url, request) => {
    requests.push({url, request});
    return {ok:true, json:async () => ({players:[{name:"Gast"},{name:"Bot",cpuPPR:60}]})};
  };
  const cleanup = initializeCannonClash({
    documentRef, windowRef, domGuards: createDomGuards(),
    config: {getFeatureConfig: () => ({enabled:true})},
  });
  try {
    windowRef.dispatchEvent({type:"xc-cc-auth-captured",detail:{token:"fixture-token"}});
    const root = findByTestId(documentRef.body, "cannon-clash-overlay");
    findButton(documentRef.body, "Cannon Clash · Autodarts-Spieler übernehmen").click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(requests.length, 1);
    assert.equal(requests[0].request.method, "GET");
    assert.equal(requests[0].url, `https://api.autodarts.com/gs/v0/lobbies/${uuid}`);
    const selectors = root.querySelectorAll("select");
    selectors.find((s) => s.getAttribute("aria-label") === "Gast: Teilnehmerart").value = "human";
    selectors.find((s) => s.getAttribute("aria-label") === "Bot: Teilnehmerart").value = "5";
    findButton(root, "Auswahl übernehmen").click();
    assert.equal(root.querySelectorAll(".xc-cc-lobby-rename")[0].value,"Gast");
    assert.match(collectText(root),/Level 5 · 60\+ PPR/);
    startLegacyDemo(root);
    assert.match(collectText(root), /native Lobby zuerst/);
    windowRef.history.pushState({}, "", "/lobbies");
    startLegacyDemo(root);
    assert.match(collectText(root), /Gast/);
    assert.equal(requests.length, 1);
  } finally { cleanup(); }
});

test("board physically thrown dart during bot turn stops without scoring it", async () => {
  const requests = [];
  const {documentRef, cleanup} = mount(true, {
    gmRequest: (req) => { requests.push(req); return {abort(){}}; },
  });
  const reply = (throws = [], event = "Throw detected") => {
    const req = requests.shift();
    assert.ok(req);
    req.onload({status:200, finalUrl:req.url, responseText:JSON.stringify({
      connected:true, running:true, status:"Throw", event, numThrows:throws.length, throws,
    })});
  };
  try {
    const root = findByTestId(documentRef.body, "cannon-clash-overlay");
    const select = root.querySelectorAll("select").find((node)=>node.getAttribute("aria-label")==="Teilnehmerart Spielerplatz 2");
    select.value="5"; select.dispatchEvent(new FakeEvent("change"));
    // Human Alice starts, then the remaining bot takes over.
    root.querySelectorAll(".xc-cc-lobby-input")[0].value = "192.168.1.2";
    chooseLegacyMode(root);
    findButton(root, "Am Dartboard starten").click();
    reply([], "Started");
    await new Promise((resolve) => setTimeout(resolve, 550));
    reply([{segment:{name:"S1"},coords:{x:1,y:1}}]);
    await new Promise((resolve) => setTimeout(resolve, 550));
    reply([], "Takeout finished");
    await new Promise((resolve) => setTimeout(resolve, 550));
    reply([{segment:{name:"T20"},coords:{x:2,y:2}}]);
    assert.match(collectText(root), /Board gestoppt: unerwartete physische Board-Aktivität/);
    assert.match(collectText(root), /360 \/ 360 XP/);
    assert.match(collectText(root), /359 \/ 360 XP/);
    assert.equal(requests.length, 0);
  } finally { cleanup(); }
});

// Real mounted game, serialized mock Board GETs. Hold a request across the
// end of a bot visit; never replace the actual scheduler or scoring reducer.
async function waitForCannonBoard(predicate,label,timeout=3500){
  const deadline=Date.now()+timeout;
  while(!predicate()&&Date.now()<deadline)await new Promise(r=>setTimeout(r,25));
  assert.ok(predicate(),label);
}
function mountCannonHandoff(numPlayers=2){
  const requests=[];const mounted=mount(true,{gmRequest:req=>{requests.push(req);return{abort(){}};}});
  const root=findByTestId(mounted.documentRef.body,"cannon-clash-overlay");
  for(let n=2;n<numPlayers;n++)findButton(root,"＋ Spielerplatz hinzufügen").click();
  for(let n=1;n<=(numPlayers===2?1:2);n++){
    selectLobbyOption(root,"Teilnehmerart Spielerplatz "+n,"5");selectLobbyOption(root,"Bot-Tempo Spieler "+n,"fast");
  }
  chooseLegacyMode(root);root.querySelectorAll(".xc-cc-lobby-input")[0].value="192.168.1.2";
  const reply=(throws=[],event="Throw detected")=>{
    const req=requests.shift();assert.ok(req,"pending GET");assert.equal(req.method,"GET");
    req.onload({status:200,finalUrl:req.url,responseText:JSON.stringify({connected:true,running:true,status:"Throw",event,numThrows:throws.length,throws})});
  };
  findButton(root,"Am Dartboard starten").click();reply([],"Started");
  return {...mounted,root,requests,reply};
}

test("Cannon Board handoff does not release human from a GET started before the bot ended, including pause/resume",async()=>{
  const savedRandom=Math.random;Math.random=()=>.999999;let fixture;
  try{
    fixture=mountCannonHandoff();const {root,requests,reply}=fixture;
    const text=()=>collectText(root),waiting=()=>/Warte auf leeres Board nach Bot-Aufnahme/.test(text());
    await waitForCannonBoard(()=>requests.length===1,"held old GET");
    await waitForCannonBoard(waiting,"bot visit complete");
    reply();assert.ok(waiting(),"stale empty GET cannot release human");
    findButton(root,"Pause").click();assert.match(text(),/PAUSE/);
    await waitForCannonBoard(()=>requests.length===1,"paused GET");
    findButton(root,"Fortsetzen").click();reply();assert.match(text(),/Board wird geprüft/);
    await waitForCannonBoard(()=>requests.length===1,"fresh resume GET");
    reply();assert.ok(waiting(),"resume does not bypass handoff barrier");
    await waitForCannonBoard(()=>requests.length===1,"fresh handoff GET");
    reply();assert.match(text(),/Wirf und ziehe die Darts am Board ab/);
    await waitForCannonBoard(()=>requests.length===1,"human GET");
    reply([{segment:{name:"S1"},coords:{x:1,y:1}}]);
    assert.equal(root.querySelectorAll(".xc-cc-hud-slot")[0].textContent,"1");
    assert.doesNotMatch(text(),/Board gestoppt/);
  }finally{fixture?.cleanup();Math.random=savedRandom;}
});

test("Cannon Board handoff gates consecutive bots and rejects physical activity before fresh empty confirmation",async()=>{
  const savedRandom=Math.random;Math.random=()=>.999999;let fixture;
  try{
    fixture=mountCannonHandoff(4);const {root,requests,reply}=fixture;
    const text=()=>collectText(root),waiting=()=>/Warte auf leeres Board nach Bot-Aufnahme/.test(text());
    await waitForCannonBoard(()=>requests.length===1,"held first bot GET");
    await waitForCannonBoard(waiting,"first bot visit complete");
    reply();assert.ok(waiting(),"next bot cannot begin from stale empty GET");
    await waitForCannonBoard(()=>requests.length===1,"fresh second-bot handoff");
    reply();assert.match(text(),/Bot Stufe 5 wirft/);
    await waitForCannonBoard(()=>requests.length===1,"held second bot GET");
    await waitForCannonBoard(waiting,"second bot visit complete");
    reply();assert.ok(waiting(),"second stale GET cannot release human");
    await waitForCannonBoard(()=>requests.length===1,"physical activity before confirmation");
    const xpBefore=text().match(/\d+ \/ \d+ XP/g);
    assert.ok(xpBefore?.length);
    reply([{segment:{name:"T20"},coords:{x:1,y:1}}]);
    assert.match(text(),/Board gestoppt: unerwartete physische Board-Aktivität/);
    assert.deepEqual(text().match(/\d+ \/ \d+ XP/g),xpBefore);
    assert.equal(root.querySelectorAll(".xc-cc-hud-slot")[0].textContent,"—");
    assert.equal(requests.length,0);
  }finally{fixture?.cleanup();Math.random=savedRandom;}
});

test("physical board is the primary start, remembers the address and never falls back to demo", () => {
  const documentRef = new FakeDocument();
  const windowRef = createFakeWindow({documentRef});
  const requests = [];
  const key = "autodarts-xconfig.cannon-clash.board-ip";
  windowRef.localStorage.setItem(key, "192.168.9.8");
  const cleanup = initializeCannonClash({
    documentRef, windowRef, domGuards: createDomGuards(),
    config: {getFeatureConfig: () => ({enabled:true})},
    gmRequest: (req) => { requests.push(req); return {abort(){}}; },
  });
  try {
    const root = findByTestId(documentRef.body, "cannon-clash-overlay");
    const start = findButton(root, "Am Dartboard starten");
    const demo = findButton(root, "Ohne Board ausprobieren");
    const input = root.querySelectorAll(".xc-cc-lobby-input")[0];
    assert.equal(start.classList.contains("xc-cc-primary"), true);
    assert.equal(demo.classList.contains("xc-cc-primary"), false);
    assert.equal(input.value, "192.168.9.8");
    // No implicit connection: the user starts a match.
    assert.equal(requests.length, 0);
    start.click();
    assert.equal(requests[0].url, "http://192.168.9.8:3180/api/state");
    requests[0].onload({status:403, finalUrl:requests[0].url,responseText:""});
    assert.match(collectText(root), /Board-Zugriff verweigert/);
    assert.match(collectText(root), /Keine Demo gestartet/);
    assert.equal(start.disabled, false);
    assert.equal(demo.disabled, false);
    input.value = "192.168.9.9:3180";
    start.click();
    assert.equal(windowRef.localStorage.getItem(key), "192.168.9.9");
    requests[1].onload({status:200, finalUrl:requests[1].url,responseText:JSON.stringify({connected:true,running:false,numThrows:0})});
    assert.match(collectText(root), /Erkennung ist angehalten/);
    assert.equal(root.querySelectorAll(".xc-cc-lobby")[0].classList.contains("xc-cc-lobby--hidden"), false);
  } finally { cleanup(); }
});

test("miss is a normal queued flight, splashes at landing, never damages the castle", () => {
  const rig = queueWithCallbacks();
  const overlay = buildCannonClashOverlay(new FakeDocument());
  const sounds = [];
  const views = [];
  const game = createCannonClashController({
    requestFrame: rig.requestFrame, cancelFrame: rig.cancelFrame,
    onSound: (event) => sounds.push(event),
    onRender: (view) => { views.push(view); renderOverlay(overlay,view); },
  });
  game.startDemo();
  game.startVisit();
  const start = game.getState();
  sounds.length = 0;
  game.applyScore(0);
  game.applyScore(20);
  assert.equal(game.queue.pendingCount,2);
  assert.equal(game.getState().teams.red.xp,start.teams.red.xp-20);
  assert.equal(displayOf(overlay.elements.visitArt.miss),"none");
  rig.fireLast(0);
  assert.equal(overlay.elements.ball.getAttribute("cx"),"293");
  assert.equal(overlay.elements.ball.getAttribute("cy"),"376");
  assert.equal(overlay.elements.recoilBlue.classList.contains("xc-cc-cannon--recoil"),true);
  rig.fireLast(325);
  assert.ok(Number(overlay.elements.ball.getAttribute("cx"))>293);
  assert.equal(displayOf(overlay.elements.visitArt.miss),"none");
  rig.fireLast(650);
  const splash=views.find(view=>view.splash);
  assert.ok(splash);
  assert.equal(splash.sceneState.teams.red.xp,start.teams.red.xp);
  assert.equal(splash.explosion,null);
  assert.equal(overlay.elements.visitArt.miss.getAttribute("transform"),"translate(450 424)");
  assert.equal(displayOf(overlay.elements.visitArt.miss),"inline");
  assert.deepEqual(sounds.map(event=>event.type),["shot","miss","shot"]);
  rig.fireLast(1250);
  assert.equal(displayOf(overlay.elements.visitArt.miss),"none");
  assert.deepEqual(sounds.map(event=>event.type),["shot","miss","shot","impact"]);
  game.nextTurn();
  sounds.length=0;
  game.applyScore(0);
  rig.fireLast(2000);
  assert.equal(overlay.elements.ball.getAttribute("cx"),"667");
  rig.fireLast(2650);
  assert.equal(overlay.elements.visitArt.miss.getAttribute("transform"),"translate(510 424)");
  assert.equal(displayOf(overlay.elements.explosion),"none");
  assert.deepEqual(sounds.map(event=>event.type),["shot","miss"]);
  game.undo();
  assert.equal(displayOf(overlay.elements.visitArt.miss),"none");
  assert.equal(sounds.at(-1).type,"cancel");
  game.applyScore(0);
  rig.fireLast(3000);
  game.reset();
  assert.equal(displayOf(overlay.elements.ball),"none");
  assert.equal(game.queue.pendingCount,0);
});

test("lobby one choice per slot preserves human names, duplicate bot levels and balanced roster", () => {
  const {documentRef,cleanup}=mount();
  try {
    const root=findByTestId(documentRef.body,"cannon-clash-overlay");
    const slot=(n)=>root.querySelectorAll("select").find(s=>s.getAttribute("aria-label")===`Teilnehmerart Spielerplatz ${n}`);
    const change=(n,v)=>{const s=slot(n);s.value=v;s.dispatchEvent(new FakeEvent("change"))};
    assert.equal(slot(1).children.length,12);
    assert.deepEqual([...slot(1).children].map(o=>o.textContent),["Mensch",...Array.from({length:11},(_,i)=>`Bot Stufe ${i+1} · ${(i+2)*10}+ PPR`)]);
    change(2,"6");
    assert.equal(root.querySelectorAll(".xc-party-player-name").length,2);
    const speed=root.querySelectorAll(".xc-party-player-speed").find(node=>node.getAttribute("aria-label")==="Bot-Tempo Spieler 2");
    assert.equal(speed.hidden,false);speed.value="fast";speed.dispatchEvent(new FakeEvent("change"));
    assert.equal(root.querySelectorAll(".xc-party-player-speed").find(node=>node.getAttribute("aria-label")==="Bot-Tempo Spieler 1").hidden,true);
    assert.match(collectText(root),/70\+ PPR/);
    findButton(root,"＋ Spielerplatz hinzufügen").click();
    change(3,"6");
    assert.equal(slot(2).value,"6");
    assert.equal(slot(3).value,"6");
    change(2,"human");
    assert.equal(root.querySelectorAll(".xc-cc-lobby-rename").find(node=>node.getAttribute("aria-label")==="Spielername Spielerplatz 2").value,"Ben");
    assert.equal(root.querySelectorAll(".xc-cc-lobby-slot").length,3);
  } finally {cleanup()}
});


test("only T20, T19, T18 and Bullseye receive extra big-hit juice", () => {
  for (const [score,segment] of [[60,"T20"],[57,"T19"],[54,"T18"],[50,"BULLSEYE"],[51,null],[48,null]]) {
    for (const team of ["blue","red"]) {
      const fx=buildCannonClashOverlay(new FakeDocument());
      const state=makeDemoState();
      const f=flightForEvent({type:"dartFired",score,team,visitId:"v",dartIndex:1});
      renderOverlay(fx,{state,flight:{...f,progress:.1,position:ballPositionAt(f.from,f.to,.1,f.lift)},reducedMotion:false});
      assert.equal(fx.elements.ball.classList.contains("xc-cc-ball--big"),Boolean(segment));
      assert.equal(displayOf(fx.elements.flightFlame),segment?"inline":"none");
      assert.ok(Number(fx.elements.ball.getAttribute("r")) >= (6+score*.14));
      if(segment) assert.ok(Number(fx.elements.ball.getAttribute("r")) > (6+score*.14)*1.3);
      assert.equal((team==="blue"?fx.elements.smokeBlue:fx.elements.smokeRed).classList.contains("xc-cc-smoke--big"),false,"not an initial frame");
      renderOverlay(fx,{state,explosion:f,reducedMotion:false});
      assert.equal(displayOf(fx.elements.bigBadge),segment?"block":"none");
      assert.equal(fx.elements.scene.classList.contains("xc-cc-scene--big-hit"),Boolean(segment));
      if(segment) assert.match(fx.elements.bigDetail.textContent,new RegExp(segment));
      renderOverlay(fx,{state,undo:true});
      assert.equal(displayOf(fx.elements.bigBadge),"none");
      assert.equal(fx.elements.scene.classList.contains("xc-cc-scene--big-hit"),false);
      assert.equal(displayOf(fx.elements.flightFlame),"none");
      renderOverlay(fx,{state,explosion:f,reducedMotion:true});
      assert.equal(fx.elements.bigBadge.classList.contains("xc-cc-big-hit--active"),false);
      assert.equal(displayOf(fx.elements.flash),"none");
    }
  }
});

test("castle collapse uses independent clipped pieces and delays win presentation only for an animated loss", () => {
  for (const winner of ["blue","red"]) {
    const other=winner==="blue"?"red":"blue";
    const overlay=buildCannonClashOverlay(new FakeDocument());
    const before=makeDemoState();
    const after={...before,phase:"finished",winner,teams:{...before.teams,[other]:{xp:0,maxXp:720}}};
    const loser=overlay.elements.castles[other], anchor=loser.group.getAttribute("transform");
    renderOverlay(overlay,{state:before});
    renderOverlay(overlay,{state:after,explosion:flightForEvent({type:"dartFired",score:60,team:winner})});
    assert.equal(artKeyOf(loser.art),`castle-${other}-ruin`);
    assert.equal(loser.group.getAttribute("transform"),anchor);
    assert.equal(loser.falling.querySelectorAll(".xc-cc-collapse-fragment").length,5);
    assert.equal(loser.falling.querySelectorAll(".xc-cc-collapse-block").length,9);
    assert.equal(loser.falling.querySelectorAll(".xc-cc-collapse-dust-puff").length,8);
    assert.equal(overlay.elements.castles[winner].falling.children.length,0);
    assert.ok(overlay.root.classList.contains("xc-cc-win-delayed"));
    assert.equal(overlay.elements.confetti.children[0].style.getPropertyValue("animation-delay"),"900ms");
    renderOverlay(overlay,{state:before,undo:true});
    assert.equal(loser.falling.children.length,0);
    assert.equal(overlay.root.classList.contains("xc-cc-win-delayed"),false);
    assert.equal(artKeyOf(loser.art),`castle-${other}-intact`);
    renderOverlay(overlay,{state:after,reducedMotion:true});
    assert.equal(loser.falling.children.length,0);
    assert.equal(overlay.root.classList.contains("xc-cc-win-delayed"),false);
    assert.equal(overlay.elements.confetti.children.length,0);
  }
  const styles=buildStyleText();
  assert.match(styles,/xc-cc-collapse-fragment var\(--xc-duration\)/);
  assert.match(styles,/xc-cc-win-delayed \.xc-cc-banner--win\{animation-delay:900ms\}/);
  assert.match(styles,/\.xc-cc-banner\.xc-cc-banner--win\{animation:xc-cc-banner-win/);
  assert.doesNotMatch(styles,/xc-cc-falling:not\(:empty\)/);
  assert.doesNotMatch(styles,/@keyframes xc-cc-collapse\{/);
});
test("only final ruin SVGs contain char and dying smoke; team colors remain", () => {
  for (const [team, color] of [["blue", "#2e8bef"], ["red", "#ed494d"]]) {
    const key=`castle-${team}-ruin`;
    assert.match(ART[key].inner,/class="xc-cc-ruin-char"/);
    assert.ok(ART[key].inner.includes(color));
    assert.match(ART[key].inner,/stop-color="#615b52"/);
    for(const stage of ["intact", ...Array.from({ length: 9 }, (_, i) => `damage-${(i + 1) * 10}`)]) assert.doesNotMatch(ART[`castle-${team}-${stage}`].inner,/xc-cc-ruin-char/);
    const overlay=buildCannonClashOverlay(new FakeDocument());
    const before=makeDemoState();
    const winner=team==="blue"?"red":"blue";
    const after={...before,phase:"finished",winner,teams:{...before.teams,[team]:{xp:0,maxXp:720}}};
    renderOverlay(overlay,{state:before});
    const anchor=overlay.elements.castles[team].group.getAttribute("transform");
    renderOverlay(overlay,{state:after});
    const smoke=team==="blue"?overlay.elements.castleSmokeBlue:overlay.elements.castleSmokeRed;
    assert.equal(overlay.elements.castles[team].group.getAttribute("transform"),anchor);
    assert.ok(smoke.every(n=>n.classList.contains("xc-cc-castle-smoke--dying")&&!n.classList.contains("xc-cc-castle-smoke--puff")&&n.getAttribute("cy")==="345"));
    assert.equal(overlay.elements.castles[team].art.classList.contains("xc-cc-castle--glowing"),false);
    renderOverlay(overlay,{state:after,reducedMotion:true});
    assert.ok(smoke.every(n=>displayOf(n)==="none"));
    renderOverlay(overlay,{state:before,undo:true});
    assert.equal(artKeyOf(overlay.elements.castles[team].art),`castle-${team}-intact`);
  }
});


test("finished loser alone shows burning ruins and scattered cannon wreckage; undo and reset restore intact view", () => {
  for (const [team, suffix, winner, other] of [["blue","Blue","red","Red"],["red","Red","blue","Blue"]]) {
    const overlay = buildCannonClashOverlay(new FakeDocument());
    const initial = makeDemoState();
    const lost = {...initial, phase:"finished", winner, teams:{...initial.teams, [team]:{xp:0,maxXp:720}}};
    const view = overlay.elements;
    const art = view.castles[team].art;
    const intactTransform = view[`cannon${suffix}`].getAttribute("transform");
    renderOverlay(overlay,{state:initial});
    assert.equal(displayOf(view[`wreck${suffix}`]),"none");
    for (const reducedMotion of [false,true]) {
      renderOverlay(overlay,{state:lost,reducedMotion});
      assert.equal(art.classList.contains("xc-cc-castle-art--defeated"),true);
      assert.equal(view.castles[winner].art.classList.contains("xc-cc-castle-art--defeated"),false);
      assert.equal(displayOf(view[`wreck${suffix}`]),"inline");
      assert.equal(displayOf(view[`recoil${suffix}`]),"none");
      assert.equal(displayOf(view[`wreck${other}`]),"none");
      assert.equal(displayOf(view[`recoil${other}`]),"inline");
      assert.equal(view[`cannon${suffix}`].getAttribute("transform"),intactTransform);
      renderOverlay(overlay,{state:initial,reducedMotion,undo:true});
      assert.equal(art.classList.contains("xc-cc-castle-art--defeated"),false);
      assert.equal(displayOf(view[`wreck${suffix}`]),"none");
      assert.equal(displayOf(view[`recoil${suffix}`]),"inline");
    }
    renderOverlay(overlay,{state:lost});
    renderOverlay(overlay,{state:null});
    assert.equal(art.classList.contains("xc-cc-castle-art--defeated"),false);
    assert.equal(displayOf(view[`wreck${suffix}`]),"none");
    assert.equal(displayOf(view[`recoil${suffix}`]),"inline");
    assert.match(ART[`castle-${team}-ruin`].inner,/class="xc-cc-ruin-fire"/);
    assert.equal(ART[`cannon-ruin-${team}`].viewBox,"0 0 320 240");
    assert.doesNotMatch(ART[`castle-${team}-damage-90`].inner,/xc-cc-ruin-fire/);
  }
  assert.match(buildStyleText(), /@keyframes xc-cc-ruin-flame/);
});

test("fair controller holds provisional zero through correction and announces final outcome once",()=>{
  const sounds=[], controller=createCannonClashController({reducedMotion:true,onSound:event=>sounds.push(event)});
  controller.startMatch([{id:"a",name:"A"},{id:"b",name:"B"}],{blue:["a"],red:["b"]},{play:{finish:"fair",seed:0,starter:"blue",maxXp:60,tactics:false}});
  controller.startVisit();
  for(const score of [60,0,0])controller.applyScore(score);
  assert.equal(controller.getState().phase,"visit");assert.equal(controller.getState().winner,null);
  assert.equal(controller.replaceAcceptedDarts([{score:20},{score:0},{score:0}]),true);
  assert.equal(controller.getState().teams.red.xp,40);
  assert.equal(controller.replaceAcceptedDarts([{score:60},{score:0},{score:0}]),true);
  controller.nextTurn();assert.equal(controller.getState().winner,null);
  for(const score of [20,10,10])controller.applyScore(score);
  controller.nextTurn();assert.equal(controller.getState().winner,"blue");
  assert.equal(controller.getState().phase,"finished");
  const soundTypes=sounds.map(sound=>typeof sound==="string"?sound:sound.type);
  assert.equal(soundTypes.filter(type=>type==="victory").length,1);
});

test("tactical local board correction retains third dart, corrects exact segment and safely pauses",async()=>{
  const requests=[];const {documentRef,cleanup}=mount(true,{gmRequest:req=>{requests.push(req);return{abort(){}};}});
  const reply=(throws=[],event="Throw detected",status="Throw")=>{
    const req=requests.shift();assert.ok(req,"pending GET");
    req.onload({status:200,finalUrl:req.url,responseText:JSON.stringify({connected:true,running:true,status,event,numThrows:throws.length,throws})});
  };
  const observe=async(...snapshot)=>{await new Promise(r=>setTimeout(r,550));reply(...snapshot);};
  try{
    const root=findByTestId(documentRef.body,"cannon-clash-overlay");
    selectLobbyOption(root,"Punktewertung","tactics");selectLobbyOption(root,"Spielzeit","expert");
    root.querySelectorAll(".xc-cc-lobby-input")[0].value="192.168.1.2";
    findButton(root,"Am Dartboard starten").click();reply([],"Started");
    assert.match(collectText(root),/BONUSZIEL/);
    const slots=root.querySelectorAll(".xc-cc-hud-slot");
    const dart=(name,x)=>({segment:{name},coords:{x,y:1}});
    const before=[dart("S20",1),dart("S4",2),dart("S1",3)];
    await observe(before);
    assert.equal(slots[0].textContent,"S20 20");assert.equal(slots[2].textContent,"S1 1");
    const corrected=[dart("D10",1),before[1],before[2]];
    await observe(corrected);assert.equal(slots[0].textContent,"D10 20");
    assert.doesNotMatch(collectText(root),/Board gestoppt/);
    findButton(root,"Pause").click();assert.match(collectText(root),/PAUSE/);
    await observe(corrected);findButton(root,"Fortsetzen").click();
    await observe(corrected);assert.doesNotMatch(collectText(root),/Board gestoppt/);
    await observe([],"Takeout finished");assert.equal(slots[0].textContent,"—");
  }finally{cleanup();}
});

test("lobby distinguishes points rules from match finishing rules",(t)=>{
  const {documentRef,cleanup}=mount();t.after(cleanup);
  const root=findByTestId(documentRef.body,"cannon-clash-overlay");
  const points=root.querySelectorAll("select").find(node=>node.getAttribute("aria-label")==="Punktewertung");
  const finish=root.querySelectorAll("select").find(node=>node.getAttribute("aria-label")==="Spielabschluss");
  assert.deepEqual(points.children.map(option=>option.textContent),["Classic (Dartwert)","Taktik (Zielbonus)"]);
  assert.deepEqual(finish.children.map(option=>option.textContent),["Sofort-KO (Classic)","Fair (gleiche Aufnahmen)"]);
  assert.equal(points.value,"classic");assert.equal(finish.value,"classic");
  const goal = root.querySelectorAll(".xc-cc-duration-info")[0];
  assert.match(goal.textContent, /Lebenspunkte.*Dartwert = Schaden.*0 XP/);
  selectLobbyOption(root,"Punktewertung","tactics");assert.equal(finish.value,"fair");assert.equal(finish.disabled,true);
  assert.match(goal.textContent, /Zieltreffer \+15 Schaden.*\+30\/Aufnahme.*gleiche Aufnahmen/);
  selectLobbyOption(root,"Punktewertung","classic");assert.equal(finish.disabled,false);
  selectLobbyOption(root,"Spielabschluss","classic");assert.equal(finish.value,"classic");
});

test("lobby adjustable pace updates estimated XP; default remains 35 seconds",(t)=>{
  const {documentRef,cleanup}=mount();t.after(cleanup);
  const root=findByTestId(documentRef.body,"cannon-clash-overlay");
  const pace=root.querySelectorAll("select").find(node=>node.getAttribute("aria-label")==="Aufnahme inkl. Abziehen");
  const info=root.querySelectorAll(".xc-cc-duration-info")[0];
  assert.equal(pace.value,"35");
  const prior=Number(info.textContent.match(/^\d+/)[0]);
  selectLobbyOption(root,"Aufnahme inkl. Abziehen","65");
  assert.ok(Number(info.textContent.match(/^\d+/)[0])<prior);
  assert.match(root.querySelectorAll(".xc-cc-advanced-info")[0].textContent,/65 s/);
});